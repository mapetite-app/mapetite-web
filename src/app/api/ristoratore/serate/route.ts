import { NextResponse, after } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { puoGestireLocale } from "@/lib/ristoratore-accesso";
import { giorniNuovi, pulisciGiorni } from "@/lib/serate";
import { pulisciApertoDal } from "@/lib/aperto-dal";
import { pulisciOmaggio, type Omaggio } from "@/lib/omaggio";
import { pulisciPrezzo, type Prezzo } from "@/lib/prezzo-locale";
import { giorniValidi, oggiRomaFeste, pulisciMenuFeste, stagioneMenu, type MenuFeste } from "@/lib/menu-feste";
import { pulisciGlutineLocale, type GlutineLocale } from "@/lib/glutine-locale";
import { pulisciTavolate, tavolateValide, type Tavolate } from "@/lib/tavolate";
import { avvisaChiSegue } from "@/lib/push-server";
import { pulisciProposta, type PropostaGiorno } from "@/lib/proposta-giorno";

// L'invio degli avvisi "c'è posto" (PROPOSTE.md 72) gira dopo la risposta: gli si lascia il tempo.
export const maxDuration = 30;

// "Serate tranquille" (POSIZIONAMENTO.md, proposta 1; migrazione 20261018_serate_tranquille.sql)
// e "Aperto da poco" (PROPOSTE.md, proposta 7; migrazione 20261020_aperto_dal.sql): GET dà anche
// apertoDal ("AAAA-MM" o null); POST accetta giorni e/o apertoDal.
// "Grazie di essere tornato" (PROPOSTE.md 12; migrazione 20261030b_omaggio.sql): GET dà anche
// omaggio ({ testo, soglia } o null); POST accetta omaggio ({ testo, soglia } o null per spegnerlo).
// "Fascia di prezzo confermata dal locale" (PROPOSTE.md 65; migrazione 20261117_prezzo_medio.sql): GET dà
// anche prezzo ({ min, max, bevande } o null); POST accetta prezzo (oggetto valido o null per toglierlo).
// "Menu delle feste" (PROPOSTE.md 90; migrazione 20261126_menu_feste.sql): GET dà anche feste ({ prezzo, bevande,
// giorni, gruppi, at } o null); POST accetta feste (oggetto valido o null per toglierlo), solo dal 1/11 al 6/1.
// "Il locale dice: senza glutine" (PROPOSTE.md 92; migrazione 20261128_glutine_locale.sql): GET dà anche glutine
// ({ piatti, separati, afc, at } o null); POST accetta glutine (oggetto valido o null per toglierlo). Letto a parte:
// senza la migrazione il resto non cambia.
// "Per le tavolate" (PROPOSTE.md 95; migrazione 20261128c_tavolate.sql): GET dà anche tavolate ({ max, caparra,
// disdetta, at } o null); POST accetta tavolate (oggetto valido o null per toglierle). Letto a parte come il glutine.
// "Il martedì da noi" (PROPOSTE.md 101; migrazione 20261130_proposta_giorno.sql): GET dà anche proposta ({ giorno,
// testo, prezzo, at } o null); POST accetta proposta (oggetto valido o null per toglierla). Letta a parte come il glutine.
// GET ?id=<UUID o Place ID Google> → { verificato, giorni, at } per la riga della scheda (pubblico,
// come places). POST { id: UUID, giorni: [0..6] } → li salva: solo admin o titolare verificato,
// e solo su un locale verificato. Nessuna chiamata a Google.

const NO_STORE = { headers: { "Cache-Control": "private, no-store" } };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VUOTO = { verificato: false, giorni: [] as number[], at: null as string | null, apertoDal: null as string | null, omaggio: null as Omaggio | null, prezzo: null as Prezzo | null, feste: null as MenuFeste | null, glutine: null as GlutineLocale | null, tavolate: null as Tavolate | null, proposta: null as PropostaGiorno | null };
type Riga = { verified_at: string | null; giorni_tranquilli?: number[] | null; giorni_tranquilli_at?: string | null; aperto_dal?: string | null; omaggio_testo?: string | null; omaggio_soglia?: number | null; prezzo_min?: number | null; prezzo_max?: number | null; prezzo_bevande?: boolean | null; feste_prezzo?: number | null; feste_bevande?: boolean | null; feste_giorni?: string[] | null; feste_gruppi?: number | null; feste_at?: string | null };
// Le colonne lette a parte (glutine, tavolate, proposta, carta): con tutte le migrazioni applicate arrivano nella prima lettura.
type Extra = { glutine_piatti: string | null; glutine_separati: boolean | null; glutine_afc: boolean | null; glutine_at: string | null; tavolate_max: number | null; tavolate_caparra: number | null; tavolate_disdetta: number | null; tavolate_at: string | null; proposta_giorno: number | null; proposta_testo: string | null; proposta_prezzo: number | null; proposta_at: string | null; feste_carta: boolean | null };
const BASE = "verified_at, giorni_tranquilli, giorni_tranquilli_at, aperto_dal, omaggio_testo, omaggio_soglia, prezzo_min, prezzo_max, prezzo_bevande, feste_prezzo, feste_bevande, feste_giorni, feste_gruppi, feste_at";
const EXTRA = "glutine_piatti, glutine_separati, glutine_afc, glutine_at, tavolate_max, tavolate_caparra, tavolate_disdetta, tavolate_at, proposta_giorno, proposta_testo, proposta_prezzo, proposta_at, feste_carta";

// Solo in sviluppo con E2E_FAKE_USER: il giro scrive e rilegge dal cookie "e2e_serate".
const dev = () => process.env.NODE_ENV === "development" && !!process.env.E2E_FAKE_USER;

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";
  if (!/^[A-Za-z0-9_-]{2,200}$/.test(id)) return NextResponse.json(VUOTO, NO_STORE);
  if (dev()) {
    const raw = (await cookies()).get("e2e_serate")?.value;
    try {
      const v = raw ? JSON.parse(decodeURIComponent(raw)) : null;
      return NextResponse.json(v && (v.id === id || v.gid === id) ? { verificato: !!v.verificato, giorni: pulisciGiorni(v.giorni), at: v.at ?? null, apertoDal: pulisciApertoDal(v.apertoDal), omaggio: v.verificato ? pulisciOmaggio(v.omaggio?.testo, v.omaggio?.soglia) : null, prezzo: v.verificato ? pulisciPrezzo(v.prezzo?.min, v.prezzo?.max, v.prezzo?.bevande) : null, feste: v.verificato ? pulisciMenuFeste(v.feste?.prezzo, v.feste?.bevande, v.feste?.giorni, v.feste?.gruppi, v.feste?.at, v.feste?.carta) : null, glutine: v.verificato ? pulisciGlutineLocale(v.glutine?.piatti, v.glutine?.separati, v.glutine?.afc, v.glutine?.at) : null, tavolate: v.verificato ? pulisciTavolate(v.tavolate?.max, v.tavolate?.caparra, v.tavolate?.disdetta, v.tavolate?.at) : null, proposta: v.verificato ? pulisciProposta(v.proposta?.giorno, v.proposta?.testo, v.proposta?.prezzo, v.proposta?.at) : null } : VUOTO, NO_STORE);
    } catch {
      return NextResponse.json(VUOTO, NO_STORE);
    }
  }
  try {
    const supabase = await createClient();
    const col = UUID_RE.test(id) ? "id" : "google_place_id";
    // Una sola lettura con tutte le colonne (minore della 103): le letture a parte qui sotto servono solo se manca una migrazione.
    const tutto = await supabase.from("places").select(`${BASE}, ${EXTRA}`).eq(col, id).limit(1).maybeSingle<Riga & Extra>();
    const ex: Extra | null = tutto.error ? null : tutto.data;
    let { data, error } = tutto.error?.code === "42703" ? await supabase.from("places").select(BASE).eq(col, id).limit(1).maybeSingle<Riga>() : tutto;
    // 42703 = colonna assente (migrazione del menu delle feste non applicata): si rilegge senza.
    if (error?.code === "42703") ({ data, error } = await supabase.from("places").select("verified_at, giorni_tranquilli, giorni_tranquilli_at, aperto_dal, omaggio_testo, omaggio_soglia, prezzo_min, prezzo_max, prezzo_bevande").eq(col, id).limit(1).maybeSingle<Riga>());
    // 42703 = colonna assente (migrazione prezzo, omaggio o aperto_dal non applicata): si rilegge senza.
    if (error?.code === "42703") ({ data, error } = await supabase.from("places").select("verified_at, giorni_tranquilli, giorni_tranquilli_at, aperto_dal, omaggio_testo, omaggio_soglia").eq(col, id).limit(1).maybeSingle<Riga>());
    if (error?.code === "42703") ({ data, error } = await supabase.from("places").select("verified_at, giorni_tranquilli, giorni_tranquilli_at, aperto_dal").eq(col, id).limit(1).maybeSingle<Riga>());
    if (error?.code === "42703") ({ data, error } = await supabase.from("places").select("verified_at, giorni_tranquilli, giorni_tranquilli_at").eq(col, id).limit(1).maybeSingle<Riga>());
    // Ancora 42703 (nemmeno le serate): nessuna riga, la scheda non cambia.
    if (error?.code === "42703") ({ data, error } = { data: null, error: null });
    if (error) console.error("[serate] lettura:", error.message);
    if (!data?.verified_at) return NextResponse.json(VUOTO, NO_STORE);
    // Senza glutine (proposta 92): lettura a parte, così senza la migrazione (42703) tutto il resto resta com'era.
    const gl = ex ?? (await supabase.from("places").select("glutine_piatti, glutine_separati, glutine_afc, glutine_at").eq(col, id).limit(1).maybeSingle<{ glutine_piatti: string | null; glutine_separati: boolean | null; glutine_afc: boolean | null; glutine_at: string | null }>()).data;
    const glutine = gl ? pulisciGlutineLocale(gl.glutine_piatti, gl.glutine_separati, gl.glutine_afc, gl.glutine_at) : null;
    // Per le tavolate (proposta 95): lettura a parte anche questa.
    const tv = ex ?? (await supabase.from("places").select("tavolate_max, tavolate_caparra, tavolate_disdetta, tavolate_at").eq(col, id).limit(1).maybeSingle<{ tavolate_max: number | null; tavolate_caparra: number | null; tavolate_disdetta: number | null; tavolate_at: string | null }>()).data;
    const tavolate = tv ? pulisciTavolate(tv.tavolate_max, tv.tavolate_caparra, tv.tavolate_disdetta, tv.tavolate_at) : null;
    // Il martedì da noi (proposta 101): lettura a parte anche questa.
    const pg = ex ?? (await supabase.from("places").select("proposta_giorno, proposta_testo, proposta_prezzo, proposta_at").eq(col, id).limit(1).maybeSingle<{ proposta_giorno: number | null; proposta_testo: string | null; proposta_prezzo: number | null; proposta_at: string | null }>()).data;
    const proposta = pg ? pulisciProposta(pg.proposta_giorno, pg.proposta_testo, pg.proposta_prezzo, pg.proposta_at) : null;
    // Anche alla carta (proposta 103): lettura a parte, senza la migrazione resta "non detto".
    const fc = ex ?? (await supabase.from("places").select("feste_carta").eq(col, id).limit(1).maybeSingle<{ feste_carta: boolean | null }>()).data;
    return NextResponse.json({ glutine, tavolate, proposta, verificato: true, giorni: pulisciGiorni(data.giorni_tranquilli), at: data.giorni_tranquilli_at ?? null, apertoDal: pulisciApertoDal(data.aperto_dal), omaggio: pulisciOmaggio(data.omaggio_testo, data.omaggio_soglia), prezzo: pulisciPrezzo(data.prezzo_min, data.prezzo_max, data.prezzo_bevande), feste: pulisciMenuFeste(data.feste_prezzo, data.feste_bevande, data.feste_giorni, data.feste_gruppi, data.feste_at, fc?.feste_carta ?? null) }, NO_STORE);
  } catch (err) {
    console.error("[serate] lettura fallita:", err instanceof Error ? err.message : err);
    return NextResponse.json(VUOTO, NO_STORE);
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id.trim() : "";
  const conGiorni = Array.isArray(body?.giorni);
  const conApertura = body != null && typeof body === "object" && "apertoDal" in body;
  const conOmaggio = body != null && typeof body === "object" && "omaggio" in body;
  const conPrezzo = body != null && typeof body === "object" && "prezzo" in body;
  // prezzo: { min, max, bevande } valido (euro interi 1..500, min ≤ max) oppure null per toglierlo.
  const prezzo = conPrezzo ? pulisciPrezzo(body.prezzo?.min, body.prezzo?.max, body.prezzo?.bevande) : null;
  // Revisore 3 (17/11): "bevande" deve essere proprio sì/no (una stringa "true" non diventa "escluse" in silenzio).
  if (conPrezzo && body.prezzo != null && body.prezzo?.bevande !== undefined && typeof body.prezzo?.bevande !== "boolean") return NextResponse.json({ error: "Bevande incluse: sì o no." }, { status: 400 });
  if (conPrezzo && body.prezzo != null && !prezzo) return NextResponse.json({ error: "Scrivi due cifre in euro tra 1 e 500, la prima non più alta della seconda." }, { status: 400 });
  // feste: { prezzo, bevande, giorni, gruppi } valido oppure null per toglierlo; si scrive solo nella stagione (1/11–6/1).
  const conFeste = body != null && typeof body === "object" && "feste" in body;
  const at0 = new Date().toISOString();
  const feste = conFeste && body.feste != null ? pulisciMenuFeste(body.feste?.prezzo, body.feste?.bevande, body.feste?.giorni, body.feste?.gruppi, at0, body.feste?.carta) : null;
  if (conFeste && body.feste != null && typeof body.feste?.bevande !== "boolean") return NextResponse.json({ error: "Bevande incluse: sì o no." }, { status: 400 });
  // Proposta 103: "anche alla carta" è sì, no o non detto (null/assente); niente stringhe.
  if (conFeste && body.feste != null && body.feste?.carta != null && typeof body.feste?.carta !== "boolean") return NextResponse.json({ error: "Alla carta: sì o no." }, { status: 400 });
  // Revisore 27/11: un giorno sconosciuto non si scarta in silenzio.
  if (conFeste && body.feste != null && Array.isArray(body.feste?.giorni) && feste && body.feste.giorni.length !== feste.giorni.length) return NextResponse.json({ error: "Giorni non validi." }, { status: 400 });
  if (conFeste && body.feste != null && !feste) return NextResponse.json({ error: "Scegli almeno un giorno e un prezzo tra 1 e 500 €." }, { status: 400 });
  if (conFeste && body.feste != null && stagioneMenu(oggiRomaFeste()) == null) return NextResponse.json({ error: "Il menu delle feste si scrive dal 1 novembre al 6 gennaio." }, { status: 409 });
  // Revisore 26/11: un menu con soli giorni già passati non si vedrebbe mai.
  if (conFeste && feste && giorniValidi(feste, oggiRomaFeste()).length === 0) return NextResponse.json({ error: "I giorni scelti sono già passati." }, { status: 400 });
  // glutine: { piatti: "si"|"richiesta"|"no", separati: sì/no/null, afc: sì/no/null } oppure null per toglierlo.
  const conGlutine = body != null && typeof body === "object" && "glutine" in body;
  const glutine = conGlutine && body.glutine != null ? pulisciGlutineLocale(body.glutine?.piatti, body.glutine?.separati, body.glutine?.afc, at0) : null;
  if (conGlutine && body.glutine != null && !glutine) return NextResponse.json({ error: "Piatti senza glutine: sì, su richiesta o no." }, { status: 400 });
  if (conGlutine && body.glutine != null && [body.glutine?.separati, body.glutine?.afc].some((v) => v != null && typeof v !== "boolean")) return NextResponse.json({ error: "Preparati a parte e socio AFC: sì o no." }, { status: 400 });
  // tavolate: { max, caparra, disdetta } (ognuno numero o null; caparra 0 = niente caparra) oppure null per toglierle.
  const conTavolate = body != null && typeof body === "object" && "tavolate" in body;
  if (conTavolate && body.tavolate != null && !tavolateValide(body.tavolate?.max, body.tavolate?.caparra, body.tavolate?.disdetta)) return NextResponse.json({ error: "Persone tra 4 e 60, caparra non oltre il massimo, disdetta 24, 48 o 72 ore." }, { status: 400 });
  const tavolate = conTavolate && body.tavolate != null ? pulisciTavolate(body.tavolate.max, body.tavolate.caparra, body.tavolate.disdetta, at0) : null;
  // proposta: { giorno: 0..6, testo, prezzo } (proposta 101) oppure null per toglierla.
  const conProposta = body != null && typeof body === "object" && "proposta" in body;
  const proposta = conProposta && body.proposta != null ? pulisciProposta(body.proposta?.giorno, body.proposta?.testo, body.proposta?.prezzo, at0) : null;
  if (conProposta && body.proposta != null && !proposta) return NextResponse.json({ error: "Scegli il giorno, la proposta dall'elenco e un prezzo a persona giusto per quella proposta." }, { status: 400 });
  // omaggio: { testo, soglia } valido oppure null per spegnerlo; un testo non valido (vuoto, denaro) è un errore.
  const omaggio = conOmaggio ? pulisciOmaggio(body.omaggio?.testo, body.omaggio?.soglia) : null;
  // apertoDal: "AAAA-MM" (non futuro) oppure null per toglierlo.
  const apertoDal = conApertura ? pulisciApertoDal(body.apertoDal) : null;
  if (conOmaggio && body.omaggio != null && !omaggio) return NextResponse.json({ error: "Scrivi un omaggio breve (2–40 lettere), senza sconti né euro." }, { status: 400 });
  if (!UUID_RE.test(id) || (!conGiorni && !conApertura && !conOmaggio && !conPrezzo && !conFeste && !conGlutine && !conTavolate && !conProposta) || (conApertura && body.apertoDal != null && !apertoDal)) return NextResponse.json({ error: "Richiesta non valida" }, { status: 400 });
  const giorni = conGiorni ? pulisciGiorni(body.giorni) : [];
  const at = new Date().toISOString();

  if (dev()) {
    const jar = await cookies();
    const raw = jar.get("e2e_serate")?.value;
    let prev: Record<string, unknown> = {};
    try { prev = raw ? JSON.parse(decodeURIComponent(raw)) : {}; } catch { /* cookie rovinato */ }
    if (prev.id !== id) return NextResponse.json({ error: "Non puoi modificare questo locale" }, { status: 403 });
    const next = { ...prev, ...(conGiorni ? { giorni, at } : {}), ...(conApertura ? { apertoDal } : {}), ...(conOmaggio ? { omaggio } : {}), ...(conPrezzo ? { prezzo } : {}), ...(conFeste ? { feste } : {}), ...(conGlutine ? { glutine } : {}), ...(conTavolate ? { tavolate } : {}), ...(conProposta ? { proposta } : {}) };
    jar.set("e2e_serate", encodeURIComponent(JSON.stringify(next)), { path: "/" });
    return NextResponse.json({ giorni: pulisciGiorni(next.giorni), at: (next.at as string) ?? null, apertoDal: pulisciApertoDal(next.apertoDal), ...(conOmaggio ? { omaggio } : {}), ...(conPrezzo ? { prezzo } : {}), ...(conFeste ? { feste } : {}), ...(conGlutine ? { glutine } : {}), ...(conTavolate ? { tavolate } : {}), ...(conProposta ? { proposta } : {}) });
  }

  if (!(await puoGestireLocale(id))) return NextResponse.json({ error: "Non puoi modificare questo locale" }, { status: 403 });
  const db = createAdminClient();
  // Proposta 72: com'erano i giorni prima, per avvisare chi segue il locale solo se ne arrivano di nuovi.
  const { data: prima } = conGiorni
    ? await db.from("places").select("name, giorni_tranquilli, giorni_tranquilli_at").eq("id", id).maybeSingle<{ name: string | null; giorni_tranquilli: number[] | null; giorni_tranquilli_at: string | null }>()
    : { data: null };
  const { data, error } = await db
    .from("places")
    .update({
      ...(conGiorni ? { giorni_tranquilli: giorni.length ? giorni : null, giorni_tranquilli_at: giorni.length ? at : null } : {}),
      ...(conApertura ? { aperto_dal: apertoDal ? `${apertoDal}-01` : null } : {}),
      ...(conOmaggio ? { omaggio_testo: omaggio?.testo ?? null, omaggio_soglia: omaggio?.soglia ?? null } : {}),
      ...(conPrezzo ? { prezzo_min: prezzo?.min ?? null, prezzo_max: prezzo?.max ?? null, prezzo_bevande: prezzo ? prezzo.bevande : null } : {}),
      ...(conFeste ? { feste_prezzo: feste?.prezzo ?? null, feste_bevande: feste ? feste.bevande : null, feste_giorni: feste?.giorni ?? null, feste_gruppi: feste?.gruppi ?? null, feste_at: feste ? feste.at : null, feste_carta: feste ? feste.carta : null } : {}),
      ...(conGlutine ? { glutine_piatti: glutine?.piatti ?? null, glutine_separati: glutine?.separati ?? null, glutine_afc: glutine?.afc ?? null, glutine_at: glutine ? glutine.at : null } : {}),
      ...(conTavolate ? { tavolate_max: tavolate?.max ?? null, tavolate_caparra: tavolate?.caparra ?? null, tavolate_disdetta: tavolate?.disdetta ?? null, tavolate_at: tavolate ? tavolate.at : null } : {}),
      ...(conProposta ? { proposta_giorno: proposta?.giorno ?? null, proposta_testo: proposta?.testo ?? null, proposta_prezzo: proposta?.prezzo ?? null, proposta_at: proposta ? proposta.at : null } : {}),
    })
    .eq("id", id)
    .not("verified_at", "is", null)
    .select("id");
  if (error) {
    console.error("[serate] scrittura:", error.code, error.message);
    if (conProposta && error.code === "42703") return NextResponse.json({ error: "La proposta del giorno non è ancora attiva. Riprova tra poco." }, { status: 503 });
    if (conTavolate && error.code === "42703") return NextResponse.json({ error: "Le regole per le tavolate non sono ancora attive. Riprova tra poco." }, { status: 503 });
    if (conGlutine && error.code === "42703") return NextResponse.json({ error: "Il senza glutine non è ancora attivo. Riprova tra poco." }, { status: 503 });
    if (conFeste && error.code === "42703") return NextResponse.json({ error: "Il menu delle feste non è ancora attivo. Riprova tra poco." }, { status: 503 });
    if (conPrezzo && error.code === "42703") return NextResponse.json({ error: "Il prezzo a testa non è ancora attivo. Riprova tra poco." }, { status: 503 });
    return NextResponse.json({ error: "Non sono riuscito a salvare. Riprova tra poco." }, { status: 500 });
  }
  if (!data?.length) return NextResponse.json({ error: "Prima serve la verifica del locale." }, { status: 409 });
  if (conGiorni && prima?.name && giorniNuovi({ giorni: prima.giorni_tranquilli, at: prima.giorni_tranquilli_at }, giorni)) {
    const nome = prima.name;
    after(() => avvisaChiSegue(id, nome, giorni).catch((e) => console.warn("[avvisi-posto] invio:", e instanceof Error ? e.message : e)));
  }
  // Solo quello che è stato scritto: un POST con il solo mese non dice niente delle serate.
  return NextResponse.json({ ...(conGiorni ? { giorni, at: giorni.length ? at : null } : {}), ...(conApertura ? { apertoDal } : {}), ...(conOmaggio ? { omaggio } : {}), ...(conPrezzo ? { prezzo } : {}), ...(conFeste ? { feste } : {}), ...(conGlutine ? { glutine } : {}), ...(conTavolate ? { tavolate } : {}), ...(conProposta ? { proposta } : {}) });
}

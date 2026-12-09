import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { puoGestireLocale } from "@/lib/ristoratore-accesso";
import { cityFromAddress } from "@/lib/city";
import { computeRistoratore, daiReel, passaparolaDa, STATO_VISITATO, type RistReel, type RistEvento, type RistLocale, type RistSalvataggio } from "@/lib/ristoratore";
import { pulisciGiorni } from "@/lib/serate";
import { pulisciApertoDal } from "@/lib/aperto-dal";
import { pulisciPrezzo, type Prezzo } from "@/lib/prezzo-locale";
import { pulisciMenuFeste, type MenuFeste } from "@/lib/menu-feste";
import { pulisciProposta, type PropostaGiorno } from "@/lib/proposta-giorno";
import { pulisciGlutineLocale, type GlutineLocale } from "@/lib/glutine-locale";
import { pulisciTavolate, type Tavolate } from "@/lib/tavolate";
import { giornoItalia, pulisciOmaggio, OMAGGIO_OGNI_GIORNI, type Omaggio } from "@/lib/omaggio";
import { codiceDelGiorno } from "@/lib/omaggio-server";
import { dateKey, prenotazioniAlLocale, type BookingRequest } from "@/lib/booking";
import { pulisciPrenotazione } from "@/lib/prenotazioni-account";
import Pannello, { PERIODI } from "../pannello";

// Pannello del ristoratore (PIANO-25-OTTOBRE.md 8.2), id = UUID del locale in places.
// Lo vedono solo gli admin (src/lib/admin.ts) e il titolare con una richiesta verificata
// (tabella claims, migrazione 20261015_ristoratori.sql). Per tutti gli altri la pagina non
// esiste (404). Legge events e saved_places con la chiave di servizio, solo dal server: al
// telefono arrivano solo numeri aggregati.
export const metadata: Metadata = { title: "Pannello del ristoratore · Mapetite", robots: { index: false, follow: false } };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PLACE_COLS = "id, name, address, category, lat, lng, google_place_id";
const TIPI = ["ricerca", "apri_scheda", "salva", "ci_sono_stato", "percorso", "chiama", "sito"];
const PAGE = 1000;
const MAX_ROWS = 50_000;

type Serate = { giorni: number[]; at: string | null; apertoDal: string | null; prezzo?: Prezzo | null; feste?: MenuFeste | null; glutine?: GlutineLocale | null; tavolate?: Tavolate | null; proposta?: PropostaGiorno | null; omaggio?: Omaggio | null; codiceOggi?: string | null; omaggiMostrati?: number };
type Prenotazioni = { tavoli: number; diParola: number; persone: number; personeParola: number };
// Riga di saved_places letta col lucchetto del posto (solo_per_me, 20261115f): la pagina ne ricava "privato".
type RigaLucchetto = RistSalvataggio & { solo_per_me?: boolean | null };
type Dati = { locale: RistLocale; citta: string | null; simili: RistLocale[]; eventi: RistEvento[]; salvati: RistSalvataggio[]; attesa: RistSalvataggio[]; verificato: boolean; avviso: string | null; serate: Serate; prenotazioni: Prenotazioni | null; passaparola?: number; reel?: RistReel[] };

// Tavoli chiesti da Mapetite nel periodo (dalla data della richiesta, come gli altri numeri).
const inizioPeriodo = (giorni: number) => Date.now() - giorni * 86_400_000;
function contaPrenotazioni(righe: { user_id: unknown; dati: unknown }[], locale: RistLocale, giorni: number): Prenotazioni {
  const tutte = righe.flatMap((r) => { const p = pulisciPrenotazione(r.dati); return p && typeof r.user_id === "string" ? [{ utente: r.user_id, p: p as BookingRequest }] : []; });
  return prenotazioniAlLocale(tutte, [locale.id, ...(locale.google_place_id ? [locale.google_place_id] : [])], inizioPeriodo(giorni));
}

// Solo in sviluppo con E2E_FAKE_USER: dati finti dal cookie "e2e_ristoratore" (scritto da
// scripts/e2e/giro.mjs), perché il giro non può leggere il database. Senza cookie si passa
// dal controllo vero dell'accesso (e il giro, senza accesso, riceve 404).
async function e2eDati(id: string): Promise<Dati | null> {
  if (process.env.NODE_ENV !== "development" || !process.env.E2E_FAKE_USER) return null;
  const raw = (await cookies()).get("e2e_ristoratore")?.value;
  if (!raw) return null;
  try {
    const v = JSON.parse(decodeURIComponent(raw));
    if (v?.locale?.id !== id) return null;
    const giorni = PERIODI.find((p) => String(p) === String(v.giorni)) ?? 30;
    // Prenotazioni finte in un cookie a parte (e2e_prenotazioni): in uno solo non ci stanno.
    let finte: unknown = null;
    try { finte = JSON.parse(decodeURIComponent((await cookies()).get("e2e_prenotazioni")?.value ?? "null")); } catch { /* niente */ }
    const prenotazioni = Array.isArray(finte) ? contaPrenotazioni(finte, v.locale, giorni) : null;
    return { prenotazioni, locale: v.locale, citta: cityFromAddress(v.locale.address), simili: v.simili ?? [], eventi: v.eventi ?? [], salvati: v.salvati ?? [], attesa: v.attesa ?? [], verificato: !!v.verificato, avviso: null, passaparola: Number(v.passaparola) || 0, reel: Array.isArray(v.reel) ? v.reel : [], serate: { giorni: pulisciGiorni(v.serate?.giorni), at: v.serate?.at ?? null, apertoDal: pulisciApertoDal(v.serate?.apertoDal), prezzo: pulisciPrezzo(v.serate?.prezzo?.min, v.serate?.prezzo?.max, v.serate?.prezzo?.bevande), feste: pulisciMenuFeste(v.serate?.feste?.prezzo, v.serate?.feste?.bevande, v.serate?.feste?.giorni, v.serate?.feste?.gruppi, v.serate?.feste?.at, v.serate?.feste?.carta), glutine: pulisciGlutineLocale(v.serate?.glutine?.piatti, v.serate?.glutine?.separati, v.serate?.glutine?.afc, v.serate?.glutine?.at), tavolate: pulisciTavolate(v.serate?.tavolate?.max, v.serate?.tavolate?.caparra, v.serate?.tavolate?.disdetta, v.serate?.tavolate?.at), proposta: pulisciProposta(v.serate?.proposta?.giorno, v.serate?.proposta?.testo, v.serate?.proposta?.prezzo, v.serate?.proposta?.at), omaggio: pulisciOmaggio(v.serate?.omaggio?.testo, v.serate?.omaggio?.soglia), codiceOggi: codiceDelGiorno(id, giornoItalia()), omaggiMostrati: Number(v.serate?.omaggiMostrati) || 0 } };
  } catch {
    return null;
  }
}

async function carica(id: string, giorni: number): Promise<Dati | null> {
  const db = createAdminClient();
  let verificato = false;
  let { data: locale, error } = await db.from("places").select(`${PLACE_COLS}, verified_at`).eq("id", id).maybeSingle<RistLocale & { verified_at: string | null }>();
  if (error?.code === "42703") ({ data: locale, error } = await db.from("places").select(PLACE_COLS).eq("id", id).maybeSingle<RistLocale & { verified_at: string | null }>());
  if (error) console.error("[ristoratore] lettura places:", error.message);
  if (!locale) return null;
  verificato = !!locale.verified_at;
  const citta = cityFromAddress(locale.address);

  // Locali simili: stessa categoria e stessa città (dall'indirizzo, come nel resto dell'app).
  let simili: RistLocale[] = [locale];
  if (locale.category && citta) {
    const { data } = await db.from("places").select(PLACE_COLS).eq("category", locale.category).ilike("address", `%${citta}%`).limit(500);
    simili = ((data ?? []) as RistLocale[]).filter((p) => cityFromAddress(p.address) === citta);
    if (!simili.some((p) => p.id === locale.id)) simili.push(locale);
  }

  // Eventi del periodo e di quello precedente (per la variazione), a pagine da 1000.
  const since = new Date(Date.now() - (2 * giorni + 1) * 86_400_000).toISOString();
  let cols = "created_at,type,user_id,anon_id,session_id,place_id,google_place_id,lat,lng,props";
  const eventi: RistEvento[] = [];
  let avviso: string | null = null;
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error: e } = await db.from("events").select(cols).in("type", TIPI).gte("created_at", since).order("id", { ascending: true }).range(from, from + PAGE - 1);
    if (e) {
      if (from === 0 && cols.includes("session_id") && /session_id/.test(e.message)) {
        cols = cols.replace("session_id,", "");
        from -= PAGE;
        continue;
      }
      avviso = e.code === "42P01" || e.code === "PGRST205" ? "Il registro delle visite non è ancora attivo: i numeri compariranno appena lo sarà." : `Lettura dei numeri non riuscita (${e.code}).`;
      break;
    }
    eventi.push(...((data ?? []) as unknown as RistEvento[]));
    if (!data || data.length < PAGE) break;
  }

  // Disdette fatte da Mapetite ("Non vado più"): poche righe, lette a parte per non caricare tutti gli
  // altri segnali "funzione".
  if (!avviso) {
    const { data: dd, error: dErr } = await db.from("events").select(cols).eq("type", "funzione").eq("props->>nome", "prenotazione_disdetta").gte("created_at", since).limit(5000);
    if (dErr) console.error("[ristoratore] lettura disdette:", dErr.message);
    eventi.push(...((dd ?? []) as unknown as RistEvento[]));
  }

  // Salvataggi veri (anche quelli fatti prima che esistesse il segnale "salva").
  // "solo_per_me" (20261115f): senza la colonna si rilegge senza (nessun posto ha il lucchetto).
  const salvatiGrezzi: RigaLucchetto[] = [];
  const ids = simili.map((p) => p.id);
  // Proposta 130 (revisore 9/12): i posti tenuti dal primo accesso («suggerito») li abbiamo spinti noi: non sono
  // domanda vera e non contano nel pannello. Senza la colonna si rilegge senza.
  let colsSalvati = "place_id,user_id,created_at,tags,solo_per_me,suggerito";
  for (let i = 0; i < ids.length; i += 200) {
    let { data, error: sErr } = await db.from("saved_places").select(colsSalvati).in("place_id", ids.slice(i, i + 200)).gte("created_at", since).returns<RigaLucchetto[]>();
    if (sErr?.code === "42703" && colsSalvati.includes("suggerito")) {
      colsSalvati = "place_id,user_id,created_at,tags,solo_per_me";
      ({ data, error: sErr } = await db.from("saved_places").select(colsSalvati).in("place_id", ids.slice(i, i + 200)).gte("created_at", since).returns<RigaLucchetto[]>());
    }
    if (sErr?.code === "42703" && colsSalvati.includes("solo_per_me")) {
      colsSalvati = "place_id,user_id,created_at,tags";
      ({ data, error: sErr } = await db.from("saved_places").select(colsSalvati).in("place_id", ids.slice(i, i + 200)).gte("created_at", since).returns<RigaLucchetto[]>());
    }
    if (sErr) console.error("[ristoratore] lettura salvataggi dei locali simili:", sErr.message);
    salvatiGrezzi.push(...(data ?? []).filter((r) => !(r as { suggerito?: boolean | null }).suggerito));
  }
  // Tutti i salvataggi del locale, anche vecchi (non solo del periodo): chi lo vuole ancora provare.
  // "visite" (posti fissi, 20261020b_visite.sql): senza la colonna si rilegge senza.
  const leggiTutti = (cols: string) => db.from("saved_places").select(cols).eq("place_id", id).limit(5000).returns<RistSalvataggio[]>();
  // "solo_per_me" (20261115f): senza la colonna si rilegge senza (nessun posto ha il lucchetto).
  let { data: tutti, error: aErr } = await leggiTutti("place_id,user_id,created_at,tags,visited_at,visite,solo_per_me,suggerito");
  if (aErr?.code === "42703") ({ data: tutti, error: aErr } = await leggiTutti("place_id,user_id,created_at,tags,visited_at,visite,solo_per_me"));
  if (aErr?.code === "42703") ({ data: tutti, error: aErr } = await leggiTutti("place_id,user_id,created_at,tags,visited_at,visite"));
  if (aErr?.code === "42703") ({ data: tutti, error: aErr } = await leggiTutti("place_id,user_id,created_at,tags,visited_at"));
  if (aErr) console.error("[ristoratore] lettura salvataggi del locale:", aErr.message);
  if (tutti) tutti = tutti.filter((r) => !(r as { suggerito?: boolean | null }).suggerito);
  // Revisore 16/11: "Ti vogliono provare" non conta le righe col lucchetto, come le viste pubbliche: "Solo per me"
  // sul posto o il posto in una raccolta col lucchetto (profiles.raccolte_private, 20261116). Se l'elenco delle
  // raccolte private non si legge (errore diverso da colonna mancante), nel dubbio la riga è privata.
  // Decisione del team 17/11: il lucchetto vale per TUTTI i numeri del pannello, anche quelli del periodo e del
  // confronto con i locali simili (salvati), non solo "Ti vogliono provare".
  const righe = (tutti ?? []) as RigaLucchetto[];
  const privateDi = new Map<string, string[]>();
  let privateIgnote = false;
  const utenti = [...new Set([...righe, ...salvatiGrezzi].map((r) => r.user_id))];
  for (let i = 0; i < utenti.length && !privateIgnote; i += 200) {
    const { data: pr, error: prErr } = await db.from("profiles").select("id, raccolte_private").in("id", utenti.slice(i, i + 200));
    if (prErr) {
      if (prErr.code === "42703") break; // migrazione 20261116 non applicata: nessuna raccolta privata
      console.error("[ristoratore] lettura raccolte private:", prErr.message);
      privateIgnote = true;
      break;
    }
    for (const p of (pr ?? []) as { id: string; raccolte_private: string[] | null }[]) privateDi.set(p.id, p.raccolte_private ?? []);
  }
  const segna = ({ solo_per_me, ...r }: RigaLucchetto): RistSalvataggio => ({
    ...r,
    privato: privateIgnote || solo_per_me === true || (r.tags ?? []).some((t) => (privateDi.get(r.user_id) ?? []).includes(t)),
  });
  const attesa = righe.map(segna);
  const salvati = salvatiGrezzi.map(segna);
  // Serate tranquille (migrazione 20261018_serate_tranquille.sql): senza colonne, nessun giorno.
  // "Aperto da poco" (20261020_aperto_dal.sql): senza la colonna si rilegge senza.
  // "Omaggio a chi torna" (20261030b_omaggio.sql): senza colonne, si rilegge senza.
  // "Prezzo a testa" (20261117_prezzo_medio.sql): senza colonne, si rilegge senza.
  type Sr = { giorni_tranquilli: number[] | null; giorni_tranquilli_at: string | null; aperto_dal?: string | null; omaggio_testo?: string | null; omaggio_soglia?: number | null; prezzo_min?: number | null; prezzo_max?: number | null; prezzo_bevande?: boolean | null; feste_prezzo?: number | null; feste_bevande?: boolean | null; feste_giorni?: string[] | null; feste_gruppi?: number | null; feste_at?: string | null };
  // "Menu delle feste" (20261126_menu_feste.sql): senza colonne, si rilegge senza.
  let { data: sr, error: srErr } = await db.from("places").select("giorni_tranquilli, giorni_tranquilli_at, aperto_dal, omaggio_testo, omaggio_soglia, prezzo_min, prezzo_max, prezzo_bevande, feste_prezzo, feste_bevande, feste_giorni, feste_gruppi, feste_at").eq("id", id).maybeSingle<Sr>();
  if (srErr?.code === "42703") ({ data: sr, error: srErr } = await db.from("places").select("giorni_tranquilli, giorni_tranquilli_at, aperto_dal, omaggio_testo, omaggio_soglia, prezzo_min, prezzo_max, prezzo_bevande").eq("id", id).maybeSingle<Sr>());
  if (srErr?.code === "42703") ({ data: sr, error: srErr } = await db.from("places").select("giorni_tranquilli, giorni_tranquilli_at, aperto_dal, omaggio_testo, omaggio_soglia").eq("id", id).maybeSingle<Sr>());
  if (srErr?.code === "42703") ({ data: sr, error: srErr } = await db.from("places").select("giorni_tranquilli, giorni_tranquilli_at, aperto_dal").eq("id", id).maybeSingle<Sr>());
  if (srErr?.code === "42703") ({ data: sr, error: srErr } = await db.from("places").select("giorni_tranquilli, giorni_tranquilli_at").eq("id", id).maybeSingle<Sr>());
  if (srErr) console.error("[ristoratore] lettura serate:", srErr.message);
  // "Il locale dice: senza glutine" (20261128_glutine_locale.sql): lettura a parte, senza colonne resta vuoto.
  const { data: gl } = await db.from("places").select("glutine_piatti, glutine_separati, glutine_afc, glutine_at").eq("id", id).maybeSingle<{ glutine_piatti: string | null; glutine_separati: boolean | null; glutine_afc: boolean | null; glutine_at: string | null }>();
  // "Per le tavolate" (20261128c_tavolate.sql): lettura a parte, senza colonne resta vuoto.
  const { data: tv } = await db.from("places").select("tavolate_max, tavolate_caparra, tavolate_disdetta, tavolate_at").eq("id", id).maybeSingle<{ tavolate_max: number | null; tavolate_caparra: number | null; tavolate_disdetta: number | null; tavolate_at: string | null }>();
  // "Anche alla carta" (20261201_feste_carta.sql): lettura a parte, senza colonna resta "non detto".
  const { data: fc } = await db.from("places").select("feste_carta").eq("id", id).maybeSingle<{ feste_carta: boolean | null }>();
  // "Il martedì da noi" (20261130_proposta_giorno.sql): lettura a parte, senza colonne resta vuoto.
  const { data: pg } = await db.from("places").select("proposta_giorno, proposta_testo, proposta_prezzo, proposta_at").eq("id", id).maybeSingle<{ proposta_giorno: number | null; proposta_testo: string | null; proposta_prezzo: number | null; proposta_at: string | null }>();
  // Omaggi mostrati negli ultimi 30 giorni: la fedeltà misurata (senza tabella: 0).
  const daOmaggi = new Date(Date.now() - OMAGGIO_OGNI_GIORNI * 86_400_000).toISOString().slice(0, 10);
  const { count: omaggiMostrati } = await db.from("omaggi_usati").select("user_id", { count: "exact", head: true }).eq("place_id", id).gte("giorno", daOmaggi);
  const serate = { giorni: pulisciGiorni(sr?.giorni_tranquilli), at: sr?.giorni_tranquilli_at ?? null, apertoDal: pulisciApertoDal(sr?.aperto_dal), prezzo: pulisciPrezzo(sr?.prezzo_min, sr?.prezzo_max, sr?.prezzo_bevande), feste: pulisciMenuFeste(sr?.feste_prezzo, sr?.feste_bevande, sr?.feste_giorni, sr?.feste_gruppi, sr?.feste_at, fc?.feste_carta ?? null), glutine: gl ? pulisciGlutineLocale(gl.glutine_piatti, gl.glutine_separati, gl.glutine_afc, gl.glutine_at) : null, tavolate: tv ? pulisciTavolate(tv.tavolate_max, tv.tavolate_caparra, tv.tavolate_disdetta, tv.tavolate_at) : null, proposta: pg ? pulisciProposta(pg.proposta_giorno, pg.proposta_testo, pg.proposta_prezzo, pg.proposta_at) : null, omaggio: pulisciOmaggio(sr?.omaggio_testo, sr?.omaggio_soglia), codiceOggi: codiceDelGiorno(id, giornoItalia()), omaggiMostrati: omaggiMostrati ?? 0 };
  // "Cliente di parola", passo 3 (PROPOSTE.md 3): tavoli chiesti da Mapetite, solo dalle prenotazioni
  // che le persone tengono sull'account (con il loro consenso: senza, le righe non esistono). Poi tutte
  // le prenotazioni di quelle persone, per sapere se sono di parola. Al telefono arrivano solo numeri.
  let prenotazioni: Prenotazioni | null = null;
  {
    // Il giorno del tavolo viene sempre dopo la richiesta: filtro largo sull'indice, poi conta la data della richiesta.
    const da = dateKey(new Date(inizioPeriodo(giorni)));
    const posti = [locale.id, ...(locale.google_place_id ? [locale.google_place_id] : [])];
    const { data: qui, error: pErr } = await db.from("prenotazioni").select("user_id").in("place_id", posti).is("cancellata_at", null).gte("giorno", da).limit(2000);
    if (pErr) console.error("[ristoratore] lettura prenotazioni:", pErr.message);
    const persone = [...new Set((qui ?? []).map((r) => r.user_id as string))];
    if (persone.length > 0) {
      const { data: righe, error: tErr } = await db.from("prenotazioni").select("user_id, dati").in("user_id", persone.slice(0, 500)).is("cancellata_at", null).limit(10_000);
      if (tErr) console.error("[ristoratore] lettura prenotazioni delle persone:", tErr.message);
      prenotazioni = contaPrenotazioni(righe ?? [], locale, giorni);
    } else if (!pErr) prenotazioni = { tavoli: 0, diParola: 0, persone: 0, personeParola: 0 };
  }
  // Proposta 58: tra chi ti vuole provare (salvato, non ancora visitato), quanti su consiglio di un amico.
  // Si conta e basta: il nome non esce dal database. Decisione del team 17/11: solo le persone che contano anche in
  // "Ti vogliono provare" (niente lucchetto), così il passaparola non lo supera mai.
  const { data: consigliati, error: ppErr } = await db.from("saved_places").select("user_id").eq("place_id", id).not("consigliato_da", "is", null).not("tags", "cs", `{"${STATO_VISITATO}"}`).limit(5000);
  if (ppErr && ppErr.code !== "42703") console.error("[ristoratore] conteggio passaparola:", ppErr.message);
  const passaparola = ppErr ? 0 : passaparolaDa(attesa, (consigliati ?? []).map((r) => r.user_id as string), id);
  // Proposta 76 "Arrivati dai reel": i video collegati al locale nel periodo (solo persona, fonte e data; il link
  // non si legge). Il conteggio lo fa daiReel, che tiene solo i video collegati entro un giorno dal salvataggio.
  const { data: reel, error: rErr } = await db.from("contenuti_locali").select("user_id, place_id, fonte, created_at").eq("place_id", id).gte("created_at", new Date(inizioPeriodo(giorni)).toISOString()).limit(5000);
  if (rErr && rErr.code !== "42P01" && rErr.code !== "PGRST205") console.error("[ristoratore] lettura reel:", rErr.message);
  return { locale, citta, simili, eventi, salvati, attesa, verificato, avviso, serate, prenotazioni, passaparola, reel: (reel ?? []) as RistReel[] };
}

// "Tavoli da Mapetite" (PROPOSTE.md 3, passo 3): bocciata due volte il 31/10 notte, rifatta e approvata
// (8,6) da un revisore nuovo il 1/11: accesa per tutti. Si spegne con ?beta=-tavoli.
export default async function RistoratorePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const sp = await searchParams;
  const giorni = PERIODI.find((p) => String(p) === sp.giorni) ?? 30;

  let dati = await e2eDati(id);
  if (!dati) {
    if (!(await puoGestireLocale(id))) notFound();
    dati = await carica(id, giorni);
    if (!dati) notFound();
  }
  const p = computeRistoratore(dati, giorni);
  const reel = daiReel(dati.reel ?? [], dati.attesa, dati.locale.id, giorni);
  return <Pannello reel={reel} p={p} locale={dati.locale} citta={dati.citta} verificato={dati.verificato} base={`/ristoratore/${id}`} avviso={dati.avviso} serate={dati.serate} prenotazioni={sp.beta === "-tavoli" ? null : dati.prenotazioni} passaparola={dati.passaparola ?? 0} vista={typeof sp.vista === "string" ? sp.vista : undefined} />;
}

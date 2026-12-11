import { cache } from "react";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { metri } from "@/lib/gusti";
import { tipoLocale, localeDiTipo, TIPI_LOCALE, type TipoLocale } from "@/lib/tipi-locale";
import { OPINION_DISLIKE } from "@/lib/tags";
import type { MappaGusto } from "@/lib/mappa-gusto";

// "Scoperti su Mapetite" in home (Lorenzo 2/12, blocco 2 "Scoperta", passi 1 e 2): posti veri che chi usa Mapetite
// ha salvato nella tua città e che tu non hai ancora, ognuno con il verdetto Mapetite già in cache e un "perché per
// te" fatto solo di dati veri (i tuoi gusti, poco conosciuto, quante persone l'hanno salvato). Zero chiamate Google.
// Privacy: mai chi l'ha salvato; contano solo i salvati senza lucchetto ("Solo per me") e senza 👎; il numero di
// persone si dice solo da 2 in su. Ordine (VISIONE.md): i tuoi gusti e i poco conosciuti prima, mai la fama.

export type Scoperto = {
  id: string; // UUID Mapetite: la pagina del locale (/locali/[id]) accetta solo quello (con l'id Google dava 404)
  name: string;
  category: string | null;
  lat: number;
  lng: number;
  verdict: string;
  perche: string | null;
  // Proposta 135 «Ci tornano» (11/12): persone diverse che ci sono tornate (2+ visite), solo da MIN_TORNATI in su
  // (sotto: 0, e non si dice niente). Filtro ed etichetta, mai ordine.
  tornati: number;
  // Fuori dagli 8 della fila normale: si vede solo con la pillola «↻ Ci tornano» accesa.
  soloRitorni?: boolean;
};

const CENTRI: Record<string, { lat: number; lng: number }> = {
  Roma: { lat: 41.8986, lng: 12.4768 },
  Milano: { lat: 45.4642, lng: 9.19 },
};
const RAGGIO = 15_000;
const MAX = 8;
export const MIN_PERSONE = 2;
export const MIN_TORNATI = 3;
// Tipi "famosi" (alta cucina, rooftop): a chi ha scelto le chicche scendono, non spariscono.
const FAMOSI = /fine_dining|rooftop|terrazz/i;

type Riga = { id: string; google_place_id: string | null; name: string; category: string | null; lat: number; lng: number; rating: number | null; poco_conosciuto: boolean | null; business_status?: string | null };
type Candidato = Riga & { verdict: string; persone: number; tornati?: number };

// «Non mi va più» come segnale di gusto (proposta 133, passo 3, 11/12): un tipo di posto che hai scartato (👎, con o
// senza visita) almeno MIN_SCARTATI volte, e più spesso di quanti ne tieni (salvati senza 👎, provati o da provare:
// il salvataggio è il segnale principale, revisore 11/12), scende in fondo a «Scoperti».
// Scende, non sparisce (nel dubbio il posto resta), e non si dice mai «Tra i tuoi gusti». Un 👎 solo non basta:
// potrebbe essere il posto, non il tipo.
export const MIN_SCARTATI = 2;
type MioSalvato = { name: string | null; category: string | null; tags: string[] | null };

/** Gli id dei tipi di locale scartati in modo ricorrente (funzione pura: la prova il giro). */
export function tipiScartati(miei: MioSalvato[]): Set<string> {
  const no = new Map<string, number>();
  const si = new Map<string, number>();
  for (const m of miei) {
    if (!m.name) continue;
    const giu = m.tags?.includes(OPINION_DISLIKE) ?? false;
    for (const t of TIPI_LOCALE) {
      if (!localeDiTipo(t, { name: m.name, category: m.category })) continue;
      const conta = giu ? no : si;
      conta.set(t.id, (conta.get(t.id) ?? 0) + 1);
    }
  }
  return new Set([...no].filter(([id, n]) => n >= MIN_SCARTATI && n > (si.get(id) ?? 0)).map(([id]) => id));
}

/** Ordine e "perché per te" (funzione pura: la prova il giro con i dati finti). */
export function scegliScoperti(cands: Candidato[], gusto: MappaGusto | null, scartati: ReadonlySet<string> = new Set()): Scoperto[] {
  const amati = (gusto?.amati ?? []).map(tipoLocale).filter((t): t is TipoLocale => !!t);
  const chicche = gusto?.scoperta === "chicche";
  const tipiNo = TIPI_LOCALE.filter((t) => scartati.has(t.id));
  const valutati = cands.map((c) => {
    const scartato = tipiNo.some((t) => localeDiTipo(t, c));
    const amato = amati.find((t) => localeDiTipo(t, c)) ?? null;
    const tipo = scartato ? null : amato;
    let punti = 0;
    // Il gusto dichiarato pesa più di due 👎: un tipo amato e scartato perde solo il «Tra i tuoi gusti».
    if (scartato && !amato) punti -= 4;
    if (tipo) punti += 3;
    if (c.poco_conosciuto) punti += 2;
    if (chicche && FAMOSI.test(`${c.category ?? ""} ${c.name}`)) punti -= 2;
    // Il voto solo per spareggiare (mai il numero di recensioni: premierebbe i più turistici).
    punti += (c.rating ?? 4) / 10;
    const perche = tipo
      ? `Tra i tuoi gusti: ${tipo.label.toLowerCase()}`
      : c.poco_conosciuto
        ? "Poco conosciuto"
        : c.persone >= 2
          ? `Salvato da ${c.persone} persone su Mapetite`
          : null;
    return { c, punti, perche };
  });
  valutati.sort((a, b) => b.punti - a.punti);
  const tornati = (c: Candidato) => ((c.tornati ?? 0) >= MIN_TORNATI ? c.tornati ?? 0 : 0);
  const base = valutati.slice(0, MAX);
  // «↻ Ci tornano» (proposta 135): fino a MAX posti dove sono tornate almeno 3 persone, nello STESSO ordine dei gusti
  // (il numero non sposta niente). Quelli già tra gli 8 non si ripetono; gli altri arrivano con soloRitorni.
  const extra = valutati.slice(MAX).filter((v) => tornati(v.c) > 0).slice(0, Math.max(0, MAX - base.filter((v) => tornati(v.c) > 0).length));
  const fuori = new Set(extra.map((v) => v.c.id));
  return [...base, ...extra].map(({ c, perche }) => ({
    id: c.id, name: c.name, category: c.category, lat: Number(c.lat), lng: Number(c.lng), verdict: c.verdict, perche, tornati: tornati(c),
    ...(fuori.has(c.id) ? { soloRitorni: true } : {}),
  }));
}

// I tuoi salvati, con i loro 👎 (una lettura sola anche quando la home chiede Roma e Milano).
const loadScartati = cache(async (userId: string | null): Promise<Set<string>> => {
  if (!userId) return new Set();
  if (process.env.NODE_ENV === "development" && process.env.E2E_FAKE_USER) {
    const raw = (await cookies()).get("e2e_scartati")?.value;
    try { return tipiScartati(raw ? (JSON.parse(decodeURIComponent(raw)) as MioSalvato[]) : []); } catch { return new Set(); }
  }
  try {
    const db = createAdminClient();
    const { data, error } = await db.from("saved_places").select("tags, places(name, category)").eq("user_id", userId).limit(2000);
    if (error) { console.error(`[scoperti] scartati: ${error.message}`); return new Set(); }
    type R = { tags: string[] | null; places: { name: string | null; category: string | null } | { name: string | null; category: string | null }[] | null };
    return tipiScartati(((data ?? []) as R[]).flatMap((r) => {
      const p = Array.isArray(r.places) ? r.places[0] : r.places;
      return p ? [{ name: p.name, category: p.category, tags: r.tags }] : [];
    }));
  } catch (e) {
    console.error(`[scoperti] scartati: ${e instanceof Error ? e.message : e}`);
    return new Set();
  }
});

async function finti(): Promise<Candidato[] | null> {
  if (process.env.NODE_ENV !== "development" || !process.env.E2E_FAKE_USER) return null;
  // Nel giro automatico mai il database vero: senza il cookie la sezione non c'è (non disturba gli altri controlli).
  const raw = (await cookies()).get("e2e_scoperti")?.value;
  if (!raw) return [];
  try { return JSON.parse(decodeURIComponent(raw)) as Candidato[]; } catch { return []; }
}

export const loadScoperti = cache(async (userId: string | null, citta: string | null, gusto: MappaGusto | null): Promise<Scoperto[]> => {
  const centro = CENTRI[citta ?? "Roma"] ?? CENTRI.Roma;
  const [fake, scartati] = await Promise.all([finti(), loadScartati(userId)]);
  if (fake) return scegliScoperti(fake.filter((c) => c.persone >= MIN_PERSONE && metri(centro, c) <= RAGGIO), gusto, scartati);
  try {
    const db = createAdminClient();
    const d = 0.15; // ~15 km in latitudine; la distanza vera si controlla sotto
    // 6/12: il conteggio lo fa il database (supabase/migrations/20261206_scoperti_candidati.sql), solo nei dintorni;
    // senza la funzione si torna al vecchio calcolo, che legge tutti i salvati.
    const persone = new Map<string, number>();
    const tornati = new Map<string, number>();
    const rpc = await db.rpc("scoperti_candidati", { p_user: userId, p_lat: centro.lat, p_lng: centro.lng, p_d: d, p_min: MIN_PERSONE });
    if (!rpc.error && Array.isArray(rpc.data)) {
      for (const r of rpc.data as { place_id: string; persone: number; tornati?: number }[]) {
        persone.set(r.place_id, Number(r.persone));
        tornati.set(r.place_id, Number(r.tornati ?? 0));
      }
    } else {
      if (rpc.error) console.error(`[scoperti] funzione: ${rpc.error.message}`);
      const vecchio = await contaInNode(db, userId);
      if (!vecchio) return [];
      for (const [id, n] of vecchio) persone.set(id, n);
    }
    const ids = [...persone.keys()];
    if (ids.length === 0) return [];
    // A blocchi da 150 id (indirizzo corto, revisore 3/12), al massimo 1.500 posti salvati da 2+ persone.
    const blocchi: string[][] = [];
    for (let i = 0; i < Math.min(ids.length, 1500); i += 150) blocchi.push(ids.slice(i, i + 150));
    const letti = await Promise.all(blocchi.map((b) => db.from("places")
      .select("id, google_place_id, name, category, lat, lng, rating, poco_conosciuto, business_status")
      .in("id", b)
      .gte("lat", centro.lat - d).lte("lat", centro.lat + d).gte("lng", centro.lng - d * 1.4).lte("lng", centro.lng + d * 1.4)));
    const errore = letti.find((r) => r.error)?.error;
    if (errore) {
      console.error(`[scoperti] ${errore.message}`);
      return [];
    }
    const posti = letti.flatMap((r) => r.data ?? []);
    const vicini = (posti as Riga[]).filter((p) =>
      p.lat != null && p.lng != null && !/CLOSED/.test(p.business_status ?? "") && metri(centro, { lat: Number(p.lat), lng: Number(p.lng) }) <= RAGGIO);
    const gids = vicini.map((p) => p.google_place_id).filter((x): x is string => !!x);
    if (gids.length === 0) return [];
    const { data: sint } = await db.from("place_synthesis").select("place_id, verdict").in("place_id", gids);
    const verdetti = new Map((sint ?? []).map((s: { place_id: string; verdict: string | null }) => [s.place_id, s.verdict?.trim() ?? ""]));
    // Il verdetto c'è sempre (VISIONE.md): senza, il posto non entra.
    const cands: Candidato[] = vicini.flatMap((p) => {
      const v = p.google_place_id ? verdetti.get(p.google_place_id) : "";
      return v ? [{ ...p, verdict: v, persone: persone.get(p.id)!, tornati: tornati.get(p.id) ?? 0 }] : [];
    });
    return scegliScoperti(cands, gusto, scartati);
  } catch (e) {
    console.error(`[scoperti] ${e instanceof Error ? e.message : e}`);
    return [];
  }
});

// Il calcolo di prima (fino al 6/12), se la funzione SQL non c'è: legge i salvati senza lucchetto e conta in Node.
async function contaInNode(db: ReturnType<typeof createAdminClient>, userId: string | null): Promise<Map<string, number> | null> {
  // Senza i salvati «suggerito» del primo accesso (proposta 130): non sono scoperte delle persone.
  let { data: salvati, error } = await db.from("saved_places").select("user_id, place_id, tags").eq("solo_per_me", false).eq("suggerito", false).limit(50000);
  if (error?.code === "42703" || error?.code === "PGRST204") ({ data: salvati, error } = await db.from("saved_places").select("user_id, place_id, tags").eq("solo_per_me", false).limit(50000));
  if (error || !salvati) {
    if (error) console.error(`[scoperti] ${error.message}`);
    return null;
  }
  const miei = new Set<string>();
  const persone = new Map<string, Set<string>>();
  for (const s of salvati as { user_id: string; place_id: string; tags: string[] | null }[]) {
    if (userId && s.user_id === userId) { miei.add(s.place_id); continue; }
    if (s.tags?.includes(OPINION_DISLIKE)) continue;
    const set = persone.get(s.place_id) ?? new Set<string>();
    set.add(s.user_id);
    persone.set(s.place_id, set);
  }
  // Privacy (revisore 3/12): con pochi utenti un posto salvato da una persona sola direbbe di chi è la lista.
  return new Map([...persone].filter(([id, set]) => set.size >= MIN_PERSONE && !miei.has(id)).map(([id, set]) => [id, set.size]));
}

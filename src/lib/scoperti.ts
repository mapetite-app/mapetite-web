import { cache } from "react";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { metri } from "@/lib/gusti";
import { tipoLocale, localeDiTipo, type TipoLocale } from "@/lib/tipi-locale";
import { OPINION_DISLIKE } from "@/lib/tags";
import type { MappaGusto } from "@/lib/mappa-gusto";

// "Scoperti su Mapetite" in home (Lorenzo 2/12, blocco 2 "Scoperta", passi 1 e 2): posti veri che chi usa Mapetite
// ha salvato nella tua città e che tu non hai ancora, ognuno con il verdetto Mapetite già in cache e un "perché per
// te" fatto solo di dati veri (i tuoi gusti, poco conosciuto, quante persone l'hanno salvato). Zero chiamate Google.
// Privacy: mai chi l'ha salvato; contano solo i salvati senza lucchetto ("Solo per me") e senza 👎; il numero di
// persone si dice solo da 2 in su. Ordine (VISIONE.md): i tuoi gusti e i poco conosciuti prima, mai la fama.

export type Scoperto = {
  id: string; // id Google se c'è (la pagina del locale accetta entrambi), altrimenti UUID Mapetite
  name: string;
  category: string | null;
  lat: number;
  lng: number;
  verdict: string;
  perche: string | null;
};

const CENTRI: Record<string, { lat: number; lng: number }> = {
  Roma: { lat: 41.8986, lng: 12.4768 },
  Milano: { lat: 45.4642, lng: 9.19 },
};
const RAGGIO = 15_000;
const MAX = 8;
// Tipi "famosi" (alta cucina, rooftop): a chi ha scelto le chicche scendono, non spariscono.
const FAMOSI = /fine_dining|rooftop|terrazz/i;

type Riga = { id: string; google_place_id: string | null; name: string; category: string | null; lat: number; lng: number; rating: number | null; poco_conosciuto: boolean | null; business_status?: string | null };
type Candidato = Riga & { verdict: string; persone: number };

/** Ordine e "perché per te" (funzione pura: la prova il giro con i dati finti). */
export function scegliScoperti(cands: Candidato[], gusto: MappaGusto | null): Scoperto[] {
  const amati = (gusto?.amati ?? []).map(tipoLocale).filter((t): t is TipoLocale => !!t);
  const chicche = gusto?.scoperta === "chicche";
  const valutati = cands.map((c) => {
    const tipo = amati.find((t) => localeDiTipo(t, c)) ?? null;
    let punti = 0;
    if (tipo) punti += 3;
    if (c.poco_conosciuto) punti += 2;
    if (chicche && FAMOSI.test(`${c.category ?? ""} ${c.name}`)) punti -= 2;
    if (c.persone >= 2) punti += 1;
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
  return valutati.slice(0, MAX).map(({ c, perche }) => ({ id: c.google_place_id ?? c.id, name: c.name, category: c.category, lat: Number(c.lat), lng: Number(c.lng), verdict: c.verdict, perche }));
}

async function finti(): Promise<Candidato[] | null> {
  if (process.env.NODE_ENV !== "development" || !process.env.E2E_FAKE_USER) return null;
  // Nel giro automatico mai il database vero: senza il cookie la sezione non c'è (non disturba gli altri controlli).
  const raw = (await cookies()).get("e2e_scoperti")?.value;
  if (!raw) return [];
  try { return JSON.parse(decodeURIComponent(raw)) as Candidato[]; } catch { return []; }
}

export const loadScoperti = cache(async (userId: string | null, citta: string | null, gusto: MappaGusto | null): Promise<Scoperto[]> => {
  const centro = CENTRI[citta ?? "Roma"] ?? CENTRI.Roma;
  const fake = await finti();
  if (fake) return scegliScoperti(fake.filter((c) => metri(centro, c) <= RAGGIO), gusto);
  try {
    const db = createAdminClient();
    const [{ data: posti, error }, { data: salvati, error: e2 }] = await Promise.all([
      db.from("places").select("id, google_place_id, name, category, lat, lng, rating, poco_conosciuto, business_status").limit(2000),
      db.from("saved_places").select("user_id, place_id, tags, solo_per_me").limit(20000),
    ]);
    if (error || e2 || !posti || !salvati) {
      if (error || e2) console.error(`[scoperti] ${(error ?? e2)?.message}`);
      return [];
    }
    const miei = new Set<string>();
    const persone = new Map<string, Set<string>>();
    for (const s of salvati as { user_id: string; place_id: string; tags: string[] | null; solo_per_me: boolean | null }[]) {
      if (userId && s.user_id === userId) { miei.add(s.place_id); continue; }
      if (s.solo_per_me || s.tags?.includes(OPINION_DISLIKE)) continue;
      const set = persone.get(s.place_id) ?? new Set<string>();
      set.add(s.user_id);
      persone.set(s.place_id, set);
    }
    const vicini = (posti as Riga[]).filter((p) =>
      p.lat != null && p.lng != null && !miei.has(p.id) && persone.has(p.id) &&
      !/CLOSED/.test(p.business_status ?? "") && metri(centro, { lat: Number(p.lat), lng: Number(p.lng) }) <= RAGGIO);
    const gids = vicini.map((p) => p.google_place_id).filter((x): x is string => !!x);
    if (gids.length === 0) return [];
    const { data: sint } = await db.from("place_synthesis").select("place_id, verdict").in("place_id", gids);
    const verdetti = new Map((sint ?? []).map((s: { place_id: string; verdict: string | null }) => [s.place_id, s.verdict?.trim() ?? ""]));
    // Il verdetto c'è sempre (VISIONE.md): senza, il posto non entra.
    const cands: Candidato[] = vicini.flatMap((p) => {
      const v = p.google_place_id ? verdetti.get(p.google_place_id) : "";
      return v ? [{ ...p, verdict: v, persone: persone.get(p.id)!.size }] : [];
    });
    return scegliScoperti(cands, gusto);
  } catch (e) {
    console.error(`[scoperti] ${e instanceof Error ? e.message : e}`);
    return [];
  }
});

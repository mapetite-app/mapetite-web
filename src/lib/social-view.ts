import { isStateTag, OPINION_DISLIKE } from "@/lib/tags";
import type { MapSpot } from "@/components/mappa-persona";

// Funzioni pure per le pagine social (profilo pubblico, mappa di una persona, feed).
type SavedLike = {
  place_id: string;
  name: string;
  category: string | null;
  lat: number | null;
  lng: number | null;
  tags: string[] | null;
};

export const VISITED = "Già visitato";
export const WANT = "Da provare";

export const isVisited = (s: { tags: string[] | null }) => !!s.tags?.includes(VISITED);

// Revisore 14/11: profilo e "La mappa di…" contano i posti dalla stessa fonte, le righe pubbliche che si vedono
// sotto (così "10 provati" in alto non diventa "2 provati" sulla mappa). Solo se le righe sono state tagliate
// al massimo letto (limite) valgono i contatori del profilo.
export function contaStati(
  rows: { tags: string[] | null }[],
  contatori: { visitati: number; da_provare: number },
  limite: number,
): { provati: number; daProvare: number } {
  if (rows.length >= limite) return { provati: contatori.visitati, daProvare: contatori.da_provare };
  const provati = rows.filter(isVisited).length;
  return { provati, daProvare: rows.length - provati };
}

export function mapSpots(rows: SavedLike[]): MapSpot[] {
  return rows.flatMap((r) =>
    r.lat != null && r.lng != null && Number.isFinite(r.lat) && Number.isFinite(r.lng)
      ? [{ id: r.place_id, name: r.name, category: r.category, lat: Number(r.lat), lng: Number(r.lng), visited: isVisited(r) }]
      : [],
  );
}

/** Raccolte pubbliche = i tag scelti dalla persona (esclusi stati e opinioni), con quanti posti. */
export function publicCollections(rows: SavedLike[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const r of rows) for (const t of r.tags ?? []) if (!isStateTag(t)) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "it"));
}

/** "1 posto" / "3 posti" e simili. */
export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Feed: righe consecutive della stessa persona diventano un gruppo ("Giulia ha salvato X e altri 2 posti"). */
export function groupActivity<T extends { user_id: string }>(rows: T[], maxGroups = 20): T[][] {
  const groups: T[][] = [];
  for (const r of rows) {
    const last = groups[groups.length - 1];
    if (last && last[0].user_id === r.user_id) last.push(r);
    else groups.push([r]);
  }
  return groups.slice(0, maxGroups);
}

/** "oggi", "ieri", "3 giorni fa", "12 set". */
export function whenLabel(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = (x: Date) => Math.floor(new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime() / 86400000);
  const diff = day(now) - day(d);
  if (diff <= 0) return "oggi";
  if (diff === 1) return "ieri";
  if (diff < 7) return `${diff} giorni fa`;
  return d.toLocaleDateString("it-IT", { day: "numeric", month: "short" });
}

// ── Profilo di un'altra persona (8/11) ───────────────────────────────────────
// Solo righe già pubbliche (vista salvati_pubblici: niente note, niente "Non fa per me").

export const LIKED = "Mi è piaciuto";

/**
 * "Gli è piaciuto": prima i posti in cima alla sua classifica (i primi 3 di ogni città, in ordine),
 * poi quelli segnati "👍 Mi è piaciuto", dal più recente. Mai un posto non provato.
 */
export function likedPlaces<T extends { place_id: string; tags: string[] | null; created_at: string }>(
  rows: T[],
  tops: string[] = [],
  max = 10,
): T[] {
  const visited = rows.filter(isVisited);
  const byId = new Map(visited.map((r) => [r.place_id, r]));
  const out: T[] = tops.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
  const seen = new Set(out.map((r) => r.place_id));
  const tagged = visited
    .filter((r) => !seen.has(r.place_id) && !!r.tags?.includes(LIKED))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return [...out, ...tagged].slice(0, max);
}

/** Posti provati, dal più recente (data in cui l'ha salvato: il giorno della visita resta privato). */
export function recentVisited<T extends { tags: string[] | null; created_at: string }>(rows: T[]): T[] {
  return rows.filter(isVisited).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** I tipi di locale che salva di più (etichetta già tradotta), con quanti posti; solo da 2 in su. */
export function topTypes<T extends { category: string | null }>(rows: T[], label: (c: string | null) => string | null, max = 4, min = 2): { tipo: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const r of rows) {
    const t = label(r.category);
    if (t) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, n]) => n >= min)
    .map(([tipo, count]) => ({ tipo, count }))
    .sort((a, b) => b.count - a.count || a.tipo.localeCompare(b.tipo, "it"))
    .slice(0, max);
}

/** Filtro della ricerca nei suoi posti: nome, tipo o città, senza accenti né maiuscole. */
export function matchesQuery(text: string, query: string): boolean {
  const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const q = norm(query.trim());
  return q === "" || norm(text).includes(q);
}

// "Noi due" (proposta 110, 3/12): per una serata con un amico, i posti dove andare insieme, solo dai dati di tutti e due
// (i suoi posti pubblici, i miei tag). Prima quelli che volete provare tutti e due, poi un 👍 dell'uno sul "da provare"
// dell'altro. Mai i "Non fa per me" di nessuno dei due.
export type MotivoNoiDue = "entrambi" | "piaciuto-a-lui" | "piaciuto-a-me";
export function noiDue<T extends { place_id: string; tags: string[] | null; created_at: string }>(
  suoi: T[],
  mieiTag: Record<string, string[]>,
  max = 6,
): (T & { motivo: MotivoNoiDue })[] {
  const vuole = (t: string[] | null | undefined) => !(t ?? []).includes("Già visitato") && !(t ?? []).includes("Non fa per me");
  const piace = (t: string[] | null | undefined) => !!t && t.includes("Già visitato") && t.includes(LIKED) && !t.includes("Non fa per me");
  const out: (T & { motivo: MotivoNoiDue })[] = [];
  const ordine: MotivoNoiDue[] = ["entrambi", "piaciuto-a-lui", "piaciuto-a-me"];
  for (const motivo of ordine) {
    const righe = suoi
      .filter((p) => {
        const miei = mieiTag[p.place_id];
        if (!miei || out.some((o) => o.place_id === p.place_id)) return false;
        if (motivo === "entrambi") return vuole(p.tags) && vuole(miei);
        if (motivo === "piaciuto-a-lui") return piace(p.tags) && vuole(miei);
        return vuole(p.tags) && piace(miei);
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    out.push(...righe.map((r) => ({ ...r, motivo })));
  }
  return out.slice(0, max);
}

/**
 * "Gusti in comune" (proposta 109, Beli "Match Score"): sul profilo di un altro, quanti posti abbiamo salvato tutti
 * e due e quanti sono piaciuti (👍 dopo esserci stati) a entrambi. Solo dati veri, niente percentuali inventate:
 * sotto i 5 posti in comune null (il numero direbbe poco). "Non fa per me" non conta come gusto in comune.
 */
export const MIN_IN_COMUNE = 5;
export function gustiInComune(suoi: { place_id: string; tags: string[] | null }[], mieiTag: Record<string, string[]>): { posti: number; piaciuti: number } | null {
  const no = (t: string[] | null | undefined) => (t ?? []).includes(OPINION_DISLIKE);
  const piace = (t: string[] | null | undefined) => !!t && t.includes("Già visitato") && t.includes(LIKED) && !no(t);
  const comuni = suoi.filter((p) => mieiTag[p.place_id] && !no(p.tags) && !no(mieiTag[p.place_id]));
  const posti = new Set(comuni.map((p) => p.place_id)).size;
  if (posti < MIN_IN_COMUNE) return null;
  const piaciuti = new Set(comuni.filter((p) => piace(p.tags) && piace(mieiTag[p.place_id])).map((p) => p.place_id)).size;
  return { posti, piaciuti };
}

import { loadAmiciMappa, loadVerdetti, myPlaceIds } from "@/lib/social";
import { personName } from "@/lib/handle";
import { OPINION_DISLIKE, OPINION_LIKE } from "@/lib/tags";

// I posti degli amici (chi segui) raggruppati per locale: usati da "La mappa degli amici" (/amici/mappa) e da
// "＋ Amici" sulla mappa dei Salvati (proposta 121, /api/amici/posti). Un posto scelto da più amici è uno solo
// ("di Giulia e Marco"); un 👎 dell'amico non è un consiglio. Zero Google: salvati pubblici e verdetti in cache.

export type Chi = { id: string; nome: string; handle: string; provato: boolean; piaciuto: boolean };
export type PostoAmici = {
  id: string; name: string; category: string | null; address: string | null; lat: number; lng: number;
  chi: Chi[]; mio: boolean; verdetto: string | null; quando: string;
};
export type AmicoMappa = { id: string; nome: string; handle: string; display_name: string | null; n: number };

const VISITATO = "Già visitato";

export async function postiDegliAmici(viewer: string): Promise<{ stato: "in-arrivo" } | { stato: "ok"; posti: PostoAmici[]; amici: AmicoMappa[]; seguiNessuno: boolean }> {
  const [dati, miei] = await Promise.all([loadAmiciMappa(viewer), myPlaceIds(viewer)]);
  if (dati.stato !== "ok") return { stato: "in-arrivo" };

  const nomi = new Map(dati.seguiti.map((p) => [p.id, personName(p).split(/\s+/)[0]]));
  const posti = new Map<string, PostoAmici>();
  for (const s of dati.salvati) {
    if (s.tags?.includes(OPINION_DISLIKE) || s.lat == null || s.lng == null) continue;
    const p = posti.get(s.place_id) ?? {
      id: s.place_id, name: s.name, category: s.category, address: s.address, lat: Number(s.lat), lng: Number(s.lng),
      chi: [], mio: miei.has(s.place_id), verdetto: null, quando: s.created_at,
    };
    posti.set(s.place_id, p);
    if (p.chi.some((c) => c.id === s.user_id)) continue;
    p.chi.push({
      id: s.user_id,
      nome: nomi.get(s.user_id) ?? personName(s).split(/\s+/)[0],
      handle: s.handle,
      provato: !!s.tags?.includes(VISITATO),
      piaciuto: !!s.tags?.includes(OPINION_LIKE),
    });
    if (s.created_at > p.quando) p.quando = s.created_at;
  }
  // Prima chi c'è stato davvero (il suo nome viene per primo sulla card).
  for (const p of posti.values()) p.chi.sort((a, b) => Number(b.provato) - Number(a.provato));
  const lista = [...posti.values()].sort((a, b) => b.quando.localeCompare(a.quando));
  // Verdetto Mapetite (testo nostro, in cache) dei posti nuovi più recenti: loadVerdetti ne legge al massimo 60.
  const verdetti = await loadVerdetti(lista.filter((p) => !p.mio).map((p) => p.id));
  for (const p of lista) p.verdetto = verdetti[p.id] ?? null;

  const nuovi = lista.filter((p) => !p.mio);
  const amici = dati.seguiti
    .map((p) => ({ id: p.id, nome: personName(p).split(/\s+/)[0], handle: p.handle, display_name: p.display_name, n: nuovi.filter((x) => x.chi.some((c) => c.id === p.id)).length }))
    .filter((a) => a.n > 0)
    .sort((a, b) => b.n - a.n);
  return { stato: "ok", posti: lista, amici, seguiNessuno: dati.seguiti.length === 0 };
}

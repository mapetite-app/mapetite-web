import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { loadAmiciMappa, loadVerdetti, myPlaceIds, viewerId } from "@/lib/social";
import { personName } from "@/lib/handle";
import { OPINION_DISLIKE, OPINION_LIKE } from "@/lib/tags";
import { cityFromAddress } from "@/lib/city";
import { createClient } from "@/lib/supabase/server";
import AmiciMappa, { type PostoAmici } from "./amici-mappa";

// "La mappa degli amici" (Lorenzo 2/12, blocchi 1 e 2; come la mappa degli amici di Mapstr): su una mappa sola tutti
// i posti pubblici delle persone che segui, che tu non hai ancora. Un posto scelto da più amici è un segnalino solo
// ("di Giulia e Marco"). Tocco: la card del feed con "＋" Salva tra i tuoi Da provare. Zero chiamate Google; una
// apertura della mappa contata nel tetto Mapbox (useAperturaMapbox).

export const metadata: Metadata = { title: "La mappa degli amici · Mapetite" };

const VISITATO = "Già visitato";

async function cittaProfilo(userId: string): Promise<string | null> {
  if (process.env.NODE_ENV === "development" && process.env.E2E_FAKE_USER) {
    try { return JSON.parse(decodeURIComponent((await cookies()).get("e2e_gusto")?.value ?? "null"))?.city ?? null; } catch { return null; }
  }
  const { data } = await (await createClient()).from("profiles").select("city").eq("id", userId).maybeSingle();
  return (data as { city?: string | null } | null)?.city ?? null;
}

export default async function AmiciMappaPage() {
  const viewer = await viewerId();
  if (!viewer) redirect("/login?next=%2Famici%2Fmappa");
  const [dati, miei, citta] = await Promise.all([loadAmiciMappa(viewer), myPlaceIds(viewer), cittaProfilo(viewer)]);
  if (dati.stato !== "ok") redirect("/amici");

  const nomi = new Map(dati.seguiti.map((p) => [p.id, personName(p).split(/\s+/)[0]]));
  const posti = new Map<string, PostoAmici>();
  for (const s of dati.salvati) {
    // Un 👎 dell'amico non è un consiglio (come "Dai tuoi amici" in home).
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

  // Dove aprire la mappa: la tua città se ci sono posti lì, altrimenti la città con più posti nuovi.
  const nuovi = lista.filter((p) => !p.mio);
  const conta = new Map<string, number>();
  for (const p of nuovi) { const c = cityFromAddress(p.address); if (c) conta.set(c, (conta.get(c) ?? 0) + 1); }
  const stessa = (a: string | null, b: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
  const casa = [...conta.keys()].find((c) => stessa(c, citta)) ?? [...conta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const amici = dati.seguiti
    .map((p) => ({ id: p.id, nome: personName(p).split(/\s+/)[0], handle: p.handle, display_name: p.display_name, n: nuovi.filter((x) => x.chi.some((c) => c.id === p.id)).length }))
    .filter((a) => a.n > 0)
    .sort((a, b) => b.n - a.n);

  return <AmiciMappa userId={viewer} posti={lista} amici={amici} citta={casa} seguiNessuno={dati.seguiti.length === 0} />;
}

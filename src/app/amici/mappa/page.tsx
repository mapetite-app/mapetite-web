import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { viewerId } from "@/lib/social";
import { postiDegliAmici } from "@/lib/amici-posti";
import { cityFromAddress } from "@/lib/city";
import { createClient } from "@/lib/supabase/server";
import AmiciMappa from "./amici-mappa";

// "La mappa degli amici" (Lorenzo 2/12, blocchi 1 e 2; come la mappa degli amici di Mapstr): su una mappa sola tutti
// i posti pubblici delle persone che segui, che tu non hai ancora. Un posto scelto da più amici è un segnalino solo
// ("di Giulia e Marco"). Tocco: la card del feed con "＋" Salva tra i tuoi Da provare. Zero chiamate Google; una
// apertura della mappa contata nel tetto Mapbox (useAperturaMapbox).

export const metadata: Metadata = { title: "La mappa degli amici · Mapetite" };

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
  const [dati, citta] = await Promise.all([postiDegliAmici(viewer), cittaProfilo(viewer)]);
  if (dati.stato !== "ok") redirect("/amici");
  const lista = dati.posti;

  // Dove aprire la mappa: la tua città se ci sono posti lì, altrimenti la città con più posti nuovi.
  const nuovi = lista.filter((p) => !p.mio);
  const conta = new Map<string, number>();
  for (const p of nuovi) { const c = cityFromAddress(p.address); if (c) conta.set(c, (conta.get(c) ?? 0) + 1); }
  const stessa = (a: string | null, b: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
  const casa = [...conta.keys()].find((c) => stessa(c, citta)) ?? [...conta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  return <AmiciMappa userId={viewer} posti={lista} amici={dati.amici} citta={casa} seguiNessuno={dati.seguiNessuno} />;
}

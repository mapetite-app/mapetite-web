import { NextResponse } from "next/server";
import { loadFeed, loadMiePersone, mieiTagPerPosto, viewerId } from "@/lib/social";
import { trovaNovita, ultimaNovita } from "@/lib/amici-novita";

// Proposta 118 (6/12): il pallino «novità» su Amici nella barra. Risponde solo l'ora della novità più recente
// (stesse regole di «Novità per te» in /amici), mai nomi o posti: il confronto con l'ultima visita ad Amici lo fa il
// telefono. Zero Google; le stesse letture di Amici, una volta all'apertura dell'app.
export async function GET() {
  const nessuna = NextResponse.json({ ultima: null }, { headers: { "Cache-Control": "private, no-store" } });
  const viewer = await viewerId();
  if (!viewer) return nessuna;
  try {
    const feed = await loadFeed(viewer);
    if (feed.stato === "in-arrivo") return nessuna;
    const [persone, mieiTag] = await Promise.all([
      loadMiePersone().then((x) => x ?? []),
      feed.attivita.length > 0 ? mieiTagPerPosto(viewer) : Promise.resolve({} as Record<string, string[]>),
    ]);
    const ultima = ultimaNovita(trovaNovita(persone, feed.attivita, mieiTag));
    return NextResponse.json({ ultima }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    console.error(`[amici-novita] ${e instanceof Error ? e.message : String(e)}`);
    return nessuna;
  }
}

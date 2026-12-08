import { NextResponse } from "next/server";
import { loadFeed, loadMiePersone, mieiTagPerPosto, viewerId } from "@/lib/social";
import { trovaNovita, ultimaNovita } from "@/lib/amici-novita";
import { mieDomande } from "@/lib/chiedi-amici-server";
import { optInServer } from "@/lib/beta-server";

const cookieDi = (request: Request, nome: string) =>
  request.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${nome}=`))?.slice(nome.length + 1) ?? null;

// Proposta 118 (6/12): il pallino «novità» su Amici nella barra. Risponde solo l'ora della novità più recente
// (stesse regole di «Novità per te» in /amici), mai nomi o posti: il confronto con l'ultima visita ad Amici lo fa il
// telefono. Zero Google; le stesse letture di Amici, una volta all'apertura dell'app.
export async function GET(request: Request) {
  const nessuna = NextResponse.json({ ultima: null }, { headers: { "Cache-Control": "private, no-store" } });
  const viewer = await viewerId();
  if (!viewer) return nessuna;
  try {
    const feed = await loadFeed(viewer);
    if (feed.stato === "in-arrivo") return nessuna;
    const [persone, mieiTag, domande] = await Promise.all([
      loadMiePersone().then((x) => x ?? []),
      feed.attivita.length > 0 ? mieiTagPerPosto(viewer) : Promise.resolve({} as Record<string, string[]>),
      // «Ti hanno risposto» (8/12), solo se «Chiedi agli amici» non è spenta su questo telefono (come in /amici).
      optInServer("chiedi", null, cookieDi(request, "mapetite.beta"), true) ? mieDomande(viewer).catch(() => []) : Promise.resolve([]),
    ]);
    const ultima = ultimaNovita(trovaNovita(persone, feed.attivita, mieiTag, new Date(), domande));
    return NextResponse.json({ ultima }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    console.error(`[amici-novita] ${e instanceof Error ? e.message : String(e)}`);
    return nessuna;
  }
}

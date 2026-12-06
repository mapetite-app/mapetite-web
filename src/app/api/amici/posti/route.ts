import { NextResponse } from "next/server";
import { viewerId } from "@/lib/social";
import { postiDegliAmici } from "@/lib/amici-posti";

// Proposta 121 (6/12): "＋ Amici" sulla mappa dei Salvati. I posti pubblici di chi segui che tu non hai ancora,
// con le stesse regole di /amici/mappa. Letto solo al primo tocco sulla pillola: zero Google, nessuna apertura
// Mapbox in più (i segnalini stanno sulla mappa già aperta).
export async function GET() {
  const vuoto = (seguiNessuno: boolean) => NextResponse.json({ posti: [], seguiNessuno }, { headers: { "Cache-Control": "private, no-store" } });
  const viewer = await viewerId();
  if (!viewer) return vuoto(true);
  try {
    const r = await postiDegliAmici(viewer);
    if (r.stato !== "ok") return vuoto(false);
    const posti = r.posti.filter((p) => !p.mio).map((p) => ({ id: p.id, name: p.name, category: p.category, address: p.address, lat: p.lat, lng: p.lng, chi: p.chi, verdetto: p.verdetto }));
    return NextResponse.json({ posti, seguiNessuno: r.seguiNessuno }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    console.error(`[amici-posti] ${e instanceof Error ? e.message : String(e)}`);
    return vuoto(false);
  }
}

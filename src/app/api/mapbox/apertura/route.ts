import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Tetto mensile Mapbox (Lorenzo, 1/12/2026; supabase/migrations/20261201b_mapbox_tetto.sql).
// Il browser chiama qui prima di aprire una mappa: conta l'apertura e dice se la mappa può aprirsi.
// Se il conteggio non riesce (database irraggiungibile, migrazione mancante) la mappa si apre lo stesso:
// il tetto (45.000) lascia 5.000 aperture di margine sotto le 50.000 gratuite.
// Nel giro automatico (sviluppo con E2E_FAKE_USER) non si conta: lì Mapbox è finto (scripts/e2e/blocca-mapbox.mjs).

export const dynamic = "force-dynamic";

type Riga = { aperture: number; tetto: number; pausa: boolean };

export async function POST() {
  if (process.env.NODE_ENV === "development" && process.env.E2E_FAKE_USER) {
    return NextResponse.json({ pausa: false, simulato: true });
  }
  try {
    const { data, error } = await createAdminClient().rpc("mapbox_apertura");
    const r = (Array.isArray(data) ? data[0] : data) as Riga | null;
    if (error || !r) {
      console.error("[mapbox-tetto] conteggio non riuscito:", error?.message ?? "nessuna riga");
      return NextResponse.json({ pausa: false, errore: true });
    }
    if (r.pausa) console.warn(`[mapbox-tetto] mappa in pausa: ${r.aperture}/${r.tetto} aperture questo mese`);
    return NextResponse.json({ pausa: r.pausa, aperture: r.aperture, tetto: r.tetto });
  } catch (e) {
    console.error("[mapbox-tetto] conteggio non riuscito:", e instanceof Error ? e.message : e);
    return NextResponse.json({ pausa: false, errore: true });
  }
}

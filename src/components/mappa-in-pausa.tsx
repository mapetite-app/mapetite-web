"use client";

import type { CSSProperties } from "react";
import { primoDelMeseDopo, type StatoMapbox } from "@/lib/mapbox-tetto";

// Al posto della mappa mentre aspetta il via libera del tetto Mapbox (sfondo neutro, nessun testo) o quando il
// tetto del mese è raggiunto (src/lib/mapbox-tetto.ts). Il resto della pagina (elenco, ricerca, salvati) funziona.
export default function MappaInPausa({ stato, style, className = "" }: { stato: Exclude<StatoMapbox, "ok">; style?: CSSProperties; className?: string }) {
  return (
    <div
      data-testid={stato === "pausa" ? "mappa-in-pausa" : "mappa-attesa"}
      style={style}
      className={`flex items-center justify-center bg-surface ${className}`}
    >
      {stato === "pausa" && (
        <p className="max-w-[16rem] px-4 text-center text-sm text-text-muted">
          Mappa in pausa fino al {primoDelMeseDopo()}. Elenco, ricerca e salvati funzionano.
        </p>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { segnaVisitaFuori } from "@/lib/diario-write";
import { oggiRoma } from "@/lib/community-write";
import { trackFeature } from "@/lib/track";

// «I tuoi posti fissi» (12/12): «+ Oggi» segna un ritorno senza aprire la scheda. Una visita per giorno: un secondo
// tocco lo stesso giorno non conta. Il numero accanto si aggiorna subito.
export default function TornatoOggi({ userId, placeId, visite }: { userId: string; placeId: string; visite: number }) {
  const [stato, setStato] = useState<{ volte: number; fatto: boolean; errore?: boolean }>({ volte: visite, fatto: false });
  const [inCorso, setInCorso] = useState(false);
  const tocca = async () => {
    if (inCorso || stato.fatto) return;
    setInCorso(true);
    const v = await segnaVisitaFuori(userId, placeId, oggiRoma(), null);
    setInCorso(false);
    if (!v || v === "senza-posto") { setStato((s) => ({ ...s, errore: true })); return; }
    setStato({ volte: v.volte, fatto: true });
    trackFeature("visita_da_posti_fissi", { stato: v.esito, risultati: v.volte });
  };
  return (
    <span className="flex shrink-0 items-center gap-2">
      <span data-testid="posto-fisso-volte" className="text-xs font-display font-semibold text-accent">↻ {stato.volte} volte</span>
      <button
        type="button"
        data-testid="posto-fisso-oggi"
        aria-label={stato.fatto ? "Segnato: ci sei tornato oggi" : "Ci sono tornato oggi"}
        aria-pressed={stato.fatto}
        disabled={inCorso}
        onClick={tocca}
        className={`min-h-11 min-w-16 rounded-pill border px-3 text-xs font-display font-semibold active:scale-95 ${stato.fatto ? "border-brand bg-brand text-white" : stato.errore ? "border-error text-error" : "border-border bg-white text-brand"}`}
      >
        {stato.fatto ? "✓ Oggi" : stato.errore ? "Riprova" : "+ Oggi"}
      </button>
    </span>
  );
}

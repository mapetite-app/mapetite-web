"use client";

import { useSyncExternalStore, useState } from "react";
import { X } from "lucide-react";
import RendiPubblica from "@/components/rendi-pubblica";
import { trackFeature } from "@/lib/track";
import { HOME_MAPPA_KEY, homeMappaInPausa, leggiInvitoMappa } from "@/lib/invito-mappa";

// "Fai vedere la tua mappa" in home (3/12, Blocco 1 — Lorenzo 2/12: "la parte social"): in produzione 0 profili
// pubblici su 7, quindi Amici e "Dai tuoi amici" restano vuoti. Dentro il riquadro "I tuoi posti" (nessun riquadro
// in più), solo a chi ha almeno 3 posti e la mappa privata. Il consenso resta esplicito: il foglio di /profilo
// mostra cosa vedono gli altri e cosa mai, niente si accende senza il tocco. "Non ora" la nasconde per 30 giorni.
// Un invito solo (4/12): il "Non ora" dell'invito dopo il salvataggio (src/components/invito-mappa.tsx) la toglie
// per sempre, e il "Non ora" di qui ferma anche quello.
const subscribe = () => () => {};
const nascostaOra = () => homeMappaInPausa() || leggiInvitoMappa() === "no";

export default function HomeMappaPubblica({ userId, handle, nome }: { userId: string; handle: string; nome: string }) {
  const nascostaPrima = useSyncExternalStore(subscribe, nascostaOra, () => true);
  const [chiusa, setChiusa] = useState(false);
  if (nascostaPrima || chiusa) return null;
  return (
    // Revisore 3/12: una riga leggera (testo + link), non un secondo pulsante pieno che pesa più di "Stasera?".
    <div data-testid="home-mappa-pubblica" data-invito-mappa className="flex items-center gap-1 border-t border-border pt-2">
      <p className="min-w-0 flex-1 text-[13px] leading-snug text-text-muted">
        <span aria-hidden>🔒 </span>La tua mappa è privata: gli amici non ti trovano.
      </p>
      <span className="flex shrink-0" onClickCapture={(e) => { if ((e.target as HTMLElement).closest('[data-testid="rendi-pubblica"]')) trackFeature("home_mappa_pubblica", { stato: "apri" }); }}>
        <RendiPubblica userId={userId} handleIniziale={handle} nomeIniziale={nome} etichetta="Rendila visibile" leggero />
      </span>
      <button
        type="button"
        data-testid="home-mappa-pubblica-chiudi"
        aria-label="Non ora"
        onClick={() => {
          try { window.localStorage.setItem(HOME_MAPPA_KEY, String(Date.now())); } catch { /* storage non disponibile */ }
          trackFeature("home_mappa_pubblica", { stato: "non-ora" });
          setChiusa(true);
        }}
        className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-text-muted active:opacity-60"
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}

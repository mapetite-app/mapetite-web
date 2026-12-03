"use client";

import { useSyncExternalStore, useState } from "react";
import { X } from "lucide-react";
import RendiPubblica from "@/components/rendi-pubblica";
import { trackFeature } from "@/lib/track";

// "Fai vedere la tua mappa" in home (3/12, Blocco 1 — Lorenzo 2/12: "la parte social"): in produzione 0 profili
// pubblici su 7, quindi Amici e "Dai tuoi amici" restano vuoti. Dentro il riquadro "I tuoi posti" (nessun riquadro
// in più), solo a chi ha almeno 3 posti e la mappa privata. Il consenso resta esplicito: il foglio di /profilo
// mostra cosa vedono gli altri e cosa mai, niente si accende senza il tocco. "Non ora" la nasconde per 30 giorni.
const KEY = "mapetite.home-mappa-pubblica";
const PAUSA_MS = 30 * 24 * 60 * 60 * 1000;
const subscribe = () => () => {};
const nascostaOra = () => {
  try { const t = Number(window.localStorage.getItem(KEY)); return Number.isFinite(t) && t > 0 && Date.now() - t < PAUSA_MS; } catch { return false; }
};

export default function HomeMappaPubblica({ userId, handle, nome }: { userId: string; handle: string; nome: string }) {
  const nascostaPrima = useSyncExternalStore(subscribe, nascostaOra, () => true);
  const [chiusa, setChiusa] = useState(false);
  if (nascostaPrima || chiusa) return null;
  return (
    <div data-testid="home-mappa-pubblica" className="mt-3 border-t border-border pt-3">
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 text-[13px] leading-snug text-text-muted">
          <span className="font-display text-[14px] font-semibold text-text">Mostrala agli amici.</span> Ti trovano col tuo @nome e vedi dove vanno loro.
        </p>
        <button
          type="button"
          data-testid="home-mappa-pubblica-chiudi"
          aria-label="Non ora"
          onClick={() => {
            try { window.localStorage.setItem(KEY, String(Date.now())); } catch { /* storage non disponibile */ }
            trackFeature("home_mappa_pubblica", { stato: "non-ora" });
            setChiusa(true);
          }}
          className="-mr-2 -mt-2.5 flex h-11 w-10 shrink-0 items-center justify-center text-text-muted active:opacity-60"
        >
          <X size={17} aria-hidden />
        </button>
      </div>
      <span className="mt-2 flex" onClickCapture={(e) => { if ((e.target as HTMLElement).closest('[data-testid="rendi-pubblica"]')) trackFeature("home_mappa_pubblica", { stato: "apri" }); }}>
        <RendiPubblica userId={userId} handleIniziale={handle} nomeIniziale={nome} etichetta="Rendi pubblica la mia mappa" />
      </span>
    </div>
  );
}

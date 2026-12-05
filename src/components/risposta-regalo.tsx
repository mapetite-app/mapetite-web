"use client";

import { useState } from "react";
import { trackFeature } from "@/lib/track";

// "Ci sto! Quando?" (proposta 114, 5/12): chi riceve il regalo «Ti porto qui» risponde in un tocco, con il messaggio già
// scritto e due serate da proporre, sul canale che usa già (condivisione del telefono, altrimenti WhatsApp).
// Nessun dato salvato, zero chiamate Google o AI.

const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];

/** Le prossime due serate da proporre: venerdì e sabato che vengono (da venerdì in poi, quelli della settimana dopo). */
export function dueSerate(oggi: Date): [string, string] {
  const g = oggi.getDay();
  const aVenerdi = (5 - g + 7) % 7 || 7;
  const ven = new Date(oggi); ven.setDate(oggi.getDate() + (g === 6 ? 6 : aVenerdi));
  const sab = new Date(ven); sab.setDate(ven.getDate() + 1);
  const f = (d: Date) => `${GIORNI[d.getDay()]} ${d.getDate()}`;
  return [f(ven), f(sab)];
}

export function testoRisposta(posto: string, chi: string | null, oggi: Date): string {
  const [a, b] = dueSerate(oggi);
  return `Ci sto${chi ? `, ${chi}` : ""}! 🎁 ${posto}: quando andiamo? Io potrei ${a} o ${b} sera.`;
}

export default function RispostaRegalo({ posto, chi }: { posto: string; chi: string | null }) {
  const [nota, setNota] = useState<string | null>(null);
  const rispondi = async () => {
    trackFeature("regalo_risposta");
    const text = testoRisposta(posto, chi, new Date());
    try {
      if (typeof navigator.share === "function") { await navigator.share({ text }); return; }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    }
    // Senza "noopener" nelle opzioni (con quello window.open torna sempre null): si stacca a mano.
    const w = window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
    if (w) { w.opener = null; return; }
    await navigator.clipboard?.writeText(text).catch(() => {});
    setNota("Messaggio copiato");
    setTimeout(() => setNota(null), 2500);
  };
  return (
    <>
      <button
        type="button"
        data-testid="regalo-rispondi"
        onClick={() => void rispondi()}
        className="mt-2 inline-flex min-h-10 items-center rounded-pill bg-accent px-4 text-[14px] font-display font-semibold text-white active:scale-[0.98]"
      >
        Ci sto! Quando?
      </button>
      {nota && <span role="status" className="ml-2 text-xs text-brand">{nota}</span>}
    </>
  );
}

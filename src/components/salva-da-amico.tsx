"use client";

import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { browserClient } from "@/lib/supabase/client-lazy";
import { trackFeature } from "@/lib/track";

// "Salva" in un tocco sulle card del feed Amici (blocco 1, passo 4, Lorenzo 2/12): il posto di un amico finisce
// tra i tuoi "Da provare" con "Te l'ha consigliato <nome>". Sta sopra la card (fratello del link, mai dentro:
// un pulsante dentro un link non si può toccare bene). Chi ha già il posto vede "✓ Già tuo", senza azione.
const WANT_TAG = "Da provare";
const TONDO = "absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full shadow-card active:scale-95 transition-transform duration-150";

export default function SalvaDaAmico({ userId, placeId, nome, chi, giaMio }: { userId: string; placeId: string; nome: string; chi: string; giaMio: boolean }) {
  const [stato, setStato] = useState<"idle" | "saving" | "fatto" | "errore">(giaMio ? "fatto" : "idle");
  if (giaMio) {
    return (
      <span data-testid="salva-amico-gia" className="absolute right-3 top-3 z-10 inline-flex h-7 items-center gap-1 rounded-pill bg-white/15 px-2.5 text-[11px] font-display font-semibold text-white">
        <Check size={12} aria-hidden /> Già tuo
      </span>
    );
  }
  if (stato === "fatto") {
    return (
      <span role="status" data-testid="salva-amico-fatto" aria-label={`${nome} salvato tra i tuoi Da provare`} className={`${TONDO} bg-accent text-white`}>
        <Check size={20} strokeWidth={2.5} aria-hidden />
      </span>
    );
  }
  const salva = async () => {
    setStato("saving");
    const client = await browserClient();
    const riga = { user_id: userId, place_id: placeId, tags: [WANT_TAG] };
    const opz = { onConflict: "user_id,place_id", ignoreDuplicates: true } as const;
    let { error } = await client.from("saved_places").upsert({ ...riga, consigliato_da: chi }, opz);
    // Colonna consigliato_da non ancora creata (migrazione 20261115e): si salva senza il nome.
    if (error?.code === "PGRST204" || error?.code === "42703") ({ error } = await client.from("saved_places").upsert(riga, opz));
    if (error) {
      console.error(`[salva-amico] ${error.code ?? ""} ${error.message}`);
      setStato("errore");
      return;
    }
    trackFeature("salva_da_amico", { stato: "salvato" });
    setStato("fatto");
  };
  return (
    <button
      type="button"
      onClick={salva}
      disabled={stato === "saving"}
      data-testid="salva-amico"
      aria-label={stato === "errore" ? `Non salvato: riprova a salvare ${nome}` : `Salva ${nome} tra i tuoi Da provare`}
      className={`${TONDO} bg-white text-brand disabled:opacity-70 ${stato === "errore" ? "ring-2 ring-accent" : ""}`}
    >
      {stato === "errore" ? <span aria-hidden className="text-base font-bold text-accent">!</span> : <Plus size={22} strokeWidth={2.25} aria-hidden />}
    </button>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/client-lazy";
import { trackFeature } from "@/lib/track";

// "Salva tutta la lista" (blocco 2 "Scoperta", passo 3, Lorenzo 2/12): dalla raccolta di un amico, i posti che non
// hai ancora finiscono in un tocco tra i tuoi "Da provare", nella raccolta con lo stesso nome e con "Te l'ha
// consigliato <nome>". Solo dal tocco, mai da solo; quelli che hai già restano come sono (niente sovrascritto).
const WANT_TAG = "Da provare";

export default function SalvaTuttaLista({ userId, placeIds, raccolta, chi }: { userId: string; placeIds: string[]; raccolta: string; chi: string }) {
  const [stato, setStato] = useState<"idle" | "saving" | "fatto" | "errore">("idle");
  const n = placeIds.length;
  if (n === 0) {
    return <p data-testid="salva-lista-gia" className="text-sm font-sans text-text-muted">✓ Hai già tutti questi posti</p>;
  }
  const salva = async () => {
    setStato("saving");
    const client = await browserClient();
    const righe = placeIds.map((place_id) => ({ user_id: userId, place_id, tags: [WANT_TAG, raccolta] }));
    const opz = { onConflict: "user_id,place_id", ignoreDuplicates: true } as const;
    let { error } = await client.from("saved_places").upsert(righe.map((r) => ({ ...r, consigliato_da: chi })), opz);
    // Colonna consigliato_da non ancora creata (migrazione 20261115e): si salva senza il nome.
    if (error?.code === "PGRST204" || error?.code === "42703") ({ error } = await client.from("saved_places").upsert(righe, opz));
    if (error) {
      console.error(`[salva-lista] ${error.code ?? ""} ${error.message}`);
      setStato("errore");
      return;
    }
    trackFeature("salva_lista", { stato: String(n) });
    setStato("fatto");
  };
  if (stato === "fatto") {
    return (
      <p role="status" data-testid="salva-lista-fatto" className="flex min-h-12 items-center gap-2 text-sm font-sans text-text">
        <span className="font-display font-semibold text-brand">✓ {n === 1 ? "1 posto salvato" : `${n} posti salvati`}</span>
        <span className="text-text-muted">in «{raccolta}»</span>
        <Link href="/mappa?vista=salvati" data-testid="salva-lista-vedi" className="ml-auto inline-flex min-h-11 items-center font-display font-semibold text-brand">Vedi</Link>
      </p>
    );
  }
  return (
    <div>
      <button
        type="button"
        onClick={salva}
        disabled={stato === "saving"}
        data-testid="salva-lista"
        className="inline-flex min-h-12 w-full items-center justify-center rounded-pill bg-accent px-5 text-[15px] font-display font-semibold text-white shadow-float active:scale-95 disabled:opacity-70"
      >
        {stato === "saving" ? "Salvo…" : n === 1 ? "📌 Salva il posto che non hai" : `📌 Salva i ${n} posti che non hai`}
      </button>
      <p className="mt-1.5 text-center text-xs font-sans text-text-muted">
        {stato === "errore" ? <span data-testid="salva-lista-errore" className="text-error">Non salvati: riprova.</span> : <>Tra i tuoi Da provare, nella raccolta «{raccolta}»</>}
      </p>
    </div>
  );
}

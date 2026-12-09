"use client";

import { useEffect, useState } from "react";
import { peekPendingSave } from "@/lib/pending-save";

// Accesso o registrazione con dei posti tenuti da parte (proposta 129): ricorda quali passeranno nei salvati.
export default function PendingSaveNote() {
  const [da, setDa] = useState<{ nome: string; n: number } | null>(null);
  useEffect(() => {
    const p = peekPendingSave();
    if (p) setTimeout(() => setDa(p), 0);
  }, []);
  if (!da) return null;
  return (
    <p role="status" data-testid="salva-dopo-accesso" className="mt-6 rounded-btn bg-success/10 px-4 py-3 text-sm font-sans text-success">
      {da.n === 1
        ? <>📌 Appena entri salvo “{da.nome}” nei tuoi salvati.</>
        : <>📌 Appena entri salvo i {da.n} posti che hai tenuto da parte, tra cui “{da.nome}”.</>}
    </p>
  );
}

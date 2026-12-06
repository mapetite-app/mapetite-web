"use client";

import { useEffect, useState } from "react";
import { eNuova, leggiAmiciVisto } from "@/lib/amici-visto";

// Proposta 118: in «Novità per te» il pallino corallo segna le righe arrivate dopo l'ultima visita ad Amici,
// lo stesso della barra in basso: si capisce perché c'era.
export default function NovitaPallino({ quando }: { quando: string }) {
  const [nuova, setNuova] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage si legge solo dopo il montaggio
  useEffect(() => setNuova(eNuova(quando, leggiAmiciVisto())), [quando]);
  if (!nuova) return null;
  return <span data-testid="novita-nuova" aria-label="Nuova" role="img" className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-accent shadow-[0_0_0_1px_rgba(26,60,64,0.35)]" />;
}

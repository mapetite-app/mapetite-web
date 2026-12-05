"use client";

import { useOptIn, type OptInFlag } from "@/lib/beta";

// Le pagine server leggono le scelte "?beta=" dal cookie "mapetite.beta", che scrive solo il codice del telefono
// (src/lib/beta.ts). Sulla home nessun componente lo leggeva: "?beta=-amici-home" valeva solo su quell'indirizzo
// (revisore 5/12). Questo componente non mostra niente: legge la scelta e così la ricorda.
export default function BetaRicorda({ flag }: { flag: OptInFlag }) {
  useOptIn(flag);
  return null;
}

import { optInAttivo, useOptIn } from "./beta";
import { testoSulGlutine } from "./glutine";

// Proposta 91 (quarto revisore 28/11): lo stesso filtro sul glutine anche nelle schermate fuori dalla mappa
// (Stasera, Sorprendimi, assistente, Salvati brevi, "Ti porterei qui"), perché ?beta=celiaco resta salvato nel telefono.
export function verdettoSenzaGlutine(t: string | null | undefined): string | null {
  const x = t?.trim() || null;
  return optInAttivo("celiaco") ? testoSulGlutine(x) : x;
}

export function useTestoGlutine(): (t: string | null | undefined) => string | null {
  const acceso = useOptIn("celiaco");
  return (t) => {
    const x = t?.trim() || null;
    return acceso ? testoSulGlutine(x) : x;
  };
}

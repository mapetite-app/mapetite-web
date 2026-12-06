"use client";

// Proposta 118 (6/12): quando ho aperto Amici l'ultima volta, ricordato su questo telefono (niente database: è solo
// per il pallino). Si scrive quando si esce da Amici, così durante la visita le righe nuove restano segnate.
const KEY = "mapetite.amici.visto";

export function leggiAmiciVisto(): string | null {
  try { return window.localStorage.getItem(KEY); } catch { return null; }
}

export function scriviAmiciVisto(quando: string) {
  try { window.localStorage.setItem(KEY, quando); } catch { /* storage non disponibile: il pallino resta */ }
}

/** Una novità è da segnalare se è più recente dell'ultima visita (o se Amici non è mai stata aperta qui). */
export function eNuova(quando: string | null, visto: string | null): boolean {
  // Revisore 6/12: confronto tra istanti, non tra testi (il database scrive «+00:00», il telefono «Z»).
  if (!quando) return false;
  const q = Date.parse(quando);
  const v = visto ? Date.parse(visto) : NaN;
  return !Number.isNaN(q) && (Number.isNaN(v) || q > v);
}

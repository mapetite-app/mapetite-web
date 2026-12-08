"use client";

import { eNuova } from "@/lib/amici-visto";

// «Ti hanno risposto» in home (8/12): quando chi ha chiesto ha aperto l'ultima volta le risposte di una domanda,
// ricordato su questo telefono (niente database). La card in home sparisce finché non arriva una risposta nuova.
const KEY = "mapetite.chiedi.visto";
const MAX = 20;

function leggi(): Record<string, string> {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as unknown;
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, string>) : {};
  } catch { return {}; }
}

export function segnaDomandaVista(codice: string, quando = new Date().toISOString()) {
  try {
    // Solo le ultime MAX domande: le domande scadono dopo 30 giorni, il telefono non deve accumulare.
    const tutte = Object.entries({ ...leggi(), [codice]: quando }).sort((a, b) => b[1].localeCompare(a[1])).slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(tutte)));
    window.dispatchEvent(new Event("mapetite-chiedi-visto"));
  } catch { /* storage non disponibile: la card resta finché ci sono risposte recenti */ }
}

/** Ci sono risposte arrivate dopo l'ultima apertura delle risposte su questo telefono? */
export function risposteNuove(codice: string, ultima: string | null): boolean {
  return eNuova(ultima, leggi()[codice] ?? null);
}

export function ascoltaVisto(cb: () => void): () => void {
  const h = () => cb();
  window.addEventListener("mapetite-chiedi-visto", h);
  window.addEventListener("storage", h);
  return () => { window.removeEventListener("mapetite-chiedi-visto", h); window.removeEventListener("storage", h); };
}

"use client";

import { VISTO_COOKIE, primaConRisposteNuove, vistiACookie, vistiDaCookie } from "@/lib/chiedi-amici";

// «Ti hanno risposto» in home (8/12): quando chi ha chiesto ha aperto l'ultima volta le risposte di una domanda,
// ricordato su questo telefono (niente database). La card in home sparisce finché non arriva una risposta nuova.
// Anche in un cookie corto (revisore 8/12): il server disegna subito la card giusta e senza localStorage la card
// sparisce lo stesso. Si leggono tutti e due e vince l'apertura più recente.
const KEY = "mapetite.chiedi.visto";
const MAX = 20;

function daCookie(): Record<string, string> {
  try {
    const riga = document.cookie.split("; ").find((c) => c.startsWith(`${VISTO_COOKIE}=`));
    return vistiDaCookie(riga ? decodeURIComponent(riga.slice(VISTO_COOKIE.length + 1)) : null);
  } catch { return {}; }
}

function leggi(): Record<string, string> {
  const out = daCookie();
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as unknown;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      for (const [c, q] of Object.entries(v as Record<string, unknown>)) {
        if (typeof q === "string" && !Number.isNaN(Date.parse(q)) && !(out[c] && Date.parse(out[c]) >= Date.parse(q))) out[c] = q;
      }
    }
  } catch { /* storage non disponibile: resta il cookie */ }
  return out;
}

export function segnaDomandaVista(codice: string, quando = new Date().toISOString()) {
  // Solo le ultime MAX domande: le domande scadono dopo 30 giorni, il telefono non deve accumulare.
  const tutte = Object.entries({ ...leggi(), [codice]: quando }).sort((a, b) => b[1].localeCompare(a[1])).slice(0, MAX);
  try { window.localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(tutte))); } catch { /* resta il cookie */ }
  try { document.cookie = `${VISTO_COOKIE}=${encodeURIComponent(vistiACookie(Object.fromEntries(tutte)))}; path=/; max-age=${30 * 86_400}; samesite=lax`; } catch { /* niente */ }
  try { window.dispatchEvent(new Event("mapetite-chiedi-visto")); } catch { /* niente */ }
}

/** Chi aveva il «già visto» solo nel localStorage (7–8/12, prima del cookie) lo copia nel cookie una volta, così il
 * server smette di mandare una card che il telefono poi toglie (revisore 8/12: la home saltava verso l'alto). */
export function allineaCookie() {
  try {
    const tutti = leggi();
    if (Object.keys(tutti).length === 0) return;
    const v = vistiACookie(tutti);
    const riga = document.cookie.split("; ").find((c) => c.startsWith(`${VISTO_COOKIE}=`));
    if (riga && decodeURIComponent(riga.slice(VISTO_COOKIE.length + 1)) === v) return;
    document.cookie = `${VISTO_COOKIE}=${encodeURIComponent(v)}; path=/; max-age=${30 * 86_400}; samesite=lax`;
  } catch { /* niente */ }
}

/** Il codice della prima domanda con risposte arrivate dopo l'ultima apertura su questo telefono. */
export function primaNuova(domande: { codice: string; ultima: string | null }[]): string | null {
  return primaConRisposteNuove(domande, leggi())?.codice ?? null;
}

export function ascoltaVisto(cb: () => void): () => void {
  const h = () => cb();
  window.addEventListener("mapetite-chiedi-visto", h);
  window.addEventListener("storage", h);
  return () => { window.removeEventListener("mapetite-chiedi-visto", h); window.removeEventListener("storage", h); };
}

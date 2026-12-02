// "Ti porto qui" (PROPOSTE.md 105, 2/12): regalare un posto della propria mappa, senza soldi.
// Il link della scheda pubblica porta ?regalo=porto|insieme|offro (e ?da=Giulia se il nome è acceso):
// chi lo apre vede in cima "🎁 Giulia: «Ti porto qui»". Solo frasi fisse: niente testo libero nel link.
//
// Modulo senza dipendenze: lo importa anche scripts/e2e/giro.mjs per i controlli.

export const REGALI = {
  porto: "Ti porto qui",
  insieme: "Andiamoci insieme",
  offro: "Offro io",
} as const;

export type Regalo = keyof typeof REGALI;

/** Il tipo di regalo dal parametro del link, oppure null se manca o non è uno dei tre. */
export function pulisciRegalo(raw: unknown): Regalo | null {
  const v = Array.isArray(raw) ? raw[0] : raw;
  return typeof v === "string" && Object.prototype.hasOwnProperty.call(REGALI, v) ? (v as Regalo) : null;
}

/** Aggiunge ?regalo=… al link della scheda pubblica. */
export function conRegalo(url: string, regalo: Regalo): string {
  return `${url}${url.includes("?") ? "&" : "?"}regalo=${regalo}`;
}

/** Testo del messaggio che accompagna il link: la frase scelta e il nome del posto. */
export function testoRegalo(regalo: Regalo, posto: string): string {
  return `🎁 ${REGALI[regalo]}: ${posto}`;
}

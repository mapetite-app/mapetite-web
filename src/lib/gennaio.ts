// "Gennaio leggero" (proposta 102, PROBLEMI.md 40): dal 7 al 31 gennaio, in cima a Salvati, fino a 3 posti salvati
// e mai provati con prezzo fino a €€. Dopo le feste si vuole spendere poco e si torna nel solito posto: qui si
// riscoprono quelli che aspettano da più tempo. Mai per recensioni o popolarità: dal salvato più vecchio.
// Il prezzo è il livello di Google già mostrato nell'app; senza prezzo noto il posto resta fuori (mai indovinato).
// Nessuna chiamata a Google o all'AI. Funzioni pure, senza import (le prova il giro), come feste.ts.
const OPINION_DISLIKE = "Non fa per me";
const GIA_VISITATO = "Già visitato";

export const MAX_GENNAIO = 3;
export const MIN_GENNAIO = 2; // con un posto solo non è una scelta
export const MIN_SALVATI_GENNAIO = 8; // con pochi salvati la card ripeterebbe la lista subito sotto
export const PREZZO_MAX_GENNAIO = 2; // €€
const PRIMO_GIORNO = 7; // fino al 6 ci sono ancora le feste
const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

export type PostoGennaio = {
  id: string;
  tags: string[] | null;
  priceLevel?: number | null;
  businessStatus?: string | null;
  savedAt?: string | null;
};

/** "AAAA-MM-GG" (ora di Roma) è dal 7 al 31 gennaio. */
export function stagioneGennaio(oggi: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(oggi);
  return !!m && m[2] === "01" && Number(m[3]) >= PRIMO_GIORNO && Number(m[3]) <= 31;
}

/** Chiave del "Non quest'anno": vale per il gennaio di quell'anno. */
export function chiaveChiusaGennaio(oggi: string): string {
  return `mapetite:gennaio-chiusa:${oggi.slice(0, 4)}`;
}

/** Prezzo di Google da 1 (€) a 2 (€€). 0 ("gratis") e senza prezzo restano fuori: mai indovinato. */
export function prezzoLeggero(level: number | null | undefined): boolean {
  return typeof level === "number" && level >= 1 && level <= PREZZO_MAX_GENNAIO;
}

/**
 * I posti della card, dal salvato più vecchio al più nuovo (riordinati qui su savedAt): prima
 * quelli che aspettano da più tempo. Solo "Da provare" (mai visitati), niente 👎, niente chiusi, prezzo fino a €€.
 * Tutti della stessa città (quella con più posti adatti; a parità, quella col salvato più vecchio; senza città per ultimi). Meno di MIN_GENNAIO: lista vuota.
 */
export function postiGennaio<T extends PostoGennaio>(posti: readonly T[], cittaDi: (p: T) => string | null = () => null): T[] {
  // Dal salvato più vecchio anche se la lista arriva in un altro ordine (senza data: in fondo, nell'ordine dato).
  const quando = (p: T) => { const t = p.savedAt ? Date.parse(p.savedAt) : NaN; return Number.isFinite(t) ? t : Infinity; };
  const ok = posti.filter((p) => {
    const t = p.tags ?? [];
    return !t.includes(GIA_VISITATO) && !t.includes(OPINION_DISLIKE) && (p.businessStatus == null || p.businessStatus === "OPERATIONAL") && prezzoLeggero(p.priceLevel);
  }).map((p, i) => ({ p, i })).sort((a, b) => quando(a.p) - quando(b.p) || a.i - b.i).map(({ p }) => p);
  // Per città: quanti posti adatti e il primo (il più vecchio). A parità di posti vince la città che aspetta da più tempo.
  const conta = new Map<string | null, { n: number; primo: number }>();
  ok.forEach((p, i) => { const c = cittaDi(p); const v = conta.get(c); conta.set(c, { n: (v?.n ?? 0) + 1, primo: v?.primo ?? i }); });
  const citta = [...conta.entries()].sort((a, b) => (a[0] === null ? 1 : 0) - (b[0] === null ? 1 : 0) || b[1].n - a[1].n || a[1].primo - b[1].primo).map(([c]) => c);
  for (const c of citta) {
    const qui = ok.filter((p) => cittaDi(p) === c).slice(0, MAX_GENNAIO);
    if (qui.length >= MIN_GENNAIO) return qui;
  }
  return [];
}

/** "€€ · da provare da marzo" (salvato da almeno 2 mesi), altrimenti "€€ · da provare". */
export function etichettaGennaio(p: PostoGennaio, oggi: string): string {
  const prezzo = "€".repeat(Math.max(1, Math.min(PREZZO_MAX_GENNAIO, p.priceLevel ?? 1)));
  const s = p.savedAt ? /^(\d{4})-(\d{2})/.exec(p.savedAt) : null;
  const o = /^(\d{4})-(\d{2})/.exec(oggi);
  if (s && o) {
    const mesi = (Number(o[1]) - Number(s[1])) * 12 + (Number(o[2]) - Number(s[2]));
    if (mesi >= 2) return `${prezzo} · da provare da ${MESI[Number(s[2]) - 1]}${Number(s[1]) !== Number(o[1]) - 1 && Number(s[1]) !== Number(o[1]) ? ` ${s[1]}` : ""}`;
  }
  return `${prezzo} · da provare`;
}

// "Il martedì da noi" (PROPOSTE.md 101; migrazione 20261130_proposta_giorno.sql): il titolare di un locale VERIFICATO
// dice la sua proposta per UN giorno della settimana, quello che fa fatica a riempire ("Il martedì: pasta e vino, 18 €"),
// scelta da un elenco fisso.
// La vede solo chi ha salvato il locale, in "Stasera dove andiamo?" quando l'ora scelta cade in quel giorno, e nel
// riquadro del titolare sulla scheda, sempre con "dice il locale". Mai sconti in percentuale: un piatto e un prezzo.
// Una proposta non riconfermata da 8 settimane sparisce da sola (mai una promessa vecchia mostrata come vera).
// Funzioni pure e nessun import, così il giro automatico le prova anche senza server.

export type PropostaGiorno = { giorno: number; testo: string; prezzo: number; at: string };

// Secondo revisore 30/11: un testo libero si aggira sempre ("paghi uno prendi due", link, caratteri strani). Niente testo
// libero, come gli altri moduli del pannello: il titolare sceglie da questo elenco fisso, il prezzo va nel suo campo.
export const PROPOSTE_FISSE = ["menu fisso", "pasta e vino", "pizza e birra", "aperitivo con tagliere", "menu degustazione", "piatto del giorno e calice", "cena a tema", "brunch"] as const;
export const PROPOSTA_PREZZO_MAX = 200;
export const PROPOSTA_PREZZO_MIN = 5;
// Minori della 101 (1/12): un tetto per voce, non 200 € per tutte. Un "pizza e birra" da 150 € è un errore di battitura,
// e mostrato a chi ha salvato il locale sembrerebbe vero. Tetti larghi rispetto ai prezzi di Roma e Milano.
const PREZZO_MAX_PER: Record<(typeof PROPOSTE_FISSE)[number], number> = {
  "menu fisso": 60, "pasta e vino": 40, "pizza e birra": 30, "aperitivo con tagliere": 40,
  "menu degustazione": PROPOSTA_PREZZO_MAX, "piatto del giorno e calice": 40, "cena a tema": 120, "brunch": 60,
};
// Revisore 1/12: anche verso il basso, un "menu degustazione" da 5 € è un errore di battitura.
const PREZZO_MIN_PER: Partial<Record<(typeof PROPOSTE_FISSE)[number], number>> = { "menu degustazione": 20, "cena a tema": 15 };
/** Il prezzo minimo a persona per quella proposta (5 € se non ha un minimo suo). */
export function prezzoMinProposta(testo: unknown): number {
  return typeof testo === "string" && Object.hasOwn(PREZZO_MIN_PER, testo) ? PREZZO_MIN_PER[testo as keyof typeof PREZZO_MIN_PER] ?? PROPOSTA_PREZZO_MIN : PROPOSTA_PREZZO_MIN;
}
/** Il prezzo massimo a persona per quella proposta (200 € se non è dell'elenco). */
export function prezzoMaxProposta(testo: unknown): number {
  return typeof testo === "string" && Object.hasOwn(PREZZO_MAX_PER, testo) ? PREZZO_MAX_PER[testo as keyof typeof PREZZO_MAX_PER] : PROPOSTA_PREZZO_MAX;
}
export const PROPOSTA_VALE_GIORNI = 56;
export const GIORNI_SETTIMANA = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"] as const;
// In ordine italiano nel pannello: da lunedì a domenica.
export const ORDINE_PANNELLO = [1, 2, 3, 4, 5, 6, 0] as const;

// Solo cifre semplici ("18"), mai "1e1" o "0x10" (secondo revisore 30/11).
const intero = (v: unknown): number | null => {
  const n = typeof v === "string" ? (/^\d{1,3}$/.test(v.trim()) ? Number(v.trim()) : NaN) : typeof v === "number" ? v : NaN;
  return Number.isInteger(n) ? n : null;
};

/** Una delle proposte dell'elenco fisso, o null. */
export function pulisciTestoProposta(testo: unknown): string | null {
  return typeof testo === "string" && (PROPOSTE_FISSE as readonly string[]).includes(testo) ? testo : null;
}

/** Proposta valida (giorno 0–6, una delle proposte fisse, prezzo intero tra il minimo e il tetto di quella proposta), altrimenti null. */
export function pulisciProposta(giorno: unknown, testo: unknown, prezzo: unknown, at: unknown): PropostaGiorno | null {
  const g = intero(giorno);
  if (g == null || g < 0 || g > 6) return null;
  const t = pulisciTestoProposta(testo);
  if (!t) return null;
  const p = intero(prezzo);
  if (p == null || p < prezzoMinProposta(t) || p > prezzoMaxProposta(t)) return null;
  const quando = typeof at === "string" && !Number.isNaN(Date.parse(at)) ? at : "";
  return { giorno: g, testo: t, prezzo: p, at: quando };
}

/** Ancora valida `adesso`? Scritta (o riconfermata) negli ultimi 56 giorni, mai nel futuro. */
export function propostaAttuale(p: PropostaGiorno | null | undefined, adesso = new Date()): PropostaGiorno | null {
  if (!p || !p.at) return null;
  const t = Date.parse(p.at);
  if (Number.isNaN(t)) return null;
  const eta = adesso.getTime() - t;
  return eta >= -5 * 60_000 && eta <= PROPOSTA_VALE_GIORNI * 86_400_000 ? p : null;
}

/** "Pasta e vino" con l'iniziale maiuscola, "18 €" con lo spazio fisso. */
export function testoProposta(p: Pick<PropostaGiorno, "testo" | "prezzo">): { cosa: string; prezzo: string } {
  return { cosa: p.testo.charAt(0).toUpperCase() + p.testo.slice(1), prezzo: `${p.prezzo} €` };
}

/** Per "Stasera dove andiamo?": la proposta vale per il giorno della settimana dell'ora scelta (0 = domenica)? */
export function propostaDelGiorno(p: PropostaGiorno | null | undefined, giornoSettimana: number, adesso = new Date()): PropostaGiorno | null {
  const a = propostaAttuale(p, adesso);
  return a && a.giorno === giornoSettimana ? a : null;
}

/** "Il martedì: pasta e vino, 18 €" ("La domenica: …"), per la scheda e per Stasera. */
export function fraseProposta(p: Pick<PropostaGiorno, "giorno" | "testo" | "prezzo">): string {
  const t = testoProposta(p);
  return `${p.giorno === 0 ? "La" : "Il"} ${GIORNI_SETTIMANA[p.giorno].toLowerCase()}: ${t.cosa.charAt(0).toLowerCase()}${t.cosa.slice(1)}, ${t.prezzo}`;
}

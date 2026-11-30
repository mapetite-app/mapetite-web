// "Il martedì da noi" (PROPOSTE.md 101; migrazione 20261130_proposta_giorno.sql): il titolare di un locale VERIFICATO
// dice la sua proposta per UN giorno della settimana, quello che fa fatica a riempire ("Martedì: pasta e vino, 18 €").
// La vede solo chi ha salvato il locale, in "Stasera dove andiamo?" quando l'ora scelta cade in quel giorno, e nel
// riquadro del titolare sulla scheda, sempre con "dice il locale". Mai sconti in percentuale: un piatto e un prezzo.
// Una proposta non riconfermata da 8 settimane sparisce da sola (mai una promessa vecchia mostrata come vera).
// Funzioni pure e nessun import, così il giro automatico le prova anche senza server.

export type PropostaGiorno = { giorno: number; testo: string; prezzo: number; at: string };

export const PROPOSTA_TESTO_MIN = 3;
export const PROPOSTA_TESTO_MAX = 40;
export const PROPOSTA_PREZZO_MAX = 200;
export const PROPOSTA_VALE_GIORNI = 56;
export const GIORNI_SETTIMANA = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"] as const;
// In ordine italiano nel pannello: da lunedì a domenica.
export const ORDINE_PANNELLO = [1, 2, 3, 4, 5, 6, 0] as const;

// Il prezzo ha il suo campo: nel testo niente cifre, euro, sconti o percentuali (resta "pasta e vino", non "-20%").
// Secondo revisore 30/11: cifre di ogni alfabeto, regali e "due al prezzo di uno", link, @ e HTML.
const VIETATO = /[\p{Nd}%€$£<>@]|scont|\beur|gratis|gratuit|regal|omagg|prezzo d|met[aà] prezzo|per ?cento|offert|promo|\bfree\b|\b2 ?x ?1\b|www\.|https?:|\.(?:it|com)\b/iu;

// Solo cifre semplici ("18"), mai "1e1" o "0x10" (secondo revisore 30/11).
const intero = (v: unknown): number | null => {
  const n = typeof v === "string" ? (/^\d{1,3}$/.test(v.trim()) ? Number(v.trim()) : NaN) : typeof v === "number" ? v : NaN;
  return Number.isInteger(n) ? n : null;
};

/** Il testo pulito (spazi, iniziale minuscola dopo i due punti), o null se non va bene. */
export function pulisciTestoProposta(testo: unknown): string | null {
  if (typeof testo !== "string") return null;
  const t = testo.replace(/\s+/g, " ").trim().replace(/[.,;:!]+$/, "");
  if (t.length < PROPOSTA_TESTO_MIN || t.length > PROPOSTA_TESTO_MAX || VIETATO.test(t) || !/\p{L}/u.test(t)) return null;
  return t;
}

/** Proposta valida (giorno 0–6, testo 3–40 lettere senza cifre né sconti, prezzo intero 1–200 €), altrimenti null. */
export function pulisciProposta(giorno: unknown, testo: unknown, prezzo: unknown, at: unknown): PropostaGiorno | null {
  const g = intero(giorno);
  if (g == null || g < 0 || g > 6) return null;
  const t = pulisciTestoProposta(testo);
  if (!t) return null;
  const p = intero(prezzo);
  if (p == null || p < 1 || p > PROPOSTA_PREZZO_MAX) return null;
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

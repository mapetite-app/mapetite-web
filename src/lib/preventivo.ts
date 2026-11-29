// "Chiedi un preventivo" (proposta 98): dalla pagina del voto di gruppo chi organizza compone a tocchi la richiesta
// per la tavolata (giorno, persone, budget a testa, esigenze) e la manda LUI dal suo telefono (WhatsApp, chiamata,
// appunti). L'app non invia niente e non salva niente sul server: "Preventivo chiesto il 2/12" resta solo in questo
// telefono (localStorage). Le esigenze sono solo "alcuni di noi": mai numeri che il gruppo non ha detto.
// Funzioni pure e nessun import, così il giro automatico le prova anche senza server.

export type Budget = "30" | "30-50" | "50+";
export type Pasto = "pranzo" | "cena";
export type Esigenza = "vegetariani" | "vegani" | "glutine";

export const BUDGET: { id: Budget | null; label: string }[] = [
  { id: "30", label: "Fino a 30 €" },
  { id: "30-50", label: "30–50 €" },
  { id: "50+", label: "Oltre 50 €" },
  { id: null, label: "Non so" },
];
export const ESIGENZE: { id: Esigenza; label: string }[] = [
  { id: "vegetariani", label: "Vegetariani" },
  { id: "vegani", label: "Vegani" },
  { id: "glutine", label: "Senza glutine" },
];

const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

/** "venerdì 11 dicembre" da "AAAA-MM-GG"; null se la data non è valida. */
export function giornoEsteso(key: string): string | null {
  const k = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!k) return null;
  const [y, m, g] = [Number(k[1]), Number(k[2]), Number(k[3])];
  const d = new Date(Date.UTC(y, m - 1, g));
  if (d.getUTCMonth() !== m - 1 || d.getUTCDate() !== g) return null;
  return `${GIORNI[d.getUTCDay()]} ${g} ${MESI[m - 1]}`;
}

function oraRoma(now: Date): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Rome", hour: "2-digit", hourCycle: "h23" }).format(now));
}

const BUDGET_TESTO: Record<Budget, string> = { "30": "budget fino a 30 € a testa", "30-50": "budget circa 30–50 € a testa", "50+": "budget oltre 50 € a testa" };

/** La frase sulle esigenze: "Alcuni di noi sono vegetariani e altri mangiano senza glutine." ("" se nessuna). */
export function fraseEsigenze(es: readonly Esigenza[]): string {
  const pezzi: string[] = [];
  if (es.includes("vegetariani")) pezzi.push("sono vegetariani");
  if (es.includes("vegani")) pezzi.push(pezzi.length ? "vegani" : "sono vegani");
  if (es.includes("glutine")) pezzi.push("mangiano senza glutine");
  if (!pezzi.length) return "";
  const [primo, ...altri] = pezzi;
  if (!altri.length) return `Alcuni di noi ${primo}.`;
  const coda = altri.map((p) => `altri ${p}`);
  return `Alcuni di noi ${primo}${coda.length > 1 ? `, ${coda.slice(0, -1).join(", ")}` : ""} e ${coda[coda.length - 1]}.`;
}

export type Richiesta = {
  giorno: string | null; // "AAAA-MM-GG"; null = non ancora scelto ("nei prossimi giorni", mai una data inventata)
  ora?: string | null; // "HH:MM", solo se il tavolo è già fissato
  pasto?: Pasto | null; // scelto a tocco; null = non detto ("per un gruppo", mai indovinato dall'ora)
  persone: number;
  budget: Budget | null; // null = "Non so": il budget non si scrive
  esigenze: readonly Esigenza[];
  nome?: string | null; // chi organizza, per la firma
};

/** Il messaggio pronto per il locale. Prima delle 13 "Buongiorno", poi "Buonasera" (ora di Roma). */
export function messaggioPreventivo(r: Richiesta, now: Date = new Date()): string {
  const saluto = oraRoma(now) < 13 ? "Buongiorno" : "Buonasera";
  const o = r.ora ? /^(\d{1,2}):(\d{2})$/.exec(r.ora) : null;
  const cosa = r.pasto === "pranzo" ? "un pranzo di gruppo" : r.pasto === "cena" ? "una cena di gruppo" : "un gruppo";
  const giorno = r.giorno ? giornoEsteso(r.giorno) : null;
  // L'ora si scrive solo insieme al giorno.
  const quando = giorno ? `${giorno}${o ? ` alle ${Number(o[1])}:${o[2]}` : ""}` : null;
  const dati = [quando, `${r.persone} persone`, r.budget ? BUDGET_TESTO[r.budget] : null].filter(Boolean).join(", ");
  const esigenze = fraseEsigenze(r.esigenze);
  const firma = r.nome?.replace(/\s+/g, " ").trim();
  return [
    `${saluto}, vorremmo un preventivo per ${cosa}${quando ? "" : " nei prossimi giorni"}: ${dati}.`,
    esigenze,
    `Avete disponibilità e un menu per gruppi? Grazie${firma ? `, ${firma}` : ""}`,
  ].filter(Boolean).join(" ");
}

// ── "Preventivo chiesto il 2/12": solo in questo telefono ─────────────────────────────────────────────────
export const PREVENTIVI_KEY = "mapetite.preventivi";
// Il voto si cancella dopo 30 giorni: oltre non serve ricordarlo.
export const PREVENTIVI_DURATA_MS = 45 * 86_400_000;

/** La chiave di un candidato: codice del voto e id del posto. */
export function chiavePreventivo(codice: string, posto: string): string {
  return `${codice}:${posto}`;
}

/** Tiene solo le voci valide e recenti (il contenuto viene dal telefono: mai fidarsi). */
export function pulisciPreventivi(raw: unknown, now: number = Date.now()): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "number" && Number.isFinite(v) && v <= now + 60_000 && now - v < PREVENTIVI_DURATA_MS && /^[A-Za-z0-9]{16,32}:[A-Za-z0-9_-]{1,64}$/.test(k)) out[k] = v;
  }
  return out;
}

/** Le persone da cui parte il foglio: almeno chi ha votato; se non si sa (meno di 2 votanti) 4, mai 2 a caso. */
export function personeIniziali(votanti: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, votanti >= 2 ? votanti : 4));
}

/** "2/12" (giorno/mese, ora di Roma). */
export function dataBreve(t: number): string {
  // "it-IT" scrive "02/12": giorno e mese si prendono a parte, senza lo zero davanti.
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Rome", day: "numeric", month: "numeric" }).formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return `${Number(p.day)}/${Number(p.month)}`;
}

export function leggiPreventivi(): Record<string, number> {
  try {
    return pulisciPreventivi(JSON.parse(localStorage.getItem(PREVENTIVI_KEY) ?? "{}"));
  } catch {
    return {};
  }
}

/** Segna "chiesto adesso" e restituisce la memoria aggiornata (anche se il telefono non la salva). */
export function segnaPreventivo(codice: string, posto: string, now: number = Date.now()): Record<string, number> {
  const m = { ...leggiPreventivi(), [chiavePreventivo(codice, posto)]: now };
  try { localStorage.setItem(PREVENTIVI_KEY, JSON.stringify(m)); } catch { /* storage pieno o non disponibile */ }
  return m;
}

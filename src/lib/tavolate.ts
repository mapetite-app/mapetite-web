// "Per le tavolate" (PROPOSTE.md, proposta 95; migrazione 20261128c_tavolate.sql): il titolare di un locale
// VERIFICATO dice a tocco le sue regole per i gruppi: fino a quante persone prende, da quante persone chiede la
// caparra (o "niente caparra") e fino a quante ore prima si disdice senza costi. Niente testo libero, mai indovinato
// dalle recensioni: senza dati la riga non c'è. Si vede solo a chi organizza una tavolata (ricerca "per 8",
// prenotazione per 6 o più, pagina del voto di gruppo): agli altri non serve e allungherebbe la scheda.
// Mapetite non incassa niente: dice solo la regola (la caparra vera è la proposta 96, DA DECIDERE LORENZO).
// Funzioni pure e nessun import, così il giro automatico le prova anche senza server.

export type Tavolate = { max: number | null; caparra: number | null; disdetta: number | null; at: string };

export const TAVOLATA_DA = 6; // da quante persone una prenotazione è una tavolata
export const TAVOLATE_MIN = 4;
export const TAVOLATE_MAX = 60;
export const DISDETTA_ORE = [24, 48, 72] as const;

const intero = (v: unknown, min: number, max: number): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" && /^\d{1,3}$/.test(v.trim()) ? Number(v) : NaN;
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

/** Valori validi o null (null anche se non c'è niente di detto). caparra: 0 = "niente caparra", N = da N persone. */
export function pulisciTavolate(max: unknown, caparra: unknown, disdetta: unknown, at: unknown): Tavolate | null {
  const m = max == null ? null : intero(max, TAVOLATE_MIN, TAVOLATE_MAX);
  const c = caparra == null ? null : caparra === 0 || caparra === "0" ? 0 : intero(caparra, 2, TAVOLATE_MAX);
  const d = disdetta == null ? null : (DISDETTA_ORE as readonly number[]).includes(Number(disdetta)) ? Number(disdetta) : null;
  if (m == null && c == null && d == null) return null;
  // Una caparra "da 20 persone" in un locale che prende tavolate fino a 14 non succede mai: resta solo il massimo.
  const c2 = c != null && c > 0 && m != null && c > m ? null : c;
  const quando = typeof at === "string" && !Number.isNaN(Date.parse(at)) ? at : "";
  return { max: m, caparra: c2, disdetta: d, at: quando };
}

/** Le persone di una ricerca ("trattoria per 8 a Monti" → 8), togliendo prima euro, minuti, chilometri e ore
 *  (revisore 28/11: "cena per 30 euro a testa" diventava "Siete in 30"). `leggi` è parseBooking (passato da fuori,
 *  così questo file resta senza import). */
export function personeDallaRicerca(q: string | null | undefined, leggi: (t: string) => { people: number | null }): number | null {
  if (!q) return null;
  const pulita = q.replace(/\b\d+(?:[.,]\d+)?\s?(?:€|euro\b|eur\b|minut\w*|min\b|km\b|chilometr\w*|metri\b|m\b|%)/gi, " ").replace(/€\s?\d+/g, " ");
  // "cena con 10 amici": il foglio Prenota non lo legge, qui sì (c'è la parola di persone).
  const conGente = pulita.toLowerCase().match(new RegExp(`\\b(\\d{1,2}) ${GENTE}\\b`));
  const n = leggi(pulita).people ?? (conGente ? Number(conGente[1]) : null);
  if (n == null || n < 1 || n > TAVOLATE_MAX) return null;
  // Quarto revisore 28/11 (sera): con il solo "confine" dopo il numero passavano prezzi, minuti e ore senza unità
  // ("cena per 18 e 50 a testa", "consegna in 30", "per 30 in due"). Ora "Siete in N" solo se la frase DICE che sono
  // persone: "8 persone/amici/colleghi…", "siamo (in) 8", "tavolata/gruppo da 8", "tavolo da 8"; mai se la frase parla
  // anche di "in due", "a testa", "a persona". Altrimenti niente riga: meglio un'occasione persa che un gruppo inventato.
  const t = ` ${pulita.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim()} `;
  if (/\b(?:in (?:due|2)|in coppia|a (?:testa|persona|cranio|coppia)|al (?:chilo|kg|litro|taglio|etto)|cad(?:\.|auno)?)\b/.test(t)) return null;
  // "per 8 bambini e 4 adulti": due numeri di persone, il totale non si indovina.
  if ((t.match(new RegExp(`\\b\\d{1,2} ${GENTE}\\b`, "g")) ?? []).length > 1) return null;
  const dopo = "(?![\\d:.\\/])(?!\\s(?:e\\s)?(?:\\d|mezz|un quarto|trenta|quaranta|cinquanta))";
  // Quinto revisore 28/11: "siamo 8 coppie", "io e 7 amici", "siamo 9 più 2 bambini", "osteria dei 7 amici" non sono 8,
  // 7, 9, 7 persone. Persone aggiunte o un nome di locale: niente riga.
  if (/\b(?:piu|più|\+)\s?\d|\bio e \d|\b(?:dei|degli|ai|agli|da) \d{1,2} (?:amici|amiche|ragazzi|ragazze|colleghi)\b|\b\d{1,2} (?:coppie|famiglie|nuclei)\b|\be \d{1,2} (?:sabato|domenica|luned|marted|mercoled|gioved|venerd|stasera|domani)/.test(t)) return null;
  // Dopo "siamo / gruppo / tavolata / tavolo da N": una parola di persone, la fine, o una parola che apre un altro pezzo.
  const apre = `(?:\\s*$|\\s?[,;!?.]|\\s(?:${GENTE.slice(3, -1)}|a|al|alla|alle|in|nel|nella|per|da|dal|zona|vicino|verso|stasera|stanotte|oggi|domani|dopodomani|sabato|domenica|luned\\w*|marted\\w*|mercoled\\w*|gioved\\w*|venerd\\w*|sera|cena|pranzo|aperitivo|brunch|colazione|ore|e (?:cerchiamo|vogliamo|serve|ci serve))(?![a-z]))`;
  const re = new RegExp(`(?:\\b${n}${dopo} ${GENTE}\\b|\\b(?:siamo in|siamo|saremo in|saremo|tavolata da|tavolata di|gruppo da|gruppo di|tavolo da)\\s${n}${dopo}${apre})`);
  return re.test(t) ? n : null;
}

const GENTE = "(?:persone|person[ae]|adulti|amici|amiche|colleghi|colleghe|ospiti|invitati|bambini|ragazzi|ragazze|partecipanti)";

/** true se i valori grezzi sono tutti validi (null = non detto). Serve alla route per non scartare niente in silenzio. */
export function tavolateValide(max: unknown, caparra: unknown, disdetta: unknown): boolean {
  if (max != null && intero(max, TAVOLATE_MIN, TAVOLATE_MAX) == null) return false;
  if (caparra != null && caparra !== 0 && caparra !== "0" && intero(caparra, 2, TAVOLATE_MAX) == null) return false;
  if (disdetta != null && !(DISDETTA_ORE as readonly number[]).includes(Number(disdetta))) return false;
  if (max != null && caparra != null && Number(caparra) > 0 && Number(caparra) > Number(max)) return false;
  return max != null || caparra != null || disdetta != null;
}

/** I pezzi della riga, senza "dice il locale": ["Tavolate fino a 14", "caparra da 10", "disdetta gratis fino a 48 ore prima"]. */
export function pezziTavolate(t: Tavolate | null | undefined): string[] {
  if (!t) return [];
  const p: string[] = [];
  if (t.max != null) p.push(`Tavolate fino a ${t.max}`);
  if (t.caparra === 0) p.push("senza caparra");
  else if (t.caparra != null) p.push(`caparra da ${t.caparra} persone`);
  if (t.disdetta != null) p.push(`disdetta gratis fino a ${t.disdetta} ore prima`);
  if (p.length) p[0] = p[0].charAt(0).toUpperCase() + p[0].slice(1);
  return p;
}

/** Per un gruppo di `persone`: siete troppi per il locale? ("Siete in 16: il locale prende fino a 14"), o null. */
export function troppiPer(t: Tavolate | null | undefined, persone: number | null | undefined): string | null {
  if (!t?.max || !persone || persone <= t.max) return null;
  return `Siete in ${persone}: il locale prende tavolate fino a ${t.max}`;
}

/** I pezzi senza il massimo quando la riga "Siete in N…" lo dice già (terzo revisore 28/11: niente doppione). */
export function pezziSenzaDoppione(t: Tavolate | null | undefined, persone: number | null | undefined): string[] {
  if (!troppiPer(t, persone) || !t) return pezziTavolate(t);
  return pezziTavolate({ ...t, max: null });
}

const GIORNO_UTC = new Intl.DateTimeFormat("it-IT", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const ROMA = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Rome", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
/** Minuti di anticipo di Roma su UTC in quell'istante (60 d'inverno, 120 d'estate), in millisecondi. */
const offsetRoma = (d: Date): number => { const q = Object.fromEntries(ROMA.formatToParts(d).map((x) => [x.type, x.value])); return Date.UTC(Number(q.year), Number(q.month) - 1, Number(q.day), Number(q.hour) % 24, Number(q.minute)) - Math.floor(d.getTime() / 60_000) * 60_000; };
const ORA = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Con il tavolo fissato: "Disdetta gratis fino a mercoledì 2 dicembre alle 20:30", o "è passato" se il termine è già
 *  scaduto, o null se il locale non l'ha detto. `alle` è l'ISO del tavolo (come voto-gruppo). */
export function scadenzaDisdetta(t: Tavolate | null | undefined, alle: string | null | undefined, now: Date): { testo: string; passata: boolean } | null {
  if (!t?.disdetta || !alle) return null;
  const inizio = Date.parse(alle);
  if (Number.isNaN(inizio)) return null;
  // "48 ore prima" per il ristoratore è la stessa ora di due giorni prima, anche nel weekend del cambio d'ora
  // (terzo revisore 28/11): il giorno si conta sul calendario di Roma, l'ora resta quella del tavolo.
  const giorni = t.disdetta / 24;
  const p = Object.fromEntries(ROMA.formatToParts(new Date(inizio)).map((x) => [x.type, x.value]));
  const [y, m, g, h, min] = [Number(p.year), Number(p.month), Number(p.day), Number(p.hour) % 24, Number(p.minute)];
  const giornoFine = new Date(Date.UTC(y, m - 1, g - giorni, 12));
  const guess = Date.UTC(y, m - 1, g - giorni, h, min);
  const fineVera = guess - offsetRoma(new Date(guess - offsetRoma(new Date(guess))));
  const quando = `${GIORNO_UTC.format(giornoFine)} alle ${ORA.format(new Date(inizio))}`;
  return fineVera <= now.getTime()
    ? { testo: `Il termine per disdire gratis è passato (era ${quando})`, passata: true }
    : { testo: `Disdetta gratis fino a ${quando}`, passata: false };
}

/** Per il tavolo fissato: la caparra vale per questo gruppo? "Per 10 il locale chiede una caparra" / "Niente caparra". */
export function caparraPer(t: Tavolate | null | undefined, persone: number | null | undefined): string | null {
  if (t?.caparra == null || !persone) return null;
  if (t.caparra === 0) return "Niente caparra";
  return persone >= t.caparra ? `Per ${persone} il locale chiede una caparra` : `Niente caparra sotto le ${t.caparra} persone`;
}

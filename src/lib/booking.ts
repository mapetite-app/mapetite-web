// Prenotazione assistita (piano 1.3): capire giorno, ora e persone da una frase
// ("prenotami domani alle 21 per 2 con terrazza a Roma") SENZA AI, e scrivere il messaggio
// per il locale. Nessun dato inventato: Mapetite non vede i tavoli liberi, la conferma arriva
// sempre dal locale. Nessun import con alias: il giro automatico importa questo file da Node.

export type BookingDetails = {
  date: string | null;    // "AAAA-MM-GG" (giorno locale del telefono)
  time: string | null;    // "HH:MM"
  people: number | null;
  special: string | null; // richiesta speciale già in italiano: "in terrazza", "all'aperto"…
};

export type ParsedBooking = BookingDetails & {
  isBooking: boolean;     // la frase chiede di prenotare
  search: string | null;  // cosa cercare, senza giorno/ora/persone (null = solo dettagli)
};

const WEEKDAYS = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
// Niente \b dopo "ì": in JavaScript \b conosce solo le lettere senza accento.
const WEEKDAY_STEMS: [string, number][] = [
  ["domenica", 0], ["luned[iì]", 1], ["marted[iì]", 2], ["mercoled[iì]", 3],
  ["gioved[iì]", 4], ["venerd[iì]", 5], ["sabato", 6],
];
const MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const NUMBER_WORDS: Record<string, number> = {
  uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10,
  undici: 11, dodici: 12,
};
const NUM = `(\\d{1,2}|${Object.keys(NUMBER_WORDS).join("|")})`;
// Per le persone niente "uno/una" ("prenota per una cena") e niente "sei" ("sei libero?").
const PEOPLE_NUM = `(\\d{1,2}|${Object.keys(NUMBER_WORDS).filter((w) => !["uno", "una", "sei"].includes(w)).join("|")})`;
// Dopo il numero: euro, minuti, chilometri, anni, "a testa" dicono altro (revisori 28/11, proposta 95).
const NON_PERSONE = "(?!\\s?(?:€|euro\\b|eur\\b|minut|min\\b|km\\b|chilometr|metri\\b|anni\\b|a testa|a persona|per persona|%))";
// Revisori 28/11 sera (proposta 95): altre cose che dopo il numero non sono persone. Lista di esclusioni e non di
// parole ammesse: "per 2 sushi", "in 4 una trattoria" devono restare persone per il foglio Prenota (revisione del
// lettore). Il controllo stretto per la riga delle tavolate sta in personeDallaRicerca (tavolate.ts).
const DOPO_PERSONE = "(?!\\s?(?:a\\s(?:cranio|coppia|porzione|piatto|bottiglia|pezzo|notte)|portat|giorn|nott|ore\\b(?!\\s?\\d)|h\\b(?!\\s?\\d)|mes[ei]\\b|settiman|bottigli|pezz|enne\\b|enni\\b|ciascun|dollar|etichett|al trancio|anni\\b|coppi|famigli|(?:adulti\\s)?e\\s(?:\\d|un|due|tre|quattro|cinque|sei|sette|otto|nove|dieci)))";
const toNum = (s: string): number => (/^\d+$/.test(s) ? Number(s) : NUMBER_WORDS[s] ?? NaN);

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function addDays(d: Date, n: number): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}
export function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// Le parti riconosciute vengono tolte dal testo: quello che resta è cosa cercare.
type Cut = { re: RegExp };

export function parseBooking(text: string, now: Date = new Date()): ParsedBooking {
  const t = ` ${text.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim()} `;
  const cuts: Cut[] = [];
  const take = (re: RegExp) => { cuts.push({ re }); };

  let isBooking = /\bprenot|\btavolo\b/.test(t);

  // Giorno
  let date: string | null = null;
  let evening = /\b(stasera|sera|cena|stanotte)\b/.test(t);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (/\bdopodomani\b/.test(t)) { date = dateKey(addDays(today, 2)); take(/\bdopodomani( sera| a cena| a pranzo)?\b/); }
  else if (/\bdomani\b/.test(t)) { date = dateKey(addDays(today, 1)); take(/\bdomani( sera| a cena| a pranzo)?\b/); }
  else if (/\b(stasera|stanotte|oggi)\b/.test(t)) { date = dateKey(today); take(/\b(stasera|stanotte|oggi( a pranzo| a cena)?)\b/); }
  if (!date) {
    // "il 18 ottobre", "18/10", "il 18"
    const dm = t.match(/\b(?:il |per il )?(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\b/);
    const dn = t.match(new RegExp(`\\b(?:il |per il )?(\\d{1,2}) (${MONTHS.join("|")})\\b`));
    const dd = t.match(/\b(?:il|per il) (\d{1,2})\b(?! ?(?:persone|person|euro|€|km|:|\.\d))/);
    let day = NaN, month = NaN;
    if (dm) { day = Number(dm[1]); month = Number(dm[2]) - 1; take(/\b(?:il |per il )?\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/); }
    else if (dn) { day = Number(dn[1]); month = MONTHS.indexOf(dn[2]); take(new RegExp(`\\b(?:il |per il )?\\d{1,2} (${MONTHS.join("|")})\\b`)); }
    else if (dd && isBooking) { day = Number(dd[1]); month = today.getMonth(); if (day < today.getDate()) month++; take(/\b(?:il|per il) \d{1,2}\b/); }
    if (day >= 1 && day <= 31 && month >= 0 && month <= 12) {
      let d = new Date(today.getFullYear(), month, day);
      if (d < today) d = new Date(today.getFullYear() + 1, month, day);
      date = dateKey(d);
    }
  }
  if (!date) {
    for (const [stem, wd] of WEEKDAY_STEMS) {
      if (new RegExp(`\\b${stem}(?![a-z])`).test(t)) {
        const diff = (wd - today.getDay() + 7) % 7;
        date = dateKey(addDays(today, diff));
        take(new RegExp(`\\b(?:per |di )?${stem}( prossim[oa])?( sera| a cena| a pranzo)?(?![a-z])`));
        break;
      }
    }
  }

  // Ora: "alle 21", "alle 21:30", "alle 9 e mezza", "ore 20", "per le 20.30"
  let time: string | null = null;
  const tm = t.match(new RegExp(`\\b(?:alle|ore|per le|verso le|h)\\s?${NUM}(?:[:.](\\d{2}))?( e mezza| e un quarto| e trenta)?\\b`))
    ?? t.match(/\b(\d{1,2})[:.](\d{2})\b/);
  if (tm) {
    let h = toNum(tm[1]);
    let m = tm[2] ? Number(tm[2]) : 0;
    if (tm[3]?.includes("mezza") || tm[3]?.includes("trenta")) m = 30;
    if (tm[3]?.includes("quarto")) m = 15;
    // "alle 9 stasera", "alle 8 a cena": di sera.
    if (h >= 1 && h <= 11 && (evening || h <= 6)) h += 12;
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      time = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      take(new RegExp(`\\b(?:alle|ore|per le|verso le|h)\\s?${NUM}(?:[:.]\\d{2})?( e mezza| e un quarto| e trenta)?\\b`));
      take(/\b\d{1,2}[:.]\d{2}\b/);
    }
  }
  if (time) evening = evening || Number(time.slice(0, 2)) >= 18;

  // Persone: "per 2", "in 4", "per due", "2 persone", "siamo in 3", "per noi due"
  // Revisori 28/11 (proposta 95): "per 30 euro", "in 10 minuti", "per 18 anni", "per 30 a testa" non sono persone.
  let people: number | null = null;
  // Nono revisore 2/12: "consegna in 30", "pronto in 20" non sono persone; "con 12 coperti", "max 20 coperti", "fino a
  // 30 persone" sono la capienza del locale, non chi va a cena.
  const pm = t.match(new RegExp(`(?<!\\b(?:consegna|consegnato|pronto|pronta|arriva|attesa|entro) )\\b(?:siamo in|tavolo per|per|in|x)\\s(?:noi\\s)?${PEOPLE_NUM}(?: persone| person[ae]| adulti)?\\b(?![:.\\/]\\d)${NON_PERSONE}${DOPO_PERSONE}`))
    // Settimo revisore 29/11: "12 adulti e 6 bambini", "8 coppie", "3 famiglie": meglio vuoto che un numero sbagliato.
    ?? t.match(new RegExp(`(?<!\\b(?:max|massimo|fino a|oltre|meno di|più di|piu di|sala per|capienza(?: di)?) )(?!(?<=\\b(?:con|da) )\\S+ coperti\\b)\\b${PEOPLE_NUM} (?:persone|adulti|coperti)\\b${DOPO_PERSONE}`))
    // 28/11 sera: "tavolata da 15", "gruppo di 10", "tavolo da 4", "siamo 12" (minori della 95).
    ?? t.match(new RegExp(`\\b(?:(?:tavolata|tavolo|gruppo) (?:da|di)|siamo) ${PEOPLE_NUM}\\b(?![:.\\/]\\d)${NON_PERSONE}${DOPO_PERSONE}`));
  if (pm) {
    const n = toNum(pm[1]);
    if (n >= 1 && n <= 30) {
      people = n;
      take(new RegExp(`\\b(?:siamo in|tavolo per|per|in|x)\\s(?:noi\\s)?${PEOPLE_NUM}(?: persone| person[ae]| adulti)?\\b(?![:.\\/]\\d)${NON_PERSONE}${DOPO_PERSONE}`));
      take(new RegExp(`\\b${PEOPLE_NUM} (?:persone|adulti|coperti)\\b`));
      take(new RegExp(`\\b(?:(?:tavolata|tavolo|gruppo) (?:da|di)|siamo) ${PEOPLE_NUM}\\b(?![:.\\/]\\d)${NON_PERSONE}${DOPO_PERSONE}`));
    }
  } else if (/\b(in due|per due|in coppia|io e (la mia|il mio)|anniversario)\b/.test(t)) {
    people = 2;
  }

  // "siamo in 5 venerdì sera": persone e giorno insieme sono già una prenotazione.
  if (!isBooking && people && people !== 2 && (date || time)) isBooking = true;
  if (!isBooking && people && /\b(siamo in|tavolo)\b/.test(t)) isBooking = true;

  // Richiesta speciale per il messaggio (solo ciò che è scritto).
  const wishes: string[] = [];
  if (/terrazz/.test(t)) wishes.push("in terrazza");
  else if (/all'aperto|all aperto|\bfuori\b|dehors|esterno|giardino/.test(t)) wishes.push("all'aperto");
  if (/\bvista\b/.test(t)) wishes.push("con vista");
  if (/tranquill|appartat|riservat/.test(t)) wishes.push("in un tavolo tranquillo");
  if (/seggiolon|passeggino|bambin/.test(t)) wishes.push("con un seggiolone per un bambino");
  if (/senza glutine|celiac/.test(t)) wishes.push("con attenzione al senza glutine");
  if (/\bcane\b|\bcani\b/.test(t)) wishes.push("con un cane");
  const special = wishes.length ? wishes.join(", ") : null;

  // Cosa cercare: la frase senza le parti di prenotazione.
  let rest = t;
  for (const c of cuts) rest = rest.replace(c.re, " ");
  rest = rest
    .replace(/\b(vorrei |voglio |puoi |mi |ci )?(prenotami|prenotaci|prenota|prenotare|prenotazione|prenoti)\b/g, " ")
    .replace(/\b(trovami|trovaci|cercami|cerca)\b/g, " ")
    .replace(/\bun tavolo\b|\btavolo\b/g, " ")
    .replace(/\b(per favore|grazie)\b/g, " ")
    .replace(/[,.!?]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:(?:e|per|a|da|un|una|di)\s+)+/, "")
    .replace(/(?:\s+(?:e|per|a|da|di))+$/, "")
    .trim();
  const meaningful = rest.replace(/\b(a|ad|in|per|con|e|un|una|il|la|lo|di|da|noi|sera|a cena|cena|a pranzo|pranzo)\b/g, "").trim();
  let search: string | null = meaningful.length >= 3 ? rest : null;
  // "prenotami … con terrazza a Roma": senza il tipo di locale si cerca un ristorante (si prenota lì).
  const hasType = /\b(ristorant|trattori|osteri|pizzeri|sushi|bar|pub|enotec|bistr|cocktail|aperitiv|brunch|colazion|cena|pranzo|rooftop|locale|posto|steak|braceri|giappones|cines|indian|messican|vegan|vegetarian|pesce|carne|gelat|pasticc|caff|forno|hamburger|burger|ramen|taverna|tapas|wine)/.test(rest);
  if (search && isBooking && !hasType) search = `ristorante ${search}`;
  if (!search && isBooking && (date || time || people) && special) search = `ristorante ${special}`;
  if (search && /\b(a cena|cena)\b/.test(t) && !/\bcena\b/.test(search) && isBooking && !hasType) search = search.replace(/^ristorante/, "ristorante per cena");

  return { isBooking, date, time, people, special, search: search ? search.slice(0, 200) : null };
}

// "oggi", "domani", "sabato 18/10"
export function dayLabel(date: string, now: Date = new Date()): string {
  const d = fromKey(date);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((d.getTime() - today.getTime()) / 86_400_000);
  const dm = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  if (diff === 0) return `oggi ${dm}`;
  if (diff === 1) return `domani ${dm}`;
  return `${WEEKDAYS[d.getDay()]} ${dm}`;
}

// Cosa manca per poter scrivere al locale.
export function missingDetails(b: BookingDetails): ("persone" | "giorno" | "ora")[] {
  const out: ("persone" | "giorno" | "ora")[] = [];
  if (!b.people) out.push("persone");
  if (!b.date) out.push("giorno");
  if (!b.time) out.push("ora");
  return out;
}

// Il messaggio per il locale: cortese, breve, modificabile. Solo dati scelti dall'utente.
// volta: "Sarà la mia 3ª volta da voi" (PROPOSTE.md 11), solo se l'utente lo accende nel foglio Prenota.
// contatto: "I tuoi dati per prenotare" (8/11), solo con il consenso della persona: "a nome …" e il cellulare.
export function bookingMessage(b: BookingDetails, name: string | null, now: Date = new Date(), volta: number | null = null, parola: number | null = null, contatto: { nome: string; telefono: string | null } | null = null): string {
  const greeting = now.getHours() < 13 ? "Buongiorno" : "Buonasera";
  const parts = [`${greeting}, vorrei prenotare un tavolo`];
  if (b.people) parts.push(` per ${b.people} ${b.people === 1 ? "persona" : "persone"}`);
  if (b.date) parts.push(` ${dayLabel(b.date, now)}`);
  if (b.time) parts.push(` alle ${b.time}`);
  if (contatto?.nome.trim()) parts.push(` a nome ${contatto.nome.trim()}`);
  if (b.special) parts.push(`, ${b.special} se possibile`);
  parts.push(". È disponibile?");
  if (contatto?.telefono?.trim()) parts.push(` Il mio cellulare è ${contatto.telefono.trim()}.`);
  if (volta && volta >= 2) parts.push(` Sarà la mia ${volta}ª volta da voi.`);
  if (parola && parola >= PAROLA_MIN) parts.push(` Con Mapetite ho già prenotato ${parola} tavoli, anche altrove: sempre presente o disdetto in tempo.`);
  // Il nome una volta sola (revisore 8/11): con "a nome …" la firma è solo "Grazie".
  const sign = name?.trim() && !contatto?.nome.trim() ? `Grazie, ${name.trim()}` : "Grazie";
  return `${parts.join("")} ${sign}`;
}

// "Ti hanno risposto?" (proposta 112): il sollecito gentile al locale, se dopo 12 ore la richiesta è ancora
// in attesa. Stessi dati della richiesta, nessun dato nuovo.
export function sollecitoMessage(b: BookingDetails & { aNome?: string | null }, name: string | null, now: Date = new Date()): string {
  const greeting = now.getHours() < 13 ? "Buongiorno" : "Buonasera";
  const parts = [`${greeting}, vi avevo scritto per un tavolo`];
  if (b.people) parts.push(` per ${b.people} ${b.people === 1 ? "persona" : "persone"}`);
  if (b.date) parts.push(` ${dayLabel(b.date, now)}`);
  if (b.time) parts.push(` alle ${b.time}`);
  if (b.aNome?.trim()) parts.push(` a nome ${b.aNome.trim()}`);
  parts.push(": è ancora disponibile?");
  const sign = name?.trim() && !b.aNome?.trim() ? `Grazie, ${name.trim()}` : "Grazie";
  return `${parts.join("")} ${sign}`;
}

// Proposta 112: la card "Il prossimo tavolo" chiede "Ti hanno risposto?" a una richiesta ancora in attesa
// partita da almeno 12 ore. Dopo "Riscrivi" (nonAncora) la domanda torna solo 12 ore dopo.
export function chiediRisposta(b: BookingRequest, now: Date = new Date()): boolean {
  if (b.confirmed || b.outcome || b.dismissed || b.disdetta != null || b.dismissedRisposta) return false;
  if (typeof b.createdAt !== "number" || now.getTime() - b.createdAt < DOMANDA_DOPO_MS) return false;
  // Ora del tavolo già passata: "è ancora disponibile?" non ha più senso (revisore 4/12).
  const t = inizioLocale(b);
  if (t && t.getTime() <= now.getTime()) return false;
  return b.nonAncora == null || now.getTime() - b.nonAncora >= DOMANDA_DOPO_MS;
}

// "I tuoi dati per prenotare" (8/11): nome e cognome, cellulare, email facoltativa, chiesti una volta
// nel foglio Prenota e usati solo con il consenso esplicito. Restano sul telefono; sull'account va solo
// nome e cellulare della singola prenotazione, e solo se la persona ha già acceso "Tienile sul tuo account".
export type DatiPrenotazione = { nome: string; telefono: string; email: string; consenso: boolean };
export const DATI_KEY = "mapetite.dati-prenotazione";
export function leggiDatiPrenotazione(): DatiPrenotazione | null {
  try {
    const v = JSON.parse(window.localStorage.getItem(DATI_KEY) ?? "null");
    if (!v || typeof v !== "object" || v.consenso !== true) return null;
    return { nome: String(v.nome ?? "").slice(0, 60), telefono: String(v.telefono ?? "").slice(0, 30), email: String(v.email ?? "").slice(0, 120), consenso: true };
  } catch {
    return null;
  }
}
export function salvaDatiPrenotazione(d: DatiPrenotazione | null) {
  try {
    if (!d || !d.consenso) window.localStorage.removeItem(DATI_KEY);
    else window.localStorage.setItem(DATI_KEY, JSON.stringify({ nome: d.nome.trim().slice(0, 60), telefono: d.telefono.trim().slice(0, 30), email: d.email.trim().slice(0, 120), consenso: true }));
  } catch { /* storage non disponibile */ }
}
// Cellulare plausibile (italiano o internazionale): niente lettere, 8–15 cifre.
export function telefonoValido(t: string): boolean {
  const c = t.replace(/[\s.()-]/g, "");
  return /^\+?\d{8,15}$/.test(c);
}
// Per i moduli dei siti (TheFork, sito del locale): i dati in righe da incollare.
export function datiDaIncollare(d: DatiPrenotazione): string {
  return [d.nome.trim(), d.telefono.trim(), d.email.trim()].filter(Boolean).join("\n");
}

// Disdetta (contro i tavoli prenotati e vuoti: 12,8% in media, docs/autonomia/POSIZIONAMENTO.md):
// il messaggio per il locale, già scritto, così avvisare costa un tocco.
export function cancelMessage(b: BookingDetails, name: string | null, now: Date = new Date()): string {
  const greeting = now.getHours() < 13 ? "Buongiorno" : "Buonasera";
  const parts = [`${greeting}, purtroppo non riesco a venire: disdico la prenotazione`];
  if (b.people) parts.push(` per ${b.people} ${b.people === 1 ? "persona" : "persone"}`);
  if (b.date) parts.push(` di ${dayLabel(b.date, now)}`);
  if (b.time) parts.push(` alle ${b.time}`);
  parts.push(". Mi scuso, così potete dare il tavolo a qualcun altro.");
  const sign = name?.trim() ? `Grazie, ${name.trim()}` : "Grazie";
  return `${parts.join("")} ${sign}`;
}

// Proposta 120 (6/12): prima di disdire, il tavolo passa a un amico. Il messaggio per l'amico (con il link al posto)
// e quello per il locale, che chiede solo se va bene un altro nome: niente dati in più, il nome lo darà l'amico.
const UUID_PRENOTAZIONE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function linkPosto(b: { placeId: string; placeName: string }, origin: string): string {
  if (UUID_PRENOTAZIONE.test(b.placeId)) return `${origin}/locali/${b.placeId}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.placeName)}&query_place_id=${encodeURIComponent(b.placeId)}`;
}

export function passaAmicoMessage(b: BookingDetails & { placeName: string }, link: string, now: Date = new Date()): string {
  const quando = [b.date ? dayLabel(b.date, now) : null, b.time ? `alle ${b.time}` : null].filter(Boolean).join(" ");
  const per = b.people ? ` per ${b.people}` : "";
  return `Ho un tavolo${per} da ${b.placeName}${quando ? ` ${quando}` : ""} e non riesco più ad andarci: lo vuoi tu? ${link}`;
}

export function cambioNomeMessage(b: BookingDetails, name: string | null, now: Date = new Date()): string {
  const greeting = now.getHours() < 13 ? "Buongiorno" : "Buonasera";
  const parts = [`${greeting}, per la prenotazione`];
  if (b.people) parts.push(` per ${b.people} ${b.people === 1 ? "persona" : "persone"}`);
  if (b.date) parts.push(` di ${dayLabel(b.date, now)}`);
  if (b.time) parts.push(` alle ${b.time}`);
  parts.push(": io non riesco a venire, ma al mio posto verrà un amico. Va bene se vi scrive lui il suo nome?");
  const sign = name?.trim() ? `Grazie, ${name.trim()}` : "Grazie";
  return `${parts.join("")} ${sign}`;
}

// Numero per WhatsApp: solo i cellulari italiani (3xx) o numeri già internazionali.
// Un fisso di solito non ha WhatsApp: meglio non proporre una via che non funziona.
export function whatsappNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const clean = phone.replace(/[^\d+]/g, "");
  if (clean.startsWith("+39")) return /^\+393\d{8,9}$/.test(clean) ? clean.slice(1) : null;
  if (clean.startsWith("0039")) return /^00393\d{8,9}$/.test(clean) ? clean.slice(2) : null;
  if (clean.startsWith("+")) return null; // estero: non sappiamo se è un cellulare
  return /^3\d{8,9}$/.test(clean) ? `39${clean}` : null;
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

// ── Prenotazioni richieste, salvate nel telefono (localStorage) ──
export type BookingRequest = BookingDetails & {
  id: string;
  placeId: string;
  placeName: string;
  lat: number | null;
  lng: number | null;
  via: "whatsapp" | "telefono" | "sito" | "copiato";
  createdAt: number;
  outcome?: "bene" | "male" | "non-andato" | null;
  dismissed?: boolean;
  confirmed?: boolean;    // l'utente ha segnato "Il locale ha confermato" (assente nelle richieste vecchie)
  phone?: string | null;  // numero del locale, per avvisare se non si va più (assente nelle richieste vecchie)
  dismissedEve?: boolean; // promemoria del giorno prima nascosto (quello del giorno stesso resta)
  riapre?: number | null;  // richiesta mandata a locale chiuso: quando riapre (ms), per "ti hanno risposto?"
  dismissedRisposta?: boolean;
  disdetta?: number | null; // "Non vado più" toccato (ms): distingue la disdetta dal "Non ci sono andato" (dal 29/10)
  disdettaAnnullata?: number | null; // «Annulla disdetta» toccato (ms, 6/12): vince su una disdetta più vecchia anche da un altro telefono
  piattaforma?: string | null; // "Prenota su TheFork" (via "sito"): il nome della piattaforma (dal 30/10)
  nonAncora?: number | null; // "L'hai prenotato? Non ancora" (ms, 14/11): la domanda torna dopo 3 ore
  ciVado?: number | null;  // "Ci vai domani? Sì" (ms, proposta 36): il promemoria del giorno prima non torna (dal 1/11)
  pieno?: number | null;   // «Erano pieni» toccato (ms, proposta 136, 12/12): il locale non aveva posto; va tra le passate
  dismissedPianoB?: boolean; // «I tuoi piano B» chiusi con la ✕
  pienoAnnullato?: number | null; // «Annulla» su «Erano pieni» (ms): vince su un «pieno» più vecchio anche da un altro telefono
  modificataAt?: number;   // ultima modifica fatta sul telefono (ms): tra due telefoni vince la più recente (dal 31/10)
  aNome?: string | null;   // "a nome …" (I tuoi dati per prenotare, con consenso; dall'8/11)
  telCliente?: string | null; // cellulare della persona dato al locale (con consenso; dall'8/11)
};

const KEY = "mapetite.prenotazioni";
const listeners = new Set<() => void>();
let cacheRaw: string | null = null;
let cacheList: BookingRequest[] = [];

export function loadBookings(): BookingRequest[] {
  try {
    const raw = window.localStorage.getItem(KEY) ?? "[]";
    if (raw === cacheRaw) return cacheList;
    const list = JSON.parse(raw);
    cacheRaw = raw;
    cacheList = Array.isArray(list) ? list.filter((b) => b && typeof b.placeName === "string") : [];
    return cacheList;
  } catch {
    return cacheList;
  }
}
function storeBookings(list: BookingRequest[]) {
  try { window.localStorage.setItem(KEY, JSON.stringify(list.slice(-30))); } catch { /* storage pieno o non disponibile */ }
  listeners.forEach((l) => l());
}
export function subscribeBookings(cb: () => void): () => void {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) cb(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}
export function addBooking(b: Omit<BookingRequest, "id" | "createdAt">): BookingRequest {
  const now = Date.now();
  const full: BookingRequest = { ...b, id: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, createdAt: now, modificataAt: now };
  storeBookings([...loadBookings(), full]);
  inviaAccount("POST", { prenotazione: full });
  return full;
}
export function updateBooking(id: string, patch: Partial<BookingRequest>) {
  const list = loadBookings().map((b) => (b.id === id ? { ...b, ...patch, modificataAt: Date.now() } : b));
  storeBookings(list);
  const agg = list.find((b) => b.id === id);
  if (agg) inviaAccount("POST", { prenotazione: agg });
}
// «Erano pieni» (proposta 136, 12/12): il locale ha detto no. La richiesta va tra le passate come «Erano pieni» (esito
// «non-andato» con la data del no, come la disdetta: promemoria e «Com'è andata?» non la chiedono più) e in cima a
// «Le mie prenotazioni» compaiono «I tuoi piano B».
export function segnaPieno(id: string) {
  updateBooking(id, { outcome: "non-andato", dismissed: true, pieno: Date.now(), confirmed: false });
}
// Revisore 12/12: un tocco per sbaglio si annulla finché il tavolo non è passato; torna «Richiesta inviata».
export function annullaPieno(id: string) {
  updateBooking(id, { outcome: null, dismissed: false, pieno: null, dismissedPianoB: false, pienoAnnullato: Date.now() });
}
export const PIANO_B_GIORNI = 3;
// La richiesta piena più recente per cui proporre i piano B: «Erano pieni» negli ultimi 3 giorni, tavolo non ancora
// passato (o senza giorno), piano B non chiusi.
export function pienoRecente(list: BookingRequest[], now: Date = new Date()): BookingRequest | null {
  const oggi = dateKey(now);
  return list
    .filter((b) => b.pieno != null && !b.dismissedPianoB && now.getTime() - b.pieno <= PIANO_B_GIORNI * 86_400_000 && (!b.date || b.date >= oggi))
    .sort((a, c) => (c.pieno ?? 0) - (a.pieno ?? 0))[0] ?? null;
}
export function removeBooking(id: string) {
  storeBookings(loadBookings().filter((b) => b.id !== id));
  inviaAccount("DELETE", { id });
}

// Prenotazioni anche sull'account ("Cliente di parola", passo 2, PROPOSTE.md 3): solo se la persona
// l'ha acceso in /prenotazioni (src/lib/prenotazioni-sync.ts). La chiave tiene l'id dell'account a
// cui sono legate: se sul telefono entra un altro account il server rifiuta (409). Senza consenso
// nessuna chiamata. Le tolte aspettano in TOLTE_KEY finché l'account non le ha segnate.
export const ACCOUNT_KEY = "mapetite.prenotazioni.account";
export const TOLTE_KEY = "mapetite.prenotazioni.tolte";
export function accountPrenotazioni(): string | null {
  try {
    const v = window.localStorage.getItem(ACCOUNT_KEY);
    return v && v !== "1" ? v : null;
  } catch {
    return null;
  }
}
export function tolteInAttesa(): string[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(TOLTE_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(-100) : [];
  } catch {
    return [];
  }
}
export function segnaTolte(ids: string[]) {
  try {
    if (ids.length === 0) window.localStorage.removeItem(TOLTE_KEY);
    else window.localStorage.setItem(TOLTE_KEY, JSON.stringify(ids.slice(-100)));
  } catch { /* storage non disponibile */ }
}
export function sostituisciPrenotazioni(list: BookingRequest[]) {
  storeBookings(list);
}
function inviaAccount(method: "POST" | "DELETE", body: { prenotazione?: BookingRequest; id?: string }) {
  const utente = accountPrenotazioni();
  if (!utente) return;
  if (method === "DELETE" && body.id) segnaTolte([...tolteInAttesa().filter((x) => x !== body.id), body.id]);
  const payload = method === "POST" ? { prenotazioni: [body.prenotazione], utente } : { id: body.id, utente };
  void fetch("/api/prenotazioni", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), keepalive: true })
    .then((r) => { if (r.ok && method === "DELETE") segnaTolte(tolteInAttesa().filter((x) => x !== body.id)); })
    .catch(() => {});
}

// "Cliente di parola" (PROPOSTE.md 3, primo passo, 29/10): quante prenotazioni fatte da Mapetite si sono
// concluse bene, cioè presente ("Com'è andata?" con 👍/👎) o disdetta prima dell'ora del tavolo con
// "Non vado più". Solo da PAROLA_MIN prenotazioni concluse e con ZERO mancate: la riga nel messaggio
// la sceglie l'utente ed è una sua frase, mai un voto di Mapetite. Restano i dati del telefono
// (ultime 30): la conferma vera arriverà dal locale (pannello o gestionale), non da qui.
export const PAROLA_MIN = 3;
// Ora del tavolo in ora italiana, anche sul server (Vercel è in UTC: collaudo 31/10 notte).
function inizioTavolo(b: BookingRequest): number | null {
  if (!b.date) return null;
  const [y, m, d] = b.date.split("-").map(Number);
  const [hh, mm] = (b.time ?? "12:00").split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  try {
    const parti = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Rome", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(new Date(guess)).map((x) => [x.type, x.value]));
    const comeRoma = Date.UTC(Number(parti.year), Number(parti.month) - 1, Number(parti.day), Number(parti.hour), Number(parti.minute));
    return guess - (comeRoma - guess);
  } catch {
    return new Date(y, m - 1, d, hh, mm).getTime();
  }
}
export function clienteDiParola(list: BookingRequest[]): number | null {
  let concluse = 0;
  for (const b of list) {
    if (b.outcome === "bene" || b.outcome === "male") { concluse++; continue; }
    if (b.pieno != null) continue; // «Erano pieni» (proposta 136): il locale ha detto no, nessun tavolo mancato
    if (b.outcome !== "non-andato") continue;
    const inizio = inizioTavolo(b);
    if (b.disdetta != null && inizio != null && b.disdetta < inizio) { concluse++; continue; }
    return null; // una mancata (o una disdetta arrivata dopo l'ora del tavolo): niente riga
  }
  return concluse >= PAROLA_MIN ? concluse : null;
}

// "Cliente di parola", passo 3 (PROPOSTE.md 3): per il pannello del locale, quanti tavoli sono stati
// chiesti da Mapetite e quanti da clienti di parola. Solo dalle prenotazioni che le persone hanno
// scelto di tenere sull'account; mai nomi: il pannello mostra il numero solo da SOGLIA persone in su.
// `tutte` = le prenotazioni (di ogni locale) delle persone che hanno prenotato qui: "di parola" si
// calcola sulle ultime 30, come sul telefono. Contano i tavoli chiesti da `daMs` in poi, disdette escluse.
export function prenotazioniAlLocale(tutte: { utente: string; p: BookingRequest }[], placeIds: string[], daMs: number): { tavoli: number; diParola: number; persone: number; personeParola: number } {
  const ids = new Set(placeIds);
  const perUtente = new Map<string, BookingRequest[]>();
  for (const { utente, p } of tutte) perUtente.set(utente, [...(perUtente.get(utente) ?? []), p]);
  const qui = tutte.filter(({ p }) => ids.has(p.placeId) && p.createdAt >= daMs && p.disdetta == null && p.pieno == null);
  const ultime = (u: string) => [...(perUtente.get(u) ?? [])].sort((a, c) => a.createdAt - c.createdAt).slice(-30);
  const diParola = new Map([...new Set(qui.map((x) => x.utente))].map((u) => [u, clienteDiParola(ultime(u)) != null]));
  return { tavoli: qui.length, diParola: qui.filter((x) => diParola.get(x.utente)).length, persone: diParola.size, personeParola: [...diParola.values()].filter(Boolean).length };
}

// "Prenota come l'ultima volta" (PROPOSTE.md 10): persone e ora dell'ultima richiesta fatta da Mapetite
// per quel locale (stesso id del foglio Prenota). Solo i dati che c'erano davvero, mai il giorno.
export function lastBookingFor(list: BookingRequest[], placeId: string): { people: number | null; time: string | null } | null {
  const prev = list.filter((b) => b.placeId === placeId && (b.people != null || b.time != null)).sort((a, b) => b.createdAt - a.createdAt)[0];
  return prev ? { people: prev.people ?? null, time: prev.time ?? null } : null;
}

// Cosa ricordare oggi: la prenotazione di oggi (promemoria) e, dal giorno dopo e per 3 giorni,
// "Com'è andata?" su quelle passate ancora senza risposta.
export function bookingReminders(list: BookingRequest[], now: Date = new Date()): { today: BookingRequest[]; tomorrow: BookingRequest[]; howWasIt: BookingRequest[]; risposta: BookingRequest[] } {
  const todayKey = dateKey(now);
  const tomorrowKey = dateKey(addDays(now, 1));
  const oldest = dateKey(addDays(now, -3));
  const live = list.filter((b) => b.date && !b.dismissed);
  return {
    today: live.filter((b) => b.date === todayKey).sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "")),
    // Il giorno prima (contro i tavoli vuoti): se non si può più andare, è il momento giusto per avvisare.
    tomorrow: live.filter((b) => b.date === tomorrowKey && !b.dismissedEve && !b.ciVado && !b.outcome).sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "")),
    howWasIt: live.filter((b) => b.date! < todayKey && b.date! >= oldest && !b.outcome),
    // Richiesta mandata a locale chiuso: dopo la riapertura, "ti hanno risposto?" (finché non si conferma
    // o si nasconde, e solo per prenotazioni ancora da fare).
    risposta: live.filter((b) => b.riapre != null && b.riapre <= now.getTime() && !b.confirmed && !b.dismissedRisposta && !b.outcome && b.date! >= todayKey),
  };
}

// Due tavoli per lo stesso pasto (proposta CEO 19/10, docs/autonomia/PROPOSTE.md): chi prenota in due posti
// per la stessa sera spesso non avvisa quello che scarta. Stesso giorno e stessa fascia (pranzo prima
// delle 16, sera dopo); senza ora vale per entrambe. Solo prenotazioni ancora aperte.
function mealSlot(time: string | null): "pranzo" | "sera" | null {
  if (!time) return null;
  return Number(time.slice(0, 2)) < 16 ? "pranzo" : "sera";
}
export function doubleBookings(list: BookingRequest[], now: Date = new Date()): BookingRequest[][] {
  const todayKey = dateKey(now);
  const open = list
    .filter((b) => b.date && b.date >= todayKey && !b.dismissed && !b.outcome)
    .sort((a, b) => `${a.date} ${a.time ?? ""}`.localeCompare(`${b.date} ${b.time ?? ""}`));
  const groups: BookingRequest[][] = [];
  const used = new Set<string>();
  for (const b of open) {
    if (used.has(b.id)) continue;
    const slot = mealSlot(b.time);
    // Stesso locale due volte = la stessa richiesta ripetuta, non due tavoli.
    const others = open.filter((o) => o.id !== b.id && !used.has(o.id) && o.date === b.date && o.placeId !== b.placeId
      && (slot === null || mealSlot(o.time) === null || mealSlot(o.time) === slot));
    const same = [b, ...others];
    if (same.length >= 2) {
      same.forEach((o) => used.add(o.id));
      groups.push(same);
    }
  }
  return groups;
}

// ── Pagina "Le mie prenotazioni" ──
// In arrivo: da oggi in poi (oggi compreso), dalla più vicina. Passate: dalla più recente.
// Senza giorno (non dovrebbe succedere: il foglio lo chiede) restano in arrivo, in fondo.
export function splitBookings(list: BookingRequest[], now: Date = new Date()): { upcoming: BookingRequest[]; past: BookingRequest[] } {
  const todayKey = dateKey(now);
  // Ore a due cifre (revisore 4/12): "9:00" veniva dopo "13:00" nel confronto come testo.
  const when = (b: BookingRequest) => `${b.date ?? "9999-99-99"} ${(b.time ?? "99:99").padStart(5, "0")}`;
  // Revisore 6/12: un tavolo disdetto non è più «in arrivo» (restava «Prenotata»): va tra le passate, come «Disdetta».
  // Proposta 136: «Erano pieni» non è un tavolo in arrivo, come la disdetta.
  const passata = (b: BookingRequest) => (!!b.date && b.date < todayKey) || !!b.disdetta || !!b.pieno;
  const upcoming = list.filter((b) => !passata(b)).sort((a, b) => when(a).localeCompare(when(b)));
  const past = list.filter(passata).sort((a, b) => when(b).localeCompare(when(a)));
  return { upcoming, past };
}

// Richiesta inviata → Confermata (lo segna l'utente) → Fatta / Non andata. "da-dire": passata, senza esito.
export type BookingStatus = "inviata" | "confermata" | "fatta" | "non-andata" | "da-dire";
export function bookingStatus(b: BookingRequest, now: Date = new Date()): BookingStatus {
  if (b.outcome === "non-andato") return "non-andata";
  if (b.outcome === "bene" || b.outcome === "male") return "fatta";
  if (b.date && b.date < dateKey(now)) return "da-dire";
  return b.confirmed ? "confermata" : "inviata";
}

// File .ics per il calendario del telefono, generato nel browser (nessun servizio esterno).
// Orario "fluttuante" (senza fuso): il calendario lo legge nell'ora del telefono, come l'ha scelto l'utente.
function icsText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
}
function icsLocal(d: Date): string {
  return `${dateKey(d).replace(/-/g, "")}T${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}00`;
}
export function bookingIcs(b: BookingRequest, now: Date = new Date()): string | null {
  if (!b.date) return null;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mapetite//Prenotazioni//IT",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${b.id}@mapetite`,
    `DTSTAMP:${now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
  ];
  if (b.time && /^\d{1,2}:\d{2}$/.test(b.time)) {
    const [h, m] = b.time.split(":").map(Number);
    const start = fromKey(b.date);
    start.setHours(h, m, 0, 0);
    const end = new Date(start.getTime() + 2 * 3_600_000); // durata indicativa: 2 ore
    lines.push(`DTSTART:${icsLocal(start)}`, `DTEND:${icsLocal(end)}`);
  } else {
    const next = fromKey(b.date);
    next.setDate(next.getDate() + 1);
    lines.push(`DTSTART;VALUE=DATE:${b.date.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${dateKey(next).replace(/-/g, "")}`);
  }
  const details = [
    b.people ? `${b.people} ${b.people === 1 ? "persona" : "persone"}` : null,
    b.special ? `Richiesta: ${b.special}` : null,
    b.confirmed ? `Prenotato${b.piattaforma ? ` su ${b.piattaforma}` : ""} (l'hai segnato tu).` : `Non ancora prenotato: ${chiConferma(b)}.`,
  ].filter(Boolean).join("\n");
  const title = icsText(`Tavolo da ${b.placeName}`);
  lines.push(`SUMMARY:${title}`, `DESCRIPTION:${icsText(details)}`, `LOCATION:${icsText(b.placeName)}`);
  if (b.lat != null && b.lng != null) lines.push(`GEO:${b.lat};${b.lng}`);
  // Il link apre le indicazioni con la destinazione già messa (Lorenzo, 8/11: "portami lì").
  const dir = portamiLiUrl(b);
  if (dir) lines.push(`URL:${dir}`);
  lines.push("BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", `DESCRIPTION:${title}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR");
  // Righe lunghe piegate (RFC 5545: massimo 75 byte; 60 caratteri lasciano margine agli accenti).
  const fold = (l: string) => (l.length <= 60 ? l : (l.match(/[\s\S]{1,60}/gu) ?? [l]).join("\r\n "));
  return lines.map(fold).join("\r\n") + "\r\n";
}

// Scarica il file .ics (nel browser): lo usano "Le mie prenotazioni" e il foglio Prenota dopo "Sì, l'ho prenotato".
export function scaricaIcs(b: BookingRequest): boolean {
  const ics = bookingIcs(b);
  if (!ics) return false;
  try {
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    const slug = b.placeName.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "locale";
    a.download = `prenotazione-${slug}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return true;
  } catch {
    return false;
  }
}

// ── Promemoria che si vedono (Lorenzo, 8/11): banner in home e sulla mappa, foglio 2 ore prima ──

// "Portami lì": indicazioni di Google Maps con la destinazione già messa. Il Place ID (solo se è di
// Google, non l'UUID dei salvati) fa aprire proprio il locale e non un punto qualsiasi.
export function portamiLiUrl(b: Pick<BookingRequest, "lat" | "lng" | "placeId" | "placeName">): string | null {
  const pid = b.placeId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(b.placeId) && /^[A-Za-z0-9_-]{16,}$/.test(b.placeId) ? b.placeId : null;
  if (b.lat != null && b.lng != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${b.lat}%2C${b.lng}${pid ? `&destination_place_id=${encodeURIComponent(pid)}` : ""}`;
  }
  if (pid) return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(b.placeName)}&destination_place_id=${encodeURIComponent(pid)}`;
  return null;
}

// Ora del tavolo nell'ora del telefono (come l'ha scelta la persona).
export function inizioLocale(b: Pick<BookingRequest, "date" | "time">): Date | null {
  if (!b.date || !b.time || !/^\d{1,2}:\d{2}$/.test(b.time)) return null;
  const d = fromKey(b.date);
  const [h, m] = b.time.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

// "Stasera alle 21:00", "Oggi alle 13:00", "Domani alle 21:00".
export function quandoTavolo(b: Pick<BookingRequest, "date" | "time">, now: Date = new Date()): string {
  const sera = b.time ? Number(b.time.slice(0, 2)) >= 18 : false;
  const giorno = b.date === dateKey(addDays(now, 1)) ? "Domani" : b.date === dateKey(now) ? (sera ? "Stasera" : "Oggi") : b.date ? dayLabel(b.date, now) : "";
  return `${giorno}${b.time ? ` alle ${b.time}` : ""}`;
}

// Un tavolo vero e ancora da fare: la persona ha detto "Sì, l'ho prenotato" (revisore 8/11: un tocco su
// "Prenota su TheFork" non è una prenotazione), e non è né disdetto, né nascosto, né concluso.
function viva(b: BookingRequest): boolean {
  return b.confirmed === true && !b.dismissed && !b.outcome && b.disdetta == null;
}

// Chi conferma, a seconda del canale: su TheFork la conferma la dà TheFork, altrimenti il locale.
export function chiConferma(b: Pick<BookingRequest, "piattaforma">): string {
  return b.piattaforma ? `la conferma la dà ${b.piattaforma}` : "la conferma arriva dal locale";
}

// Richieste partite ma senza risposta della persona, oggi o domani: "L'hai prenotato?" (Sì / Non ancora)
// al posto del promemoria. Solo quelle senza un altro promemoria in corso ("ti hanno risposto?").
const SENZA_GIORNO_MS = 14 * 86_400_000;
export function daConfermare(list: BookingRequest[], now: Date = new Date()): BookingRequest[] {
  const oggi = dateKey(now);
  const domani = dateKey(addDays(now, 1));
  // Già prenotato lì quel giorno (con il sì): la richiesta ripetuta non si chiede più.
  const fatti = new Set(list.filter((b) => b.confirmed && !b.outcome).map((b) => `${b.placeId}|${b.date}`));
  return list
    // Anche le richieste senza giorno (TheFork aperto senza sceglierlo, revisore 14/11): partite da meno
    // di 14 giorni, altrimenti restavano per sempre in /prenotazioni senza che nessuno lo chiedesse.
    .filter((b) => !b.confirmed && !b.dismissed && !b.outcome && b.disdetta == null && (b.date === oggi || b.date === domani || (b.date == null && now.getTime() - b.createdAt < SENZA_GIORNO_MS)) && !fatti.has(`${b.placeId}|${b.date}`))
    // "Non ancora": la domanda torna dopo 3 ore, non a ogni apertura.
    .filter((b) => b.nonAncora == null || now.getTime() - b.nonAncora > 3 * 3_600_000)
    // Prima quelle con il giorno (le più urgenti), poi quelle senza.
    .sort((a, c) => `${a.date ?? "9999"} ${a.time ?? ""}`.localeCompare(`${c.date ?? "9999"} ${c.time ?? ""}`));
}

// Il banner della mappa: la prossima prenotazione di oggi (fino a un'ora dopo l'ora del tavolo),
// altrimenti quella di domani. Una sola, la più vicina.
export function prenotazioneDaRicordare(list: BookingRequest[], now: Date = new Date()): { b: BookingRequest; domani: boolean } | null {
  const oggi = dateKey(now);
  const domani = dateKey(addDays(now, 1));
  const ordina = (a: BookingRequest, c: BookingRequest) => (a.time ?? "").localeCompare(c.time ?? "");
  const nonPassata = (b: BookingRequest) => { const t = inizioLocale(b); return !t || t.getTime() > now.getTime() - 3_600_000; };
  const diOggi = list.filter((b) => viva(b) && b.date === oggi && nonPassata(b)).sort(ordina)[0];
  if (diOggi) return { b: diOggi, domani: false };
  const diDomani = list.filter((b) => viva(b) && b.date === domani && !b.dismissedEve).sort(ordina)[0];
  return diDomani ? { b: diDomani, domani: true } : null;
}

// Il foglio "Tra 2 ore da…": da 2 ore e mezza prima fino all'ora del tavolo, una volta per prenotazione.
export const POPUP_FINESTRA_MS = 150 * 60_000;
export function prenotazioneTraPoco(list: BookingRequest[], now: Date = new Date(), giaMostrate: string[] = []): { b: BookingRequest; minuti: number } | null {
  if (giaMostrate.includes("*")) return null; // spento su questo telefono (lo usa il giro automatico)
  let best: { b: BookingRequest; minuti: number } | null = null;
  for (const b of list) {
    if (!viva(b) || giaMostrate.includes(b.id)) continue;
    const t = inizioLocale(b);
    if (!t) continue;
    const diff = t.getTime() - now.getTime();
    if (diff <= 0 || diff > POPUP_FINESTRA_MS) continue;
    const minuti = Math.round(diff / 60_000);
    if (!best || minuti < best.minuti) best = { b, minuti };
  }
  return best;
}

// "Domani… ci vai?" subito dopo aver prenotato è una domanda inutile (revisore 14/11): la si fa solo
// a una prenotazione fatta da almeno 12 ore.
export const DOMANDA_DOPO_MS = 12 * 3_600_000;
export function appenaPrenotata(b: Pick<BookingRequest, "createdAt">, now: Date = new Date()): boolean {
  return typeof b.createdAt === "number" && now.getTime() - b.createdAt < DOMANDA_DOPO_MS;
}

// Il foglio "Tra 2 ore" aperto (revisore 14/11): finché c'è, il banner dello stesso tavolo in home e
// sulla mappa si nasconde, per non dire la stessa cosa due volte. Stato della pagina, non salvato.
let popupAperto: string | null = null;
const popupListeners = new Set<() => void>();
export function segnaPopupPrenotazione(id: string | null) {
  if (popupAperto === id) return;
  popupAperto = id;
  popupListeners.forEach((l) => l());
}
export function popupPrenotazione(): string | null {
  return popupAperto;
}
export function subscribePopupPrenotazione(cb: () => void): () => void {
  popupListeners.add(cb);
  return () => { popupListeners.delete(cb); };
}

// "Tra 2 ore", "Tra un'ora e mezza", "Tra 40 minuti" (a mezz'ore e a 5 minuti: niente falsa precisione).
export function traQuanto(minuti: number): string {
  if (minuti < 55) return `Tra ${Math.max(5, Math.round(minuti / 5) * 5)} minuti`;
  // A quarti d'ora (revisore 8/11: alle 18:15 per le 20:30 è "Tra 2 ore e 15", non "e mezza").
  const quarti = Math.round(minuti / 15);
  const ore = Math.floor(quarti / 4);
  const resto = (quarti % 4) * 15;
  const base = ore === 1 ? "Tra un'ora" : `Tra ${ore} ore`;
  return resto === 0 ? base : resto === 30 ? `${base} e mezza` : `${base} e ${resto}`;
}

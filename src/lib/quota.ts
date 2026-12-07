// «Quanto a testa?» (proposta 124, 7/12): dopo una cena di gruppo, il messaggio per gli amici con la quota e il posto.
// Nessun pagamento passa da Mapetite: solo il conto diviso e il testo da mandare.

/** Legge un importo scritto a mano ("84", "84,50", "€ 1.234,5"): euro con al massimo 2 decimali, o null. */
export function leggiImporto(s: string): number | null {
  // Il simbolo € solo all'inizio o alla fine (revisore 7/12: «84€50» diventava 8450).
  let t = s.trim().replace(/^€\s*/, "").replace(/\s*€$/, "").replace(/\s/g, "");
  if (!t || t.includes("€")) return null;
  // "1.234,50" → migliaia col punto e decimali con la virgola; "84.5" → decimali col punto.
  if (t.includes(",")) {
    if (!/^\d{1,3}(\.\d{3})*,\d{1,2}$|^\d+,\d{1,2}$/.test(t)) return null; // niente «84,5.0»
    t = t.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t);
  // Tetto 10.000 € (revisore 7/12, terzo giro: «84.500» per sbaglio dava una quota assurda).
  return n > 0 && n <= 10_000 ? n : null;
}

/** Ancora da finire (es. «84,»): niente errore mentre si scrive. */
export function importoInCorso(s: string): boolean {
  return /^\s*€?\s*[\d.]*[,.]?\s*$/.test(s);
}

/** Euro all'italiana: 28 → "28", 28.5 → "28,50", 1234.5 → "1.234,50". */
export function euro(n: number): string {
  const c = Math.round(n * 100);
  const interi = Math.floor(c / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return c % 100 === 0 ? interi : `${interi},${String(c % 100).padStart(2, "0")}`;
}

/** Quota a testa arrotondata per eccesso al centesimo (chi ha pagato non ci rimette). */
export function quotaATesta(totale: number, persone: number): number {
  // Centesimi interi prima di dividere (revisore 7/12: 32,20 in 4 dava 8,06 per la virgola mobile).
  return Math.ceil(Math.round(totale * 100) / persone) / 100;
}

export function messaggioQuota(o: { posto: string; quando: string | null; totale: number; persone: number; link: string }): string {
  const q = quotaATesta(o.totale, o.persone);
  // «Da Enzo al 29», «Dal Bolognese», «Al Moro», «Dar Poeta»: niente «da Da…» (revisori 7/12).
  const dove = /^(da|dal|dalla|dallo|dai|dagli|dalle|dall'|dar|al|alla|allo|ai|agli|alle|all'|ar)(\s|(?<=')\S)/i.test(o.posto.trim()) ? o.posto.trim() : `da ${o.posto.trim()}`;
  const testa = `${o.quando ? `${o.quando}, ` : ""}${dove}: ${euro(q)} € a testa (${euro(o.totale)} € in ${o.persone}).`;
  return `${testa.charAt(0).toUpperCase()}${testa.slice(1)}\nIl posto: ${o.link}`;
}

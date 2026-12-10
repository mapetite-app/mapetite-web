// I due tag di stato restano salvati come "Da provare" / "Già visitato" (dati esistenti),
// ma si mostrano con le parole dei pulsanti della scheda, come in Places.
const STATUS_LABEL: Record<string, string> = {
  // Un solo nome per lo stesso stato in tutta l'app (revisore 1/11, terzo giro): "Da provare".
  "Da provare": "📌 Da provare",
  "Già visitato": "✓ Ci sono stato",
  // "Com'era?" dopo "Ci sono stato" (segnale per i suggerimenti): anche questi non sono raccolte.
  "Mi è piaciuto": "👍 Mi è piaciuto",
  "Non fa per me": "👎 Non fa per me",
};

export const OPINION_LIKE = "Mi è piaciuto";
export const OPINION_DISLIKE = "Non fa per me";

export function tagLabel(tag: string): string {
  // hasOwn: un tag scritto a mano come "constructor" non deve leggere le proprietà dell'oggetto.
  return Object.hasOwn(STATUS_LABEL, tag) ? STATUS_LABEL[tag] : tagDisplay(tag);
}

// Solo per mostrarlo (revisore 1/11, terzo giro): "romantico" → "Romantico" nelle pillole e nelle
// copertine. Il tag salvato resta com'è (filtri, raccolte e conteggi usano il valore vero).
export function tagDisplay(tag: string): string {
  return tag.charAt(0).toLocaleUpperCase("it") + tag.slice(1);
}

// Stato prima, poi gli altri tag nell'ordine in cui sono stati scelti.
export function sortTags(tags: string[]): string[] {
  return [...tags].sort((a, b) => Number(Object.hasOwn(STATUS_LABEL, b)) - Number(Object.hasOwn(STATUS_LABEL, a)));
}

// I due tag di stato: non sono raccolte e la gestione delle raccolte non li tocca mai.
export const STATE_TAGS = ["Da provare", "Già visitato"] as const;
export function isStateTag(tag: string): boolean {
  return Object.hasOwn(STATUS_LABEL, tag);
}

// Normalizza un nome di tag scritto a mano, come "+ Nuovo tag" nella scheda (map-view):
// spazi compattati, massimo 24 caratteri, prima lettera maiuscola; se coincide (senza
// maiuscole) con un tag già usato o con l'etichetta di uno stato, restituisce quello.
export function normalizeTagName(text: string | null, existing: string[]): string | null {
  const raw = (text ?? "").trim().replace(/\s+/g, " ").slice(0, 24);
  if (raw === "") return null;
  const same = (t: string) =>
    t.toLowerCase() === raw.toLowerCase() || tagLabel(t).replace(/^[^\p{L}]+/u, "").toLowerCase() === raw.toLowerCase();
  return [...existing, ...STATE_TAGS].find(same) ?? raw.charAt(0).toUpperCase() + raw.slice(1);
}

// Rinomina (o unisce) "from" in "to" nei tag di un salvato, senza doppioni e mantenendo l'ordine.
export function replaceTag(tags: string[], from: string, to: string): string[] {
  const out: string[] = [];
  for (const t of tags) {
    const next = t === from ? to : t;
    if (!out.includes(next)) out.push(next);
  }
  return out;
}

// Revisore 2/11: "Salvato" come terzo stato confondeva. Un salvato senza stato è "Da provare" (solo
// nel mostrarlo e nei conteggi/filtri): nel database i tag restano com'erano, nessuna scrittura.
// Proposta 133 (10/12): «Non mi va più» (👎 senza «Ci sono stato») lo toglie dai Da provare; resta tra i salvati.
export function isWanted(tags: readonly string[] | null | undefined): boolean {
  const t = tags ?? [];
  return !t.includes(STATE_TAGS[1]) && !t.includes(OPINION_DISLIKE);
}

// I tre stati di un salvato, per le etichette (revisore 10/12 sera): «visto» (Ci sono stato), «scartato» (👎 senza
// visita: «Non mi va più», proposta 133) e «provare» (tutto il resto, anche senza tag).
export type StatoSalvato = "provare" | "visto" | "scartato";
export function statoSalvato(tags: readonly string[] | null | undefined): StatoSalvato {
  const t = tags ?? [];
  if (t.includes(STATE_TAGS[1])) return "visto";
  return t.includes(OPINION_DISLIKE) ? "scartato" : "provare";
}

// Il tag di stato vale per un salvato: "Da provare" anche senza tag, gli altri solo se ci sono.
export function hasStateOrTag(tags: readonly string[] | null | undefined, tag: string): boolean {
  return tag === STATE_TAGS[0] ? isWanted(tags) : (tags ?? []).includes(tag);
}

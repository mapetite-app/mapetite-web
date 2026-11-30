// Proposta 100 "Senza alcol, ma buono" (30/11): una riga sulla scheda solo quando una recensione Google che
// leggiamo (le 5 della Text Search) parla BENE di analcolici veri: mocktail, cocktail analcolici, vini o birre
// dealcolati. Solo frasi copiate, nessuna chiamata in più; se nessuna recensione ne parla bene, niente riga
// (mai "non hanno analcolici": cinque recensioni non bastano a dirlo). Nel dubbio la riga non c'è.
// Nessun import con alias: il giro automatico importa questo file da Node.

export type Analcolici = { frase: string; n: number };

const MAX = 140;

function normalizza(t: string): string {
  return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’`]/g, "'");
}

// Di che cosa si parla: le bevande senza alcol fatte apposta (non "acqua" o "bibite").
const MENZIONE = /\b(?:analcolic\w*|non alcolic\w*|mocktail\w*|dealcolat\w*|zero alcol\w*|senza alcol\w*|0[.,]0\b|alcohol.?free|non.?alcoholic|virgin (?:mojito|colada|cocktail\w*|spritz)|low.?(?:and|&|\/).?no|no.?(?:and|&|\/).?low|spritz analcolic\w*|alcol.?free)/;
// Un giudizio positivo nella stessa frase.
const POSITIVO = /\b(?:ottim\w*|buon\w*|buonissim\w*|squisit\w*|gustos\w*|delizios\w*|eccellen\w*|fantastic\w*|spettacolar\w*|incredibil\w*|meraviglios\w*|stupend\w*|sublim\w*|perfett\w*|originali?|creativ\w*|curat\w*|ricercat\w*|interessant\w*|bell\w*|ampi[ao]|ampia scelta|tant\w*|vari[ao]|consigli\w*|top|super|favolos\w*|great|amazing|delicious|excellent|creative|lovely|wonderful|tasty)\b/;
// Negazioni, dubbi, attese deluse: la frase non si mostra (come per il glutine, più stretto: "ma", "solo", "poca").
const DUBBIO = /\b(?:non|niente|nessun[oa]?|manca\w*|mai|purtroppo|peccato|poc[oa]|poche|pochi|forse|granche|deludent\w*|delusion\w*|aspett\w*|rispetto|invece|tranne|nonostante|nulla|pero|ma|troppo|pecca|solo|soltanto|unic[oa]|limitat\w*|scars\w*|banal\w*|annacquat\w*|dolciastr\w*|zuccheros\w*|car[oi]|cara|care|costos\w*|neanche|nemmeno|neppure|sarebbe|dovrebbe|meno|not|but|only|however|overpriced|watery|sweet)\b/;
// "Non" che non è un dubbio: "per chi non beve", "non alcolici" (si tolgono prima del controllo dei dubbi).
const NON_INNOCUO = /\b(?:a|per) chi non (?:beve|bevono|bevo)\b|\bnon bev(?:e|o|ono|itor\w*)\b|\bnon alcolic\w*|\bnon.?alcoholic/g;
// "Senza alcol" che non è la bevanda: "senza alcol per me che guidavo, ho preso l'acqua".
const NON_BEVANDA = /\b(?:acqua|coca|bibit\w*|succo|succhi|aranciata|chinotto|the freddo|te freddo)\b/;

function frasi(text: string): string[] {
  return text.split(/(?<=[.!?…])\s+|\n+/).map((f) => f.trim()).filter(Boolean);
}

function corta(f: string, at: number): string {
  const pulita = f.replace(/\s+/g, " ").replace(/^[«"“]+|[»"”]+$/g, "");
  if (pulita.length <= MAX) return pulita;
  const da = Math.min(Math.max(0, at - 50), pulita.length - MAX);
  const fine = da + MAX >= pulita.length;
  let pezzo = pulita.slice(da, da + MAX);
  if (da > 0) pezzo = pezzo.replace(/^\S*\s/, "");
  if (!fine) pezzo = pezzo.replace(/\s\S*$/, "");
  return `${da > 0 ? "…" : ""}${pezzo}${fine ? "" : "…"}`;
}

/** La frase da mostrare (la prima che ne parla bene) e quante recensioni ne parlano bene; null se nessuna.
 *  Una recensione da 1–2 stelle che ne parla spegne la riga (non si mostra il bello accanto al brutto). */
export function analcoliciDalleRecensioni(recensioni: { text: string; rating?: number | null }[] | null | undefined): Analcolici | null {
  const lette = (recensioni ?? []).filter((r) => typeof r?.text === "string" && r.text.trim().length > 0);
  let prima: string | null = null;
  let n = 0;
  for (const r of lette) {
    const sul = frasi(r.text).map((f) => ({ f, x: normalizza(f) })).filter((y) => MENZIONE.test(y.x));
    if (sul.length === 0) continue;
    if (r.rating != null && r.rating <= 2) return null;
    // Ogni frase della recensione che ne parla deve parlarne bene: un solo dubbio e la recensione non conta.
    if (sul.some((y) => DUBBIO.test(y.x.replace(NON_INNOCUO, " ")) || NON_BEVANDA.test(y.x))) continue;
    const buona = sul.find((y) => POSITIVO.test(y.x));
    if (!buona) continue;
    n++;
    if (!prima) prima = corta(buona.f, buona.x.search(MENZIONE));
  }
  return prima ? { frase: prima, n } : null;
}

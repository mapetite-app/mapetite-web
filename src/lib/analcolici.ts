// Proposta 100 "Senza alcol, ma buono" (30/11): una riga sulla scheda solo quando una recensione Google che
// leggiamo (le 5 della Text Search) parla BENE di analcolici veri: mocktail, cocktail analcolici, vini o birre
// dealcolati. Solo frasi copiate, nessuna chiamata in più; se nessuna recensione ne parla bene, niente riga
// (mai "non hanno analcolici": cinque recensioni non bastano a dirlo). Nel dubbio la riga non c'è.
// Nessun import con alias: il giro automatico importa questo file da Node.

export type Analcolici = { frase: string; n: number };

const MAX = 140;
const VICINO = 3;

function normalizza(t: string): string {
  return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’`]/g, "'");
}

// Di che cosa si parla: le bevande senza alcol fatte apposta (non "acqua" o "bibite").
const BEVANDA = "(?:cocktail\\w*|drink\\w*|bevand\\w*|spritz|birr\\w*|beer\\w*|vin[oi]|wine\\w*|bibit\\w*|aperitiv\\w*|options?|opzion\\w*|alternativ\\w*)";
const MENZIONE = new RegExp(`\\b(?:analcolic\\w*|non alcolic\\w*|mocktail\\w*|dealcolat\\w*|${BEVANDA} (?:senza alcol\\w*|zero alcol\\w*|0[.,]0\\b|alcohol.?free|alcol.?free)|(?:alcohol.?free|alcol.?free|zero alcol\\w*|0[.,]0) ${BEVANDA}|birr\\w* 0[.,]0\\b|non.?alcoholic|virgin (?:mojito|colada|cocktail\\w*|spritz)|low.?(?:and|&|\\/).?no|no.?(?:and|&|\\/).?low)`);
const MENZIONE_G = new RegExp(MENZIONE.source, "g");
// Un giudizio positivo accanto alla parola (stesso pezzo di frase, entro VICINO parole).
const POSITIVO = /\b(?:ottim\w*|buon\w*|buonissim\w*|squisit\w*|gustos\w*|delizios\w*|eccellen\w*|fantastic\w*|spettacolar\w*|meraviglios\w*|sublim\w*|perfett\w*|great|amazing|delicious|excellent|lovely|wonderful|tasty)\b/;
// Negazioni, dubbi, attese deluse: la frase non si mostra (come per il glutine, più stretto: "ma", "solo", "poca").
const DUBBIO = /\b(?:non|niente|nessun[oa]?|manca\w*|mai|purtroppo|peccato|poc[oa]|poche|pochi|forse|granche|deludent\w*|delusion\w*|aspett\w*|rispetto|invece|tranne|nonostante|nulla|pero|ma|troppo|pecca|solo|soltanto|unic[oa]|limitat\w*|scars\w*|banal\w*|annacquat\w*|dolciastr\w*|zuccheros\w*|car[oi]|cara|care|costos\w*|neanche|nemmeno|neppure|sarebbe|dovrebbe|meno|anche se|inesistent\w*|assent\w*|insapor\w*|no|zero|mah|boh|dimentic\w*|sciropp\w*|zuccher\w*|accontent\w*|costav\w*|costa|euro|discret\w*|normal\w*|ok|okay|insomma|cos[iì] cos[iì]|se ti piace|not|no|none|nothing|but|only|however|though|although|imbevibil\w*|come (?:una|un|uno|la|il|l)|sa di|sapev[ao] di|fanta|sgasat\w*|tiepid\w*|sciap\w*|annacquat\w*|terribil\w*|pessim\w*|cattiv\w*|orribil\w*|orrend\w*|schif\w*|disgust\w*|vomitevol\w*|dolc[ieo]|dolcissim\w*|stucchevol\w*|da vedere|awful|horrible|terrible|bad|gross|undrinkable|looked|forg[oe]t\w*|overpriced|watery|sweet|sugary|syrupy|disappoint\w*|bland|meh|lacking|lack\w*|missing|weak|warm|average|forgettable|pricey|expensive|mediocr\w*|delus\w*|peggior\w*|insipid\w*|noios\w*|boring|tolt\w*|rimandat\w*|disagree\w*|different|un tempo|una volta|l'anno scorso|ex|vecchi[oa]?|cambiat\w*|gestione|used to|last year|anymore|management|bambin\w*|kids?|children|figli\w*|dicono|tutti parlano|parlano tutti|said|says|according|a detta|scherz\w*|joke|nobody|vedersi|instagram|carta|paper|storia|reality|realta)\b|€|\.\.\.|…/;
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

// Il giudizio deve riguardare la bevanda: stesso pezzo di frase (tra virgole, punti e virgola, "e poi") ed entro VICINO
// parole («Ottimo vino, analcolici …» non vale: «ottimo» è del vino).
// Il pezzo di frase parla anche d'altro (cibo, locale, serata): il giudizio potrebbe essere di quello (secondo revisore 30/11).
const ALTRO = /\b(?:pizz\w*|panin\w*|locale|local\w*|serat\w*|ristorant\w*|piatt\w*|cena|pranzo|tiramisu|dessert|cibo|food|restaurant|place|cucina|accompagnat\w*|bevendo|vista|posto|staff|servizio|service|music\w*|atmosfer\w*|scelta|selezion\w*|selection|lista|list|idea|variet\w*)\b/;
function vicini(frase: string): boolean {
  return frase.split(/[,;:()–—]|\be poi\b|\b(?:e|ed|and|with|con)\b/).some((pezzo) => {
    if (ALTRO.test(pezzo)) return false;
    const parole = pezzo.split(/\s+/).filter(Boolean);
    const m = parole.map((_, i) => i).filter((i) => MENZIONE.test(parole.slice(i, i + 3).join(" ")));
    const p = parole.map((w, i) => (POSITIVO.test(w) ? i : -1)).filter((i) => i >= 0);
    return m.some((i) => p.some((j) => Math.abs(i - j) <= VICINO));
  });
}

/** La frase da mostrare (la prima che ne parla bene) e quante recensioni ne parlano bene; null se nessuna.
 *  Una recensione da 1–2 stelle che ne parla spegne la riga (non si mostra il bello accanto al brutto). */
export function analcoliciDalleRecensioni(recensioni: { text: string; rating?: number | null }[] | null | undefined): Analcolici | null {
  const lette = (recensioni ?? []).filter((r) => typeof r?.text === "string" && r.text.trim().length > 0);
  let prima: string | null = null;
  let n = 0;
  for (const r of lette) {
    const tutta = normalizza(r.text);
    if (!MENZIONE.test(tutta)) continue;
    if (r.rating != null && r.rating <= 2) return null;
    // Primo revisore 30/11. Un solo dubbio in TUTTA la recensione e non conta («Mocktail ottimi? Assolutamente
    // no.», «Ottimo vino, analcolici inesistenti»). Prima si tolgono i nomi delle bevande ("zero alcol", "0.0") e i "non" innocui.
    // Terzo revisore 30/11: un dubbio su questa recensione spegne la riga per tutto il locale (mai «ne parla bene»
    // accanto a una stroncatura che si legge tra le recensioni). Acqua e bibite restano solo un salto.
    if (DUBBIO.test(tutta.replace(MENZIONE_G, " ").replace(NON_INNOCUO, " "))) return null;
    if (NON_BEVANDA.test(tutta)) continue;
    // Le domande non sono giudizi («Mocktail buoni?»).
    const sul = frasi(r.text).filter((f) => !/\?\s*$/.test(f)).map((f) => ({ f, x: normalizza(f) })).filter((y) => MENZIONE.test(y.x));
    const buona = sul.find((y) => vicini(y.x));
    if (!buona) continue;
    n++;
    if (!prima) prima = corta(buona.f, buona.x.search(MENZIONE));
  }
  return prima ? { frase: prima, n } : null;
}

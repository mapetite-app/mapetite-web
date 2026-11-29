// Proposta 91 "Per chi è celiaco" (27/11): cosa dicono del senza glutine le recensioni Google che leggiamo
// (le 5 della Text Search, con il voto). Solo regole, nessuna chiamata in più, e solo frasi copiate:
// mai scritto "sicuro" o "adatto ai celiaci" da noi. Quattro casi:
// - "attenzione": una recensione che parla del glutine mette in guardia, in qualunque sua frase (contaminazione,
//   stare male, sintomi, stessa cucina, "era con glutine", "per errore"); prova vera del 27/11: «era un pane
//   normale con il glutine» stava in una recensione da 1 stella di un locale che altrimenti aveva il ✓;
// - una recensione da 1-2 stelle che ne parla senza avvisi: "ne-parla" con il voto, vince sul ✓;
// - "bene": frasi di recensioni da 4-5 stelle che ne parlano bene, senza negazioni né dubbi;
// - "ne-parla": se ne parla, ma non in modo chiaro (si mostra la frase, senza ✓);
// - "niente": nessuna delle recensioni lette ne parla ("chiedi al locale").
// Nel dubbio si scende di grado: meglio "ne parla" che un ✓ falso (VISIONE: l'app non inventa).
// Limite dichiarato: l'ironia («super, davvero il top... come no») non si riconosce a regole.
// Nessun import con alias: il giro automatico importa questo file da Node.

export type Glutine = {
  stato: "bene" | "attenzione" | "ne-parla" | "niente";
  frase: string | null; // copiata dalla recensione, al massimo 140 caratteri
  n: number; // recensioni che ne parlano bene (solo "bene")
  voto?: number | null; // "ne-parla" da una recensione da 1-2 stelle senza parole d'avviso: "Una recensione da 1 stella ne parla"
  lette: number; // recensioni lette
  frasi?: string[]; // solo "bene": tutte le frasi che ne parlano bene (copiate), nell'ordine
  // Solo "bene": le frasi da far confermare all'AI con la recensione intera (contesto). Il ✓ si vede solo se
  // l'AI le conferma (src/lib/conferma-prove.ts, due giri); il contesto resta sul server (si toglie in route).
  candidati?: { frase: string; contesto: string }[];
};

// Il requisito con cui le frasi "bene" passano dalla conferma dell'AI (stessa chiamata del "✓ terrazza").
// Nome a parte: la scheda non lo mostra mai come chip, solo nella riga "🌾 Senza glutine".
export const R_GLUTINE = "senza glutine (piatti per celiaci)";
// Parole che l'app non dice mai sul glutine, nemmeno con il ✓ (revisore 28/11): i testi dell'AI che le usano si nascondono.
// Terza versione (28/11, terzo revisore): anche "ideale", "tranquilli", "certificato AIC", "senza rischi", "punto di riferimento", "100%".
export const TROPPO_SICURO = /sicur|adatt|perfett|garanti|paradiso|rifugio|ideal|tranquill|certificat|\baic\b|senza (?:alcun )?rischi|nessun rischio|zero rischi|rischio zero|punto di riferimento|100\s?%|cento per cento|senza pensier|senza preoccupa|\bsafe|perfect|certified|worry|no risk|go-to|\btrust/i;

// Un testo (dell'AI o una chip) parla di glutine o celiaci, anche senza dirlo (quarto revisore 28/11: «attenta alle
// intolleranze», «chi non può mangiare frumento», «senza contaminazioni e forno dedicato», «SG»).
const SUL_GLUTINE_RX = /glutin|celiac|coeliac|celiach|gluten|\bgf\b|\bsg\b|intolleran|intoleran|frumento|\bwheat|contamina|cross.?conta|forn[oi] (?:dedicat|separat|a parte)|cucina (?:dedicat|separat)|laboratorio (?:dedicat|separat)|allergi|allergen|free.?from|\bspelt\b|\bfarro\b|senza farin|\bdiet(?:a|e|etic\w*|ary)\b|impast[oi] (?:di|al|con) (?:riso|mais)|esigenz[ae] (?:aliment|dietet|special)|\bafc\b|spiga barrata|\baic\b|farin[ae] di (?:riso|mais|grano saraceno)|\btacc\b|sin gluten|sans gluten|glutenfrei|senza (?:frumento|grano)|\bgrano\b|tollera|\bspiga\b|zoliak|celiak|coeliaqu|celiaqu|prontuario|\bquinoa\b|pasta di mais/i;
// Quinta versione, revisore del 29/11: anche diete, esigenze alimentari, AFC, spiga barrata e parole con gli accenti («celíacos»).
export function parlaDiGlutine(t: string | null | undefined): boolean {
  return !!t && t !== VERDETTO_NEUTRO && SUL_GLUTINE_RX.test(t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/gi, "oe"));
}
export const PARLA_DI_GLUTINE = { test: parlaDiGlutine };

// Proposta 91, quarta versione (28/11 sera): UN solo filtro per OGNI testo dell'AI di un locale (verdetto, perché,
// "Per te", sintesi, punti forti, "non aspettarti"), in ogni schermata. Con la riga accesa l'AI non parla MAI di glutine,
// celiaci o intolleranze, nemmeno accanto al ✓ (quarto revisore: «Ottima per celiaci: forno dedicato» aggiungeva un fatto
// non provato): lo dice solo la riga 🌾, con la frase copiata dalla recensione. Si toglie frase per frase, il resto del
// verdetto resta (verdetto sempre); null se non resta niente.
export function testoSulGlutine(testo: string | null | undefined): string | null {
  if (testo == null) return null;
  // Quinta versione (29/11, alla fonte): un testo che nomina glutine o diete si toglie PER INTERO, mai frase per frase
  // (quinto revisore: il taglio lasciava promesse orfane come «Qui puoi mangiare come tutti, senza paura.»).
  // Chi lo mostra ripiega su una riga Google che non ne parla, mai su una recensione che ne parla.
  return parlaDiGlutine(testo) ? null : testo;
}

// Recensioni che rassicurano senza nominare il glutine («Finalmente posso mangiare la pizza come tutti, senza paura!»):
// accanto alla riga 🌾 si leggerebbero come una conferma, quindi non vanno in vista (revisore 29/11).
const RASSICURA = /senza paura|come tutti|tranquill|finalmente|posso mangiare|sicur|senza (?:rischi|problemi)|nessun problema|zero problemi|mai stat[oa] male|seren|mi fido|without worry|safe|sans risque/i;

// Una recensione si può mettere come titolo o riga della card solo se non parla di glutine (con la riga accesa):
// la card ripiegava su «Finalmente un posto dove i celiaci stanno tranquilli» (quinto revisore 28/11).
export function recensioneCitabile(testo: string | null | undefined, acceso: boolean): boolean {
  return !!testo?.trim() && !(acceso && (parlaDiGlutine(testo) || RASSICURA.test(testo)));
}

export const VERDETTO_NEUTRO = "Il verdetto parla del senza glutine: leggi le recensioni e chiedi al locale.";

type TestiAI = {
  verdict?: string | null; matchReason?: string | null; perTe?: string | null; synthesis?: string | null;
  goFor?: string[] | null; dontExpect?: string[] | null;
  glutine?: Glutine | null; requisiti?: { r: string; prova: string }[] | null;
  editorialSummary?: string | null; selectedReviews?: { text: string; rating?: number | null }[] | null;
};

// Lo stesso filtro su tutti i testi dell'AI di un locale (solo con la riga accesa, ?beta=celiaco).
export function pulisciGlutine<T extends TestiAI>(d: T, acceso: boolean): T;
export function pulisciGlutine<T extends TestiAI>(d: T | undefined, acceso: boolean): T | undefined;
export function pulisciGlutine<T extends TestiAI>(d: T | undefined, acceso: boolean): T | undefined {
  if (!acceso || !d) return d;
  const f = (t: string | null | undefined) => testoSulGlutine(t);
  const lista = (a: string[] | null | undefined) => (a == null ? a : a.filter((c) => f(c) === c));
  const out: T = { ...d };
  // Verdetto sempre (VISIONE): se quello dell'AI parlava di glutine, al suo posto un rimando onesto, mai una promessa.
  if ("verdict" in d) out.verdict = d.verdict?.trim() && f(d.verdict) == null ? VERDETTO_NEUTRO : f(d.verdict);
  if ("matchReason" in d) out.matchReason = f(d.matchReason);
  if ("perTe" in d) out.perTe = f(d.perTe);
  if ("synthesis" in d) out.synthesis = f(d.synthesis);
  if ("goFor" in d) out.goFor = lista(d.goFor);
  if ("dontExpect" in d) out.dontExpect = lista(d.dontExpect);
  // Ripiego della card quando il verdetto sparisce: niente sintesi Google che parla di glutine (quinto revisore).
  // Le recensioni restano intere (sezione Recensioni della scheda): chi ne cita una come titolo usa recensioneCitabile.
  if ("editorialSummary" in d) out.editorialSummary = f(d.editorialSummary);
  return out;
}

export function pulisciGlutineTutti<M extends Record<string, TestiAI | undefined>>(m: M, acceso: boolean): M {
  if (!acceso) return m;
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, pulisciGlutine(v, true)])) as M;
}

// Quante frasi "bene" l'AI ha confermato: il ✓ vale solo per quelle (proposta 91, seconda versione del 28/11).
// Senza conferma (AI spenta, oltre il tetto, oltre 7 s) la riga resta "ne parla", in grigio, con la frase.
export function glutineConfermato(g: Glutine | null | undefined, requisiti: { r: string; prova: string }[] | null | undefined): Glutine | null {
  if (!g) return null;
  if (g.stato !== "bene") return g;
  const ok = new Set((requisiti ?? []).filter((x) => x.r === R_GLUTINE).map((x) => x.prova));
  const confermate = (g.frasi ?? [g.frase ?? ""]).filter((f) => ok.has(f));
  if (confermate.length > 0) return { ...g, frase: confermate[0], n: confermate.length };
  // Revisore 28/11: la frase che l'AI ha scartato non si mostra (era la metà buona di una recensione che poi
  // diceva «è stato male tutta la notte»): "ne parla", senza citazione, con Chiama.
  return { ...g, stato: "ne-parla", frase: null, n: Math.max(1, g.frasi?.length ?? 1) };
}

const MAX = 140;

function normalizza(t: string): string {
  return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’`]/g, "'");
}

// Se ne parla: glutine, celiaco/a/i, gluten free (anche nelle recensioni in inglese).
const MENZIONE = /\b(glutine|gluten|celiac\w*|coeliac\w*|senza glutine|gluten.?free)\b/;
// Mette in guardia: contaminazione, stare male, nessuna attenzione, "non hanno niente senza glutine".
const ATTENZIONE = /contaminaz\w*|contamina\w*|cross.?contam\w*|\bstat[oaie] mal\w*|\bsentit[oaie] mal\w*|malessere|\bmal di pancia|got sick|\bpoca attenzione|\bnessuna attenzione|\bzero attenzione|\bnon (?:sono|erano|e|era|siete) (?:\w+ )?(?:attent\w*|preparat\w*|informat\w*|adatt\w*|sicur\w*)|\bnon (?:hanno|avevano|c'e|c'era|ci sono|c'erano|offrono|esiste|esistono) (?:\w+ ){0,4}(?:senza glutine|gluten|celiac\w*)|\bniente (?:di )?senza glutine|\bnessun\w* (?:piatt\w*|opzion\w*|alternativ\w*) (?:\w+ ){0,2}senza glutine|\bsconsigli\w*|\bnot (?:safe|suitable)|\bno gluten.?free|\bnon (?:hanno|c'e|ci sono|avevano) (?:\w+ ){0,2}(?:cucin\w*|forn\w*|spazi\w*|zon\w*|friggitri\w*|post\w*) separat\w*|\bstav[oaie] mal\w*|\bsto male|\bstar male|\bmalissimo|\bsintom\w*|\breazion\w*|\bglutinat\w*|glutened|\bgot (?:ill|sick)|\btracce\b|\bstess[oaie] (?:cucin\w*|friggitri\w*|olio|forn\w*|pal[ae]|pian\w*|padell\w*)|\bcucina in comune|\bper (?:sbaglio|errore)|\bnon sapev\w*|\bvomit\w*|pronto soccorso|\bin bagno\b|\bcrampi|dissenteria|diarrea|\bnause\w*|\bgonfi\w*|felt (?:ill|sick)|\bnon garantisc\w*|\b(?:portat\w*|servit\w*|dat[oaie]|era|erano|arrivat\w*) (?:\w+ ){0,3}(?:pane|pasta|pizza|birra|quella|quello) normale\b|\bstess[oaie] (?:acqua|bancone|tagliere|piastr\w*)|\bbriciole|\bdisastro|\b(?:stat|sentit|stav)[oaie] (?:\w+ )?mal\w*|\brischiare|\bpoco chiar\w*|\b(?:infornat|cott|fritt|preparat)\w* insieme\b|\bsenza garanzi\w*|\bno guarantee|\bmal di (?:testa|stomaco)|\b(?:was|were|been|felt) (?:\w+ )?(?:sick|ill)\b|\bpoco bene\b|\bconfusion\w*|\bconfus[oaie]\b/;
// In una recensione da 1-2 stelle, la frase da mostrare: prima quella che dice il fatto ("era con glutine").
const GRAVE = /\bcon (?:il )?glutine\b|errore|sbagliat\w*|imperdonabil\w*|grav[ei]\b|pericol\w*|rischi\w*|non (?:era|erano|fosse) (?:\w+ )?(?:senza glutine|gluten.?free)/;
// Un avviso negato non è un avviso: "senza preoccuparsi di contaminazioni", "nessuna contaminazione",
// "per evitare contaminazioni", "nessuno è stato male", "non sono stata male" (prova vera del 27/11).
const NEGATO = /\b(?:senza|nessun\w*|zero|evit\w*|niente|alcun\w*|privo|priva|rischio zero|non c'e|non (?:ci sono stati|c'e stat\w*|ho avuto|abbiamo avuto|(?:sono|siamo|e) (?:mai )?stat[oaie])|mai (?:stat[oaie]|avuto)|prevenire|previen\w*|no)\b(?:\s+\S+){0,6}\s+(?:contamina\w*|cross.?contam\w*|(?:e |sono |siamo )?(?:stat|sentit|stav)[oaie] mal\w*|st(?:ar|o) male|malissimo|malessere|sintom\w*|reazion\w*|problem\w*)/g;
// Il nome della cosa contiene "senza" (che altrove è un dubbio): si toglie prima del controllo.
const NOME_COSA = /senza glutine|senza lattosio|gluten.?free|lactose.?free|per (?:i |le )?celiac\w*|ai celiac\w*|alle celiac\w*/g;
// Negazioni, dubbi, confronti, attese deluse (come in prova-requisito.ts, più stretto: "ma" e "pero" compresi).
const DUBBIO = /\b(non|niente|nessun[oa]?|senza|manca\w*|mai|purtroppo|peccato|poco|forse|granche|deludent\w*|delusion\w*|aspett\w*|rispetto|invece|tranne|nonostante|nulla|pero|ma|troppo|pecca|solo|dovev\w*|volev\w*|sper\w*|sarebbe|neanche|nemmeno|neppure|meno|unico|unica|limitat\w*|scars\w*|ridott\w*|chiedete|chiedere|chiedi|attenzione a|occhio|rischio|dubbi\w*|incert\w*|anche se|not|but|however|only)\b/;
// Per il ✓ la frase deve parlare della cosa (piatti senza glutine, attenzione ai celiaci), non della persona:
// "Mio marito è celiaco, io ho preso la carbonara buonissima" non dice niente del senza glutine.
const COSA = /senza glutine|gluten.?free|\b(?:per|ai|alle|dei|delle|degli) (?:i |le |gli )?(?:\w+ )?celiac\w*|celiachia|\bgf\b/;
// Ne parla bene: un giudizio positivo nella stessa frase.
const POSITIVO = /\b(bell\w*|perfett\w*|stupend\w*|sublim\w*|eccellen\w*|fenomenal\w*|spettacolar\w*|incredibil\w*|paradiso|sogno|ottim\w*|meraviglios\w*|fantastic\w*|eccezional\w*|buon\w*|buonissim\w*|squisit\w*|gustos\w*|delizios\w*|attent\w*|attenzione|disponibil\w*|gentil\w*|preparat\w*|cura|curat\w*|tranquill\w*|serenita|sicur\w*|separat\w*|dedicat\w*|apposit\w*|ampia|ampio|tant\w*|consigliat\w*|consiglio|top|super|great|amazing|delicious|excellent|careful|safe)\b/;

// Quanto testo di recensioni va all'AI per la conferma (≈1.000 token, al massimo 2 frasi per locale).
const CONTESTO_MAX = 4000;
// Stare male, anche senza nominare il glutine (casi del terzo revisore, 28/11).
const MALESSERE = /\bplacch\w*|\bdermatit\w*|\banticorp\w*|\bantistaminic\w*|\bcortison\w*|\bcrisi\b|\ba letto\b|\bin bed\b|\bsul water|\bmigrain\w*|\bemicrani\w*|\bbloat\w*|\bpelle\b|\beruzion\w*|\brash\b|\b(?:due|tre|quattro|\d) giorni (?:a letto|male|di)|\bdoctor\b|\bmedic[oi]\b|\b(?:stat|sentit|stav)[oaie] (?:\w+ )?(?:mal\w*|da cani|malissimo)|\bsto male|\bstar male|\bmalissimo|malessere|\bmal di (?:pancia|stomaco|testa)|\bvomit\w*|\bnause\w*|\borticari\w*|\bfebbre|\bbolle\b|\bsfog\w*|\bprurit\w*|\bcrampi|\bdiarrea|dissenteria|\bgonfi\w*|\bsintom\w*|\breazion\w*|\bdistrutt[oaie]|\bda cani\b|pronto soccorso|\bin bagno\b|\bintestin\w*|\b(?:got|felt|was|were|been) (?:\w+ )?(?:sick|ill|awful|terrible)\b|\bfeeling (?:awful|sick|ill)|\bup all night|\breacted\b|\bglutened|\bthrew up|\bvomited/;
// Ombre (quarto revisore 28/11: anche ogni segno di "dopo", che arriva prima del sintomo: «poi», «il giorno dopo», «la notte»,
// «by mistake»; banco, tagliere, «same», pangrattato, «il forno è uno solo», «chiedete»): il senza glutine c'era una volta, lo dicono altri, è di un altro posto, quel giorno non c'era, è comprato
// già fatto, il forno dedicato solo certi giorni, pane normale portato al celiaco, sarcasmo.
const OMBRA = /\bdopo\b|\bpoi\b|\bnotte\b|\blater\b|\bafterwards?\b|\bnext (?:day|morning|night)|\bhours? later|\bby mistake|\bbanc[oh]\w*|\btaglier\w*|\bsame\b|\bbreadcrumb\w*|\bpangrattat\w*|\buno sol[oa]\b|\bchiedete\b|\bchiedi sempre|\bask (?:for|them)|\banni fa\b|\buna volta\b|\bnon (?:lo |la |li |le |l')?(?:fanno|fa|hanno|preparano|servono) piu\b|\bhanno smesso|\bsmess[oa]\b|\bnon c'e piu|\bprima (?:c'era|facevano|avevano)|\b(?:mi |ci )?(?:dicono|dice|dicevano|hanno detto|ha detto|raccontano)\b|\bcosi dicono|\brecension\w*|\bon paper|\bsulla carta|\bquando c'e\b|\bfinit[oaie]\b|\bterminat[oaie]\b|\besaurit\w*|\bchius[oaie]\b|\baccanto\b|\bdi fronte\b|\bpanifici\w*|\bsupermercat\w*|\bgia fatt\w*|\bconfezion\w*|\bindustrial\w*|\bsurgelat\w*|\bcertificat\w*|\b(?:forn\w*|cucin\w*|friggitri\w*|olio|padell\w*|piastr\w*) (?:\w+ ){0,2}stess[oaie]\b|\b(?:pane|pasta|past[ae]|pizz[ae]|impasto|birra|farina|panatura|crostin\w*|piatt\w*) normal[ei]\b|\bregular (?:bread|pasta|pizza|beer|flour)\b|\bsolo (?:un|una|il|la|le|i)\b|\binsalat\w*|\bunico giorno|\bsolo (?:il|di) (?:lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica)|\bimmangiabil\w*|\bmai piu\b|\bfiducia\b|\broulette\b|\bcolpa\b|\bdimenticare\b|\bmiracol\w*|\bfarina\b|\bresponsabilit\w*|\bvassoi\w*|\bcrostin\w*|\bno idea\b|\bbe careful\b|^attent[ie] (?:a|ai|alle|al)\b|\bstill\b|\bafterwards\b|\bstess[oaie] (?:\w+ )?(?:padell|forn|cucin|friggitri|olio|pal[ae]|pian|vassoi|piastr|taglier|bancon|acqua|man[io]|posat|coltell|superfic)\w*|\bcartone\b|\bse (?:ami|amate|vi piace|ti piace)\b|\bin comune\b|\bmangiato (?:solo|poco|niente)|\bportato da casa|\bportare (?:\w+ ){0,3}da casa|\bda casa\b/;
// In una recensione che non nomina il glutine: forno, friggitrice o cucina in comune («chiedete sempre: il forno è uno solo»).
const ALTROVE = /\b(?:forn\w*|friggitri\w*|cucin\w*|olio|padell\w*|piastr\w*)\b(?:\s+\S+){0,4}\s+(?:uno sol[oa]|una sola|in comune|condivis\w*|stess[oaie]|insieme)\b|\bstess[oaie] (?:\w+ )?(?:forn|friggitri|cucin|olio|padell|piastr|banc|taglier)\w*|\bchiedete sempre|\bsame (?:oven|fryer|kitchen|oil|board|water)/;
// Un avviso negato non è un avviso («nessuna contaminazione»), mai con «così male» o «non fanno nulla per evitare».
const senzaNegatiG = (n: string) => (/\bcosi\b|non (?:fanno|stanno|prestano|garantisc)/.test(n) ? n : n.replace(NEGATO, " "));

function frasi(text: string): string[] {
  return text.split(/(?<=[.!?…])\s+|\n+/).map((f) => f.trim()).filter(Boolean);
}

function corta(f: string, at: number): string {
  const pulita = f.replace(/\s+/g, " ").replace(/^[«"“]+|[»"”]+$/g, "");
  if (pulita.length <= MAX) return pulita;
  // Finestra attorno alla parola; se la frase finisce poco dopo, la finestra arriva alla fine (niente "senza…").
  const da = Math.min(Math.max(0, at - 50), pulita.length - MAX);
  const fine = da + MAX >= pulita.length;
  let pezzo = pulita.slice(da, da + MAX);
  if (da > 0) pezzo = pezzo.replace(/^\S*\s/, "");
  if (!fine) pezzo = pezzo.replace(/\s\S*$/, "");
  return `${da > 0 ? "…" : ""}${pezzo}${fine ? "" : "…"}`;
}

export function glutineDalleRecensioni(recensioni: { text: string; rating?: number | null }[] | null | undefined): Glutine | null {
  const lette = (recensioni ?? []).filter((r) => typeof r?.text === "string" && r.text.trim().length > 0);
  if (lette.length === 0) return null;
  let attenzione: string | null = null;
  let basso: { f: string; voto: number; grave: number } | null = null;
  let neParla: { f: string; punti: number } | null = null;
  let quante = 0; // recensioni che ne parlano (per "3 recensioni ne parlano")
  const bene: string[] = [];
  // Revisori 28/11: all'AI vanno TUTTE le recensioni lette (max 5), anche quelle che non nominano il glutine («di notte è
  // stata male come sempre quando sbagliano»), non solo quella della
  // frase («infornate insieme alle altre» in un'altra recensione da 5 stelle lasciava passare il ✓).
  // Terzo revisore 28/11: recensioni INTERE (prima si tagliavano a 600 caratteri e l'avviso in fondo spariva), fino al
  // limite totale; prima quelle che parlano di glutine o di stare male, poi le altre.
  const peso = (t: string) => (MENZIONE.test(normalizza(t)) || MALESSERE.test(normalizza(t)) ? 0 : 1);
  const tutteSulGlutine = lette.map((r, i) => ({ t: `Recensione ${i + 1}: ${r.text.replace(/\s+/g, " ").trim()}`, p: peso(r.text), i }))
    .sort((a, b) => a.p - b.p || a.i - b.i).map((x) => x.t).join("\n\n").slice(0, CONTESTO_MAX);
  // Stare male in QUALUNQUE recensione, anche senza la parola glutine («mia moglie, intollerante, di notte è stata male»):
  // niente ✓ (si scende a "ne parla"), come per l'avviso.
  // Anche un avviso di contaminazione in una recensione che non nomina il glutine («poi ho visto la stessa padella»).
  const malessereAltrove = lette.some((r) => frasi(r.text).some((f) => { const n = senzaNegatiG(normalizza(f)); return MALESSERE.test(n) || ATTENZIONE.test(n) || ALTROVE.test(n); }));
  let tutteBene = true; // ogni recensione che ne parla deve parlarne bene, senza ombre: sennò niente ✓
  for (const r of lette) {
    const tutte = frasi(r.text);
    const sulGlutine = tutte.map((f) => ({ f, n: normalizza(f) })).map((x) => ({ ...x, at: x.n.search(MENZIONE) })).filter((x) => x.at >= 0);
    if (sulGlutine.length === 0) continue;
    quante++;
    // Revisore 27/11: l'avviso si cerca in TUTTA la recensione che parla del glutine, non solo nella frase
    // («Pasta senza glutine ottima. Dopo sono stata malissimo.» dava ✓). La frase mostrata: quella dell'avviso,
    // preceduta da quella sul glutine se l'avviso da solo non lo nomina.
    // La negazione evita solo il ⚠️ («nessuna contaminazione»), mai con «così male» o «non fanno nulla per evitare».
    const senzaNegati = senzaNegatiG;
    const avviso = tutte.find((f) => ATTENZIONE.test(senzaNegati(normalizza(f))));
    // "con il glutine", "per errore" contano da 3 stelle in giù: nelle 4-5 stelle sono confronti («buona come quella con il glutine»).
    const grave = (r.rating ?? 3) <= 3 ? sulGlutine.find((x) => GRAVE.test(x.n)) : undefined;
    if (avviso || grave) {
      if (!attenzione) {
        // Il fatto prima del contorno: «era con glutine» prima di «per errore».
        const fatto = sulGlutine.find((x) => (r.rating ?? 3) <= 3 && /\bcon (?:il )?glutine\b|non (?:era|erano|fosse)/.test(x.n))?.f;
        const f = fatto ?? avviso ?? grave!.f;
        const n = normalizza(f);
        attenzione = MENZIONE.test(n) ? corta(f, n.search(MENZIONE)) : `${corta(sulGlutine[0].f, sulGlutine[0].at)} … ${corta(f, 0)}`;
      }
      continue;
    }
    // Recensione da 1-2 stelle che ne parla, senza parole d'avviso: si dice, in grigio, senza ⚠️ (revisore 27/11:
    // «dolci arrivati schiacciati» non è un problema di glutine).
    if (r.rating != null && r.rating <= 2) {
      const x = sulGlutine.find((y) => /\bcon (?:il )?glutine\b|non (?:era|erano|fosse)/.test(y.n)) ?? sulGlutine[0];
      if (!basso || r.rating < basso.voto) basso = { f: corta(x.f, x.at), voto: r.rating, grave: 0 };
      continue;
    }
    const voto = r.rating ?? 3;
    // Il ✓ solo se nessuna frase sul glutine della recensione ha un dubbio («…ma solo un tipo», «anche se l'olio è lo stesso»).
    // Secondo revisore 27/11: una parola d'avviso anche negata, o un "però / peccato / ma" in un'altra frase della
    // stessa recensione, toglie il ✓ (la negazione evita il ⚠️, non regala il ✓).
    const ombra = tutte.some((f) => ATTENZIONE.test(normalizza(f)) || MALESSERE.test(normalizza(f)) || OMBRA.test(normalizza(f)) || /\b(pero|peccato|purtroppo|ma|tuttavia|but|though|unfortunately|scherz\w*|dubito|rischi\w*|come no)\b/.test(normalizza(f)));
    const dubbia = ombra || sulGlutine.some((x) => DUBBIO.test(x.n.replace(NOME_COSA, " ")) || x.n.includes("?"));
    let beneQui: string | null = null;
    for (const x of sulGlutine) {
      const resto = x.n.replace(NOME_COSA, " ");
      const cosa = COSA.test(x.n), positivo = POSITIVO.test(resto);
      if (voto >= 4 && !dubbia && !beneQui && cosa && x.f.length >= 25 && positivo) { beneQui = corta(x.f, x.at); continue; }
      // "Ne parla": la frase che parla della cosa e bene, poi il voto (non «la mia ragazza celiaca ha avuto un problema»).
      const punti = (cosa ? 20 : 0) + (positivo ? 10 : 0) + voto;
      if (!neParla || punti > neParla.punti) neParla = { f: corta(x.f, x.at), punti };
    }
    if (beneQui) bene.push(beneQui);
    else tutteBene = false;
  }
  // Un avviso vince sempre: un locale non può essere "✓" se anche una sola recensione mette in guardia.
  if (attenzione) return { stato: "attenzione", frase: attenzione, n: bene.length, lette: lette.length };
  if (basso) return { stato: "ne-parla", frase: basso.f, n: bene.length, lette: lette.length, voto: basso.voto };
  // Terza versione: il ✓ solo se TUTTE le recensioni che ne parlano ne parlano bene e nessuna recensione dice di stare male.
  if (bene.length > 0 && (!tutteBene || malessereAltrove)) return { stato: "ne-parla", frase: null, n: quante, lette: lette.length };
  if (bene.length > 0) return { stato: "bene", frase: bene[0], n: bene.length, lette: lette.length, frasi: bene, candidati: bene.slice(0, 2).map((frase) => ({ frase, contesto: tutteSulGlutine })) };
  // "Ne parla" senza citazione (revisore 28/11: «Pasta senza glutine ottima.» tagliata via dal resto rassicurava).
  if (neParla) return { stato: "ne-parla", frase: null, n: quante, lette: lette.length };
  return { stato: "niente", frase: null, n: 0, lette: lette.length };
}

// Quando serve: chi ha "Senza glutine" tra i gusti o chi lo scrive nella ricerca.
export function glutineRichiesto(query: string | null | undefined, diete: string[] | null | undefined): boolean {
  return (diete ?? []).includes("celiaco") || MENZIONE.test(normalizza(query ?? ""));
}

// Le parole della riga in scheda (una sola frase, niente gergo).
export function titoloGlutine(g: Glutine): string {
  if (g.stato === "attenzione") return "Una recensione mette in guardia";
  if (g.stato === "bene") return g.n === 1 ? "Una recensione ne parla bene" : `${g.n} recensioni ne parlano bene`;
  if (g.stato === "ne-parla") return g.voto != null ? `Una recensione da ${g.voto === 1 ? "1 stella" : `${g.voto} stelle`} ne parla` : g.n > 1 ? `${g.n} recensioni ne parlano` : "Una recensione ne parla";
  return "Nessuna recensione ne parla";
}

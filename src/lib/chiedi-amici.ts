// "Chiedi agli amici" (proposta 122): parti comuni a telefono e server, senza dipendenze.
// Una domanda con un link; chi lo apre risponde senza account (nome + posto) e chi ha chiesto vede le risposte
// raccolte in una pagina, una card per posto, nell'ordine in cui sono arrivate (mai per fama del posto).

export const TESTO_MIN = 3;
export const TESTO_MAX = 160;
export const NOME_MAX = 30;
export const POSTO_NOME_MAX = 80;
export const NOTA_MAX = 140;
export const MAX_RISPOSTE = 40;
export const PER_TELEFONO = 3;
export const MAX_AL_GIORNO = 10;
export const DURATA_MS = 30 * 86_400_000;
export const CODICE_RE = /^[A-Za-z0-9]{16,32}$/;
export const RISPONDENTE_RE = /^[A-Za-z0-9_-]{16,64}$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const spazi = (s: string) => s.replace(/\s+/g, " ").trim();

export function testoPulito(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = spazi(v);
  return t.length >= TESTO_MIN && t.length <= TESTO_MAX ? t : null;
}

export function nomePulito(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const n = spazi(v);
  return n.length >= 1 && n.length <= NOME_MAX ? n : null;
}

export function postoNomePulito(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const n = spazi(v);
  return n.length >= 2 && n.length <= POSTO_NOME_MAX ? n : null;
}

/** La riga facoltativa: vuota → null; troppo lunga → "lunga" (errore da mostrare). */
export function notaPulita(v: unknown): string | null | "lunga" {
  if (typeof v !== "string") return null;
  const n = spazi(v);
  if (!n) return null;
  return n.length <= NOTA_MAX ? n : "lunga";
}

// Solo i link che servono a ritrovare un posto: Google Maps, Instagram, TikTok, TheFork. Niente altro (spam).
// Domini Google scritti per intero (revisore 7/12: «google\.[a-z.]+» faceva passare google.com.evil.io).
const GOOGLE_TLD = "(com|it|co\\.uk|de|fr|es|ch|at|nl|be|pt|ie)";
const HOST_OK = [new RegExp(`^(www\\.)?google\\.${GOOGLE_TLD}$`), new RegExp(`^maps\\.google\\.${GOOGLE_TLD}$`), /^maps\.app\.goo\.gl$/, /^goo\.gl$/, /^(www\.)?instagram\.com$/, /^(www\.|vm\.|m\.)?tiktok\.com$/, /^(www\.)?thefork\.(it|com)$/];

/** Il link incollato, ripulito; "" se vuoto; null se non è un link accettato. */
export function linkPulito(v: unknown): string | null | "" {
  if (v == null) return "";
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t) return "";
  // Si incolla spesso con del testo prima ("Guarda qui https://…"): si prende il primo indirizzo.
  const m = t.match(/https?:\/\/\S+/i);
  if (!m) return null;
  let u: URL;
  try { u = new URL(m[0]); } catch { return null; }
  const host = u.hostname.toLowerCase();
  if (!HOST_OK.some((re) => re.test(host))) return null;
  if (/^(www\.)?google\./.test(host) && !u.pathname.startsWith("/maps")) return null;
  // goo.gl era un accorciatore qualsiasi: solo goo.gl/maps (revisore 7/12).
  if (host === "goo.gl" && !u.pathname.startsWith("/maps")) return null;
  u.username = "";
  u.password = "";
  u.protocol = "https:";
  const s = u.toString();
  return s.length <= 300 ? s : null;
}

/** Da dove viene il link, per l'etichetta del tasto. */
export function fonteLink(link: string): string {
  const h = (() => { try { return new URL(link).hostname; } catch { return ""; } })();
  if (h.includes("instagram")) return "Instagram";
  if (h.includes("tiktok")) return "TikTok";
  if (h.includes("thefork")) return "TheFork";
  return "Google Maps";
}

export type RispostaPosto = {
  id: string | null; // UUID del catalogo (posto scelto dalla mappa) o null (scritto a mano)
  gid: string | null;
  nome: string;
  categoria: string | null;
  zona: string | null;
  verdetto: string | null;
};

export type Risposta = {
  id: string;
  nome: string;
  posto: RispostaPosto;
  link: string | null;
  nota: string | null;
  mia: boolean;
  creata: string;
};

export type DomandaStato = {
  codice: string;
  testo: string;
  chi: string | null; // nome di chi chiede
  sonoIo: boolean;
  creata: string;
  risposte: Risposta[];
  piena: boolean;
  mieRisposte: number;
  seguaci: boolean; // proposta 126: la domanda è visibile a chi segue chi ha chiesto (lo sa anche chi risponde)
};

export type GruppoRisposte = { chiave: string; posto: RispostaPosto; link: string | null; voci: { id: string; nome: string; nota: string | null; mia: boolean }[]; mia: boolean };

export const norm = (s: string) => s.toLocaleLowerCase("it").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** Le risposte raggruppate per posto (stesso UUID o stesso nome scritto), nell'ordine della prima risposta. */
export function raggruppa(risposte: Risposta[]): GruppoRisposte[] {
  const gruppi = new Map<string, GruppoRisposte>();
  const perNome = new Map<string, string>(); // nome normalizzato → chiave del gruppo
  for (const r of [...risposte].sort((a, b) => a.creata.localeCompare(b.creata))) {
    const n = norm(r.posto.nome);
    let chiave = r.posto.id ?? perNome.get(n) ?? `nome:${n}`;
    // Scritto a mano prima, scelto dalla mappa dopo: la card diventa quella del posto vero (con il verdetto).
    if (r.posto.id && !gruppi.has(r.posto.id)) {
      const g = gruppi.get(`nome:${n}`);
      if (g) { gruppi.delete(g.chiave); g.chiave = r.posto.id; g.posto = r.posto; gruppi.set(g.chiave, g); }
    }
    if (!r.posto.id && perNome.get(n)) chiave = perNome.get(n)!;
    if (!perNome.has(n) || r.posto.id) perNome.set(n, chiave);
    const g = gruppi.get(chiave);
    if (g) {
      g.voci.push({ id: r.id, nome: r.nome, nota: r.nota, mia: r.mia });
      if (!g.link && r.link) g.link = r.link;
      if (r.mia) g.mia = true;
      continue;
    }
    gruppi.set(chiave, { chiave, posto: r.posto, link: r.link, voci: [{ id: r.id, nome: r.nome, nota: r.nota, mia: r.mia }], mia: r.mia });
  }
  return [...gruppi.values()];
}

/** "Giulia", "Giulia e Marco", "Giulia, Marco e altri 2". */
export function chiLoDice(nomi: string[]): string {
  const u = [...new Set(nomi)];
  if (u.length <= 1) return u[0] ?? "";
  if (u.length === 2) return `${u[0]} e ${u[1]}`;
  if (u.length === 3) return `${u[0]}, ${u[1]} e ${u[2]}`;
  return `${u[0]}, ${u[1]} e altri ${u.length - 2}`;
}

/** Il messaggio per WhatsApp: la domanda e il link (senza «?» doppio se la domanda è già una domanda). */
export function messaggioDomanda(testo: string, url: string): string {
  return `${testo}\n${/\?\s*$/.test(testo) ? "Rispondi qui" : "Mi consigli un posto? Rispondi qui"}, basta il tuo nome: ${url}`;
}

/** Il primo nome di chi chiede, per "Lorenzo chiede". */
export function primoNome(n: string | null): string | null {
  const t = n?.trim().split(/\s+/)[0];
  return t ? t.slice(0, 20) : null;
}

/**
 * «Cerca» su un posto scritto a mano (8/12): la zona o la città nominata nella domanda («una pizzeria a Trastevere»)
 * si aggiunge al nome, così la ricerca non trova un omonimo dall'altra parte d'Italia. Solo parole intere, prima il
 * quartiere poi la città; se il nome la contiene già, o la domanda non ne nomina, resta il nome da solo.
 */
// Nomi di zona che, seguiti da queste parole, sono un altro posto (normalizzati come norm()).
const ALTRI_POSTI: Record<string, string[]> = { isola: ["tiberina", "sacra"] };

export function cercaConZona(nome: string, domanda: string, zone: { nome: string; citta: string }[]): string {
  const d = ` ${norm(domanda)} `;
  const n = ` ${norm(nome)} `;
  const c = (s: string) => d.includes(` ${norm(s)} `);
  // La zona nominata per prima nella domanda, non la prima della lista (revisore 8/12).
  const pos = (x: string) => d.indexOf(` ${norm(x)} `);
  // Minore dell'8/12: «Isola Tiberina» (Roma) non è il quartiere Isola (Milano). Una zona seguita da una parola che ne
  // fa un altro posto non conta; e se la domanda nomina una città, valgono solo le zone di quella città.
  const falso = (x: string) => (ALTRI_POSTI[norm(x)] ?? []).some((dopo) => d.includes(` ${norm(x)} ${dopo} `));
  const citta = [...new Set(zone.map((x) => x.citta))].filter(c);
  const z = zone.filter((x) => c(x.nome) && !falso(x.nome) && (citta.length === 0 || citta.includes(x.citta))).sort((a, b) => pos(a.nome) - pos(b.nome))[0];
  const luogo = z ? `${z.nome} ${z.citta}` : citta.sort((a, b) => d.indexOf(` ${norm(a)} `) - d.indexOf(` ${norm(b)} `))[0] ?? null;
  if (!luogo) return nome;
  const parti = luogo.split(" ").filter((p) => !n.includes(` ${norm(p)} `));
  return parti.length ? `${nome} ${parti.join(" ")}` : nome;
}

// «Ti hanno risposto» in home (8/12, minori del revisore): il «già visto» delle domande anche in un cookie corto, così
// il server disegna subito la card giusta (prima compariva dopo il caricamento e spostava la home di ~70 px) e la card
// sparisce anche dove il telefono non ha localStorage. Formato: «codice:millisecondi in base 36», separati da «.».
export const VISTO_COOKIE = "mapetite.chiedi.visto";
export const VISTO_COOKIE_MAX = 20; // come il localStorage (revisore 8/12): oltre la decima la card non salta più

export function vistiDaCookie(v: string | undefined | null): Record<string, string> {
  const out: Record<string, string> = {};
  for (const pezzo of (v ?? "").split(".").slice(0, VISTO_COOKIE_MAX * 2)) {
    const [codice, t] = pezzo.split(":");
    const ms = t && /^[0-9a-z]{1,10}$/.test(t) ? parseInt(t, 36) : NaN;
    if (codice && CODICE_RE.test(codice) && Number.isFinite(ms)) out[codice] = new Date(ms).toISOString();
  }
  return out;
}

/** Le ultime VISTO_COOKIE_MAX domande viste, al millisecondo (al secondo una risposta arrivata subito dopo l'apertura
 * risultava già vista: visto nel giro del 8/12). */
export function vistiACookie(visti: Record<string, string>): string {
  return Object.entries(visti)
    .filter(([c, q]) => CODICE_RE.test(c) && !Number.isNaN(Date.parse(q)))
    .sort((a, b) => Date.parse(b[1]) - Date.parse(a[1])).slice(0, VISTO_COOKIE_MAX)
    .map(([c, q]) => `${c}:${Date.parse(q).toString(36)}`).join(".");
}

/** La prima domanda (già in ordine, la più recente prima) con una risposta arrivata dopo l'ultima apertura. */
export function primaConRisposteNuove<T extends { codice: string; ultima: string | null }>(domande: T[], visti: Record<string, string>): T | null {
  return domande.find((d) => {
    const q = d.ultima ? Date.parse(d.ultima) : NaN;
    const v = visti[d.codice] ? Date.parse(visti[d.codice]) : NaN;
    return !Number.isNaN(q) && (Number.isNaN(v) || q > v);
  }) ?? null;
}

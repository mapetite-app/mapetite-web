// «Li hai guardati» (proposta 127, 8/12): i posti di cui hai aperto la scheda da una ricerca, dalla mappa o
// dall'assistente e che non hai salvato. È il cuore di VISIONE.md ("non perderlo quando lo incontri"): Google
// Maps ha "Visti di recente", noi li rimettiamo in home con «＋ Salva» in un tocco.
// Solo nel telefono (localStorage), mai sui nostri server; al massimo 8 posti e 7 giorni (le coordinate Google
// restano ben dentro i 30 giorni consentiti). Nessuna chiamata a Google: riaprirli usa quello che è già qui.

export const VISTI_KEY = "mapetite.visti";
export const VISTI_GIORNI = 7;
const VISTI_MS = VISTI_GIORNI * 86_400_000;
export const VISTI_MAX = 8;
const EVENTO = "mapetite:visti";

export type Visto = {
  id: string; // Place ID Google (i salvati hanno l'UUID e non entrano qui)
  name: string;
  category: string | null;
  address: string | null;
  lat: number;
  lng: number;
  rating: number | null;
  priceLevel: number | null;
  verdict: string | null;
  // Per riaprire la scheda com'era (foto con il suo autore, che Google chiede di mostrare; telefono e sito per Prenota).
  photoRef?: string | null;
  photoAuthor?: string | null;
  phone?: string | null;
  websiteUri?: string | null;
  t: number; // quando è stata aperta la scheda l'ultima volta
};

function testo(x: unknown, max: number): string | null {
  return typeof x === "string" && x.trim() ? x.trim().slice(0, max) : null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function numero(x: unknown): number | null {
  return typeof x === "number" && Number.isFinite(x) ? x : null;
}

/** Tiene solo le voci valide, non scadute e non dal futuro (orologio spostato), la più recente prima. Pura. */
export function pulisciVisti(raw: unknown, adesso: number): Visto[] {
  if (!Array.isArray(raw)) return [];
  const visti: Visto[] = [];
  const presi = new Set<string>();
  for (const v of raw as Record<string, unknown>[]) {
    if (!v || typeof v !== "object") continue;
    const id = typeof v.id === "string" ? v.id.slice(0, 300) : "";
    const name = typeof v.name === "string" ? v.name.trim().slice(0, 120) : "";
    const lat = numero(v.lat), lng = numero(v.lng), t = numero(v.t);
    if (!id || UUID.test(id) || !name || lat == null || lng == null || t == null) continue;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || adesso - t > VISTI_MS || t - adesso > 60_000 || presi.has(id)) continue;
    presi.add(id);
    visti.push({
      id, name, lat, lng, t,
      category: typeof v.category === "string" ? v.category.slice(0, 80) : null,
      address: typeof v.address === "string" ? v.address.slice(0, 200) : null,
      rating: numero(v.rating),
      priceLevel: numero(v.priceLevel),
      verdict: typeof v.verdict === "string" && v.verdict.trim() ? v.verdict.trim().slice(0, 300) : null,
      photoRef: testo(v.photoRef, 500), photoAuthor: testo(v.photoAuthor, 120), phone: testo(v.phone, 40), websiteUri: testo(v.websiteUri, 500),
    });
  }
  return visti.sort((a, b) => b.t - a.t).slice(0, VISTI_MAX);
}

function leggiTutti(adesso = Date.now()): Visto[] {
  try {
    return pulisciVisti(JSON.parse(window.localStorage.getItem(VISTI_KEY) ?? "[]"), adesso);
  } catch {
    return [];
  }
}

function scrivi(visti: Visto[]): void {
  try {
    window.localStorage.setItem(VISTI_KEY, JSON.stringify(visti.slice(0, VISTI_MAX)));
    window.dispatchEvent(new Event(EVENTO));
  } catch { /* navigazione privata o spazio pieno: niente «Li hai guardati», nessun errore */ }
}

/** Ricorda (o porta in cima) un posto aperto. Un verdetto già noto non si perde se la nuova apertura non lo ha. */
export function ricordaVisto(p: Omit<Visto, "t">, adesso = Date.now()): void {
  if (typeof window === "undefined" || !p.id || UUID.test(p.id)) return;
  const prima = leggiTutti(adesso);
  const vecchio = prima.find((v) => v.id === p.id);
  const nuovo: Visto = {
    ...p, verdict: p.verdict ?? vecchio?.verdict ?? null, photoRef: p.photoRef ?? vecchio?.photoRef ?? null, photoAuthor: p.photoAuthor ?? vecchio?.photoAuthor ?? null,
    phone: p.phone ?? vecchio?.phone ?? null, websiteUri: p.websiteUri ?? vecchio?.websiteUri ?? null, t: adesso,
  };
  scrivi(pulisciVisti([nuovo, ...prima.filter((v) => v.id !== p.id)], adesso));
}

type Dettagli = Partial<Pick<Visto, "verdict" | "photoRef" | "photoAuthor" | "phone" | "websiteUri">>;
/** Aggiunge verdetto, foto e contatti arrivati dopo l'apertura, senza cambiare l'ordine. Mai cancella un dato già noto. */
export function dettagliVisto(id: string, d: Dettagli): void {
  if (typeof window === "undefined") return;
  const visti = leggiTutti();
  const v = visti.find((x) => x.id === id);
  if (!v) return;
  let cambiato = false;
  for (const k of ["verdict", "photoRef", "photoAuthor", "phone", "websiteUri"] as const) {
    const nuovo = d[k]?.trim();
    if (nuovo && v[k] !== nuovo) { v[k] = nuovo; cambiato = true; }
  }
  if (cambiato) scrivi(pulisciVisti(visti, Date.now()));
}

export function togliVisto(id: string): void {
  if (typeof window === "undefined") return;
  const visti = leggiTutti();
  if (visti.some((v) => v.id === id)) scrivi(visti.filter((v) => v.id !== id));
}

/** All'uscita dall'account (revisore 8/12): su un telefono condiviso chi entra dopo non vede i posti guardati da altri. */
export function dimenticaVisti(): void {
  try { window.localStorage.removeItem(VISTI_KEY); window.dispatchEvent(new Event(EVENTO)); } catch { /* niente da fare */ }
}

export function vistoDaMemoria(id: string): Visto | null {
  if (typeof window === "undefined") return null;
  return leggiTutti().find((v) => v.id === id) ?? null;
}

// Per useSyncExternalStore: la stringa grezza (stabile tra due letture uguali), poi pulita da chi la usa.
export function iscrivitiVisti(cb: () => void): () => void {
  window.addEventListener(EVENTO, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVENTO, cb); window.removeEventListener("storage", cb); };
}
export function vistiGrezzi(): string {
  try { return window.localStorage.getItem(VISTI_KEY) ?? "[]"; } catch { return "[]"; }
}

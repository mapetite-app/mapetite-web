// «Tienilo da parte» (proposta 129, 9/12; PROBLEMI.md 50): chi non ha l'account tocca Salva e il posto resta su questo
// telefono, invece di finire subito davanti al login. Appena entra (o si registra) i posti tenuti da parte passano tra
// i suoi salvati, con lo stato scelto. Prima (fino all'8/12) si teneva un posto solo, per 2 ore, e si andava al login.
// Solo nel telefono (localStorage), mai sui nostri server; al massimo 20 posti e 7 giorni, come «Li hai guardati»
// (le coordinate Google restano ben dentro i 30 giorni consentiti). Zero Google, zero AI.
import { firmaPer, rememberFirme } from "@/lib/catalog-firme";

export const DA_PARTE_KEY = "mapetite.da-parte";
const VECCHIA_KEY = "mapetite-salva-dopo-accesso"; // il posto unico di prima: si legge ancora una volta
export const DA_PARTE_GIORNI = 7;
const DA_PARTE_MS = DA_PARTE_GIORNI * 86_400_000;
export const DA_PARTE_MAX = 20;
export const DA_PARTE_EVENTO = "mapetite:da-parte";

export type PostoDaParte = {
  id: string; // Place ID Google, oppure UUID Mapetite (pagina pubblica del locale)
  name: string;
  category: string | null;
  address: string | null;
  lat: number;
  lng: number;
  rating: number | null;
  priceLevel: number | null;
};
export type DaParte = { place: PostoDaParte; tags: string[]; firma?: unknown; t: number };

const STATI = new Set(["Da provare", "Già visitato"]);
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function numero(x: unknown): number | null {
  return typeof x === "number" && Number.isFinite(x) ? x : null;
}

/** Tiene solo le voci valide, non scadute e non dal futuro, la più recente prima, una per posto. Pura. */
export function pulisciDaParte(raw: unknown, adesso: number): DaParte[] {
  if (!Array.isArray(raw)) return [];
  const out: DaParte[] = [];
  const presi = new Set<string>();
  const ordinati = [...raw].filter((v) => v && typeof v === "object").sort((a, b) => (numero(b.t) ?? 0) - (numero(a.t) ?? 0));
  for (const v of ordinati as Record<string, unknown>[]) {
    const p = (v.place ?? {}) as Record<string, unknown>;
    const id = typeof p.id === "string" ? p.id.slice(0, 300) : "";
    const name = typeof p.name === "string" ? p.name.trim().slice(0, 120) : "";
    const lat = numero(p.lat), lng = numero(p.lng), t = numero(v.t);
    if (!id || !name || lat == null || lng == null || t == null || presi.has(id)) continue;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || adesso - t > DA_PARTE_MS || t - adesso > 60_000) continue;
    presi.add(id);
    // Solo i due stati possibili: mai tag arbitrari dal telefono.
    const tags = Array.isArray(v.tags) ? (v.tags as unknown[]).filter((x): x is string => typeof x === "string" && STATI.has(x)).slice(0, 1) : [];
    out.push({
      place: {
        id, name, lat, lng,
        category: typeof p.category === "string" ? p.category.slice(0, 80) : null,
        address: typeof p.address === "string" ? p.address.slice(0, 200) : null,
        rating: numero(p.rating),
        priceLevel: numero(p.priceLevel),
      },
      tags: tags.length > 0 ? tags : ["Da provare"],
      firma: v.firma,
      t,
    });
    if (out.length >= DA_PARTE_MAX) break;
  }
  return out;
}

function leggiGrezzo(): unknown[] {
  try {
    const raw = localStorage.getItem(DA_PARTE_KEY);
    const lista = raw ? (JSON.parse(raw) as unknown) : [];
    const out = Array.isArray(lista) ? [...lista] : [];
    // Il posto unico di prima (salvataggio che aspettava il login, 2 ore): entra nella lista una volta.
    const vecchio = localStorage.getItem(VECCHIA_KEY);
    if (vecchio) {
      localStorage.removeItem(VECCHIA_KEY);
      const v = JSON.parse(vecchio) as { at?: number };
      if (v && typeof v.at === "number" && Date.now() - v.at <= 2 * 60 * 60 * 1000) out.push({ ...v, t: v.at });
      // Revisore 9/12: si riscrive subito la lista unita, se no la prima lettura lo consumerebbe.
      localStorage.setItem(DA_PARTE_KEY, JSON.stringify(out));
    }
    return out;
  } catch {
    return [];
  }
}

// false se il telefono non lascia scrivere (Safari con i dati dei siti bloccati): chi chiama torna al login.
function scrivi(lista: DaParte[]): boolean {
  try {
    if (lista.length === 0) localStorage.removeItem(DA_PARTE_KEY);
    else localStorage.setItem(DA_PARTE_KEY, JSON.stringify(lista));
    return true;
  } catch {
    return false;
  }
}

/** Per useSyncExternalStore: la stringa salvata (stabile finché non cambia). */
export function daParteGrezzi(): string {
  try { return localStorage.getItem(DA_PARTE_KEY) ?? "[]"; } catch { return "[]"; }
}

export function iscrivitiDaParte(cb: () => void): () => void {
  const su = (e: Event) => { if (!(e instanceof StorageEvent) || e.key === DA_PARTE_KEY) cb(); };
  window.addEventListener(DA_PARTE_EVENTO, su);
  window.addEventListener("storage", su);
  return () => { window.removeEventListener(DA_PARTE_EVENTO, su); window.removeEventListener("storage", su); };
}

export function postiDaParte(): DaParte[] {
  return pulisciDaParte(leggiGrezzo(), Date.now());
}

/** Tiene da parte un posto (o ne aggiorna lo stato) e avvisa l'app (avviso, home, Salvati).
 *  Restituisce quanti sono da parte, o 0 se il telefono non lascia scrivere (allora si va al login come prima). */
export function tieniDaParte(place: PostoDaParte, tags: string[], avviso = true): number {
  const adesso = Date.now();
  const nuovo: DaParte = {
    place: { id: place.id, name: place.name, category: place.category ?? null, address: place.address ?? null, lat: place.lat, lng: place.lng, rating: place.rating ?? null, priceLevel: place.priceLevel ?? null },
    tags, firma: UUID.test(place.id) ? undefined : firmaPer(place.id), t: adesso,
  };
  const lista = pulisciDaParte([nuovo, ...leggiGrezzo().filter((v) => (v as DaParte)?.place?.id !== place.id)], adesso);
  if (!scrivi(lista) || !lista.some((v) => v.place.id === place.id)) return 0;
  window.dispatchEvent(new CustomEvent(DA_PARTE_EVENTO, { detail: avviso ? { nome: place.name, n: lista.length } : null }));
  return lista.length;
}

/** Rimette sul telefono, senza avviso, i posti che dopo l'accesso non sono passati (rete, errore): si riprova dopo. */
export function rimettiDaParte(falliti: DaParte[]) {
  if (falliti.length === 0) return;
  scrivi(pulisciDaParte([...falliti, ...leggiGrezzo()], Date.now()));
  window.dispatchEvent(new CustomEvent(DA_PARTE_EVENTO, { detail: null }));
}

export function togliDaParte(id: string) {
  scrivi(postiDaParte().filter((v) => v.place.id !== id));
  window.dispatchEvent(new CustomEvent(DA_PARTE_EVENTO, { detail: null }));
}

/** Li legge e li cancella: dopo l'accesso si salvano una volta sola. Ripassa le firme del server ai dati Google. */
export function prendiDaParte(): DaParte[] {
  const lista = postiDaParte();
  scrivi([]);
  rememberFirme(lista.filter((v) => !UUID.test(v.place.id)).map((v) => ({ id: v.place.id, firma: v.firma })));
  return lista;
}

/** Il login, chiamato da chi ha già dei posti da parte. */
export function loginDaParteUrl(n: number, nome?: string, next?: string): string {
  const testo = n <= 1 && nome
    ? `Entra o registrati: “${nome}” passa nei tuoi salvati e non lo perdi più.`
    : `Entra o registrati: i ${n} posti che hai tenuto da parte passano nei tuoi salvati.`;
  // next (pagina del locale): dopo l'accesso si torna lì, come prima (revisore 9/12).
  return `/login?message=${encodeURIComponent(testo)}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
}

"use client";

import { verdettoSenzaGlutine } from "@/lib/glutine-schermo";
import { PARLA_DI_GLUTINE, pulisciGlutineTutti, R_GLUTINE, recensioneCitabile, type Glutine } from "@/lib/glutine";
import { fraseDaRecensioni } from "@/lib/frase-recensione";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { getCategoryEmoji } from "@/lib/emoji";
import { nomeLeggibile } from "@/lib/nome-leggibile";
import { pinName } from "@/lib/pin-labels";
import type { Place } from "@/app/mappa/map-view";
import { optInAttivo, useBeta, useOptIn } from "@/lib/beta";
import { isGem } from "@/lib/gem";
import { isGiornoFesta, oggiPerFeste } from "@/lib/feste-orari";
import { fraseRisultati } from "@/lib/frase-risultati";
import { categoryLabel } from "@/lib/category-label";
import { distanceLabel, distanceMeters } from "@/lib/distance";
import PlacePhoto from "@/components/place-photo";
import { isStateTag, OPINION_DISLIKE, sortTags, STATE_TAGS, statoSalvato, tagLabel } from "@/lib/tags";
import { searchFeedbackMailto } from "@/lib/feedback";
import { trackFeature } from "@/lib/track";
import UtileFeedback from "@/components/utile-feedback";
import MandaAlGruppo from "@/components/manda-al-gruppo";
import { cityFromAddress } from "@/lib/city";
import { MIN_POSTI_TRE, MIN_SCELTI, candidatiTre, etichettaMotivo, scegliTre, tuttiDiversi, type Motivo } from "@/lib/scegli-tre";

// Solo le prime card mostrano la foto: contiene il costo di Place Photos.
export const PHOTO_CARDS = 6;
const NO_MATCH = "Nessun locale con questi filtri: togline qualcuno.";
// Margine sinistro del carosello dei risultati (px-4): prima card e pillola del titolo partono qui.
const CAROSELLO_MARGINE = 16;

export interface BottomSheetProps {
  places: Place[];
  onSelect: (place: Place) => void;
  onClose: () => void;
  // Dettaglio editoriale per locale (id → dati). Presente solo nelle ricerche AI:
  // mentre i verdetti arrivano (`loadingVerdicts`) le card mostrano un caricamento.
  details?: Record<string, ListDetails | undefined>;
  loadingVerdicts?: boolean;
  // Variante grafica della lista (voce 5, scelta con ?lista=a|b nell'URL).
  variant?: "a" | "b";
  // Punto da cui calcolare la distanza mostrata sulle card (posizione dell'utente o centro mappa).
  origin?: { lat: number; lng: number } | null;
  // Punto da cui si MOSTRA la distanza sulle card: solo la posizione vera del telefono. Dal centro della
  // mappa "650 m" si leggeva come "da te" (collaudo 23/10). Se manca, vale `origin`.
  distanceOrigin?: { lat: number; lng: number } | null;
  // Filtri rapidi controllati dal genitore (così la mappa nasconde gli stessi pin).
  quick?: ReadonlySet<QuickFilter>;
  onToggleQuick?: (f: QuickFilter) => void;
  // "Più vicini" acceso o spento (4/11): la mappa si riadatta come con gli altri filtri rapidi.
  onNearestToggle?: () => void;
  // Titolo editoriale della risposta (la richiesta dell'utente), solo nelle ricerche AI.
  title?: string | null;
  // Variante B: card al centro del carosello ↔ pin evidenziato sulla mappa.
  focusedId?: string | null;
  onFocus?: (place: Place) => void;
  // Da computer (lista a fianco della mappa): passando col mouse su una card si evidenzia il suo pin.
  onHover?: (place: Place) => void;
  // Riporta al genitore l'ordine delle card mostrate (dopo filtri rapidi e "Più vicini").
  onOrder?: (ids: string[]) => void;
  // Card già viste che l'AI giudica chiaramente fuori tema: restano al loro posto (l'ordine non salta)
  // con "Poco in tema" al posto del 💎. Quelle non ancora viste sono già state tolte dalla lista.
  offTopic?: readonly string[];
  // Cosa ha capito l'AI della richiesta (tipo, requisiti): "Ho capito: rooftop · romantico".
  understood?: string[];
  // Locali messi in fondo o lasciati fuori dalla ricerca (turistici, fuori tema): lo si dice.
  setAside?: { turistici: string[]; fuori_tema: string[]; fuori_zona?: string[]; per_te?: string[]; budget?: string[]; abbassati?: string[] } | null;
  // Punto della ricerca: il link condiviso la rifà lì (/mappa?q=…&at=lat,lng).
  shareAt?: { lat: number; lng: number } | null;
  // Frase vera da condividere quando il titolo è un'etichetta ("Altri come X"): chi apre il link rifà
  // la ricerca dei simili, non una ricerca Google della frase "Altri come X".
  shareQuery?: string | null;
  // Intestazione semplice senza azioni (es. "I tuoi salvati · Roma"), quando non c'è un titolo di ricerca.
  heading?: string | null;
  // Riapre il pannello di ricerca con la frase attuale, per correggerla.
  onRefine?: () => void;
  // Segnalibro sulle card B (solo risultati di ricerca): stato e azione dal genitore.
  isSaved?: (id: string) => boolean;
  // Stato del locale già salvato ("📌 Da provare" / "✓ Ci sono stato" / "📌 Salvato"), mostrato sulla card.
  savedLabel?: (id: string) => string | null;
  // "Per te" dai salvati: nome di un tuo salvato simile (stesso tipo e prezzo), mostrato sulla card.
  similarTo?: (id: string) => string | null;
  // "Altri come questo" (proposta 27): nella pillola "3 posti · come Da Cesare", nome com'è scritto.
  simileA?: string | null;
  onSave?: (place: Place) => void;
  // Card finale "Questi risultati non vanno?": solo per la ricerca intera, non per un gruppo di pin.
  showSearchFeedback?: boolean;
  // Condivide la lista mostrata (salvati): testo con nomi e link Google Maps.
  onShareList?: (places: Place[]) => Promise<"shared" | "copied" | null>;
  // Apre la risposta "come un articolo" (?beta=articolo): chip "Leggi" prima dei filtri rapidi.
  onOpenArticle?: () => void;
  // Lista dei propri salvati: niente filtri rapidi (mancano orari e conteggi).
  savedMode?: boolean;
  // "Più vicini" deciso da fuori (foglio Filtri dei salvati): niente chip nella lista.
  nearest?: boolean;
  // Città sulla riga dei metadati (salvati di più città: "Ristorante · ★ 4,6 · Roma · 600 m").
  showCity?: boolean;
  // Lista nuova (Lorenzo 18/10, variante B "Carosello scuro"): dove mettere la pillola "N posti"
  // sotto la barra in alto, al posto dell'intestazione sopra le card. null = lista di prima.
  pillSlot?: HTMLElement | null;
  // Cosa ha capito l'AI, in breve, accanto a "12 posti" nella pillola.
  capito?: string[];
  // "Dai tuoi salvati": fino a 3 salvati scelti dall'AI per la stessa frase, con il perché.
  fromSaved?: { place: Place; perche: string }[];
  onOpenSaved?: (place: Place) => void;
  // Posti già contati nella pillola e poi tolti perché l'AI li giudica fuori tema (non ancora visti):
  // la pillola dice "· 2 tolti" invece di passare da 12 a 10 senza spiegazione (revisore del 1/11).
  removed?: readonly string[];
  // Dati veri per la frase sopra le card (src/lib/frase-risultati.ts); null = nessuna frase.
  frase?: { categoria: string | null; zona: string | null; vicino: boolean; simileA: string | null; famosiDaParte: number; famosiNomi?: string[] } | null;
  // "Ti porterei da…" (richiesta 5 del 5/11): con una frase da chat l'AI sceglie un posto della lista
  // e dice perché, solo dai dati veri (src/lib/consiglio.ts). Prende il posto della frase sopra le card.
  consiglio?: { place: Place; perche: string } | null;
  // Il consiglio sta arrivando: la frase lo dice su una riga sua (e ha già l'altezza del consiglio).
  consiglioInArrivo?: boolean;
  // Un consiglio è stato chiesto per questa ricerca: anche se non arriva, la frase resta alta come il consiglio.
  consiglioChiesto?: boolean;
  // "Scegli tra 3" acceso (gli id dei tre) o spento (null): la mappa mostra solo i loro segnalini.
  onTre?: (ids: string[] | null) => void;
  // Revisore 15/11: la scelta vive in MapView, così aprire e chiudere la scheda di uno dei tre non la spegne.
  treDi?: string | null;
  onTreDi?: (chiave: string | null) => void;
}

// "Dai tuoi salvati" sopra i risultati (semplice prima di tutto): con un solo salvato il tocco apre la
// sua scheda; con due o tre si aprono le righe con il perché, preso solo dai dati della persona.
function DaiTuoiSalvati({ items, onOpen, inline = false, aligned = false }: { items: { place: Place; perche: string }[]; onOpen: (place: Place) => void; inline?: boolean; aligned?: boolean }) {
  const [open, setOpen] = useState(false);
  if (items.length === 0) return null;
  const first = items[0];
  const many = items.length > 1;
  const row = (it: { place: Place; perche: string }) => (
    <button
      key={it.place.id}
      type="button"
      data-testid="dai-salvati-posto"
      onClick={() => onOpen(it.place)}
      className="flex min-h-12 w-full items-center gap-2.5 rounded-btn px-1.5 py-1.5 text-left active:bg-brand-light"
    >
      <span aria-hidden className="text-xl">{getCategoryEmoji(it.place.category, it.place.name)}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-display font-semibold text-text">{it.place.name}</span>
        <span className="line-clamp-2 text-xs font-sans leading-4 text-text-muted">{it.perche}</span>
      </span>
    </button>
  );
  // Sopra il carosello (revisore del 1/11: riga + card coprivano metà mappa): una pillola alta 44 px,
  // "📌 2 dei tuoi salvati" che al tocco apre le righe sopra di sé, oppure "📌 Nome" che apre la scheda.
  // Il perché di un salvato solo resta per i lettori di schermo e nella scheda.
  if (!inline) {
    return (
      <div data-testid="dai-salvati" className={`pointer-events-auto mb-2 flex flex-col items-start gap-1.5 ${aligned ? "mx-4 lg:mx-5" : "mx-3 lg:mx-5"}`}>
        {many && open && (
          <div data-testid="dai-salvati-righe" className={`${aligned ? "w-[min(calc(100vw-2rem),22rem)]" : "w-[min(calc(100vw-1.5rem),22rem)]"} rounded-card bg-surface p-1.5 shadow-float lg:w-full lg:shadow-none`}>{items.map(row)}</div>
        )}
        <button
          type="button"
          data-testid="dai-salvati-apri"
          aria-expanded={many ? open : undefined}
          aria-label={many ? `${items.length} dei tuoi salvati adatti a questa ricerca` : `Dai tuoi salvati: ${first.place.name}. ${first.perche}`}
          onClick={() => { if (many) setOpen((v) => !v); else onOpen(first.place); }}
          className={`flex min-h-11 max-w-[calc(100vw-1.5rem)] items-center gap-1.5 rounded-pill px-3.5 text-sm shadow-float active:scale-[0.98] lg:shadow-card ${many && open ? "bg-brand text-white" : "bg-surface text-text"}`}
        >
          <span aria-hidden>📌</span>
          {many ? (
            <span data-testid="dai-salvati-numero" className={`shrink-0 font-display font-semibold ${open ? "text-white" : "text-brand"}`}>{items.length} dei tuoi salvati</span>
          ) : (
            <span className="min-w-0 truncate font-display font-semibold text-brand">{first.place.name}</span>
          )}
          {!many && <span data-testid="dai-salvati-perche" className="sr-only">{first.perche}</span>}
          <span aria-hidden className={`shrink-0 text-base leading-none transition-transform ${many ? (open ? "rotate-90 text-white/80" : "-rotate-90 text-text-muted") : "text-text-muted"}`}>›</span>
        </button>
      </div>
    );
  }
  return (
    <div data-testid="dai-salvati" className="pointer-events-auto mb-2 rounded-card border border-border bg-white">
      <button
        type="button"
        data-testid="dai-salvati-apri"
        aria-expanded={many ? open : undefined}
        onClick={() => { if (many) setOpen((v) => !v); else onOpen(first.place); }}
        className="flex min-h-11 w-full min-w-0 items-center gap-1.5 px-3.5 py-1 text-left text-sm active:scale-[0.99]"
      >
        <span aria-hidden>📌</span>
        <span className="min-w-0 flex-1">
          {many ? (
            <span className="flex min-w-0 items-center gap-2">
              <span data-testid="dai-salvati-numero" className="shrink-0 font-display font-semibold text-accent">{items.length} dei tuoi salvati</span>
              <span aria-hidden className="flex shrink-0 -space-x-1.5">
                {items.slice(0, 3).map((it) => (
                  <span key={it.place.id} className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-surface bg-accent-light text-[13px] leading-none">{getCategoryEmoji(it.place.category, it.place.name)}</span>
                ))}
              </span>
            </span>
          ) : (
            <span className="flex min-w-0 items-baseline">
              <span className="shrink-0 font-display font-semibold text-accent">Dai tuoi salvati</span>
              <span aria-hidden className="mx-1.5 shrink-0 text-text-muted">·</span>
              <span className="min-w-0 truncate font-sans text-text">{first.place.name}</span>
            </span>
          )}
          {!many && <span data-testid="dai-salvati-perche" className="block truncate text-xs font-sans text-text-muted">{first.perche}</span>}
        </span>
        <span aria-hidden className={`shrink-0 pl-1 text-text-muted transition-transform ${many && open ? "rotate-90" : ""}`}>›</span>
      </button>
      {many && open && <div className="border-t border-border px-1.5 pb-1.5 pt-1">{items.map(row)}</div>}
    </div>
  );
}

export type ListDetails = {
  userRatingCount: number | null;
  openNow: boolean | null;
  verdict: string | null;
  matchReason: string | null;
  perTe?: string | null;
  requisiti?: { r: string; prova: string }[] | null;
  // Proposta 91: senza il ✓ confermato dall'AI, il "perché" che parla di celiaci non si mostra (come in scheda).
  glutine?: Glutine | null;
  goFor: string[] | null;
  photoRef?: string | null;
  // Senza verdetto (oltre i primi 12 o se l'AI non risponde): descrizione o recensione di Google.
  editorialSummary?: string | null;
  selectedReviews?: { text: string; rating?: number | null }[] | null;
  // Dalla ricerca (VenueDetails): solo per "Prenota" a voto chiuso di "Manda al gruppo", ricordati nel telefono.
  phone?: string | null;
  websiteUri?: string | null;
  // Proposta 97: filtro su un giorno di festa ("il 25 a pranzo"): aperto secondo Google o orari non ancora noti.
  festa?: { quando: string; aperta: boolean | null } | null;
};

// Riga di ripiego quando manca il verdetto: solo fatti di Google, mai testo inventato.
// Come riga della card solo una recensione da 4-5 stelle: prima la prima card poteva dire
// "“Pessimo, con 13 euro due Hugo…”" (la recensione era scelta solo per lunghezza).
export function googleLine(d: ListDetails | undefined): string | null {
  if (!d) return null;
  // Proposta 91 (quinta versione): con la riga accesa la card non ripiega mai su un testo che parla di glutine.
  const celiaco = optInAttivo("celiaco");
  if (recensioneCitabile(d.editorialSummary, celiaco)) return d.editorialSummary!;
  const citabili = d.selectedReviews?.filter((r) => recensioneCitabile(r.text, celiaco));
  // Una frase intera e concreta (proposta 29); se nessuna va bene, l'inizio della prima recensione positiva come prima.
  const review = fraseDaRecensioni(citabili) ?? citabili?.find((r) => r.rating == null || r.rating >= 4)?.text;
  return review ? `“${review}”` : null;
}

function prettyCategory(c: string | null, name?: string | null): string | null {
  return categoryLabel(c, name);
}

function priceLabel(level: number | null): string | null {
  return level != null && level > 0 ? "€".repeat(Math.min(level, 4)) : null;
}

function formatCount(n: number | null): string | null {
  if (n == null) return null;
  return n >= 1000 ? `${(n / 1000).toFixed(1).replace(".", ",")}k` : String(n);
}

// Riga di metadati: categoria · ★ voto (n) · prezzo · [città] · distanza.
export function metaLine(place: Place, d: ListDetails | undefined, origin: { lat: number; lng: number } | null = null, withCity = false): string {
  const parts: string[] = [];
  const cat = prettyCategory(place.category, place.name);
  if (cat) parts.push(cat);
  if (place.rating != null) {
    const n = formatCount(d?.userRatingCount ?? null);
    parts.push(`★ ${place.rating.toFixed(1).replace(".", ",")}${n ? ` (${n})` : ""}`);
  }
  const price = priceLabel(place.priceLevel);
  if (price) parts.push(price);
  const city = withCity ? cityFromAddress(place.address) : null;
  if (city) parts.push(city);
  if (origin) parts.push(distanceLabel(origin, place));
  return parts.join(" · ");
}

// Stessa forma di ciò che arriva (verdetto su 2 righe, "perché" su 1, 2 chip):
// quando il verdetto sostituisce il segnaposto la lista non salta di ~60 px.
// Copertina senza foto: un colore per famiglia di cucina (sempre scuro, il testo resta bianco).
const COVERS: [RegExp, string, string][] = [
  [/pizza/, "#7a2e1f", "#3d1610"],
  [/sushi|japanese|ramen|seafood|fish|pesce/, "#1d4e6b", "#0f2a3b"],
  [/cocktail|bar|pub|wine|brewery|night/, "#4a2346", "#241122"],
  [/cafe|coffee|bakery|pastry|dessert|ice_cream|gelat/, "#6b4423", "#35210f"],
  [/vegan|vegetarian/, "#2f5a2e", "#172d17"],
  [/chinese|indian|thai|asian|mexican|korean|vietnam/, "#7a4a12", "#3b2308"],
];
export function coverGradient(category: string | null, name = ""): string {
  const key = `${category ?? ""} ${name}`.toLowerCase();
  const hit = COVERS.find(([re]) => re.test(key));
  const [a, b] = hit ? [hit[1], hit[2]] : ["#24545a", "#1a3c40"];
  return `linear-gradient(160deg, ${a} 0%, ${b} 100%)`;
}

// Riga di fatti della card (Lorenzo 16/10, "il dono della sintesi"): tipo · ★ voto · prezzo · [città] · distanza.
// Senza il numero di recensioni: resta nella scheda; sulla card il "poco conosciuto" lo dice il 💎.
export function cardFacts(place: Place, origin: { lat: number; lng: number } | null = null, withCity = false): string {
  const parts: string[] = [];
  const cat = prettyCategory(place.category, place.name);
  if (cat) parts.push(cat);
  if (place.rating != null) parts.push(`★ ${place.rating.toFixed(1).replace(".", ",")}`);
  const price = priceLabel(place.priceLevel);
  if (price) parts.push(price);
  const city = withCity ? cityFromAddress(place.address) : null;
  if (city) parts.push(city);
  if (origin) parts.push(distanceLabel(origin, place));
  return parts.join(" · ");
}

// Quinto revisore 30/11: con una categoria lunga si accorcia solo la categoria; voto, prezzo e distanza restano interi.
function RigaFatti({ testo, cat }: { testo: string; cat: string | null }) {
  if (!cat || !testo.startsWith(cat) || testo.length === cat.length) return <span className="min-w-0 truncate">{testo}</span>;
  return (
    <span className="flex min-w-0 max-w-full">
      <span className="min-w-0 truncate">{cat}</span>
      <span className="shrink-0 whitespace-pre">{testo.slice(cat.length)}</span>
    </span>
  );
}

function SkeletonLines({ dark = false }: { dark?: boolean }) {
  const bar = dark ? "bg-white/20" : "bg-border";
  const chip = dark ? "bg-white/15" : "bg-accent-light";
  // Card del carosello: solo il verdetto (2 righe), stessa forma di ciò che arriva.
  if (dark) {
    return (
      <span aria-label="Sto preparando il verdetto" data-testid="segnaposto-verdetto" className="mt-1.5 block">
        <span className="flex h-5 items-center"><span className={`block h-3 w-4/5 animate-pulse rounded-pill ${bar}`} /></span>
        <span className="flex h-5 items-center"><span className={`block h-3 w-3/5 animate-pulse rounded-pill ${bar}`} /></span>
      </span>
    );
  }
  return (
    <span aria-label="Sto preparando il verdetto" data-testid="segnaposto-verdetto" className="mt-2 block">
      <span className="flex h-5 items-center"><span className={`block h-3 w-4/5 animate-pulse rounded-pill ${bar}`} /></span>
      <span className="flex h-5 items-center"><span className={`block h-3 w-3/5 animate-pulse rounded-pill ${bar}`} /></span>
      <span className="mt-1 flex h-4 items-center"><span className={`block h-2.5 w-2/5 animate-pulse rounded-pill ${bar}`} /></span>
      <span className="mt-2 flex gap-1.5">
        <span className={`block h-[22px] w-16 animate-pulse rounded-pill ${chip}`} />
        <span className={`block h-[22px] w-20 animate-pulse rounded-pill ${chip}`} />
      </span>
    </span>
  );
}

// Snap points in dvh numerici (percentuali dell'altezza viewport).
const SNAPS = { compact: 25, medium: 45, tall: 75 } as const;
const ORDER = ["compact", "medium", "tall"] as const;
type SnapKey = keyof typeof SNAPS;

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

type DragState = {
  startY: number;
  startHeight: number;
  lastY: number;
  lastT: number;
  velocity: number; // px/ms, positiva = dito verso l'alto
  moved: boolean;
  fromContent: boolean; // il gesto è partito dalla lista scrollabile
};

export type QuickFilter = "open" | "cheap" | "top";

// Filtri rapidi condivisi da lista e mappa (i pin seguono la lista).
export function applyQuickFilters(
  list: Place[],
  quick: ReadonlySet<QuickFilter>,
  details: Record<string, ListDetails | undefined> | undefined,
): Place[] {
  if (quick.size === 0) return list;
  return list.filter(
    (p) =>
      (!quick.has("open") || details?.[p.id]?.openNow === true) &&
      (!quick.has("cheap") || (p.priceLevel != null && p.priceLevel <= 2)) &&
      (!quick.has("top") || (p.rating ?? 0) >= 4.5),
  );
}

export default function BottomSheet({ places: allPlaces, onSelect, onClose, details: detailsProp, loadingVerdicts = false, variant = "a", origin = null, distanceOrigin, quick: quickProp, onToggleQuick, onNearestToggle, title = null, focusedId = null, onFocus, onHover, onOrder, offTopic, onRefine, isSaved, savedLabel, similarTo, simileA = null, onSave, onOpenArticle, onShareList, showSearchFeedback = true, heading = null, shareAt = null, shareQuery = null, understood = [], setAside = null, savedMode = false, showCity = false, nearest, pillSlot = null, capito = [], fromSaved = [], onOpenSaved, removed = [], frase = null, consiglio = null, consiglioInArrivo = false, consiglioChiesto = false, onTre, treDi: treDiProp, onTreDi }: BottomSheetProps) {
  // Proposta 91, terza versione: lo stesso filtro sul glutine della mappa su tutti i testi dell'AI della lista
  // (verdetto, perché, "Per te", punti forti), anche quando la lista arriva da un'altra pagina.
  const celiacoAcceso = useOptIn("celiaco");
  const details = useMemo(() => (detailsProp ? pulisciGlutineTutti(detailsProp, celiacoAcceso) : detailsProp), [detailsProp, celiacoAcceso]);
  // Intestazione dei risultati compatta (QA 13/10: a 360px lasciava ~150px di mappa): una riga per
  // titolo, "Ho capito" e "🧭"; un tocco su una di queste righe le mostra intere.
  const [headerOpen, setHeaderOpen] = useState(false);
  // "Ti porterei da <nome>" al primo arrivo anche se la sua card è già davanti (revisore 6/11 sera: con il
  // consiglio sulla prima card il nome non si vedeva mai e la scelta dell'AI passava inosservata). "Ti porterei
  // qui" solo dopo che la persona ha toccato il riquadro o scorso le card. Stato aggiornato durante il render.
  const consiglioId = consiglio?.place.id ?? null;
  const [arrivo, setArrivo] = useState<{ id: string | null; focus: string | null; mosso: boolean }>({ id: consiglioId, focus: focusedId, mosso: false });
  if (arrivo.id !== consiglioId) setArrivo({ id: consiglioId, focus: focusedId, mosso: false });
  else if (!arrivo.mosso && focusedId !== arrivo.focus) setArrivo({ ...arrivo, mosso: true });
  const consiglioQui = consiglio != null && focusedId === consiglio.place.id && arrivo.id === consiglioId && arrivo.mosso;
  // Lista nuova: le opzioni aperte dalla pillola si chiudono toccando fuori o con Esc.
  const pillRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!headerOpen || !pillSlot) return;
    const onDown = (e: PointerEvent) => { if (!pillRef.current?.contains(e.target as Node)) setHeaderOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setHeaderOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [headerOpen, pillSlot]);
  // Filtri rapidi solo nei risultati di ricerca: per i salvati mancano orari, voto e prezzo
  // ("Aperto ora" nasconderebbe tutto).
  const quickFiltersOn = useBeta("filtri-lista") && details != null && !savedMode;
  // Proposta 97: con un giorno di festa nel filtro "Aperto ora" non ha senso (conta quel giorno, non adesso).
  const festaAttiva = !!details && Object.values(details).some((x) => x?.festa);
  // Revisore 29/11: anche il giorno di festa stesso senza ora scelta niente "Aperto ora" (con orari delle feste non noti
  // Google non sa dire "aperto", e il filtro svuotava la lista).
  const festaOrari = festaAttiva || isGiornoFesta(oggiPerFeste());
  // Revisore 29/11: se nessun risultato ha gli orari delle feste, lo si dice una volta sola sopra le card
  // (come la frase unica di Stasera), non ripetuto su ogni card.
  const festaNota = !!details && Object.values(details).some((x) => x?.festa?.aperta === true);
  // "Più vicini" anche nei salvati ("cosa ho salvato qui vicino?"), se c'è un punto da cui misurare.
  const shownFrom = distanceOrigin === undefined ? origin : distanceOrigin;
  // Nei salvati la distanza oltre 50 km non si mostra (come nella lista): "480 km" da Roma a Milano non aiuta.
  const distDa = (place: Place) => shownFrom && (!savedMode || distanceMeters(shownFrom, place) < 50_000) ? shownFrom : null;
  const nearestOn = nearest === undefined && origin != null && (quickFiltersOn || heading != null);
  const gemsOn = useOptIn("gemme");
  const [quickLocal, setQuickLocal] = useState<Set<QuickFilter>>(new Set());
  const quick = quickProp ?? quickLocal;
  // "Più vicini": riordina per distanza da te (o dal centro mappa). Solo ordine, nessun filtro.
  const [nearestLocal, setNearestFirst] = useState(false);
  const nearestFirst = nearest ?? nearestLocal;
  const [shared, setShared] = useState(false);
  // Proposta 55 "Scegli tra 3": restano tre posti diversi tra loro, ognuno con il suo perché (src/lib/scegli-tre.ts).
  // Si accende per questa lista: con una ricerca nuova (altri posti) torna spenta da sola.
  const allKey = allPlaces.map((p) => p.id).join(",");
  const [treDiLocale, setTreDiLocale] = useState<string | null>(null);
  const treDi = treDiProp !== undefined ? treDiProp : treDiLocale;
  const setTreDi = (k: string | null) => { if (onTreDi) onTreDi(k); else setTreDiLocale(k); };
  // Su quanti posti si sceglie: quelli della lista com'è (con un filtro rapido acceso, solo i rimasti), senza i
  // chiusi e i fuori tema (revisore 15/11). "Tutti i N" conta invece la lista a cui si torna.
  const treListaBase = quickFiltersOn ? applyQuickFilters(allPlaces, quick, details) : allPlaces;
  const treTutti = treListaBase.length;
  const treTra = candidatiTre(treListaBase, offTopic).length;
  const treLista = useMemo(() => {
    const list = quickFiltersOn ? applyQuickFilters(allPlaces, quick, details) : allPlaces;
    return scegliTre(list, { recensioni: (id) => details?.[id]?.userRatingCount, origine: distanceOrigin === undefined ? origin : distanceOrigin, fuoriTema: offTopic, gemme: gemsOn });
  }, [allPlaces, quick, quickFiltersOn, details, origin, distanceOrigin, offTopic, gemsOn]);
  // Revisori 15/11: il tasto c'è appena ci sono abbastanza risultati e non sparisce più (spento mentre arrivano i
  // verdetti o se, con i filtri, restano meno di 5 posti adatti), così la riga dei filtri non slitta.
  // Revisore 15/11 (terzo giro): niente tasto morto: finiti i verdetti serve almeno 5 posti adatti nella lista intera
  // (senza chiusi e fuori tema); grigio solo mentre i verdetti arrivano.
  const treAttivabile = variant === "b" && pillSlot != null && title != null && !savedMode && (loadingVerdicts ? allPlaces.length : candidatiTre(allPlaces, offTopic).length) >= MIN_POSTI_TRE;
  // Revisori 15/11: senza abbastanza tipi diversi i posti scelti sono due (meglio due veri che tre con un doppione).
  const treScelta = treLista.length >= MIN_SCELTI && !loadingVerdicts;
  const treN = treLista.length >= MIN_SCELTI ? treLista.length : 3;
  const treNome = treN === 2 ? "Due" : "Tre";
  const treOn = treAttivabile && treScelta && treDi === allKey;
  const motivi = useMemo(() => new Map<string, Motivo>(treOn ? treLista.map((t) => [t.posto.id, t.motivo]) : []), [treOn, treLista]);
  const places = useMemo(() => {
    if (treOn) return treLista.map((t) => t.posto);
    const list = quickFiltersOn ? applyQuickFilters(allPlaces, quick, details) : allPlaces;
    if (!nearestFirst || !origin) return list;
    // I posti chiusi per sempre restano in fondo anche con "Più vicini" (revisore 5/11: "Ha chiuso" era la prima card).
    const chiuso = (p: Place) => (p.businessStatus === "CLOSED_PERMANENTLY" ? 1 : 0);
    return [...list].sort((a, b) => chiuso(a) - chiuso(b) || distanceMeters(origin, a) - distanceMeters(origin, b));
  }, [allPlaces, quick, quickFiltersOn, details, nearestFirst, origin, treOn, treLista]);
  // Proposta 46 (revisore 20/11): la frase vale solo se è vera nella lista com'è adesso: ordine della ricerca (niente
  // "Più vicini", filtri rapidi o "Scegli tra 3") e il locale davvero in vista dopo i primi 3.
  // "Della maggior parte", non "degli altri" (revisore 3, 20/11): la soglia è 2,5 volte la mediana, e un locale ancora
  // più famoso può essere già più in basso.
  // Per id (21/11): due sedi con lo stesso nome non si confondono; qui si passa al nome solo per scriverlo.
  const abbassati = nearestFirst || treOn || (quickFiltersOn && quick.size > 0) ? [] : (setAside?.abbassati ?? []).flatMap((id) => {
    // Anche qui, sulla lista com'è adesso (dopo le esclusioni dell'AI): più di 2,5 volte la mediana dei posti mostrati.
    const at = places.findIndex((p) => p.id === id);
    const conti = places.map((p) => details?.[p.id]?.userRatingCount ?? 0).sort((a, b) => a - b);
    return at >= 3 && (details?.[places[at].id]?.userRatingCount ?? 0) > (conti[Math.floor(conti.length / 2)] ?? 0) * 2.5 ? [places[at].name] : [];
  });
  const treChiave = treOn ? treLista.map((t) => t.posto.id).join(",") : "";
  useEffect(() => {
    onTre?.(treChiave ? treChiave.split(",") : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treChiave]);
  const orderKey = places.map((p) => p.id).join(",");
  useEffect(() => {
    onOrder?.(orderKey ? orderKey.split(",") : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderKey]);
  const toggleQuick = (f: QuickFilter) => {
    // Revisore 15/11: se col filtro nuovo la scelta tra 3 non è più possibile, si spegne davvero (prima tornava
    // accesa da sola togliendo il filtro).
    if (treOn) {
      const next = new Set(quick);
      if (next.has(f)) next.delete(f);
      else next.add(f);
      const resta = scegliTre(applyQuickFilters(allPlaces, next, details), { recensioni: (id) => details?.[id]?.userRatingCount, origine: distanceOrigin === undefined ? origin : distanceOrigin, fuoriTema: offTopic, gemme: gemsOn });
      if (resta.length < MIN_SCELTI) setTreDi(null);
    }
    if (onToggleQuick) return onToggleQuick(f);
    setQuickLocal((prev) => {
      const next = new Set(prev);
      if (next.has(f)) next.delete(f);
      else next.add(f);
      return next;
    });
  };
  // Carosello B collegato alla mappa: scorrendo, la card al centro diventa
  // quella "a fuoco"; se il fuoco arriva da fuori (tocco su un pin) il carosello
  // scorre fino alla card.
  const carouselRef = useRef<HTMLUListElement>(null);
  // Card con la foto arrivata davvero (revisore del 2/11): finché non arriva, o se non arriva (429),
  // la card ha la copertina curata con l'emoji del tipo invece di metà card di sfumatura vuota.
  const [conFoto, setConFoto] = useState<Record<string, true>>({});
  const hoveredId = useRef<string | null>(null);
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Carosello nuovo allineato a sinistra (revisore del 2/11, r4: partiva 60 px a destra): la card "a cui sei"
  // è quella col bordo sinistro sul margine di 16 px; il vecchio resta centrato.
  const allineataASinistra = pillSlot != null && title != null;
  const centeredId = () => {
    const ul = carouselRef.current;
    if (!ul) return null;
    const ulLeft = ul.getBoundingClientRect().left;
    const mid = ulLeft + ul.clientWidth / 2;
    let best: { id: string; d: number } | null = null;
    for (const li of Array.from(ul.children) as HTMLElement[]) {
      const r = li.getBoundingClientRect();
      const d = allineataASinistra ? Math.abs(r.left - (ulLeft + CAROSELLO_MARGINE)) : Math.abs(r.left + r.width / 2 - mid);
      if (!best || d < best.d) best = { id: li.dataset.id ?? "", d };
    }
    return best?.id ?? null;
  };
  const onCarouselScroll = () => {
    if (carouselRef.current) atStart.current = carouselRef.current.scrollLeft < 8;
    if (!onFocus) return;
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      const id = centeredId();
      const place = places.find((p) => p.id === id);
      if (place && id !== focusedId) onFocus(place);
    }, 140);
  };
  useEffect(() => {
    const ul = carouselRef.current;
    if (!ul || !focusedId) return;
    const li = Array.from(ul.children).find((el) => (el as HTMLElement).dataset.id === focusedId) as HTMLElement | undefined;
    // Da computer la lista è verticale nel pannello: si porta la card in vista (se non lo è già),
    // ma non quando il fuoco arriva dal mouse sulla card stessa (la lista non deve scappare).
    if (li && window.matchMedia("(min-width: 1024px)").matches) { if (hoveredId.current !== focusedId) li.scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
    if (centeredId() === focusedId) return;
    if (li) ul.scrollTo({ left: allineataASinistra ? li.offsetLeft - CAROSELLO_MARGINE : li.offsetLeft - (ul.clientWidth - li.clientWidth) / 2, behavior: "smooth" });
  }, [focusedId]);
  useEffect(() => () => { if (scrollTimer.current) clearTimeout(scrollTimer.current); }, []);
  // Se l'ordine cambia (riordino per adattezza) mentre il carosello è sulla prima card, resta
  // sulla prima: il browser altrimenti lo riaggancia alla card di prima, finita in fondo.
  const atStart = useRef(true);
  useLayoutEffect(() => {
    const ul = carouselRef.current;
    if (ul && atStart.current && ul.scrollLeft !== 0) ul.scrollLeft = 0;
  }, [orderKey]);

  const [snap, setSnap] = useState<SnapKey>("medium");
  // Altezza in px imposta solo durante il drag; null = altezza controllata dallo snap.
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const dragState = useRef<DragState | null>(null);

  const cycleSnap = () =>
    setSnap((s) => ORDER[(ORDER.indexOf(s) + 1) % ORDER.length]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    // Da computer la lista è un pannello fisso a fianco della mappa: niente trascinamento.
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    // Tap su un elemento interattivo (✕, voci lista): lascia passare il click,
    // non avviare il drag. L'handle è l'unica eccezione.
    const el = e.target as HTMLElement;
    const interactive = el.closest("button, a, input, [role='button']");
    if (interactive && !interactive.hasAttribute("data-drag-handle")) {
      return;
    }

    // Se il gesto parte dalla lista già scrollata, è uno scroll, non un drag.
    if (
      contentRef.current &&
      contentRef.current.contains(e.target as Node) &&
      contentRef.current.scrollTop > 0
    ) {
      return;
    }
    dragState.current = {
      startY: e.clientY,
      startHeight: sheetRef.current?.offsetHeight ?? 0,
      lastY: e.clientY,
      lastT: performance.now(),
      velocity: 0,
      moved: false,
      fromContent: contentRef.current?.contains(e.target as Node) ?? false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const ds = dragState.current;
    if (!ds) return;

    const dy = ds.startY - e.clientY; // dito in su = dy positivo = sheet cresce
    if (!ds.moved && Math.abs(dy) < 5) return; // soglia tap/drag
    if (!ds.moved) {
      if (ds.fromContent && dy < 0) {
        // trascinamento verso il basso partendo dalla lista: lascia scrollare
        dragState.current = null;
        return;
      }
      ds.moved = true;
    }

    const now = performance.now();
    const dt = now - ds.lastT;
    if (dt > 0) ds.velocity = (ds.lastY - e.clientY) / dt;
    ds.lastY = e.clientY;
    ds.lastT = now;

    const vh = window.innerHeight;
    const next = clamp(ds.startHeight + dy, vh * 0.15, vh * 0.92);
    setDragHeight(next);

    if (ds.moved) e.preventDefault();
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    setDragHeight(null);
    dragState.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const ds = dragState.current;
    if (!ds) return;

    // Nessun movimento: era un tap → lo snap lo gestisce onClick dell'handle.
    if (!ds.moved) {
      dragState.current = null;
      return;
    }

    const vh = window.innerHeight;
    const currentPct = ((dragHeight ?? ds.startHeight) / vh) * 100;

    let result: SnapKey;
    if (Math.abs(ds.velocity) > 0.5) {
      // Flick: vai allo snap successivo nella direzione del gesto,
      // partendo dallo snap di partenza.
      const startIdx = ORDER.indexOf(snap);
      const dir = ds.velocity > 0 ? 1 : -1;
      result = ORDER[clamp(startIdx + dir, 0, ORDER.length - 1)];
    } else {
      // Rilascio lento: snap più vicino alla percentuale corrente.
      result = ORDER.reduce((best, key) =>
        Math.abs(SNAPS[key] - currentPct) < Math.abs(SNAPS[best] - currentPct)
          ? key
          : best,
      ORDER[0]);
    }

    setSnap(result);
    endDrag(e);
  };

  const onPointerCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragState.current) return;
    endDrag(e);
  };

  if (allPlaces.length === 0) return null;

  // Semplificare (Lorenzo 17/10): nei risultati di una ricerca i filtri rapidi stanno dietro "⋯"
  // (con "Ho capito" e "Affina"); restano in vista solo se uno è acceso.
  const chipsVisible = !title || headerOpen || quick.size > 0 || nearestFirst;
  const quickChips = (
    <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 py-0.5 [scrollbar-width:none] [&>button]:shrink-0 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0" data-testid="filtri-lista">
      {onOpenArticle && (
        <button
          type="button"
          data-testid="apri-articolo"
          onClick={onOpenArticle}
          className="min-h-9 rounded-pill border border-brand bg-surface px-3 text-xs font-display font-semibold text-brand shadow-card"
        >
          ☰ Leggi la risposta
        </button>
      )}
            {chipsVisible && quickFiltersOn && ([["open", "Aperto ora"], ["cheap", "Fino a €€"], ["top", "Voto 4,5+"]] as const).filter(([k]) => k !== "open" || !festaOrari).map(([k, label]) => (
        <button
          key={k}
          type="button"
          aria-pressed={quick.has(k)}
          onClick={() => toggleQuick(k)}
          className="flex min-h-11 items-center"
        >
          <span data-testid="pillola-filtro" className={`inline-flex min-h-[34px] items-center rounded-pill border px-2.5 text-xs font-sans font-medium ${quick.has(k) ? "border-brand bg-brand text-white" : "border-transparent bg-white/90 text-text-muted backdrop-blur lg:border-border lg:bg-surface"}`}>{label}</span>
        </button>
      ))}
      {chipsVisible && nearestOn && (
        <button
          type="button"
          aria-pressed={nearestFirst}
          onClick={() => { setNearestFirst((v) => !v); onNearestToggle?.(); }}
          className="flex min-h-11 items-center"
        >
          <span data-testid="pillola-filtro" className={`inline-flex min-h-[34px] items-center rounded-pill border px-2.5 text-xs font-sans font-medium ${nearestFirst ? "border-brand bg-brand text-white" : "border-transparent bg-white/90 text-text-muted backdrop-blur lg:border-border lg:bg-surface"}`}>Più vicini</span>
        </button>
      )}
      {festaAttiva && !festaNota && (
        <span data-testid="feste-ignote" className="flex shrink-0 items-center gap-1 px-1 text-xs font-sans text-text-muted [text-shadow:0_0_6px_#fff]"><span aria-hidden>ⓘ</span>Orari delle feste non noti</span>
      )}
    </div>
  );

  // Area 4c del piano (4/11, come i filtri sotto la barra di Google Maps e Places): nella lista nuova i filtri
  // rapidi stanno in vista, in una riga sotto la pillola "N posti", non più dietro la pillola. Un tocco filtra
  // card e segnalini insieme; la pillola tiene solo "Ho capito", Affina e Condividi.
  // Revisori 15/11: le pillole erano alte 36px. Il tasto è alto 44 (area toccabile), la pillola che si vede 38:
  // la riga cresce di poco e il dito non sbaglia filtro.
  const TOCCO = "flex min-h-11 items-center active:scale-95";
  const PILLOLA = "inline-flex min-h-[38px] items-center rounded-pill px-3.5 text-[13px] font-sans shadow-card";
  const filtriInVista = (quickFiltersOn || nearestOn || treAttivabile) && (
    <div data-testid="filtri-mappa" className="pointer-events-auto -ml-3 -mr-[4.25rem] flex basis-[calc(100%+5rem)] gap-1.5 overflow-x-auto px-3 pb-1 [scrollbar-width:none] [&>button]:shrink-0 lg:hidden">
      {/* Proposta 55: primo della riga, perché è una scelta (non un filtro): accesa diventa "Tutti i N" per tornare. */}
      {treAttivabile && (
        <button
          type="button"
          data-testid="scegli-tre"
          aria-pressed={treOn}
          disabled={!treOn && !treScelta}
          aria-label={treOn ? `Scegli tra ${treN}, accesa: tocca per tornare a tutti i posti` : loadingVerdicts ? "Scegli tra 3: attendi i verdetti" : treScelta ? `Scegli tra ${treN} dei ${treTra} posti` : "Scegli tra 3: servono almeno 5 posti adatti"}
          onClick={() => { if (!treOn) trackFeature("scegli_tre", { tra: treTra }); setTreDi(treOn ? null : allKey); }}
          className={`${TOCCO} disabled:opacity-50`}
        >
          <span data-testid="pillola-filtro" className={`${PILLOLA} gap-1 font-semibold ${treOn ? "bg-brand text-white" : "bg-surface text-brand"}`}>
          {treOn ? <><svg aria-hidden viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.4}><path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" /></svg>Tutti i {treTutti}</> : <><svg aria-hidden viewBox="0 0 24 24" className="h-3 w-3 shrink-0 text-accent" fill="currentColor"><path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2z" /></svg>Scegli tra {treN}</>}
          </span>
        </button>
      )}
      {/* Proposta 56: con i tre davanti, "Manda al gruppo" li fa votare su WhatsApp (subito dopo "Tutti i N"). */}
      {treOn && (
        <MandaAlGruppo
          toccoClass={TOCCO}
          pillolaClass={PILLOLA}
          posti={treLista.map(({ posto: p }) => {
            const d = details?.[p.id];
            return { id: p.id, name: p.name, category: p.category, address: p.address, lat: p.lat, lng: p.lng, verdict: d?.verdict ?? null, photoRef: d?.photoRef ?? null, phone: d?.phone ?? null, websiteUri: d?.websiteUri ?? null };
          })}
        />
      )}
      {/* Revisori 14 e 15/11: con la scelta accesa i filtri restano tutti in vista: toccarne uno cambia i tre davanti
          ai tuoi occhi (la scelta è fatta tra i rimasti), invece di sparire. */}
      {quickFiltersOn && ([["open", "Aperto ora"], ["cheap", "Fino a €€"], ["top", "Voto 4,5+"]] as const).filter(([k]) => k !== "open" || !festaOrari).map(([k, label]) => (
        <button
          key={k}
          type="button"
          aria-pressed={quick.has(k)}
          onClick={() => toggleQuick(k)}
          className={TOCCO}
        >
          <span data-testid="pillola-filtro" className={`${PILLOLA} font-medium ${quick.has(k) ? "bg-brand text-white" : "bg-surface text-text"}`}>{label}</span>
        </button>
      ))}
            {!treOn && nearestOn && (
        <button
          type="button"
          aria-pressed={nearestFirst}
          onClick={() => { setNearestFirst((v) => !v); onNearestToggle?.(); }}
          className={TOCCO}
        >
          <span data-testid="pillola-filtro" className={`${PILLOLA} font-medium ${nearestFirst ? "bg-brand text-white" : "bg-surface text-text"}`}>Più vicini</span>
        </button>
      )}
      {/* Revisore 29/11 (4): solo testo con ⓘ, in coda alla fila: non sembra un filtro da toccare. */}
      {festaAttiva && !festaNota && (
        <span data-testid="feste-ignote" className="flex shrink-0 items-center gap-1 px-1 text-xs font-sans text-text-muted [text-shadow:0_0_6px_#fff]"><span aria-hidden>ⓘ</span>Orari delle feste non noti</span>
      )}
      {/* Margine in fondo alla riga: l'ultimo filtro non tocca il bordo dello schermo (revisore 4/11). */}
      <span aria-hidden className="w-3 shrink-0" />
    </div>
  );

  // "Ho capito", locali messi da parte, Affina e Condividi: dietro "⋯" (lista di prima) o dietro la
  // pillola "N posti" (lista nuova). Nella lista nuova ci stanno anche i filtri rapidi.
  // Quante card hanno ogni requisito confermato dalle recensioni (chiave B: l'AI che si vede).
  // Solo numeri veri dalle risposte dell'AI: niente se nessun requisito è confermato.
  const conferme = (() => {
    // "autentica"/"autentico" e "trattoria autentica"/"autentica" sono lo stesso requisito (l'AI li scrive a gruppi).
    const chiave = (r: string) => r.split(" ").map((w) => w.replace(/[aeio]$/, "")).join(" ");
    const n = new Map<string, { label: string; ids: Set<string> }>();
    for (const p of places) {
      for (const { r } of (details?.[p.id]?.requisiti ?? []).filter((x) => x.r !== R_GLUTINE)) {
        const k = chiave(r);
        const k2 = [...n.keys()].find((x) => x === k || x.endsWith(` ${k}`) || k.endsWith(` ${x}`)) ?? k;
        const cur = n.get(k2) ?? { label: r, ids: new Set<string>() };
        if (r.length < cur.label.length) cur.label = r;
        cur.ids.add(p.id);
        n.set(k2, cur);
      }
    }
    return [...n.values()].map((v): [string, number] => [v.label, v.ids.size]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  })();
  const optionsPanel = title ? (
    <div data-testid="opzioni-pannello" className={`mb-2 mr-3 ${pillSlot && !onOpenArticle ? "" : "mt-1 border-t border-border pt-2"}`}>
      {understood.length > 0 && (
        <p data-testid="ho-capito" className="text-xs font-sans text-accent">Ho capito: {understood.join(" · ")}</p>
      )}
      {conferme.length > 0 && !loadingVerdicts && (
        <p data-testid="conferme-recensioni" className="mt-1 text-xs font-sans text-text">
          <span aria-hidden className="text-success">✓ </span>Dalle recensioni: {conferme.map(([r, c], k) => `${r} ${k === 0 ? `in ${c} ${c === 1 ? "posto" : "posti"} su ${places.length}` : `in ${c}`}`.replace(/ /g, "\u00a0")).join(" · ")}
        </p>
      )}
      {/* Mappa del gusto (sprint 25/10): quali gusti del profilo hanno cambiato l'ordine. */}
      {(setAside?.per_te?.length ?? 0) > 0 && (
        <p data-testid="per-te" className="mt-1 text-xs font-sans text-accent">
          ✨ Per te: {setAside!.per_te!.map((g) => (g === "chicche" ? "preferisci le chicche" : g)).join(" · ")}
        </p>
      )}
      {setAside && (setAside.turistici.length > 0 || setAside.fuori_tema.length > 0 || (setAside.fuori_zona?.length ?? 0) > 0 || (setAside.budget?.length ?? 0) > 0) && (
        <p data-testid="messi-da-parte" className="mt-1 text-xs font-sans text-text-muted">
          {/* "Molto famosi", non "turistici": la regola guarda solo il numero di recensioni (src/lib/mainstream.ts).
              Il 14/10 dal vivo Bar Basso a Milano risultava "turistico": un'affermazione che non sappiamo (VISIONE: mai inventare). */}
          🧭 {[
            setAside.turistici.length > 0 ? `Ho messo da parte ${setAside.turistici.length === 1 ? "un locale molto famoso" : `${setAside.turistici.length} locali molto famosi`} (${setAside.turistici.slice(0, 2).join(", ")}${setAside.turistici.length > 2 ? "…" : ""})` : null,
            setAside.fuori_tema.length > 0 ? `${setAside.turistici.length > 0 ? "e" : "Ho messo da parte"} ${setAside.fuori_tema.length === 1 ? "uno fuori tema" : `${setAside.fuori_tema.length} fuori tema`} (${setAside.fuori_tema.slice(0, 2).join(", ")}${setAside.fuori_tema.length > 2 ? "…" : ""})` : null,
            // Fuori dal quartiere chiesto (17/10): in fondo, mai tolti.
            (setAside.fuori_zona?.length ?? 0) > 0 ? `${setAside.turistici.length + setAside.fuori_tema.length > 0 ? "e in fondo" : "Ho messo in fondo"} ${setAside.fuori_zona!.length === 1 ? "uno fuori zona" : `${setAside.fuori_zona!.length} fuori zona`} (${setAside.fuori_zona!.slice(0, 2).join(", ")}${setAside.fuori_zona!.length > 2 ? "…" : ""})` : null,
            // Budget scritto nella frase (5/11): in fondo, mai tolti; la fascia è quella di Google.
            (setAside.budget?.length ?? 0) > 0 ? `${setAside.turistici.length + setAside.fuori_tema.length + (setAside.fuori_zona?.length ?? 0) > 0 ? "e in fondo" : "Ho messo in fondo"} ${setAside.budget!.length === 1 ? "uno sopra il tuo budget" : `${setAside.budget!.length} sopra il tuo budget`} (${setAside.budget!.slice(0, 2).join(", ")}${setAside.budget!.length > 2 ? "…" : ""})` : null,
          ].filter(Boolean).join(" ")}
        </p>
      )}
      {/* "Perché è qui" (proposta 46): il più famoso non apre la lista solo per la fama; resta in vista, dopo i primi 3.
          Solo quando è successo davvero (src/lib/mainstream.ts, lowerMassFromTop): mai una frase generica sull'ordine. */}
      {abbassati.length > 0 && (
        <p data-testid="perche-ordine" className="mt-1 text-xs font-sans text-text-muted">
          🧭 {abbassati.length === 1 ? `${abbassati[0]} ha` : abbassati.length === 2 ? `${abbassati.join(" e ")} hanno` : `${abbassati.slice(0, 2).join(", ")} e ${abbassati.length === 3 ? "un altro" : `altri ${abbassati.length - 2}`} hanno`} molte più recensioni della maggior parte: {abbassati.length === 1 ? "resta" : "restano"} dopo i primi 3, la fama da sola non fa salire.
        </p>
      )}
      {removed.length > 0 && (
        <p data-testid="tolti-fuori-tema" className="mt-1 text-xs font-sans text-text-muted">
          🧭 Dopo aver letto le recensioni ho tolto {removed.length === 1 ? "un posto fuori tema" : `${removed.length} posti fuori tema`} ({removed.slice(0, 2).join(", ")}{removed.length > 2 ? "…" : ""})
        </p>
      )}
      <div className="mt-2 flex gap-2">
        {onRefine && (
          <button type="button" onClick={onRefine} className="flex min-h-9 items-center gap-1.5 rounded-pill bg-brand px-3 text-xs font-display font-semibold text-white active:scale-95">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 20h4L19 9l-4-4L4 16v4Z" />
            </svg>
            Affina
          </button>
        )}
        <button
          type="button"
          aria-label="Condividi questa ricerca"
          onClick={async () => {
            const at = shareAt ? `&at=${shareAt.lat.toFixed(4)},${shareAt.lng.toFixed(4)}` : "";
            const url = `${window.location.origin}/mappa?q=${encodeURIComponent(shareQuery ?? title)}${at}`;
            trackFeature("condividi_ricerca");
            try {
              if (typeof navigator.share === "function") await navigator.share({ title: "Mapetite", text: title, url });
              else { await navigator.clipboard.writeText(url); setShared(true); setTimeout(() => setShared(false), 2000); }
            } catch {
              // foglio di condivisione chiuso: niente da segnalare
            }
          }}
          className="flex min-h-9 items-center gap-1.5 rounded-pill border border-border px-3 text-xs font-display font-semibold text-brand active:scale-95"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0-12 4 4m-4-4-4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
          </svg>
          {shared ? "✓ Copiato" : "Condividi"}
        </button>
      </div>
    </div>
  ) : null;

  // Variante B (stile Places): carosello orizzontale di card scure sopra la barra di navigazione.
  if (variant === "b") {
    const nuova = pillSlot != null && title != null;
    // Con "Scegli tra 3" la frase dice solo su quanti si è scelto (revisore 15/11: i perché sono già sulle card).
    // "Diversi tra loro" solo se i tipi, come scritti sulle card, lo sono davvero.
    const tipiDiversi = tuttiDiversi(treLista.map((t) => t.posto));
    const fraseOggi = nuova && treOn ? { titolo: tipiDiversi ? `${treNome}, diversi tra loro` : `${treNome} da scegliere`, dettaglio: treTra === treTutti ? `Scelti tra ${treTra} posti` : `Scelti tra ${treTra} dei ${treTutti} posti` } : nuova && frase ? fraseRisultati({
      n: places.length,
      posti: places,
      ...frase,
      // Quanti posti in lista hanno il requisito confermato dalle recensioni (i "✓" sulle card).
      requisiti: places.reduce<Record<string, number>>((m, p) => { for (const x of (details?.[p.id]?.requisiti ?? []).filter((y) => y.r !== R_GLUTINE)) m[x.r] = (m[x.r] ?? 0) + 1; return m; }, {}),
      gemme: gemsOn ? places.filter((p) => !(offTopic?.includes(p.id) ?? false) && isGem(p.rating, details?.[p.id]?.userRatingCount, p.name)).length : 0,
      inArrivo: loadingVerdicts,
    }) : null;
    // Se la frase sopra le card dice già "Tutti poco conosciuti", il 💎 non si ripete su ogni card (revisore del 2/11).
    const gemmeInTesta = !!fraseOggi?.dettaglio && /tutti\s+poco\s+conosciut/i.test(fraseOggi.dettaglio);
    const conteggio = loadingVerdicts
      ? "preparo i verdetti…"
      : title || heading ? `${places.length} ${places.length === 1 ? "posto" : "posti"}` : `${places.length} ${places.length === 1 ? "risultato" : "risultati"}`;
    // Lista nuova: la richiesta è già scritta nella barra; sotto, a sinistra, solo "12 posti".
    // Un tocco apre quello che prima stava dietro "⋯" (Ho capito, Affina, Condividi, filtri rapidi).
    const pill = nuova && createPortal(
      <div ref={pillRef} className="pointer-events-auto relative">
        <button
          type="button"
          data-testid="opzioni-ricerca"
          aria-expanded={headerOpen}
          onClick={() => setHeaderOpen((v) => !v)}
          className={`flex min-h-11 max-w-[calc(100vw-5.5rem)] items-center gap-1.5 rounded-pill px-4 text-sm font-display font-semibold shadow-float active:scale-95 ${headerOpen ? "bg-brand text-white" : "bg-surface text-brand"}`}
        >
          <span data-testid="titolo-risposta" className="sr-only">{title}</span>
          {/* Mentre arrivano i verdetti la pillola resta "12 posti" (niente salti di larghezza): basta il puntino. */}
          {loadingVerdicts && <span data-testid="verdetti-in-arrivo" aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-accent" />}
          {!loadingVerdicts && (
            <svg aria-hidden viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 text-accent" fill="currentColor"><path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2z" /></svg>
          )}
          <span data-testid="conteggio-risultati" className="shrink-0">{`${places.length} ${places.length === 1 ? "posto" : "posti"}`}</span>
          {removed.length > 0 && (
            <span data-testid="tolti-pillola" className="shrink-0 font-sans font-normal text-text-muted">
              <span aria-hidden className="mx-1.5">·</span>{removed.length} tolt{removed.length === 1 ? "o" : "i"}<span className="sr-only"> perché fuori tema</span>
            </span>
          )}
          {/* Mockup A (21/10): accanto al numero cosa ha capito l'AI, in chiaro e senza aprire niente. */}
          {simileA && !headerOpen && (
            <span data-testid="simile-pillola" className="min-w-0 shrink truncate font-sans font-normal text-text"><span aria-hidden className="mx-1.5 text-text-muted">·</span>simili</span>
          )}
          {capito.length > 0 && !headerOpen && !simileA && (
            <span data-testid="capito-pillola" className="min-w-0 truncate font-sans font-normal text-text">
              {capito.map((u) => <span key={u}><span aria-hidden className="mx-1.5 text-text-muted">·</span>{u.toLowerCase()}</span>)}
            </span>
          )}
          <span className="sr-only">{loadingVerdicts ? " · preparo i verdetti… · " : " · "}opzioni della ricerca</span>
        </button>
        {headerOpen && (
          <div className="absolute left-0 top-full z-20 mt-2 w-[min(calc(100vw-2rem),24rem)] rounded-card bg-surface p-3 pb-1 shadow-float">
            {onOpenArticle && <div className="mb-1">{quickChips}</div>}
            {optionsPanel}
          </div>
        )}
      </div>,
      pillSlot,
    );
    const filtriPortale = nuova && pillSlot && filtriInVista ? createPortal(filtriInVista, pillSlot) : null;
    return (
      <>
      {pill}
      {filtriPortale}
      <div
        data-testid="lista-risultati"
        className="pointer-events-none absolute left-0 right-0 z-10 lg:pointer-events-auto lg:static lg:col-start-2 lg:row-start-2 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:border-l lg:border-border lg:pb-5"
        style={{ bottom: "var(--nav-height-mobile)" }}
      >
        {/* Intestazione in UNA riga (Lorenzo 16/10, "il dono della sintesi"): frase cercata + numero,
            un solo "⋯" che apre "Ho capito", i locali messi da parte, Affina e Condividi. */}
        {!nuova && <div className={`pointer-events-auto mx-3 mb-1.5 bg-surface shadow-float md:max-w-xl lg:mx-5 lg:max-w-none lg:shadow-none ${title || heading ? "rounded-card py-1 pl-4 pr-1" : "w-fit rounded-pill px-4 py-1.5"}`}>
          <div className="flex min-h-9 items-center gap-1">
            {title && (
              <p data-testid="titolo-risposta" onClick={() => setHeaderOpen((v) => !v)} className={`min-w-0 flex-1 ${headerOpen ? "" : "truncate"} font-title text-[15px] in-data-[titoli=serif]:text-lg font-semibold leading-snug text-brand first-letter:uppercase`}>
                {title}
              </p>
            )}
            {!title && heading && (
              <p data-testid="intestazione-lista" className="min-w-0 flex-1 truncate font-title text-[15px] font-semibold leading-snug text-brand">{heading}</p>
            )}
            {/* Nei salvati il numero c'è già nella casella "Cerca in N salvati": qui non si ripete. */}
            <span data-testid="conteggio-risultati" className={`shrink-0 text-xs font-sans text-text-muted ${savedMode && !title ? "sr-only" : ""}`}>
              {conteggio}
            </span>
            {title && (
              <button
                type="button"
                data-testid="opzioni-ricerca"
                aria-label="Opzioni della ricerca"
                aria-expanded={headerOpen}
                onClick={() => setHeaderOpen((v) => !v)}
                className={`ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-brand active:scale-95 ${headerOpen ? "bg-brand text-white" : "bg-bg"}`}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                  <circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" />
                </svg>
              </button>
            )}
            {!title && heading && onShareList && places.length > 0 && (
              <button
                type="button"
                data-testid="condividi-lista"
                aria-label="Condividi questa lista"
                onClick={async () => {
                  trackFeature("condividi_lista");
                  const r = await onShareList(places);
                  if (r === "copied") { setShared(true); setTimeout(() => setShared(false), 2000); }
                }}
                // Solo icona, come "Condividi" nella scheda del locale: la riga resta corta.
                className={`ml-1 flex h-9 shrink-0 items-center justify-center rounded-full text-brand active:scale-95 ${shared ? "px-3 text-xs font-display font-semibold" : "w-9 bg-bg"}`}
              >
                {shared ? "✓ Copiata" : (
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0-12 4 4m-4-4-4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
                  </svg>
                )}
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="Chiudi" className="flex h-9 w-9 shrink-0 items-center justify-center text-base text-text-muted">
              ✕
            </button>
          </div>
          {title && headerOpen && optionsPanel}
        </div>}
        {(nuova ? !headerOpen && (onOpenArticle || (!pillSlot && (quick.size > 0 || nearestFirst) && (quickFiltersOn || nearestOn))) : (onOpenArticle || (chipsVisible && (quickFiltersOn || nearestOn)))) && <div className="pointer-events-auto mx-3 mb-2 lg:mx-5">{quickChips}</div>}
        {onOpenSaved && <DaiTuoiSalvati items={fromSaved} onOpen={onOpenSaved} aligned={nuova} />}
        {/* Frase sopra le card (revisore del 1/11, come "Rome essentials" di Places): cosa c'è in questa
            lista, detto solo con dati veri (src/lib/frase-risultati.ts). A destra la card a cui sei. */}
        {nuova && !treOn && consiglio && places.some((p) => p.id === consiglio.place.id) ? (
          // Il consiglio sostituisce la frase (una cosa sola sopra le card). Un tocco porta alla sua card.
          <button
            type="button"
            data-testid="consiglio"
            onClick={() => { setArrivo((a) => ({ ...a, mosso: true })); if (onFocus) onFocus(consiglio.place); }}
            className={`pointer-events-auto mx-4 mb-1.5 flex h-[82px] w-[calc(100%-2rem)] ${consiglioQui ? "items-center" : "items-end"} gap-3 rounded-2xl bg-surface/95 px-3 py-1.5 text-left shadow-card backdrop-blur-sm active:scale-[0.99] lg:mx-5 lg:w-[calc(100%-2.5rem)]`}
          >
            {/* Terzo revisore 6/11: "Ti porterei da Osteria dell'Acqu…" tagliava il nome, la cosa più importante.
                Ora "Ti porterei da" è piccolo sopra e il nome ha la riga sua; stessa altezza dell'attesa (82 px).
                Con la sua card già davanti il nome non si ripete: "Ti porterei qui" e il perché. */}
            <span className="min-w-0 flex-1">
              <span data-testid="consiglio-sopra" className="flex items-center gap-1 text-[11px] font-sans font-semibold uppercase leading-[14px] tracking-[0.08em] text-accent">
                <svg aria-hidden viewBox="0 0 24 24" className="h-3 w-3 shrink-0" fill="currentColor"><path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2z" /></svg>
                {consiglioQui ? "Ti porterei qui" : "Ti porterei da"}
              </span>
              {!consiglioQui && (
                <span data-testid="consiglio-titolo" className="block truncate font-title text-[17px] font-semibold leading-[21px] text-brand in-data-[titoli=serif]:text-[19px]">{nomeLeggibile(pinName(consiglio.place.name))}</span>
              )}
              {verdettoSenzaGlutine(consiglio.perche) && <span data-testid="consiglio-perche" className={`mt-0.5 ${consiglioQui ? "line-clamp-3" : "line-clamp-2"} text-xs font-sans font-medium leading-4 text-text`}>{verdettoSenzaGlutine(consiglio.perche)}</span>}
            </span>
            <span data-testid="posizione-card" className="shrink-0 pb-px text-xs font-sans font-medium text-text-muted">{consiglioQui ? `${Math.max(0, places.findIndex((p) => p.id === focusedId)) + 1} di ${places.length}` : focusedId === consiglio.place.id ? "Qui sotto" : "Vedi ›"}</span>
          </button>
        ) : fraseOggi && (
          // Su un fondo chiaro (revisore del 2/11: scritta direttamente sulla mappa, si leggeva attraverso i
          // nomi delle strade). Il bordo sinistro della pillola è allineato a quello della card.
          <div data-testid="frase-risultati" className={`pointer-events-none mx-4 mb-1.5 flex items-end gap-3 ${consiglioInArrivo || consiglioChiesto ? "h-[82px]" : ""} rounded-2xl bg-surface/95 px-3 py-1.5 shadow-card backdrop-blur-sm lg:mx-5`}>
            <p className="min-w-0 flex-1">
              <span data-testid="frase-titolo" className="block truncate font-title text-[17px] font-semibold leading-tight text-brand in-data-[titoli=serif]:text-[19px]">{fraseOggi.titolo}</span>
              {fraseOggi.dettaglio && <span data-testid="frase-dettaglio" className={`mt-0.5 ${consiglioInArrivo ? "line-clamp-1" : "line-clamp-2"} text-xs font-sans font-medium leading-4 text-text`}>{fraseOggi.dettaglio}</span>}
              {consiglioInArrivo && (
                <span data-testid="consiglio-in-arrivo" className="mt-0.5 flex items-center gap-1.5 text-xs font-sans font-medium leading-4 text-accent">
                  <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                  Sto scegliendo il posto per te…
                </span>
              )}
            </p>
            <span data-testid="posizione-card" className="shrink-0 pb-px text-xs font-sans font-medium text-text-muted">{Math.max(0, places.findIndex((p) => p.id === focusedId)) + 1} di {places.length}</span>
          </div>
        )}
        {places.length === 0 && (
          <p className="pointer-events-auto mx-3 mb-3 rounded-card bg-surface px-4 py-3 text-center text-sm text-text-muted shadow-float lg:mx-5 lg:shadow-none">{NO_MATCH}</p>
        )}
        <ul ref={carouselRef} onScroll={onCarouselScroll} className={`pointer-events-auto flex snap-x snap-mandatory overflow-x-auto pb-3 [scrollbar-width:none] lg:flex-col lg:snap-none lg:overflow-visible lg:px-5 ${nuova ? "scroll-px-4 gap-2.5 px-4 lg:gap-3" : "gap-3 px-3"}`}>
          {places.map((place) => {
            const d = details?.[place.id];
            // Un solo segnale sulla card: il tuo stato di salvataggio, altrimenti il 💎 (il nostro differenziatore).
            // Aperto/chiuso è un fatto: sta in fondo alla riga dei fatti, come nella scheda.
            const saved = onSave ? savedLabel?.(place.id) ?? null : null;
            // Nei salvati lo stato c'è sempre: senza tag di stato è "Da provare" (revisore 2/11, nessun terzo stato).
            // Revisore 3/11 (sesto): prima lo stato (Da provare / Ci sono stato), poi il 👍/👎 accanto, come nella lista.
            // «Non mi va più» (proposta 133, revisore 10/12 sera): un 👎 senza visita non è «Da provare»: la pillola dice solo 👎.
            const scartato = savedMode && statoSalvato(place.tags) === "scartato";
            const stato = scartato ? OPINION_DISLIKE : savedMode ? (place.tags ?? []).find((t) => (STATE_TAGS as readonly string[]).includes(t)) ?? ((place.tags ?? []).some(isStateTag) ? STATE_TAGS[1] : STATE_TAGS[0]) : undefined;
            // Area 4a (4/11): con 👎 la pillola è grigia, non corallo (il corallo chiama "vai qui").
            const parere = savedMode && !scartato ? (place.tags?.includes("Non fa per me") ? " · 👎" : place.tags?.includes("Mi è piaciuto") ? " · 👍" : "") : "";
            const poco = !stato && !saved && (offTopic?.includes(place.id) ?? false);
            const gem = !stato && !saved && !poco && !gemmeInTesta && gemsOn && isGem(place.rating, d?.userRatingCount, place.name);
            const motivo = motivi.get(place.id);
            if (nuova) {
              const i = places.indexOf(place);
              const cat = prettyCategory(place.category, place.name);
              // La distanza a parte: se la riga non ci sta va a capo nella riga nascosta (revisore del 2/11:
              // "€€ · 600…" tagliato). Tipo, voto e prezzo restano sempre interi.
              const facts = cardFacts({ ...place, category: null }, null, showCity);
              const da = distDa(place);
              const dist = da ? distanceLabel(da, place) : null;
              // Punti forti solo da goFor veri (mai testo generico): se mancano, nessuna chip.
              // Chip intere: prima quelle brevi (le frasi lunghe venivano tagliate), due solo se ci stanno insieme.
              const goFor = d?.goFor ?? [];
              const corte = goFor.filter((c) => c.length <= 20);
              const chips = corte.length >= 2 && corte[0].length + corte[1].length <= 30 ? corte.slice(0, 2) : (corte.length > 0 ? corte : goFor).slice(0, 1);
              const similar = similarTo?.(place.id) ?? null;
              // Requisiti della richiesta confermati dalle recensioni (chiave B): si vede che li rispetta.
              const req = similar ? [] : (d?.requisiti ?? []).filter((x) => x.r !== R_GLUTINE && !(celiacoAcceso && PARLA_DI_GLUTINE.test(x.r))).map((x) => x.r).slice(0, 2);
              return (
                <li key={place.id} data-id={place.id} onMouseEnter={onHover ? () => { if (window.matchMedia("(hover: hover) and (min-width: 1024px)").matches) { hoveredId.current = place.id; onHover(place); } } : undefined} className={`relative w-[calc(100vw-4.5rem)] max-w-sm shrink-0 snap-start transition-transform duration-200 lg:w-auto lg:max-w-none lg:rounded-[22px] ${focusedId != null && focusedId !== place.id ? "max-lg:scale-[0.94]" : ""} ${focusedId === place.id ? "lg:ring-2 lg:ring-accent lg:ring-offset-2" : ""}`}>
                  {onSave && (
                    <button
                      type="button"
                      onClick={() => onSave(place)}
                      aria-label={isSaved?.(place.id) ? `${place.name} è tra i salvati` : `Salva ${place.name}`}
                      aria-pressed={isSaved?.(place.id) ?? false}
                      className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/90 bg-black/25 text-white backdrop-blur-sm active:scale-95"
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill={isSaved?.(place.id) ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} aria-hidden>
                        <path strokeLinejoin="round" d="M6 3.75h12a.75.75 0 0 1 .75.75v16.19l-6.75-4.5-6.75 4.5V4.5A.75.75 0 0 1 6 3.75Z" />
                      </svg>
                    </button>
                  )}
                  <button
                    type="button"
                    // Come Places: una card di lato si porta prima al centro (e il suo pin si accende);
                    // il tocco sulla card al centro apre la scheda. Da computer apre subito.
                    onClick={() => {
                      if (onFocus && focusedId !== place.id && !window.matchMedia("(min-width: 1024px)").matches) { onFocus(place); return; }
                      onSelect(place);
                    }}
                    data-testid="card-risultato"
                    // Altezza: quella della card più piena del carosello (le card della fila si allungano tutte
                    // insieme), circa 200 px; il contenuto sta in basso, sopra solo la foto (revisore del 1/11,
                    // secondo giro: 260 px con il vuoto in alto e la card dopo appena visibile).
                    // Revisore 5/11: un posto chiuso per sempre è spento anche qui, come la sua miniatura nella lista.
                    className={`relative flex h-full min-h-[176px] w-full flex-col justify-end overflow-hidden rounded-[22px] px-4 pb-3 pt-12 text-left text-white shadow-float active:scale-[0.99] lg:min-h-[236px] ${place.businessStatus === "CLOSED_PERMANENTLY" ? "grayscale opacity-80" : ""}`}
                    style={{ background: coverGradient(place.category, place.name) }}
                  >
                    {i < PHOTO_CARDS && d?.photoRef && (
                      <PlacePhoto photoRef={d.photoRef} alt="" width={500} revealOnLoad onLoad={() => setConFoto((m) => (m[place.id] ? m : { ...m, [place.id]: true }))} className="absolute inset-0 h-full w-full object-cover" />
                    )}
                    {/* Sfumatura scura sotto il testo: si legge anche su foto chiare. Senza foto la copertina
                        colorata resta viva (prima: metà card di marrone spento). */}
                    <span aria-hidden className={`absolute inset-0 bg-gradient-to-t ${conFoto[place.id] ? "from-black/90 via-black/60 via-60% to-black/10" : "from-black/55 via-black/15 via-60% to-transparent"}`} />
                    {/* In alto a sinistra l'emoji del tipo su fondo chiaro, la stessa del segnalino: si vede finché
                        la foto non arriva e resta se non arriva. Accanto, l'eventuale etichetta (stato, 💎). */}
                    <span className="absolute left-3 top-2.5 flex items-center gap-2">
                      <span aria-hidden data-testid="copertina" className={`h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/95 text-base leading-none shadow-card ${conFoto[place.id] ? "hidden" : "flex"}`}>{getCategoryEmoji(place.category, place.name, place.types)}</span>
                      {!stato && place.businessStatus === "CLOSED_TEMPORARILY" ? (
                        // Revisore 15/11: lo stato Google si vede anche nei risultati, prima di ogni altra etichetta.
                        <span data-testid="stato-card" data-chiuso="true" className="rounded-pill bg-[#33373d] px-2 py-0.5 text-[10px] font-display font-semibold">Chiuso per ora</span>
                      ) : motivo ? (
                        // "Scegli tra 3": il perché di questo posto prende il posto dell'etichetta (una sola sulla card).
                        // Revisori 15/11: il tipo è già scritto sotto ("PIZZERIA"), l'etichetta dice solo la sua emoji; il salvato
                        // si riconosce dal segnalibro pieno in alto a destra, come in tutta l'app.
                        <span data-testid="tre-motivo" className="max-w-[13rem] truncate rounded-pill bg-accent px-2 py-0.5 text-[11px] font-display font-semibold">{etichettaMotivo(motivo, place)}</span>
                      ) : (stato || saved || gem || poco) && (
                      <span className="flex">
                        {stato ? (
                          (place.businessStatus === "CLOSED_PERMANENTLY" || place.businessStatus === "CLOSED_TEMPORARILY") ? (
                          <span data-testid="stato-card" data-chiuso="true" className="rounded-pill bg-[#33373d] px-2 py-0.5 text-[10px] font-display font-semibold">{place.businessStatus === "CLOSED_PERMANENTLY" ? "Ha chiuso" : "Chiuso per ora"}</span>
                        ) : <span data-testid="stato-card" className={`rounded-pill px-2 py-0.5 text-[10px] font-display font-semibold ${parere === " · 👎" || stato === OPINION_DISLIKE ? "bg-stone-500/85" : "bg-accent"}`}>{scartato ? "👎 Non mi va più" : tagLabel(stato)}{parere}</span>
                        ) : saved ? (
                          <span data-testid="etichetta-salvato" className="rounded-pill bg-accent px-2 py-0.5 text-[10px] font-display font-semibold">{saved}</span>
                        ) : poco ? (
                          <span data-testid="fuori-tema-card" title="Secondo le recensioni non risponde a tutta la richiesta" className="rounded-pill bg-black/45 px-2 py-0.5 text-[10px] font-display font-semibold text-white/90 backdrop-blur-sm">Poco in tema</span>
                        ) : (
                          <span data-testid="gemma" className="rounded-pill bg-accent px-2 py-0.5 text-[10px] font-display font-semibold">💎 Poco conosciuto</span>
                        )}
                      </span>
                      )}
                    </span>
                    <span className="relative flex flex-col">
                      {/* Sesto revisore 30/11: con una categoria lunga si accorcia solo la categoria; voto, prezzo e distanza interi. */}
                      <span data-testid="riga-fatti" className={`flex h-[1lh] min-w-0 items-baseline overflow-hidden text-[11px] leading-4 font-sans text-white/85 [text-shadow:0_1px_2px_rgba(0,0,0,0.6)] ${onSave ? "pr-12" : ""}`}>
                        {cat && <span className="min-w-0 truncate font-semibold uppercase tracking-[0.16em]">{cat}</span>}
                        {facts && <span className={`whitespace-pre ${cat ? "shrink-0" : "min-w-0 truncate"}`}>{cat ? " · " : ""}{facts}</span>}
                        {dist && <span data-testid="distanza-card" className="shrink-0 whitespace-pre">{cat || facts ? " · " : ""}{dist}</span>}
                      </span>
                      <span data-testid="nome-card" className={`mt-1 ${d?.perTe ? "line-clamp-1" : "line-clamp-2"} font-title font-semibold leading-[1.08] ${place.name.length > 22 ? "text-[22px] in-data-[titoli=serif]:text-2xl" : "text-[26px] max-[379px]:text-[22px] in-data-[titoli=serif]:text-[28px]"}`}>{nomeLeggibile(place.name)}</span>
                      {(d?.openNow != null || d?.festa || similar || req.length > 0 || (chips.length > 0 && !d?.perTe)) && (
                        <span className="mt-1.5 flex min-w-0 items-center gap-2">
                          {/* Proposta 97: col filtro su un giorno di festa conta quel giorno, non "adesso". */}
                          {d?.festa?.aperta === true && (
                            <span data-testid="festa-card" className="flex shrink-0 items-center gap-1 text-xs font-display font-semibold text-white/90"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white" />Aperto {d.festa.quando}</span>
                          )}
                          {d?.festa && d.festa.aperta == null && festaNota && (
                            <span data-testid="festa-card-ignoto" className="flex shrink-0 items-center gap-1 text-xs font-display font-semibold text-white/60"><span aria-hidden className="h-1.5 w-1.5 rounded-full border border-white/60" />Orari delle feste non noti</span>
                          )}
                          {!d?.festa && d?.openNow === true && (
                            // Colori del marchio (revisore del 2/11: il verde era fuori palette): bianco su card scura.
                            // Revisore 5/11 (area 6b): testo con il pallino, non più una pillola bianca che rubava l'occhio al verdetto.
                            <span data-testid="aperto-card" className="flex shrink-0 items-center gap-1 text-xs font-display font-semibold text-white/90"><span aria-hidden data-testid="aperto-pallino" className="h-1.5 w-1.5 rounded-full bg-white" />Aperto ora</span>
                          )}
                          {/* Chiuso: lo si dice, senza nasconderlo (può servire per un'altra sera). */}
                          {!d?.festa && d?.openNow === false && (
                            // Revisore 6/11 sera: stesso stile di "Aperto ora" (testo con pallino), non una pillola piena.
                            <span data-testid="chiuso-ora" className="flex shrink-0 items-center gap-1 text-xs font-display font-semibold text-white/60"><span aria-hidden className="h-1.5 w-1.5 rounded-full border border-white/60" />Chiuso ora</span>
                          )}
                          {similar && (
                            // Corta, così non si taglia ("✨ Come Hostaria Del …", revisore del 2/11): il nome del salvato
                            // resta per chi legge con il lettore di schermo e al passaggio del mouse.
                            <span data-testid="simile-a" title={`Come ${similar}, che hai salvato`} className="min-w-0 truncate text-xs font-sans font-semibold text-white/75">✨ Come un tuo salvato<span className="sr-only">: {similar}</span></span>
                          )}
                          {req.length > 0 && (
                            <span data-testid="requisiti-card" className="truncate text-xs font-sans font-semibold text-white/90" title="Confermato dalle recensioni">
                              <span className="sr-only">Confermato dalle recensioni: </span>
                              {req.map((r, k) => <span key={r}>{k > 0 ? " · " : ""}<span aria-hidden className="text-[#7be0a8]">✓</span> {r}</span>)}
                            </span>
                          )}
                          {/* Punti forti nella stessa riga (card più bassa): solo se non ci sono già i ✓ o "Come…". */}
                          {!similar && req.length === 0 && chips.length > 0 && !d?.perTe && (
                            // 6/11 sera (area 6b): niente pillole tagliate ("Pesce fres…"): quelle che non stanno intere vanno a
                            // capo su una seconda riga nascosta. Si vedono solo pillole intere.
                            <span data-testid="punti-forti" className="flex h-[22px] min-w-0 flex-1 flex-wrap gap-1.5 overflow-hidden">
                              {chips.map((c) => (
                                <span key={c} className="shrink-0 whitespace-nowrap rounded-pill border border-white/70 px-2.5 py-0.5 text-xs font-sans font-medium text-white first-letter:uppercase">{c}</span>
                              ))}
                            </span>
                          )}
                        </span>
                      )}
                      {/* Verdetto fino a 2 righe; mentre arriva, il segnaposto tiene le sue 2 righe. */}
                      <span className="mt-1.5 block">
                        {d?.verdict ? (
                          <>
                            <span data-testid="etichetta-verdetto" className="sr-only">Il verdetto Mapetite</span>
                            <span className="line-clamp-2 text-[15px] font-sans font-medium leading-[1.35] text-white"><span aria-hidden className="mr-1 text-accent">✦</span>{d.verdict}</span>
                          </>
                        ) : loadingVerdicts && details ? (
                          <SkeletonLines dark />
                        ) : googleLine(d) ? (
                          <span data-testid="riga-google" className="line-clamp-2 text-[13px] font-sans leading-5 text-white/80">{googleLine(d)}</span>
                        ) : null}
                      </span>
                      {/* "Per te" (mockup A del 21/10): una riga dai gusti veri dell'utente, mai inventata. */}
                      {d?.perTe && (
                        <span data-testid="per-te-card" className="mt-1 line-clamp-1 text-[13px] font-sans font-medium leading-5 text-[#ff9f8a]">
                          {/* In linea come il ✦ del verdetto: le due righe vanno a capo allo stesso modo. */}
                          <svg viewBox="0 0 24 24" className="mr-1 inline h-3.5 w-3.5 -translate-y-px align-middle" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M7 11v9H4v-9h3Zm0 0 4-7a2 2 0 0 1 2 2v4h5.5a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 17.3 20H7" />
                          </svg>
                          Per te: {d.perTe}
                        </span>
                      )}

                    </span>
                  </button>
                </li>
              );
            }
            return (
              <li key={place.id} data-id={place.id} onMouseEnter={onHover ? () => { if (window.matchMedia("(hover: hover) and (min-width: 1024px)").matches) { hoveredId.current = place.id; onHover(place); } } : undefined} className={`relative w-[78vw] max-w-sm shrink-0 snap-center lg:w-auto lg:max-w-none lg:rounded-card lg:transition-shadow ${focusedId === place.id ? "lg:ring-2 lg:ring-accent lg:ring-offset-2" : ""}`}>
                {onSave && (
                  <button
                    type="button"
                    onClick={() => onSave(place)}
                    aria-label={isSaved?.(place.id) ? `${place.name} è tra i salvati` : `Salva ${place.name}`}
                    aria-pressed={isSaved?.(place.id) ?? false}
                    className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-btn bg-white/20 text-white backdrop-blur active:scale-95"
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill={isSaved?.(place.id) ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} aria-hidden>
                      <path strokeLinejoin="round" d="M6 3.75h12a.75.75 0 0 1 .75.75v16.19l-6.75-4.5-6.75 4.5V4.5A.75.75 0 0 1 6 3.75Z" />
                    </svg>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelect(place)}
                  data-testid="card-risultato"
                  className={`relative flex h-full min-h-[150px] w-full flex-col overflow-hidden rounded-card p-4 text-left text-white shadow-float active:scale-[0.99] ${place.businessStatus === "CLOSED_PERMANENTLY" ? "grayscale opacity-80" : ""}`}
                  style={{ background: coverGradient(place.category, place.name) }}
                >
                  {/* Copertina: colore della cucina e emoji grande in trasparenza. Resta sotto la foto,
                      così si vede anche quando la foto non arriva (quota finita). */}
                  <span aria-hidden data-testid="copertina" className="pointer-events-none absolute right-1 top-1 select-none text-[80px] leading-none opacity-25">{getCategoryEmoji(place.category, place.name, place.types)}</span>
                  {places.indexOf(place) < PHOTO_CARDS && d?.photoRef && (
                    <>
                      <PlacePhoto photoRef={d.photoRef} alt="" width={500} className="absolute inset-0 h-full w-full object-cover" />
                      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/60 to-black/10" />
                    </>
                  )}
                  {/* Testo sopra la foto: senza "relative" la foto assoluta lo copre. */}
                  <span className="relative flex flex-1 flex-col">
                    {(stato || saved || gem || poco) && (
                      <span className={`flex ${onSave ? "pr-11" : ""}`}>
                        {/* Salvati (Lorenzo 16/10): card compatte e uguali, lo stato in alto come in Places. */}
                        {stato ? (
                          (place.businessStatus === "CLOSED_PERMANENTLY" || place.businessStatus === "CLOSED_TEMPORARILY") ? (
                          <span data-testid="stato-card" data-chiuso="true" className="rounded-pill bg-[#33373d] px-2 py-0.5 text-[10px] font-display font-semibold">{place.businessStatus === "CLOSED_PERMANENTLY" ? "Ha chiuso" : "Chiuso per ora"}</span>
                        ) : <span data-testid="stato-card" className={`rounded-pill px-2 py-0.5 text-[10px] font-display font-semibold ${parere === " · 👎" || stato === OPINION_DISLIKE ? "bg-stone-500/85" : "bg-accent"}`}>{scartato ? "👎 Non mi va più" : tagLabel(stato)}{parere}</span>
                        ) : saved ? (
                          <span data-testid="etichetta-salvato" className="rounded-pill bg-accent px-2 py-0.5 text-[10px] font-display font-semibold">{saved}</span>
                        ) : poco ? (
                          <span data-testid="fuori-tema-card" className="rounded-pill bg-black/45 px-2 py-0.5 text-[10px] font-display font-semibold text-white/90">Poco in tema</span>
                        ) : (
                          <span data-testid="gemma" className="rounded-pill bg-accent px-2 py-0.5 text-[10px] font-display font-semibold">💎 Poco conosciuto</span>
                        )}
                      </span>
                    )}
                    <span className={`mt-auto pt-3 line-clamp-2 font-title font-semibold leading-tight ${place.name.length > 24 ? "text-lg in-data-[titoli=serif]:text-xl" : "text-xl in-data-[titoli=serif]:text-2xl"} ${onSave && !(stato || saved || gem || poco) ? "pr-11" : ""}`}>{nomeLeggibile(place.name)}</span>
                    <span data-testid="riga-fatti" className="mt-0.5 flex min-w-0 items-center gap-1 text-xs font-sans text-white/80">
                      <RigaFatti testo={cardFacts(place, distDa(place), showCity)} cat={prettyCategory(place.category, place.name)} />
                      {d?.openNow === true && (
                        <span className="flex shrink-0 items-center gap-1"><span aria-hidden>·</span><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white" />Aperto ora</span>
                      )}
                      {/* Chiuso: lo si dice, senza nasconderlo (può servire per un'altra sera). */}
                      {d?.openNow === false && (
                        <span data-testid="chiuso-ora" className="shrink-0 text-white/60">· Chiuso ora</span>
                      )}
                    </span>
                    {/* Proposta 97: col filtro su un giorno di festa, quel giorno al posto di "adesso", su una riga sua
                        (terzo revisore 30/11: nella riga dei fatti una categoria lunga spariva con voto, prezzo e distanza). */}
                    {d?.festa?.aperta === true && (
                      <span data-testid="festa-card" className="mt-0.5 flex items-center gap-1 text-xs font-display font-semibold text-white/90"><span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-white" />Aperto {d.festa.quando}</span>
                    )}
                    {d?.festa && d.festa.aperta == null && festaNota && (
                      <span data-testid="festa-card-ignoto" className="mt-0.5 flex items-center gap-1 text-xs font-display font-semibold text-white/60"><span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full border border-white/60" />Orari delle feste non noti</span>
                    )}
                    {similarTo?.(place.id) && (
                      <span data-testid="simile-a" title={`Come ${similarTo(place.id)}, che hai salvato`} className="mt-1 truncate text-xs font-sans font-semibold text-white/75">✨ Come un tuo salvato<span className="sr-only">: {similarTo(place.id)}</span></span>
                    )}
                    {d?.verdict ? (
                      <span className="mt-1.5 block">
                        {/* Il verdetto si riconosce dal ✦ corallo; l'etichetta intera è nella scheda (e per i lettori di schermo). */}
                        <span data-testid="etichetta-verdetto" className="sr-only">Il verdetto Mapetite</span>
                        <span className={`${savedMode ? "line-clamp-1" : "line-clamp-2"} text-sm font-sans font-medium leading-snug text-white`}><span aria-hidden className="mr-1 text-accent">✦</span>{d.verdict}</span>
                      </span>
                    ) : loadingVerdicts && details ? (
                      <SkeletonLines dark />
                    ) : googleLine(d) ? (
                      <span data-testid="riga-google" className="mt-1.5 line-clamp-2 text-sm font-sans leading-snug text-white/80">{googleLine(d)}</span>
                    ) : null}
                    {/* Dati personali dei salvati: la tua nota (i tag restano nella scheda e nei filtri). */}
                    {place.note && (
                      <span className="mt-1 line-clamp-1 text-xs font-sans italic leading-snug text-white/80">“{place.note}”</span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
          {/* In fondo al carosello, in una sola card: 👍/👎 in un tocco, poi l'email per chi vuole spiegare. */}
          {title && showSearchFeedback && !loadingVerdicts && !treOn && places.length > 0 && (
            <li data-id="" className="w-[60vw] max-w-xs shrink-0 snap-center lg:w-auto lg:max-w-none">
              <div className="flex h-full min-h-[150px] flex-col justify-center gap-2 rounded-card bg-surface/95 p-4 shadow-float lg:min-h-0 lg:shadow-none">
                <UtileFeedback contesto="ricerca" risultati={places.length} />
                <a
                  data-testid="ricerca-feedback"
                  href={searchFeedbackMailto(title, places.map((p) => p.name))}
                  className="text-xs font-sans text-text-muted underline underline-offset-2"
                >
                  🤔 Questi risultati non vanno? Scrivimi
                </a>
              </div>
            </li>
          )}
        </ul>
      </div>
      </>
    );
  }

  return (
    <div
      ref={sheetRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      data-testid="lista-risultati"
      className="pointer-events-auto absolute left-0 right-0 mx-auto max-w-2xl z-10 flex flex-col overflow-hidden rounded-t-card bg-surface shadow-float lg:static lg:col-start-2 lg:row-start-2 lg:mx-0 lg:h-auto! lg:min-h-0 lg:max-w-none lg:rounded-none lg:border-l lg:border-border lg:bg-bg lg:pt-1 lg:shadow-none"
      style={{
        bottom: "var(--nav-height-mobile)",
        height: dragHeight !== null ? `${dragHeight}px` : `${SNAPS[snap]}dvh`,
        transition:
          dragHeight !== null ? "none" : "height 220ms cubic-bezier(0.32, 0.72, 0, 1)",
      }}
    >
      <button
        type="button"
        onClick={cycleSnap}
        aria-label="Cambia altezza pannello"
        data-drag-handle="true"
        className="flex w-full cursor-pointer items-center justify-center bg-surface py-2 lg:hidden"
        style={{ touchAction: "none" }}
      >
        <div className="h-1 w-10 rounded-pill bg-border" />
      </button>
      <div
        ref={contentRef}
        className="flex-1 overflow-y-auto px-3 pb-4 lg:px-5"
        style={{ touchAction: "pan-y" }}
      >
        <div className="flex items-start justify-between px-1 pb-2">
          <div className="min-w-0">
            {title && (
              <p data-testid="titolo-risposta" className="line-clamp-2 font-title text-lg font-semibold leading-snug text-brand first-letter:uppercase">
                {title}
              </p>
            )}
            <p className="text-xs font-sans text-text-muted">
              {title
                ? `${places.length} ${places.length === 1 ? "posto scelto" : "posti scelti"} per te`
                : heading ? `${places.length} ${places.length === 1 ? "posto" : "posti"}` : `${places.length} ${places.length === 1 ? "risultato" : "risultati"}`}
              {loadingVerdicts && " · preparo i verdetti…"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi"
            className="-my-2 -mr-1 flex h-11 w-11 select-none touch-manipulation items-center justify-center text-lg leading-none text-text-muted hover:text-text"
          >
            ✕
          </button>
        </div>
        {(quickFiltersOn || nearestOn) && <div className="px-1 pb-2">{quickChips}</div>}
        {onOpenSaved && <DaiTuoiSalvati items={fromSaved} onOpen={onOpenSaved} inline />}
        {places.length === 0 && allPlaces.length > 0 && (
          <p className="px-2 py-6 text-center text-sm text-text-muted">{NO_MATCH}</p>
        )}
        <ul className="flex flex-col gap-1">
          {places.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                onClick={() => onSelect(place)}
                className="flex w-full items-start gap-3 rounded-card border border-border bg-white px-3 py-3 text-left shadow-card active:scale-[0.99]"
              >
                <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-btn bg-accent-light text-2xl leading-none">
                  <PlacePhoto
                    photoRef={places.indexOf(place) < PHOTO_CARDS ? details?.[place.id]?.photoRef : null}
                    alt={place.name}
                    width={200}
                    className="h-full w-full object-cover"
                    fallback={getCategoryEmoji(place.category, place.name, place.types)}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-title font-semibold leading-snug text-text">
                    {place.name}
                  </span>
                  {/* Minore della 97 (30/11): la riga dei fatti da sola, le pillole (aperto/chiuso, gemma, feste) sempre sulla
                      riga sotto. Prima andavano a capo solo a volte, e le card avevano altezze diverse a caso. */}
                  <span data-testid="riga-meta" className="mt-0.5 flex text-xs font-sans text-text-muted">
                    <RigaFatti testo={metaLine(place, details?.[place.id], distDa(place), showCity)} cat={prettyCategory(place.category, place.name)} />
                  </span>
                  {(() => {
                    const d = details?.[place.id];
                    const gemma = gemsOn && isGem(place.rating, d?.userRatingCount, place.name);
                    const festaSi = d?.festa?.aperta === true;
                    const festaIgnota = !!d?.festa && d.festa.aperta == null && festaNota;
                    if (d?.openNow == null && !gemma && !festaSi && !festaIgnota) return null;
                    const pill = "shrink-0 whitespace-nowrap rounded-pill px-1.5 py-0.5 text-[10px] font-display";
                    return (
                      <span data-testid="pillole-lista" className="mt-1 flex flex-wrap gap-1">
                        {d?.openNow === true && <span className={`${pill} bg-brand/10 font-medium text-brand`}>Aperto ora</span>}
                        {d?.openNow === false && <span data-testid="chiuso-ora" className={`${pill} bg-border/60 font-medium text-text-muted`}>Chiuso ora</span>}
                        {gemma && <span data-testid="gemma" className={`${pill} bg-accent-light font-semibold text-accent`}>💎 Poco conosciuto</span>}
                        {festaSi && <span data-testid="festa-card" className={`${pill} bg-brand/10 font-medium text-brand`}>Aperto {d!.festa!.quando}</span>}
                        {festaIgnota && <span data-testid="festa-card-ignoto" className={`${pill} bg-border/60 font-medium text-text-muted`}>Orari delle feste non noti</span>}
                      </span>
                    );
                  })()}
                  {details?.[place.id]?.verdict ? (
                    <span className="mt-1.5 block text-sm font-sans font-medium leading-snug text-brand">
                      {details[place.id]!.verdict}
                    </span>
                  ) : loadingVerdicts && details ? (
                    <SkeletonLines />
                  ) : googleLine(details?.[place.id]) ? (
                    <span data-testid="riga-google" className="mt-1.5 line-clamp-2 text-sm font-sans leading-snug text-text-muted">
                      {googleLine(details?.[place.id])}
                    </span>
                  ) : null}
                  {details?.[place.id]?.matchReason && (
                    <span className="mt-1 line-clamp-2 text-xs font-sans leading-snug text-text-muted">
                      {details[place.id]!.matchReason}
                    </span>
                  )}
                  {(details?.[place.id]?.goFor ?? []).length > 0 && (
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {details![place.id]!.goFor!.slice(0, 3).map((c) => (
                        <span key={c} className="rounded-pill bg-accent-light px-2 py-0.5 text-[11px] font-display font-medium text-accent">
                          {c}
                        </span>
                      ))}
                    </span>
                  )}
                  {/* Dati personali dei salvati: i tuoi tag e la tua nota. */}
                  {place.tags && place.tags.length > 0 && (
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {sortTags(place.tags).map((t) => (
                        <span key={t} className="rounded-pill border border-accent/40 px-2 py-0.5 text-[11px] font-display font-medium text-accent">
                          {tagLabel(t)}
                        </span>
                      ))}
                    </span>
                  )}
                  {place.note && (
                    <span className="mt-1.5 line-clamp-2 text-xs font-sans italic text-text">
                      “{place.note}”
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, useTransition, type FormEvent } from "react";
import type { Orari } from "@/lib/orari";
import { pulisciGlutineTutti, type Glutine } from "@/lib/glutine";
import { parseBooking, type BookingDetails } from "@/lib/booking";
import { personeDallaRicerca } from "@/lib/tavolate";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Map, { Layer, Marker, Source } from "react-map-gl/mapbox";
import { useAperturaMapbox } from "@/lib/mapbox-tetto";
import MappaInPausa from "@/components/mappa-in-pausa";
import "mapbox-gl/dist/mapbox-gl.css";
import Supercluster from "supercluster";
import { browserClient } from "@/lib/supabase/client-lazy";
import { getCategoryEmoji } from "@/lib/emoji";
import { nomeLeggibile } from "@/lib/nome-leggibile";
import { vuoleConsiglio } from "@/lib/consiglio";
import FiltersSheet, { type Filters, EMPTY_FILTERS, CATEGORIES, countActive, withDefaults } from "@/components/filters-sheet";
import { CUISINES, OCCASIONS, FEATURES, OPEN_AT, filterQueryWords, openAtSlot } from "@/lib/filter-options";
import { festaAlTocco, isFesta, isGiornoFesta, oggiPerFeste } from "@/lib/feste-orari";
import VenueSheet, { ACTION_TILE } from "@/components/venue-sheet";
import AnswerArticle from "@/components/answer-article";
import { vernicaMappaCalda, type MappaVernice } from "@/lib/mappa-calda";
import BottomSheet, { applyQuickFilters, PHOTO_CARDS, type QuickFilter } from "@/components/bottom-sheet";
import SalvatiLista from "@/components/salvati-lista";
import PlacePhoto from "@/components/place-photo";
import InstallHint from "@/components/install-hint";
import { PrenotazioneMappa } from "@/components/prenotazione-avvisi";
import VoiceButton from "@/components/voice-button";
import DragToClose from "@/components/drag-to-close";
import { Bookmark, ArrowUp, Lock, ThumbsDown, ChevronRight, Lightbulb, List as ListIcon, LocateFixed, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { clearRecentSearches, loadRecentSearches, saveRecentSearch, subscribeRecent, useBeta, useOptIn, useVariant } from "@/lib/beta";
import { cityFromAddress } from "@/lib/city";
import { hasStateOrTag, isStateTag, sortTags, tagLabel, OPINION_LIKE, OPINION_DISLIKE } from "@/lib/tags";
import { CONSIGLIATO_MAX, NOME_NON_VALIDO, leggiCampoNome } from "@/lib/consigliato-da";
import { mioNome } from "@/lib/share-place";
import { distanceLabel, distanceMeters } from "@/lib/distance";
import { CATEGORY_TYPE_MAP } from "@/lib/category-types";
import { categoryLabel, etichettaNota, tipoGoogleSconosciuto } from "@/lib/category-label";
import { percheTiPiacera, similiA, statoCatalogo, tipo as tipoSimile, MI_E_PIACIUTO, type CandidatoSimile } from "@/lib/perche-piacera";
import PotrebbePiacerti from "@/components/potrebbe-piacerti";
import { ricordoSalvato } from "@/lib/ricordo-salvato";
import { momentSuggestion, fetchWeather, type Weather } from "@/lib/moment";
import { momentoDi, type Momento } from "@/lib/home-proposte";
import { contestoIdee, IDEE_MAX, percheMomento, titoloMomento, titoloBreve } from "@/lib/idee";
import { tasteQuery } from "@/lib/preferences";
import { overlayReducer, type Overlay, type OverlayAction } from "@/lib/panel-state";
import { track, trackFeature } from "@/lib/track";
import { labelRect, latoPrincipale, posizionaEtichette, pinName, project as projectMercator, puntiDaInquadrare, separaSegnalini, type LabelSide, type MapItem, type Rect } from "@/lib/pin-labels";
import { cityNear } from "@/lib/named-city";
import { prefetchIntent, intentFor } from "@/lib/intent-prefetch";
import { loginToSaveUrl, rememberPendingSave } from "@/lib/pending-save";
import { UUID as UUID_DA_PARTE, daParteGrezzi, iscrivitiDaParte, loginDaParteUrl, postiDaParte, prendiDaParte, pulisciDaParte, rimettiDaParte } from "@/lib/da-parte";
import { DA_PARTE_FALLITI, salvaDaParte } from "@/components/da-parte-avviso";
import DaParteRiepilogo from "@/components/da-parte-riepilogo";
import ClassificaScheda from "@/components/classifica-scheda";
import CommunityLocale from "@/components/community-locale";
import { votoOf } from "@/lib/diario";
import { surpriseFromMemory } from "@/lib/sorpresa";
import { dettagliVisto, ricordaVisto, togliVisto, vistoDaMemoria } from "@/lib/visti-recenti";
import { cercaSalvati, filtraSalvatiNaturale, testoSalvato } from "@/lib/cerca-salvati";
import { circlePolygon, nearNowQuery, radiusLabel } from "@/lib/vicino";
import { grantedPosition, readLastView, saveLastView } from "@/lib/last-view";
import { zoneDeiSalvati, zonaIniziale, type Zona } from "@/lib/salvati-zone";
import { firmaPer, rememberFirme } from "@/lib/catalog-firme";
import { segnalaSalvato } from "@/lib/invito-mappa";
import { CardAmico, LegendaAmici, PillolaAmici, SegnaliniAmici, entro20km, marginiAmici, riquadroConAmici, usePostiAmici, type PostoAmico } from "@/components/amici-sulla-mappa";
import { aperturaRipetuta, arrotonda, chiaveRicerca, ricorda, ricordata } from "@/lib/ricerca-memoria";

// Versione da computer (piano 6.5): da 1024px la mappa sta a sinistra e ricerca, lista e scheda
// in un pannello a destra (stesso breakpoint `lg:` delle classi). Sul telefono non cambia nulla.
const isDesktop = () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;

// Risultati di una ricerca sempre visibili come pin singoli (mai raggruppati).
const TOP_PINS = 5;
// Dove sta il nome rispetto al segnalino (sempre in assoluto: il segnalino resta fermo sul punto).
const LATO_ETICHETTA: Record<LabelSide, string> = {
  sotto: "left-1/2 top-full mt-0.5 -translate-x-1/2",
  destra: "left-full top-1/2 ml-[3px] -translate-y-1/2",
  sinistra: "right-full top-1/2 mr-[3px] -translate-y-1/2",
  sopra: "bottom-full left-1/2 mb-0.5 -translate-x-1/2",
};

// D25: la ricerca nell'indirizzo (/mappa?q=…&at=lat,lng), senza nuova voce nella cronologia; null la toglie.
function scriviRicercaInIndirizzo(q: string | null, at?: { lat: number; lng: number }) {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  if (q) {
    params.set("q", q.trim().slice(0, 200));
    if (at) params.set("at", `${arrotonda(at.lat)},${arrotonda(at.lng)}`);
  } else {
    if (!params.has("q") && !params.has("at")) return;
    params.delete("q");
    params.delete("at");
  }
  const rest = params.toString();
  // Stato null: così Next (che copia da sé il suo stato) aggiorna anche il proprio indirizzo; passando
  // window.history.state (che ha __NA) Next non se ne accorgeva e poi riscriveva /mappa senza ?q=.
  window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`);
}

// Riepilogo dei filtri per l'intestazione dei risultati: "Pizzerie · entro 3 km · ★ 4,5+".
function filtersSummary(f: Filters): string {
  f = withDefaults(f);
  const parts: string[] = [];
  if (f.categories.length > 0) parts.push(f.categories.map((c) => CATEGORIES.find((x) => x.id === c)?.label ?? c).join(", "));
  if (f.cuisines.length > 0) parts.push(`cucina ${f.cuisines.map((c) => (CUISINES.find((x) => x.id === c)?.label ?? c).toLowerCase()).join(", ")}`);
  if (f.occasion) parts.push((OCCASIONS.find((x) => x.id === f.occasion)?.label ?? f.occasion).toLowerCase());
  if (f.features.length > 0) parts.push(f.features.map((c) => (FEATURES.find((x) => x.id === c)?.label ?? c).toLowerCase()).join(", "));
  if (f.zona.trim()) parts.push(`a ${f.zona.trim()}`);
  else if (f.radiusKm != null) parts.push(`entro ${radiusLabel(f.radiusKm)}${f.radiusFrom === "me" ? " da te" : ""}`);
  if (f.minPriceLevel != null) parts.push("€".repeat(f.minPriceLevel));
  if (f.minRating != null) parts.push(`★ ${String(f.minRating).replace(".", ",")}+`);
  if (f.minReviews != null) parts.push(`${f.minReviews}+ recensioni`);
  // Un giorno di festa ormai fuori dai 7 giorni coperti da Google non filtra niente: l'intestazione non lo dice.
  if (f.openAt && !(isFesta(f.openAt) && !festaAlTocco(f.openAt, oggiPerFeste()))) parts.push(OPEN_AT.find((x) => x.id === f.openAt)?.summary ?? (isFesta(f.openAt) ? festaAlTocco(f.openAt, oggiPerFeste())?.riepilogo : null) ?? "aperti all'ora scelta");
  // Minore della 97 (settimo revisore 30/11): il giorno di festa i risultati includono quelli di cui non si sa: non "aperti ora".
  else if (f.openNowOnly) parts.push(isGiornoFesta(oggiPerFeste()) ? "aperti ora o orari delle feste non noti" : "aperti ora");
  return parts.join(" · ");
}

const PRESET_TAGS = ["Da provare", "Già visitato", "Romantico", "Economico", "Speciale", "Con amici"];
const VISIT_WANT = "Da provare";
const VISIT_DONE = "Già visitato";
type VisitStatus = typeof VISIT_WANT | typeof VISIT_DONE;

function SaveModal({
  place,
  userId,
  mode = "save",
  initialTags = [],
  initialNote = "",
  initialConsigliatoDa = null,
  initialSoloPerMe = false,
  initialFuoriGusti = false,
  onSaved,
  onCancel,
  photoRef = null,
  reviewCount = null,
  knownTags = [],
}: {
  place: Place;
  userId: string;
  mode?: "save" | "edit";
  initialTags?: string[];
  initialNote?: string;
  // Proposta 58: "Chi te l'ha consigliato?" (solo in modifica di un salvato).
  initialConsigliatoDa?: string | null;
  // Proposta 59: lucchetto "Solo per me" (solo in modifica di un salvato).
  initialSoloPerMe?: boolean;
  // Proposta 66: "Non contarlo nei miei gusti" (solo in modifica di un salvato).
  initialFuoriGusti?: boolean;
  onSaved: (tags: string[] | null, note: string | null, uuid?: string, consigliatoDa?: string | null, soloPerMe?: boolean, fuoriGusti?: boolean) => void;
  onCancel: () => void;
  photoRef?: string | null;
  // Numero di recensioni Google già arrivato: solo per "poco conosciuto" (Scopritori), non si salva.
  reviewCount?: number | null;
  // Tag che l'utente ha già usato sugli altri salvati (oltre a quelli proposti).
  knownTags?: string[];
}) {
  // Variante stile Places (?beta=salva): foglio dal basso con "Da provare / Ci sono stato".
  const sheetOn = useOptIn("salva");
  // Nel foglio nuovo salvare vuol dire "voglio andarci" finché non si sceglie altro (come Places).
  const [selectedTags, setSelectedTags] = useState<string[]>(() =>
    sheetOn && mode === "save" && initialTags.length === 0 ? [VISIT_WANT] : initialTags,
  );
  const [note, setNote] = useState(initialNote);
  const [consigliato, setConsigliato] = useState(initialConsigliatoDa ?? "");
  const [soloPerMe, setSoloPerMe] = useState(initialSoloPerMe);
  const [fuoriGusti, setFuoriGusti] = useState(initialFuoriGusti);
  // Proposta 59, al primo salvataggio: il lucchetto si offre solo a chi si fa vedere (profilo pubblico o almeno un
  // amico): agli altri sarebbe una riga in più che non cambia niente. In Modifica c'è sempre.
  const [lucchettoUtile, setLucchettoUtile] = useState(false);
  useEffect(() => {
    if (mode === "edit") return;
    let vivo = true;
    void mioNome(userId).then((m) => { if (vivo) setLucchettoUtile(m.nelLink); });
    return () => { vivo = false; };
  }, [mode, userId]);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  const toggleTag = (tag: string) => {
    // "Da provare" e "Ci sono stato" si escludono a vicenda, come nella scheda.
    const other = tag === VISIT_WANT ? VISIT_DONE : tag === VISIT_DONE ? VISIT_WANT : null;
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev.filter((t) => t !== other), tag]
    );
  };

  // Tag scritti dall'utente (come le raccolte di Places): stessa colonna tags, nessuna migrazione.
  const tagOptions = Array.from(new Set([...PRESET_TAGS, ...knownTags, ...selectedTags]));
  const [newTag, setNewTag] = useState<string | null>(null);
  // Testo scritto → tag (spazi ripuliti, maiuscola iniziale, stesso tag se esiste già).
  const normalizeNewTag = (text: string | null): string | null => {
    const raw = (text ?? "").trim().replace(/\s+/g, " ").slice(0, 24);
    if (raw === "") return null;
    // Anche l'etichetta mostrata ("voglio andarci") porta allo stato salvato ("Da provare").
    const same = (t: string) => t.toLowerCase() === raw.toLowerCase() || tagLabel(t).replace(/^[^\p{L}]+/u, "").toLowerCase() === raw.toLowerCase();
    return tagOptions.find(same) ?? raw.charAt(0).toUpperCase() + raw.slice(1);
  };
  // Aggiunge un tag; se è uno stato ("Da provare" / "Già visitato") toglie l'altro.
  const withTag = (prev: string[], tag: string): string[] => {
    if (prev.includes(tag)) return prev;
    const other = tag === VISIT_WANT ? VISIT_DONE : tag === VISIT_DONE ? VISIT_WANT : null;
    return [...prev.filter((t) => t !== other), tag];
  };
  const addNewTag = () => {
    const tag = normalizeNewTag(newTag);
    setNewTag(null);
    if (tag) setSelectedTags((prev) => withTag(prev, tag));
  };
  const newTagControl = (chipClass: string) =>
    newTag === null ? (
      <button type="button" data-testid="nuovo-tag" onClick={() => setNewTag("")} className={chipClass}>
        + Nuovo tag
      </button>
    ) : (
      <input
        autoFocus
        value={newTag}
        onChange={(e) => setNewTag(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addNewTag(); } if (e.key === "Escape") setNewTag(null); }}
        onBlur={addNewTag}
        maxLength={24}
        enterKeyHint="done"
        placeholder="es. Brunch, Da Milano…"
        aria-label="Nuovo tag"
        className="min-h-9 w-40 rounded-pill border border-brand bg-white px-3 text-base font-sans text-text focus:outline-none"
      />
    );

  // Proposta 58: chi te l'ha consigliato, a mano (o corretto se è arrivato dal link). Solo modificando un salvato.
  // Vuoto = togli il nome; un nome con cifre o simboli non si salva (mai cancellato in silenzio): lo si dice sotto.
  const campoNome = leggiCampoNome(consigliato);
  const nomeNonValido = mode === "edit" && !campoNome.valido;
  const consigliatoField = (cls: string) => mode === "edit" ? (
    <label className="mt-3 block">
      <span className="mb-1 block text-xs font-sans text-text-muted">Te l&apos;ha consigliato</span>
      <input
        data-testid="consigliato-modifica"
        value={consigliato}
        onChange={(e) => setConsigliato(e.target.value)}
        maxLength={CONSIGLIATO_MAX}
        enterKeyHint="done"
        placeholder="es. Giulia"
        aria-invalid={nomeNonValido}
        aria-describedby={nomeNonValido ? "consigliato-errore" : undefined}
        className={`${cls}${nomeNonValido ? " border-error" : ""}`}
      />
      {nomeNonValido && <span id="consigliato-errore" data-testid="consigliato-errore" role="alert" className="mt-1 block text-xs font-sans text-error">{NOME_NON_VALIDO}</span>}
    </label>
  ) : null;

  // Proposta 59: "Solo per me", il lucchetto sul singolo posto. Un interruttore con una riga che dice cosa fa.
  const soloField = () => mode === "edit" || lucchettoUtile ? (
    <button
      type="button"
      role="switch"
      aria-checked={soloPerMe}
      data-testid="solo-per-me"
      onClick={() => setSoloPerMe((v) => !v)}
      className="mt-3 flex min-h-11 w-full items-center gap-3 rounded-btn border border-border bg-white px-3 py-2 text-left"
    >
      <Lock size={16} aria-hidden className={`shrink-0 ${soloPerMe ? "text-brand" : "text-text-muted"}`} />
      <span className="min-w-0 flex-1">
        <span className="block font-display text-sm font-semibold text-brand">Solo per me</span>
        <span className="block text-xs font-sans text-text-muted">Fuori dal profilo e dalla mappa degli amici</span>
      </span>
      <span aria-hidden className={`relative h-6 w-10 shrink-0 rounded-pill transition-colors ${soloPerMe ? "bg-brand" : "bg-border"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${soloPerMe ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  ) : null;

  // Proposta 66: "Non contarlo nei miei gusti". Il posto resta salvato e visibile; esce solo dai segnali dei
  // consigli ("Perché ti piacerà", "Sorprendimi", la zona abituale). Solo in Modifica, sotto il lucchetto.
  const gustiField = () => mode === "edit" ? (
    <button
      type="button"
      role="switch"
      aria-checked={fuoriGusti}
      data-testid="fuori-gusti"
      onClick={() => setFuoriGusti((v) => !v)}
      className="mt-2 flex min-h-11 w-full items-center gap-3 rounded-btn border border-border bg-white px-3 py-2 text-left"
    >
      <Sparkles size={16} aria-hidden className={`shrink-0 ${fuoriGusti ? "text-brand" : "text-text-muted"}`} />
      <span className="min-w-0 flex-1">
        <span className="block font-display text-sm font-semibold text-brand">Fuori dai miei gusti</span>
        <span className="block text-xs font-sans text-text-muted">Resta salvato, ma non guida i consigli</span>
      </span>
      <span aria-hidden className={`relative h-6 w-10 shrink-0 rounded-pill transition-colors ${fuoriGusti ? "bg-brand" : "bg-border"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${fuoriGusti ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  ) : null;

  // Mentre salva, Esc non chiude la finestra (l'eventuale errore resterebbe invisibile).
  useEffect(() => {
    if (!isPending) return;
    const block = (e: KeyboardEvent) => { if (e.key === "Escape") e.stopImmediatePropagation(); };
    window.addEventListener("keydown", block, true);
    return () => window.removeEventListener("keydown", block, true);
  }, [isPending]);

  const handleSave = () => {
    setError(false);
    if (nomeNonValido) return;
    startTransition(async () => {
      const supabase = await browserClient();
      // Tag scritto ma non ancora confermato (su iPhone il campo può restare attivo toccando Salva).
      const pending = normalizeNewTag(newTag);
      const allTags = pending ? withTag(selectedTags, pending) : selectedTags;
      const tags = allTags.length > 0 ? allTags : null;
      const noteValue = note.trim() || null;

      let savedUuid: string | undefined;
      // Nome ripulito (solo lettere, max 40); si scrive solo se cambiato, così senza la colonna il resto si salva.
      const consigliatoValue = campoNome.valido ? campoNome.nome : (initialConsigliatoDa ?? null);
      const daCambiato = mode === "edit" && consigliatoValue !== (initialConsigliatoDa ?? null);
      // Il lucchetto si scrive solo se cambiato (senza la colonna, migrazione 20261115f, il resto si salva lo stesso).
      const soloCambiato = mode === "edit" && soloPerMe !== initialSoloPerMe;
      // Idem per "Non contarlo nei miei gusti" (migrazione 20261118_fuori_gusti).
      const gustiCambiato = mode === "edit" && fuoriGusti !== initialFuoriGusti;

      if (mode === "edit") {
        const { error } = await supabase
          .from("saved_places")
          .update({ tags, note: noteValue, ...(daCambiato ? { consigliato_da: consigliatoValue } : {}), ...(soloCambiato ? { solo_per_me: soloPerMe } : {}), ...(gustiCambiato ? { fuori_gusti: fuoriGusti } : {}) })
          .eq("user_id", userId)
          // place.id qui e' gia' l'UUID (vista saved)
          .eq("place_id", place.id);
        if (error) { setError(true); return; }
      } else {
        // 1. crea/trova il locale in places via endpoint (ottiene UUID + salva rating/prezzo)
        const addRes = await fetch("/api/places/add", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            googlePlaceId: place.id,
            name: place.name,
            address: place.address ?? "",
            lat: place.lat,
            lng: place.lng,
            category: place.category,
            rating: place.rating,
            priceLevel: place.priceLevel,
            userRatingCount: reviewCount,
            firma: firmaPer(place.id),
          }),
        });
        if (!addRes.ok) { setError(true); return; }
        const addData = await addRes.json();
        const placeUuid: string = addData.place.id;
        savedUuid = placeUuid;

        // 2. collega in saved_places con l'UUID
        const { error } = await supabase
          .from("saved_places")
          .insert({ user_id: userId, place_id: placeUuid, tags, note: noteValue, ...(soloPerMe ? { solo_per_me: true } : {}) });
        if (error?.code === "23505") {
          // Era già salvato (la mappa non lo sapeva ancora): si aggiornano tag e nota scelti
          // qui, invece di mostrarli e perderli al prossimo caricamento.
          const { error: upErr } = await supabase
            .from("saved_places")
            .update({ tags, note: noteValue, ...(soloPerMe ? { solo_per_me: true } : {}) })
            .eq("user_id", userId)
            .eq("place_id", placeUuid);
          if (upErr) { setError(true); return; }
        } else if (error) { setError(true); return; }
      }

      onSaved(tags, noteValue, savedUuid, mode === "edit" ? consigliatoValue : undefined, soloPerMe, mode === "edit" ? fuoriGusti : undefined);
    });
  };

  if (sheetOn) {
    const visit = selectedTags.includes(VISIT_DONE) ? VISIT_DONE : selectedTags.includes(VISIT_WANT) ? VISIT_WANT : null;
    const setVisit = (v: VisitStatus) =>
      setSelectedTags((prev) => {
        const rest = prev.filter((t) => t !== VISIT_WANT && t !== VISIT_DONE);
        return visit === v ? rest : [v, ...rest];
      });
    return (
      // Sopra la barra in basso: la mappa è un contesto a parte e la barra resterebbe sopra il foglio.
      <div data-testid="salva-foglio" className="fixed inset-x-0 top-0 z-50 flex items-end justify-center bg-black/40" style={{ bottom: "var(--nav-height-mobile)" }} onClick={() => { if (!isPending) onCancel(); }}>
        <div
          role="dialog"
          aria-label={mode === "edit" ? `Modifica ${place.name}` : `Salva ${place.name}`}
          onClick={(e) => e.stopPropagation()}
          className="max-h-full w-full max-w-lg overflow-y-auto rounded-t-card bg-surface px-5 pb-3 pt-2 shadow-float"
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-pill bg-border" />
          <div className="flex items-center gap-3 border-b border-border pb-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-btn bg-accent-light text-2xl">
              <PlacePhoto photoRef={photoRef} alt="" width={500} className="h-full w-full object-cover" fallback={getCategoryEmoji(place.category, place.name, place.types)} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-sans text-text-muted">{mode === "edit" ? "Tra i tuoi salvati" : "Salva"}</span>
              <span className="block truncate font-title text-lg font-semibold text-brand">{place.name}</span>
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-1 rounded-pill bg-brand/5 p-1" role="group" aria-label="Stato">
            {([[VISIT_WANT, "📌 Da provare"], [VISIT_DONE, "✓ Ci sono stato"]] as const).map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={visit === v}
                onClick={() => setVisit(v)}
                className={`min-h-11 rounded-pill text-sm font-display font-semibold transition-colors ${visit === v ? "bg-white text-brand shadow-card" : "text-text-muted"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="mt-3 block">
            <span className="sr-only">Nota personale</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="✎ Scrivi una nota (solo per te)"
              rows={2}
              className="w-full resize-none rounded-card border border-border bg-white px-4 py-3 text-base font-sans text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </label>
          {consigliatoField("min-h-11 w-full rounded-pill border border-border bg-white px-4 text-base font-sans text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand")}
          {soloField()}
          {gustiField()}

          <p className="mb-2 mt-3 text-xs font-display font-semibold uppercase tracking-wider text-text-muted">I tuoi tag</p>
          <div className="flex flex-wrap gap-2">
            {tagOptions.filter((t) => t !== VISIT_WANT && t !== VISIT_DONE).map((tag) => (
              <button
                key={tag}
                type="button"
                aria-pressed={selectedTags.includes(tag)}
                onClick={() => toggleTag(tag)}
                className={`min-h-9 rounded-pill border px-3.5 text-sm font-display font-medium ${selectedTags.includes(tag) ? "border-brand bg-brand text-white" : "border-border bg-white text-text"}`}
              >
                {tag}
              </button>
            ))}
            {newTagControl("min-h-9 rounded-pill border border-dashed border-brand/50 px-3.5 text-sm font-display font-medium text-brand")}
          </div>

          {error && <p className="mt-3 text-sm text-error">Non sono riuscito a salvare. Controlla la connessione e riprova.</p>}

          <button
            type="button"
            onClick={handleSave}
            disabled={isPending}
            className="mt-5 min-h-12 w-full rounded-pill bg-brand text-base font-display font-semibold text-white active:scale-[0.99] disabled:opacity-60"
          >
            {isPending ? "Salvo…" : "Fatto"}
          </button>
          <button type="button" onClick={onCancel} disabled={isPending} className="mt-1 min-h-11 w-full text-sm font-display font-semibold text-text-muted disabled:opacity-60">
            Annulla
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-80 max-w-[90vw] rounded-card bg-surface p-5 shadow-float">
        <h2 className="mb-3 text-base font-display font-semibold text-text">
          {mode === "edit" ? "Modifica locale" : "Salva locale"}
        </h2>

        <p className="mb-2 text-xs font-sans text-text-muted">Tag</p>
        <div className="mb-4 flex flex-wrap gap-2">
          {tagOptions.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={selectedTags.includes(tag)}
              onClick={() => toggleTag(tag)}
              className={
                selectedTags.includes(tag)
                  ? "min-h-10 rounded-pill bg-brand px-3 py-1 text-xs font-display font-semibold text-white"
                  : "min-h-10 rounded-pill bg-accent-light px-3 py-1 text-xs font-display font-semibold text-accent hover:opacity-80"
              }
            >
              {tagLabel(tag)}
            </button>
          ))}
          {newTagControl("min-h-10 rounded-pill border border-dashed border-accent/60 px-3 py-1 text-xs font-display font-semibold text-accent")}
        </div>

        <p className="mb-1 text-xs font-sans text-text-muted">Nota personale</p>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Aggiungi una nota..."
          rows={3}
          className="w-full resize-none rounded-btn border border-border px-3 py-2 text-base font-sans focus:outline-none focus:ring-2 focus:ring-brand"
        />
        {consigliatoField("min-h-11 w-full rounded-btn border border-border px-3 text-base font-sans focus:outline-none focus:ring-2 focus:ring-brand")}
        {soloField()}
        {gustiField()}

        {error && (
          <p className="mt-1 text-sm text-error">
            Errore durante il salvataggio. Riprova.
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={isPending}
            className="min-h-11 flex-1 rounded-btn bg-brand px-3 py-2 text-sm font-display font-semibold text-white hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "..." : "Salva"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="min-h-11 flex-1 rounded-btn border border-border bg-surface px-3 py-2 text-sm font-display font-semibold text-text-muted hover:text-text disabled:opacity-60"
          >
            Annulla
          </button>
        </div>
      </div>
    </div>
  );
}

const OTHER_CITY = "Altre zone";
const CHIP_ON = "min-h-10 rounded-pill bg-brand px-3 py-1.5 text-xs font-display font-semibold text-white";
const CHIP_ACTIVE = "flex min-h-8 items-center gap-1 rounded-pill bg-brand px-2.5 text-xs font-display font-semibold text-white active:scale-95";
const CHIP_CITY = "min-h-10 rounded-pill border border-border bg-white px-3 py-1.5 text-xs font-display font-semibold text-brand hover:opacity-80";

// Salvati filtrati per tag, città e testo (nome, categoria, indirizzo, nota, tag). Il testo si
// capisce anche come frase (4.5): "quel giapponese che avevo salvato a Milano".
const savedText = testoSalvato;
function filterSaved(list: Place[], tag: string | null, city: string | null, query: string): Place[] {
  const q = query.trim().toLocaleLowerCase("it");
  const base = list.filter((p) => {
    // "Da provare" comprende i salvati senza stato (revisore 2/11): nessun terzo stato "Salvato".
    if (tag !== null && !hasStateOrTag(p.tags, tag)) return false;
    if (city !== null && (cityFromAddress(p.address) ?? OTHER_CITY) !== city) return false;
    return true;
  });
  // Stessa ricerca della lista (testo esatto più sinonimi, src/lib/cerca-salvati.ts): lista e mappa trovano gli stessi posti.
  return cercaSalvati(base, q, savedText, (p) => p.tags);
}

// Salvati che c'entrano con la frase scritta nella barra (voce 11d): basta una parola
// significativa (4+ lettere) in nome, tipo, indirizzo, nota o tag. Solo dati già nel telefono.
const STOP_WORDS = new Set(["dove", "posto", "locale", "locali", "vicino", "buono", "buona", "qualcosa", "stasera", "oggi", "questa", "questo", "sera", "tipo", "fare", "andare", "voglio", "cerco"]);
function savedMatches(list: Place[], query: string, max = 3): Place[] {
  const words = query.toLocaleLowerCase("it").split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  if (words.length === 0) return [];
  // Prima i salvati che rispondono a tutta la frase ("il giapponese di Milano"), poi quelli con più parole in comune.
  const whole = new Set(filtraSalvatiNaturale(list, query, savedText, (p) => p.tags).map((p) => p.id));
  const scored = list.map((p) => {
    const text = [p.name, categoryLabel(p.category, p.name), p.category, p.address, p.note, ...(p.tags ?? []).map(tagLabel)]
      .filter(Boolean).join(" ").toLocaleLowerCase("it");
    return { p, n: words.filter((w) => text.includes(w)).length + (whole.has(p.id) ? 100 : 0) };
  }).filter((x) => x.n > 0);
  return scored.sort((a, b) => b.n - a.n).slice(0, max).map((x) => x.p);
}

// "Per te" dai comportamenti (VISIONE.md): un risultato somiglia a un tuo salvato se è dello
// stesso tipo e della stessa fascia di prezzo (±1). Si sceglie il salvato più vicino. Solo
// un'indicazione sulla card: l'ordine resta quello della richiesta (mai sopra un posto più adatto).
// Solo salvati entro SIMILAR_MAX_METERS (14/10): prima un ristorante salvato a Milano finiva
// su quasi ogni "Ristorante" cercato a Roma, un'affermazione senza fondamento.
const SIMILAR_MAX_METERS = 15_000;
// "Sei vicino a un locale che volevi provare": entro ~10 minuti a piedi.
const NEARBY_SAVED_METERS = 800;
// Mappa dei salvati: zoom massimo a cui i segnalini si raggruppano (oltre, ognuno il suo, col nome).
const SALVATI_GRUPPI_FINO_A = 12;
// "Dai tuoi salvati" sopra i risultati: un salvato conta solo se è a meno di 20 km da dove si cerca.
const DAL_SALVATI_METERS = 20_000;
// Fin dove un salvato scelto per la ricerca allarga la mappa (oltre resta fuori dall'inquadratura).
const DAL_SALVATI_INQUADRA_METERS = 2_500;
// Il "Da provare" più vicino entro NEARBY_SAVED_METERS (null se nessuno).
function nearestWanted(places: Place[], here: { lat: number; lng: number }): { place: Place; meters: number } | null {
  return places
    .filter((p) => p.tags?.includes(VISIT_WANT))
    .map((p) => ({ place: p, meters: distanceMeters(here, p) }))
    .filter((x) => x.meters <= NEARBY_SAVED_METERS)
    .sort((a, b) => a.meters - b.meters)[0] ?? null;
}
// Terzo revisore 4/11: con solo tipo e prezzo quasi ogni trattoria "somigliava" a una trattoria salvata e
// "✨ Come un tuo salvato" stava su tutte le card, cioè non diceva niente. Ora resta solo sui SIMILI_MAX
// risultati più vicini a un tuo salvato (gli altri card restano senza).
const SIMILI_MAX = 2;
function similiInLista(places: Place[], saved: Place[]): globalThis.Map<string, string> {
  const tutti = places
    .map((p) => ({ id: p.id, m: similarSavedMatch(p, saved) }))
    .filter((x): x is { id: string; m: { name: string; d: number } } => x.m != null)
    .sort((a, b) => a.m.d - b.m.d)
    .slice(0, SIMILI_MAX);
  return new globalThis.Map(tutti.map((x) => [x.id, x.m.name]));
}
function similarSavedMatch(place: Place, saved: Place[]): { name: string; d: number } | null {
  const kind = categoryLabel(place.category);
  if (!kind) return null;
  let best: { name: string; d: number } | null = null;
  for (const s of saved) {
    if (s.name === place.name || categoryLabel(s.category) !== kind || s.tags?.includes(OPINION_DISLIKE) || s.fuoriGusti === true) continue;
    if (place.priceLevel != null && s.priceLevel != null && Math.abs(place.priceLevel - s.priceLevel) > 1) continue;
    const d = distanceMeters(s, place);
    if (d > SIMILAR_MAX_METERS) continue;
    if (!best || d < best.d) best = { name: s.name, d };
  }
  return best;
}

// Nome confrontabile ("Da Cesare al Casaletto" = "da cesare al casaletto"), senza accenti e punteggiatura.
function nomeChiave(nome: string): string {
  return nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

// "Altri come questo" (proposta 27): la frase di ricerca dai tratti veri del posto (tipo, punti forti
// e atmosfera scritti dall'AI dalle recensioni), "fuori dai soliti giri" così i posti di massa vanno in
// fondo (src/lib/mainstream.ts). Il tipo prima dal nome ("Trattoria da Lucia"), poi dal tipo Google.
// In ordine di precisione: "Bar Pizzeria Roma" è una pizzeria, non un bar.
const TIPI_DAL_NOME = ["trattoria", "osteria", "hosteria", "pizzeria", "enoteca", "vineria", "bistrot", "taverna", "locanda", "gelateria", "pasticceria", "panificio", "forno", "birreria", "cocktail bar", "wine bar", "sushi", "ramen", "pub", "caffè", "caffe", "bar"];
// Etichette che non reggono una frase di ricerca ("dolci fuori dai soliti giri").
const TIPO_PER_RICERCA: Record<string, string> = { Pesce: "ristorante di pesce", Dolci: "pasticceria", Dolciumi: "pasticceria", Colazione: "bar per colazione", "Da asporto": "ristorante", "Area food": "ristorante", "Succhi e centrifughe": "bar", "Bar e griglia": "ristorante", Diner: "ristorante" };
const CUCINE = new Set(["Giapponese", "Cinese", "Indiano", "Thailandese", "Messicano", "Greco", "Spagnolo", "Francese", "Americano", "Mediorientale", "Vegano", "Vegetariano", "Coreano", "Vietnamita", "Turco", "Libanese", "Brasiliano", "Peruviano", "Africano", "Asiatico"]);
// Aggettivi dei tag AI che non cambiano col genere ("trattoria tradizionale", "bar vivace").
const TAG_INVARIABILI = new Set(["tradizionale", "informale", "vivace"]);
// "Messi da parte" senza il posto di partenza di "Altri come questo" (nomi, non id).
function senzaNome<T extends Record<string, string[] | undefined>>(daParte: T | null, nome: string | null): T | null {
  if (!daParte || nome == null) return daParte;
  // "abbassati" contiene id (proposta 46, 21/11), non nomi: non si filtra qui.
  return Object.fromEntries(Object.entries(daParte).map(([k, v]) => [k, Array.isArray(v) && k !== "abbassati" ? v.filter((n) => nomeChiave(n) !== nome) : v])) as T;
}
// Salvato con 👍, o visitato senza 👎: la scheda offre "Altri come questo".
function piaciuto(tags: string[] | null | undefined): boolean {
  const t = tags ?? [];
  return t.includes(OPINION_LIKE) || (t.includes(VISIT_DONE) && !t.includes(OPINION_DISLIKE));
}
function queryAltriCome(v: { name: string; category: string | null; address: string | null; goFor: string[] | null; tags: string[] | null }): string {
  const nome = v.name.toLowerCase();
  const dalNome = TIPI_DAL_NOME.find((t) => new RegExp(`(^|[^\\p{L}])${t}($|[^\\p{L}])`, "u").test(nome));
  const label = tipoGoogleSconosciuto(v.category) ? null : categoryLabel(v.category);
  const tipo = dalNome
    ?? (!label ? "ristorante"
      : TIPO_PER_RICERCA[label] ?? (CUCINE.has(label) ? `ristorante ${label.toLowerCase()}` : label.toLowerCase()));
  const tag = (v.tags ?? []).find((t) => TAG_INVARIABILI.has(t));
  const forti = (v.goFor ?? []).filter((c) => c.length <= 20).slice(0, 2);
  const city = cityFromAddress(v.address);
  return [
    tipo,
    tag,
    forti.length > 0 ? `con ${forti.join(" e ")}` : null,
    "fuori dai soliti giri",
    city ? `a ${city}` : null,
  ].filter(Boolean).join(" ");
}

// Salvati non caricati: senza rete o con la pagina che cambia a metà richiesta ("Failed to fetch")
// è normale e non va segnalato come errore; il resto sì.
function logSavedError(error: { message?: string }) {
  if (/Failed to fetch|NetworkError|Load failed/i.test(error.message ?? "")) console.warn("Salvati non caricati (rete):", error.message);
  else console.error("Errore nel caricamento dei locali salvati:", error);
}

// Mappa più pulita (RIFERIMENTI-DESIGN: niente mappa affollata di punti non pertinenti):
// nasconde le etichette dei punti d'interesse Mapbox (hotel, chiese, negozi), restano strade e quartieri.
type MapStyleApi = MappaVernice & {
  getLayoutProperty: (id: string, k: string) => unknown;
  setLayoutProperty: (id: string, k: string, v: string) => void;
};
function hidePoiLabels(map: MapStyleApi) {
  try {
    for (const layer of map.getStyle()?.layers ?? []) {
      if (/poi-label|transit-label/.test(layer.id) && map.getLayoutProperty(layer.id, "visibility") !== "none") {
        map.setLayoutProperty(layer.id, "visibility", "none");
      }
    }
  } catch {
    // stile non pronto: resta com'è
  }
}

export type Place = {
  id: string;
  name: string;
  category: string | null;
  address: string | null;
  lat: number;
  lng: number;
  tags: string[] | null;
  note: string | null;
  // Solo nei salvati: quando è stato salvato (saved_places.created_at), per "aspettano da mesi" (proposta 40).
  savedAt?: string | null;
  rating: number | null;
  priceLevel: number | null;
  // Tutti i tipi Google (solo nei risultati di ricerca): scelgono l'emoji quando il tipo principale è
  // generico ("restaurant"). I salvati non li hanno: la loro emoji resta quella di sempre.
  types?: string[] | null;
  // Solo nei salvati (proposta 45): stato letto da Google quando il locale è passato da una ricerca o dalla scheda.
  businessStatus?: string | null;
  // Solo nei salvati (proposta 58): chi te l'ha consigliato (saved_places.consigliato_da), privato.
  consigliatoDa?: string | null;
  // Solo nei salvati (proposta 59): lucchetto "Solo per me" (saved_places.solo_per_me).
  soloPerMe?: boolean;
  // Solo nei salvati (proposta 66): "Non contarlo nei miei gusti" (saved_places.fuori_gusti).
  fuoriGusti?: boolean;
};

function SaveButton({
  placeId,
  googlePlaceId,
  userId,
  isSaved,
  onToggle,
  onSaveRequest,
  onLoginRequest,
}: {
  placeId: string;        // UUID canonico Supabase: usato per delete e onToggle
  googlePlaceId: string;  // ID Google: usato per il salvataggio (/api/places/add)
  userId: string | null;
  isSaved: boolean;
  onToggle: (placeId: string, saved: boolean) => void;
  onSaveRequest: (googlePlaceId: string) => void;
  onLoginRequest?: () => void;
}) {
  const tile = useVariant("scheda") === "b";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  const handleClick = () => {
    if (!userId) {
      if (onLoginRequest) onLoginRequest();
      else router.push("/login");
      return;
    }

    if (!isSaved) {
      onSaveRequest(googlePlaceId);
      return;
    }

    const conferma = window.confirm(
      "Vuoi rimuovere questo locale dai salvati? Perderai i tag e le note che hai aggiunto."
    );
    if (!conferma) return;

    setError(false);
    startTransition(async () => {
      const supabase = await browserClient();
      const { error } = await supabase
        .from("saved_places")
        .delete()
        .eq("user_id", userId)
        .eq("place_id", placeId);

      if (error) {
        setError(true);
        return;
      }
      onToggle(placeId, false);
    });
  };

  // Scheda B (stile Places): Salva è il terzo riquadro della barra azioni flottante.
  if (tile) {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        aria-label={error ? "Errore durante il salvataggio. Riprova." : undefined}
        className={`${ACTION_TILE} ${error ? "bg-error" : isSaved ? "bg-accent" : "bg-white/10"} disabled:opacity-60`}
      >
        <Bookmark size={18} aria-hidden fill={isSaved ? "currentColor" : "none"} />
        {isPending ? "..." : error ? "Riprova" : isSaved ? "Salvato" : "Salva"}
      </button>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className={
          isSaved
            ? "min-h-11 rounded-pill border border-accent bg-white px-4 text-sm font-display font-semibold text-accent hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
            : "min-h-11 rounded-pill bg-accent px-4 text-sm font-display font-semibold text-white hover:opacity-90 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
        }
      >
        {isPending ? "..." : isSaved ? "Salvato" : "Salva"}
      </button>
      {error && (
        <p className="mt-1 text-sm text-error">
          Errore durante il salvataggio. Riprova.
        </p>
      )}
    </div>
  );
}

type SearchResult = {
  id: string;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  category: string | null;
};


type AIFiltri = {
  categoria: string | null;
  parole_chiave: string[];
  vicino_a_me: boolean;
  zona?: string | null;
};

// Dati firmati dal server per chiedere i verdetti dopo la prima risposta.
type PendingSynthesis = { places: unknown[]; token: string; gruppi?: { places: unknown[]; token: string }[] };

// Cosa ha capito la ricerca: tipo, requisiti, "vicino a te" o la zona nominata.
function filtriParts(filtri: AIFiltri): string[] {
  const parts: string[] = [];
  if (filtri.categoria) parts.push(categoryLabel(filtri.categoria) as string);
  parts.push(...filtri.parole_chiave);
  if (filtri.vicino_a_me) parts.push("vicino a te");
  else if (filtri.zona) parts.push(`a ${filtri.zona}`);
  return parts;
}

// Pillola dei risultati (mockup A del 21/10): solo i requisiti ("rooftop · romantico"); il tipo solo se non ce ne sono.
function capitoBreve(filtri: AIFiltri): string[] {
  if (filtri.parole_chiave.length > 0) return filtri.parole_chiave.slice(0, 2);
  return filtri.categoria ? [categoryLabel(filtri.categoria) as string] : [];
}

function buildAISummary(filtri: AIFiltri): string {
  const parts = filtriParts(filtri);
  return "Ho cercato: " + (parts.length > 0 ? parts.join(" · ") : "qualsiasi locale");
}

// Dettaglio editoriale di un locale, tenuto a lato del marker leggero `Place`
// (Place resta minimale perché Supercluster ne renderizza a centinaia).
type VenueDetails = {
  userRatingCount: number | null;
  openNow: boolean | null;
  websiteUri: string | null;
  phone: string | null;
  selectedReviews: { text: string }[] | null;
  synthesis: string | null;
  tags: string[] | null;
  verdict: string | null;
  goFor: string[] | null;
  dontExpect: string[] | null;
  matchReason: string | null;
  // "Per te" della card dei risultati: solo dai gusti forniti all'AI (vedi haiku-synthesis).
  perTe?: string | null;
  // Requisiti della richiesta confermati dalle recensioni ("terrazza", "romantico"): "✓" sulla card.
  requisiti?: { r: string; prova: string }[] | null;
  // Proposta 91: cosa dicono del senza glutine le recensioni (solo per chi lo chiede o ha il gusto).
  glutine?: Glutine | null;
  photoRef?: string | null;
  photoAuthor?: string | null;
  editorialSummary?: string | null;
  orari?: Orari | null;
  // Proposta 67: da quante recensioni Google parla il verdetto e la data della più recente (ISO).
  recensioniN?: number | null;
  recensioneUltima?: string | null;
  // Proposta 97: con un giorno di festa nel filtro, "aperto" (orari delle feste di Google) o non ancora noti.
  festa?: { quando: string; aperta: boolean | null } | null;
};

const REFINEMENTS = ["+ economico", "+ con tavoli all'aperto", "+ aperto adesso", "+ poco turistico", "+ per un gruppo"];
const PANEL_EXAMPLES = ["Aperitivo con vista", "Pizza napoletana vera", "Cena tranquilla per due", "Brunch nel weekend"];

function AISearchPanel({
  onSubmit,
  isSearching,
  error,
  onClear,
  activeFiltri,
  activeCount,
  query,
  setQuery,
  recent = [],
  withInput = true,
}: {
  onSubmit: (q: string) => void;
  isSearching: boolean;
  error: string | null;
  onClear: () => void;
  activeFiltri: AIFiltri | null;
  activeCount: number | null;
  query: string;
  setQuery: (q: string) => void;
  recent?: string[];
  // Con la barra in alto il campo c'è già: il pannello mostra solo aggiunte rapide e riepilogo.
  withInput?: boolean;
}) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onSubmit(query.trim());
  };

  return (
    <div className="rounded-card bg-surface p-3 shadow-float">
      {withInput && <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cosa cerchi?"
          enterKeyHint="search"
          autoFocus={query === ""}
          className="min-h-11 flex-1 min-w-0 rounded-btn border border-border bg-white px-3 text-base font-sans text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand"
        />
        <button
          type="submit"
          disabled={isSearching}
          className="min-h-11 shrink-0 rounded-btn bg-brand px-4 text-sm font-display font-semibold text-white hover:opacity-90 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isSearching ? "..." : "Cerca"}
        </button>
        {activeFiltri !== null && (
          <button
            type="button"
            onClick={() => { setQuery(""); onClear(); }}
            aria-label="Azzera ricerca AI"
            className="shrink-0 rounded-btn px-2 text-lg font-bold text-text-muted hover:text-text"
          >
            ✕
          </button>
        )}
      </form>}

      {isSearching && (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-text-muted">
          <span className="inline-block h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-border border-t-brand" />
          Sto cercando…
        </p>
      )}

      {error && <p className="mt-2 text-sm text-error">{error}</p>}

      {/* Aggiunte rapide: con una ricerca attiva affinano la frase, altrimenti sono esempi. */}
      {!isSearching && (
        <div className={`-mx-3 flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none] ${withInput ? "mt-2" : ""}`} data-testid="aggiunte-rapide">
          {(activeFiltri !== null ? REFINEMENTS : [...recent.map((r) => `↻ ${r}`), ...PANEL_EXAMPLES].slice(0, 6)).map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                const next = activeFiltri !== null ? `${query.trim()} ${chip.replace(/^\+ /, "")}` : chip.replace(/^↻ /, "");
                setQuery(next);
                onSubmit(next);
              }}
              className="min-h-9 shrink-0 rounded-pill border border-border bg-white px-3 text-xs font-display font-medium text-text active:scale-95"
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      {activeFiltri !== null && !isSearching && (
        <p className="mt-2 text-sm font-sans text-text-muted">
          {buildAISummary(activeFiltri)}
          {activeCount !== null && (
            <span className="ml-1 text-text-muted">
              · {activeCount} {activeCount === 1 ? "locale trovato" : "locali trovati"}
            </span>
          )}
        </p>
      )}
    </div>
  );
}

type ViewMode = "all" | "saved";

// Ricerche di esempio del primo accesso (titolo + seconda riga per le schede della variante B).
type Esempio = { query: string; title: string; sub: string; momenti: Momento[] };
// Uguali nelle due città: colazione, pranzo veloce, cocktail e vino.
const ESEMPI_COMUNI: Esempio[] = [
  { query: "Colazione buona qui vicino", title: "Colazione buona", sub: "qui vicino", momenti: ["colazione"] },
  { query: "Caffè di specialità qui vicino", title: "Caffè di specialità", sub: "qui vicino", momenti: ["colazione", "pomeriggio"] },
  { query: "Brunch con calma qui vicino", title: "Brunch con calma", sub: "qui vicino", momenti: ["colazione"] },
  { query: "Merenda con torte fatte in casa", title: "Merenda buona", sub: "torte fatte in casa", momenti: ["pomeriggio"] },
  { query: "Gelato artigianale qui vicino", title: "Gelato artigianale", sub: "qui vicino", momenti: ["pomeriggio", "dopocena"] },
  { query: "Pranzo veloce e buono, non catena", title: "Pranzo veloce", sub: "buono, non catena", momenti: ["pranzo"] },
  { query: "Pizza al taglio croccante qui vicino", title: "Pizza al taglio", sub: "croccante, qui vicino", momenti: ["pranzo"] },
  { query: "Cucina dal mondo autentica in un posto piccolo", title: "Cucina dal mondo", sub: "autentica, posto piccolo", momenti: ["pranzo", "cena"] },
  { query: "Cocktail bar elegante per un appuntamento", title: "Cocktail bar elegante", sub: "per un appuntamento", momenti: ["aperitivo", "cena", "dopocena"] },
  { query: "Vino naturale e taglieri", title: "Vino naturale", sub: "e taglieri", momenti: ["aperitivo", "dopocena"] },
];
// Revisore 7/11 (sera): niente "Rooftop romantico" a mezzanotte.
// Revisore 7/11: "Colazione buona" a pranzo e cocktail alle 8 stonavano: ogni esempio ha le sue ore.
const WELCOME_EXAMPLES: Esempio[] = [
  { query: "Rooftop romantico per due a Roma", title: "Rooftop romantico", sub: "per due a Roma", momenti: ["aperitivo", "cena"] },
  { query: "Trattoria autentica non turistica a Trastevere", title: "Trattoria autentica", sub: "non turistica a Trastevere", momenti: ["pranzo", "cena"] },
  ...ESEMPI_COMUNI,
];
// Con la mappa su Milano (VISIONE: si parte da Roma e Milano) gli esempi parlano di Milano.
const WELCOME_EXAMPLES_MILANO: Esempio[] = [
  { query: "Rooftop romantico per due a Milano", title: "Rooftop romantico", sub: "per due a Milano", momenti: ["aperitivo", "cena"] },
  { query: "Trattoria milanese autentica non turistica a Porta Romana", title: "Trattoria milanese", sub: "vera, a Porta Romana", momenti: ["pranzo", "cena"] },
  ...ESEMPI_COMUNI,
];

// Parole che non bastano a dire che due idee sono la stessa ("qui vicino", "buono", "per stasera").
const PAROLE_VUOTE = new Set(["qui", "vicino", "buono", "buona", "buoni", "stasera", "stamattina", "serata", "bene", "fatto", "fatta", "posto", "locale", "iniziare"]);
const paroleChiave = (t: string) => t.toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= 4 && !PAROLE_VUOTE.has(w)).map((w) => SINONIMI[w] ?? w.slice(0, 6));
// Stessa idea con parole diverse (secondo revisore 7/11: "Aperitivo con vista" in cima e "Rooftop romantico" nella fila).
const SINONIMI: Record<string, string> = { wine: "vino", rooftop: "vista", terrazza: "vista", aperto: "vista", "all'aperto": "vista", panoramica: "vista", panorama: "vista" };

// Pannello "Ti suggeriamo": gruppi brevi (Adesso · Per te · Recenti · Prova a chiedere), una riga per idea.
// hideTitle (revisore 1/11: tre intestazioni per sei righe): il gruppo resta per i lettori di schermo, l'elenco è unico.
function IdeaGroup({ title, action, children, hideTitle = false }: { title: string; action?: React.ReactNode; children: React.ReactNode; hideTitle?: boolean }) {
  return (
    <section aria-label={title} className="mt-1 first-of-type:mt-0">
      {hideTitle ? null : (
        <div className="flex min-h-8 items-center justify-between px-2">
          <p className="text-xs font-display font-semibold uppercase tracking-wide text-text-muted">{title}</p>
          {action}
        </div>
      )}
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}

function IdeaRow({ emoji, title, sub, label, onClick, href, testId }: { emoji: string; title: string; sub?: string; label?: string; onClick?: () => void; href?: string; testId?: string }) {
  const inner = (
    <>
      <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg text-base">{emoji}</span>
      <span className="min-w-0 flex-1">
        {/* Una riga sola (revisore del 2/11, r4): con i titoli su due righe il pannello copriva metà schermo. */}
        <span className="block truncate text-[15px] font-sans font-medium leading-tight text-text">{title}</span>
        {sub && <span className="block truncate text-xs font-sans text-text-muted">{sub}</span>}
      </span>
      <ChevronRight size={16} aria-hidden className="shrink-0 text-text-muted" />
    </>
  );
  const cls = "flex min-h-12 w-full items-center gap-3 rounded-btn px-2 py-1.5 text-left active:bg-brand-light";
  return (
    <li>
      {href ? (
        <Link href={href} data-testid={testId} aria-label={label} className={cls}>{inner}</Link>
      ) : (
        <button type="button" data-testid={testId} aria-label={label} onClick={onClick} className={cls}>{inner}</button>
      )}
    </li>
  );
}

// Recenti, Sorprendimi ed esempi in UNA fila che scorre (revisore del 2/11, r4: la fila era tagliata a destra e
// sembrava rotta). Pillole più piccole, così se ne leggono due intere e l'inizio della terza, sotto una sfumatura
// chiara che dice "scorri".
function IdeaChips({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section data-testid="idee-fila" aria-label={title} className="mt-1">
      <div className="flex min-h-8 items-center justify-between px-2">
        <p className="text-xs font-display font-semibold uppercase tracking-wide text-text-muted">{title}</p>
        {action}
      </div>
      <div className="relative -mx-2">
        <div className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{children}</div>
        <span aria-hidden data-testid="idee-fila-sfumatura" className="pointer-events-none absolute inset-y-0 right-0 w-10 rounded-r-card bg-gradient-to-l from-surface to-transparent" />
      </div>
    </section>
  );
}

const CHIP = "flex min-h-11 max-w-[13rem] shrink-0 items-center rounded-pill border border-border bg-white px-3 text-[13.5px] font-sans text-text active:scale-95";

function IdeaChip({ text, label, onClick, testId }: { text: string; label?: string; onClick: () => void; testId?: string }) {
  return (
    <button type="button" data-testid={testId} aria-label={label} onClick={onClick} className={CHIP}>
      <span className="truncate">{text}</span>
    </button>
  );
}

export default function MapView({
  places: initialPlaces,
  userId,
}: {
  places: Place[];
  userId: string | null;
}) {
  // Tetto mensile Mapbox (src/lib/mapbox-tetto.ts): la mappa si apre solo col via libera.
  const mapboxStato = useAperturaMapbox();
  const [places, setPlaces] = useState<Place[]>(initialPlaces);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [view, setView] = useState<ViewMode>("all");
  const [savedPlaces, setSavedPlaces] = useState<Place[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);
  // Salvati letti almeno una volta (il salvataggio rimandato dopo il login aspetta questo).
  const [savedLoaded, setSavedLoaded] = useState(false);
  const [savedIdsLoaded, setSavedIdsLoaded] = useState(false);
  // Verdetti dei salvati (place_synthesis, per UUID): restano anche quando una ricerca
  // sostituisce venueDetails.
  const savedSynthRef = useRef<Record<string, VenueDetails>>({});
  // Proposta 78: verdetti già pagati dei locali del catalogo (place_synthesis), tenuti anche dopo una ricerca nuova
  // (revisore 22/11: venivano cancellati e il simile si apriva senza verdetto).
  const catalogoSynthRef = useRef<Record<string, VenueDetails>>({});
  const [viewState, setViewState] = useState({ longitude: 12.4964, latitude: 41.9028, zoom: 11 });
  // Misure della mappa a schermo, per tenere i nomi dei segnalini dentro il bordo (vedi latiEtichette).
  const [mapBox, setMapBox] = useState<{ w: number; h: number } | null>(null);
  const mapRef = useRef(null);
  const [pendingSavePlaceId, setPendingSavePlaceId] = useState<string | null>(null);
  // Proposta 129: rilegge i Salvati dopo aver passato nel conto i posti tenuti da parte.
  const [savedReload, setSavedReload] = useState(0);
  const [toastAltri, setToastAltri] = useState(0);
  // Stato scelto in scheda prima di aprire Salva ("Da provare" / "Ci sono stato"); vuoto dal segnalibro.
  const [pendingSaveTags, setPendingSaveTags] = useState<string[]>([]);
  // Salvato da aprire appena arrivano i salvati (link dal profilo: /mappa?salvato=UUID).
  const openSavedRef = useRef<string | null>(null);
  // "Tu e un amico" (proposta 110): /mappa?salvato=UUID&prenota=2 apre la scheda con il foglio Prenota per 2 persone.
  // Proposta 136 «I tuoi piano B»: anche &giorno=AAAA-MM-GG&ora=HH:MM, il foglio parte con il tavolo che era pieno altrove.
  const openBookRef = useRef<{ people: number; date: string | null; time: string | null } | null>(null);
  // Dal reel appena salvato (/mappa?come=UUID, proposta 35): "Altri come questo" appena i salvati
  // e i loro verdetti sono letti (servono tipo, punti forti e atmosfera del posto).
  const comeRef = useRef<string | null>(null);
  const [synthSalvatiLetti, setSynthSalvatiLetti] = useState(false);
  const [pendingEditPlace, setPendingEditPlace] = useState<Place | null>(null);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  // Salvati (voce 8): ricerca per testo e filtro per città ricavata dall'indirizzo.
  const [savedQuery, setSavedQuery] = useState("");
  const savedFitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeCity, setActiveCity] = useState<string | null>(null);
  // "I miei salvati" in una riga (Lorenzo 16/10, "il dono della sintesi"): stato, città, raccolte e
  // ordine stanno nel foglio "Filtri"; sullo schermo restano solo la ricerca e i filtri accesi.
  const [savedSheetOpen, setSavedSheetOpen] = useState(false);
  // Il foglio Filtri dei salvati si chiude anche con Esc (terzo revisore 4/11), come le opzioni della ricerca.
  useEffect(() => {
    if (!savedSheetOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSavedSheetOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [savedSheetOpen]);
  const [savedNearest, setSavedNearest] = useState(false);
  // Salvati come lista (mockup C, PR #87; src/components/salvati-lista.tsx); true = la mappa di prima.
  const [salvatiMappa, setSalvatiMappa] = useState(false);
  // Ordine della lista dei salvati portato sulla mappa (revisore 3/11, quinto): le card seguono la lista
  // invece di essere riordinate dal carosello.
  const [ordineLista, setOrdineLista] = useState<string[] | null>(null);
  // Zona dei salvati inquadrata sulla mappa (revisore 2/11): nome della città, per accendere il suo chip.
  const [zonaMappa, setZonaMappa] = useState<string | null>(null);
  // Città scelta dalla persona (Lorenzo 5/11): una sola scelta per lista e mappa dei salvati. Nella lista filtra le
  // righe; un tocco su una pillola della mappa (o sulla città nel foglio Filtri) la cambia. null = tutte.
  // Le zone scelte da sole (zonaMappa all'apertura della mappa) non la toccano.
  const [zonaScelta, setZonaScelta] = useState<string | null>(null);
  // Suggerimento "Per te" nella card iniziale, dai gusti indicati nell'onboarding.
  const [tasteSuggestion, setTasteSuggestion] = useState<string | null>(null);
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    browserClient()
      .then((supabase) => supabase
        .from("profiles")
        .select("cuisines, occasions, atmospheres, price_range")
        .eq("id", userId)
        .maybeSingle())
      .then(({ data }) => {
        if (!alive || !data) return;
        setTasteSuggestion(tasteQuery({
          cuisines: (data.cuisines as string[] | null) ?? [],
          occasions: (data.occasions as string[] | null) ?? [],
          atmospheres: (data.atmospheres as string[] | null) ?? [],
          priceRange: (data.price_range as string | null) ?? null,
        }));
      });
    return () => { alive = false; };
  }, [userId]);
  // Card al centro del carosello B: il suo pin è evidenziato sulla mappa.
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [aiSearch, setAiSearch] = useState<{ risultati: Place[]; filtri: AIFiltri | null; id?: number; query?: string; simileA?: string; daParte?: { turistici: string[]; fuori_tema: string[]; fuori_zona?: string[]; gusti?: string[]; per_te?: string[]; budget?: string[]; abbassati?: string[] } | null; fuoriTema?: string[]; tolti?: string[] } | null>(null);
  // Ultima ricerca letta dalle risposte che arrivano dopo (consiglio): aggiornata a ogni cambio.
  const aiSearchRef = useRef(aiSearch);
  useEffect(() => { aiSearchRef.current = aiSearch; }, [aiSearch]);
  // true mentre arriva il secondo tempo della ricerca (verdetti, esclusioni).
  const [loadingVerdicts, setLoadingVerdicts] = useState(false);
  const searchSeq = useRef(0);
  // Filtri rapidi della lista: valgono anche per i pin sulla mappa.
  const [quickFilters, setQuickFilters] = useState<Set<QuickFilter>>(new Set());
  // true quando l'utente sposta la mappa a mano dopo una ricerca → "Cerca in quest'area".
  const [movedSinceSearch, setMovedSinceSearch] = useState(false);
  // Mappa calda (area 4e, 3/11) per tutti: la chiara con colori caldi (src/lib/mappa-calda.ts).
  // ?mappa=chiara torna alla grigia del 17/10, ?mappa=standard a quella colorata; la scelta resta sul telefono.
  const mapVariant = useSyncExternalStore(
    () => () => {},
    () => {
      const v = new URLSearchParams(window.location.search).get("mappa");
      try {
        if (v === "calda" || v === "chiara" || v === "standard") window.localStorage.setItem("mapetite.mappa", v);
        return window.localStorage.getItem("mapetite.mappa") ?? "calda";
      } catch {
        return v ?? "calda";
      }
    },
    () => "calda",
  );
  // Variante grafica della lista risultati (voce 5): scelta di Lorenzo 11/10 = B
  // (carosello). ?lista=a riporta la variante A finché non la si rimuove.
  const listVariant = useSyncExternalStore(
    () => () => {},
    () => (new URLSearchParams(window.location.search).get("lista") === "a" ? "a" : "b"),
    () => "b" as const,
  );
  // Lista nuova (Lorenzo 18/10, variante B "Carosello scuro": card a foto piena, pillola "N posti",
  // pin con la foto). ?lista=b-vecchia torna alla lista di prima e se lo ricorda; ?lista=b la riaccende.
  const listNew = useSyncExternalStore(
    () => () => {},
    () => {
      const q = new URLSearchParams(window.location.search).get("lista");
      if (q === "b-vecchia") return false;
      if (q === "b") return true;
      try {
        return window.localStorage.getItem("mapetite.lista") !== "b-vecchia";
      } catch {
        return true;
      }
    },
    () => true,
  );
  // La scelta fatta con ?lista= resta per le visite dopo (scritta qui, non durante il disegno).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("lista");
    try {
      if (q === "b-vecchia") window.localStorage.setItem("mapetite.lista", q);
      else if (q === "b") window.localStorage.removeItem("mapetite.lista");
    } catch {
      // storage non disponibile: vale solo il parametro
    }
  }, []);
  // Posto della pillola "N posti" sotto la barra (la lista nuova ci disegna dentro).
  const [pillSlot, setPillSlot] = useState<HTMLDivElement | null>(null);
  // Prenota un'alternativa aperta (proposta CEO 20/10): la scheda del nuovo locale si apre con il foglio
  // Prenota già aperto e gli stessi giorno, ora e persone.
  const [pendingBooking, setPendingBooking] = useState<{ placeId: string; details: BookingDetails } | null>(null);
  // Suggerimento legato all'ora del telefono: solo sul client (sul server l'ora non è quella dell'utente).
  const momentHour = useSyncExternalStore(
    () => () => {},
    () => new Date().getHours(),
    () => null,
  );
  // Meteo per il suggerimento (piano 2.3): una volta, al centro iniziale della mappa.
  const [weather, setWeather] = useState<Weather | null>(null);
  const firstView = useRef(viewState);
  useEffect(() => {
    let alive = true;
    const at = readLastView() ?? { lat: firstView.current.latitude, lng: firstView.current.longitude };
    void fetchWeather(at.lat, at.lng).then((w) => { if (alive) setWeather(w); });
    return () => { alive = false; };
  }, []);
  const momentExample = momentHour == null ? null : momentSuggestion(new Date(), weather, cityNear(viewState.latitude, viewState.longitude));
  // Testo della ricerca AI: vive qui perché il pannello si smonta alla chiusura.
  const [aiQuery, setAiQuery] = useState("");
  // Barra in uso (cursore dentro): la frase si scrive nel campo; fuori, con i risultati, si legge intera su 2 righe.
  const [barFocus, setBarFocus] = useState(false);
  const [aiSearching, setAiSearching] = useState(false);
  // "Dai tuoi salvati" accanto alla ricerca nel mondo (proposta 33 dalla home): l'AI sceglie fino a 3
  // salvati per la stessa frase, in parallelo alla ricerca. `ticket` = numero della ricerca.
  const [dalSalvati, setDalSalvati] = useState<{ ticket: number; at: { lat: number; lng: number }; scelti: { id: string; perche: string }[] } | null>(null);
  const salvatiRicercaOn = useBeta("salvati-ricerca");
  // "Ti porterei da…" (richiesta 5 del 5/11): dopo i verdetti, per una frase da chat, un posto della lista
  // scelto dall'AI con il perché (src/lib/consiglio.ts). `ticket` = numero della ricerca.
  const [consiglio, setConsiglio] = useState<{ ticket: number; id: string; perche: string } | null>(null);
  // Numero della ricerca per cui il consiglio è in arrivo: la frase sopra le card lo dice e tiene già la sua altezza.
  const [consiglioAtteso, setConsiglioAtteso] = useState<number | null>(null);
  // Ricerca per cui un consiglio è stato chiesto: se poi non arriva, la frase tiene la stessa altezza (revisore 6/11: salto di 28 px).
  const [consiglioChiesto, setConsiglioChiesto] = useState<number | null>(null);
  // Ultima ricerca per cui si è già chiesto ai salvati: la domanda parte una volta sola per ricerca.
  const chiestoPer = useRef<number | null>(null);
  // Ricerca riaperta dalla memoria del telefono (ricarica, Indietro): anche "Dai tuoi salvati" torna da lì (revisore 8/11).
  const daMemoriaPer = useRef<number | null>(null);
  // Ultima ricerca a parole nel mondo (runAISearch): "Sorprendimi" e i filtri non chiedono ai salvati.
  const ricercaMondo = useRef<number | null>(null);
  // Schermata di benvenuto: sparisce alla prima interazione.
  const recentOn = useBeta("recenti");
  const shareOn = useBeta("condividi");
  // "🎲 Scegli tu" tra i salvati (?beta=sorprendimi, spento di default).
  const pickOn = useOptIn("sorprendimi");
  // 🎤 nella barra (?beta=voce, spento di default).
  const voiceOn = useOptIn("voce");
  const savedPinsOn = useOptIn("pin-salvati");
  // Risposta "come un articolo" (?beta=articolo, spenta di default).
  const articleOn = useOptIn("articolo");
  // "Ti porterei qui" (?beta=consiglio, spento di default): bocciato due volte dai revisori il 6/11 (8,0 e 8,0),
  // per regola non va a tutti finché un revisore nuovo non lo porta ad almeno 8,5.
  const consiglioOn = useOptIn("consiglio");
  // Campo "Chiedi all'AI" + pulsante "Filtri" sempre visibili in cima alla mappa (scelta di Lorenzo 11/10).
  // ?beta=-barra riporta l'icona ✨ di prima.
  const barOn = useBeta("barra");
  const barInputRef = useRef<HTMLInputElement>(null);
  const [articleOpen, setArticleOpen] = useState(false);
  const recentSearches = useSyncExternalStore(
    subscribeRecent,
    () => (recentOn ? JSON.stringify(loadRecentSearches()) : "[]"),
    () => "[]",
  );
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);
  // Variante del primo accesso: sul server non è nota (sta nel telefono), quindi la card
  // compare solo dopo l'avvio sul telefono, senza mostrare per un attimo quella sbagliata.
  const homeVariant = useSyncExternalStore(
    () => () => {},
    () => (document.documentElement.dataset.home === "b" ? "b" : "a"),
    () => null,
  );
  // "Fatti suggerire" dai salvati (VISIONE.md): il tipo di posto che salvi di più, nella città dove
  // ne hai di più, cercato "poco conosciuto" (così i locali di massa vanno in fondo). Una ricerca
  // parte solo se la tocchi.
  const savedSuggestion = useMemo(() => {
    // Proposta 66: i posti "Non contarlo nei miei gusti" non suggeriscono niente (revisore 18/11).
    const liked = savedPlaces.filter((p) => !p.tags?.includes(OPINION_DISLIKE) && p.fuoriGusti !== true);
    if (liked.length < 3) return null;
    const top = (values: (string | null)[]) => {
      const counts = new globalThis.Map<string, number>();
      for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
      return [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
    };
    // Tipo e città insieme (prima erano scelti separatamente: "Sushi a Roma" anche con tutti i sushi a
    // Milano). Testo senza accordi sbagliati ("Pizzeria … poco conosciuti"): "fuori dai soliti giri"
    // fa scattare lo stesso la regola dei locali di massa (src/lib/mainstream.ts).
    const pair = top(liked.map((p) => {
      const k = categoryLabel(p.category);
      const c = cityFromAddress(p.address);
      return k && c ? `${k}\u0000${c}` : null;
    }));
    if (!pair || pair[1] < 2) return null;
    const [kind, city] = pair[0].split("\u0000");
    return { label: `${kind} a ${city}, fuori dai soliti giri`, query: `${kind} fuori dai soliti giri a ${city}` };
  }, [savedPlaces]);

  // Una sola barra (Lorenzo, 12/10: "abbiamo due barre per la ricerca, occupiamo solo spazio"):
  // i suggerimenti di testo stanno sotto la barra in alto e la card in basso sparisce.
  // ?beta=-suggerimenti riporta la card di prima.
  const chipsOn = useBeta("suggerimenti") && barOn && homeVariant === "a";
  const welcomeHidden = welcomeDismissed || chipsOn;
  // Pannello "Ti suggeriamo": si apre con "Idee" o toccando la barra vuota.
  const [ideasOpen, setIdeasOpen] = useState(false);
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null);
  const [searchOrigin, setSearchOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [geoState, setGeoState] = useState<"idle" | "loading" | "denied" | "unavailable">("idle");
  // Centro del raggio dei Filtri (piano 2.1): il cerchio sulla mappa parte da qui.
  const [radiusCenter, setRadiusCenter] = useState<{ lat: number; lng: number } | null>(null);
  // Frase scelta da "Vicino a me, aperto adesso": la riusa "Cerca in quest'area".
  const filterQueryRef = useRef<string | undefined>(undefined);
  const [aiError, setAiError] = useState<string | null>(null);
  const [venueDetailsGrezzi, setVenueDetails] = useState<Record<string, VenueDetails>>({});
  // Proposta 91, terza versione: un solo filtro sul glutine per ogni testo dell'AI (lista, carosello, scheda, Salvati).
  // Con ?beta=celiaco le frasi su glutine e celiaci senza ✓ confermato non si vedono da nessuna parte.
  const celiacoAcceso = useOptIn("celiaco");
  const venueDetails = useMemo(() => pulisciGlutineTutti(venueDetailsGrezzi, celiacoAcceso), [venueDetailsGrezzi, celiacoAcceso]);
  // Locali del cluster su cui si è tappato: se valorizzato, la lista mostra
  // solo questi invece di displayedPlaces.
  const [clusterPlaces, setClusterPlaces] = useState<Place[] | null>(null);
  // Feedback della ricerca filtrata sul ramo "world" (fetch a /api/search).
  const [filterLoading, setFilterLoading] = useState(false);
  const [filterError, setFilterError] = useState<string | null>(null);
  // googlePlaceId -> uuid Supabase. Il client conosce i locali per id Google;
  // Supabase li conosce per UUID. Questa mappa e' il ponte.
  const [placeUuids, setPlaceUuids] = useState<Record<string, string>>({});
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);

  // Lista attiva: risultati AI, oppure i salvati (eventualmente per tag).
  // È un dato, non una visibilità — ma è anche la risposta a "c'è qualcosa
  // da mostrare in lista?", quindi va calcolata PRIMA del dispatch.
  const displayedPlaces =
    aiSearch !== null
      ? aiSearch.risultati
      : view === "all"
        ? []
        : filterSaved(savedPlaces, activeTag, activeCity, savedQuery);

  // --- Overlay: autorità unica sulla visibilità dei pannelli ---
  // Un solo pannello visibile alla volta. Il dispatch è avvolto in una
  // funzione che inietta il contesto (c'è una lista da mostrare?) di cui il
  // reducer ha bisogno per decidere dove tornare su CLOSE.
  const [overlay, dispatchRaw] = useReducer(
    (state: Overlay, wrapped: { action: OverlayAction; ctx: { hasResults: boolean } }): Overlay =>
      overlayReducer(state, wrapped.action, wrapped.ctx),
    { kind: "none" } as Overlay,
  );
  const ideasShown = ideasOpen && chipsOn && view === "all" && aiSearch === null && !aiSearching && overlay.kind === "none" && aiQuery.trim() === "";
  const dispatch = (action: OverlayAction) =>
    dispatchRaw({ action, ctx: { hasResults: displayedPlaces.length > 0 } });

  // Carosello B aperto: il pin della card al centro (di default la prima) è evidenziato.
  const carouselOpen = overlay.kind === "list" && listVariant === "b";
  // Ordine delle card come le vede l'utente (dopo filtri rapidi e "Più vicini"), riportato dal carosello.
  const [carouselOrder, setCarouselOrder] = useState<string[]>([]);
  const focusId = !carouselOpen
    ? null
    : focusedId && carouselOrder.includes(focusedId)
      ? focusedId
      : carouselOrder[0] ?? null;

  // Il locale selezionato si deriva dall'overlay: cercato per id nella lista
  // attiva (con fallback su places/savedPlaces), mai duplicato in uno state.
  // Id del locale aperto, letto da loadVerdicts (che vive in una closure vecchia).
  // Card già viste in questa ricerca (state al centro del carosello almeno una volta, la prima compresa):
  // quando arrivano i verdetti il loro posto non cambia più (giro del 1/11, correzione 8: a 8 s la prima
  // card era una, a 20 s un'altra, sotto il dito). Si riordinano solo quelle non ancora viste.
  const seenIdsRef = useRef<{ search: number | null; ids: Set<string> }>({ search: null, ids: new Set() });
  useEffect(() => {
    if (aiSearch == null) return;
    const id = aiSearch.id ?? null;
    if (seenIdsRef.current.search !== id) seenIdsRef.current = { search: id, ids: new Set() };
    if (focusId && aiSearch.risultati.some((p) => p.id === focusId)) seenIdsRef.current.ids.add(focusId);
  }, [aiSearch, focusId]);
  const openVenueIdRef = useRef<string | null>(null);
  useEffect(() => { openVenueIdRef.current = overlay.kind === "venue" ? overlay.placeId : null; }, [overlay]);

  // Tasto "indietro" del telefono (Android, app installata, swipe su iPhone): con la scheda di un
  // locale aperta la chiude e torna alla lista, invece di uscire dalla mappa e perdere la ricerca.
  // Stesso schema dell'articolo: una voce nella cronologia quando la scheda si apre, tolta quando
  // si chiude dall'interfaccia. Lo stato di Next resta (si copia history.state).
  const venueOpen = overlay.kind === "venue";
  const venueInHistory = useRef(false);
  const dispatchRef = useRef(dispatch);
  useEffect(() => { dispatchRef.current = dispatch; });
  useEffect(() => {
    if (venueOpen && !venueInHistory.current) {
      window.history.pushState({ ...(window.history.state ?? {}), scheda: true }, "");
      venueInHistory.current = true;
    } else if (!venueOpen && venueInHistory.current) {
      venueInHistory.current = false;
      if (window.history.state?.scheda) window.history.back();
    }
  }, [venueOpen]);
  useEffect(() => {
    // Pagina ricaricata con la scheda o l'articolo aperti: quelle voci non valgono più (i pannelli
    // ripartono chiusi); senza toglierle, il prossimo "indietro" uscirebbe dalla mappa.
    const st = window.history.state;
    if (st?.scheda || st?.articolo) {
      const rest = { ...st };
      delete rest.scheda;
      delete rest.articolo;
      window.history.replaceState(rest, "");
    }
    const onPop = () => {
      if (venueInHistory.current && !window.history.state?.scheda) {
        venueInHistory.current = false;
        dispatchRef.current({ type: "CLOSE" });
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Vista della mappa prima di aprire un locale dal carosello (lo zoom passa a 17): chiusa la
  // scheda si torna lì, invece di restare su un solo pin senza più vedere gli altri risultati.
  const viewBeforeVenue = useRef<{ latitude: number; longitude: number; zoom: number } | null>(null);
  const selected = useMemo<Place | null>(() => {
    if (overlay.kind !== "venue") return null;
    const id = overlay.placeId;
    const base =
      places.find((p) => p.id === id) ??
      displayedPlaces.find((p) => p.id === id) ??
      savedPlaces.find((p) => p.id === id) ??
      null;
    if (!base) return null;
    // I salvati sono indicizzati per UUID Supabase, i risultati di ricerca per
    // Place ID Google: cerco con entrambi, così note e tag compaiono sempre.
    const uuid = placeUuids[id];
    const savedVersion = savedPlaces.find((p) => p.id === id || (uuid != null && p.id === uuid));
    // Giro del 1/11: l'elenco generale (page.tsx) non ha voto né prezzo; quelli del salvato sì. Prima la scheda
    // di Hostaria Del Moro (4,5 in archivio) mostrava solo "250 m".
    return savedVersion
      ? { ...base, tags: savedVersion.tags, note: savedVersion.note, consigliatoDa: savedVersion.consigliatoDa ?? null, rating: base.rating ?? savedVersion.rating, priceLevel: base.priceLevel ?? savedVersion.priceLevel }
      : base;
  }, [overlay, places, displayedPlaces, savedPlaces, placeUuids]);
  // Proposta 48 "Perché ti piacerà": il legame con i salvati che ti sono piaciuti (stesso tipo, poi prezzo e zona).
  // Zero chiamate: solo i salvati già in memoria. L'id del salvato (UUID) serve a non citare il posto stesso.
  const percheSelezionato = useMemo(() => {
    if (!selected || savedPlaces.length === 0) return null;
    return percheTiPiacera({ ...selected, id: placeUuids[selected.id] ?? selected.id }, savedPlaces, etichettaNota, nomeLeggibile);
  }, [selected, savedPlaces, placeUuids]);
  // Scheda aperta: la barra dell'app si nasconde (globals.css, html[data-scheda-aperta]).
  const schedaAperta = selected != null;
  useEffect(() => {
    if (!schedaAperta) return;
    document.documentElement.dataset.schedaAperta = "1";
    return () => { delete document.documentElement.dataset.schedaAperta; };
  }, [schedaAperta]);
  const hadSelected = useRef(false);
  useEffect(() => {
    if (selected) { hadSelected.current = true; return; }
    if (!hadSelected.current) return;
    hadSelected.current = false;
    const v = viewBeforeVenue.current;
    viewBeforeVenue.current = null;
    // Solo se si torna ai risultati (la ricerca è ancora lì): con ✕ sul pannello la vista resta.
    if (!v || !carouselOpen) return;
    const map = (mapRef.current as { getMap?: () => { flyTo: (opts: { center: [number, number]; zoom: number; duration?: number }) => void } } | null)?.getMap?.();
    map?.flyTo({ center: [v.longitude, v.latitude], zoom: v.zoom, duration: 600 });
  }, [selected, carouselOpen]);

  const savedFiltered = activeTag !== null || activeCity !== null || savedQuery.trim() !== "";
  const savedControlsOn = view === "saved" && userId != null && savedPlaces.length > 0;
  // Lista dei salvati a tutto schermo: sopra la mappa finché non si tocca "Vedi sulla mappa".
  const salvatiListaOn = savedControlsOn && aiSearch === null && clusterPlaces === null && !salvatiMappa;
  // Mappa dei salvati (revisore 2/11): un solo campo in alto, "Cerca nei salvati", al posto di "Chiedi all'AI"
  // più "Cerca in N salvati"; sotto, le zone (Roma, Milano…) quando i salvati sono in più città.
  const salvatiMappaOn = savedControlsOn && !salvatiListaOn && aiSearch === null;
  const zoneSalvati = salvatiMappaOn ? zoneDeiSalvati(displayedPlaces) : [];
  // Proposta 121 (6/12): "＋ Amici" sulla mappa dei Salvati, i posti degli amici che non hai accanto ai tuoi.
  // Letti al primo ingresso nella mappa dei Salvati; la pillola compare solo se ce n'è almeno uno.
  const postiAmici = usePostiAmici(salvatiMappaOn);
  const [amiciAccesi, setAmiciAccesi] = useState(false);
  const [amicoScelto, setAmicoScelto] = useState<string | null>(null);
  // Con il filtro "Ci sono stato" / "Da provare" acceso, degli amici si vedono solo i posti nello stesso stato.
  const amiciNuovi = useMemo(() => {
    const miei = new Set(savedPlaces.map((p) => p.id));
    return (postiAmici ?? []).filter((p) => {
      if (miei.has(p.id)) return false;
      const provato = p.chi.some((c) => c.provato);
      if (activeTag === "Già visitato") return provato;
      if (activeTag === "Da provare") return !provato;
      return true;
    });
  }, [postiAmici, savedPlaces, activeTag]);
  const amiciN = amiciNuovi.length;
  const amiciOn = salvatiMappaOn && amiciAccesi && amiciN > 0;
  const cardAmico = salvatiMappaOn && amiciAccesi ? (postiAmici ?? []).find((p) => p.id === amicoScelto) ?? null : null;
  // Aperta la scheda di un tuo posto, la card dell'amico si chiude (revisore 6/12: chiusa la scheda, ricompariva
  // sopra il carosello dei tuoi posti).
  const [schedaPrima, setSchedaPrima] = useState<string | null>(null);
  if ((selected?.id ?? null) !== schedaPrima) {
    setSchedaPrima(selected?.id ?? null);
    if (selected && amicoScelto) setAmicoScelto(null);
  }
  const chiudiCardAmico = useCallback(() => setAmicoScelto(null), []);
  // Le card seguono l'ordine della lista solo sulla mappa dei salvati, senza ricerca né gruppo aperto.
  const ordineListaOn = salvatiMappaOn && clusterPlaces === null && ordineLista != null;
  // Proposta 46 (21/11): nella lista di un gruppo di segnalini "dopo i primi 3" non vale (ordine diverso): niente frase.
  const setAsideLista = useMemo(
    () => (aiSearch?.daParte ? (clusterPlaces === null ? aiSearch.daParte : { ...aiSearch.daParte, abbassati: [] }) : null),
    [aiSearch?.daParte, clusterPlaces],
  );
  // I posti non presenti nella lista (es. trovati dopo con la ricerca) vanno in fondo, nel loro ordine.
  const posLista = ordineListaOn && ordineLista ? new globalThis.Map(ordineLista.map((id, i) => [id, i])) : null;
  const salvatiOrdinati = posLista
    ? [...displayedPlaces].sort((a, b) => (posLista.get(a.id) ?? 1e9) - (posLista.get(b.id) ?? 1e9))
    : displayedPlaces;
  // Area 4 (4/11): la pillola della città accesa ("Roma 12") filtra davvero. Prima spostava solo la mappa e le
  // card restavano di tutte le città: sembrava un filtro ma non filtrava. Ora card e mappa sono della stessa zona.
  const zonaAccesa = zoneSalvati.length > 1 && clusterPlaces === null ? zoneSalvati.find((z) => z.nome === zonaMappa) ?? null : null;
  const salvatiInOrdine = zonaAccesa
    ? (() => { const ids = new Set(zonaAccesa.posti.map((p) => p.id)); return salvatiOrdinati.filter((p) => ids.has(p.id)); })()
    : salvatiOrdinati;
  // Filtri accesi nei salvati (il testo cercato si vede già nella casella): il numero sul pulsante.
  const savedNearestOn = savedNearest && userPos != null;
  // Giro 4/11: con "Più vicini" acceso si accende la città dove sei (a Milano con Roma accesa le card restavano di Roma).
  const zonaVicina = savedNearestOn && userPos && zoneSalvati.length > 1
    ? [...zoneSalvati].sort((a, b) => Math.min(...a.posti.map((p) => distanceMeters(userPos, p))) - Math.min(...b.posti.map((p) => distanceMeters(userPos, p))))[0]?.nome ?? null
    : null;
  // Aggiornata durante il disegno (schema di React "stato che segue una prop"), non in un effetto.
  const [zonaVicinaVista, setZonaVicinaVista] = useState<string | null>(null);
  if (zonaVicina !== zonaVicinaVista) {
    setZonaVicinaVista(zonaVicina);
    if (zonaVicina) setZonaMappa(zonaVicina);
  }
  // La mappa va sulla città accesa da "Più vicini" (terzo revisore 4/11: cambiavano solo pillola e card).
  useEffect(() => {
    const z = zonaVicinaVista ? zoneSalvati.find((x) => x.nome === zonaVicinaVista) : null;
    if (z && userPos) fitToPlaces(z.posti.filter((p) => distanceMeters(userPos, p) < 50_000).slice(0, 8).concat(z.posti.slice(0, 1)), 170, 0, [userPos], true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo quando "Più vicini" cambia città
  }, [zonaVicinaVista]);
  // Revisore 5/11: "Più vicini" con un'altra città accesa (sei a Milano, guardi Roma) ordinava per distanza da
  // Milano (primo il posto più a nord di Roma). Lì si ordina dal centro dei salvati della città accesa.
  const origineSalvati = zonaAccesa && userPos && zonaAccesa.posti.length > 0 && zonaAccesa.posti.every((p) => distanceMeters(userPos, p) > 50_000)
    ? (() => { const m = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; }; return { lat: m(zonaAccesa.posti.map((p) => p.lat)), lng: m(zonaAccesa.posti.map((p) => p.lng)) }; })()
    : userPos;
  const savedActiveCount = (activeTag !== null ? 1 : 0) + (activeCity !== null ? 1 : 0) + (savedNearestOn ? 1 : 0)
    + (aiSearch?.filtri != null ? countActive(filters) : 0);

  // Città dei salvati, la più frequente per prima; null = indirizzo senza città.
  const availableCities = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of savedPlaces) {
      const c = cityFromAddress(p.address) ?? OTHER_CITY;
      counts[c] = (counts[c] ?? 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => (a[0] === OTHER_CITY ? 1 : b[0] === OTHER_CITY ? -1 : b[1] - a[1]))
      .map(([city, count]) => ({ city, count }));
  }, [savedPlaces]);

  const availableTags = useMemo(() => {
    const seen = new Set<string>();
    for (const p of savedPlaces) {
      if (p.tags) for (const t of p.tags) seen.add(t);
    }
    return Array.from(seen);
  }, [savedPlaces]);
  // Foglio "Filtri" dei salvati: cosa mostra e come si accendono i filtri.
  const sheetShown = filterSaved(savedPlaces, activeTag, activeCity, savedQuery);
  const countTag = (t: string) => savedPlaces.filter((p) => hasStateOrTag(p.tags, t)).length;
  // Revisore 3/11: 👍/👎 sono giudizi, non raccolte (la lista li esclude già).
  const sheetCollections = sortTags(availableTags).filter((t) => !isStateTag(t));
  const pickTag = (t: string | null) => { setActiveTag(t); clearAiSearch(); setClusterPlaces(null); setFilterError(null); };
  const sheetChip = (on: boolean) => `shrink-0 ${on ? CHIP_ON : CHIP_CITY}`;
  const sheetSection = "mt-4 mb-1.5 text-xs font-display font-semibold uppercase tracking-wide text-text-muted";

  // Risolve l'identita' canonica Supabase di un locale, qualunque id abbia il client.
  const resolveUuid = (id: string): string | null => {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (isUuid) return id;
    return placeUuids[id] ?? null;
  };

  // Salvati scelti per questa ricerca: senza doppioni con i risultati (lì c'è già "📌 Salvato") e solo
  // vicino a dove si cerca (entro DAL_SALVATI_METERS da un risultato):
  // "trattoria autentica" con la mappa su Roma non deve proporre la trattoria salvata a Milano.
  const dalSalvatiVisti: { place: Place; perche: string }[] = (() => {
    if (!dalSalvati || aiSearch?.id !== dalSalvati.ticket || view !== "all" || clusterPlaces !== null) return [];
    const inLista = new Set(aiSearch.risultati.map((p) => resolveUuid(p.id)).filter(Boolean));
    // Senza risultati non si sa dove si cerca davvero ("a Milano" con la mappa su Roma): nessuna riga.
    const centri = aiSearch.risultati;
    return dalSalvati.scelti.flatMap((s) => {
      const place = savedPlaces.find((p) => p.id === s.id);
      if (!place || inLista.has(place.id)) return [];
      // Ponte id Google → UUID non ancora pronto: stesso nome a due passi = stesso locale.
      const nome = place.name.toLocaleLowerCase("it");
      if (aiSearch.risultati.some((r) => r.name.toLocaleLowerCase("it") === nome && distanceMeters(r, place) < 200)) return [];
      if (!centri.some((c) => distanceMeters(c, place) <= DAL_SALVATI_METERS)) return [];
      return [{ place, perche: s.perche }];
    });
  })();


  // "Dai tuoi salvati": dalla riga sopra le card o dal suo segnalino sulla mappa, si apre la scheda.
  const apriDaiSalvati = (place: Place, da: "riga" | "pin") => {
    trackFeature("dai_tuoi_salvati", { da });
    viewBeforeVenue.current = { latitude: viewState.latitude, longitude: viewState.longitude, zoom: viewState.zoom };
    dispatch({ type: "OPEN_VENUE", placeId: place.id });
    const map = (mapRef.current as { getMap?: () => { flyTo: (opts: { center: [number, number]; zoom: number }) => void } } | null)?.getMap?.();
    if (map) map.flyTo({ center: [place.lng, place.lat], zoom: Math.max(viewState.zoom, 16) });
  };

  // Un locale e' salvato se il suo UUID canonico e' in savedIds.
  // Senza accesso, i posti tenuti da parte (proposta 129) si mostrano salvati: segnalibro pieno.
  const daParteRaw = useSyncExternalStore(iscrivitiDaParte, daParteGrezzi, () => "[]");
  const daParteIds = useMemo(() => {
    if (userId) return new Set<string>();
    let raw: unknown = [];
    try { raw = JSON.parse(daParteRaw); } catch { /* dati rovinati */ }
    return new Set(pulisciDaParte(raw, Date.now()).map((v) => v.place.id));
  }, [daParteRaw, userId]);
  const isPlaceSaved = (id: string): boolean => {
    if (!userId && daParteIds.has(id)) return true;
    const uuid = resolveUuid(id);
    return uuid != null && savedIds.has(uuid);
  };

  // Proposta 78 "Potrebbe piacerti anche": 2–4 posti simili sotto la scheda, solo da dati già qui (zero Google, zero AI).
  // Fonti: (1) gli altri risultati della ricerca, (2) i locali del catalogo Mapetite vicini che hanno già un verdetto
  // (place_synthesis, letto da Supabase). Mai un salvato (quindi mai un 👎), mai un posto già aperto in questa visita.
  const [apertiScheda, setApertiScheda] = useState<string[]>([]);
  // Aggiornato durante il render (stato derivato, come raccomanda React), non in un effetto.
  if (selected && !apertiScheda.includes(selected.id)) setApertiScheda([...apertiScheda, selected.id]);
  // Catalogo: si legge una volta per locale vicino e simile; solo chi ha un verdetto entra tra i candidati.
  const catalogoLetto = useRef(new Set<string>());
  const [catalogoConVerdetto, setCatalogoConVerdetto] = useState<Set<string>>(() => new Set());
  // Minore della 78: prezzo e stato dei posti del catalogo, già nella tabella places (nessuna chiamata Google).
  const [catalogoInfo, setCatalogoInfo] = useState<Record<string, { priceLevel: number | null; businessStatus: string | null }>>({});
  const tipiAmati = useMemo(() => new Set(savedPlaces
    .filter((p) => p.tags?.includes(MI_E_PIACIUTO) && !p.tags?.includes(OPINION_DISLIKE) && p.fuoriGusti !== true)
    .map((p) => tipoSimile(p, etichettaNota))
    .filter((t): t is string => t != null)), [savedPlaces]);
  useEffect(() => {
    if (!selected || selected.businessStatus === "CLOSED_PERMANENTLY") return;
    const t = tipoSimile(selected, etichettaNota);
    const daLeggere = places.filter((p) => !catalogoLetto.current.has(p.id) && p.id !== selected.id
      && Math.abs(p.lat - selected.lat) < 0.03 && Math.abs(p.lng - selected.lng) < 0.04
      && (t ? tipoSimile(p, etichettaNota) === t : p.category != null && p.category === selected.category)).slice(0, 40);
    if (daLeggere.length === 0) return;
    for (const p of daLeggere) catalogoLetto.current.add(p.id);
    void (async () => {
      try {
        const supabase = await browserClient();
        const { data: righe } = await supabase.from("places")
          .select("id, google_place_id, price_level, business_status, business_status_at").in("id", daLeggere.map((p) => p.id));
        const perGoogle: Record<string, string> = {};
        const info: Record<string, { priceLevel: number | null; businessStatus: string | null }> = {};
        for (const r of righe ?? []) {
          if (typeof r.google_place_id !== "string" || !r.google_place_id) continue;
          const stato = statoCatalogo(r.business_status as string | null, r.business_status_at as string | null);
          // Chiuso per sempre (o da poco chiuso per ora): non diventa un simile, e il suo verdetto non si legge.
          if (stato === "CLOSED_PERMANENTLY" || stato === "CLOSED_TEMPORARILY") continue;
          perGoogle[r.google_place_id] = r.id as string;
          info[r.id as string] = { priceLevel: typeof r.price_level === "number" ? r.price_level : null, businessStatus: stato };
        }
        const google = Object.keys(perGoogle);
        if (google.length === 0) return;
        const { data: synth } = await supabase.from("place_synthesis")
          .select("place_id, synthesis, tags, verdict, go_for, dont_expect").in("place_id", google);
        const det: Record<string, VenueDetails> = {};
        for (const row of synth ?? []) {
          const uuid = perGoogle[row.place_id as string];
          if (!uuid || typeof row.verdict !== "string" || !row.verdict.trim()) continue;
          det[uuid] = {
            userRatingCount: null, openNow: null, websiteUri: null, phone: null, selectedReviews: null,
            synthesis: (row.synthesis as string | null) ?? null, tags: (row.tags as string[] | null) ?? null,
            verdict: row.verdict, goFor: (row.go_for as string[] | null) ?? null, dontExpect: (row.dont_expect as string[] | null) ?? null,
            matchReason: null,
          };
        }
        const uuids = Object.keys(det);
        if (uuids.length === 0) return;
        // Il verdetto già pagato resta: aprendo il simile la scheda lo mostra subito, senza chiedere a Google.
        catalogoSynthRef.current = { ...catalogoSynthRef.current, ...det };
        setVenueDetails((prev) => ({ ...Object.fromEntries(uuids.map((u) => [u, det[u]])), ...prev }));
        setPlaceUuids((prev) => ({ ...Object.fromEntries(Object.entries(perGoogle).filter(([, u]) => det[u])), ...prev }));
        setCatalogoInfo((prev) => ({ ...prev, ...Object.fromEntries(uuids.map((u) => [u, info[u]])) }));
        setCatalogoConVerdetto((prev) => new Set([...prev, ...uuids]));
      } catch {
        // Senza rete: restano solo i risultati della ricerca.
      }
    })();
  }, [selected?.id, places]); // eslint-disable-line react-hooks/exhaustive-deps -- una lettura per locale aperto
  const simili = useMemo(() => {
    if (!selected) return [];
    const target: CandidatoSimile = { ...selected, userRatingCount: venueDetails[selected.id]?.userRatingCount ?? null };
    const daRicerca: CandidatoSimile[] = aiSearch !== null ? displayedPlaces.map((p) => ({
      ...p, userRatingCount: venueDetails[p.id]?.userRatingCount ?? null, photoRef: venueDetails[p.id]?.photoRef ?? null,
    })) : [];
    const giaInRicerca = new Set(daRicerca.map((p) => placeUuids[p.id]).filter(Boolean));
    const daCatalogo: CandidatoSimile[] = places
      .filter((p) => catalogoConVerdetto.has(p.id) && venueDetails[p.id]?.verdict && !giaInRicerca.has(p.id))
      .map((p) => ({ ...p, priceLevel: catalogoInfo[p.id]?.priceLevel ?? p.priceLevel ?? null, businessStatus: p.id in catalogoInfo ? catalogoInfo[p.id].businessStatus : p.businessStatus ?? null }));
    const selUuid = resolveUuid(selected.id);
    return similiA(target, [...daRicerca, ...daCatalogo], {
      etichetta: etichettaNota,
      escludi: (p) => isPlaceSaved(p.id) || apertiScheda.includes(p.id) || (selUuid != null && resolveUuid(p.id) === selUuid),
      tipiAmati,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- isPlaceSaved/resolveUuid dipendono da savedIds e placeUuids
  }, [selected, aiSearch, displayedPlaces, venueDetails, places, catalogoConVerdetto, catalogoInfo, placeUuids, apertiScheda, tipiAmati, savedPlaces]);

  // Segnale "apri_scheda" (una volta per locale aperto): vedi src/lib/track.ts.
  const trackedVenue = useRef<string | null>(null);
  useEffect(() => {
    if (!selected || trackedVenue.current === selected.id) return;
    trackedVenue.current = selected.id;
    track("apri_scheda", { id: resolveUuid(selected.id) ?? selected.id, lat: selected.lat, lng: selected.lng }, { fonte: view === "saved" ? "salvati" : aiSearch ? "ricerca" : "mappa" });
    // «Li hai guardati» (proposta 127): un posto aperto e non salvato resta 7 giorni nel telefono, per la home.
    if (view !== "saved" && !isPlaceSaved(selected.id)) {
      ricordaVisto({ id: selected.id, name: selected.name, category: selected.category, address: selected.address, lat: selected.lat, lng: selected.lng, rating: selected.rating, priceLevel: selected.priceLevel, verdict: venueDetails[selected.id]?.verdict ?? null, photoRef: venueDetails[selected.id]?.photoRef ?? null, photoAuthor: venueDetails[selected.id]?.photoAuthor ?? null, phone: venueDetails[selected.id]?.phone ?? null, websiteUri: venueDetails[selected.id]?.websiteUri ?? null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo quando cambia il locale aperto
  }, [selected?.id]);
  // Il verdetto arriva spesso dopo l'apertura: lo si aggiunge alla memoria; appena il posto è salvato, esce.
  const dettAperto = selected ? venueDetails[selected.id] : undefined;
  const apertoSalvato = selected ? isPlaceSaved(selected.id) : false;
  useEffect(() => {
    if (!selected) return;
    if (apertoSalvato) togliVisto(selected.id);
    else if (dettAperto) dettagliVisto(selected.id, { verdict: dettAperto.verdict, photoRef: dettAperto.photoRef, photoAuthor: dettAperto.photoAuthor, phone: dettAperto.phone, websiteUri: dettAperto.websiteUri });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- contano solo i dettagli e lo stato di salvato
  }, [selected?.id, dettAperto, apertoSalvato]);

  // Salvataggio in un tocco (voce 11f): il segnalibro salva subito come "📌 Da provare"
  // e mostra in basso "Salvato · Aggiungi nota". Se qualcosa va storto si apre la finestra di sempre.
  const [savedToast, setSavedToast] = useState<Place | null>(null);
  // "📌 A 300 m c'è X, che volevi provare" (come Mapstr, ma senza notifiche): quando l'utente tocca
  // "La mia posizione" e un suo "Da provare" è a due passi. Ritrova il locale nel momento giusto.
  const [nearbySaved, setNearbySaved] = useState<{ place: Place; meters: number } | null>(null);
  const nearbyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Proposta 68: il ricordo del salvato che riaffiora ("«per il compleanno di Sara» · marzo"). Nota e consiglio
  // sono già in memoria; il reel collegato si legge solo se servono (una lettura, solo i propri).
  const [ricordoVicino, setRicordoVicino] = useState<{ id: string; testo: string } | null>(null);
  const leggiRicordo = (place: Place): Promise<void> => {
    const base = { savedAt: place.savedAt ?? null, note: place.note ?? null, consigliatoDa: place.consigliatoDa ?? null };
    const subito = ricordoSalvato(base);
    if (subito || !userId) { setRicordoVicino(subito ? { id: place.id, testo: subito } : null); return Promise.resolve(); }
    setRicordoVicino(null);
    return browserClient()
      .then((client) => client.from("contenuti_locali").select("fonte, url").eq("user_id", userId).eq("place_id", place.id).order("created_at", { ascending: true }).limit(1))
      .then(({ data, error }) => {
        const reel = !error && Array.isArray(data) && data[0] ? (data[0] as { fonte: string; url: string }) : null;
        const testo = reel ? ricordoSalvato({ ...base, reel }) : null;
        if (testo) setRicordoVicino({ id: place.id, testo });
      }, () => {});
  };
  const showNearby = (near: { place: Place; meters: number } | null, daSolo = false) => {
    if (!near) return;
    // Giro del 1/11: l'avviso tornava a ogni apertura e copriva il fondo dello schermo. Da solo
    // (all'apertura) una volta al giorno per posto; dal tasto "La mia posizione" sempre.
    if (daSolo) {
      const chiave = `mapetite.vicino.${near.place.id}`;
      const oggi = new Date().toDateString();
      try { if (localStorage.getItem(chiave) === oggi) return; localStorage.setItem(chiave, oggi); } catch { /* storage non disponibile */ }
    }
    // Revisore 18/11: l'avviso aspetta il ricordo (al massimo 0,6 s), così non cresce dopo essere comparso.
    const pronto = leggiRicordo(near.place);
    void Promise.race([pronto, new Promise((ok) => setTimeout(ok, 600))]).then(() => setNearbySaved(near));
    if (nearbyTimer.current) clearTimeout(nearbyTimer.current);
    nearbyTimer.current = setTimeout(() => setNearbySaved(null), 9000);
  };
  // All'apertura con la posizione già permessa (VISIONE: "ritrovarlo nel momento giusto"): se sei
  // vicino a un posto che volevi provare, la mappa te lo dice da sola. Una volta per apertura,
  // solo sulla mappa libera (non sopra una ricerca o una scheda).
  const tuttiEsempi = cityNear(viewState.latitude, viewState.longitude) === "Milano" ? WELCOME_EXAMPLES_MILANO : WELCOME_EXAMPLES;
  // Revisore 7/11 (due giri): solo gli esempi della fascia oraria di Roma (niente "Colazione buona" a mezzanotte)
  // e mai uno che ripete l'idea del momento in cima al pannello ("Pranzo in trattoria" e "Trattoria autentica").
  const momentoOra = momentHour == null ? null : momentoDi(new Date()).momento;
  const giaInCima = new Set(momentExample ? paroleChiave(titoloMomento(momentExample)) : []);
  const welcomeExamples = momentoOra == null ? tuttiEsempi : tuttiEsempi.filter((ex) => ex.momenti.includes(momentoOra) && !paroleChiave(ex.query).some((w) => giaInCima.has(w)));
  // Pannello Idee (revisore del 2/11, r4): 3 righe al massimo; Sorprendimi va nella fila quando la riga è di un'idea tua.
  const recentiIdee = recentOn ? (JSON.parse(recentSearches) as string[]).slice(0, 3) : [];
  const sorprendimiInFila = !!(tasteSuggestion || savedSuggestion);
  const sorprendimiHref = `/sorprendimi?da=mappa&lat=${viewState.latitude.toFixed(4)}&lng=${viewState.longitude.toFixed(4)}`;
  const nearbyChecked = useRef(false);
  useEffect(() => {
    if (nearbyChecked.current || !userPos || savedPlaces.length === 0) return;
    nearbyChecked.current = true;
    if (aiSearch !== null) return;
    const near = nearestWanted(savedPlaces, userPos);
    if (near) setTimeout(() => showNearby(near, true), 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- showNearby cambia a ogni disegno; basta la prima posizione
  }, [userPos, savedPlaces]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Senza accesso (proposta 129, «Tienilo da parte»): il locale resta su questo telefono e passa da solo nei salvati
  // dopo l'accesso (src/lib/da-parte.ts); l'avviso in alto con «Non perderlo» lo mostra il layout. Niente salto al login.
  const askLoginToSave = (place: Place, tags: string[] = [VISIT_WANT]) => {
    // Ritoccare un posto già tenuto da parte non lo ritiene di nuovo (revisore 9/12): si va a entrare.
    if (daParteIds.has(place.id) && !tags.includes(VISIT_DONE)) { window.location.href = loginDaParteUrl(daParteIds.size, place.name); return; }
    if (!rememberPendingSave(place, tags)) window.location.href = loginToSaveUrl(place.name);
  };
  // Proposta 61 (revisore 16/11 sera): posto già nel database ma non salvato (id UUID, niente salvataggio rapido):
  // "✓ Ci sono stato" dalla sezione recensioni lo salva da lì; la mappa lo sa subito (barra, segnalino, scheda).
  useEffect(() => {
    const su = (e: Event) => {
      const id = (e as CustomEvent<{ placeId?: string }>).detail?.placeId;
      if (!id || !selected || (resolveUuid(selected.id) ?? selected.id) !== id) return;
      setSavedIds((prev) => new Set(prev).add(id));
      setSavedPlaces((prev) => {
        const era = prev.find((p) => p.id === id);
        const tags = [...(era?.tags ?? []).filter((t) => t !== VISIT_WANT && t !== VISIT_DONE), VISIT_DONE];
        return [...prev.filter((p) => p.id !== id), { ...(era ?? selected), id, tags, note: era?.note ?? null }];
      });
    };
    window.addEventListener("mapetite:visitato", su);
    return () => window.removeEventListener("mapetite:visitato", su);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  // true se il posto è (o era già) nei salvati: serve a «Tienilo da parte» per non perdere quelli falliti.
  const quickSave = async (place: Place, tags: string[] = [VISIT_WANT], daRecupero = false): Promise<boolean> => {
    if (!userId) { askLoginToSave(place, tags); return false; }
    if (isPlaceSaved(place.id)) { dispatch({ type: "OPEN_VENUE", placeId: place.id }); return true; }
    try {
      const addRes = await fetch("/api/places/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          googlePlaceId: place.id, name: place.name, address: place.address ?? "",
          lat: place.lat, lng: place.lng, category: place.category, rating: place.rating, priceLevel: place.priceLevel,
          userRatingCount: venueDetails[place.id]?.userRatingCount ?? null,
          firma: firmaPer(place.id),
        }),
      });
      if (!addRes.ok) throw new Error("add");
      const uuid: string = (await addRes.json()).place.id;
      const { error } = await (await browserClient()).from("saved_places").insert({ user_id: userId, place_id: uuid, tags, note: null });
      if (error && error.code !== "23505") throw new Error("insert");
      // Anche se era già salvato (23505): per chi guarda è un salvataggio riuscito, come in profilo-posti.
      segnalaSalvato();
      setPlaceUuids((prev) => ({ ...prev, [place.id]: uuid }));
      setSavedIds((prev) => new Set(prev).add(uuid));
      const saved = { ...place, id: uuid, tags, note: null };
      setSavedPlaces((prev) => [...prev.filter((p) => p.id !== uuid), saved]);
      setSavedToast(saved);
      track("salva", { id: uuid, lat: place.lat, lng: place.lng }, { fonte: "segnalibro", stato: tags.includes(VISIT_DONE) ? VISIT_DONE : VISIT_WANT });
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setSavedToast(null), 5000);
      return true;
    } catch {
      // Dal recupero dopo l'accesso (proposta 129) il posto torna sul telefono: niente finestra di riprova
      // che si aprirebbe da sola alla prossima ricerca con quel posto (revisore 9/12).
      if (!daRecupero) { setPendingSaveTags(tags); setPendingSavePlaceId(place.id); }
      return false;
    }
  };

  // Rientro dopo l'accesso: salva il locale toccato prima di entrare e lo mostra sulla mappa.
  // Aspetta i salvati: se il locale c'era già, si apre la sua scheda invece di rifarlo da zero.
  useEffect(() => {
    if (!userId || !savedLoaded || !savedIdsLoaded) return;
    // Proposta 129: tutti i posti tenuti da parte (fino a 20). L'ultimo tenuto (il primo della lista) passa dalla mappa,
    // con segnalino e conferma; gli altri si salvano insieme e la lista dei Salvati si rilegge.
    const lista = prendiDaParte();
    if (lista.length === 0) return;
    const [primo, ...altri] = lista;
    setTimeout(async () => {
      const place = { ...primo.place, tags: null, note: null } as Place;
      // In fila (prima quello in vista, poi gli altri, poi la rilettura): una rilettura a metà toglierebbe il primo.
      let rileggi = false;
      const falliti = [];
      if (UUID_DA_PARTE.test(place.id)) { const r = await salvaDaParte(userId, [primo]); rileggi = r.fatti > 0; falliti.push(...r.falliti); }
      else {
        setViewState((v) => ({ ...v, latitude: place.lat, longitude: place.lng, zoom: Math.max(v.zoom, 15) }));
        if (!(await quickSave(place, primo.tags, true))) falliti.push(primo);
      }
      if (altri.length > 0) {
        const r = await salvaDaParte(userId, altri);
        rileggi = r.fatti > 0 || rileggi; falliti.push(...r.falliti);
        // Revisore 9/12: «Salvato · Rooftop Tre e altri 2», non solo il primo.
        if (r.fatti > 0) { setToastAltri(r.fatti); setTimeout(() => setToastAltri(0), 6000); }
      }
      // Revisore 9/12: quelli non passati (rete, errore) tornano sul telefono e si riprovano dopo, mai persi in silenzio.
      rimettiDaParte(falliti);
      // Anche sulla mappa si dice che qualcosa non è passato (l'avviso è quello del layout).
      if (falliti.length > 0) window.dispatchEvent(new CustomEvent(DA_PARTE_FALLITI, { detail: { n: falliti.length } }));
      if (rileggi) setSavedReload((x) => x + 1);
    }, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- una volta, quando utente e salvati sono pronti
  }, [userId, savedLoaded, savedIdsLoaded]);

  useEffect(() => {
    if (!userId) return;

    browserClient()
      .then((supabase) => supabase
        .from("saved_places")
        .select("place_id")
        .eq("user_id", userId))
      .then(({ data, error }) => {
        if (error) {
          logSavedError(error);
          return;
        }
        setSavedIds(new Set((data ?? []).map((row) => row.place_id as string)));
        setSavedIdsLoaded(true);
      });
  }, [userId, savedReload]);

  useEffect(() => {
    if (!userId) return;

    setLoadingSaved(true);

    (async () => {
      const supabase = await browserClient();
      const COLS = "tags, note, created_at, places(id, name, category, address, lat, lng, google_place_id, rating, price_level, business_status)";
      const leggi = (conDa: boolean | "solo" | "gusti") => supabase
        .from("saved_places")
        .select((conDa === "gusti" ? `consigliato_da, solo_per_me, fuori_gusti, ${COLS}` : conDa === true ? `consigliato_da, solo_per_me, ${COLS}` : conDa === "solo" ? `consigliato_da, ${COLS}` : COLS) as typeof COLS)
        .eq("user_id", userId)
        // Dal più vecchio al più nuovo, come i salvataggi nuovi (in coda): nei Salvati "Recenti" la rovescia.
        .order("created_at", { ascending: true });
      // consigliato_da (proposta 58) arriva con la migrazione 20261115e: senza la colonna (42703) si rilegge senza.
      // solo_per_me (proposta 59) con la migrazione 20261115f: senza, si rilegge senza.
      // fuori_gusti (proposta 66) con la migrazione 20261118_fuori_gusti: senza, si rilegge senza.
      let { data, error } = await leggi("gusti");
      if (error?.code === "42703") ({ data, error } = await leggi(true));
      if (error?.code === "42703") ({ data, error } = await leggi("solo"));
      if (error?.code === "42703") ({ data, error } = await leggi(false));

      setLoadingSaved(false);
      setSavedLoaded(true);
      if (error) {
        logSavedError(error);
        return;
      }

      const uuidMap: Record<string, string> = {}; // Google Place ID -> UUID interno
      const fetched = (data ?? [])
        .map((row): Place | null => {
          // google_place_id serve solo a costruire il ponte id Google -> UUID, poi si scarta.
          const raw = row.places as unknown as (Place & { google_place_id?: string | null; price_level?: number | null; business_status?: string | null }) | null;
          if (!raw || raw.lat == null || raw.lng == null) return null;
          const { google_place_id, price_level, business_status, ...place } = raw;
          if (google_place_id) uuidMap[google_place_id] = place.id;
          // voto e prezzo salvati al momento del salvataggio: le card dei salvati li mostrano
          const consigliatoDa = (row as { consigliato_da?: string | null }).consigliato_da?.trim() || null;
          const soloPerMe = (row as { solo_per_me?: boolean | null }).solo_per_me === true;
          const fuoriGusti = (row as { fuori_gusti?: boolean | null }).fuori_gusti === true;
          return { soloPerMe, fuoriGusti, ...place, rating: place.rating ?? null, priceLevel: price_level ?? null, businessStatus: business_status ?? null, tags: row.tags as string[] | null, note: row.note as string | null, savedAt: (row as { created_at?: string | null }).created_at as Place["savedAt"], consigliatoDa };
        })
        .filter((p): p is Place => p !== null);

      setSavedPlaces(fetched);
      setPlaceUuids((prev) => ({ ...prev, ...uuidMap }));
      // Arrivo dal profilo (/mappa?salvato=UUID): apre la scheda di quel salvato.
      const wanted = fetched.find((p) => p.id === openSavedRef.current);
      // 12/12: il foglio da aprire si prende subito. Arrivando da un'altra pagina i salvati si leggono due volte, e la
      // seconda lettura (senza salvato da aprire) cancellava il foglio prima che la scheda lo usasse: «Prenota» da
      // «Da prenotare» e dai piano B apriva la scheda senza il foglio.
      const pb = openSavedRef.current ? openBookRef.current : null;
      if (openSavedRef.current) openBookRef.current = null;
      openSavedRef.current = null;
      if (wanted) {
        setTimeout(() => {
          setFocusedId(wanted.id);
          if (pb) setPendingBooking({ placeId: wanted.id, details: { date: pb.date, time: pb.time, people: pb.people, special: null } });
          dispatch({ type: "OPEN_VENUE", placeId: wanted.id });
          const map = (mapRef.current as { getMap?: () => { jumpTo: (opts: { center: [number, number]; zoom: number }) => void } } | null)?.getMap?.();
          if (map) map.jumpTo({ center: [wanted.lng, wanted.lat], zoom: 15 });
        }, 0);
      }

      // Verdetto editoriale anche sui salvati: legge la cache place_synthesis
      // (RLS read-all pubblica) per i Google Place ID e popola venueDetails
      // keyed per UUID — lo stesso id con cui selected.id identifica un salvato.
      // SOLO blocco editoriale: i campi Google-live restano null e il gate del
      // verdetto li nasconde. Degrada in sicurezza: su errore, niente verdetto.
      const googleIds = Object.keys(uuidMap);
      if (googleIds.length === 0) { setSynthSalvatiLetti(true); return; }

      const SYNTH_COLS = "place_id, synthesis, tags, verdict, go_for, dont_expect";
      const leggiSynth = (conFreschezza: boolean) => supabase
        .from("place_synthesis")
        .select((conFreschezza ? `${SYNTH_COLS}, recensioni_n, recensione_ultima` : SYNTH_COLS) as typeof SYNTH_COLS)
        .in("place_id", googleIds);
      // recensioni_n / recensione_ultima (proposta 67) con la migrazione 20261118b: senza (42703) si rilegge senza.
      let { data: synthRows, error: synthError } = await leggiSynth(true);
      if (synthError?.code === "42703") ({ data: synthRows, error: synthError } = await leggiSynth(false));

      if (synthError) {
        console.error("[map-view] lettura place_synthesis (salvati) fallita:", synthError);
        setSynthSalvatiLetti(true);
        return;
      }

      const savedDetails: Record<string, VenueDetails> = {};
      for (const row of synthRows ?? []) {
        const uuid = uuidMap[row.place_id as string];
        if (!uuid) continue;
        savedDetails[uuid] = {
          userRatingCount: null,
          openNow: null,
          websiteUri: null,
          phone: null,
          selectedReviews: null,
          synthesis: (row.synthesis as string | null) ?? null,
          tags: (row.tags as string[] | null) ?? null,
          verdict: (row.verdict as string | null) ?? null,
          goFor: (row.go_for as string[] | null) ?? null,
          dontExpect: (row.dont_expect as string[] | null) ?? null,
          recensioniN: typeof (row as Record<string, unknown>).recensioni_n === "number" ? (row as Record<string, unknown>).recensioni_n as number : null,
          recensioneUltima: typeof (row as Record<string, unknown>).recensione_ultima === "string" ? (row as Record<string, unknown>).recensione_ultima as string : null,
          // matchReason è query-dependent: non esiste in place_synthesis, sempre null sui salvati.
          matchReason: null,
        };
      }
      if (Object.keys(savedDetails).length > 0) {
        savedSynthRef.current = savedDetails;
        setVenueDetails((prev) => ({ ...prev, ...savedDetails }));
      }
      setSynthSalvatiLetti(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dispatch serve solo al link dal profilo, una volta
  }, [userId, savedReload]);

  // Salvato senza verdetto (importato da Google Maps, salvato da un link…): lo si chiede aprendo la
  // sua scheda (VISIONE: il verdetto c'è SEMPRE). Arrivano anche foto, recensioni e orari di Google,
  // solo da mostrare. Una volta per locale; su errore o tetto del giorno la scheda resta com'era.
  const verdettoChiesto = useRef(new Set<string>());
  const [verdettoInCorso, setVerdettoInCorso] = useState<string | null>(null);
  const selectedSavedId = selected && /^[0-9a-f-]{36}$/i.test(selected.id) && !venueDetailsGrezzi[selected.id]?.verdict ? selected.id : null;
  useEffect(() => {
    if (!userId || !selectedSavedId || verdettoChiesto.current.has(selectedSavedId)) return;
    const googlePlaceId = Object.keys(placeUuids).find((g) => placeUuids[g] === selectedSavedId);
    if (!googlePlaceId) return;
    verdettoChiesto.current.add(selectedSavedId);
    void (async () => {
      setVerdettoInCorso(selectedSavedId);
      try {
        const res = await fetch("/api/places/verdetto", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ googlePlaceId }),
        });
        if (!res.ok) return;
        const d = (await res.json()) as Partial<VenueDetails>;
        if (!d.verdict) return;
        const det: VenueDetails = {
          userRatingCount: d.userRatingCount ?? null, openNow: d.openNow ?? null, websiteUri: d.websiteUri ?? null,
          phone: d.phone ?? null, selectedReviews: d.selectedReviews ?? null, synthesis: d.synthesis ?? null,
          tags: d.tags ?? null, verdict: d.verdict, goFor: d.goFor ?? null, dontExpect: d.dontExpect ?? null,
          matchReason: null, photoRef: d.photoRef ?? null, photoAuthor: d.photoAuthor ?? null,
          recensioniN: d.recensioniN ?? null, recensioneUltima: d.recensioneUltima ?? null,
        };
        savedSynthRef.current = { ...savedSynthRef.current, [selectedSavedId]: det };
        setVenueDetails((prev) => ({ ...prev, [selectedSavedId]: { ...det, ...Object.fromEntries(Object.entries(prev[selectedSavedId] ?? {}).filter(([, v]) => v != null)) } }));
      } catch {
        // Senza rete: la scheda resta com'era.
      } finally {
        setVerdettoInCorso((id) => (id === selectedSavedId ? null : id));
      }
    })();
  }, [userId, selectedSavedId, placeUuids]);

  const handleToggle = (placeId: string, saved: boolean) => {
    const uuid = resolveUuid(placeId);
    if (!uuid) return; // senza UUID non c'e' nulla da tracciare
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (saved) next.add(uuid); else next.delete(uuid);
      return next;
    });
    if (!saved) {
      track("rimuovi", { id: uuid });
      setSavedPlaces((prev) => prev.filter((p) => p.id !== uuid));
      if (view === "saved") dispatch({ type: "CLOSE" });
    }
  };

  // Stato del salvato come in Places ("Da provare" / "Ci sono stato"): usa i tag già
  // esistenti "Da provare" / "Già visitato", uno esclude l'altro; ritoccarlo lo toglie.
  const visitBusy = useRef(false);
  // pair: i due tag che si escludono (stato della visita, oppure "Com'era?").
  const setVisitStatus = async (placeId: string, status: string, pair: readonly [string, string] = [VISIT_WANT, VISIT_DONE]) => {
    const uuid = resolveUuid(placeId);
    if (!userId || !uuid || visitBusy.current) return;
    visitBusy.current = true;
    try {
      const supabase = await browserClient();
      // Tag attuali: dalla lista dei salvati, o dal database se lì non c'è (mai scrivere alla cieca).
      let currentTags = savedPlaces.find((p) => p.id === uuid)?.tags ?? null;
      if (currentTags === null) {
        const { data, error } = await supabase
          .from("saved_places").select("tags").eq("user_id", userId).eq("place_id", uuid).maybeSingle();
        if (error || !data) { setFilterError("Non sono riuscito a salvare: riprova."); return; }
        currentTags = (data.tags as string[] | null) ?? [];
      }
      const base = currentTags.filter((t) => t !== pair[0] && t !== pair[1]);
      let tags = currentTags.includes(status) ? base : [...base, status];
      // Revisore 10/12 sera: il 👎 di «Non mi va più» (senza visita) non è un giudizio sulla visita: segnando «Ci sono
      // stato» si toglie, e «Com'era?» parte vuoto.
      if (status === VISIT_DONE && !currentTags.includes(VISIT_DONE) && currentTags.includes(OPINION_DISLIKE)) {
        tags = tags.filter((t) => t !== OPINION_DISLIKE);
      }
      // "Com'era?" (👍/👎) vale solo con "Ci sono stato" e si cambia solo da lì: se la visita
      // non è più segnata, l'opinione resterebbe nascosta e un 👎 toglierebbe il locale da
      // "Stasera" per sempre. Quindi va via insieme alla visita.
      if (pair[0] === VISIT_WANT && !tags.includes(VISIT_DONE)) {
        tags = tags.filter((t) => t !== OPINION_LIKE && t !== OPINION_DISLIKE);
      }
      if (!currentTags.includes(status)) {
        if (status === VISIT_DONE) track("ci_sono_stato", { id: uuid });
        else if (status === VISIT_WANT) track("voglio_andarci", { id: uuid });
        else track("ci_sono_stato", { id: uuid }, { stato: status });
      }
      const previous = savedPlaces;
      setSavedPlaces((prev) => prev.map((p) => (p.id === uuid ? { ...p, tags } : p)));
      const { error } = await supabase.from("saved_places").update({ tags }).eq("user_id", userId).eq("place_id", uuid);
      if (error) { setSavedPlaces(previous); setFilterError("Non sono riuscito a salvare: riprova."); }
    } finally {
      visitBusy.current = false;
    }
  };

  const CATEGORY_QUERY: Record<string, string> = {
    restaurant: "ristoranti", cafe: "caffè bar", pizza: "pizzeria",
    sushi: "sushi", pub: "pub birreria", gelato: "gelateria",
    bakery: "panetteria", fastfood: "fast food", vegetarian: "ristorante vegetariano",
    seafood: "ristorante di pesce", steakhouse: "steakhouse", wine_bar: "wine bar",
  };

  // Azzerare una ricerca invalida anche le risposte ancora in viaggio (searchSeq): senza, dopo ✕,
  // un cambio di scheda o i filtri, i risultati vecchi ricomparivano qualche secondo dopo.
  const clearAiSearch = () => {
    searchSeq.current++;
    setDalSalvati(null);
    setConsiglio(null);
    setLoadingVerdicts(false);
    setAiSearching(false);
    setAiSearch(null);
  };

  // `query` sostituisce la frase ricavata dai filtri ("Vicino a me, aperto adesso" la sceglie dall'ora).
  const runFilteredSearch = async (filtri: Filters, opts: { query?: string } = {}) => {
    const f = withDefaults(filtri);
    const ticket = ++searchSeq.current;
    setLoadingVerdicts(false);
    setAiSearching(false);
    setAiError(null);
    // Raggio "da me": serve la posizione del telefono (chiesta qui se manca). Se è negata si misura
    // dal centro della mappa e lo si dice, invece di non cercare.
    const withRadius = f.radiusKm != null && !f.zona.trim();
    let origin = { lat: viewState.latitude, lng: viewState.longitude };
    let geoMissing = false;
    if (withRadius && f.radiusFrom === "me") {
      const here = userPos ?? (await askPosition());
      if (searchSeq.current !== ticket) return;
      if (here) origin = here;
      else geoMissing = true;
    }
    setRadiusCenter(withRadius ? origin : null);
    filterQueryRef.current = opts.query;
    if (withRadius) trackFeature("raggio", { contesto: radiusLabel(f.radiusKm as number), origine: f.radiusFrom === "me" ? "me" : "mappa" });
    if (view === "saved") {
      // Salvati: si applicano i filtri che i dati salvati permettono (tipo, voto, prezzo, distanza).
      // Prima solo il tipo, e con un confronto di testo: "Gelaterie" non trovava ice_cream_shop.
      // Cucina: solo se tutte quelle scelte hanno un tipo Google (le regionali no: si ignorano).
      // Occasione: l'etichetta messa dall'utente ("Romantico", "Con amici"), se l'ha mai usata.
      // Caratteristiche e orari non sono nei salvati: si ignorano (mai un locale escluso per un dato che manca).
      const allowedTypes = f.categories.flatMap((c) => CATEGORY_TYPE_MAP[c] ?? []);
      const cuisineDefs = f.cuisines.map((c) => CUISINES.find((x) => x.id === c));
      const cuisineTypes = cuisineDefs.every((c) => c?.types) ? cuisineDefs.flatMap((c) => c?.types ?? []) : [];
      const occasionTag = OCCASIONS.find((o) => o.id === f.occasion)?.tag ?? null;
      const tagInUse = occasionTag != null && savedPlaces.some((p) => (p.tags ?? []).includes(occasionTag));
      const center = origin;
      const filtered = savedPlaces.filter((p) => {
        if (f.categories.length > 0) {
          const cat = (p.category ?? "").toLowerCase();
          if (!allowedTypes.includes(cat) && !f.categories.some((c) => cat.includes(c))) return false;
        }
        if (cuisineTypes.length > 0 && !cuisineTypes.includes((p.category ?? "").toLowerCase())) return false;
        if (tagInUse && !(p.tags ?? []).includes(occasionTag)) return false;
        if (f.minRating != null && p.rating != null && p.rating < f.minRating) return false;
        if (f.maxPriceLevel != null && p.priceLevel != null && p.priceLevel > f.maxPriceLevel) return false;
        if (f.minPriceLevel != null && p.priceLevel != null && p.priceLevel < f.minPriceLevel) return false;
        // "Dove?" nei salvati: la zona scritta deve comparire nell'indirizzo (nessuna chiamata).
        const zona = f.zona.trim().toLowerCase();
        if (zona && !(p.address ?? "").toLowerCase().includes(zona) && !p.name.toLowerCase().includes(zona)) return false;
        if (!zona && f.radiusKm != null && distanceMeters(center, p) > f.radiusKm * 1000) return false;
        return true;
      });
      setAiSearch({ risultati: filtered, filtri: null });
      setMovedSinceSearch(false);
      dispatch({ type: "OPEN_LIST" });
      return;
    }

    let query: string;
    if (opts.query) {
      query = opts.query;
    } else if (f.categories.length > 0) {
      query = f.categories.map((c) => CATEGORY_QUERY[c] ?? c).join(" ");
    } else if (f.cuisines.length > 0 || f.occasion) {
      // Una cucina o un'occasione parlano di un posto dove mangiare.
      query = "ristorante";
    } else {
      query = "ristoranti bar locali";
    }
    // Cucina, occasione e caratteristiche nel testo: Google trova i posti giusti già alla fonte
    // ("ristorante cucina romana romantico terrazza"). Una sola chiamata, come prima.
    const extra = opts.query ? "" : filterQueryWords(f.cuisines, f.occasion, f.features);
    if (extra) query = `${query} ${extra}`;
    const openAt = f.openAt ? openAtSlot(f.openAt) : null;

    // Il messaggio sulla posizione negata resta in vista sopra i risultati.
    if (!geoMissing) setFilterError(null);
    setFilterLoading(true);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          source: "world",
          searchIntent: "structured",
          // Lista subito, verdetti dopo (come la ricerca AI): prima si aspettavano ~6 s di Haiku.
          phase: "fast",
          lat: origin.lat,
          lng: origin.lng,
          ...(f.minRating != null && { minRating: f.minRating }),
          ...(f.minReviews != null && { minReviews: f.minReviews }),
          ...(f.minPriceLevel != null && { minPriceLevel: f.minPriceLevel }),
          ...(f.maxPriceLevel != null && { maxPriceLevel: f.maxPriceLevel }),
          ...(f.openNowOnly && { openNowOnly: true }),
          ...(f.zona.trim() ? { zona: f.zona.trim() } : f.radiusKm != null ? { radius: f.radiusKm * 1000 } : {}),
          ...(f.categories.length > 0 && { categories: f.categories }),
          ...(f.cuisines.length > 0 && { cuisines: f.cuisines }),
          ...(f.occasion && { occasion: f.occasion }),
          ...(f.features.length > 0 && { features: f.features }),
          ...(openAt && { openAt, openAtId: f.openAt }),
        }),
      });
      const data = await res.json();
      rememberFirme(data?.risultati);
      if (searchSeq.current !== ticket) return;
      if (!res.ok) { setFilterError(data.error ?? "Ricerca non riuscita. Riprova."); return; }
      type RawPlace = {
        id: string; name: string; category: string | null; lat: number | null; lng: number | null;
        rating: number | null; priceLevel: number | null; address: string | null;
        userRatingCount: number | null; openNow: boolean | null; websiteUri: string | null; phone: string | null;
        selectedReviews: { text: string }[] | null; synthesis: string | null; tags: string[] | null; verdict: string | null;
        goFor: string[] | null; dontExpect: string[] | null; matchReason: string | null; perTe?: string | null; requisiti?: { r: string; prova: string }[] | null; glutine?: Glutine | null; photoRef?: string | null; photoAuthor?: string | null; editorialSummary?: string | null; orari?: Orari | null; types?: string[] | null; recensioniN?: number | null; recensioneUltima?: string | null; festaAperta?: boolean | null;
      };
      const raw: RawPlace[] = (data.risultati ?? []).filter((p: RawPlace) => p.lat != null && p.lng != null);
      const places: Place[] = raw.map((p) => ({ id: p.id, name: p.name, category: p.category, address: p.address ?? null, lat: p.lat as number, lng: p.lng as number, tags: null, note: null, rating: p.rating ?? null, priceLevel: p.priceLevel ?? null, types: p.types ?? null }));
      const details: Record<string, VenueDetails> = {};
      for (const p of raw) {
        details[p.id] = {
          userRatingCount: p.userRatingCount ?? null,
          // Con un'ora scelta nel filtro ("Stasera alle 21", un giorno di festa) "adesso" non conta: i risultati sono
          // già quelli aperti a quell'ora, e "Chiuso ora" accanto a "aperti stasera alle 21" confondeva.
          openNow: openAt ? null : p.openNow ?? null,
          orari: p.orari ?? null,
          websiteUri: p.websiteUri ?? null,
          phone: p.phone ?? null,
          selectedReviews: p.selectedReviews ?? null,
          synthesis: p.synthesis ?? null,
          tags: p.tags ?? null,
          verdict: p.verdict ?? null,
          goFor: p.goFor ?? null,
          dontExpect: p.dontExpect ?? null,
          matchReason: p.matchReason ?? null,
          perTe: p.perTe ?? null,
          requisiti: p.requisiti ?? null,
          glutine: p.glutine ?? null,
          photoRef: p.photoRef ?? null,
          photoAuthor: p.photoAuthor ?? null,
          editorialSummary: p.editorialSummary ?? null,
          recensioniN: p.recensioniN ?? null,
          recensioneUltima: p.recensioneUltima ?? null,
          festa: openAt?.data ? { quando: festaAlTocco(f.openAt ?? "", oggiPerFeste())?.riepilogo ?? OPEN_AT.find((x) => x.id === f.openAt)?.label.toLowerCase() ?? "", aperta: p.festaAperta === true ? true : null } : null,
        };
      }
      setAiSearch({ risultati: places, filtri: data.filtri_usati ?? null, id: ticket });
      setVenueDetails({ ...catalogoSynthRef.current, ...savedSynthRef.current, ...details });
      // Come per la ricerca AI: la mappa si sposta sui risultati. Con il raggio si vede tutto il cerchio.
      if (withRadius && places.length > 0) {
        const dLat = ((f.radiusKm as number) * 1000) / 111_320;
        const dLng = dLat / Math.max(Math.cos((origin.lat * Math.PI) / 180), 0.01);
        fitToPlaces([{ lat: origin.lat - dLat, lng: origin.lng - dLng }, { lat: origin.lat + dLat, lng: origin.lng + dLng }]);
      } else {
        fitToPlaces(places);
      }
      void loadVerdicts(ticket, query, data.sintesi_pendente ?? null);
      // nuova ricerca: i filtri rapidi della precedente non devono restringere questa
      setQuickFilters(new Set());
      setMovedSinceSearch(false);
      dispatch({ type: "OPEN_LIST" });
    } catch {
      setFilterError("Ricerca non riuscita. Riprova.");
    } finally {
      setFilterLoading(false);
    }
  };

  // Cerchio del raggio: solo mentre si guardano i risultati dei Filtri (una ricerca a parole lo toglie).
  const radiusF = withDefaults(filters);
  const radiusCircle = aiSearch !== null && aiSearch.query == null && radiusCenter && radiusF.radiusKm != null && !radiusF.zona.trim()
    ? { center: radiusCenter, km: radiusF.radiusKm }
    : null;

  // Pin visibili: con una ricerca AI seguono i filtri rapidi della lista.
  const quickOn = useBeta("filtri-lista");
  // "Scegli tra 3" (proposta 55): sulla mappa restano i tre segnalini delle tre card.
  const [treIds, setTreIds] = useState<string[] | null>(null);
  // Revisore 15/11: la scelta accesa (chiave della lista) resta qui, non nel foglio: aprire la scheda di uno dei tre
  // smonta il foglio, e chiudendola si torna ai tre invece che a tutta la lista.
  const [treDi, setTreDi] = useState<string | null>(null);
  const mapPlaces = aiSearch !== null && treIds
    ? displayedPlaces.filter((p) => treIds.includes(p.id))
    : aiSearch !== null && quickOn ? applyQuickFilters(displayedPlaces, quickFilters, venueDetails) : displayedPlaces;
  // Revisore 4/11: accesi o spenti i filtri rapidi, la mappa si riadatta ai posti rimasti (prima con tre
  // filtri restava in vista un solo segnalino su 4). Solo al cambio dei filtri, non a ogni disegno.
  // Secondo revisore 4/11: si inquadra quando il carosello ha già il nuovo ordine (con "Più vicini" la prima card
  // non è la prima della ricerca), tenendo sempre dentro la prima card.
  const filtriChiave = [...quickFilters].sort().join(",") + (treIds ? `|tre:${treIds.join(",")}` : "");
  const filtriVisti = useRef(filtriChiave);
  const ordineChiave = carouselOrder.join(",");
  const daInquadrare = useRef(false);
  useEffect(() => {
    if (filtriVisti.current === filtriChiave) return;
    filtriVisti.current = filtriChiave;
    daInquadrare.current = true;
  }, [filtriChiave]);
  useEffect(() => {
    if (!daInquadrare.current) return;
    daInquadrare.current = false;
    const primo = mapPlaces.find((p) => p.id === carouselOrder[0]) ?? mapPlaces[0];
    if (aiSearch !== null && primo) fitToPlaces(mapPlaces, 236, 0, [primo]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- quando il carosello ha l'ordine nuovo dopo un filtro
  }, [ordineChiave]);

  // Variante pin con foto (?pin=b, stile Places): solo per i locali che hanno già la foto nella
  // card (le prime 6 della lista B), con lo stesso indirizzo immagine → nessuna foto in più da pagare.
  const pinVariant = useVariant("pin");
  const pinPhotoIds = new Set(
    (pinVariant === "b" || listNew) && aiSearch !== null && listVariant === "b" && clusterPlaces === null
      ? carouselOrder.slice(0, PHOTO_CARDS)
      : [],
  );

  // Dopo una ricerca i primi risultati (e il pin della card al centro) non finiscono mai
  // dentro un cerchio "2"/"3": prima i più adatti restavano nascosti mentre quelli spostati
  // in fondo (es. i locali di massa nelle ricerche "non turistiche") avevano il nome in vista.
  // Mappa dei salvati (4/11): il posto della card a fuoco non finisce mai in un "2" (prima Hey Kids, prima card,
  // stava dentro un gruppo a zoom di città).
  const topIds = aiSearch !== null && clusterPlaces === null
    ? [...(carouselOrder.length > 0 ? carouselOrder : mapPlaces.map((p) => p.id)).slice(0, TOP_PINS), ...(focusId ? [focusId] : [])]
    : view === "saved" && clusterPlaces === null && focusId ? [focusId] : [];
  const topKey = topIds.join(",");
  const topPlaces = useMemo(() => {
    const ids = new Set(topKey ? topKey.split(",") : []);
    return mapPlaces.filter((p) => ids.has(p.id));
  }, [mapPlaces, topKey]);

  // Mappa dei salvati (revisore 2/11): i propri posti sono pochi e ognuno conta. Si raggruppano solo da
  // lontano (sotto lo zoom 13, la città intera); dal quartiere in giù ogni salvato ha il suo segnalino e il
  // nome (dove c'è spazio, vedi latiEtichette). Prima un "2" nascondeva il salvato più vicino anche a zoom 15.
  const mappaSalvati = view === "saved" && aiSearch === null;
  const clusterIndex = useMemo(() => {
    const top = new Set(topPlaces.map((p) => p.id));
    const points = mapPlaces.filter((p) => !top.has(p.id)).map((place) => ({
      type: "Feature" as const,
      properties: { cluster: false, placeData: place },
      geometry: { type: "Point" as const, coordinates: [place.lng, place.lat] },
    }));
    const index = new Supercluster({ radius: mappaSalvati ? 40 : 50, maxZoom: mappaSalvati ? SALVATI_GRUPPI_FINO_A : 20 });
    index.load(points);
    return index;
  }, [mapPlaces, topPlaces, mappaSalvati]);

  const roundedZoom = Math.ceil(viewState.zoom);
  const clusters = useMemo(() => {
    const map = (mapRef.current as { getMap?: () => { getBounds: () => { getWest: () => number; getSouth: () => number; getEast: () => number; getNorth: () => number } } } | null)?.getMap?.();
    if (!map) {
      return mapPlaces.map((place) => ({
        type: "Feature" as const,
        properties: { cluster: false, placeData: place },
        geometry: { type: "Point" as const, coordinates: [place.lng, place.lat] },
      }));
    }
    const b = map.getBounds();
    // Riquadro allargato di mezza mappa per lato: a fine animazione (fitBounds) i limiti letti qui possono essere
    // quelli di un fotogramma prima, e un salvato appena dentro il bordo (Kiko Sushi Bar, revisore del 2/11)
    // restava senza segnalino finché non si muoveva la mappa. Più punti in lista non costano niente.
    const mw = (b.getEast() - b.getWest()) / 2;
    const mh = (b.getNorth() - b.getSouth()) / 2;
    const bbox: [number, number, number, number] = [Math.max(-180, b.getWest() - mw), Math.max(-85, b.getSouth() - mh), Math.min(180, b.getEast() + mw), Math.min(85, b.getNorth() + mh)];
    return [
      ...clusterIndex.getClusters(bbox, roundedZoom),
      ...topPlaces.map((place) => ({
        type: "Feature" as const,
        properties: { cluster: false, placeData: place },
        geometry: { type: "Point" as const, coordinates: [place.lng, place.lat] },
      })),
    ];
  }, [clusterIndex, roundedZoom, viewState.longitude, viewState.latitude, mapPlaces, topPlaces]);

  // Piccoli segnalibri dei salvati in Esplora (?beta=pin-salvati), tranne quelli già sulla mappa.
  const pinSalvatiVisti = savedPinsOn && view === "all"
    ? (() => {
        const shown = new Set([...mapPlaces.map((p) => resolveUuid(p.id) ?? p.id), ...dalSalvatiVisti.map((d) => d.place.id)]);
        return savedPlaces.filter((p) => !shown.has(p.id));
      })()
    : [];

  // Nomi sulla mappa senza sovrapposizioni (revisore del 1/11): ogni segnalino è un ostacolo, il nome
  // va sotto, a destra o a sinistra del suo; se non trova posto si nasconde (il segnalino resta).
  // Sempre in vista: il selezionato, la card al centro e la prima card. La 2ª e la 3ª scelgono per prime
  // il posto, ma se intorno è tutto pieno si nascondono anche loro: un nome sopra un segnalino è
  // proprio il difetto da togliere. Calcolo a ogni disegno: pochi segnalini, nessun costo che si senta.
  // Segnalini uno sopra l'altro dopo una ricerca (revisore del 1/11, 05c/05f): si scostano di pochi
  // pixel (separaSegnalini), e i nomi si posizionano intorno al segnalino scostato.
  // Sempre un valore: il Marker non torna a [0, 0] da solo se riceve undefined.
  const scostamentoDi = (id: string): [number, number] => [scostamenti[id]?.dx ?? 0, scostamenti[id]?.dy ?? 0];
  const { lati: latiEtichette, scost: scostamenti } = ((): { lati: Record<string, LabelSide>; scost: Record<string, { dx: number; dy: number }> } => {
    const singoli = clusters.filter((c) => !c.properties.cluster).map((c) => c.properties.placeData as Place);
    const inRicerca = aiSearch !== null && clusterPlaces === null;
    // In ricerca e sulla mappa dei salvati il nome c'è su ogni segnalino quando c'è spazio (revisore del 2/11:
    // "nomi su tutti i segnalini quando lo spazio lo consente", come Places e Albo 08): si riconoscono dal nome,
    // non dall'emoji. posizionaEtichette lo nasconde solo se coprirebbe un altro nome o un altro segnalino.
    const conNome = (place: Place) => inRicerca || aiSearch !== null || mappaSalvati || viewState.zoom >= 14 || selected?.id === place.id;
    const rank = (id: string) => (id === selected?.id ? -2 : id === focusId ? -1 : carouselOrder.indexOf(id) === -1 ? 999 : carouselOrder.indexOf(id));
    // Il segnalino scelto (la card al centro) ha sempre il nome, anche sulla mappa dei salvati (revisore del
    // 2/11, terzo giro: senza nome non si capiva quale fosse); i segnalini vicini si scostano dal suo nome.
    const fissi = new Set([selected?.id, focusId, ...(inRicerca ? carouselOrder.slice(0, 1) : [])].filter((x): x is string => !!x));
    const items: MapItem[] = [...singoli].sort((a, b) => rank(a.id) - rank(b.id)).map((place) => {
      const big = selected?.id === place.id || focusId === place.id;
      const foto = pinPhotoIds.has(place.id) && !!venueDetails[place.id]?.photoRef;
      return {
        id: place.id, lat: place.lat, lng: place.lng,
        size: foto ? (big ? 56 : 44) : big ? 53 : 36,
        label: conNome(place) ? nomeLeggibile(pinName(place.name)) : null,
        fixed: fissi.has(place.id),
        // Mappa dei salvati: il nome sempre a destra del segnalino, come Places (revisore del 2/11).
        lato: mappaSalvati ? "destra" : undefined,
      };
    });
    // Con un salvato solo il nome c'è già nella pillola "📌 Nome" sopra le card (revisore del 2/11: lo stesso
    // salvato si leggeva due volte): il segnalino resta senza nome. Con più salvati la pillola dice "2 dei
    // tuoi salvati" e i nomi stanno sui segnalini.
    for (const { place: p } of dalSalvatiVisti) items.push({ id: `dai-salvati-${p.id}`, lat: p.lat, lng: p.lng, size: 36, label: dalSalvatiVisti.length > 1 ? nomeLeggibile(pinName(p.name)) : null, extraW: 16 });
    for (const c of clusters) {
      if (!c.properties.cluster) continue;
      const n = (c.properties as { point_count: number }).point_count;
      const [lng, lat] = c.geometry.coordinates;
      items.push({ id: `gruppo-${(c as { id: number }).id}`, lat, lng, size: 30 + (n / Math.max(1, displayedPlaces.length)) * 30, anchor: "center" });
    }
    for (const p of pinSalvatiVisti) items.push({ id: `salvato-${p.id}`, lat: p.lat, lng: p.lng, size: 28 });
    // Posizioni a schermo dal centro della mappa e dalle sue misure: un nome non esce dal bordo.
    if (!mapBox) return { lati: posizionaEtichette(items, viewState.zoom), scost: {} };
    const pad = (viewState as { padding?: { top: number; bottom: number; left: number; right: number } }).padding;
    const centro = projectMercator(viewState.latitude, viewState.longitude, viewState.zoom);
    const cx = pad ? pad.left + (mapBox.w - pad.left - pad.right) / 2 : mapBox.w / 2;
    const cy = pad ? pad.top + (mapBox.h - pad.top - pad.bottom) / 2 : mapBox.h / 2;
    const proietta = (lat: number, lng: number) => { const q = projectMercator(lat, lng, viewState.zoom); return { x: q.x - centro.x + cx, y: q.y - centro.y + cy }; };
    let scost: Record<string, { dx: number; dy: number }> = {};
    // Mappa dei salvati: il pallino blu è un ostacolo come un segnalino (i nomi non ci vanno sopra).
    const tuSeiQui: MapItem | null = mappaSalvati && userPos ? { id: "tu-sei-qui", lat: userPos.lat, lng: userPos.lng, size: 20, anchor: "center" } : null;
    // Nome del segnalino scelto (revisore del 2/11, r4): sceglie per primo il lato più libero, attaccato al suo
    // segnalino; gli altri segnalini si scostano da lui e gli altri nomi lo evitano.
    const principaleId = selected?.id ?? (mappaSalvati ? null : focusId);
    const principale = principaleId ? items.find((it) => it.id === principaleId && it.label) : undefined;
    const ostacoliNome: Rect[] = [];
    if (principale && (inRicerca || mappaSalvati)) {
      const pp = proietta(principale.lat, principale.lng);
      const altri = items.filter((it) => it !== principale).map((it) => ({ ...proietta(it.lat, it.lng), size: it.size, anchor: it.anchor }));
      principale.lato = latoPrincipale(principale, pp, altri, mapBox);
      // Con 14 px d'aria in più: un segnalino vicino al nome, anche senza toccarlo, sembrava il suo.
      const r = labelRect(principale, pp.x, pp.y, principale.lato);
      ostacoliNome.push({ x1: r.x1 - 14, y1: r.y1 - 14, x2: r.x2 + 14, y2: r.y2 + 14 });
    }
    // Anche sulla mappa dei salvati (revisore del 2/11): due salvati vicini non si coprono.
    if (inRicerca || mappaSalvati) {
      const fermi = items.filter((it) => it.id === selected?.id || it.id === focusId || it.id.startsWith("salvato-"));
      // Sulla mappa dei salvati il nome del segnalino scelto è fisso: i segnalini vicini si scostano anche da
      // lui (cerchi lungo la pillola) e dal pallino blu, così nessun nome sta sopra un segnalino.
      const ostacoli: { id: string; x: number; y: number; size: number; fermo: true }[] = [];
      if (mappaSalvati) {
        for (const it of fermi) {
          if (!it.label || !it.fixed) continue;
          const q = proietta(it.lat, it.lng);
          // Stesso lato che sceglierà posizionaEtichette: a destra, a sinistra se da destra uscirebbe dallo schermo.
          let r = labelRect(it, q.x, q.y, "destra");
          if (r.x2 + 4 > mapBox.w) r = labelRect(it, q.x, q.y, "sinistra");
          const alto = r.y2 - r.y1;
          for (let x = r.x1 + alto / 2, k = 0; x <= r.x2 - alto / 2 + 1; x += alto / 2, k++) ostacoli.push({ id: `nome-${it.id}-${k}`, x, y: (r.y1 + r.y2) / 2, size: alto, fermo: true });
        }
        if (tuSeiQui) { const q = proietta(tuSeiQui.lat, tuSeiQui.lng); ostacoli.push({ id: tuSeiQui.id, x: q.x, y: q.y, size: tuSeiQui.size, fermo: true }); }
      }
      scost = separaSegnalini([...ostacoli, ...items.map((it) => {
        const q = proietta(it.lat, it.lng);
        // Centro del disegno: i segnalini stanno sopra il punto, i gruppi sono centrati.
        return { id: it.id, x: q.x, y: it.anchor === "center" ? q.y : q.y - it.size / 2, size: it.size, fermo: fermi.includes(it) };
      })], 84, ostacoliNome);
      for (const it of items) { const o = scost[it.id]; if (o) { it.dx = o.dx; it.dy = o.dy; } }
    }
    if (tuSeiQui) items.push(tuSeiQui);
    // Niente più tetto di 3 nomi (revisore del 2/11): ogni nome che non tocca altri nomi o segnalini resta,
    // nell'ordine della lista (selezionato, card al centro, poi la prima, la seconda…).
    // Revisore 4/11 sera: in ricerca nessun nome sotto la riga dei filtri (in alto) né sotto la pillola
    // "N dei tuoi salvati" (circa 52 px sopra le card); il nome si sposta di lato o si nasconde.
    const vietate: Rect[] = [];
    if (mappaSalvati && !isDesktop()) vietate.push({ x1: 0, y1: 0, x2: mapBox.w, y2: 128 });
    // Testata sopra le card ("I tuoi posti · Roma", "Otto posti a Trastevere"): niente nomi lì sotto (terzo revisore 4/11 sera).
    if ((mappaSalvati || inRicerca) && !isDesktop()) vietate.push({ x1: 0, y1: mapBox.h - 300, x2: mapBox.w, y2: mapBox.h });
    if (inRicerca && !isDesktop()) {
      vietate.push({ x1: 0, y1: 0, x2: mapBox.w, y2: 196 });
      // La pillola sta subito sotto la parte libera della mappa (stessa misura di fitToPlaces): ~498–542 px su 844.
      if (dalSalvatiVisti.length > 0) { const giu = mapBox.h - Math.min(Math.round(mapBox.h * 0.5), 358); vietate.push({ x1: 0, y1: giu - 4, x2: mapBox.w, y2: giu + 60 }); }
    }
    const lati = posizionaEtichette(items, viewState.zoom, { project: proietta, w: mapBox.w, h: mapBox.h, vietate });
    return { lati, scost };
  })();

  // Frase sopra le card (revisore del 1/11): solo i dati che la ricerca ha capito e che sono veri;
  // i conteggi (recensioni, poco conosciuti) li fa la lista sulle card che mostra (src/lib/frase-risultati.ts).
  const frase = aiSearch !== null && view === "all" && clusterPlaces === null
    ? {
        categoria: aiSearch.filtri?.categoria ?? null,
        zona: aiSearch.filtri?.zona ?? null,
        vicino: aiSearch.filtri?.vicino_a_me === true,
        simileA: aiSearch.simileA ?? null,
        famosiDaParte: aiSearch.daParte?.turistici.length ?? 0,
        famosiNomi: aiSearch.daParte?.turistici ?? [],
      }
    : null;

  // "‹ 2 di 8 ›" nella barra azioni della scheda: posizione del locale aperto tra i risultati (stesso ordine del
  // carosello) e passaggio al vicino senza tornare alla lista.
  // "Per le tavolate" (proposta 95): "trattoria per 8 a Monti" → la scheda mostra le regole del locale per i gruppi.
  const gruppoRicerca = useMemo(() => (view === "all" && aiSearch?.query ? personeDallaRicerca(aiSearch.query, (t) => parseBooking(t)) : null), [view, aiSearch?.query]);
  const navScheda = (() => {
    if (!selected) return null;
    const ids = carouselOrder.length > 0 ? carouselOrder : displayedPlaces.map((p) => p.id);
    const i = ids.indexOf(selected.id);
    return i < 0 || ids.length < 2 ? null : { pos: i + 1, total: ids.length };
  })();
  const vaiRisultato = (passo: number) => {
    if (!selected) return;
    const ids = carouselOrder.length > 0 ? carouselOrder : displayedPlaces.map((p) => p.id);
    const i = ids.indexOf(selected.id);
    if (i < 0 || ids.length < 2) return;
    const id = ids[(i + passo + ids.length) % ids.length];
    const place = displayedPlaces.find((p) => p.id === id);
    if (!place) return;
    setFocusedId(id);
    dispatch({ type: "OPEN_VENUE", placeId: id });
    const map = (mapRef.current as { getMap?: () => { flyTo: (opts: { center: [number, number]; zoom: number }) => void } } | null)?.getMap?.();
    if (map) map.flyTo({ center: [place.lng, place.lat], zoom: Math.max(viewState.zoom, 15) });
  };

  // Porta il pin nella parte di mappa visibile sopra il carosello, solo se è fuori.
  // Revisore 4/11 sera: in ricerca, sul telefono, un segnalino che cade sotto la barra in alto (campo, conteggio,
  // filtri rapidi) non si disegna lì in mezzo ai pulsanti; torna appena la mappa si sposta.
  // Stesso calcolo dei nomi (dallo stato della vista, non dalla mappa: durante il disegno la mappa può essere indietro).
  const sottoLaBarra = (p: { lat: number; lng: number }, limite = 200) => {
    if (isDesktop() || typeof window === "undefined" || !mapBox) return false;
    const pad = (viewState as { padding?: { top: number; bottom: number } }).padding;
    const centro = projectMercator(viewState.latitude, viewState.longitude, viewState.zoom);
    const cy = pad ? pad.top + (mapBox.h - pad.top - pad.bottom) / 2 : mapBox.h / 2;
    return projectMercator(p.lat, p.lng, viewState.zoom).y - centro.y + cy < limite;
  };
  // Revisore 4/11 sera (terzo): anche sulla mappa dei salvati (sotto campo e città, ~128 px) e, in entrambe, nella
  // fascia della testata sopra le card ("I tuoi posti · Roma", "Otto posti a Trastevere") un segnalino non si disegna.
  const nascostoDallaBarra = (place: Place) => {
    if (focusId === place.id || selected?.id === place.id || !mapBox) return false;
    if (aiSearch === null && !mappaSalvati) return false;
    const dy = scostamenti[place.id]?.dy ?? 0;
    if (sottoLaBarra(place, (aiSearch !== null ? 200 : 128) - dy)) return true;
    return !sottoLaBarra(place, mapBox.h - 262 - dy) && !isDesktop();
  };
  const panIntoView = (place: Place) => {
    const map = (mapRef.current as { getMap?: () => { project: (ll: [number, number]) => { x: number; y: number }; easeTo: (o: object) => void } } | null)?.getMap?.();
    if (!map || typeof window === "undefined") return;
    // Secondo revisore 4/11: mentre la mappa si sta già inquadrando (filtri, ricerca) non la si sposta di nuovo:
    // lo spostamento sulla card annullava l'inquadratura e la prima card finiva fuori schermo.
    if ((map as unknown as { isMoving?: () => boolean }).isMoving?.()) return;
    const pt = map.project([place.lng, place.lat]);
    // Da computer la lista è a fianco, non sopra la mappa: basta che il pin sia nella mappa.
    if (isDesktop()) {
      const box = (map as unknown as { getContainer: () => HTMLElement }).getContainer();
      if (pt.x > 40 && pt.x < box.clientWidth - 40 && pt.y > 60 && pt.y < box.clientHeight - 40) return;
      map.easeTo({ center: [place.lng, place.lat], duration: 500 });
      return;
    }
    const { innerWidth: w, innerHeight: h } = window;
    // Revisore 5/11: con un risultato lontano (prima card a 7 km) l'inquadratura iniziale li tiene tutti e il
    // quartiere cercato resta una miniatura. Passando a una card del gruppo fitto, la mappa si avvicina al
    // gruppo; tornando sulla card lontana (fuori schermo) si torna all'inquadratura con tutti.
    // "Scegli tra 3" (revisore 14/11): con le tre card la mappa le tiene tutte e tre in vista. Se il segnalino
    // della card è fuori dalla fascia libera si reinquadra sui tre (non su tutti i risultati, che li perdeva).
    if (aiSearch !== null && treIds && treIds.includes(place.id)) {
      if (!(pt.x > 30 && pt.x < w - 30 && pt.y > 236 && pt.y < h - 300)) fitToPlaces(mapPlaces, 236, 0, [place]);
      return;
    }
    if (aiSearch !== null && clusterPlaces === null) {
      const tutti = aiSearch.risultati;
      const fitti = puntiDaInquadrare(tutti);
      if (fitti.length < tutti.length) {
        const nelGruppo = fitti.some((p) => p.id === place.id);
        if (nelGruppo) {
          const pts = fitti.map((p) => map.project([p.lng, p.lat]));
          const largo = Math.max(...pts.map((q) => q.x)) - Math.min(...pts.map((q) => q.x));
          const alto2 = Math.max(...pts.map((q) => q.y)) - Math.min(...pts.map((q) => q.y));
          if (largo < 170 && alto2 < 150) { fitToPlaces(fitti, 236); return; }
        } else if (!(pt.x > 30 && pt.x < w - 30 && pt.y > 236 && pt.y < h - 300)) {
          fitToPlaces(tutti, 236, 0, [place]);
          return;
        }
      }
    }
    // 224: sotto barra, pillola e riga dei filtri rapidi (revisore 4/11: a 140 un segnalino sotto i filtri contava "in vista").
    // Fascia libera: sotto barra e pillole, sopra le card (~290 px con la barra in basso). Il segnalino va al
    // centro della fascia, non in alto (terzo revisore 4/11: gli altri uscivano dallo schermo).
    const alto = aiSearch !== null ? 236 : 190;
    const basso = h - 300;
    // 60 di lato (revisore 5/11): a 35 px dal bordo il segnalino restava attaccato e i vicini tagliati.
    if (pt.x > 60 && pt.x < w - 60 && pt.y > alto && pt.y < basso) return;
    // Dentro lo schermo ma vicino al bordo: si sposta solo di quanto serve, così gli altri segnalini restano in vista.
    if (pt.x > 0 && pt.x < w && pt.y > alto && pt.y < basso) {
      const dx = pt.x < 60 ? pt.x - 60 : pt.x - (w - 60);
      (map as unknown as { panBy: (o: [number, number], a: object) => void }).panBy([Math.round(dx), 0], { duration: 400 });
      return;
    }
    map.easeTo({ center: [place.lng, place.lat], offset: [0, Math.round((alto + basso) / 2 - h / 2)], duration: 500 });
  };

  // Sposta la mappa in modo che tutti i risultati siano visibili sopra la lista
  // e sotto barra di ricerca + "Esplora / I miei salvati" (pin alti ~50 px sopra il punto).
  // Mappa non ancora caricata (link condiviso aperto a freddo: i risultati arrivano prima
  // della mappa): l'inquadratura si fa appena la mappa è pronta (onLoad).
  const pendingFitRef = useRef<{ list: { lat: number; lng: number }[]; top: number; extraBottom: number; sempre: { lat: number; lng: number }[]; salvati: boolean } | null>(null);
  // Non map.loaded(): torna false anche mentre si scaricano i riquadri dopo ogni spostamento.
  const mapReadyRef = useRef(false);
  // `sempre`: punti da mostrare comunque (i salvati scelti per la ricerca), mai trattati da lontanissimi.
  // `salvati`: mappa dei salvati (revisore del 2/11: Kiko Sushi Bar, il più a sud, restava fuori). I propri posti
  // si inquadrano tutti, nessuno è "lontanissimo"; margini di lato più larghi, così il nome sotto il segnalino
  // sul bordo resta nello schermo invece di finire sopra il segnalino vicino.
  // top 224 (area 4c, 4/11): sotto barra, pillola "N posti" e riga dei filtri rapidi.
  const fitToPlaces = (list: { lat: number; lng: number }[], top = 236, extraBottom = 0, sempre: { lat: number; lng: number }[] = [], salvati = false, zoomMax?: number) => {
    if (list.length === 0) return;
    const map = (mapRef.current as { getMap?: () => { fitBounds: (b: [[number, number], [number, number]], o: object) => void } } | null)?.getMap?.();
    if (!map || !mapReadyRef.current) { pendingFitRef.current = { list, top, extraBottom, sempre, salvati }; return; }
    pendingFitRef.current = null;
    // Un risultato lontanissimo dagli altri non allarga la mappa (revisore del 1/11, 05c: a tutta Roma).
    // Revisore 4/11 sera: anche sui salvati "sempre" (la tua posizione) entra nell'inquadratura.
    const inquadrati = salvati ? [...list, ...sempre] : [...puntiDaInquadrare(list), ...sempre];
    const lngs = inquadrati.map((p) => p.lng);
    const lats = inquadrati.map((p) => p.lat);
    const h = typeof window !== "undefined" ? window.innerHeight : 800;
    // Parte libera sopra le card: barra in basso (64) + margine (12) + card (~200) + frase sopra le card
    // (~52) + spazio per il nome sotto il segnalino (~30). Prima era metà schermo: con le card più basse
    // i segnalini restavano schiacciati in alto.
    // Revisore 4/11 sera: con la pillola "N dei tuoi salvati" sopra le card servono 60 px in più sotto,
    // a ogni inquadratura (anche dopo un filtro), altrimenti la pillola copriva il nome della prima card.
    const conPillola = !salvati && aiSearch !== null && dalSalvatiVisti.length > 0;
    const bottom = Math.min(Math.round(h * 0.5), 358) + (conPillola ? Math.max(extraBottom, 60) : extraBottom);
    try {
      map.fitBounds(
        [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
        // Da computer niente carosello né barra sopra la mappa: margini uguali su tutti i lati.
        // Più risultati vicini (pochi isolati): si avvicina di più (fino a 16), così i segnalini si separano.
        { padding: isDesktop() ? { top: 90, bottom: 60, left: 60, right: 60 } : { top, bottom, left: salvati ? 64 : 48, right: salvati ? 64 : 48 }, maxZoom: zoomMax ?? (inquadrati.length >= 3 ? 16 : 15), duration: 900 },
      );
    } catch {
      // mappa non pronta: si lascia la vista com'è
    }
  };

  // Mappa dei salvati per zone (revisore 2/11: con salvati a Roma e Milano inquadrava l'Italia intera con
  // un solo gruppo). Si parte dalla zona dove sei (se hai salvati entro 30 km) o da quella con più salvati;
  // margine in alto sotto il campo e le zone.
  // Il carosello va sul primo posto della zona, così card e mappa parlano della stessa città.
  // La card a fuoco è la prima della zona nell'ordine della lista (le card ora sono solo di quella zona).
  const inquadraZona = (z: Zona<Place>) => {
    setZonaMappa(z.nome);
    const ids = new Set(z.posti.map((p) => p.id));
    let primo = (ordineLista ?? []).find((id) => ids.has(id)) ?? z.posti[0]?.id;
    // Revisore 5/11: con "Più vicini" la card a fuoco è la più vicina a te o, se la città è un'altra, al suo centro
    // (stesso ordine delle card).
    if (savedNearest && userPos && z.posti.length > 0) {
      const lontana = z.posti.every((p) => distanceMeters(userPos, p) > 50_000);
      const m = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; };
      const da = lontana ? { lat: m(z.posti.map((p) => p.lat)), lng: m(z.posti.map((p) => p.lng)) } : userPos;
      const chiuso = (p: Place) => (p.businessStatus === "CLOSED_PERMANENTLY" ? 1 : 0);
      primo = [...z.posti].sort((a, b) => chiuso(a) - chiuso(b) || distanceMeters(da, a) - distanceMeters(da, b))[0].id;
    }
    if (primo) setFocusedId(primo);
    fitToPlaces(z.posti, 170, 0, [], true);
  };
  // Revisore 3/11 (quarto): la mappa segue l'ordine della lista (con "Vicino" la prima card è il più vicino)
  // e, con la posizione nota, inquadra i 5 posti più vicini insieme a te invece di tutta la città.
  // Revisore 3/11 (quinto): se il primo della lista è lontano (oltre 50 km, es. ordine "Recenti" con un
  // posto di Milano da Roma) la mappa va sulla sua zona, non sui vicini: card e mappa parlano dello stesso posto.
  const apriMappaSalvati = (order?: string[]) => {
    setSalvatiMappa(true);
    const byId: Record<string, Place> = Object.fromEntries(displayedPlaces.map((p) => [p.id, p]));
    const primo = order && order.length > 0 ? byId[order[0]] : undefined;
    setOrdineLista(order && order.length > 0 ? order : null);
    if (order && order.length > 0) { setCarouselOrder(order); setFocusedId(order[0]); }
    if (primo) {
      if (userPos && distanceMeters(userPos, primo) < 50_000) {
        const vicini = order!.map((id) => byId[id]).filter((p): p is Place => !!p)
          // Revisore 3/11 (settimo): i primi 5 vicini nell'ordine della lista (che ha già i 👎 in fondo),
          // così le card in vista sono quelle inquadrate.
          // Revisore 5/11: all'apertura si vedono tutti i salvati della tua città (come Places con una lista),
          // non solo i 5 più vicini: con "Roma 12" se ne vedevano 8 e gli altri erano fuori schermo.
          .filter((p) => distanceMeters(userPos, p) < 50_000);
        // Il primo della lista resta sempre dentro l'inquadratura.
        if (!vicini.some((p) => p.id === primo.id)) vicini.push(primo);
        // La zona del primo resta accesa (4/11): prima nessuna pillola era accesa e le card erano di tutte le città.
        const zonaPrimo = zoneDeiSalvati(displayedPlaces).find((z) => z.posti.some((p) => p.id === primo.id));
        if (zonaPrimo) setZonaMappa(zonaPrimo.nome);
        fitToPlaces(vicini, 170, 0, [userPos], true);
        return;
      }
      const zona = zoneDeiSalvati(displayedPlaces).find((z) => z.posti.some((p) => p.id === primo.id));
      if (zona) setZonaMappa(zona.nome);
      const citta = cityFromAddress(primo.address);
      const stessaCitta = citta ? displayedPlaces.filter((p) => cityFromAddress(p.address) === citta) : [];
      fitToPlaces(zona?.posti ?? (stessaCitta.length > 0 ? stessaCitta : [primo]), 170, 0, [], true);
      return;
    }
    const z = zonaIniziale(zoneDeiSalvati(displayedPlaces), userPos);
    if (z) inquadraZona(z);
    else fitToPlaces(displayedPlaces, 170, 0, [], true);
  };
  const cercaSalvati = (pill: boolean) => (
    <input
      type="search"
      value={savedQuery}
      onChange={(e) => {
        const v = e.target.value;
        setSavedQuery(v); setClusterPlaces(null);
        // Dopo una pausa la mappa va sui salvati trovati ("il giapponese di Milano" da Roma).
        if (savedFitTimer.current) clearTimeout(savedFitTimer.current);
        savedFitTimer.current = setTimeout(() => {
          const found = filterSaved(savedPlaces, activeTag, activeCity, v);
          if (v.trim() && found.length > 0) fitToPlaces(found, 170, 0, [], true);
        }, 600);
      }}
      placeholder="Cerca nei tuoi posti"
      aria-label="Cerca tra i salvati"
      className={pill
        ? "min-h-11 min-w-0 flex-1 bg-transparent text-base font-sans text-text placeholder:text-text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        : "min-h-10 min-w-0 flex-1 rounded-btn border border-border bg-white px-3 text-base font-sans text-text placeholder:text-text-muted focus:border-brand focus:outline-none"}
    />
  );
  // Torna alla lista dei salvati (la schermata principale di "Salvati").
  const vediLista = (pill: boolean) => (
    <button
      type="button"
      data-testid="salvati-vedi-lista"
      aria-label="Vedi la lista"
      onClick={() => setSalvatiMappa(false)}
      className={pill
        ? "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-brand shadow-float active:scale-95"
        : "flex h-10 w-10 shrink-0 items-center justify-center rounded-btn border border-border bg-white text-brand active:scale-95"}
    >
      <ListIcon size={18} aria-hidden />
    </button>
  );

  // Ricerca AI in linguaggio naturale (primo tempo: lista Google; verdetti dopo).
  // center: per i link condivisi (?q=…&at=lat,lng), che cercano nel punto di chi ha condiviso.
  // "Altri come questo" in corso: posto di partenza, id da escludere e frase vera della ricerca.
  const simileRef = useRef<{ nome: string; escludi: string[]; query: string } | null>(null);
  // Mentre si scrive nella barra: dopo una pausa di 700 ms l'AI capisce già la frase (nessuna
  // chiamata Google). All'Invio la ricerca parte subito su Google.
  useEffect(() => {
    if (view !== "all" || aiQuery.trim().length < 8) return;
    // "Altri come Nome" è un'etichetta, non una frase da capire: la ricerca vera è già partita.
    if (simileRef.current && aiQuery.trim() === `Altri come ${simileRef.current.nome}`) return;
    const t = setTimeout(() => prefetchIntent(aiQuery), 700);
    return () => clearTimeout(t);
  }, [aiQuery, view]);

  // Nessuna chiamata Google; ogni errore (429, 503, rete) lascia solo i risultati, senza messaggi.
  const chiediSalvati = async (q: string, ticket: number, at: { lat: number; lng: number }, daMemoria = false) => {
    // Revisori 8/11: riaprendo la ricerca dalla memoria (ricarica, Indietro) niente seconda chiamata all'AI.
    const memoKey = chiaveRicerca("/api/salvati/chiedi", { u: userId, q: q.trim() });
    const memo = daMemoria ? ricordata<{ scelti?: unknown }>(memoKey) : null;
    if (memo) {
      if (searchSeq.current === ticket && Array.isArray(memo.scelti)) setDalSalvati({ ticket, at, scelti: memo.scelti });
      return;
    }
    try {
      const res = await fetch("/api/salvati/chiedi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domanda: q, da: "ricerca" }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.scelti)) ricorda(memoKey, { scelti: data.scelti });
      if (searchSeq.current !== ticket || !Array.isArray(data?.scelti)) return;
      setDalSalvati({ ticket, at, scelti: data.scelti });
    } catch {
      // rete: niente riga, la ricerca resta com'è
    }
  };

  // D25: quando la ricerca nell'indirizzo non è più quella a schermo (✕, filtri, Sorprendimi, un'altra
  // ricerca), ?q= si toglie, così ricaricare non riapre una ricerca chiusa.
  const ricercaInIndirizzo = useRef<number | null>(null);
  const aiSearchIdUrl = aiSearch?.id ?? null;
  useEffect(() => {
    if (ricercaInIndirizzo.current == null || aiSearchIdUrl === ricercaInIndirizzo.current) return;
    ricercaInIndirizzo.current = null;
    scriviRicercaInIndirizzo(null);
  }, [aiSearchIdUrl]);

  // Dalla home (/mappa?q=…) la ricerca parte prima che i salvati siano letti: si chiede appena arrivano.
  const aiSearchId = aiSearch?.id ?? null;
  const aiSearchQuery = aiSearch?.query ?? null;
  useEffect(() => {
    if (aiSearchId == null || !aiSearchQuery || chiestoPer.current === aiSearchId || ricercaMondo.current !== aiSearchId) return;
    if (view !== "all" || !salvatiRicercaOn || userId == null || savedPlaces.length < 3 || searchSeq.current !== aiSearchId) return;
    chiestoPer.current = aiSearchId;
    void chiediSalvati(aiSearchQuery, aiSearchId, { lat: viewState.latitude, lng: viewState.longitude }, daMemoriaPer.current === aiSearchId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- una volta per ricerca, quando ricerca e salvati ci sono
  }, [aiSearchId, aiSearchQuery, savedPlaces.length, view, salvatiRicercaOn, userId]);

  // opts.mondo: ricerca nel mondo anche se si parte dai salvati (la vista passa a "all" nello stesso
  // tocco, ma qui `view` è ancora quella di prima). opts.simile: "Altri come questo" (proposta 27).
  const runAISearch = async (qScritta: string, center?: { lat: number; lng: number }, optsDati: { mondo?: boolean; simile?: { nome: string; escludi: string[] }; daMemoria?: boolean } = {}) => {
    // "Altri come Nome" nella barra (minore del collaudo del 31/10): reinviata così com'è, è ancora
    // la ricerca dei simili, con la sua frase vera e il posto di partenza escluso.
    const s = simileRef.current;
    const daBarra = !optsDati.simile && s != null && qScritta.trim() === `Altri come ${s.nome}`;
    const q = daBarra ? s.query : qScritta;
    const opts = daBarra ? { ...optsDati, simile: { nome: s.nome, escludi: s.escludi } } : optsDati;
    // Un'altra ricerca chiude "Altri come": l'etichetta scritta a mano dopo non la riapre (collaudo 31/10).
    if (!opts.simile) simileRef.current = null;
    const at = center ?? { lat: viewState.latitude, lng: viewState.longitude };
    const mondo = opts.mondo === true || view === "all";
    // Il numero della ricerca si prende SUBITO: una risposta arrivata dopo ✕, un'altra ricerca
    // o i filtri ha un numero vecchio e si scarta.
    const ticket = ++searchSeq.current;
    setDalSalvati(null);
    // "Altri come questo" non chiede ai salvati, nemmeno dall'effetto qui sopra (prova in produzione
    // del 1/11: "Dai tuoi salvati" riproponeva il posto da cui si era partiti).
    ricercaMondo.current = mondo && !opts.simile ? ticket : null;
    // L'avviso "A 250 m c'è…" non torna a coprire la mappa quando si chiude la ricerca.
    setNearbySaved(null);
    daMemoriaPer.current = opts.daMemoria ? ticket : null;
    if (mondo && !opts.simile && salvatiRicercaOn && userId != null && savedPlaces.length >= 3) { chiestoPer.current = ticket; void chiediSalvati(q, ticket, at, opts.daMemoria === true); }
    setLoadingVerdicts(false);
    setAiSearching(true);
      setAiError(null);
      try {
        // D25 (prova dell'8/11): la stessa ricerca, nello stesso punto, negli ultimi minuti è già nel
        // telefono (ricarica, Indietro): si riusa senza chiamare Google né l'AI.
        const memoKey = mondo ? chiaveRicerca("/api/search", { u: userId, q: q.trim(), lat: arrotonda(at.lat), lng: arrotonda(at.lng) }) : null;
        // Stessa forma libera della risposta di /api/search (res.json()).
        // Solo riaprendo la pagina (opts.daMemoria): una ricerca rifatta a mano chiede sempre risposte fresche.
        let data: Awaited<ReturnType<Response["json"]>> = memoKey && opts.daMemoria ? ricordata(memoKey) : null;
        if (data) {
          rememberFirme(data?.risultati);
        } else {
          // Frase già capita mentre si scriveva: la ricerca non riaspetta l'AI (~1-2 s in meno).
          const intent = mondo ? await intentFor(q) : null;
          if (searchSeq.current !== ticket) return;
          const res = await fetch("/api/search", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              query: q,
              source: mondo ? "world" : "saved",
              searchIntent: "natural",
              phase: "fast",
              ...(intent && { intent, intentQuery: q.trim() }),
              lat: at.lat,
              lng: at.lng,
            }),
          });
          data = await res.json();
          rememberFirme(data?.risultati);
          if (searchSeq.current !== ticket) return;
          if (!res.ok) {
            setAiError(data.error ?? "Qualcosa è andato storto. Riprova.");
            return;
          }
          if (memoKey) ricorda(memoKey, data);
        }
        if (searchSeq.current !== ticket) return;
        // La ricerca resta nell'indirizzo (/mappa?q=…&at=…): ricaricare o tornare indietro la ritrova.
        if (mondo && !opts.simile) { scriviRicercaInIndirizzo(q, at); ricercaInIndirizzo.current = ticket; }
        type RawPlace = {
          id: string; name: string; businessStatus?: string | null; category: string | null; lat: number | null; lng: number | null;
          rating: number | null; priceLevel: number | null; address: string | null;
          userRatingCount: number | null; openNow: boolean | null; websiteUri: string | null; phone: string | null;
          selectedReviews: { text: string }[] | null; synthesis: string | null; tags: string[] | null; verdict: string | null;
          goFor: string[] | null; dontExpect: string[] | null; matchReason: string | null; perTe?: string | null; requisiti?: { r: string; prova: string }[] | null; glutine?: Glutine | null; photoRef?: string | null; photoAuthor?: string | null; editorialSummary?: string | null; orari?: Orari | null; types?: string[] | null; recensioniN?: number | null; recensioneUltima?: string | null;
        };
        // "Altri come questo": il posto di partenza non torna tra i risultati (stesso id o stesso nome).
        const fuori = new Set(opts.simile?.escludi ?? []);
        const nomeFuori = opts.simile ? nomeChiave(opts.simile.nome) : null;
        const raw: RawPlace[] = (data.risultati ?? []).filter((p: RawPlace) => p.lat != null && p.lng != null && !fuori.has(p.id) && (nomeFuori == null || nomeChiave(p.name) !== nomeFuori));
        const places: Place[] = raw.map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          address: p.address ?? null,
          lat: p.lat as number,
          lng: p.lng as number,
          tags: null,
          note: null,
          rating: p.rating ?? null,
          priceLevel: p.priceLevel ?? null,
          types: p.types ?? null,
          // Revisore 15/11: lo stato Google arriva anche alle card dei risultati ("Chiuso per ora"; "Scegli tra 3" non li sceglie).
          businessStatus: p.businessStatus ?? null,
        }));
        const details: Record<string, VenueDetails> = {};
        for (const p of raw) {
          details[p.id] = {
            userRatingCount: p.userRatingCount ?? null,
            openNow: p.openNow ?? null,
            orari: p.orari ?? null,
            websiteUri: p.websiteUri ?? null,
            phone: p.phone ?? null,
            selectedReviews: p.selectedReviews ?? null,
            synthesis: p.synthesis ?? null,
            tags: p.tags ?? null,
            verdict: p.verdict ?? null,
            goFor: p.goFor ?? null,
            dontExpect: p.dontExpect ?? null,
            matchReason: p.matchReason ?? null,
          perTe: p.perTe ?? null,
          requisiti: p.requisiti ?? null,
          glutine: p.glutine ?? null,
            photoRef: p.photoRef ?? null,
            photoAuthor: p.photoAuthor ?? null,
            editorialSummary: p.editorialSummary ?? null,
            recensioniN: p.recensioniN ?? null,
            recensioneUltima: p.recensioneUltima ?? null,
          };
        }
        const id = ticket;
        setClusterPlaces(null); setFilterError(null);
        setAiSearch({ risultati: places, filtri: data.filtri_usati, id, query: q, simileA: opts.simile?.nome, daParte: senzaNome(data.da_parte ?? null, nomeFuori) });
        setVenueDetails({ ...catalogoSynthRef.current, ...savedSynthRef.current, ...details }); setFilters(EMPTY_FILTERS);
        dispatch({ type: "OPEN_LIST" });
        setQuickFilters(new Set());
      setMovedSinceSearch(false);
      if (mondo && !opts.simile) saveRecentSearch(q);
      // Distanze solo se hanno senso: senza la posizione del telefono si misura dal centro della mappa,
      // e cercando "a Milano" con la mappa su Roma ogni card diceva "479 km".
      const nearAt = places.filter((p) => distanceMeters(at, p) < 20_000).length;
      setSearchOrigin(userPos || nearAt >= places.length / 2 ? at : null);
      // Il primo risultato (la prima card) resta sempre in vista, anche se è lontano dagli altri (4/11:
      // "Da Cesare al Casaletto" a 2,9 km era la card a fuoco senza segnalino sulla mappa).
      // Lorenzo 5/11 ("prima la posizione dei cerchi, poi da soli li ha rimodificati"): un solo movimento. Lo spazio
      // della pillola "N dei tuoi salvati" (arriva dopo) si tiene già qui, così non serve una seconda inquadratura.
      // 94 = pillola (60) + nome sotto il segnalino (34): stessa misura del controllo "prima card coperta" più sotto,
      // che altrimenti scattava quasi sempre e rifaceva l'inquadratura (terzo revisore 5/11).
      fitToPlaces(places, 236, savedPlaces.length > 0 ? 94 : 0, places.slice(0, 1));
      void loadVerdicts(id, q, data.sintesi_pendente ?? null, opts.daMemoria === true);
      } catch {
        setAiError("Errore di rete. Controlla la connessione e riprova.");
      } finally {
        if (searchSeq.current === ticket) setAiSearching(false);
      }

  };

  // "Altri come questo" (proposta 27): dalla scheda di un posto che ti è piaciuto, la ricerca nel mondo
  // con i suoi tratti, attorno al posto. Costa quanto una ricerca scritta a mano (1 Google, 1 Haiku).
  const altriCome = (p: Place) => {
    const uuid = resolveUuid(p.id);
    const d = venueDetails[p.id] ?? (uuid ? venueDetails[uuid] : undefined);
    const q = queryAltriCome({ name: p.name, category: p.category, address: p.address, goFor: d?.goFor ?? null, tags: d?.tags ?? null });
    const gid = Object.keys(placeUuids).find((g) => placeUuids[g] === uuid);
    const escludi = [p.id, uuid, gid].filter((x): x is string => x != null);
    trackFeature("altri_come");
    // Chiudendo la scheda la mappa tornerebbe alla vista di prima (dalla mappa dei salvati: l'Italia
    // intera) sopra il centraggio sui risultati: qui la vista di prima non serve più.
    viewBeforeVenue.current = null;
    simileRef.current = { nome: p.name, escludi, query: q };
    setSalvatiMappa(false); setView("all"); setActiveTag(null); setActiveCity(null); setSavedQuery(""); setClusterPlaces(null); setFilterError(null);
    setWelcomeDismissed(true); setIdeasOpen(false);
    setAiQuery(`Altri come ${p.name}`);
    setViewState((v) => ({ ...v, latitude: p.lat, longitude: p.lng, zoom: 13 }));
    void runAISearch(q, { lat: p.lat, lng: p.lng }, { mondo: true, simile: { nome: p.name, escludi } });
  };

  // Posizione per "Vicino a me" e il raggio "da me": chiesta solo a un tocco dell'utente, con una
  // spiegazione umana se il telefono la nega (null = si continua senza).
  const askPosition = (): Promise<{ lat: number; lng: number } | null> => new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoState("unavailable");
      setFilterError("Questo telefono non mi dice dove sei: sposta la mappa sulla zona che ti interessa, oppure scrivila nei Filtri.");
      resolve(null);
      return;
    }
    setGeoState("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserPos(here);
        setGeoState("idle");
        resolve(here);
      },
      (err) => {
        const denied = err.code === err.PERMISSION_DENIED;
        setGeoState(denied ? "denied" : "unavailable");
        setFilterError(denied
          ? "Per cercare vicino a te mi serve la posizione: attivala nelle impostazioni del browser. Intanto cerco intorno al centro della mappa."
          : "Non riesco a trovare la tua posizione: cerco intorno al centro della mappa.");
        resolve(null);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  });

  // "📍 Vicino a me, aperto adesso" (piano 2.1): i Filtri con aperto ora + 1 km da me e la frase
  // adatta all'ora. Una sola ricerca Google, come un'applicazione dei Filtri.
  const searchNearNow = () => {
    const near = nearNowQuery(new Date());
    const f: Filters = { ...EMPTY_FILTERS, openNowOnly: true, radiusKm: 1, radiusFrom: "me" };
    trackFeature("vicino_adesso");
    setIdeasOpen(false);
    setClusterPlaces(null);
    setFilterError(null);
    setFilters(f);
    void runFilteredSearch(f, { query: near.query });
  };

  // Posizione: chiesta solo quando l'utente tocca il pulsante (mai al caricamento).
  const goToMyPosition = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) { setGeoState("unavailable"); return; }
    setGeoState("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setViewState((v) => ({ ...v, latitude: pos.coords.latitude, longitude: pos.coords.longitude, zoom: 14 }));
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        showNearby(nearestWanted(savedPlaces, here));
        setGeoState("idle");
        setWelcomeDismissed(true);
      },
      (err) => {
        const denied = err.code === err.PERMISSION_DENIED;
        setGeoState(denied ? "denied" : "unavailable");
        // A card iniziale chiusa il messaggio non si vedrebbe: avviso in sovrimpressione.
        if (welcomeHidden) setFilterError(denied ? "Non ho il permesso di vedere dove sei: attivalo nelle impostazioni del browser, oppure scrivi la zona (es. “a Trastevere”)." : "Non riesco a trovare la tua posizione: scrivi la zona (es. “a Trastevere”).");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  // Secondo tempo della ricerca AI: verdetti e motivi arrivano dopo la lista.
  // Se nel frattempo l'utente ha cambiato o azzerato la ricerca (id diverso) si scarta.
  const loadVerdicts = async (id: number, searchedQuery: string, pending: PendingSynthesis | null, daMemoria = false) => {
    if (!pending) { if (searchSeq.current === id) setLoadingVerdicts(false); return; }
    setLoadingVerdicts(true);
    let consiglioPartito = false;
    if (consiglioOn && vuoleConsiglio(searchedQuery)) { setConsiglioAtteso(id); setConsiglioChiesto(id); }
    try {
      type VerdictReply = { dettagli?: Record<string, Partial<VenueDetails>>; esclusi?: string[]; livelli?: Record<string, string> };
      // A gruppi in parallelo (le prime 2 card arrivano per prime, ~3-4 s): ogni verdetto si mostra
      // appena pronto; esclusioni e ordine si applicano una volta sola, a gruppi arrivati.
      const groups = pending.gruppi?.length ? pending.gruppi : [{ places: pending.places, token: pending.token }];
      // Un gruppo perso (errore del server, rete, AI che non risponde) si richiede UNA volta: il 19/10 dal
      // vivo un 502 lasciava una trattoria di Trastevere senza verdetto (VISIONE: il verdetto c'è SEMPRE).
      const fetchGroup = async (g: { places: unknown[]; token: string }): Promise<VerdictReply | null> => {
        // Verdetti già scritti per questa ricerca (ricarica, Indietro: D25): niente seconda chiamata all'AI.
        const memoKey = chiaveRicerca("/api/search/synthesis", { u: userId, q: searchedQuery, token: g.token });
        const memo = daMemoria ? ricordata<VerdictReply>(memoKey) : null;
        if (memo) return memo;
        for (let attempt = 0; attempt < 2; attempt++) {
          if (attempt > 0) await new Promise((r) => setTimeout(r, 700));
          if (searchSeq.current !== id) return null;
          try {
            const res = await fetch("/api/search/synthesis", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ query: searchedQuery, places: g.places, token: g.token }),
            });
            if (res.status >= 400 && res.status < 500) return null; // richiesta rifiutata: riprovare non serve
            if (!res.ok) continue;
            const part: VerdictReply = await res.json();
            if (Object.keys(part.dettagli ?? {}).length > 0) { ricorda(memoKey, part); return part; }
            if (attempt === 1) return part;
          } catch {
            // rete: si riprova una volta
          }
        }
        return null;
      };
      const replies = await Promise.all(groups.map(async (g): Promise<VerdictReply | null> => {
        try {
          const part = await fetchGroup(g);
          if (!part || searchSeq.current !== id) return null;
          setVenueDetails((prev) => {
            const next = { ...prev };
            for (const [pid, d] of Object.entries(part.dettagli ?? {})) {
              next[pid] = { ...(prev[pid] as VenueDetails), ...d } as VenueDetails;
            }
            return next;
          });
          return part;
        } catch {
          return null; // un gruppo perso non ferma gli altri: quelle card restano con i dati Google
        }
      }));
      if (searchSeq.current !== id) return;
      const esclusi = new Set(replies.flatMap((r) => r?.esclusi ?? []));
      // Frase da chat: l'AI sceglie un posto tra quelli rimasti, coi verdetti appena scritti (in parallelo
      // all'ordine qui sotto; non sposta nessuna card). Se non risponde, resta la frase di sempre.
      if (consiglioOn && vuoleConsiglio(searchedQuery) && replies.some((r) => r && Object.keys(r.dettagli ?? {}).length > 0)) {
        consiglioPartito = true;
        // Candidati: i posti rimasti, senza quelli messi in fondo (molto famosi, fuori zona, sopra il budget, gusti).
        const dp = aiSearchRef.current?.id === id ? aiSearchRef.current.daParte : null;
        const inFondo = new Set([...(dp?.turistici ?? []), ...(dp?.fuori_zona ?? []), ...(dp?.budget ?? []), ...(dp?.gusti ?? [])]);
        const tutti = (pending.places as { id?: unknown; name?: unknown }[]).filter((p): p is { id: string; name: string } => typeof p.id === "string" && typeof p.name === "string");
        const buoni = tutti.filter((p) => !esclusi.has(p.id) && !inFondo.has(p.name)).map((p) => p.id);
        const rimasti = buoni.length >= 2 ? buoni : tutti.filter((p) => !esclusi.has(p.id)).map((p) => p.id);
        // Revisori 8/11: riaprendo la ricerca dalla memoria il consiglio torna da lì, senza richiamare l'AI.
        // (Secondo revisore 8/11: oggi alla ricarica il consiglio, che è in prova, non viene richiesto affatto; resta per quando si accende.)
        const consiglioKey = chiaveRicerca("/api/search/consiglio", { u: userId, q: searchedQuery, token: pending.token });
        type ConsiglioReply = { consiglio?: { id: string; perche: string } | null } | null;
        const consiglioMemo = daMemoria ? ricordata<{ consiglio?: { id: string; perche: string } | null }>(consiglioKey) : null;
        (consiglioMemo ? Promise.resolve<ConsiglioReply>(consiglioMemo) : fetch("/api/search/consiglio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: searchedQuery, places: pending.places, token: pending.token, ids: rimasti,
            livelli: Object.assign({}, ...replies.map((r) => r?.livelli ?? {})),
          }),
        }).then((r) => (r.ok ? r.json() : null)).then((d: ConsiglioReply) => {
          if (d?.consiglio?.id) ricorda(consiglioKey, { consiglio: d.consiglio });
          return d;
        })).then((d: ConsiglioReply) => {
          if (searchSeq.current === id && d?.consiglio?.id) setConsiglio({ ticket: id, ...d.consiglio });
        }).catch(() => {}).finally(() => setConsiglioAtteso((t) => (t === id ? null : t)));
      }
      const livelli: Record<string, string> = Object.assign({}, ...replies.map((r) => r?.livelli ?? {}));
      if (esclusi.size > 0 || Object.keys(livelli).length > 0) {
        setAiSearch((prev) => {
          if (!prev || prev.id !== id) return prev;
          // Ordine fermo per le card già viste (correzione 8 del giro del 1/11): la prima card, quelle su
          // cui l'utente si è fermato e tutte quelle prima. Da computer (lista verticale) e con la lista
          // vecchia se ne vedono più insieme: le prime 3. Con la scheda aperta non si sposta niente
          // (le frecce "‹ 2 di 8 ›" seguono l'ordine della lista).
          const seen = seenIdsRef.current.search === id ? seenIdsRef.current.ids : new Set<string>();
          const open = openVenueIdRef.current;
          let fermi = isDesktop() || listVariant !== "b" ? 3 : 1;
          prev.risultati.forEach((p, i) => { if (seen.has(p.id) || p.id === open) fermi = Math.max(fermi, i + 1); });
          if (open != null) fermi = prev.risultati.length;
          // Se l'AI scartasse tutti i locali (sommando i gruppi) non si esclude niente: nel dubbio il locale resta.
          const fuori = prev.risultati.every((p) => esclusi.has(p.id)) ? new Set<string>() : esclusi;
          const visti = prev.risultati.slice(0, fermi);
          // Esclusioni approvate (Lorenzo 10/10): i locali chiaramente fuori tema non ancora visti spariscono
          // come prima; quelli già visti restano al loro posto con "Poco in tema" sulla card (nessun salto).
          const fuoriTema = visti.filter((p) => fuori.has(p.id)).map((p) => p.id);
          if (fuoriTema.length > 0) console.info(`[ricerca] fuori tema lasciati al loro posto perché già visti: ${fuoriTema.join(", ")}`);
          // Ordine per quanto il locale è adatto alla richiesta (giudizio di Haiku sulle recensioni), solo
          // tra le card non ancora viste: "alto" prima, "basso" dopo, a parità resta l'ordine di Google.
          // I locali già messi da parte (molto famosi, fuori tema) restano in fondo: il giudizio non li riporta su.
          const aside = new Set([...(prev.daParte?.turistici ?? []), ...(prev.daParte?.fuori_tema ?? []), ...(prev.daParte?.fuori_zona ?? []), ...(prev.daParte?.gusti ?? []), ...(prev.daParte?.budget ?? [])]);
          const rank = (p: Place) => aside.has(p.name) ? 3 : livelli[p.id] === "alto" ? 0 : livelli[p.id] === "basso" ? 2 : 1;
          const dopo = prev.risultati.slice(fermi).filter((p) => !fuori.has(p.id))
            .map((p, i) => ({ p, i })).sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i).map((x) => x.p);
          // Il numero nella pillola cala (12 → 10): lo si dice, con i nomi dietro la pillola (revisore del 1/11).
          const tolti = prev.risultati.slice(fermi).filter((p) => fuori.has(p.id)).map((p) => p.name);
          // Proposta 46 (revisore 20/11): il più famoso abbassato non torna tra i primi 3 con il giudizio dell'AI,
          // e se sparisce (tolto) la frase non parla più di lui. Per id (21/11).
          const ab = new Set(prev.daParte?.abbassati ?? []);
          let nuova = [...visti, ...dopo];
          if (ab.size > 0) {
            const altri = nuova.filter((p) => !ab.has(p.id));
            const su = nuova.filter((p) => ab.has(p.id));
            if (altri.length >= 3) {
              const out = [...altri];
              for (const p of su) out.splice(Math.min(out.length, Math.max(3, nuova.indexOf(p))), 0, p);
              nuova = out;
            }
          }
          const daParte = prev.daParte && ab.size > 0 ? { ...prev.daParte, abbassati: [...ab].filter((id) => nuova.some((p) => p.id === id)) } : prev.daParte;
          return { ...prev, daParte, risultati: nuova, fuoriTema: [...new Set([...(prev.fuoriTema ?? []), ...fuoriTema])], tolti: [...new Set([...(prev.tolti ?? []), ...tolti])] };
        });
      }
    } catch {
      // Degrada: la lista Google resta, senza verdetti.
    } finally {
      if (searchSeq.current === id) setLoadingVerdicts(false);
      if (!consiglioPartito) setConsiglioAtteso((t) => (t === id ? null : t));
    }
  };

  // Esc (da computer) chiude la finestra più in alto: Salva, scheda, filtri, articolo, pannello.
  const closeTopmost = useRef<() => void>(() => {});
  useEffect(() => {
    closeTopmost.current = () => {
      if (pendingSavePlaceId) { setPendingSavePlaceId(null); setPendingSaveTags([]); return; }
      if (pendingEditPlace) { setPendingEditPlace(null); return; }
      if (overlay.kind === "venue" || overlay.kind === "filters" || overlay.kind === "ai") { dispatch({ type: "CLOSE" }); return; }
      if (articleOpen) {
        // L'articolo ha una voce nella cronologia: si chiude tornando indietro.
        if (window.history.state?.articolo) window.history.back();
        else setArticleOpen(false);
      }
    };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Nei campi di testo Esc lascia fare al campo (es. annullare il tag nuovo).
      if ((e.target as HTMLElement | null)?.closest("input, textarea")) return;
      closeTopmost.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Tocco su "Salvati" / "Mappa" nella barra in basso mentre si è già sulla mappa: la pagina
  // non si ricarica, cambia solo ?vista=… e la mappa segue.
  const vistaParam = useSearchParams().get("vista");
  const lastVista = useRef(vistaParam);
  useEffect(() => {
    if (lastVista.current === vistaParam) return;
    lastVista.current = vistaParam;
    // Fuori dal ciclo dell'effetto, come gli altri arrivi dall'indirizzo.
    if (vistaParam === "salvati" && view !== "saved") {
      setTimeout(() => {
        clearAiSearch(); setAiQuery(""); setClusterPlaces(null); setFilterError(null); setSalvatiMappa(false);
        setView("saved"); dispatch({ type: "OPEN_LIST" });
      }, 0);
    } else if (vistaParam !== "salvati" && view === "saved") {
      setTimeout(() => { setView("all"); setActiveTag(null); setActiveCity(null); setSavedQuery(""); dispatch({ type: "RESET" }); }, 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- segue solo l'indirizzo
  }, [vistaParam]);

  // L'indirizzo dice se si stanno guardando i salvati (?vista=salvati): la barra in basso accende "Salvati".
  // Solo quando la vista cambia davvero, non al primo disegno: lì è l'indirizzo a decidere la vista
  // (vedi sotto). Si confronta con la vista precedente e non con un "già fatto": in sviluppo React
  // esegue due volte gli effetti al montaggio e la seconda volta toglieva ?vista=salvati appena
  // arrivati dalla barra in basso, e la mappa rimbalzava tra Esplora e Salvati.
  const syncedView = useRef(view);
  useEffect(() => {
    if (syncedView.current === view) return;
    syncedView.current = view;
    const params = new URLSearchParams(window.location.search);
    if ((params.get("vista") === "salvati") === (view === "saved")) return;
    if (view === "saved") params.set("vista", "salvati");
    else params.delete("vista");
    const rest = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}`);
  }, [view]);

  // La voce già accesa nella barra in basso, toccata di nuovo (src/components/nav-bar.tsx): "Salvati"
  // riapre l'elenco dei salvati, "Mappa" torna a Esplora pulita. Prima lo facevano i pulsanti in alto.
  useEffect(() => {
    const onBarra = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id === "salvati") {
        setSalvatiMappa(false); setView("saved"); clearAiSearch(); setAiQuery(""); setClusterPlaces(null); setFilterError(null); dispatch({ type: "OPEN_LIST" });
      } else if (id === "esplora") {
        setView("all"); setActiveTag(null); setActiveCity(null); setSavedQuery(""); clearAiSearch(); setAiQuery(""); setClusterPlaces(null); setFilterError(null); dispatch({ type: "RESET" });
      }
    };
    window.addEventListener("mapetite:barra", onBarra);
    return () => window.removeEventListener("mapetite:barra", onBarra);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo setter e azioni senza stato proprio
  }, []);

  // Link a una ricerca (/mappa?q=…&at=lat,lng): la rifà una volta all'apertura, nello stesso punto.
  // Costa quanto una ricerca scritta a mano. Ricaricando la si ritrova dalla memoria del telefono (D25).
  const sharedSearchDone = useRef(false);
  // La mappa è stata spostata con il dito: la posizione arrivata dopo non la sposta più.
  const touchedMap = useRef(false);
  useEffect(() => {
    if (sharedSearchDone.current) return;
    sharedSearchDone.current = true;
    const params = new URLSearchParams(window.location.search);
    // La mappa riparte da dove era l'ultima volta (non sempre da Roma); un link con "at" o un locale vincono.
    const linked = Boolean(params.get("at") || params.get("sorpresa") || params.get("visto"));
    const last = linked ? null : readLastView();
    if (last) setTimeout(() => setViewState((v) => ({ ...v, latitude: last.lat, longitude: last.lng, zoom: last.zoom })), 0);
    // Posizione già permessa (mai chiesta qui): la mappa parte da dove sei se non c'è un'ultima vista
    // o se l'ultima vista è in un'altra città (oltre 30 km). Lorenzo a Milano, 17/10: mappa su Roma.
    const here = linked ? Promise.resolve(null) : grantedPosition();
    const startHere = (pos: { lat: number; lng: number } | null): pos is { lat: number; lng: number } =>
      pos !== null && (!last || distanceMeters(pos, last) > 30000);
    const plainOpen = ["salvato", "vista", "filtri", "q", "come"].every((k) => !params.get(k));
    void here.then((pos) => {
      if (pos) setUserPos(pos);
      if (!plainOpen || !startHere(pos) || touchedMap.current || searchSeq.current > 0) return;
      setViewState((v) => ({ ...v, latitude: pos.lat, longitude: pos.lng, zoom: 13 }));
    });
    // Dal profilo: /mappa?salvato=UUID apre i salvati e poi la scheda (quando arrivano).
    const savedId = params.get("salvato");
    if (savedId && /^[0-9a-f-]{36}$/i.test(savedId)) {
      openSavedRef.current = savedId;
      const persone = Number(params.get("prenota"));
      const giorno = params.get("giorno");
      const ora = params.get("ora");
      const oggi = new Date();
      const oggiKey = `${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, "0")}-${String(oggi.getDate()).padStart(2, "0")}`;
      openBookRef.current = Number.isInteger(persone) && persone >= 1 && persone <= 20 ? {
        people: persone,
        date: giorno && /^\d{4}-\d{2}-\d{2}$/.test(giorno) && giorno >= oggiKey ? giorno : null,
        time: ora && /^([01]\d|2[0-3]):[0-5]\d$/.test(ora) ? ora : null,
      } : null;
      params.delete("salvato");
      params.delete("prenota");
      params.delete("giorno");
      params.delete("ora");
      const rest = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}`);
      setTimeout(() => { setWelcomeDismissed(true); setView("saved"); dispatch({ type: "OPEN_LIST" }); }, 0);
      return;
    }
    const come = params.get("come");
    if (come != null) {
      params.delete("come");
      const rest = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}`);
    }
    if (come && /^[0-9a-f-]{36}$/i.test(come)) {
      comeRef.current = come;
      setTimeout(() => setWelcomeDismissed(true), 0);
      return;
    }
    // "Salvati" nella barra in basso e scorciatoia dell'app installata: /mappa?vista=salvati apre "I miei salvati".
    // Dal profilo anche già filtrati: &stato=voglio|fatto oppure &tag=<raccolta>.
    // vista=salvati resta nell'indirizzo (così "Salvati" resta acceso in basso); stato e tag si tolgono.
    if (params.get("vista") === "salvati") {
      const stato = params.get("stato");
      const tag = params.get("tag")?.trim().slice(0, 60) || null;
      const startTag = stato === "voglio" ? VISIT_WANT : stato === "fatto" ? VISIT_DONE : tag;
      params.delete("stato");
      params.delete("tag");
      const rest = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}`);
      setTimeout(() => { setWelcomeDismissed(true); setActiveTag(startTag); setView("saved"); dispatch({ type: "OPEN_LIST" }); }, 0);
      return;
    }
    // Dalla home "Oppure cerca con i filtri" (/mappa?filtri=1): apre subito il pannello dei filtri.
    if (params.get("filtri") === "1") {
      params.delete("filtri");
      const rest = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}`);
      setTimeout(() => { setWelcomeDismissed(true); dispatch({ type: "OPEN_FILTERS" }); }, 0);
      return;
    }
    // "Apri scheda" da Sorprendimi (/mappa?sorpresa=<Place ID>): il locale arriva dalla memoria della
    // sorpresa nel telefono (stessa ricerca, nessuna chiamata in più) e si apre la sua scheda.
    const surpriseId = params.get("sorpresa");
    if (surpriseId) {
      params.delete("sorpresa");
      const rest = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}`);
      const hit = surpriseFromMemory(surpriseId.slice(0, 300));
      if (!hit || hit.place.lat == null || hit.place.lng == null) return;
      const p = hit.place;
      rememberFirme([p]);
      const place: Place = {
        id: p.id, name: p.name, category: p.category, address: p.address ?? null, lat: p.lat as number, lng: p.lng as number,
        tags: null, note: null, rating: p.rating ?? null, priceLevel: p.priceLevel ?? null,
      };
      const details: VenueDetails = {
        userRatingCount: p.userRatingCount ?? null, openNow: p.openNow ?? null, orari: p.orari ?? null, websiteUri: p.websiteUri ?? null,
        phone: p.phone ?? null, selectedReviews: p.selectedReviews ?? null, synthesis: null, tags: null,
        verdict: hit.verdict, goFor: null, dontExpect: null, matchReason: null,
        photoRef: p.photoRef ?? null, photoAuthor: p.photoAuthor ?? null, editorialSummary: p.editorialSummary ?? null,
      };
      setTimeout(() => {
        setWelcomeDismissed(true);
        setViewState((v) => ({ ...v, latitude: place.lat, longitude: place.lng, zoom: 15 }));
        setAiSearch({ risultati: [place], filtri: null, id: ++searchSeq.current, query: "Sorprendimi" });
        setVenueDetails((prev) => ({ ...prev, [place.id]: details }));
        setFocusedId(place.id);
        dispatch({ type: "OPEN_VENUE", placeId: place.id });
      }, 0);
      return;
    }
    // «Li hai guardati» dalla home (/mappa?visto=<Place ID>): il posto torna dalla memoria del telefono, con il verdetto
    // se c'era, e si apre la sua scheda. Nessuna ricerca: i fatti che invecchiano (aperto adesso, orari) non si riusano.
    const vistoId = params.get("visto");
    if (vistoId) {
      params.delete("visto");
      const rest = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}`);
      // Anche un posto «tenuto da parte» (proposta 129): il riepilogo dei Salvati e della home lo riapre da qui.
      const dp = postiDaParte().find((x) => x.place.id === vistoId.slice(0, 300));
      const v = vistoDaMemoria(vistoId.slice(0, 300)) ?? (dp ? { ...dp.place, verdict: null, t: dp.t } : null);
      if (!v) return;
      const place: Place = {
        id: v.id, name: v.name, category: v.category, address: v.address, lat: v.lat, lng: v.lng,
        tags: null, note: null, rating: v.rating, priceLevel: v.priceLevel,
      };
      const details: VenueDetails = {
        userRatingCount: null, openNow: null, orari: null, websiteUri: v.websiteUri ?? null, phone: v.phone ?? null, selectedReviews: null, synthesis: null, tags: null,
        verdict: v.verdict, goFor: null, dontExpect: null, matchReason: null, photoRef: v.photoRef ?? null, photoAuthor: v.photoAuthor ?? null, editorialSummary: null,
      };
      setTimeout(() => {
        setWelcomeDismissed(true);
        setViewState((vs) => ({ ...vs, latitude: place.lat, longitude: place.lng, zoom: 15 }));
        setAiSearch({ risultati: [place], filtri: null, id: ++searchSeq.current, query: v.name });
        setVenueDetails((prev) => ({ ...prev, [place.id]: details }));
        setFocusedId(place.id);
        dispatch({ type: "OPEN_VENUE", placeId: place.id });
      }, 0);
      // Minore della 127 (8/12 notte): il verdetto (e «Vai per», «Non aspettarti») dalla cache place_synthesis, già
      // pagata da una ricerca: una lettura su Supabase, zero Google, zero AI. Senza riga in cache la scheda resta com'era.
      void browserClient()
        .then((db) => db.from("place_synthesis").select("synthesis, tags, verdict, go_for, dont_expect").eq("place_id", place.id).maybeSingle())
        .then(({ data: s }) => {
          if (!s || typeof s.verdict !== "string" || !s.verdict.trim()) return;
          setVenueDetails((prev) => {
            const d = prev[place.id];
            if (!d) return prev;
            return {
              ...prev,
              [place.id]: {
                ...d, verdict: d.verdict ?? s.verdict, synthesis: d.synthesis ?? (s.synthesis as string | null) ?? null, tags: d.tags ?? (s.tags as string[] | null) ?? null,
                goFor: d.goFor ?? (s.go_for as string[] | null) ?? null, dontExpect: d.dontExpect ?? (s.dont_expect as string[] | null) ?? null,
              },
            };
          });
        })
        .catch(() => { /* senza rete o senza riga: la scheda resta com'era */ });
      return;
    }
    const q = params.get("q")?.trim().slice(0, 200);
    // meno di 3 caratteri: link troncato o sbagliato, niente ricerca a pagamento
    if (!q || q.length < 3) return;
    const atParts = (params.get("at") ?? "").split(",");
    const [lat, lng] = atParts.map(Number);
    // entrambe le coordinate scritte davvero (Number("") varrebbe 0: Golfo di Guinea)
    const center = atParts.length === 2 && atParts.every((x) => x.trim() !== "") &&
      Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
      ? { lat, lng }
      : undefined;
    const ripetuta = aperturaRipetuta(window.location.href); // prima di togliere q e at dall'indirizzo
    params.delete("q");
    params.delete("at");
    const rest = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}`);
    // D25: ricarica o Indietro. Se la ricerca è ancora nel telefono si riapre com'era (runAISearch la
    // ritrova senza Google); se è scaduta non si rifà da sola: la frase resta nel campo, un tocco la rilancia.
    const inMemoria = center != null && ricordata(chiaveRicerca("/api/search", { u: userId, q, lat: arrotonda(center.lat), lng: arrotonda(center.lng) })) != null;
    if (!inMemoria && ripetuta) {
      setTimeout(() => { setWelcomeDismissed(true); setAiQuery(q); }, 0);
      return;
    }
    // Fuori dal ciclo dell'effetto: gli aggiornamenti di stato partono dopo il primo disegno.
    // Senza "at" la ricerca parte da dove sei (permesso già dato) o dall'ultima vista.
    void (center ? Promise.resolve(null) : here).then((pos) => {
      const start = center ?? (startHere(pos) ? pos : last ? { lat: last.lat, lng: last.lng } : undefined);
      if (start) setViewState((v) => ({ ...v, latitude: start.lat, longitude: start.lng, zoom: center || startHere(pos) ? 13 : v.zoom }));
      setWelcomeDismissed(true);
      setAiQuery(q);
      void runAISearch(q, start, { daMemoria: inMemoria });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al primo caricamento
  }, []);

  // "Dai tuoi salvati": se un salvato scelto resta fuori dalla parte di mappa libera (fuori schermo o sotto
  // la riga e le card), la mappa si allarga una volta per ricerca a risultati + salvati scelti (collaudo 31/10).
  const inquadratoPer = useRef<number | null>(null);
  const dalSalvatiChiave = dalSalvatiVisti.map((d) => d.place.id).join(",");
  useEffect(() => {
    if (!dalSalvati || dalSalvatiVisti.length === 0 || inquadratoPer.current === dalSalvati.ticket || isDesktop()) return;
    const map = (mapRef.current as { getMap?: () => { project: (ll: [number, number]) => { x: number; y: number }; isMoving: () => boolean; once: (ev: string, fn: () => void) => void } } | null)?.getMap?.();
    if (!map || !mapReadyRef.current) return;
    inquadratoPer.current = dalSalvati.ticket;
    const ticket = dalSalvati.ticket;
    const w = window.innerWidth, h = window.innerHeight;
    // Solo i salvati a due passi dai risultati spostano la mappa: un salvato a 4 km (Kiko Sushi Bar, giro
    // del 1/11, D20) allargava la vista a mezza Roma e i risultati finivano ammassati sul bordo. Quelli più
    // lontani restano nella riga "Dai tuoi salvati" e con il loro segnalino, fuori dall'inquadratura.
    const risultati = aiSearch?.risultati ?? [];
    const vicini = dalSalvatiVisti.filter(({ place }) => risultati.some((r) => distanceMeters(r, place) <= DAL_SALVATI_INQUADRA_METERS));
    // Parte libera: sotto la barra in alto (190 px) e sopra riga + frase + card (come fitToPlaces, più 60 px di riga).
    // Si guarda a mappa ferma: i salvati arrivano mentre la mappa sta ancora andando sui risultati, e a metà
    // viaggio un salvato sembrava in vista per poi uscire quando la mappa si fermava più vicina.
    const controlla = () => {
      if (searchSeq.current !== ticket) return;
      // Revisore 4/11 sera: sotto i 236 px (non 190) il segnalino finiva tra i filtri rapidi.
      const fuori = vicini.some(({ place }) => {
        const pt = map.project([place.lng, place.lat]);
        return pt.x < 30 || pt.x > w - 30 || pt.y < 236 || pt.y > h - Math.min(h * 0.5, 358) - 60;
      });
      // Revisore 4/11 sera: la pillola "N dei tuoi salvati" (~52 px sopra le card) copriva il nome della prima
      // card quando stava in basso: si rifà l'inquadratura con 60 px in più sotto anche in quel caso.
      const primo = risultati[0];
      const primoCoperto = !!primo && (() => { const pt = map.project([primo.lng, primo.lat]); return pt.y > h - Math.min(h * 0.5, 358) - 60 - 34; })();
      // Lorenzo 5/11: niente seconda inquadratura automatica (la mappa tornava indietro e ripartiva). Si
      // riallarga solo se la prima card finirebbe coperta, cosa che con lo spazio tenuto sopra non succede;
      // i salvati fuori vista restano nella pillola, che al tocco li mostra.
      // Quarto revisore 5/11: niente seconda inquadratura per il solo spazio della pillola (restava una piccola mossa);
      // resta solo quando un salvato scelto per questa ricerca è davvero fuori vista (collaudo 31/10), una volta.
      void primoCoperto;
      if (fuori) fitToPlaces(risultati, 236, 94, [...risultati.slice(0, 1), ...vicini.map((d) => d.place)]);
    };
    if (map.isMoving()) map.once("moveend", controlla);
    else controlla();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- una volta per ricerca, quando arrivano i salvati scelti
  }, [dalSalvatiChiave]);

  // /mappa?come=UUID (dal reel appena salvato): una volta sola, quando il salvato e il suo verdetto ci sono.
  // Se il salvato non c'è (tolto, altro account) non parte nessuna ricerca a pagamento.
  useEffect(() => {
    const id = comeRef.current;
    if (!id || !synthSalvatiLetti) return;
    comeRef.current = null;
    const p = savedPlaces.find((x) => x.id === id);
    if (p) altriCome(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- una volta, quando i salvati sono letti
  }, [synthSalvatiLetti]);

  return (
    // Da computer (lg, piano 6.5) diventa una griglia: mappa a sinistra, pannello a destra largo
    // --pannello (ricerca in alto, sotto lista o scheda). Sul telefono resta tutto sovrapposto alla mappa.
    <div className="fixed inset-0 md:top-14 lg:grid lg:grid-cols-[minmax(0,1fr)_var(--pannello)] lg:grid-rows-[auto_minmax(0,1fr)] lg:[--pannello:420px] xl:[--pannello:460px]">
      {/* Fondo del pannello da computer (sotto ricerca, lista e scheda). */}
      <div aria-hidden className="hidden lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block lg:border-l lg:border-border lg:bg-bg" />
      {/* Torna alla mia posizione: sempre raggiungibile, anche dopo aver chiuso la card iniziale.
          Con la barra sta sulla seconda riga, così la frase cercata ha tutta la larghezza (17/10: "Rooftop romanti…"). */}
      <button
        type="button"
        onClick={goToMyPosition}
        disabled={geoState === "loading"}
        aria-label="La mia posizione"
        className={`absolute right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-surface text-brand shadow-float active:scale-95 disabled:opacity-60 lg:right-[calc(var(--pannello)+1rem)] lg:top-4 ${barOn ? "top-[4.125rem]" : "top-4"} ${venueOpen ? "max-lg:invisible" : ""}`}
      >
        <LocateFixed size={20} className={geoState === "loading" ? "animate-pulse" : ""} />
      </button>
      {/* Tocco fuori dal pannello "Ti suggeriamo": si chiude e la mappa torna libera. */}
      {ideasShown && <div aria-hidden data-testid="idee-fuori" className="absolute inset-0 z-10" onClick={() => setIdeasOpen(false)} />}
      {/* Pannello controlli superiori: ricerca AI + ricerca luoghi + switch impilati.
          Sul telefono, a scheda aperta, si nasconde: sotto il velo si accavallava con "‹ 1 di 2 ›". */}
      <div data-testid="pannello-ricerca" className={`absolute top-4 left-4 z-10 flex flex-col gap-2 pointer-events-none lg:pointer-events-auto lg:static lg:col-start-2 lg:row-start-1 lg:w-auto lg:max-w-none lg:px-5 lg:pb-3 lg:pt-5 ${venueOpen ? "max-lg:invisible" : ""} ${barOn ? "w-[calc(100%-2rem)] max-w-md" : "w-80 max-w-[90vw]"}`}>
        {/* Da computer, a mappa vuota: titolo del pannello sopra la barra (sul telefono non c'è). */}
        {view === "all" && aiSearch === null && !aiSearching && overlay.kind === "none" && (
          <div data-testid="pannello-intro" className="hidden pb-2 lg:block">
            <h1 className="font-title text-2xl font-semibold leading-tight text-brand in-data-[titoli=serif]:text-3xl">Dove andiamo?</h1>
            <p className="mt-1 text-sm font-sans text-text-muted">Scrivi cosa cerchi come lo diresti a un amico: trovo i posti giusti per te, non quelli di tutti, e ti dico perché.</p>
          </div>
        )}
        {/* Riga icone: Concierge AI + Filtri (con ?beta=barra: campo "Cosa cerchi?" sempre visibile, come Places) */}
        <div data-testid={salvatiMappaOn ? "salvati-filtri" : undefined} className="pointer-events-auto flex gap-2">
          {salvatiMappaOn ? (
            <>
              <label className="flex min-w-0 flex-1 items-center gap-2 rounded-pill bg-surface pl-3.5 pr-2 shadow-float">
                <Search size={17} className="shrink-0 text-text-muted" aria-hidden />
                {cercaSalvati(true)}
              </label>
              {vediLista(true)}
            </>
          ) : barOn ? (
            <form
              data-testid="barra-ricerca"
              className="flex min-w-0 flex-1 items-center gap-2 rounded-pill bg-surface pl-3.5 pr-1 shadow-float"
              onSubmit={(e) => {
                e.preventDefault();
                const q = aiQuery.trim();
                if (q.length < 3 || aiSearching) return;
                (document.activeElement as HTMLElement | null)?.blur();
                setWelcomeDismissed(true);
                if (overlay.kind === "ai") dispatch({ type: "CLOSE" });
                void runAISearch(q);
              }}
            >
              {aiSearching ? (
                <span className="inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-border border-t-brand" />
              ) : (
                <Sparkles size={18} className="shrink-0 text-accent" aria-hidden />
              )}
              <span className="relative flex min-w-0 flex-1">
                <input
                  ref={barInputRef}
                  type="search"
                  enterKeyHint="search"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  onFocus={() => { setIdeasOpen(true); setBarFocus(true); }}
                  onBlur={() => setBarFocus(false)}
                  placeholder="Cosa cerchi?"
                  aria-label="Chiedi all'AI: cosa cerchi?"
                  // Frase più lunga del campo: "cena romantica a Trastevere" finiva in "a Traste" senza segno
                  // (giro del 1/11, D19). Ora i puntini dicono che continua; toccando il campo si legge tutta.
                  className={`min-h-11 min-w-0 flex-1 text-ellipsis bg-transparent text-base font-sans text-text placeholder:text-text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden ${!barFocus && aiSearch !== null && aiQuery ? "text-transparent" : ""}`}
                />
                {/* Con i risultati la richiesta si legge intera, su al massimo 2 righe dentro la stessa altezza
                    della barra (revisore del 1/11: "cena romantica a Tra…"). Un tocco la riporta nel campo. */}
                {!barFocus && aiSearch !== null && aiQuery && (
                  <span aria-hidden data-testid="richiesta-intera" className="pointer-events-none absolute inset-0 flex items-center">
                    <span className="line-clamp-2 text-[15px] font-sans leading-[18px] text-text">{aiQuery}</span>
                  </span>
                )}
              </span>
              {voiceOn && aiQuery === "" && aiSearch === null && (
                <VoiceButton
                  onError={setAiError}
                  onText={(t) => {
                    // Stessi controlli dell'invio scritto: niente ricerca a pagamento per un "sì".
                    const q = t.trim();
                    setAiQuery(q);
                    if (q.length < 3 || aiSearching) return;
                    setWelcomeDismissed(true);
                    if (overlay.kind === "ai") dispatch({ type: "CLOSE" });
                    void runAISearch(q);
                  }}
                />
              )}
              {(aiQuery !== "" || aiSearch !== null) && (
                <button
                  type="button"
                  aria-label="Cancella la ricerca"
                  onClick={() => { setClusterPlaces(null); setFilterError(null); clearAiSearch(); setAiQuery(""); setAiError(null); dispatch({ type: "RESET" }); }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center text-base text-text-muted"
                >
                  ✕
                </button>
              )}
            </form>
          ) : (
          <button
            type="button"
            onClick={() => {
              // La ricerca AI resta: si azzera solo con ✕ o passando ai filtri.
              dispatch({ type: overlay.kind === "ai" ? "CLOSE" : "OPEN_AI" });
            }}
            aria-label="Ricerca con l'AI"
            className="relative flex h-11 w-11 items-center justify-center rounded-full bg-surface shadow-float hover:shadow-card transition-shadow"
          >
            <Sparkles size={20} className="text-brand" />
            {aiSearch?.filtri != null && (
              <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-accent border-2 border-surface" />
            )}
          </button>
          )}
          <button
            type="button"
            aria-label="Filtri"
            data-testid={savedControlsOn ? "salvati-apri-filtri" : undefined}
            onClick={() => {
              // Nei salvati un solo "Filtri": stato, città, raccolte, ordine (e da lì tipo/voto/prezzo).
              if (savedControlsOn) { setSavedSheetOpen(true); return; }
              clearAiSearch();
              setAiQuery("");
              setAiError(null);
              dispatch({ type: "OPEN_FILTERS" });
            }}
            className={`relative flex shrink-0 h-11 items-center justify-center rounded-full bg-surface shadow-float hover:shadow-card transition-shadow ${barOn ? "gap-1.5 px-3.5" : "w-11"}`}
          >
            <SlidersHorizontal size={barOn ? 18 : 20} className={barOn ? "text-brand" : "text-text-muted"} />
            {barOn && <span className="text-sm font-display font-semibold text-brand">Filtri</span>}
            {(savedControlsOn ? savedActiveCount : countActive(filters)) > 0 && (
              <span data-testid={savedControlsOn ? "salvati-filtri-attivi" : undefined} className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent font-display text-xs font-bold text-white">
                {savedControlsOn ? savedActiveCount : countActive(filters)}
              </span>
            )}
          </button>
        </div>
        {/* Il tavolo di oggi o di domani (Lorenzo, 8/11): Portami lì e Chiama anche dalla mappa. */}
        {view === "all" && overlay.kind === "none" && aiSearch === null && !aiSearching && aiQuery.trim() === "" && <PrenotazioneMappa />}
        {/* Errore della ricerca dalla barra: se la card iniziale è chiusa non si vedrebbe altrove. */}
        {barOn && aiError && !aiSearching && overlay.kind !== "ai" && !(view === "all" && aiSearch === null && overlay.kind === "none" && !welcomeHidden) && (
          <div data-testid="errore-barra" className="pointer-events-auto flex flex-col items-start gap-2 self-start rounded-card bg-surface px-3 py-2 shadow-float">
            <button type="button" onClick={() => setAiError(null)} className="text-left text-sm font-sans text-error">
              {aiError} ✕
            </button>
            {/* Quota Google finita (25/10, tanti tester insieme): i propri salvati funzionano sempre, un tocco. */}
            {/ripartono alle 9:00/.test(aiError) && savedPlaces.length > 0 && (
              <button
                type="button"
                data-testid="errore-salvati"
                onClick={() => { setAiError(null); setView("saved"); clearAiSearch(); setAiQuery(""); setClusterPlaces(null); setFilterError(null); dispatch({ type: "OPEN_LIST" }); }}
                className="min-h-10 rounded-pill bg-brand px-4 text-sm font-display font-semibold text-white active:scale-95"
              >
                📌 Cerca nei tuoi {savedPlaces.length} salvati
              </button>
            )}
          </div>
        )}
        {/* Mentre scrivi: prima i tuoi salvati che c'entrano (un tocco = la sua scheda), poi Invio cerca nel mondo. */}
        {barOn && view === "all" && aiSearch === null && !aiSearching && aiQuery.trim().length >= 4 && savedMatches(savedPlaces, aiQuery).length > 0 && (
          <div data-testid="nei-salvati" className="pointer-events-auto rounded-card border border-border bg-surface p-2 shadow-float">
            <p className="px-1 pb-1 text-xs font-display font-semibold uppercase tracking-wide text-accent">📌 Nei tuoi salvati</p>
            {savedMatches(savedPlaces, aiQuery).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setView("saved"); setAiQuery(""); dispatch({ type: "OPEN_VENUE", placeId: p.id });
                  const map = (mapRef.current as { getMap?: () => { flyTo: (opts: { center: [number, number]; zoom: number }) => void } } | null)?.getMap?.();
                  if (map) map.flyTo({ center: [p.lng, p.lat], zoom: Math.max(viewState.zoom, 15) });
                }}
                className="flex w-full items-center gap-2 rounded-btn px-1 py-1.5 text-left active:bg-brand-light"
              >
                <span aria-hidden className="text-xl">{getCategoryEmoji(p.category, p.name)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-display font-semibold text-text">{p.name}</span>
                  <span className="block truncate text-xs font-sans text-text-muted">
                    {[p.tags?.includes(VISIT_DONE) ? "✓ Ci sono stato" : p.tags?.includes(VISIT_WANT) ? "📌 Da provare" : null, cityFromAddress(p.address), p.note ? `“${p.note}”` : null].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </button>
            ))}
            {/* Con le ricerche Google finite Invio non trova posti nuovi: niente invito a premerlo. */}
            {!(aiError && /ripartono alle 9:00/.test(aiError)) && (
              <p className="px-1 pt-1 text-xs font-sans text-text-muted">Premi Invio per cercare nuovi posti con l&apos;AI.</p>
            )}
          </div>
        )}
        {/* Seconda riga (Lorenzo 16/10: schermo più libero): UN solo accesso
            a tutti i suggerimenti ("Idee"), che si aprono in un pannello ordinato. A destra resta
            libero il posto del pulsante "La mia posizione". */}
        <div className={`flex flex-wrap items-center gap-x-2 gap-y-2 lg:pr-0 ${barOn ? "pr-14" : ""}`}>
          {/* Niente più "Esplora / I miei salvati" (Lorenzo 18/10, chi apre l'app la prima volta): era un
              doppione della barra in basso, dove "Salvati" e "Mappa" fanno la stessa cosa. */}
          {chipsOn && view === "all" && aiSearch === null && !aiSearching && overlay.kind === "none" && (
            <button
              type="button"
              data-testid="apri-idee"
              aria-expanded={ideasShown}
              onClick={() => setIdeasOpen((o) => !o)}
              className={`pointer-events-auto flex min-h-11 shrink-0 items-center gap-1.5 rounded-pill px-3.5 text-sm font-display font-semibold shadow-float active:scale-95 ${ideasShown ? "bg-brand text-white" : "bg-surface text-brand"}`}
            >
              {ideasShown ? <X size={16} aria-hidden /> : <Lightbulb size={16} className="text-accent" aria-hidden />}
              Idee
            </button>
          )}
          <div ref={setPillSlot} className="contents" />
        </div>
        {/* "Ti suggeriamo" (Lorenzo 16/10): tutti i suggerimenti dietro un solo tocco (Idee o tocco sulla barra),
            in gruppi brevi come lo storico di Places. Resta nel DOM anche chiuso (nascosto). */}
        {chipsOn && view === "all" && aiSearch === null && !aiSearching && overlay.kind === "none" && aiQuery.trim() === "" && (
          <div
            data-testid="idee-pannello"
            className={`pointer-events-auto max-h-[calc(100dvh-14rem)] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-card bg-surface p-2 shadow-float lg:w-auto lg:max-w-none ${ideasShown ? "" : "hidden"}`}
          >
            {/* Al massimo 4 righe, ognuna con un significato diverso (revisore del 2/11: di notte tre righe
                dicevano "aperto adesso"; src/lib/idee.ts): cosa fa per quest'ora, cosa c'è aperto vicino a te,
                le tue idee (gusti, salvati) o Sorprendimi. "Stasera dove andiamo?" sta nei Salvati, accanto al
                "+": qui sarebbe un doppione. "Parla con l'assistente" è già nella barra in basso. */}
            {/* Titolo e momento sulla stessa riga: il pannello resta basso (revisore del 2/11, r4). */}
            <div className="flex items-baseline gap-2 px-2 pb-0.5 pt-1">
              <p className="font-title text-xl font-semibold leading-tight text-text">Idee</p>
              {momentHour != null && <p data-testid="idee-contesto" className="min-w-0 truncate text-xs font-sans text-text-muted">{contestoIdee(new Date(), weather)}</p>}
            </div>
            <IdeaGroup title="Adesso" hideTitle>
              {momentExample && (
                <IdeaRow testId="suggerimento-momento" emoji={momentExample.split(" ")[0]} title={titoloMomento(momentExample)} sub={percheMomento(new Date(), weather)} onClick={() => { const q = momentExample.replace(/^\S+\s/, ""); setIdeasOpen(false); setAiQuery(q); void runAISearch(q); }} />
              )}
              <IdeaRow testId="vicino-adesso" emoji="📍" title="Vicino a me, aperto adesso" sub="Entro 1 km da te" onClick={searchNearNow} />
            </IdeaGroup>
            <IdeaGroup title="Per te" hideTitle>
              {(() => { const mie = [
                tasteSuggestion ? (
                  // Lorenzo 8/11: "ti ho chiesto solo cena romantica, non cena romantica osteria romana". Si cerca quello che
                  // c'è scritto; i gusti del profilo cambiano già l'ordine dei risultati, non la frase.
                  <IdeaRow key="gusti" testId="suggerimento-per-te" label={`✨ Per te: ${titoloBreve(tasteSuggestion)}`} emoji="✨" title={titoloBreve(tasteSuggestion)} sub="Dai tuoi gusti" onClick={() => { const q = titoloBreve(tasteSuggestion); setIdeasOpen(false); setAiQuery(q); void runAISearch(q); }} />
                ) : null,
                savedSuggestion ? (
                  <IdeaRow key="salvati" testId="suggerimento-salvati" label={`✨ Dai tuoi salvati: ${savedSuggestion.label}`} emoji="📌" title={titoloBreve(savedSuggestion.label)} sub="Dai tuoi salvati" onClick={() => { setIdeasOpen(false); setAiQuery(savedSuggestion.query); void runAISearch(savedSuggestion.query); }} />
                ) : null,
              ].filter(Boolean);
              // Le 2 righe di "Adesso" più 1 qui (IDEE_MAX = 3): la tua idea prima, altrimenti "Sorprendimi".
              const posto = IDEE_MAX - 2;
              return (<>
                {mie.slice(0, posto)}
                {mie.length < posto && <IdeaRow testId="mappa-sorprendimi" emoji="🎲" title="Sorprendimi" sub="Un posto nuovo adatto a te" href={sorprendimiHref} />}
              </>); })()}
            </IdeaGroup>
            {/* Una fila sola: Sorprendimi (se non è già una riga), l'idea dai salvati (se la riga è dei gusti), le ricerche recenti, poi gli esempi. */}
            <IdeaChips
              title="Prova a chiedere"
              action={recentiIdee.length > 0 ? (
                <button type="button" data-testid="cancella-recenti" onClick={clearRecentSearches} aria-label="Cancella le ricerche recenti" className="min-h-11 px-2 text-xs font-sans text-text-muted active:scale-95">
                  Cancella recenti
                </button>
              ) : undefined}
            >
              {sorprendimiInFila && (
                <Link data-testid="mappa-sorprendimi" href={sorprendimiHref} className={CHIP}>🎲 Sorprendimi</Link>
              )}
              {/* Con gusti e salvati la riga è dei gusti: l'idea dai salvati resta a un tocco, qui. */}
              {tasteSuggestion && savedSuggestion && (
                <IdeaChip testId="suggerimento-salvati" label={`✨ Dai tuoi salvati: ${savedSuggestion.label}`} text={`📌 ${titoloBreve(savedSuggestion.label)}`} onClick={() => { setIdeasOpen(false); setAiQuery(savedSuggestion.query); void runAISearch(savedSuggestion.query); }} />
              )}
              {recentiIdee.map((r) => (
                <IdeaChip key={`r-${r}`} testId="recenti" label={`↻ ${r}`} text={`↻ ${r}`} onClick={() => { setIdeasOpen(false); setAiQuery(r); void runAISearch(r); }} />
              ))}
              {welcomeExamples.map((ex) => (
                <IdeaChip key={ex.query} testId="idee-esempio" label={ex.query} text={ex.title} onClick={() => { setIdeasOpen(false); setAiQuery(ex.query); void runAISearch(ex.query); }} />
              ))}
            </IdeaChips>
          </div>
        )}
        {/* Pannello AI espandibile */}
        {overlay.kind === "ai" && (
          <div className="pointer-events-auto w-80 max-w-[90vw] relative lg:w-auto lg:max-w-none">
            <AISearchPanel
              key={view}
              query={aiQuery}
              setQuery={setAiQuery}
              onSubmit={(q) => { void runAISearch(q); }}
              isSearching={aiSearching}
              error={aiError}
              onClear={() => { setClusterPlaces(null); setFilterError(null); clearAiSearch(); setAiQuery(""); setAiError(null); dispatch({ type: "RESET" }); }}
              activeFiltri={aiSearch?.filtri ?? null}
              activeCount={aiSearch?.risultati.length ?? null}
              recent={recentOn ? (JSON.parse(recentSearches) as string[]).slice(0, 3) : []}
              withInput={!barOn}
            />
          </div>
        )}
        {savedControlsOn && !salvatiListaOn && !salvatiMappaOn && (
          <div data-testid="salvati-filtri" className={`pointer-events-auto flex items-center gap-1.5 rounded-card border border-border bg-surface p-1.5 shadow-float ${barOn ? "mr-14 lg:mr-0" : ""}`}>
            {cercaSalvati(false)}
            {vediLista(false)}
          </div>
        )}
        {/* Sotto il campo: le zone dei salvati (se sono in più città) e i filtri accesi, un tocco li toglie.
            "Stasera" non sta più qui: è uno strumento, accanto al "+" nella lista (revisore 2/11). */}
        {salvatiMappaOn && (zoneSalvati.length > 1 || activeTag !== null || activeCity !== null || savedNearestOn || amiciN > 0) && (
          <div data-testid="salvati-sotto" className={`pointer-events-auto -ml-1 flex gap-1.5 overflow-x-auto py-1 pl-1 [scrollbar-width:none] ${barOn ? "mr-14 lg:mr-0" : ""}`}>
            {zoneSalvati.length > 1 && (
              <span role="group" aria-label="Zone dei salvati" data-testid="salvati-zone" className="flex shrink-0 gap-1.5">
                {zoneSalvati.map((z) => {
                  const on = zonaMappa === z.nome;
                  return (
                    <button
                      key={z.nome}
                      type="button"
                      data-testid="salvati-zona"
                      aria-pressed={on}
                      onClick={() => { inquadraZona(z); setZonaScelta(z.nome); }}
                      className={`flex min-h-9 shrink-0 items-center gap-1 rounded-pill px-3 text-xs font-display font-semibold shadow-float active:scale-95 ${on ? "bg-brand text-white" : "bg-surface text-brand"}`}
                    >
                      {z.nome} <span className={on ? "text-white/75" : "text-text-muted"}>{z.posti.length}</span>
                    </button>
                  );
                })}
              </span>
            )}
            {(activeTag !== null || activeCity !== null || savedNearestOn) && (
              <span data-testid="salvati-attivi" className="flex shrink-0 gap-1.5">
                  {activeTag !== null && (
                    <button type="button" onClick={() => { setActiveTag(null); clearAiSearch(); setClusterPlaces(null); }} aria-label={`Togli ${tagLabel(activeTag)}`} className={`shrink-0 ${CHIP_ACTIVE}`}>
                      {tagLabel(activeTag)} <X size={12} aria-hidden />
                    </button>
                  )}
                  {activeCity !== null && (
                    <button type="button" onClick={() => { setActiveCity(null); setZonaScelta(null); clearAiSearch(); setClusterPlaces(null); fitToPlaces(filterSaved(savedPlaces, activeTag, null, savedQuery), 150, 0, [], true); }} aria-label={`Togli ${activeCity}`} className={`shrink-0 ${CHIP_ACTIVE}`}>
                      📍 {activeCity} <X size={12} aria-hidden />
                    </button>
                  )}
                  {savedNearestOn && (
                    <button type="button" onClick={() => setSavedNearest(false)} aria-label="Togli Più vicini" className={`shrink-0 ${CHIP_ACTIVE}`}>
                      Più vicini <X size={12} aria-hidden />
                    </button>
                  )}
              </span>
            )}
            {amiciN > 0 && (
              <PillolaAmici n={amiciN} accesa={amiciAccesi} onToggle={() => {
                const on = !amiciAccesi;
                setAmiciAccesi(on);
                setAmicoScelto(null);
                trackFeature("salvati_amici", { acceso: on ? "si" : "no", posti: amiciN });
                // Accesi: la mappa si allarga quanto basta per vedere anche i loro posti vicini.
                const map = (mapRef.current as { getMap?: () => { fitBounds: (b: [[number, number], [number, number]], o: object) => void } } | null)?.getMap?.();
                const r = on && map ? riquadroConAmici(displayedPlaces, amiciNuovi, { lat: viewState.latitude, lng: viewState.longitude }) : null;
                if (r && map) {
                  map.fitBounds(r.riquadro, { padding: marginiAmici(mapBox?.h ?? 700), maxZoom: 15, duration: 600 });
                  // In un'altra città (revisore 6/12): la zona accesa diventa quella di arrivo, o nessuna, così
                  // testata e carosello non restano su Milano mentre la mappa mostra Roma.
                  if (r.altrove) {
                    const arrivo = zoneSalvati.find((z) => z.posti.some((p) => entro20km(p, r.altrove!)));
                    if (arrivo) { setZonaMappa(arrivo.nome); setZonaScelta(arrivo.nome); }
                    else { setZonaMappa(null); setZonaScelta(null); setActiveCity(null); }
                  }
                }
              }} />
            )}
            {amiciOn && <LegendaAmici solo={activeTag === "Già visitato" ? "provati" : activeTag === "Da provare" ? "provare" : null} />}
          </div>
        )}
      </div>

      {/* Messaggio se non loggato e vista "salvati" */}
      {view === "saved" && !userId && (
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none lg:static lg:col-start-2 lg:row-start-2 lg:items-start lg:px-5 lg:pt-2">
          {/* Proposta 129: chi ha già tenuto da parte dei posti li ritrova qui, con «Entra e tienili». */}
          {daParteIds.size > 0 ? (
            <div className="w-full max-w-sm px-4 pointer-events-auto lg:max-w-none lg:px-0"><DaParteRiepilogo dove="salvati" /></div>
          ) : (
          /* Chi non ha l'account (prima volta): cosa sono i Salvati, in una frase, e un solo pulsante (Albo). */
          <div data-testid="salvati-senza-account" className="bg-surface rounded-card shadow-float p-6 text-center max-w-xs pointer-events-auto lg:w-full lg:max-w-none lg:shadow-none">
            <p className="text-3xl mb-2" aria-hidden>📌</p>
            <p className="font-display font-semibold text-text">La tua mappa dei locali</p>
            <p className="mt-1 text-sm font-sans text-text-muted">
              Salvi un posto da Instagram, TikTok o Google Maps e lo ritrovi qui quando devi scegliere.
            </p>
            <a
              href="/signup?next=%2Fmappa%3Fvista%3Dsalvati"
              className="mt-4 inline-flex min-h-11 items-center rounded-pill bg-brand px-5 text-sm font-display font-semibold text-white active:scale-95"
            >
              Crea la tua mappa
            </a>
            <a href="/login?next=%2Fmappa%3Fvista%3Dsalvati" className="mt-2 block min-h-10 py-2 text-sm font-display font-semibold text-brand">
              Hai già un account? Accedi
            </a>
          </div>
          )}
        </div>
      )}

      {/* Spinner caricamento salvati */}
      {view === "saved" && userId && loadingSaved && (
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none lg:static lg:col-start-2 lg:row-start-2 lg:items-start lg:px-5 lg:pt-2">
          <div className="bg-surface rounded-card shadow-card px-4 py-2 text-sm font-sans text-text-muted">
            Caricamento...
          </div>
        </div>
      )}

      {/* Empty state — nessun luogo da mostrare */}
      {displayedPlaces.length === 0 &&
        !salvatiListaOn &&
        !(view === "saved" && !userId) &&
        !(view === "saved" && userId && loadingSaved) &&
        !(view === "all" && aiSearch === null) && (
          <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none lg:static lg:col-start-2 lg:row-start-2 lg:items-start lg:px-5 lg:pt-2">
            <div className="bg-surface rounded-card shadow-float p-6 text-center max-w-xs pointer-events-auto lg:w-full lg:max-w-none lg:shadow-none">
              <p className="text-2xl mb-2">
                {aiSearch !== null ? "🔍" : view === "saved" && savedFiltered ? "🏷️" : "📍"}
              </p>
              <p className="font-display font-semibold text-text">
                {aiSearch !== null
                  ? "Non ho trovato nulla"
                  : view === "saved" && savedFiltered
                    ? "Nessun salvato con questi filtri"
                    : view === "saved"
                      ? "La tua mappa è ancora vuota"
                      : "Nessun posto da mostrare"}
              </p>
              <p className="mt-1 text-sm font-sans text-text-muted">
                {aiSearch !== null
                  ? "Prova con meno requisiti o scrivi un'altra zona (es. “a Trastevere”)."
                  : view === "saved" && savedFiltered
                    ? "Cambia la ricerca o spegni i filtri accesi"
                    : view === "saved"
                      ? "Salva i posti che scopri, da qualsiasi app: li ritrovi qui quando devi scegliere."
                      : "Sposta la mappa o cambia vista"}
              </p>
              {aiSearch === null && view === "saved" && !savedFiltered && (
                <button
                  type="button"
                  onClick={() => { setView("all"); setActiveTag(null); setActiveCity(null); setSavedQuery(""); setWelcomeDismissed(false); setIdeasOpen(true); dispatch({ type: "RESET" }); }}
                  className="mt-4 min-h-11 rounded-pill bg-brand px-5 text-sm font-display font-semibold text-white active:scale-95"
                >
                  Cerca un locale
                </button>
              )}
              {/* Zero salvati (VISIONE.md "Raccogli"): i modi di salvare, a un tocco. */}
              {aiSearch === null && view === "saved" && !savedFiltered && (
                <div data-testid="raccogli-vuoto" className="mt-3 flex flex-wrap justify-center gap-2">
                  {([["📍 Da Google Maps", "/importa"], ["📸 Da uno screenshot", "/importa#da-screenshot"], ["✍️ A mano", "/importa#a-mano"]] as const).map(([label, href]) => (
                    <Link key={href} href={href} className="inline-flex min-h-10 items-center rounded-pill border border-border bg-white px-3.5 text-sm font-display font-semibold text-brand active:scale-95">
                      {label}
                    </Link>
                  ))}
                </div>
              )}
              {aiSearch !== null && (
                <div className="mt-4 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => { dispatch({ type: "OPEN_AI" }); if (barOn) barInputRef.current?.focus(); }}
                    className="min-h-11 rounded-pill bg-brand px-4 text-sm font-display font-semibold text-white active:scale-95"
                  >
                    Correggi la ricerca
                  </button>
                  <button
                    type="button"
                    onClick={() => { clearAiSearch(); setAiQuery(""); setWelcomeDismissed(false); setIdeasOpen(true); dispatch({ type: "RESET" }); }}
                    className="min-h-11 rounded-pill border border-border px-4 text-sm font-display font-semibold text-brand active:scale-95"
                  >
                    Vedi esempi
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

      {/* Primo accesso, variante B (stile Places): suggerimenti a schede e campo di ricerca subito scrivibile. */}
      {homeVariant === "b" && view === "all" && aiSearch === null && overlay.kind === "none" && !welcomeDismissed && (
        <div
          data-testid="benvenuto"
          className="absolute inset-x-0 z-10 flex justify-center px-3 pointer-events-none lg:right-[var(--pannello)]"
          style={{ bottom: "calc(var(--nav-height-mobile) + var(--nav-sporgenza) + 0.5rem)" }}
        >
          <div className="pointer-events-auto w-full max-w-md">
            <div className="-mx-3 mb-2 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none]">
              {recentOn && (JSON.parse(recentSearches) as string[]).map((r) => (
                <button
                  key={`r-${r}`}
                  type="button"
                  data-testid="recenti"
                  disabled={aiSearching}
                  onClick={() => { setAiQuery(r); void runAISearch(r); }}
                  className="min-h-14 max-w-56 shrink-0 rounded-card border border-border bg-white/95 px-3.5 py-2 text-left text-sm font-sans text-accent shadow-card backdrop-blur active:scale-95 disabled:opacity-60"
                >
                  <span className="line-clamp-2">↻ {r}</span>
                </button>
              ))}
              {recentOn && (JSON.parse(recentSearches) as string[]).length > 0 && (
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  aria-label="Cancella le ricerche recenti"
                  className="min-h-14 shrink-0 rounded-card px-2 text-xs font-sans text-text-muted active:scale-95"
                >
                  Cancella
                </button>
              )}
              {tuttiEsempi.map((ex) => (
                <button
                  key={ex.query}
                  type="button"
                  aria-label={ex.query}
                  disabled={aiSearching}
                  onClick={() => { setAiQuery(ex.query); void runAISearch(ex.query); }}
                  className="min-h-14 shrink-0 rounded-card border border-border bg-white/95 px-3.5 py-2 text-left shadow-card backdrop-blur active:scale-95 disabled:opacity-60"
                >
                  <span className="block text-sm font-sans font-medium text-text">{ex.title}</span>
                  <span className="block text-sm font-sans text-text-muted">{ex.sub}</span>
                </button>
              ))}
            </div>
            {/* Con la barra in alto il campo c'è già: qui restano solo gli esempi. */}
            {!barOn && <form
              onSubmit={(e) => { e.preventDefault(); if (aiQuery.trim()) void runAISearch(aiQuery.trim()); }}
              className="rounded-card border border-border bg-white p-3 shadow-float"
            >
              <label htmlFor="cerca-home" className="sr-only">Cosa cerchi?</label>
              <textarea
                id="cerca-home"
                rows={2}
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (aiQuery.trim()) void runAISearch(aiQuery.trim()); }
                }}
                placeholder="Cosa cerchi?"
                className="font-sans block w-full resize-none bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none"
              />
              <div className="mt-1 flex items-center justify-between">
                <button
                  type="button"
                  onClick={goToMyPosition}
                  disabled={geoState === "loading"}
                  aria-label="Usa la mia posizione"
                  className="-ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-pill px-2 text-sm font-sans text-text-muted active:scale-95 disabled:opacity-60"
                >
                  <LocateFixed size={18} className="text-brand" />
                  {geoState === "loading" ? "Cerco…" : "Vicino a me"}
                </button>
                <button
                  type="submit"
                  disabled={aiSearching || aiQuery.trim() === ""}
                  aria-label="Cerca"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white active:scale-95 disabled:opacity-40"
                >
                  {aiSearching ? (
                    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  ) : (
                    <ArrowUp size={20} />
                  )}
                </button>
              </div>
              {aiError && <p className="mt-2 text-sm text-error">{aiError}</p>}
              {(geoState === "denied" || geoState === "unavailable") && (
                <p className="mt-2 text-xs font-sans text-text-muted">
                  {geoState === "denied"
                    ? "Non ho il permesso di vedere dove sei: attivalo dalle impostazioni del browser, oppure scrivi la zona (es. “a Trastevere”)."
                    : "Non riesco a trovare la tua posizione: scrivi la zona (es. “a Trastevere”)."}
                </p>
              )}
            </form>}
            {barOn && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={goToMyPosition}
                  disabled={geoState === "loading"}
                  aria-label="Usa la mia posizione"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-border bg-white px-4 text-sm font-display font-semibold text-brand shadow-card active:scale-95 disabled:opacity-60"
                >
                  <LocateFixed size={16} aria-hidden />
                  {geoState === "loading" ? "Cerco…" : "Vicino a me"}
                </button>
                <button
                  type="button"
                  data-testid="benvenuto-filtri"
                  onClick={() => { clearAiSearch(); setAiQuery(""); dispatch({ type: "OPEN_FILTERS" }); }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-border bg-white px-4 text-sm font-display font-semibold text-brand shadow-card active:scale-95"
                >
                  <SlidersHorizontal size={16} aria-hidden /> Oppure usa i filtri
                </button>
              </div>
            )}
            {barOn && aiError && <p className="mt-1 rounded-card bg-surface px-3 py-2 text-sm text-error shadow-card">{aiError}</p>}
          </div>
        </div>
      )}

      {/* Senza la card in basso, l'invito ad aggiungere alla Home resta per chi torna (ha già cercato). */}
      {/* Prova dal vivo 8/11: mai sopra le card di una ricerca in arrivo. */}
      {chipsOn && view === "all" && aiSearch === null && !aiSearching && overlay.kind === "none" && recentOn && (JSON.parse(recentSearches) as string[]).length > 0 && (
        <div className="absolute inset-x-0 z-10 flex justify-center px-3" style={{ bottom: "calc(var(--nav-height-mobile) + var(--nav-sporgenza) + 0.5rem)" }}>
          <div className="w-full max-w-md empty:hidden">
            <InstallHint />
          </div>
        </div>
      )}
      {/* Primo accesso: barra compatta in basso (la mappa resta visibile). */}
      {homeVariant === "a" && view === "all" && aiSearch === null && overlay.kind === "none" && !welcomeHidden && (
        <div
          data-testid="benvenuto"
          className="absolute inset-x-0 z-10 flex justify-center px-3 pointer-events-none lg:right-[var(--pannello)]"
          style={{ bottom: "calc(var(--nav-height-mobile) + var(--nav-sporgenza) + 0.5rem)" }}
        >
          <div className="pointer-events-auto w-full max-w-md rounded-card bg-surface px-3 pb-3 pt-2 shadow-float">
            <div className="flex items-center justify-between">
              <p className="font-title text-lg font-semibold text-brand">{barOn ? "✨ Chiedi all'AI, per esempio:" : "Cosa cerchi?"}</p>
              <button
                type="button"
                onClick={() => setWelcomeDismissed(true)}
                aria-label="Chiudi"
                className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-lg text-text-muted"
              >
                ✕
              </button>
            </div>
            <div className="-mx-3 -mt-1 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none]">
              {recentOn && (JSON.parse(recentSearches) as string[]).map((r) => (
                <button
                  key={`r-${r}`}
                  type="button"
                  data-testid="recenti"
                  disabled={aiSearching}
                  onClick={() => { setAiQuery(r); void runAISearch(r); }}
                  className="min-h-11 shrink-0 rounded-pill bg-accent-light px-3.5 text-sm font-sans text-accent active:scale-95 disabled:opacity-60"
                >
                  ↻ {r}
                </button>
              ))}
              {recentOn && (JSON.parse(recentSearches) as string[]).length > 0 && (
                <button
                  type="button"
                  data-testid="cancella-recenti"
                  onClick={clearRecentSearches}
                  aria-label="Cancella le ricerche recenti"
                  className="min-h-11 shrink-0 rounded-pill px-2 text-xs font-sans text-text-muted underline-offset-2 active:scale-95"
                >
                  Cancella
                </button>
              )}
              <Link
                key="sorprendimi"
                href={`/sorprendimi?da=mappa&lat=${viewState.latitude.toFixed(4)}&lng=${viewState.longitude.toFixed(4)}`}
                data-testid="mappa-sorprendimi"
                className="flex min-h-11 shrink-0 items-center rounded-pill bg-accent px-3.5 text-sm font-sans font-semibold text-white active:scale-95"
              >
                🎲 Sorprendimi
              </Link>
              {tasteSuggestion && (
                <button
                  key="per-te"
                  type="button"
                  data-testid="suggerimento-per-te"
                  disabled={aiSearching}
                  onClick={() => { setAiQuery(tasteSuggestion); void runAISearch(tasteSuggestion); }}
                  className="min-h-11 shrink-0 rounded-pill bg-brand px-3.5 text-sm font-sans font-semibold text-white active:scale-95 disabled:opacity-60"
                >
                  ✨ Per te: {tasteSuggestion}
                </button>
              )}
              {momentExample && (
                <button
                  key="momento"
                  type="button"
                  data-testid="suggerimento-momento"
                  disabled={aiSearching}
                  onClick={() => { const q = momentExample.replace(/^\S+\s/, ""); setAiQuery(q); void runAISearch(q); }}
                  className="min-h-11 shrink-0 rounded-pill border border-brand/40 bg-white px-3.5 text-sm font-sans font-semibold text-brand active:scale-95 disabled:opacity-60"
                >
                  {momentExample}
                </button>
              )}
              {tuttiEsempi.map(({ query: example }) => (
                <button
                  key={example}
                  type="button"
                  disabled={aiSearching}
                  onClick={() => { setAiQuery(example); void runAISearch(example); }}
                  className="min-h-11 shrink-0 rounded-pill border border-border bg-white px-3.5 text-sm font-sans text-text active:scale-95 disabled:opacity-60"
                >
                  {example}
                </button>
              ))}
            </div>
            {aiSearching && (
              <p className="mt-2 flex items-center gap-2 text-sm text-text-muted">
                <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-border border-t-brand" />
                Sto cercando…
              </p>
            )}
            {aiError && <p className="mt-2 text-sm text-error">{aiError}</p>}
            <div className="mt-2 flex gap-2">
              {/* Campo di ricerca direttamente nella card (come la home di Places): si scrive subito.
                  Con la barra in alto il campo c'è già: qui resta solo "Dove sono". */}
              {!barOn && <form
                className="flex min-w-0 flex-1 items-center gap-2 rounded-pill bg-brand pl-3.5 pr-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = aiQuery.trim();
                  if (q.length >= 3 && !aiSearching) void runAISearch(q);
                }}
              >
                <Sparkles size={16} className="shrink-0 text-accent" aria-hidden />
                <input
                  type="search"
                  enterKeyHint="search"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  placeholder="Scrivi cosa cerchi…"
                  aria-label="Scrivi cosa cerchi"
                  className="min-h-11 min-w-0 flex-1 bg-transparent text-base font-sans text-white placeholder:text-white/70 focus:outline-none"
                />
                {aiQuery.trim().length >= 3 && (
                  <button type="submit" disabled={aiSearching} aria-label="Cerca" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-white active:scale-95 disabled:opacity-60">
                    →
                  </button>
                )}
              </form>}
              <button
                type="button"
                onClick={goToMyPosition}
                disabled={geoState === "loading"}
                aria-label="Usa la mia posizione"
                className="min-h-11 shrink-0 rounded-pill border border-border px-4 text-sm font-display font-semibold text-brand active:scale-95 disabled:opacity-60"
              >
                {geoState === "loading" ? "Cerco…" : "📍 Dove sono"}
              </button>
              {barOn && (
                <button
                  type="button"
                  data-testid="benvenuto-filtri"
                  onClick={() => { clearAiSearch(); setAiQuery(""); dispatch({ type: "OPEN_FILTERS" }); }}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-pill border border-border px-4 text-sm font-display font-semibold text-brand active:scale-95"
                >
                  <SlidersHorizontal size={16} aria-hidden /> Oppure usa i filtri
                </button>
              )}
            </div>
            {/* Solo a chi torna (ha già cercato): al primo accesso conta la ricerca. */}
            {recentOn && (JSON.parse(recentSearches) as string[]).length > 0 && <InstallHint />}
            {(geoState === "denied" || geoState === "unavailable") && (
              <p className="mt-2 text-xs font-sans text-text-muted">
                {geoState === "denied"
                  ? "Non ho il permesso di vedere dove sei: attivalo dalle impostazioni del browser, oppure scrivi la zona (es. “a Trastevere”)."
                  : "Non riesco a trovare la tua posizione: scrivi la zona (es. “a Trastevere”)."}
              </p>
            )}
          </div>
        </div>
      )}


      {/* Dopo aver spostato la mappa: rifà la stessa ricerca nella zona visibile. */}
      {/* Vale anche per i risultati dei filtri: rifà la stessa ricerca a filtri nella zona visibile. */}
      {/* Niente "Cerca in quest'area" se la ricerca nomina già una zona ("a Trastevere"): il server
          ignora la posizione della mappa e restituirebbe la stessa lista, pagando un'altra ricerca. */}
      {view === "all" && aiSearch !== null && movedSinceSearch && (aiQuery.trim() !== "" || (aiSearch.query == null && countActive(filters) > 0)) && !(aiSearch.query != null && aiSearch.filtri?.zona && aiQuery.trim() === aiSearch.query.trim()) && (overlay.kind === "list" || overlay.kind === "none") && (
        <div className="pointer-events-none absolute inset-x-0 top-[7.5rem] z-10 flex justify-center lg:right-[var(--pannello)] lg:top-4">
          <button
            type="button"
            disabled={aiSearching || filterLoading}
            onClick={() => {
              if (aiSearch?.query == null && countActive(filters) > 0) {
                // Spostata la mappa, il raggio si misura da dove si guarda (non più da me).
                const f = withDefaults(filters).radiusKm != null ? { ...filters, radiusFrom: "map" as const } : filters;
                setFilters(f);
                void runFilteredSearch(f, { query: filterQueryRef.current });
                return;
              }
              const q = (aiSearch?.query ?? aiQuery).trim();
              // "Altri come questo" spostata: resta la stessa ricerca (pillola, posto escluso, niente recenti).
              const simile = aiSearch?.simileA && q === aiSearch.query?.trim() && simileRef.current?.nome === aiSearch.simileA ? simileRef.current : null;
              setAiQuery(simile ? `Altri come ${simile.nome}` : q);
              void runAISearch(q, undefined, simile ? { simile: { nome: simile.nome, escludi: simile.escludi } } : {});
            }}
            className="pointer-events-auto min-h-11 rounded-pill bg-brand px-5 text-sm font-display font-semibold text-white shadow-float active:scale-95 disabled:opacity-60"
          >
            {aiSearching || filterLoading ? "Cerco…" : "Cerca in quest'area"}
          </button>
        </div>
      )}

      {mapboxStato !== "ok" ? (
        <MappaInPausa stato={mapboxStato} style={{ width: "100%", height: "100%", gridColumn: 1, gridRow: "1 / span 2" }} />
      ) : (
      <Map
        mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
        {...viewState}
        onMove={(evt) => setViewState(evt.viewState)}
        onResize={(e) => { const c = e.target.getContainer(); setMapBox({ w: c.clientWidth, h: c.clientHeight }); }}
        onMoveEnd={(evt) => saveLastView({ lat: evt.viewState.latitude, lng: evt.viewState.longitude, zoom: evt.viewState.zoom })}
        onMoveStart={(evt) => {
          if (!(evt as { originalEvent?: unknown }).originalEvent) return;
          touchedMap.current = true;
          if (aiSearch !== null) setMovedSinceSearch(true);
        }}
        ref={mapRef}
        // isolation: i livelli dei pin (fino a 100, vedi sotto) restano dentro la mappa e non salgono
        // mai sopra barra, pulsanti e card della pagina.
        // gridColumn/gridRow contano solo da computer (griglia lg): la mappa occupa la colonna di sinistra.
        style={{ width: "100%", height: "100%", isolation: "isolate", gridColumn: 1, gridRow: "1 / span 2" }}
        mapStyle={mapVariant === "standard" ? "mapbox://styles/mapbox/streets-v12" : "mapbox://styles/mapbox/light-v11"}
        // Nomi di città e quartieri in italiano ("Roma", non "Rome"): senza, Mapbox usa l'inglese.
        language="it"
        onLoad={(e) => {
          mapReadyRef.current = true;
          { const c = e.target.getContainer(); setMapBox({ w: c.clientWidth, h: c.clientHeight }); }
          const pending = pendingFitRef.current;
          if (pending) fitToPlaces(pending.list, pending.top, pending.extraBottom, pending.sempre, pending.salvati);
        }}
        onStyleData={() => {
          const map = (mapRef.current as { getMap?: () => MapStyleApi } | null)?.getMap?.();
          if (!map) return;
          hidePoiLabels(map);
          if (mapVariant === "calda") vernicaMappaCalda(map);
        }}
        onClick={() => { setClusterPlaces(null); setFilterError(null); setAmicoScelto(null); dispatch({ type: "CLOSE" }); }}
      >
        {amiciOn && (
          <SegnaliniAmici
            posti={amiciNuovi}
            zoom={viewState.zoom}
            scelto={amicoScelto}
            onScegli={(p) => { dispatch({ type: "CLOSE" }); setAmicoScelto(p.id); trackFeature("salvati_amici", { tocco: "segnalino" }); }}
            onAvvicina={(lista, z) => {
              const map = (mapRef.current as { getMap?: () => { fitBounds: (b: [[number, number], [number, number]], o: object) => void } } | null)?.getMap?.();
              if (!map) return;
              const lats = lista.map((p) => p.lat);
              const lngs = lista.map((p) => p.lng);
              map.fitBounds([[Math.min(...lngs) - 0.002, Math.min(...lats) - 0.002], [Math.max(...lngs) + 0.002, Math.max(...lats) + 0.002]], { padding: marginiAmici(mapBox?.h ?? 700), maxZoom: Math.max(z, 13), duration: 500 });
            }}
          />
        )}
        {clusters.map((c) => {
          const [lng, lat] = c.geometry.coordinates;

          if (c.properties.cluster) {
            const clusterId = (c as { id: number }).id;
            const clusterProps = c.properties as { cluster: true; point_count: number };
            return (
              <Marker
                key={`cluster-${clusterId}`}
                longitude={lng}
                latitude={lat}
                anchor="center"
                offset={scostamentoDi(`gruppo-${clusterId}`)}
                onClick={(e) => {
                  e.originalEvent.stopPropagation();
                  const leaves = clusterIndex.getLeaves(clusterId, Infinity);
                  const places = leaves.map(
                    (l) => (l.properties as { placeData: Place }).placeData,
                  );
                  if (places.length === 0) return;
                  // Revisore 5/11: toccare un gruppo inquadra tutti i suoi posti in un colpo (come Google Maps e
                  // Places), sotto le barre, e la card va sul primo di quei posti nell'ordine della lista. Solo se i
                  // posti sono nello stesso punto (non si separano a nessuno zoom) resta la lista.
                  const limite = mappaSalvati ? SALVATI_GRUPPI_FINO_A : 20;
                  let zoom = limite + 1;
                  try { zoom = clusterIndex.getClusterExpansionZoom(clusterId); } catch { /* lista */ }
                  if (zoom <= Math.max(limite, 18)) {
                    const ids = new Set(places.map((p) => p.id));
                    const primo = carouselOrder.find((id) => ids.has(id));
                    if (primo) setFocusedId(primo);
                    fitToPlaces(places, aiSearch !== null ? 236 : 170, 0, [], true, Math.max(16, Math.min(18, zoom + 0.5)));
                    return;
                  }
                  setClusterPlaces(places);
                  dispatch({ type: "OPEN_LIST" });
                }}
              >
                <div
                  data-testid="pin-gruppo"
                  className="flex items-center justify-center rounded-full bg-brand text-white font-display font-semibold cursor-pointer shadow-float border-2 border-white"
                  style={{
                    width: `${30 + (clusterProps.point_count / displayedPlaces.length) * 30}px`,
                    height: `${30 + (clusterProps.point_count / displayedPlaces.length) * 30}px`,
                  }}
                >
                  {clusterProps.point_count}
                </div>
              </Marker>
            );
          }

          const place = c.properties.placeData as Place;
          return (
            <Marker
              key={place.id}
              longitude={place.lng}
              latitude={place.lat}
              anchor="bottom"
              // Scostato di pochi pixel se coprirebbe un segnalino più importante (separaSegnalini).
              // Scostamento (separaSegnalini) sul disegno interno con una transizione: prima saltava di colpo
              // quando arrivavano foto, nomi o pillole (Lorenzo 5/11: "movimento ferraginoso").
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                // Con il carosello aperto il primo tocco porta la card al centro,
                // il secondo apre la scheda.
                // Da computer la lista è sempre a fianco: un clic apre subito la scheda.
                if (carouselOpen && focusId !== place.id && carouselOrder.includes(place.id) && !isDesktop()) {
                  setFocusedId(place.id);
                  return;
                }
                dispatch({ type: "OPEN_VENUE", placeId: place.id });
              }}
              // Tra i primi risultati, il più in alto in lista sta sopra: il suo nome non finisce sotto il
              // pin di uno che viene dopo (visto dal vivo il 14/10). Stesso ordine di labelsToHide.
              style={{ zIndex: focusId === place.id || selected?.id === place.id ? 100 : topPlaces.includes(place) ? 50 - Math.max(0, carouselOrder.indexOf(place.id)) : 1 }}
            >
              {/* Chiuso ora: pin più chiaro (resta toccabile), come la scritta "Chiuso ora" sulla card. */}
              <div
                className={`relative flex cursor-pointer flex-col items-center transition-opacity ${nascostoDallaBarra(place) ? "pointer-events-none !opacity-0" : ""} ${((aiSearch !== null && venueDetails[place.id]?.openNow === false) || (mappaSalvati && (place.tags?.includes(OPINION_DISLIKE) || place.businessStatus === "CLOSED_PERMANENTLY" || place.businessStatus === "CLOSED_TEMPORARILY"))) && focusId !== place.id && selected?.id !== place.id ? "opacity-60" : ""} ${mappaSalvati && place.businessStatus === "CLOSED_PERMANENTLY" ? "grayscale" /* revisori 5/11: chiuso per sempre in grigio, diverso da 👎 e da "chiuso per ora" */ : ""}`}
                style={{ transform: `translate(${scostamentoDi(place.id)[0]}px, ${scostamentoDi(place.id)[1]}px)`, transition: "transform 260ms cubic-bezier(.2,.8,.2,1), opacity 150ms" }}
                data-testid="pin"
                data-sotto-barra={nascostoDallaBarra(place) ? "true" : undefined}
                data-place={place.id}
                data-focused={focusId === place.id ? "true" : undefined}
                data-closed={aiSearch !== null && venueDetails[place.id]?.openNow === false ? "true" : undefined}
                data-chiuso={mappaSalvati && place.businessStatus === "CLOSED_PERMANENTLY" ? "true" : undefined}
                data-stato={mappaSalvati ? (place.tags?.includes(OPINION_DISLIKE) ? "no" : place.tags?.includes(VISIT_DONE) ? "stato" : "provare") : undefined}
              >
                {/* Mappa dei salvati (revisore 3/11, area 3e): chi c'è stato ha la spunta teal sul segnalino,
                    "Da provare" resta il segnalino semplice. Si capisce lo stato senza aprire la card. */}
                {/* Area 4a (4/11): chi c'è stato e non gli è piaciuto ha 👎 su fondo grigio e il segnalino più chiaro,
                    come i "Chiuso ora" dei risultati: si vede che è lì, ma non chiama l'occhio come i 👍. */}
                {mappaSalvati && (place.tags?.includes(VISIT_DONE) || place.tags?.includes(OPINION_DISLIKE)) && (place.tags?.includes(OPINION_DISLIKE) ? (
                  <span data-testid="pin-stato" data-giudizio="no" aria-label={place.tags?.includes(VISIT_DONE) ? "Ci sono stato, non fa per me" : "Non mi va più"} className="absolute -right-1.5 -top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-white bg-stone-600 text-white shadow-card"><ThumbsDown size={11} strokeWidth={2.5} aria-hidden /></span>
                ) : (
                  <span data-testid="pin-stato" aria-label={place.tags?.includes(OPINION_LIKE) ? "Ci sono stato, mi è piaciuto" : "Ci sono stato"} className="absolute -right-1 -top-1 z-10 flex h-4 w-4 items-center justify-center rounded-full border-[1.5px] border-white bg-brand text-[9px] font-bold leading-none text-white shadow-card">✓</span>
                ))}
                {/* "Ti porterei qui" (5/11): la stessa ✦ del consiglio sopra le card, sul segnalino del posto scelto. Assoluta: il segnalino non si sposta. */}
                {!mappaSalvati && consiglio && aiSearch?.id === consiglio.ticket && consiglio.id === place.id && (
                  <span data-testid="pin-consiglio" aria-label="Il posto che ti consiglio" className="absolute -right-1.5 -top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-white bg-accent text-white shadow-card">
                    <svg aria-hidden viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor"><path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2z" /></svg>
                  </span>
                )}
                {pinPhotoIds.has(place.id) && venueDetails[place.id]?.photoRef ? (
                  <span
                    data-testid="pin-foto"
                    role="img"
                    aria-label={place.name}
                    className={`relative flex items-center justify-center overflow-hidden rounded-full border-[3px] bg-white shadow-float transition-[width,height] ${
                      selected?.id === place.id || focusId === place.id ? "h-14 w-14 border-accent" : "h-11 w-11 border-brand"
                    }`}
                  >
                    {/* Emoji del tipo di locale sotto la foto: si vede subito e resta finché la foto non arriva
                        (giro del 1/11: per secondi i segnalini erano cerchi bianchi vuoti). */}
                    {/* Revisore del 2/11: la foto resta invisibile finché non è arrivata davvero; se non arriva
                        (429, quota finita) il segnalino è l'emoji su fondo chiaro, come tutti gli altri. */}
                    <span aria-hidden data-testid="pin-emoji" className="text-xl leading-none">{getCategoryEmoji(place.category, place.name, place.types)}</span>
                    <PlacePhoto
                      photoRef={venueDetails[place.id]?.photoRef}
                      alt=""
                      width={500}
                      revealOnLoad
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </span>
                ) : (
                  <span
                    role="img"
                    aria-label={place.category ?? "locale"}
                    className={`relative flex items-center justify-center overflow-hidden rounded-full border-2 bg-white text-xl leading-none shadow-float transition-transform ${
                      selected?.id === place.id || focusId === place.id ? "h-12 w-12 scale-110 border-accent" : "h-9 w-9 border-brand"
                    }`}
                  >
                    {/* Pin a fuoco: miniatura della foto della card (stesso indirizzo = già in cache, nessuna chiamata in più). */}
                    {getCategoryEmoji(place.category, place.name, place.types)}
                    {/* Sopra l'emoji, che resta visibile finché la foto non è arrivata. */}
                    {focusId === place.id && aiSearch !== null && carouselOrder.indexOf(place.id) > -1 && carouselOrder.indexOf(place.id) < PHOTO_CARDS && venueDetails[place.id]?.photoRef && (
                      <PlacePhoto
                        photoRef={venueDetails[place.id]?.photoRef}
                        alt=""
                        width={500}
                        revealOnLoad
                        className="absolute inset-0 h-full w-full rounded-full object-cover"
                      />
                    )}
                  </span>
                )}
                {/* Nome solo dove non copre altri segnalini o nomi (vedi latiEtichette). In assoluto: mostrarlo
                    o nasconderlo non sposta il segnalino, che resta fermo sul punto. */}
                {latiEtichette[place.id] && (
                  <span data-testid="etichetta-pin" data-lato={latiEtichette[place.id]} className={`absolute w-max max-w-[148px] truncate rounded-pill bg-white/95 px-2 py-0.5 text-[11px] font-display font-semibold shadow-card ${LATO_ETICHETTA[latiEtichette[place.id]]} ${listNew && pinPhotoIds.has(place.id) && (focusId === place.id || selected?.id === place.id) ? "text-accent" : "text-brand"}`}>
                    {nomeLeggibile(pinName(place.name))}
                  </span>
                )}
              </div>
            </Marker>
          );
        })}

        {/* I tuoi salvati sempre in vista (?beta=pin-salvati, come Mapstr): piccoli segnalibri anche in Esplora. */}
        {/* "Dai tuoi salvati" (minore del collaudo del 30/10): i salvati scelti per questa ricerca hanno il
            loro segnalino, così si vede dove sono rispetto ai risultati. Segnalibro pieno color brand (il corallo è
            "selezionato"), sotto i risultati; la mappa si allarga per mostrarli (effetto sopra il return). */}
        {/* Un salvato sotto la barra in alto resta nella pillola "N dei tuoi salvati" (sottoLaBarra). */}
        {dalSalvatiVisti.filter(({ place: p }) => !sottoLaBarra(p)).map(({ place: p }) => (
          <Marker
            key={`dai-salvati-${p.id}`}
            longitude={p.lng}
            latitude={p.lat}
            anchor="bottom"
            offset={scostamentoDi(`dai-salvati-${p.id}`)}
            style={{ zIndex: 1 }}
            onClick={(e) => { e.originalEvent.stopPropagation(); apriDaiSalvati(p, "pin"); }}
          >
            <span data-testid="pin-dai-salvati" data-place={p.id} className="relative flex cursor-pointer flex-col items-center">
              <span
                aria-label={`${p.name}, dai tuoi salvati`}
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-brand text-white shadow-float"
              >
                <Bookmark size={16} fill="currentColor" aria-hidden />
              </span>
              {latiEtichette[`dai-salvati-${p.id}`] && (
                <span data-testid="etichetta-pin" data-lato={latiEtichette[`dai-salvati-${p.id}`]} className={`absolute w-max max-w-[148px] truncate rounded-pill bg-white/95 px-2 py-0.5 text-[11px] font-display font-semibold text-brand shadow-card ${LATO_ETICHETTA[latiEtichette[`dai-salvati-${p.id}`]]}`}>
                  📌 {nomeLeggibile(pinName(p.name))}
                </span>
              )}
            </span>
          </Marker>
        ))}
        {pinSalvatiVisti.map((p) => (
            <Marker
              key={`salvato-${p.id}`}
              longitude={p.lng}
              latitude={p.lat}
              anchor="bottom"
              style={{ zIndex: 0 }}
              onClick={(e) => { e.originalEvent.stopPropagation(); setView("saved"); dispatch({ type: "OPEN_VENUE", placeId: p.id }); }}
            >
              <span
                data-testid="pin-salvato"
                aria-label={`${p.name}, tra i tuoi salvati`}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-accent text-white shadow-float"
              >
                <Bookmark size={14} fill="currentColor" aria-hidden />
              </span>
            </Marker>
          ))}
        {/* Raggio dei Filtri (piano 2.1): cerchio leggero e la sua misura sul bordo, solo con i risultati dei Filtri. */}
        {radiusCircle && (
          <>
            <Source id="raggio" type="geojson" data={circlePolygon(radiusCircle.center, radiusCircle.km * 1000)}>
              <Layer id="raggio-area" type="fill" paint={{ "fill-color": "#1a3c40", "fill-opacity": 0.06 }} />
              <Layer id="raggio-bordo" type="line" paint={{ "line-color": "#1a3c40", "line-width": 1.5, "line-opacity": 0.55, "line-dasharray": [2, 1.5] }} />
            </Source>
            <Marker longitude={radiusCircle.center.lng} latitude={radiusCircle.center.lat + (radiusCircle.km * 1000) / 111_320} anchor="center" style={{ zIndex: 0 }}>
              <span data-testid="raggio-etichetta" className="rounded-pill bg-white/95 px-2 py-0.5 text-[11px] font-display font-semibold text-brand shadow-card">
                {radiusLabel(radiusCircle.km)}
              </span>
            </Marker>
          </>
        )}
        {userPos && (
          // Sulla mappa dei salvati il pallino blu sta sopra i segnalini (revisore del 2/11: il segnalino scelto lo copriva).
          <Marker longitude={userPos.lng} latitude={userPos.lat} anchor="center" style={{ zIndex: mappaSalvati ? 150 : 0 /* sopra anche il segnalino scelto (100): tutta la città in vista, revisore 5/11 */ }}>
            <span data-testid="tu-sei-qui" aria-label="Tu sei qui" className="relative flex h-5 w-5 items-center justify-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-sky-500/40" />
              <span className="h-4 w-4 rounded-full border-2 border-white bg-sky-500 shadow-float" />
            </span>
          </Marker>
        )}
      </Map>
      )}

      {selected && (
        // Da computer la scheda si apre nel pannello a destra, al posto della lista (niente velo scuro).
        <div data-testid="scheda-pannello" className="fixed inset-0 z-50 flex flex-col items-center justify-end bg-black/40 lg:static lg:z-auto lg:col-start-2 lg:row-start-2 lg:min-h-0 lg:items-stretch lg:justify-start lg:border-l lg:border-border lg:bg-bg" onClick={() => dispatch({ type: "CLOSE" })}>
          {/* key: con ‹ › la scheda nuova riparte dall'inizio (foto e nome), non dal punto in cui era scorsa la precedente. */}
          {/* A tutto schermo come Places 05 (revisore del 2/11, r4): sopra resta solo la zona sicura del telefono,
              niente striscia di mappa o di Salvati sfocati. Si chiude trascinando giù o con la X. */}
          <DragToClose key={selected.id} onClose={() => dispatch({ type: "CLOSE" })} className={`h-dvh w-full max-w-lg overflow-y-auto overscroll-contain bg-surface shadow-float lg:h-auto lg:min-h-0 lg:max-w-none lg:max-h-none lg:flex-1 lg:rounded-none lg:shadow-none`}>
            <VenueSheet
              key={selected.id}
              userId={userId}
              origin={userPos ?? searchOrigin}
              googlePlaceId={/^[0-9a-f-]{36}$/i.test(selected.id) ? Object.keys(placeUuids).find((g) => placeUuids[g] === selected.id) ?? null : selected.id}
              venue={{
                id: selected.id, name: selected.name, address: selected.address,
                category: selected.category, types: selected.types ?? null, rating: selected.rating,
                priceLevel: selected.priceLevel, lat: selected.lat, lng: selected.lng,
                personalTags: selected.tags,
                personalNote: selected.note,
                consigliatoDa: selected.consigliatoDa ?? null,
                soloPerMe: selected.soloPerMe === true,
                savedAt: selected.savedAt ?? savedPlaces.find((p) => p.id === selected.id)?.savedAt ?? null,
                fuoriGusti: selected.fuoriGusti === true,
                businessStatus: selected.businessStatus ?? null,
                percheTiPiacera: percheSelezionato,
                ...(venueDetails[selected.id] ?? {
                  userRatingCount: null, openNow: null, websiteUri: null, phone: null,
                  selectedReviews: null, synthesis: null, tags: null, verdict: null,
                  goFor: null, dontExpect: null, matchReason: null,
                }),
              }}
              isSaved={isPlaceSaved(selected.id)}
              canEdit={view === "saved"}
              onVisitStatus={(st) => void setVisitStatus(selected.id, st)}
              onOpinion={(op) => void setVisitStatus(selected.id, op, [OPINION_LIKE, OPINION_DISLIKE])}
              verdettoInArrivo={verdettoInCorso === selected.id}
              booking={pendingBooking?.placeId === selected.id ? pendingBooking.details : null}
              gruppo={gruppoRicerca}
              autoBook={pendingBooking?.placeId === selected.id}
              bookingAlternatives={aiSearch !== null ? (carouselOrder.length > 0 ? carouselOrder : displayedPlaces.map((p) => p.id))
                .filter((id) => id !== selected.id)
                .map((id) => displayedPlaces.find((p) => p.id === id))
                .filter((p): p is Place => p != null)
                .map((p) => ({ id: p.id, name: p.name, verdict: venueDetails[p.id]?.verdict ?? null, orari: venueDetails[p.id]?.orari ?? null })) : undefined}
              onBookAlternative={(id, details) => { setPendingBooking({ placeId: id, details }); dispatch({ type: "OPEN_VENUE", placeId: id }); }}
              // Il foglio aperto da "Prenota lì" si apre una volta sola: tornando sul locale non si riapre.
              onBookingClosed={() => setPendingBooking(null)}
              onSimiliChiuso={selected.businessStatus === "CLOSED_PERMANENTLY" ? () => altriCome(selected) : undefined}
              onAltriCome={selected.businessStatus !== "CLOSED_PERMANENTLY" && piaciuto(savedPlaces.find((sp) => sp.id === resolveUuid(selected.id))?.tags) ? () => altriCome(selected) : undefined}
              // "‹ 2 di 8 ›": si passa al risultato vicino senza tornare alla lista (stesso ordine del carosello).
              // Sta nella barra azioni della scheda (revisore del 2/11, D28), non più sopra la scheda.
              nav={navScheda}
              onNavPrev={() => vaiRisultato(-1)}
              onNavNext={() => vaiRisultato(1)}
              rankSlot={userId && resolveUuid(selected.id) && selected.businessStatus !== "CLOSED_PERMANENTLY" ? (
                <ClassificaScheda userId={userId} place={{ id: resolveUuid(selected.id)!, name: selected.name, category: selected.category, address: selected.address, lat: selected.lat, lng: selected.lng }} />
              ) : null}
              // Id UUID = locale già nel database (es. salvati ancora in caricamento): niente salvataggio
              // rapido, eviterebbe un doppione in places.
              onQuickSave={/^[0-9a-f-]{36}$/i.test(selected.id) ? undefined : (st) => {
                if (!userId) { askLoginToSave(selected, [st]); return; }
                // Anche "Ci sono stato" in un tocco (prova dal vivo 8/11).
                void quickSave(selected, [st]);
              }}
              similiSlot={simili.length >= 2 ? (
                <PotrebbePiacerti
                  posti={simili.map(({ posto, perche }) => ({ id: posto.id, name: posto.name, category: posto.category, types: posto.types ?? null, photoRef: posto.photoRef ?? null, perche }))}
                  onOpen={(id) => {
                    trackFeature("potrebbe_piacerti_apri");
                    const p = displayedPlaces.find((x) => x.id === id) ?? places.find((x) => x.id === id);
                    if (p) { setFocusedId(p.id); const map = (mapRef.current as { getMap?: () => { easeTo: (o: { center: [number, number] }) => void } } | null)?.getMap?.(); map?.easeTo({ center: [p.lng, p.lat] }); }
                    dispatch({ type: "OPEN_VENUE", placeId: id });
                  }}
                />
              ) : null}
              onEdit={() => setPendingEditPlace(selected)}
              onClose={() => dispatch({ type: "CLOSE" })}
              userPos={userPos}
              saveSlot={
                <SaveButton
                  placeId={resolveUuid(selected.id) ?? selected.id}
                  googlePlaceId={selected.id}
                  userId={userId}
                  isSaved={isPlaceSaved(selected.id)}
                  onToggle={handleToggle}
                  // Prova dal vivo 8/11: "Salva" apriva la finestra vecchia e serviva un secondo "Salva". Ora un tocco
                  // salva come "Da provare" (come Places e le card); tag e nota dall'avviso "Aggiungi nota".
                  // Id UUID (locale nel database ma non salvato): resta la finestra, evita un doppione in places.
                  onSaveRequest={(googlePlaceId) => { if (/^[0-9a-f-]{36}$/i.test(selected.id)) setPendingSavePlaceId(googlePlaceId); else void quickSave(selected); }}
                  onLoginRequest={/^[0-9a-f-]{36}$/i.test(selected.id) ? undefined : () => askLoginToSave(selected)}
                />
              }
              communitySlot={
                <CommunityLocale
                  id={resolveUuid(selected.id) ?? selected.id}
                  userId={userId}
                  contesto="mappa"
                  voto={votoOf(selected.tags)}
                />
              }
            />
          </DragToClose>
        </div>
      )}

      {(() => {
        const pendingPlace = pendingSavePlaceId
          ? (places.find(p => p.id === pendingSavePlaceId) ?? aiSearch?.risultati.find(p => p.id === pendingSavePlaceId) ?? null)
          : null;
        return pendingPlace && userId ? (
          <SaveModal
            place={pendingPlace}
            initialTags={pendingSaveTags}
            knownTags={availableTags}
            reviewCount={venueDetails[pendingPlace.id]?.userRatingCount ?? null}
            // Solo se la card aveva già la foto (stesso indirizzo, già in cache): nessuna foto in più.
            photoRef={carouselOrder.indexOf(pendingPlace.id) > -1 && carouselOrder.indexOf(pendingPlace.id) < PHOTO_CARDS ? venueDetails[pendingPlace.id]?.photoRef ?? null : null}
            userId={userId}
            onSaved={(tags, note, uuid, _da, soloPerMe) => {
              segnalaSalvato();
              track("salva", { id: uuid ?? pendingPlace.id, lat: pendingPlace.lat, lng: pendingPlace.lng }, { fonte: "finestra", ...((tags ?? []).includes(VISIT_DONE) ? { stato: VISIT_DONE } : (tags ?? []).includes(VISIT_WANT) ? { stato: VISIT_WANT } : {}) });
              // Mai i nomi delle raccolte: sono testo scritto dall'utente ("Cena con Giulia").
              if (uuid) {
                setPlaceUuids((prev) => ({ ...prev, [pendingPlace.id]: uuid }));
                setSavedIds((prev) => new Set(prev).add(uuid));
              }
              setSavedPlaces(prev => [
                ...prev.filter(p => p.id !== uuid),
                // Revisore 15/11: già salvato col lucchetto e foglio lasciato spento → nel database resta true, qui pure.
                { ...pendingPlace, id: uuid ?? pendingPlace.id, tags, note, soloPerMe: soloPerMe === true || prev.some((p) => p.id === uuid && p.soloPerMe === true), fuoriGusti: prev.some((p) => p.id === uuid && p.fuoriGusti === true) },
              ]);
              setPendingSavePlaceId(null);
              setPendingSaveTags([]);
            }}
            onCancel={() => { setPendingSavePlaceId(null); setPendingSaveTags([]); }}
          />
        ) : null;
      })()}

      {pendingEditPlace && userId && (
        <SaveModal
          place={pendingEditPlace}
          knownTags={availableTags}
          userId={userId}
          mode="edit"
          initialTags={pendingEditPlace.tags ?? []}
          initialNote={pendingEditPlace.note ?? ""}
          initialConsigliatoDa={savedPlaces.find((p) => p.id === pendingEditPlace.id)?.consigliatoDa ?? null}
          initialSoloPerMe={savedPlaces.find((p) => p.id === pendingEditPlace.id)?.soloPerMe === true}
          initialFuoriGusti={savedPlaces.find((p) => p.id === pendingEditPlace.id)?.fuoriGusti === true}
          onSaved={(tags, note, _uuid, consigliatoDa, soloPerMe, fuoriGusti) => {
            const updated = { ...pendingEditPlace, tags, note, consigliatoDa: consigliatoDa ?? null, soloPerMe: soloPerMe === true, fuoriGusti: fuoriGusti === true };
            setSavedPlaces((prev) =>
              prev.map((p) => (p.id === pendingEditPlace.id ? updated : p))
            );
            setPendingEditPlace(null);
          }}
          onCancel={() => setPendingEditPlace(null)}
        />
      )}

      {/* Con la scheda aperta l'avviso sale sopra la barra Salva/Percorso/Chiama/Sito (prima la copriva).
          Mai sopra una ricerca, né mentre arriva né sui risultati: copriva metà della prima card (giro del 1/11, D18). */}
      {nearbySaved && !savedToast && !selected && aiSearch === null && !aiSearching && view === "all" && (
        <div className="pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-3 lg:right-[var(--pannello)]" style={{ bottom: "calc(var(--nav-height-mobile) + var(--nav-sporgenza) + 0.5rem)" }}>
          <div role="status" data-testid="vicino-salvato" className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-card bg-brand px-4 py-2.5 text-white shadow-float">
            <span className="min-w-0 flex-1 text-sm font-sans">
              <span className="font-semibold">📌 A {distanceLabel(userPos ?? nearbySaved.place, nearbySaved.place)}</span> c&apos;è {nearbySaved.place.name}, che volevi provare
              {ricordoVicino?.id === nearbySaved.place.id && (
                <span data-testid="vicino-ricordo" className="mt-0.5 line-clamp-2 text-xs text-white/80">{ricordoVicino.testo}</span>
              )}
            </span>
            <button
              type="button"
              onClick={() => { dispatch({ type: "OPEN_VENUE", placeId: nearbySaved.place.id }); setNearbySaved(null); }}
              className="min-h-10 shrink-0 rounded-pill bg-accent px-4 text-sm font-display font-semibold active:scale-95"
            >
              Apri
            </button>
            <button type="button" data-testid="vicino-salvato-chiudi" aria-label="Chiudi" onClick={() => setNearbySaved(null)} className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center text-white/80 active:scale-95">
              <X size={16} aria-hidden />
            </button>
          </div>
        </div>
      )}
      {cardAmico && userId && !selected && (
        <CardAmico
          key={cardAmico.id}
          posto={cardAmico}
          userId={userId}
          onChiudi={chiudiCardAmico}
          // Salvato: diventa uno dei tuoi (segnalino tuo al posto di quello dell'amico), senza rileggere la pagina.
          onSalvato={(p: PostoAmico) => {
            const nuovo: Place = { id: p.id, name: p.name, category: p.category, address: p.address, lat: p.lat, lng: p.lng, tags: ["Da provare"], note: null, rating: null, priceLevel: null, savedAt: new Date().toISOString(), consigliatoDa: p.chi[0]?.nome ?? null };
            setSavedPlaces((prev) => (prev.some((x) => x.id === p.id) ? prev : [...prev, nuovo]));
            setSavedIds((prev) => new Set(prev).add(p.id));
          }}
          onAnnullato={(p: PostoAmico) => {
            setSavedPlaces((prev) => prev.filter((x) => x.id !== p.id));
            setSavedIds((prev) => { const n = new Set(prev); n.delete(p.id); return n; });
          }}
        />
      )}
      {savedToast && (
        <div className="pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-3 lg:right-[var(--pannello)]" style={{ bottom: selected ? "calc(var(--nav-height-mobile) + 5.75rem)" : "calc(var(--nav-height-mobile) + var(--nav-sporgenza) + 0.5rem)" }}>
          <div role="status" data-testid="salvato-avviso" className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-card bg-brand px-4 py-2.5 text-white shadow-float">
            <span className="min-w-0 flex-1 truncate text-sm font-sans">
              <span className="font-semibold">📌 Salvato</span> · {savedToast.name}{toastAltri > 0 ? ` e altri ${toastAltri}` : ""}
            </span>
            <button
              type="button"
              onClick={() => { setPendingEditPlace(savedToast); setSavedToast(null); }}
              className="min-h-10 shrink-0 rounded-pill bg-white/15 px-3 text-sm font-display font-semibold active:scale-95"
            >
              Aggiungi nota
            </button>
          </div>
        </div>
      )}

      {/* Ricerca in corso senza card iniziale (link ?q=, home): card fantasma come Places, la mappa non resta muta. */}
      {aiSearching && aiSearch === null && welcomeHidden && overlay.kind === "none" && (
        <div data-testid="ricerca-in-corso" className="pointer-events-none absolute left-0 right-0 z-10 lg:static lg:col-start-2 lg:row-start-2 lg:min-h-0 lg:overflow-hidden lg:border-l lg:border-border" style={{ bottom: "var(--nav-height-mobile)" }}>
          <div className="mx-3 mb-2 w-fit max-w-[calc(100%-1.5rem)] rounded-card bg-surface px-4 py-2 shadow-float lg:mx-5 lg:shadow-none">
            <p className="truncate font-title text-base font-semibold text-brand first-letter:uppercase">{aiQuery}</p>
            <p className="flex items-center gap-2 text-xs font-sans text-text-muted">
              <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-border border-t-accent" />
              Cerco i posti giusti…
            </p>
          </div>
          <div className="flex gap-3 overflow-hidden px-3 pb-3 lg:flex-col lg:px-5">
            {[0, 1].map((i) => (
              <div key={i} className="h-[190px] w-[78vw] max-w-sm shrink-0 animate-pulse rounded-card bg-brand/80 p-4 shadow-float lg:w-auto lg:max-w-none">
                <div className="h-7 w-7 rounded-full bg-white/20" />
                <div className="mt-4 h-5 w-2/3 rounded bg-white/25" />
                <div className="mt-2 h-3 w-1/3 rounded bg-white/15" />
                <div className="mt-4 h-3 w-5/6 rounded bg-white/15" />
              </div>
            ))}
          </div>
        </div>
      )}

      {filterLoading && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center pt-24 lg:right-[var(--pannello)] lg:pt-20">
          <div className="pointer-events-auto flex items-center gap-2 rounded-pill bg-surface px-4 py-2 shadow-float">
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-border border-t-accent" />
            <span className="text-sm font-sans text-text">Sto cercando…</span>
          </div>
        </div>
      )}

      {filterError && (
        <div className="absolute inset-x-0 top-0 z-20 flex justify-center pt-24 lg:right-[var(--pannello)] lg:pt-20">
          <button
            type="button"
            onClick={() => setFilterError(null)}
            className="rounded-pill bg-surface px-4 py-2 text-sm font-sans text-text shadow-float"
          >
            {filterError} ✕
          </button>
        </div>
      )}

      {salvatiListaOn && userId && (
        <SalvatiLista
          userId={userId}
          all={savedPlaces}
          activeTag={activeTag}
          onTag={pickTag}
          zona={zonaScelta}
          onZona={(z) => { setZonaScelta(z); setActiveCity(null); }}
          query={savedQuery}
          onQuery={setSavedQuery}
          origin={userPos}
          locating={geoState === "loading"}
          onLocate={goToMyPosition}
          verdicts={venueDetails}
          hideOnDesktop={venueOpen}
          onMap={apriMappaSalvati}
          onOpen={(place, order) => {
            setCarouselOrder(order);
            setFocusedId(place.id);
            viewBeforeVenue.current = { latitude: viewState.latitude, longitude: viewState.longitude, zoom: viewState.zoom };
            dispatch({ type: "OPEN_VENUE", placeId: place.id });
            const map = (mapRef.current as { getMap?: () => { jumpTo: (opts: { center: [number, number]; zoom: number }) => void } } | null)?.getMap?.();
            if (map) map.jumpTo({ center: [place.lng, place.lat], zoom: Math.max(viewState.zoom, 15) });
          }}
        />
      )}

      {overlay.kind === "list" && !salvatiListaOn && (
        <BottomSheet
          places={clusterPlaces ?? salvatiInOrdine}
          // Nei salvati: il verdetto già in cache (place_synthesis), letto all'avvio senza costi.
          details={aiSearch !== null || view === "saved" ? venueDetails : undefined}
          savedMode={view === "saved" && aiSearch === null}
          showCity={view === "saved" && aiSearch === null && activeCity === null && !zonaAccesa}
          loadingVerdicts={aiSearch !== null && loadingVerdicts}
          variant={listVariant}
          pillSlot={listNew && listVariant === "b" ? pillSlot : null}
          simileA={aiSearch !== null && view === "all" ? aiSearch.simileA ?? null : null}
          // Nei salvati "Più vicini" ha senso solo dalla posizione vera, non dal punto dell'ultima ricerca.
          origin={view === "saved" ? origineSalvati : userPos ?? searchOrigin}
          distanceOrigin={userPos}
          // Nei salvati l'ordine si sceglie nel foglio "Filtri" (niente riga di chip in più).
          nearest={view === "saved" && aiSearch === null ? savedNearestOn && (!ordineListaOn || origineSalvati !== userPos) : undefined}
          quick={quickFilters}
          title={aiSearch !== null && view === "all" ? (aiSearch.simileA ? `Altri come ${aiSearch.simileA}` : aiSearch.query ?? null) : null}
          shareQuery={aiSearch?.simileA ? aiSearch.query ?? null : null}
          heading={view === "saved" && aiSearch === null
            ? `I tuoi posti${activeCity ? ` · ${activeCity}` : zonaAccesa ? ` · ${zonaAccesa.nome}` : ""}`
            : aiSearch !== null && aiSearch.query == null && countActive(filters) > 0 ? `Filtri: ${filtersSummary(filters)}` : null}
          focusedId={focusId}
          understood={aiSearch?.filtri ? filtriParts(aiSearch.filtri).slice(0, 4) : []}
          capito={aiSearch?.filtri ? capitoBreve(aiSearch.filtri) : []}
          setAside={setAsideLista}
          offTopic={aiSearch?.fuoriTema}
          removed={clusterPlaces === null ? aiSearch?.tolti : undefined}
          frase={frase}
          onOrder={setCarouselOrder}
          onTre={setTreIds}
          treDi={treDi}
          onTreDi={setTreDi}
          onRefine={() => { dispatch({ type: "OPEN_AI" }); if (barOn) barInputRef.current?.focus(); }}
          showSearchFeedback={clusterPlaces === null}
          onShareList={shareOn && view === "saved" && aiSearch === null ? async (list) => {
            // Come la mappa condivisibile di Mapstr, ma senza dati pubblici: un messaggio con i link.
            const lines = list.slice(0, 30).map((p) => {
              const gid = Object.keys(placeUuids).find((g) => placeUuids[g] === p.id);
              const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name)}${gid ? `&query_place_id=${encodeURIComponent(gid)}` : ""}`;
              // La nota è privata ("solo per te"): non finisce nel messaggio.
              return `• ${p.name}\n  ${url}`;
            });
            const text = `I miei posti su Mapetite${activeCity ? ` · ${activeCity}` : ""}:\n\n${lines.join("\n")}`;
            try {
              if (typeof navigator.share === "function") { await navigator.share({ title: "I miei posti su Mapetite", text }); return "shared"; }
              await navigator.clipboard.writeText(text);
              return "copied";
            } catch {
              return null; // foglio di condivisione chiuso
            }
          } : undefined}
          onOpenArticle={articleOn && aiSearch !== null && view === "all" && clusterPlaces === null ? () => setArticleOpen(true) : undefined}
          isSaved={isPlaceSaved}
          // "Altri come questo": il titolo dice già "come chi"; sulle card restano i ✓ con la prova.
          similarTo={aiSearch !== null && view === "all" && !aiSearch.simileA && savedPlaces.length > 0 ? (() => {
            const simili = similiInLista(displayedPlaces.filter((p) => !isPlaceSaved(p.id)), savedPlaces);
            return (id: string) => simili.get(id) ?? null;
          })() : undefined}
          savedLabel={(id) => {
            const uuid = resolveUuid(id);
            const tags = uuid ? savedPlaces.find((p) => p.id === uuid)?.tags : null;
            if (!uuid || !savedIds.has(uuid)) return null;
            return tags?.includes(VISIT_DONE) ? "✓ Ci sono stato" : tags?.includes(VISIT_WANT) ? "📌 Da provare" : "📌 Salvato";
          }}
          // Già salvato: la scheda permette di modificarlo o rimuoverlo (vedi quickSave).
          onSave={aiSearch !== null && view === "all" ? (place) => { void quickSave(place); } : undefined}
          onFocus={(place) => { setFocusedId(place.id); panIntoView(place); }}
          // Da computer: il mouse su una card accende il suo pin, senza spostare la mappa.
          onHover={(place) => setFocusedId(place.id)}
          shareAt={searchOrigin ?? { lat: viewState.latitude, lng: viewState.longitude }}
          onNearestToggle={() => { daInquadrare.current = true; }}
          onToggleQuick={(f) => setQuickFilters((prev) => {
            const next = new Set(prev);
            if (next.has(f)) next.delete(f);
            else next.add(f);
            return next;
          })}
          onSelect={(place) => {
            viewBeforeVenue.current = { latitude: viewState.latitude, longitude: viewState.longitude, zoom: viewState.zoom };
            dispatch({ type: "OPEN_VENUE", placeId: place.id });
            const map = (mapRef.current as { getMap?: () => { flyTo: (opts: { center: [number, number]; zoom: number }) => void } } | null)?.getMap?.();
            if (map) map.flyTo({ center: [place.lng, place.lat], zoom: Math.max(viewState.zoom, 17) });
          }}
          fromSaved={dalSalvatiVisti}
          consiglioInArrivo={consiglioAtteso != null && aiSearch?.id === consiglioAtteso && view === "all" && clusterPlaces === null}
          consiglioChiesto={consiglioChiesto != null && aiSearch?.id === consiglioChiesto && view === "all" && clusterPlaces === null}
          consiglio={(() => {
            if (!consiglio || aiSearch?.id !== consiglio.ticket || view !== "all" || clusterPlaces !== null) return null;
            const place = displayedPlaces.find((p) => p.id === consiglio.id);
            return place ? { place, perche: consiglio.perche } : null;
          })()}
          onOpenSaved={(place) => apriDaiSalvati(place, "riga")}
          onClose={() => { setClusterPlaces(null); setFilterError(null); clearAiSearch(); setAiQuery(""); dispatch({ type: "RESET" }); }}
        />
      )}

      {articleOpen && articleOn && aiSearch !== null && view === "all" && (
        <AnswerArticle
          title={aiSearch.query ?? aiQuery}
          understood={aiSearch.filtri ? filtriParts(aiSearch.filtri).slice(0, 4) : []}
          places={(() => {
            // Stesso ordine e stessi filtri rapidi del carosello.
            const byId = new globalThis.Map(displayedPlaces.map((p) => [p.id, p]));
            const ordered = carouselOrder.map((id) => byId.get(id)).filter((p): p is Place => p != null);
            return ordered.length > 0 || quickFilters.size > 0 ? ordered : displayedPlaces;
          })()}
          details={venueDetails}
          loadingVerdicts={loadingVerdicts}
          origin={userPos /* distanza solo dalla posizione vera (collaudo 23/10) */}
          isSaved={isPlaceSaved}
          onSave={(place) => { void quickSave(place); }}
          onSelect={(place) => dispatch({ type: "OPEN_VENUE", placeId: place.id })}
          onAsk={(q) => { setArticleOpen(false); setAiQuery(q); void runAISearch(q); }}
          shareAt={searchOrigin ?? { lat: viewState.latitude, lng: viewState.longitude }}
          onClose={() => setArticleOpen(false)}
        />
      )}

      {/* Foglio "Filtri" dei salvati: tutto ciò che prima erano tre righe di chip sempre in vista. */}
      {savedSheetOpen && savedControlsOn && (
          <div data-testid="salvati-foglio" className="fixed inset-x-0 top-0 z-50 flex items-end justify-center bg-black/40" style={{ bottom: "var(--nav-height-mobile)" }} onClick={() => setSavedSheetOpen(false)}>
            <div role="dialog" aria-label="Filtri dei salvati" onClick={(e) => e.stopPropagation()} className="max-h-full w-full max-w-md overflow-y-auto rounded-t-card bg-surface px-4 pb-4 pt-3 shadow-float">
              <div className="flex items-center justify-between">
                <p className="font-title text-lg font-semibold text-brand">Filtra i salvati</p>
                <button type="button" aria-label="Chiudi i filtri" onClick={() => setSavedSheetOpen(false)} className="flex h-10 w-10 items-center justify-center text-text-muted"><X size={20} aria-hidden /></button>
              </div>
              <p className="mb-1.5 mt-1 text-xs font-display font-semibold uppercase tracking-wide text-text-muted">Stato</p>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" aria-pressed={activeTag !== VISIT_WANT && activeTag !== VISIT_DONE} onClick={() => pickTag(null)} className={sheetChip(activeTag !== VISIT_WANT && activeTag !== VISIT_DONE)}>Tutti · {savedPlaces.length}</button>
                {[VISIT_WANT, VISIT_DONE].map((t) => (
                  <button key={t} type="button" aria-pressed={activeTag === t} onClick={() => pickTag(activeTag === t ? null : t)} className={sheetChip(activeTag === t)}>
                    {tagLabel(t)} · {countTag(t)}
                  </button>
                ))}
              </div>
              {availableCities.length > 1 && (
                <>
                  <p className={sheetSection}>Città</p>
                  <div className="flex flex-wrap gap-1.5">
                    {availableCities.map(({ city, count }) => (
                      <button
                        key={`c-${city}`}
                        type="button"
                        aria-pressed={activeCity === city}
                        onClick={() => {
                          const next = activeCity === city ? null : city;
                          setActiveCity(next); setZonaScelta(next); clearAiSearch(); setClusterPlaces(null); setFilterError(null);
                          fitToPlaces(filterSaved(savedPlaces, activeTag, next, savedQuery), 150, 0, [], true);
                        }}
                        className={sheetChip(activeCity === city)}
                      >
                        📍 {city} · {count}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {sheetCollections.length > 0 && (
                <>
                  <p className={sheetSection}>Raccolte</p>
                  <div className="flex flex-wrap gap-1.5">
                    {sheetCollections.map((tag) => (
                      <button key={tag} type="button" aria-pressed={activeTag === tag} onClick={() => pickTag(activeTag === tag ? null : tag)} className={sheetChip(activeTag === tag)}>
                        {tagLabel(tag)} · {countTag(tag)}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {/* Nella lista l'ordine è per vicinanza (con la posizione): "Ordine" vale per la mappa. */}
              {!salvatiListaOn && <p className={sheetSection}>Ordine</p>}
              {!salvatiListaOn && <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" aria-pressed={!savedNearestOn} onClick={() => setSavedNearest(false)} className={sheetChip(!savedNearestOn)}>Ultimi salvati</button>
                {userPos ? (
                  <button type="button" aria-pressed={savedNearestOn} onClick={() => setSavedNearest((v) => !v)} className={sheetChip(savedNearestOn)}>Più vicini</button>
                ) : (
                  <span className="text-xs font-sans text-text-muted">Per ordinarli per distanza tocca <LocateFixed size={12} className="inline" aria-hidden /> in alto</span>
                )}
              </div>}
              <button
                type="button"
                data-testid="salvati-tipo"
                onClick={() => { setSavedSheetOpen(false); clearAiSearch(); setAiQuery(""); setAiError(null); dispatch({ type: "OPEN_FILTERS" }); }}
                className="mt-4 flex min-h-11 w-full items-center justify-between rounded-btn border border-border px-3 text-sm font-display font-semibold text-brand active:scale-[0.99]"
              >
                Tipo di locale, voto e prezzo <ChevronRight size={16} aria-hidden />
              </button>
              {/* "Non so dove andare": sceglie a caso tra i salvati mostrati, prima quelli "Da provare". */}
              {pickOn && sheetShown.length >= 2 && (
                <button
                  type="button"
                  data-testid="scegli-tu"
                  onClick={() => {
                    trackFeature("sorprendimi");
                    setSavedSheetOpen(false);
                    const want = sheetShown.filter((p) => p.tags?.includes(VISIT_WANT));
                    const pool = (want.length > 0 ? want : sheetShown).filter((p) => p.id !== selected?.id);
                    const place = pool[Math.floor(Math.random() * pool.length)] ?? sheetShown[0];
                    setFocusedId(place.id);
                    dispatch({ type: "OPEN_VENUE", placeId: place.id });
                    const map = (mapRef.current as { getMap?: () => { flyTo: (opts: { center: [number, number]; zoom: number }) => void } } | null)?.getMap?.();
                    if (map) map.flyTo({ center: [place.lng, place.lat], zoom: Math.max(viewState.zoom, 15) });
                  }}
                  className="mt-2 flex min-h-11 w-full items-center justify-between rounded-btn border border-border px-3 text-sm font-display font-semibold text-accent active:scale-[0.99]"
                >
                  🎲 Non sai scegliere? Scegli tu <ChevronRight size={16} aria-hidden />
                </button>
              )}
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => { setActiveTag(null); setActiveCity(null); setZonaScelta(null); setSavedQuery(""); setSavedNearest(false); clearAiSearch(); setClusterPlaces(null); setFilterError(null); }}
                  className="min-h-11 rounded-btn border border-border px-4 text-sm font-display font-semibold text-text"
                >
                  Azzera filtri
                </button>
                <button type="button" data-testid="salvati-mostra" onClick={() => setSavedSheetOpen(false)} className="min-h-11 flex-1 rounded-btn bg-brand px-4 text-sm font-display font-semibold text-white active:scale-[0.99]">
                  {sheetShown.length === 0 ? "Nessun posto" : `Mostra ${sheetShown.length} ${sheetShown.length === 1 ? "posto" : "posti"}`}
                </button>
              </div>
            </div>
          </div>
      )}

      <FiltersSheet
        isOpen={overlay.kind === "filters"}
        filters={filters}
        onClose={() => dispatch({ type: "CLOSE" })}
        onApply={(f) => { setClusterPlaces(null); setFilterError(null); setFilters(f); void runFilteredSearch(f); }}
        city={cityNear(viewState.latitude, viewState.longitude)}
      />
    </div>
  );
}

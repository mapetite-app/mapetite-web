"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CalendarPlus, CalendarX, Check, Ban, MessageCircle, MoreHorizontal, Navigation, Phone, Globe, Copy, Trash2, Undo2 } from "lucide-react";
import {
  bookingStatus,
  dateKey,
  dayLabel,
  fromKey,
  inizioLocale,
  loadBookings,
  annullaPieno,
  pienoRecente,
  removeBooking,
  scaricaIcs,
  segnaPieno,
  splitBookings,
  subscribeBookings,
  updateBooking,
  type BookingRequest,
} from "@/lib/booking";
import { track, trackFeature } from "@/lib/track";
import { segnaVisitaFuori, type VisitaFuori } from "@/lib/diario-write";
import { PerQuando } from "@/components/domanda-prenotato";
import PrenotazioniAccount from "@/components/prenotazioni-account";
import type { StatoAccount } from "@/lib/prenotazioni-sync";
import { useBeta, useOptIn } from "@/lib/beta";
import { useInfoLocale } from "@/components/posto-locale";
import { Disdetta } from "@/components/booking-reminder";
import { caparraPer, pulisciTavolate, scadenzaDisdetta, TAVOLATA_DA } from "@/lib/tavolate";
import { romaAlle } from "@/lib/voto-gruppo";
import QuantoATesta, { mostraQuota, mostraQuotaOggi } from "@/components/quanto-a-testa";
import DaPrenotare, { postiDaPrenotare, type PostoDaPrenotare } from "@/components/da-prenotare";
import PianoBSezione from "@/components/piano-b";
import { scegliPianoB, type CandidatoPianoB, type TipoPosto } from "@/lib/piano-b";

// "Le mie prenotazioni" (piano 1.5b): le richieste mandate ai locali dal foglio Prenota,
// salvate nel telefono. Stato: Richiesta inviata → Confermata (lo segna l'utente: Mapetite
// non vede le risposte del locale) → Fatta, con "Com'è andata?".

const EMPTY: BookingRequest[] = [];
const subscribeNothing = () => () => {};
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MONTHS = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const WEEK = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];

const VIA: Record<BookingRequest["via"], { label: string; Icon: typeof Phone }> = {
  whatsapp: { label: "Inviata su WhatsApp", Icon: MessageCircle },
  telefono: { label: "Chiesta per telefono", Icon: Phone },
  sito: { label: "Chiesta dal sito del locale", Icon: Globe },
  copiato: { label: "Messaggio copiato", Icon: Copy },
};
const OUTCOMES = [
  ["bene", "👍 Mi è piaciuto"],
  ["male", "👎 Non fa per me"],
  ["non-andato", "Non ci sono andato"],
] as const;
const OUTCOME_LABEL: Record<NonNullable<BookingRequest["outcome"]>, string> = {
  bene: "👍 Ti è piaciuto",
  male: "👎 Non faceva per te",
  "non-andato": "Non ci sei andato",
};

// Segnali (src/lib/track.ts): tipi esistenti, il dettaglio in "nome" / "stato" / "fonte" (chiavi ammesse da /api/events).
function placeOf(b: BookingRequest) {
  return b.lat != null && b.lng != null ? { id: b.placeId, lat: b.lat, lng: b.lng } : { id: b.placeId };
}
function signal(nome: string, b: BookingRequest | null, props?: Record<string, string | number>) {
  track("funzione", b ? placeOf(b) : null, { ...props, nome });
}

/** "Per le tavolate" (proposta 95) nel promemoria: per una tavolata già prenotata (6 o più, giorno e ora noti) la
 *  regola del locale verificato che vale adesso: "Disdetta gratis fino a mercoledì 2 dicembre alle 20:30" e la
 *  caparra per il vostro numero. Solo se il titolare l'ha detto; altrimenti niente. */
function TavolataPromemoria({ b }: { b: BookingRequest }) {
  const info = useInfoLocale(b.placeId);
  const acceso = useOptIn("tavolate");
  const [ora] = useState(() => new Date()); // l'ora dell'apertura della pagina, non a ogni render (revisore 28/11)
  if (!acceso || !b.people || b.people < TAVOLATA_DA || !b.date || !b.time || !info?.verificato || !info.tavolate) return null;
  const t = pulisciTavolate(info.tavolate.max, info.tavolate.caparra, info.tavolate.disdetta, info.tavolate.at);
  const alle = romaAlle(b.date, b.time);
  const sc = alle ? scadenzaDisdetta(t, alle.toISOString(), ora) : null; // la lista è solo di quelle in arrivo
  const cap = caparraPer(t, b.people);
  if (!sc?.testo && !cap) return null;
  // Quarto revisore 28/11: in rosso solo la scadenza passata, non la caparra (che può essere una buona notizia).
  return (
    <p data-testid="tavolate-promemoria" className="mt-1.5 font-sans text-xs leading-snug text-text">
      <span aria-hidden>👥 </span>
      {sc?.testo && <span className={sc.passata ? "font-display font-semibold text-error" : undefined}>{sc.testo}</span>}
      {sc?.testo && cap ? " · " : null}
      {cap}
      <span className="font-normal text-text-muted">{"\u00a0· dice il locale"}</span>
    </p>
  );
}

function people(n: number | null): string | null {
  return n ? `${n} ${n === 1 ? "persona" : "persone"}` : null;
}
function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function downloadIcs(b: BookingRequest) {
  if (scaricaIcs(b)) signal("prenotazione_calendario", b);
}

// Il canale: "Prenotazione su TheFork" per le piattaforme, non "dal sito del locale".
function viaDi(b: BookingRequest): { label: string; Icon: typeof Phone } {
  if (b.via === "sito" && b.piattaforma) return { label: `Richiesta su ${b.piattaforma}`, Icon: Globe };
  return VIA[b.via] ?? VIA.copiato;
}

function DateTile({ date, muted }: { date: string | null; muted?: boolean }) {
  const d = date ? fromKey(date) : null;
  return (
    <div
      aria-hidden
      className={`flex w-14 shrink-0 flex-col items-center justify-center rounded-btn py-2 ${muted ? "bg-surface text-text-muted" : "bg-brand text-white"}`}
    >
      {d ? (
        <>
          <span className={`text-[11px] font-display font-semibold uppercase tracking-wide ${muted ? "" : "text-accent"}`}>{WEEK[d.getDay()]}</span>
          <span className="font-title text-2xl font-semibold leading-none">{d.getDate()}</span>
          <span className="mt-0.5 text-[11px] font-sans">{MONTHS[d.getMonth()]}</span>
        </>
      ) : (
        // Senza giorno (revisore 14/11): "Da fissare", non un "?" che sembra un errore.
        <span data-testid="prenotazione-da-fissare" className="px-1 text-center text-[11px] font-display font-semibold uppercase leading-tight tracking-wide">Da fissare</span>
      )}
    </div>
  );
}

function RemoveButton({ b, confirmText, voce = false }: { b: BookingRequest; confirmText: string; voce?: boolean }) {
  const [asking, setAsking] = useState(false);
  if (asking) {
    return (
      <div data-testid="prenotazione-togli-conferma" className="mt-3 rounded-btn bg-accent-light p-3">
        <p className="text-sm font-sans text-text">{confirmText}</p>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => { signal("prenotazione_tolta", b, { stato: bookingStatus(b) }); removeBooking(b.id); }}
            className="min-h-10 flex-1 rounded-pill bg-accent px-3 text-sm font-display font-semibold text-white"
          >
            Sì, togli
          </button>
          <button type="button" onClick={() => setAsking(false)} className="min-h-10 flex-1 rounded-pill border border-border bg-white px-3 text-sm font-display font-semibold text-brand">
            No
          </button>
        </div>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setAsking(true)}
      aria-label={`Togli la prenotazione da ${b.placeName}`}
      className={voce ? "flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm font-display font-semibold text-text" : "flex min-h-10 items-center justify-center gap-1 rounded-pill px-1.5 text-sm font-display font-semibold text-text-muted"}
    >
      <Trash2 size={15} className="shrink-0" /> Togli
    </button>
  );
}

function PlaceName({ b, className }: { b: BookingRequest; className: string }) {
  // La scheda pubblica /locali/<id> accetta solo l'id Mapetite (UUID); le prenotazioni nate
  // dalla ricerca hanno l'id Google: in quel caso il nome resta testo.
  if (UUID_RE.test(b.placeId)) {
    return <Link href={`/locali/${b.placeId}`} className={`${className} underline-offset-2 active:underline`}>{b.placeName}</Link>;
  }
  return <span className={className}>{b.placeName}</span>;
}

const VOCE = "flex min-h-11 w-full items-center gap-2 border-b border-border px-3 text-left text-sm font-display font-semibold text-text";

function UpcomingCard({ b, primo = true }: { b: BookingRequest; primo?: boolean }) {
  const status = bookingStatus(b);
  const via = viaDi(b);
  const [altro, setAltro] = useState(false);
  const [disdici, setDisdici] = useState(false);
  // Voce 119: bocciata due volte il 6/12 alle 03:05, terzo revisore 8,6 alle 10:05 → accesa per tutti; si spegne
  // con ?beta=-non-vado.
  const nonVadoAcceso = useBeta("non-vado");
  const quotaAccesa = useOptIn("quota");
  const [oraCard] = useState(() => Date.now());
  const [quando, setQuando] = useState(false);
  // Chi conferma dipende dal canale (revisore 8/11): su TheFork lo segna la persona, non il locale.
  const pf = b.piattaforma;
  // Il giorno è già nel riquadro della data (revisore 14/11: niente data ripetuta): qui solo l'ora.
  const when = b.date ? (b.time ? `Alle ${b.time}` : "Ora da definire") : "Giorno da definire";
  const confermata = status !== "inviata";
  const percorso = b.lat != null && b.lng != null ? (
    <a
      href={`https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="prenotazione-percorso"
      onClick={() => track("percorso", placeOf(b), { fonte: "prenotazioni" })}
      className={confermata ? "flex min-h-10 min-w-0 items-center justify-center gap-1.5 rounded-pill border border-border bg-white px-2 text-sm font-display font-semibold text-brand" : VOCE}
    >
      <Navigation size={15} className={confermata ? "shrink-0" : "shrink-0 text-text-muted"} /> Percorso
    </a>
  ) : null;
  const calendario = (
    <button
      type="button"
      data-testid="prenotazione-calendario"
      disabled={!b.date}
      onClick={() => downloadIcs(b)}
      className={confermata ? "flex min-h-10 min-w-0 items-center justify-center gap-1.5 rounded-pill border border-border bg-white px-2 text-sm font-display font-semibold text-brand disabled:opacity-40" : `${VOCE} disabled:opacity-40`}
    >
      <CalendarPlus size={15} className={confermata ? "shrink-0" : "shrink-0 text-text-muted"} /> Calendario
    </button>
  );
  const altroBtn = (
    <button
      type="button"
      data-testid="prenotazione-altro"
      aria-expanded={altro}
      aria-label={`Altro per ${b.placeName}`}
      onClick={() => { setAltro(!altro); setDisdici(false); }}
      className="flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-pill px-1.5 text-sm font-display font-semibold text-text-muted"
    >
      <MoreHorizontal size={18} className="shrink-0" /> Altro
    </button>
  );
  return (
    <li data-testid="prenotazione-in-arrivo" data-stato={status} className="rounded-card border border-border bg-white p-4 shadow-card">
      <div className="flex gap-3">
        <DateTile date={b.date} />
        <div className="min-w-0 flex-1">
          <PlaceName b={b} className="block truncate font-title text-lg font-semibold leading-tight text-text" />
          <p data-testid="prenotazione-quando-riga" className="mt-0.5 text-sm font-sans text-text">
            <span className="font-semibold">{when}</span>{[people(b.people), b.special].filter(Boolean).map((x) => ` · ${x}`).join("")}
          </p>
          {/* Una sola riga di stato (revisore 14/11): com'è partita la richiesta, oppure che è prenotata. */}
          {confermata ? (
            <p data-testid="prenotazione-confermata" className="mt-1.5 inline-flex items-center gap-1 rounded-pill bg-brand/10 px-2.5 py-1 text-xs font-display font-semibold text-brand">
              <Check size={12} aria-hidden /> {pf ? `Prenotata su ${pf}` : "Prenotata"}
            </p>
          ) : (
            <p data-testid="prenotazione-via" className="mt-1 flex items-center gap-1 text-xs font-sans text-text-muted">
              <via.Icon size={12} aria-hidden /> {via.label}
            </p>
          )}
          {confermata && <TavolataPromemoria b={b} />}
        </div>
      </div>
      {/* Finché non è confermata (revisore 14/11): in vista solo "Sì, l'ho prenotato" e "Altro";
          Percorso e Calendario servono a tavolo fissato, quindi stanno in "Altro". */}
      {!confermata && quando && <PerQuando b={b} onFatto={() => { signal("prenotazione_confermata", b); setQuando(false); }} />}
      {!confermata && !quando && !disdici && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            data-testid="prenotazione-conferma"
            onClick={() => {
              if (!b.date || !b.time) { setQuando(true); return; }
              updateBooking(b.id, { confirmed: true }); signal("prenotazione_confermata", b);
            }}
            // Corallo pieno solo sulla prima da confermare (revisore 14/11: niente muro corallo); le altre a contorno.
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-pill px-4 text-sm font-display font-semibold active:scale-[0.98] ${primo ? "min-h-11 bg-accent text-white" : "min-h-10 border border-accent bg-white text-accent"}`}
          >
            <Check size={16} /> Sì, l&apos;ho prenotato
          </button>
          {altroBtn}
        </div>
      )}
      {confermata && !disdici && (
        <div className="mt-3 grid grid-cols-[1fr_1fr_auto] gap-2">
          {percorso ?? <span />}
          {calendario}
          {altroBtn}
        </div>
      )}
      {/* "Altro" (revisore 14/11): le azioni rare fuori dalla vista, un tocco più in là. */}
      {altro && !disdici && (
        <div data-testid="prenotazione-altro-menu" className="mt-2 overflow-hidden rounded-btn border border-border bg-white">
          {/* Proposta 136: il locale ha detto no → tra le passate come «Erano pieni», e in cima i tuoi piano B. */}
          {!confermata && (
            <button
              type="button"
              data-testid="prenotazione-pieno"
              onClick={() => { segnaPieno(b.id); signal("prenotazione_pieno", b, { contesto: "prenotazioni" }); setAltro(false); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              className={VOCE}
            >
              <Ban size={15} className="shrink-0 text-text-muted" /> Erano pieni
            </button>
          )}
          {!confermata && percorso}
          {!confermata && calendario}
          {confermata && (
            <button
              type="button"
              data-testid="prenotazione-annulla-conferma"
              onClick={() => { updateBooking(b.id, { confirmed: false }); signal("prenotazione_confermata", b, { stato: "annullata" }); setAltro(false); }}
              className="flex min-h-11 w-full items-center gap-2 border-b border-border px-3 text-left text-sm font-display font-semibold text-text"
            >
              <Undo2 size={15} className="shrink-0 text-text-muted" /> Annulla conferma
            </button>
          )}
          {/* 6/12 (no-show al 12,8%): «Non ci vado più» con la disdetta già scritta per il locale, anche per i tavoli
              lontani (prima la proponevano solo i promemoria del giorno prima e del giorno stesso). */}
          {nonVadoAcceso &&
            <button
              type="button"
              data-testid="prenotazione-non-vado"
              onClick={() => setDisdici(true)}
              className="flex min-h-11 w-full items-center gap-2 border-b border-border px-3 text-left text-sm font-display font-semibold text-text"
            >
              <CalendarX size={15} className="shrink-0 text-text-muted" /> Non ci vado più
            </button>
          }
          <RemoveButton
            b={b}
            voce
            confirmText={b.confirmed ? "La togli da qui. Se non ci vai più, avvisa il locale." : "La togli dall'elenco. Se l'avevi già inviata, avvisa il locale."}
          />
        </div>
      )}
      {/* Revisore 6/12: con la disdetta aperta il resto della card si nasconde (niente «Sì, l'ho prenotato» sopra, niente
          «Togli» doppio): una cosa sola, con «Indietro». */}
      {/* Proposta 124 la sera stessa (spenta: ?beta=quota, bocciata due volte il 7/12). */}
      {quotaAccesa && !altro && mostraQuotaOggi(b, new Date(oraCard)) && <QuantoATesta b={b} />}
      {altro && disdici && (
        <>
          <Disdetta b={b} chiaro />
          <button type="button" data-testid="prenotazione-non-vado-indietro" onClick={() => { setDisdici(false); setAltro(false); }} className="mt-1 min-h-10 text-sm font-display font-semibold text-brand underline underline-offset-2">
            Indietro
          </button>
        </>
      )}
    </li>
  );
}

function PastCard({ b, userId }: { b: BookingRequest; userId: string | null }) {
  const status = bookingStatus(b);
  // 12/12: «Com'è andata?» segna anche la visita sulla mappa (o una volta in più, se c'eri già stato).
  const [visita, setVisita] = useState<VisitaFuori | "errore" | null>(null);
  const quotaAccesa = useOptIn("quota");
  const [ora] = useState(() => Date.now());
  const inizio = inizioLocale(b);
  const annullabile = !!inizio && inizio.getTime() > ora;
  const when = [b.date ? capitalize(dayLabel(b.date)) : null, b.time ? `alle ${b.time}` : null, people(b.people)].filter(Boolean).join(" · ");
  return (
    <li data-testid="prenotazione-passata" data-stato={status} className="rounded-card border border-border bg-surface p-4">
      <div className="flex gap-3">
        <DateTile date={b.date} muted />
        <div className="min-w-0 flex-1">
          <PlaceName b={b} className="block truncate font-title text-lg font-semibold leading-tight text-text" />
          <p className="mt-0.5 text-sm font-sans text-text-muted">{when}</p>
          {b.outcome && (
            <p data-testid="prenotazione-esito" className="mt-1.5 inline-flex rounded-pill bg-white px-2.5 py-1 text-xs font-display font-semibold text-brand">
              {b.pieno ? "Erano pieni" : b.disdetta ? "Disdetta" : OUTCOME_LABEL[b.outcome]}
            </p>
          )}
        </div>
      </div>
      {status === "da-dire" && (
        <div data-testid="prenotazione-com-e-andata" className="mt-3">
          <p className="text-sm font-display font-semibold text-accent">Com&apos;è andata?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {OUTCOMES.map(([outcome, label]) => (
              <button
                key={outcome}
                type="button"
                onClick={() => {
                  updateBooking(b.id, { outcome });
                  signal("prenotazione_esito", b, { stato: outcome });
                  if (outcome !== "non-andato") track("ci_sono_stato", placeOf(b), { fonte: "prenotazioni", stato: outcome });
                  if (outcome !== "non-andato" && userId && b.date) {
                    void segnaVisitaFuori(userId, b.placeId, b.date, outcome === "bene" ? "Mi è piaciuto" : "Non fa per me").then((v) => {
                      if (v === "senza-posto") return;
                      setVisita(v ?? "errore");
                      if (v) trackFeature("visita_da_prenotazione", { stato: v.esito, risultati: v.volte });
                    });
                  }
                }}
                className="min-h-10 rounded-pill border border-border bg-white px-3 text-sm font-display font-semibold text-brand active:scale-95"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      {visita && visita !== "errore" && <VisitaSegnata v={visita} />}
      {/* Revisore 12/12: se la mappa non si aggiorna lo si dice, con la strada per farlo a mano. */}
      {visita === "errore" && (
        <p data-testid="prenotazione-visita-errore" className="mt-3 text-sm font-sans text-text-muted">
          Non sono riuscito a segnarlo sulla mappa.{" "}
          {UUID_RE_PREN.test(b.placeId) && <Link href={`/mappa?salvato=${b.placeId}`} className="font-display font-semibold text-accent">Segnalo dalla scheda ›</Link>}
        </p>
      )}
      {/* Proposta 124 (7/12): dopo una cena da 3 o più, negli ultimi 7 giorni, il conto diviso per il gruppo. Una cosa
          alla volta: compare dopo «Com'è andata?». Bocciata due volte il 7/12 (8,5 calcolo; 8,0 la sera stessa): SPENTA,
          si prova con ?beta=quota finché un revisore nuovo non la approva. */}
      {quotaAccesa && status !== "da-dire" && mostraQuota(b, new Date(ora)) && <QuantoATesta b={b} />}
      {/* Revisore 6/12: «Annulla disdetta» e «Togli» sulla stessa riga. */}
      <div className="mt-2 flex items-center justify-between gap-2">
      {/* Minore della 119 (6/12): una disdetta per sbaglio si annulla finché il tavolo non è passato. Il pannello del
          ristoratore toglie la disdetta contata (evento con stato «annullata»). */}
      {b.disdetta != null && annullabile && (
        <button
          type="button"
          data-testid="prenotazione-annulla-disdetta"
          onClick={() => {
            const ore = inizio ? Math.round((inizio.getTime() - Date.now()) / 3_600_000) : null;
            // Revisore 6/12: il locale ha già ricevuto la disdetta e può aver dato via il tavolo: torna «Richiesta
            // inviata» (con «L'hai prenotato?»), mai «Prenotata» da sola.
            updateBooking(b.id, { outcome: null, dismissed: false, disdetta: null, confirmed: false, disdettaAnnullata: Date.now() });
            track("funzione", placeOf(b), { nome: "prenotazione_disdetta", contesto: "annullata", stato: "annullata", pren: b.id, ...(ore != null && ore >= 0 ? { ore } : {}) });
          }}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-pill border border-border bg-white px-3 text-sm font-display font-semibold text-brand active:scale-95"
        >
          <Undo2 size={15} aria-hidden /> Annulla disdetta
        </button>
      )}
      {/* Revisore 12/12: «Erano pieni» toccato per sbaglio si annulla finché il tavolo non è passato. */}
      {b.pieno != null && (annullabile || !b.date || (!b.time && b.date >= dateKey(new Date(ora)))) && (
        <button
          type="button"
          data-testid="prenotazione-annulla-pieno"
          onClick={() => { annullaPieno(b.id); signal("prenotazione_pieno", b, { contesto: "annullata" }); }}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-border bg-white px-3 text-sm font-display font-semibold text-brand active:scale-95"
        >
          <Undo2 size={15} aria-hidden /> Non erano pieni
        </button>
      )}
        <span className="ml-auto"><RemoveButton b={b} confirmText="La togli dallo storico delle prenotazioni." /></span>
      </div>
    </li>
  );
}

const UUID_RE_PREN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Dopo «Com'è andata?»: cosa è cambiato sulla tua mappa, con il link alla scheda del posto.
function VisitaSegnata({ v }: { v: VisitaFuori }) {
  const testo = v.esito === "tornato" ? `↻ Ci sei tornato · ${v.volte}ª volta` : v.esito === "nuova" ? "✓ Segnato tra i tuoi posti provati" : "✓ Già segnato sulla tua mappa";
  return (
    <Link href={`/mappa?salvato=${v.placeId}`} data-testid="prenotazione-visita" data-esito={v.esito} className="mt-3 flex min-h-11 items-center justify-between gap-2 rounded-card bg-white px-3 text-sm font-display font-semibold text-brand">
      <span className="min-w-0 truncate">{testo}</span>
      <span className="shrink-0 text-accent">Vedi ›</span>
    </Link>
  );
}

function EmptyState({ conPosti }: { conPosti: boolean }) {
  // 7/12: con dei Da provare la cosa principale è «Prenota» su uno di quelli (sotto); l'assistente resta un link.
  if (conPosti) {
    return (
      <div data-testid="prenotazioni-vuoto" className="mt-6 flex items-center gap-4 rounded-card border border-border bg-surface p-4 text-text">
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-xl">🗓️</span>
        <span className="min-w-0">
          <span className="block font-title text-lg font-semibold leading-tight">Nessuna prenotazione, per ora</span>
          <span className="mt-0.5 block text-sm font-sans leading-snug text-text-muted">Scegli un posto e prenota in un tocco.</span>
        </span>
      </div>
    );
  }
  return (
    <div data-testid="prenotazioni-vuoto" className="mt-6 rounded-card bg-brand p-6 text-center text-white shadow-float">
      <span aria-hidden className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent text-2xl">🗓️</span>
      <h2 className="mt-4 font-title text-2xl font-semibold leading-tight">Nessuna prenotazione, per ora</h2>
      <p className="mx-auto mt-2 max-w-xs text-sm font-sans leading-relaxed text-white/80">
        Chiedi all&apos;assistente: trova il posto e scrive per te il messaggio al locale.
      </p>
      <p className="mx-auto mt-4 max-w-xs rounded-card bg-white/10 px-4 py-3 text-[15px] font-sans italic text-white">
        «Prenotami sabato alle 21 per 2»
      </p>
      <Link
        href="/assistente"
        data-testid="prenotazioni-vuoto-assistente"
        className="mt-5 inline-flex min-h-12 items-center justify-center rounded-pill bg-accent px-6 text-[15px] font-display font-semibold text-white active:scale-[0.98]"
      >
        Chiedi all&apos;assistente
      </Link>
    </div>
  );
}

export default function PrenotazioniView({ daProvare = [], daProvareTotale = 0, userId = null, pianoB = [], tipi = {} }: { daProvare?: PostoDaPrenotare[]; daProvareTotale?: number; userId?: string | null; pianoB?: CandidatoPianoB[]; tipi?: Record<string, TipoPosto> }) {
  const mounted = useSyncExternalStore(subscribeNothing, () => true, () => false);
  const list = useSyncExternalStore(subscribeBookings, loadBookings, () => EMPTY);
  const { upcoming, past } = splitBookings(list);
  // «I tuoi piano B» (proposta 136): dopo «Erano pieni», i Da provare più adatti, senza quelli con un tavolo in arrivo.
  const [adesso] = useState(() => Date.now());
  const pieno = mounted ? pienoRecente(list, new Date(adesso)) : null;
  const conTavolo = new Set(upcoming.map((b) => b.placeId));
  const alternative = pieno ? scegliPianoB(pieno, tipi[pieno.placeId] ?? null, pianoB, conTavolo) : [];
  // Il primo "Sì, l'ho prenotato" da confermare in corallo pieno, gli altri a contorno (revisore 14/11).
  const primaDaConfermare = upcoming.find((b) => bookingStatus(b) === "inviata")?.id;
  // «Da prenotare»: i Da provare senza un tavolo già in arrivo (le prenotazioni passate non contano).
  // Niente doppioni: i posti già proposti tra i piano B non tornano in «Da prenotare».
  // Né il posto che era pieno.
  const giaPrenotati = new Set([...upcoming.map((b) => b.placeId), ...alternative.map((p) => p.id), ...(pieno ? [pieno.placeId] : [])]);
  const daPrenotare = mounted ? postiDaPrenotare(daProvare, giaPrenotati, list.length === 0 ? 4 : 3) : [];
  // «Tutti i Da provare · N» senza quelli che hanno già un tavolo in arrivo (revisore 7/12).
  const daProvareLiberi = daProvareTotale - (mounted ? daProvare.length - postiDaPrenotare(daProvare, conTavolo, Infinity).length : 0);
  const [sullAccount, setSullAccount] = useState(false);
  const accountAcceso = useOptIn("prenota-account");
  const onStato = useCallback((s: StatoAccount) => setSullAccount(s === "acceso"), []);

  // Apertura della pagina, una volta (la vista "pagina" la conta già track-auto).
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    const s = splitBookings(loadBookings());
    signal("prenotazioni_apri", null, { risultati: s.upcoming.length, contesto: `passate_${s.past.length}` });
  }, []);

  return (
    <main className="mx-auto w-full max-w-lg px-4 pb-10 pt-6">
      <h1 className="font-title text-3xl font-semibold leading-tight text-text">Le mie prenotazioni</h1>
      <p className="mt-1 text-sm font-sans text-text-muted">
        I tuoi tavoli, salvati {sullAccount ? "sul telefono e sul tuo account" : "su questo telefono"}.
      </p>

      {pieno && <PianoBSezione pieno={pieno} posti={alternative} adesso={adesso} />}

      {!mounted ? (
        <div aria-hidden className="mt-6 h-40 animate-pulse rounded-card bg-surface" />
      ) : list.length === 0 ? (
        <>
          <EmptyState conPosti={daPrenotare.length > 0} />
          <DaPrenotare posti={daPrenotare} totale={daProvareLiberi} titolo="Prenota un posto da provare" sotto="Dai tuoi salvati: un tocco e scegli giorno, ora e persone." />
          {daPrenotare.length > 0 && (
            <Link href="/assistente" data-testid="prenotazioni-vuoto-assistente" className="mt-4 flex min-h-11 items-center justify-center text-sm font-display font-semibold text-brand">
              Oppure chiedi all&apos;assistente ›
            </Link>
          )}
        </>
      ) : (
        <>
          <section aria-labelledby="in-arrivo" className="mt-6">
            <h2 id="in-arrivo" className="mb-3 flex items-baseline gap-2 font-title text-xl font-semibold text-brand">
              In arrivo <span className="text-sm font-sans font-normal text-text-muted">{upcoming.length}</span>
            </h2>
            {upcoming.length === 0 ? (
              <div data-testid="prenotazioni-nessuna-in-arrivo" className="rounded-card border border-dashed border-border p-4 text-sm font-sans text-text-muted">
                Niente in programma.
                {/* Revisore 12/12: con il ripiego dei piano B («Trova un posto simile») l'assistente non si ripete qui. */}
                {!(pieno && alternative.length === 0) && <>{" "}<Link href="/assistente" className="font-display font-semibold text-accent">Prenota con l&apos;assistente →</Link></>}
              </div>
            ) : (
              <ul className="flex flex-col gap-3">
                {upcoming.map((b) => <UpcomingCard key={b.id} b={b} primo={b.id === primaDaConfermare} />)}
              </ul>
            )}
          </section>

          <DaPrenotare posti={daPrenotare} totale={daProvareLiberi} titolo="Da prenotare" sotto="I tuoi Da provare, senza un tavolo in arrivo." />

          {past.length > 0 && (
            <section aria-labelledby="passate" className="mt-8">
              <h2 id="passate" className="mb-3 flex items-baseline gap-2 font-title text-xl font-semibold text-brand">
                Passate <span className="text-sm font-sans font-normal text-text-muted">{past.length}</span>
              </h2>
              <ul className="flex flex-col gap-3">
                {past.map((b) => <PastCard key={b.id} b={b} userId={userId} />)}
              </ul>
            </section>
          )}

          <p className="mt-8 text-center text-xs font-sans leading-relaxed text-text-muted">
            Mapetite non vede i tavoli liberi: la conferma la dà il locale, o la piattaforma su cui hai prenotato.
          </p>
          {upcoming.length > 0 && (
            <Link
              href="/assistente"
              className="mt-3 flex min-h-11 items-center justify-center rounded-pill border border-dashed border-brand/40 px-4 text-sm font-display font-semibold text-brand"
            >
              + Nuova prenotazione con l&apos;assistente
            </Link>
          )}
        </>
      )}
      {mounted && accountAcceso && <PrenotazioniAccount haPrenotazioni={list.length > 0} onStato={onStato} />}
    </main>
  );
}

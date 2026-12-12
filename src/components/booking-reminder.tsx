"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CalendarCheck, Copy, MessageCircle, Navigation, Phone, UsersRound, X } from "lucide-react";
import { appenaPrenotata, bookingReminders, cambioNomeMessage, cancelMessage, inizioLocale, linkPosto, passaAmicoMessage, daConfermare, dateKey, doubleBookings, loadBookings, popupPrenotazione, portamiLiUrl, quandoTavolo, removeBooking, subscribeBookings, subscribePopupPrenotazione, telHref, updateBooking, whatsappNumber, type BookingRequest } from "@/lib/booking";
import { track, trackFeature } from "@/lib/track";
import { segnaVisitaFuori } from "@/lib/diario-write";
import { dataOra } from "@/lib/orari";
import { DomandaPrenotato, PerQuando } from "@/components/domanda-prenotato";

// Promemoria delle prenotazioni richieste (salvate nel telefono): il giorno stesso
// "Stasera alle 21:00 da …", dal giorno dopo "Com'è andata?". In home e nel profilo.
const EMPTY: BookingRequest[] = [];

// "Portami lì" (indicazioni con la destinazione già messa) e "Chiama": le due cose che servono il giorno
// del tavolo. Le usano il promemoria in home, il banner sulla mappa e il foglio "Tra 2 ore".
// soloChiama: tavolo ancora in attesa di conferma (profilo, 4/12): niente percorso, solo la chiamata.
export function AzioniTavolo({ b, fonte, chiaro = false, soloChiama = false }: { b: BookingRequest; fonte: string; chiaro?: boolean; soloChiama?: boolean }) {
  const dir = soloChiama ? null : portamiLiUrl(b);
  if (!dir && !b.phone) return null;
  const base = "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-pill px-3 text-sm font-display font-semibold active:scale-[0.98]";
  return (
    <div className="mt-3 flex gap-2">
      {dir && (
        <a
          href={dir}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="portami-li"
          onClick={() => track("percorso", { id: b.placeId, ...(b.lat != null && b.lng != null ? { lat: b.lat, lng: b.lng } : {}) }, { fonte })}
          className={`${base} bg-accent text-white`}
        >
          <Navigation size={15} /> Portami lì
        </a>
      )}
      {b.phone && (
        <a
          href={telHref(b.phone)}
          data-testid="promemoria-chiama"
          onClick={() => track("chiama", { id: b.placeId, ...(b.lat != null && b.lng != null ? { lat: b.lat, lng: b.lng } : {}) }, { fonte, contesto: "telefono" })}
          className={`${base} ${chiaro ? "border border-border bg-white text-brand" : "border border-white/30 text-white"}`}
        >
          <Phone size={15} /> Chiama
        </a>
      )}
    </div>
  );
}

// "Non vado più" (contro i tavoli vuoti, docs/autonomia/POSIZIONAMENTO.md): il messaggio per il locale
// è già scritto; un tocco per mandarlo da dove era partita la richiesta. Senza numero si copia.
export function Disdetta({ b, titolo, chiaro = false }: { b: BookingRequest; titolo?: string; chiaro?: boolean }) {
  const [copied, setCopied] = useState(false);
  // Proposta 120: passato a un amico, il messaggio al locale chiede solo se va bene un altro nome.
  const [amico, setAmico] = useState(false);
  const [amicoContato, setAmicoContato] = useState(false);
  // Minore della 119 (6/12): il tocco su WhatsApp/Chiama/Copia apre l'app, ma non vuol dire che il messaggio sia partito.
  // La disdetta si registra solo dopo «Sì, l'ho mandata» (prima «Copia il messaggio» la contava subito, anche se poi
  // non la mandavi): il pannello del ristoratore conta solo tavoli liberati davvero.
  const [chiesta, setChiesta] = useState<string | null>(null);
  const [aperta] = useState(() => Date.now());
  const [passata, setPassata] = useState(false);
  // «Non l'avevo inviata: toglila» chiede conferma (minore della 119): un tocco per sbaglio non cancella più il tavolo.
  const [togli, setTogli] = useState(false);

  let name = "";
  try { name = window.localStorage.getItem("mapetite.nome") ?? ""; } catch { /* storage non disponibile */ }
  const text = amico ? cambioNomeMessage(b, name) : cancelMessage(b, name);
  const inizio = inizioLocale(b);
  const futuro = !!inizio && inizio.getTime() > aperta;
  // Revisore 6/12: solo con il tavolo confermato («Ho un tavolo» su una richiesta in attesa sarebbe falso).
  const perAmico = futuro && b.confirmed ? passaAmicoMessage(b, linkPosto(b, typeof window === "undefined" ? "" : window.location.origin)) : null;
  const wa = whatsappNumber(b.phone);
  const done = (contesto: string) => {
    // Revisore 6/12: passato a un amico il tavolo non è liberato (ci va lui): niente «prenotazione_disdetta» per il
    // pannello del ristoratore né «non ci sono andato»; un evento a parte, e la prenotazione esce dalla mia lista.
    if (amico) {
      track("funzione", { id: b.placeId, ...(b.lat != null && b.lng != null ? { lat: b.lat, lng: b.lng } : {}) }, { nome: "prenotazione_cambio_nome", contesto });
      // Minore del revisore 6/12: prima la prenotazione spariva senza un riscontro. Ora «Passata a un amico» per un
      // attimo, poi esce dalla lista (anche se nel frattempo il riquadro si chiude).
      setPassata(true);
      window.setTimeout(() => removeBooking(b.id), 2200);
      return;
    }
    // Con il locale e le ore di anticipo: il pannello del ristoratore conta i tavoli liberati per tempo.
    const quando = b.date && b.time ? dataOra(b.date, b.time) : null;
    const ore = quando ? Math.round((quando.getTime() - Date.now()) / 3_600_000) : null;
    // Disdetta dopo l'ora del tavolo: si conta, ma non è un "tavolo liberato per tempo".
    track("funzione", { id: b.placeId, ...(b.lat != null && b.lng != null ? { lat: b.lat, lng: b.lng } : {}) }, { nome: "prenotazione_disdetta", contesto, pren: b.id, ...(ore != null && ore >= 0 ? { ore } : {}), ...(quando && quando.getTime() < Date.now() ? { stato: "in_ritardo" } : {}) });
    updateBooking(b.id, { outcome: "non-andato", dismissed: true, disdetta: Date.now() });
  };
  // chiaro (6/12): la stessa disdetta su fondo bianco, nel menu «Altro» di Le mie prenotazioni.
  const btn = `flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-pill px-3 text-sm font-display font-semibold ${chiaro ? "bg-brand text-white" : "bg-white text-brand"}`;
  if (passata) {
    return (
      <div data-testid="disdetta-passata" role="status" className={`mt-3 flex items-center gap-2 rounded-btn p-3 text-sm font-display font-semibold ${chiaro ? "bg-surface text-text" : "bg-white/10 text-white"}`}>
        <UsersRound size={16} aria-hidden className="shrink-0 text-accent" /> Passata a un amico: la tolgo dalle tue prenotazioni.
      </div>
    );
  }
  return (
    <div data-testid="promemoria-disdetta" className={`mt-3 rounded-btn p-3 ${chiaro ? "bg-surface" : "bg-white/10"}`}>
      <p className={`text-xs font-sans ${chiaro ? "text-text" : "text-white/80"}`}>{amico ? "Se lo prende, avvisa il locale che viene lui:" : titolo ?? "Avvisa il locale: così dà il tavolo a qualcun altro."}</p>
      <p data-testid="promemoria-disdetta-testo" className={`mt-1.5 text-sm font-sans italic ${chiaro ? "text-text" : "text-white"}`}>“{text}”</p>
      <div className="mt-2.5 flex gap-2">
        {wa ? (
          <a href={`https://wa.me/${wa}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" data-testid="disdetta-whatsapp" onClick={() => setChiesta("whatsapp")} className={btn}>
            <MessageCircle size={15} /> WhatsApp
          </a>
        ) : b.phone ? (
          <a href={telHref(b.phone)} data-testid="disdetta-chiama" onClick={() => setChiesta("telefono")} className={btn}>
            <Phone size={15} /> Chiama
          </a>
        ) : (
          <button
            type="button"
            data-testid="disdetta-copia"
            onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); } catch { /* copia non riuscita: il testo resta da leggere */ } setChiesta("copiato"); }}
            className={btn}
          >
            <Copy size={15} /> {copied ? "Copiato" : "Copia il messaggio"}
          </button>
        )}
      </div>
      {chiesta && (
        <div data-testid="disdetta-mandata" role="group" aria-label={chiesta === "telefono" ? "Hai avvisato il locale?" : "L'hai mandata?"} className={`mt-2.5 rounded-btn p-2.5 ${chiaro ? "bg-white" : "bg-white/10"}`}>
          <p className={`text-sm font-display font-semibold ${chiaro ? "text-text" : "text-white"}`}>{chiesta === "telefono" ? "Hai avvisato il locale?" : "L'hai mandata?"}</p>
          <div className="mt-2 flex gap-2">
            <button type="button" data-testid="disdetta-mandata-si" onClick={() => { done(chiesta); setChiesta(null); }} className="flex min-h-10 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-pill bg-accent px-2 text-sm font-display font-semibold text-white active:scale-[0.98]">
              {chiesta === "telefono" ? "Sì, avvisati" : "Sì, mandata"}
            </button>
            <button type="button" data-testid="disdetta-mandata-no" onClick={() => { setChiesta(null); setCopied(false); }} className={`flex min-h-10 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-pill border px-2 text-sm font-display font-semibold ${chiaro ? "border-border text-brand" : "border-white/30 text-white"}`}>
              Non ancora
            </button>
          </div>
        </div>
      )}
      {perAmico && !amico && !chiesta && (
        <a
          href={`https://wa.me/?text=${encodeURIComponent(perAmico)}`}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="disdetta-amico"
          onClick={() => { setAmico(true); setCopied(false); setChiesta(null); if (amicoContato) return; setAmicoContato(true); track("funzione", { id: b.placeId, ...(b.lat != null && b.lng != null ? { lat: b.lat, lng: b.lng } : {}) }, { nome: "prenotazione_passata_amico", contesto: "whatsapp" }); }}
          className={`mt-2 flex min-h-10 items-center justify-center gap-1.5 rounded-pill border px-3 text-sm font-display font-semibold ${chiaro ? "border-border bg-white text-brand" : "border-white/30 text-white"}`}
        >
          <UsersRound size={15} aria-hidden /> Passalo a un amico
        </a>
      )}
      {amico && !chiesta && (
        <button type="button" data-testid="disdetta-amico-no" onClick={() => { setAmico(false); setCopied(false); setChiesta(null); }} className={`mt-2 block min-h-10 text-xs font-display font-semibold underline underline-offset-2 ${chiaro ? "text-brand" : "text-white"}`}>
          Non lo prende: disdici
        </button>
      )}
      {/* Revisore 6/12: «Non l'avevo inviata» è vera solo per una richiesta non confermata. */}
      {!amico && !b.confirmed && !chiesta && (togli ? (
        <div data-testid="disdetta-togli-conferma" className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className={`text-xs font-sans ${chiaro ? "text-text" : "text-white/80"}`}>La togli dalle prenotazioni?</span>
          <button type="button" data-testid="disdetta-togli-si" onClick={() => removeBooking(b.id)} className={`min-h-10 text-xs font-display font-semibold underline underline-offset-2 ${chiaro ? "text-accent" : "text-white"}`}>Sì, togli</button>
          <button type="button" data-testid="disdetta-togli-no" onClick={() => setTogli(false)} className={`min-h-10 min-w-10 px-2 text-xs font-display font-semibold ${chiaro ? "text-text-muted" : "text-white/70"}`}>No</button>
        </div>
      ) : (
        <button type="button" data-testid="disdetta-togli" onClick={() => setTogli(true)} className={`mt-2 min-h-10 text-xs font-display font-semibold underline underline-offset-2 ${chiaro ? "text-text" : "text-white/80"}`}>
          Non l&apos;avevo inviata: toglila
        </button>
      ))}
    </div>
  );
}

// "Hai 2 tavoli sabato: quale tieni?" (proposta CEO 19/10): un solo promemoria per i tavoli dello stesso
// pasto; scelto quello da tenere, la disdetta degli altri è già scritta. Il giorno stesso e il giorno prima.
function Doppio({ group, domani }: { group: BookingRequest[]; domani: boolean }) {
  const [kept, setKept] = useState<string | null>(null);
  const evening = group.some((b) => b.time && Number(b.time.slice(0, 2)) >= 16);
  const lunch = group.every((b) => b.time && Number(b.time.slice(0, 2)) < 16);
  const when = domani ? (lunch ? "domani a pranzo" : evening ? "domani sera" : "domani") : lunch ? "oggi a pranzo" : evening ? "stasera" : "oggi";
  const tenuto = group.find((b) => b.id === kept);
  return (
    <section data-testid="promemoria-doppio" className="rounded-card bg-brand p-4 text-white shadow-card">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-display font-semibold uppercase tracking-wide text-accent">
            <CalendarCheck size={14} /> {domani ? "Domani" : "Oggi"} · {group.length} tavoli
          </p>
          <p className="mt-1 font-title text-lg font-semibold leading-tight">
            {tenuto ? `Tieni ${tenuto.placeName}` : `Hai ${group.length} tavoli ${when}: quale tieni?`}
          </p>
        </div>
        <button
          type="button"
          aria-label="Nascondi il promemoria"
          onClick={() => group.forEach((b) => updateBooking(b.id, domani ? { dismissedEve: true } : { dismissed: true }))}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80"
        >
          <X size={16} />
        </button>
      </div>
      {!tenuto ? (
        <div className="mt-3 flex flex-col gap-2">
          {group.map((b) => (
            <button
              key={b.id}
              type="button"
              data-testid="tengo-questo"
              onClick={() => { setKept(b.id); trackFeature("doppia_prenotazione", { contesto: domani ? "domani" : "oggi" }); }}
              className="flex min-h-12 items-center justify-between gap-2 rounded-btn bg-white/10 px-3 text-left active:scale-[0.99]"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-display font-semibold">{b.placeName}</span>
                <span className="block text-xs font-sans text-white/70">{[b.time ? `alle ${b.time}` : null, b.people ? `${b.people} ${b.people === 1 ? "persona" : "persone"}` : null].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="shrink-0 rounded-pill bg-white px-3 py-1.5 text-xs font-display font-semibold text-brand">Tengo questo</span>
            </button>
          ))}
        </div>
      ) : (
        group.filter((b) => b.id !== kept).map((b) => (
          <Disdetta key={b.id} b={b} titolo={`Avvisa ${b.placeName}: così dà il tavolo a qualcun altro.`} />
        ))
      )}
    </section>
  );
}

// "Ci vai domani?" (proposta 36, PROBLEMI.md 16): il tavolo vuoto nasce quasi sempre da chi si dimentica
// di disdire. Il giorno prima una sola domanda: "Sì" chiude il promemoria (e l'avviso non parte),
// "Non più" apre la disdetta già scritta. Chi ha già risposto non vede più niente fino al giorno stesso.
function CiVaiDomani({ b, open, onNonPiu }: { b: BookingRequest; open: boolean; onNonPiu: () => void }) {
  const dettagli = b.people ? `${b.people} ${b.people === 1 ? "persona" : "persone"}` : "";
  return (
    <section data-testid="promemoria-domani" className="rounded-card bg-brand p-4 text-white shadow-card">
      <p className="flex items-center gap-1.5 text-xs font-display font-semibold uppercase tracking-wide text-accent">
        {/* Il giorno sta già nel titolo ("Domani alle 21:00 da…"): sopra solo "Il tuo tavolo" (revisore 14/11). */}
        <CalendarCheck size={14} /> Il tuo tavolo{dettagli ? ` · ${dettagli}` : ""}
      </p>
      {/* "Domani alle 21:00 da Nome" (Lorenzo, 8/11), poi la domanda. */}
      <p data-testid="ci-vai-titolo" className="mt-1 font-title text-lg font-semibold leading-tight">
        {quandoTavolo(b)} da {b.placeName}<span className="whitespace-pre">: ci vai?</span>
      </p>
      {!open ? (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            data-testid="ci-vai-si"
            onClick={() => { updateBooking(b.id, { ciVado: Date.now() }); trackFeature("ci_vai_domani", { stato: "si" }); }}
            className="min-h-11 flex-1 rounded-pill bg-white px-3 text-sm font-display font-semibold text-brand active:scale-95"
          >
            Sì, ci vado
          </button>
          <button
            type="button"
            data-testid="ci-vai-non-piu"
            aria-expanded={open}
            onClick={() => { onNonPiu(); trackFeature("ci_vai_domani", { stato: "non_piu" }); }}
            className="min-h-11 flex-1 rounded-pill border border-white/30 px-3 text-sm font-display font-semibold text-white active:scale-95"
          >
            Non più
          </button>
        </div>
      ) : (
        <>
          <Disdetta b={b} />
          <button type="button" data-testid="ci-vai-ripensato" onClick={onNonPiu} className="mt-1 min-h-11 text-sm font-display font-semibold text-white/80 underline underline-offset-2">
            Indietro
          </button>
        </>
      )}
    </section>
  );
}

export default function BookingReminder() {
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [quandoId, setQuandoId] = useState<string | null>(null);
  const list = useSyncExternalStore(subscribeBookings, loadBookings, () => EMPTY);
  const popup = useSyncExternalStore(subscribePopupPrenotazione, popupPrenotazione, () => null);
  const rem = bookingReminders(list);
  const { howWasIt, risposta } = rem;
  // Promemoria e doppioni solo per i tavoli con il sì della persona (revisore 8/11): un tocco su
  // "Prenota su TheFork" o su WhatsApp non è ancora una prenotazione.
  // Con il foglio "Tra 2 ore" aperto il banner dello stesso tavolo aspetta (revisore 14/11: niente doppioni).
  const today = rem.today.filter((b) => b.confirmed && b.id !== popup);
  // "Domani… ci vai?" non subito dopo aver prenotato (revisore 14/11): solo da 12 ore dopo.
  const now = new Date();
  const tomorrow = rem.tomorrow.filter((b) => b.confirmed && !appenaPrenotata(b, now));
  // Doppioni del giorno stesso o di domani (non nascosti): un solo promemoria al posto di quelli singoli.
  const todayKey = dateKey(now);
  const tomorrowD = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const tomorrowKey = dateKey(tomorrowD);
  const doppi = doubleBookings(list.filter((b) => b.confirmed), now)
    .filter((g) => g[0].date === todayKey || (g[0].date === tomorrowKey && g.some((b) => !b.dismissedEve)))
    .map((g) => ({ group: g, domani: g[0].date === tomorrowKey }));
  const inDoppi = new Set(doppi.flatMap((d) => d.group.map((b) => b.id)));
  // La richiesta in attesa di risposta ha già la sua scheda ("Hanno riaperto"): niente doppione.
  const inRisposta = new Set(risposta.filter((b) => !inDoppi.has(b.id)).slice(0, 1).map((b) => b.id));
  // Una sola domanda alla volta in home (revisore 14/11): le altre in una riga che porta a /prenotazioni.
  const tutteDaChiedere = daConfermare(list, now).filter((b) => !inRisposta.has(b.id));
  const chiedi = tutteDaChiedere.slice(0, 1);
  const altreDaChiedere = tutteDaChiedere.length - chiedi.length;
  if (today.length === 0 && tomorrow.length === 0 && howWasIt.length === 0 && doppi.length === 0 && risposta.length === 0 && chiedi.length === 0) return null;
  const tutteProssime = [...today.map((b) => ({ b, domani: false })), ...tomorrow.map((b) => ({ b, domani: true }))].filter(({ b }) => !inDoppi.has(b.id) && !inRisposta.has(b.id));
  // Una sola scheda tra il tavolo e "L'hai prenotato?" (revisore 14/11, sesto giro: "Domani alle 20:30…: ci vai?" e
  // la domanda erano due schede piene una sopra l'altra). Vince la più urgente: il tavolo se è entro 24 ore (la
  // domanda scende in una riga sola sotto), altrimenti la domanda (i tavoli finiscono nel suo "+N da confermare").
  const entro24 = (b: BookingRequest) => b.date === todayKey || new Date(`${b.date}T${b.time ?? "20:00"}`).getTime() - now.getTime() <= 24 * 3_600_000;
  const tavoloUrgente = tutteProssime.some(({ b }) => entro24(b)) || doppi.some(({ group }) => group.some(entro24));
  const domandaPrima = chiedi.length > 0 && !tavoloUrgente;
  const prossime = domandaPrima ? [] : tutteProssime;
  const doppiVisti = domandaPrima ? [] : doppi;
  const tavoliNascosti = domandaPrima ? tutteProssime.length + doppi.length : 0;
  const tavoloOggi = prossime.length > 0 || doppiVisti.length > 0;
  // Revisore 14/11 (settimo giro): i tavoli nascosti sono già confermati, non "da confermare": riga a parte.
  const altreInRiga = altreDaChiedere + tavoliNascosti;
  const rigaAltre = [
    altreDaChiedere > 0 ? `+${altreDaChiedere} da confermare` : null,
    tavoliNascosti > 0 ? (tavoliNascosti === 1 ? "1 tavolo prenotato" : `${tavoliNascosti} tavoli prenotati`) : null,
  ].filter(Boolean).join(" · ");
  return (
    <div data-testid="promemoria-prenotazioni" className="mb-4 flex flex-col gap-2 text-left">
      {/* Richiesta mandata a locale chiuso (orari Google): ora ha riaperto, ti hanno risposto?
          Stessa domanda e stesse due azioni del foglio Prenota e della mappa (revisore 14/11). */}
      {risposta.filter((b) => !inDoppi.has(b.id)).slice(0, 1).map((b) => (
        <section key={`r-${b.id}`} data-testid="promemoria-risposta" className="rounded-card border border-border bg-surface p-4 shadow-card">
          <DomandaPrenotato
            b={b}
            now={now}
            sopra="Hanno riaperto"
            ids={{ si: "risposta-confermata", nonAncora: "risposta-non-ancora" }}
            onSi={() => { updateBooking(b.id, { confirmed: true }); trackFeature("prenotazione_risposta", { stato: "confermata" }); }}
            onNonAncora={() => { updateBooking(b.id, { dismissedRisposta: true }); trackFeature("prenotazione_risposta", { stato: "non_ancora" }); }}
          />
        </section>
      ))}
      {/* Richiesta partita, senza risposta della persona: "L'hai prenotato?" al posto del promemoria. */}
      {!tavoloOggi && chiedi.map((b) => (
        <section key={`c-${b.id}`} data-testid="promemoria-hai-prenotato" className="rounded-card border border-border bg-surface p-4 shadow-card">
          {quandoId === b.id ? (
            <>
              <p className="font-title text-xl font-semibold leading-tight text-text">{b.placeName}</p>
              <PerQuando b={b} onFatto={() => { setQuandoId(null); trackFeature("prenotazione_segnata", { contesto: b.piattaforma ?? b.via, fonte: "promemoria" }); }} />
            </>
          ) : (
            <DomandaPrenotato
              b={b}
              now={now}
              ids={{ si: "hai-prenotato-si", nonAncora: "hai-prenotato-non-ancora" }}
              onSi={() => {
                // Senza giorno o ora (TheFork aperto senza sceglierli): prima "Per quando?".
                if (!b.date || !b.time) { setQuandoId(b.id); return; }
                updateBooking(b.id, { confirmed: true }); trackFeature("prenotazione_segnata", { contesto: b.piattaforma ?? b.via, fonte: "promemoria" });
              }}
              onNonAncora={() => { updateBooking(b.id, { nonAncora: Date.now() }); trackFeature("prenotazione_segnata", { stato: "non_ancora", fonte: "promemoria" }); }}
              altro={[{ label: "No, non prenoto: toglila", testid: "hai-prenotato-no", onClick: () => { removeBooking(b.id); trackFeature("prenotazione_segnata", { stato: "no", fonte: "promemoria" }); } }]}
            />
          )}
          {altreInRiga > 0 && (
            <Link href="/prenotazioni" data-testid="promemoria-altre-da-confermare" className="mt-1 flex min-h-10 items-center border-t border-border pt-2 text-sm font-display font-semibold text-brand">
              {rigaAltre}
            </Link>
          )}
        </section>
      ))}
      {doppiVisti.map(({ group, domani }) => (
        <Doppio key={group.map((b) => b.id).join()} group={group} domani={domani} />
      ))}
      {prossime.map(({ b, domani }) => (domani ? (
        <CiVaiDomani key={b.id} b={b} open={cancelling === b.id} onNonPiu={() => setCancelling(cancelling === b.id ? null : b.id)} />
      ) : (
        <section key={b.id} data-testid="promemoria-oggi" className="rounded-card bg-brand p-4 text-white shadow-card">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-display font-semibold uppercase tracking-wide text-accent">
                <CalendarCheck size={14} /> Il tuo tavolo{b.people ? ` · ${b.people} ${b.people === 1 ? "persona" : "persone"}` : ""}
              </p>
              {/* "Stasera alle 21:00 da Nome" (Lorenzo, 8/11): quando e dove in una riga. */}
              <p data-testid="promemoria-oggi-titolo" className="mt-1 font-title text-lg font-semibold leading-tight">
                {quandoTavolo(b, now)} da <span className="break-words">{b.placeName}</span>
              </p>
              <p className="mt-0.5 text-sm font-sans text-white/80">
                Prenotato{b.piattaforma ? ` su ${b.piattaforma}` : ""}
              </p>
            </div>
            <button type="button" aria-label="Nascondi il promemoria" onClick={() => updateBooking(b.id, { dismissed: true })} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80">
              <X size={16} />
            </button>
          </div>
          <AzioniTavolo b={b} fonte="promemoria" />
          {/* Le azioni secondarie in una riga sola: il banner resta basso. */}
          <div className="mt-1 flex items-center justify-between gap-2">
            <button
              type="button"
              data-testid="promemoria-non-vado"
              aria-expanded={cancelling === b.id}
              onClick={() => setCancelling(cancelling === b.id ? null : b.id)}
              className="min-h-10 text-sm font-display font-semibold text-white/80 underline underline-offset-2"
            >
              Non vado più
            </button>
            <Link href="/prenotazioni" data-testid="promemoria-tutte" className="flex min-h-10 items-center text-sm font-display font-semibold text-white/80 underline underline-offset-2">Le mie prenotazioni</Link>
          </div>
          {cancelling === b.id && <Disdetta b={b} />}
        </section>
      )))}
      {/* Sotto il tavolo di oggi, le richieste da confermare in una riga sola (revisore 14/11). */}
      {tavoloOggi && tutteDaChiedere.length > 0 && (
        <Link href="/prenotazioni" data-testid="promemoria-da-confermare-riga" className="flex min-h-11 items-center justify-between gap-2 rounded-card border border-border bg-surface px-4 text-sm font-display font-semibold text-brand shadow-card">
          <span className="min-w-0 truncate">L&apos;hai prenotato? {tutteDaChiedere.length === 1 ? tutteDaChiedere[0].placeName : `${tutteDaChiedere.length} da confermare`}</span>
          <span className="shrink-0 text-accent">Rispondi</span>
        </Link>
      )}
      {howWasIt.slice(0, 1).map((b) => (
        <section key={b.id} data-testid="promemoria-com-e-andata" className="rounded-card border border-border bg-surface p-4 shadow-card">
          <p className="text-xs font-display font-semibold uppercase tracking-wide text-accent">Com&apos;è andata?</p>
          <p className="mt-1 font-title text-lg font-semibold leading-tight text-text">{b.placeName}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {([["bene", "👍 Mi è piaciuto"], ["male", "👎 Non fa per me"], ["non-andato", "Non ci sono andato"]] as const).map(([outcome, label]) => (
              <button
                key={outcome}
                type="button"
                onClick={() => {
                  updateBooking(b.id, { outcome });
                  if (outcome !== "non-andato") track("ci_sono_stato", { id: b.placeId }, { fonte: "prenota", stato: outcome });
                  // 12/12: la visita va anche sulla mappa (o conta come un ritorno), come da «Le mie prenotazioni».
                  if (outcome !== "non-andato" && b.date) void segnaVisitaFuori(null, b.placeId, b.date, outcome === "bene" ? "Mi è piaciuto" : "Non fa per me").then((v) => {
                    if (!v) trackFeature("visita_da_prenotazione", { stato: "errore", contesto: "promemoria" });
                    else if (v !== "senza-posto") trackFeature("visita_da_prenotazione", { stato: v.esito, risultati: v.volte, contesto: "promemoria" });
                  });
                }}
                className="min-h-10 rounded-pill border border-border bg-white px-3 text-sm font-display font-semibold text-brand active:scale-95"
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

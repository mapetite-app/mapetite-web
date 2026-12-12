"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronRight, Clock, MessageCircle, Phone } from "lucide-react";
import { chiediRisposta, dateKey, segnaPieno, fromKey, inizioLocale, loadBookings, popupPrenotazione, quandoTavolo, sollecitoMessage, splitBookings, subscribeBookings, subscribePopupPrenotazione, telHref, updateBooking, whatsappNumber, type BookingRequest } from "@/lib/booking";
import { track } from "@/lib/track";
import { AzioniTavolo } from "@/components/booking-reminder";

// "I prossimi tavoli" in cima al profilo (blocco 3 "Prenotazione", passo 2, Lorenzo 2/12): la prossima
// prenotazione come un appuntamento, con giorno, ora, persone e stato; il giorno del tavolo (o il giorno prima)
// anche "Portami lì" e "Chiama". Sotto, al massimo altre due in una riga. Senza prenotazioni in arrivo non c'è
// niente (revisore 2/11: niente inviti vuoti); /prenotazioni resta in Impostazioni e nella scheda del locale.
const EMPTY: BookingRequest[] = [];
const WEEK = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];

// Ancora da fare: né disdetta, né tolta, né conclusa. Quelle di oggi restano fino a 3 ore dopo l'ora del tavolo.
export function prossimiTavoli(list: BookingRequest[], now: Date = new Date()): BookingRequest[] {
  return splitBookings(list, now).upcoming.filter((b) => {
    if (b.dismissed || b.outcome || b.disdetta != null || !b.date) return false;
    const t = inizioLocale(b);
    return !t || t.getTime() + 3 * 3_600_000 > now.getTime();
  });
}

function persone(n: number | null | undefined): string | null {
  return n ? (n === 1 ? "1 persona" : `${n} persone`) : null;
}

function Giorno({ date }: { date: string }) {
  const d = fromKey(date);
  return (
    <span aria-hidden className="flex w-14 shrink-0 flex-col items-center justify-center rounded-btn bg-brand py-2 text-white">
      <span className="text-[11px] font-display font-semibold uppercase tracking-wide text-white/80">{WEEK[d.getDay()]}</span>
      <span className="font-title text-2xl font-semibold leading-none">{d.getDate()}</span>
      <span className="mt-0.5 text-[11px] font-sans">{MESI[d.getMonth()]}</span>
    </span>
  );
}

export default function ProfiloPrenotazioni() {
  const list = useSyncExternalStore(subscribeBookings, loadBookings, () => EMPTY);
  // Il foglio "Tra 2 ore" aperto ha già "Portami lì" (revisore 4/12): finché c'è, la card non lo ripete.
  const popup = useSyncExternalStore(subscribePopupPrenotazione, popupPrenotazione, () => null);
  // Revisore 4/12: la card si aggiorna da sola ogni minuto (mezzanotte, tavolo passato) e quando la pagina torna in vista.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = window.setInterval(tick, 60_000);
    const vis = () => { if (document.visibilityState === "visible") tick(); };
    document.addEventListener("visibilitychange", vis);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", vis); };
  }, []);
  const prossimi = prossimiTavoli(list, now);
  if (prossimi.length === 0) return null;
  const [primo, ...altri] = prossimi;
  const domani = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const vicino = primo.date === dateKey(now) || primo.date === dateKey(domani);
  const quando = quandoTavolo(primo, now);
  // "Ti hanno risposto?" ha già Riscrivi/Chiama: con la domanda aperta la riga "Chiama" sotto non si ripete.
  const chiedi = chiediRisposta(primo, now);
  // Revisore 4/12: si toglie la riga sotto solo quando la domanda ha già il suo "Chiama" (numero fisso, senza piattaforma).
  const chiamaNellaDomanda = chiedi && !primo.piattaforma && !whatsappNumber(primo.phone) && !!primo.phone;
  return (
    <section aria-labelledby="prossimi-tavoli-titolo" data-testid="profilo-prenotazioni" className="mb-6">
      <div className="mb-2 flex items-center justify-between">
        <h2 id="prossimi-tavoli-titolo" className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
          {prossimi.length === 1 ? "Il prossimo tavolo" : "I prossimi tavoli"}
        </h2>
        <Link href="/prenotazioni" data-testid="profilo-prenotazioni-tutte" className="-my-2 flex min-h-11 items-center gap-0.5 font-display text-[13px] font-semibold text-brand">
          Tutte <ChevronRight size={15} aria-hidden />
        </Link>
      </div>
      <div className="overflow-hidden rounded-card border border-[#e3e7e7] bg-white shadow-card">
        <div className="p-4">
          <Link href="/prenotazioni" data-testid="profilo-prossimo-tavolo" className="flex gap-3 active:opacity-80">
            <Giorno date={primo.date!} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-title text-lg font-semibold leading-tight text-text">{primo.placeName}</span>
              <span data-testid="profilo-prossimo-quando" className="mt-0.5 block text-sm font-sans text-text">
                <span className="font-semibold">{quando.charAt(0).toUpperCase() + quando.slice(1)}</span>
                {persone(primo.people) && <> · {persone(primo.people)}</>}
              </span>
              {primo.confirmed ? (
                <span data-testid="profilo-prossimo-stato" className="mt-1.5 inline-flex items-center gap-1 rounded-pill bg-brand/10 px-2.5 py-1 text-xs font-display font-semibold text-brand">
                  <Check size={12} aria-hidden /> {primo.piattaforma ? `Prenotato su ${primo.piattaforma}` : "Prenotato"}
                </span>
              ) : (
                <span data-testid="profilo-prossimo-stato" className="mt-1.5 inline-flex items-center gap-1 rounded-pill bg-accent-light px-2.5 py-1 text-xs font-display font-semibold text-[#a3381f]">
                  <Clock size={12} aria-hidden /> In attesa di conferma
                </span>
              )}
            </span>
          </Link>
          {chiedi && <TiHannoRisposto b={primo} />}
          {/* Il giorno del tavolo (o il giorno prima): prenotato → "Portami lì" e "Chiama"; ancora in attesa → solo
              "Chiama" (revisore 4/12: è proprio quando serve chiamare). Senza coordinate né Place ID niente percorso. */}
          {vicino && popup !== primo.id && !chiamaNellaDomanda && (
            <AzioniTavolo b={primo} fonte="profilo" chiaro soloChiama={!primo.confirmed} />
          )}
        </div>
        {altri.length > 0 && (
          <ul className="border-t border-[#eef1f1]">
            {altri.slice(0, 2).map((b) => {
              const d = fromKey(b.date!);
              return (
                <li key={b.id}>
                  <Link href="/prenotazioni" data-testid="profilo-altro-tavolo" className="flex min-h-12 items-center gap-3 px-4 py-2 text-sm font-sans active:bg-surface">
                    <span className="w-14 shrink-0 text-center font-display text-[12px] font-semibold uppercase text-brand">{WEEK[d.getDay()]} {d.getDate()}</span>
                    <span className="min-w-0 flex-1 truncate font-medium text-text">{b.placeName}</span>
                    <span className="shrink-0 text-text-muted">{[b.time, b.people ? `${b.people} pers.` : null].filter(Boolean).join(" · ")}</span>
                    {!b.confirmed && <><Clock size={13} aria-hidden className="shrink-0 text-[#a3381f]" /><span data-testid="profilo-altro-attesa" className="sr-only">in attesa di conferma</span></>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

// Proposta 112 "Ti hanno risposto?": la richiesta è in attesa da più di 12 ore. "Sì, confermato" la segna
// prenotata; "Riscrivi" apre WhatsApp (o la chiamata) con un sollecito gentile già scritto. Con una
// piattaforma (TheFork…) la conferma arriva da lì: si chiede solo se è arrivata, senza riscrivere al locale.
function TiHannoRisposto({ b }: { b: BookingRequest }) {
  const router = useRouter();
  let nome = "";
  try { nome = window.localStorage.getItem("mapetite.nome") ?? ""; } catch { /* storage non disponibile */ }
  const wa = b.piattaforma ? null : whatsappNumber(b.phone);
  const tel = !b.piattaforma && !wa && b.phone ? telHref(b.phone) : null;
  const pos = b.lat != null && b.lng != null ? { lat: b.lat, lng: b.lng } : {};
  const si = () => {
    track("funzione", { id: b.placeId, ...pos }, { nome: "ti_hanno_risposto", contesto: "si" });
    updateBooking(b.id, { confirmed: true });
  };
  const riscritto = (contesto: string) => {
    track("funzione", { id: b.placeId, ...pos }, { nome: "ti_hanno_risposto", contesto });
    updateBooking(b.id, { nonAncora: Date.now() });
  };
  const base = "flex min-h-11 flex-1 whitespace-nowrap items-center justify-center gap-1.5 rounded-pill px-3 text-sm font-display font-semibold active:scale-[0.98]";
  return (
    <div data-testid="ti-hanno-risposto" className="mt-3 rounded-btn bg-surface p-3">
      <p className="text-sm font-display font-semibold text-text">
        {b.piattaforma ? `È arrivata la conferma da ${b.piattaforma}?` : "Ti hanno risposto?"}
      </p>
      <div className="mt-2 flex gap-2">
        <button type="button" data-testid="ti-hanno-risposto-si" onClick={si} className={`${base} bg-brand text-white`}>
          <Check size={15} aria-hidden /> Confermato
        </button>
        {wa ? (
          <a
            data-testid="ti-hanno-risposto-riscrivi"
            href={`https://wa.me/${wa}?text=${encodeURIComponent(sollecitoMessage(b, nome))}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => riscritto("whatsapp")}
            className={`${base} border border-border bg-white text-brand`}
          >
            <MessageCircle size={15} aria-hidden /> Riscrivi
          </a>
        ) : tel ? (
          <a data-testid="ti-hanno-risposto-chiama" href={tel} onClick={() => riscritto("telefono")} className={`${base} border border-border bg-white text-brand`}>
            <Phone size={15} aria-hidden /> Chiama
          </a>
        ) : (
          <button type="button" data-testid="ti-hanno-risposto-non-ancora" onClick={() => riscritto("non_ancora")} className={`${base} border border-border bg-white text-brand`}>
            Non ancora
          </button>
        )}
      </div>
      {/* Proposta 136: il locale ha detto no → «Le mie prenotazioni» con i tuoi piano B in cima. */}
      <button
        type="button"
        data-testid="ti-hanno-risposto-pieno"
        onClick={() => {
          track("funzione", { id: b.placeId, ...pos }, { nome: "ti_hanno_risposto", contesto: "pieno" });
          segnaPieno(b.id);
          router.push("/prenotazioni");
        }}
        className="mt-1 min-h-10 text-sm font-display font-semibold text-text-muted underline underline-offset-2"
      >
        Erano pieni? Vedi i tuoi piano B
      </button>
    </div>
  );
}

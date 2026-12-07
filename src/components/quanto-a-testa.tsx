"use client";

import { useState } from "react";
import { Copy, MessageCircle, Minus, Plus } from "lucide-react";
import { fromKey, inizioLocale, linkPosto, type BookingRequest } from "@/lib/booking";
import { euro, importoInCorso, leggiImporto, messaggioQuota, quotaATesta } from "@/lib/quota";
import { track } from "@/lib/track";

// «Quanto a testa?» (proposta 124, 7/12): tra le prenotazioni passate, per un tavolo da 3 o più negli ultimi 7 giorni,
// scrivi il totale e mandi al gruppo la quota a testa con il link al posto (chi non ha l'app lo salva da lì).
// Nessun pagamento passa da noi; niente si salva: è solo un messaggio.
const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
export const QUOTA_DA = 3;

/** "stasera", "ieri", "sabato" (entro 7 giorni), oppure null se il tavolo non è degli ultimi 7 giorni o è futuro. */
export function quandoCena(date: string | null, now: Date = new Date(), time: string | null = null): string | null {
  if (!date) return null;
  const d = fromKey(date);
  const oggi = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((oggi.getTime() - d.getTime()) / 86_400_000);
  if (diff < 0 || diff > 7) return null;
  // Oggi a pranzo non è «stasera» (revisore 7/12).
  return diff === 0 ? (time && /^\d{1,2}:\d{2}$/.test(time) && Number(time.split(":")[0]) < 18 ? "oggi" : "stasera") : diff === 1 ? "ieri" : diff === 7 ? `${GIORNI[d.getDay()]} scorso` : GIORNI[d.getDay()];
}

export function mostraQuota(b: BookingRequest, now: Date = new Date()): boolean {
  return (b.people ?? 0) >= QUOTA_DA && b.disdetta == null && b.outcome !== "non-andato" && quandoCena(b.date, now, b.time) != null;
}

/** La sera stessa (revisore 7/12): un tavolo prenotato di oggi, da 3 o più, iniziato da almeno un'ora, è ancora «In
 *  arrivo» fino a domani: lì si divide il conto, senza dover prima rispondere a «Com'è andata?». */
export function mostraQuotaOggi(b: BookingRequest, now: Date = new Date()): boolean {
  const inizio = inizioLocale(b);
  return b.confirmed === true && !b.outcome && mostraQuota(b, now) && quandoCena(b.date, now, b.time) !== null && !!inizio && now.getTime() - inizio.getTime() >= 3_600_000 && inizio.toDateString() === now.toDateString();
}

export default function QuantoATesta({ b }: { b: BookingRequest }) {
  const [aperto, setAperto] = useState(false);
  const [testo, setTesto] = useState("");
  const [persone, setPersone] = useState(Math.min(Math.max(b.people ?? QUOTA_DA, 2), 30));
  const [copiato, setCopiato] = useState<"no" | "si" | "errore">("no");
  const [toccato, setToccato] = useState(false);
  const [ora] = useState(() => new Date());
  const totale = leggiImporto(testo);
  const quando = quandoCena(b.date, ora, b.time);
  const msg = totale ? messaggioQuota({ posto: b.placeName, quando, totale, persone, link: linkPosto(b, typeof window === "undefined" ? "" : window.location.origin) }) : "";
  const segnala = (contesto: string) => track("funzione", b.lat != null && b.lng != null ? { id: b.placeId, lat: b.lat, lng: b.lng } : { id: b.placeId }, { nome: "quanto_a_testa", contesto, persone });

  if (!aperto) {
    return (
      <button
        type="button"
        data-testid="quota-apri"
        onClick={() => { setAperto(true); segnala("apri"); }}
        className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-pill border border-border bg-white px-3 text-sm font-display font-semibold text-brand active:scale-95"
      >
        <span aria-hidden>💶</span> Quanto a testa?
      </button>
    );
  }
  const passo = "flex h-10 w-10 items-center justify-center rounded-full border border-border bg-white text-brand active:scale-95 disabled:opacity-40";
  return (
    <div data-testid="quota" className="mt-3 rounded-card border border-border bg-white p-3">
      <p className="text-sm font-display font-semibold text-text">Quanto a testa?</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label className="flex min-h-11 min-w-0 flex-1 basis-32 items-center gap-1 rounded-btn border border-border px-3 focus-within:border-brand">
          <span className="sr-only">Totale del conto</span>
          <input
            data-testid="quota-totale"
            autoFocus
            inputMode="decimal"
            autoComplete="off"
            placeholder="Totale"
            value={testo}
            onChange={(e) => { setTesto(e.target.value.slice(0, 14)); setCopiato("no"); setToccato(false); }}
            onBlur={() => setToccato(true)}
            className="min-w-0 flex-1 bg-transparent text-[16px] font-sans text-text outline-none"
          />
          <span aria-hidden className="text-sm text-text-muted">€</span>
        </label>
        <span className="flex items-center gap-2" role="group" aria-label="Persone">
          <button type="button" aria-label="Una persona in meno" disabled={persone <= 2} onClick={() => { setPersone((n) => n - 1); setCopiato("no"); }} className={passo}><Minus size={16} aria-hidden /></button>
          <span data-testid="quota-persone" aria-live="polite" className="min-w-[4.5rem] text-center text-sm font-display font-semibold text-text">{persone} persone</span>
          <button type="button" aria-label="Una persona in più" disabled={persone >= 30} onClick={() => { setPersone((n) => n + 1); setCopiato("no"); }} className={passo}><Plus size={16} aria-hidden /></button>
        </span>
      </div>
      {totale ? (
        <>
          <p data-testid="quota-risultato" className="mt-3 font-title text-2xl font-semibold leading-none text-brand">
            {euro(quotaATesta(totale, persone))} € <span className="font-sans text-sm font-normal text-text-muted">a testa</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(msg)}`}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="quota-whatsapp"
              onClick={() => segnala("whatsapp")}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-pill bg-accent px-4 text-sm font-display font-semibold text-white active:scale-95"
            >
              <MessageCircle size={16} aria-hidden /> Manda al gruppo
            </a>
            <button
              type="button"
              data-testid="quota-copia"
              onClick={() => {
                segnala("copia");
                const fallito = () => setCopiato("errore");
                if (!navigator.clipboard) { fallito(); return; }
                void navigator.clipboard.writeText(msg).then(() => setCopiato("si"), fallito);
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-border bg-white px-4 text-sm font-display font-semibold text-brand active:scale-95"
            >
              <Copy size={15} aria-hidden /> {copiato === "si" ? "Copiato" : "Copia"}
            </button>
          </div>
        </>
      ) : (
        <p className="mt-2 text-xs font-sans text-text-muted">{testo && (toccato || !importoInCorso(testo)) ? "Scrivi solo l'importo, per esempio 84,50." : "Scrivi il totale del conto: preparo il messaggio per il gruppo."}</p>
      )}
      {copiato === "errore" && <p role="alert" className="mt-2 text-xs font-sans text-error">Non riesco a copiare: usa «Manda al gruppo».</p>}
      <button type="button" data-testid="quota-chiudi" onClick={() => { setAperto(false); setTesto(""); setToccato(false); setCopiato("no"); setPersone(Math.min(Math.max(b.people ?? QUOTA_DA, 2), 30)); }} className="mt-2 min-h-10 text-sm font-display font-semibold text-brand underline underline-offset-2">
        Chiudi
      </button>
    </div>
  );
}

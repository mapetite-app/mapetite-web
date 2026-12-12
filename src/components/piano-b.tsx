"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { dateKey, quandoTavolo, updateBooking, type BookingRequest } from "@/lib/booking";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { distanceLabel } from "@/lib/distance";
import { salvatoDa } from "@/lib/ti-aspettano";
import { track } from "@/lib/track";
import type { PianoB } from "@/lib/piano-b";

// «Erano pieni? Ecco i tuoi piano B» (proposta 136, 12/12): in cima a «Le mie prenotazioni», dopo «Erano pieni», fino
// a 3 tuoi Da provare dello stesso tipo o della stessa zona. «Prenota» apre la scheda con il foglio Prenota già pronto
// per lo stesso giorno, ora e persone. Senza posti adatti (revisore 12/12: niente vicolo cieco) la sezione lo dice e
// propone di chiedere all'assistente un posto simile (una ricerca solo se la persona tocca).
const SERIF = "font-[family-name:var(--font-newsreader)]";

/** Il link della scheda con il foglio Prenota precompilato: giorno solo se non è già passato. */
export function linkPrenotaPianoB(id: string, b: Pick<BookingRequest, "date" | "time" | "people">, now: Date = new Date()): string {
  const q = new URLSearchParams({ salvato: id, prenota: String(b.people && b.people >= 1 && b.people <= 20 ? b.people : 2) });
  if (b.date && b.date >= dateKey(now)) q.set("giorno", b.date);
  if (b.time && /^\d{2}:\d{2}$/.test(b.time)) q.set("ora", b.time);
  return `/mappa?${q.toString()}`;
}

export default function PianoBSezione({ pieno, posti, adesso }: { pieno: BookingRequest; posti: PianoB[]; adesso: number }) {
  const titolo = useRef<HTMLHeadingElement>(null);
  const visto = useRef<string | null>(null);
  useEffect(() => {
    if (visto.current === pieno.id) return;
    visto.current = pieno.id;
    track("funzione", { id: pieno.placeId }, { nome: "piano_b", contesto: "mostra", risultati: posti.length });
  }, [pieno.id, pieno.placeId, posti.length]);
  const now = new Date(adesso);
  const quando = quandoTavolo(pieno, now);
  const persone = pieno.people ? `${pieno.people} ${pieno.people === 1 ? "persona" : "persone"}` : null;
  const riga = [quando ? quando.charAt(0).toUpperCase() + quando.slice(1) : null, persone].filter(Boolean).join(" · ");
  const chiedi = `Prenotami un posto come ${pieno.placeName}${quando ? ` ${quando.toLowerCase()}` : ""}${pieno.people ? ` per ${pieno.people}` : ""}`;
  return (
    <section aria-labelledby="piano-b-titolo" data-testid="piano-b" className="mt-6 rounded-card bg-brand p-4 text-white shadow-float">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p data-testid="piano-b-pieno" className="truncate text-xs font-display font-semibold uppercase tracking-wide text-accent">Pieno da {pieno.placeName}</p>
          <h2 ref={titolo} id="piano-b-titolo" tabIndex={-1} className={`${SERIF} mt-1 text-[26px] font-medium leading-none`}>{posti.length > 0 ? "I tuoi piano B" : "Serve un piano B"}</h2>
          {riga && <p data-testid="piano-b-quando" className="mt-1.5 text-sm font-sans text-white/85">{riga}</p>}
        </div>
        <button
          type="button"
          data-testid="piano-b-chiudi"
          aria-label="Chiudi i piano B"
          onClick={() => { updateBooking(pieno.id, { dismissedPianoB: true }); track("funzione", { id: pieno.placeId }, { nome: "piano_b", contesto: "chiudi" }); }}
          className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/80 active:bg-white/10"
        >
          <X size={18} aria-hidden />
        </button>
      </div>
      {posti.length === 0 && (
        <div data-testid="piano-b-vuoto" className="mt-3 rounded-btn bg-white/10 p-3">
          <p className="text-sm font-sans text-white/90">Tra i tuoi Da provare non c&apos;è niente di simile qui vicino.</p>
          <Link
            href={`/assistente?q=${encodeURIComponent(chiedi)}`}
            data-testid="piano-b-assistente"
            onClick={() => track("funzione", { id: pieno.placeId }, { nome: "piano_b", contesto: "assistente" })}
            className="mt-2 inline-flex min-h-11 items-center rounded-pill bg-accent px-4 text-sm font-display font-semibold text-white active:scale-95"
          >
            Trova un posto simile
          </Link>
        </div>
      )}
      {posti.length > 0 && <ul className="mt-3 overflow-hidden rounded-btn bg-white text-text">
        {posti.map((p, i) => {
          // Revisore 12/12: riga corta (a 390 px si tagliava). Il tipo solo se è diverso da quello pieno.
          const tipo = p.tipo ? null : categoryLabel(p.category, p.name);
          const dove = p.metri != null && p.vicino ? `a ${distanceLabel({ lat: pieno.lat!, lng: pieno.lng! }, p)}` : p.zona;
          const salvato = p.salvatoIl ? salvatoDa(p.salvatoIl, now).replace(/^Salvato /, "salvato ") : null;
          const sotto = [tipo, dove, salvato].filter(Boolean).join(" · ");
          return (
            <li key={p.id} data-testid="piano-b-posto" className={`flex items-center gap-3 py-2.5 pl-3 pr-2.5 ${i > 0 ? "border-t border-border" : ""}`}>
              <Link href={`/mappa?salvato=${p.id}`} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 active:opacity-70">
                <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-surface text-xl">{getCategoryEmoji(p.category, p.name)}</span>
                <span className="min-w-0">
                  <span className="line-clamp-2 font-title text-[17px] font-medium leading-tight">{p.name}</span>
                  {sotto && <span data-testid="piano-b-riga" className="mt-0.5 block text-xs font-sans leading-snug text-text-muted">{sotto}</span>}
                  {p.verdict && <span data-testid="piano-b-verdetto" className={`${SERIF} mt-0.5 line-clamp-2 text-[14px] italic leading-snug text-text`}>{p.verdict}</span>}
                </span>
              </Link>
              <Link
                href={linkPrenotaPianoB(p.id, pieno, now)}
                data-testid="piano-b-prenota"
                aria-label={`Prenota da ${p.name}`}
                onClick={() => track("funzione", { id: p.id }, { nome: "piano_b", contesto: String(i + 1) })}
                className="inline-flex min-h-11 shrink-0 items-center rounded-pill bg-accent px-3.5 text-sm font-display font-semibold text-white active:scale-95"
              >
                Prenota
              </Link>
            </li>
          );
        })}
      </ul>}
    </section>
  );
}

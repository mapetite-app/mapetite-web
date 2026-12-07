"use client";

import Link from "next/link";
import { getCategoryEmoji } from "@/lib/emoji";
import { track } from "@/lib/track";

// «Da prenotare» (blocco 3, 7/12): in Le mie prenotazioni i tuoi posti «Da provare», ognuno con «Prenota» che apre
// la sua scheda con il foglio Prenota già aperto per 2 (/mappa?salvato=<id>&prenota=2, come «Noi due»). Prima la
// pagina vuota mandava solo all'assistente: chi ha 20 posti da provare non vedeva il passo più corto. Zero Google:
// i posti vengono dai tuoi salvati. Ordine: prima quelli consigliati da un amico, poi i più recenti (mai la fama).
export type PostoDaPrenotare = {
  id: string; // places.id (UUID)
  gid: string | null; // Google Place ID, per riconoscere le prenotazioni fatte col Place ID
  name: string;
  category: string | null;
  zona: string | null;
  consigliato: string | null;
};

export const DA_PRENOTARE_MAX = 4;

/** Toglie i posti che hanno già una prenotazione in arrivo e tiene i primi `max`. */
export function postiDaPrenotare(posti: PostoDaPrenotare[], giaPrenotati: ReadonlySet<string>, max = DA_PRENOTARE_MAX): PostoDaPrenotare[] {
  return posti.filter((p) => !giaPrenotati.has(p.id) && !(p.gid && giaPrenotati.has(p.gid))).slice(0, max);
}

export default function DaPrenotare({
  posti,
  totale,
  titolo,
  sotto,
}: {
  posti: PostoDaPrenotare[];
  totale: number; // tutti i Da provare (per «Tutti i Da provare»)
  titolo: string;
  sotto?: string;
}) {
  if (posti.length === 0) return null;
  return (
    <section aria-labelledby="da-prenotare-titolo" data-testid="da-prenotare" className="mt-8">
      <h2 id="da-prenotare-titolo" className="font-title text-xl font-semibold text-brand">{titolo}</h2>
      {sotto && <p className="mt-0.5 text-sm font-sans text-text-muted">{sotto}</p>}
      <ul className="mt-3 overflow-hidden rounded-card border border-border bg-white shadow-sm">
        {posti.map((p, i) => {
          // «da Giulia» per primo: è il motivo per cui il posto sta in cima e a 390 px la fine della riga si taglia.
          const riga = [p.consigliato ? `da ${p.consigliato}` : null, p.zona].filter(Boolean).join(" · ");
          return (
            <li key={p.id} data-testid="da-prenotare-posto" className={`flex items-center gap-3 py-2.5 pl-3 pr-2.5 ${i > 0 ? "border-t border-border" : ""}`}>
              <Link href={`/mappa?salvato=${p.id}`} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 active:opacity-70">
                <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-surface text-xl">{getCategoryEmoji(p.category, p.name)}</span>
                <span className="min-w-0">
                  <span className="block truncate font-title text-[17px] font-medium leading-tight text-text">{p.name}</span>
                  {riga && <span className="mt-0.5 block truncate text-xs font-sans text-text-muted">{riga}</span>}
                </span>
              </Link>
              <Link
                href={`/mappa?salvato=${p.id}&prenota=2`}
                data-testid="da-prenotare-prenota"
                aria-label={`Prenota da ${p.name}`}
                onClick={() => track("funzione", { id: p.id }, { nome: "da_prenotare", contesto: String(i + 1) })}
                className="inline-flex min-h-10 shrink-0 items-center rounded-pill bg-accent px-3.5 text-sm font-display font-semibold text-white active:scale-95"
              >
                Prenota
              </Link>
            </li>
          );
        })}
      </ul>
      {totale > posti.length && (
        <Link href="/mappa?vista=salvati&stato=voglio" data-testid="da-prenotare-tutti" className="mt-2 inline-flex min-h-11 items-center text-sm font-display font-semibold text-brand">
          Tutti i Da provare · {totale} ›
        </Link>
      )}
    </section>
  );
}

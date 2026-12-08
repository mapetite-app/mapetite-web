"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ChevronRight } from "lucide-react";
import TracciaFunzione from "@/components/traccia-funzione";
import { ascoltaVisto, risposteNuove } from "@/lib/chiedi-visto";

export type RisposteHome = { codice: string; testo: string; ultima: string; nomi: string[]; persone: number; risposte: number };

// «Ti hanno risposto» in home (8/12): la domanda di «Chiedi agli amici» con risposte arrivate dopo l'ultima volta
// che le hai aperte (su questo telefono). Una card sola, la più recente; il tocco apre le risposte. Zero Google.
// Sul server non si mostra (il «già visto» sta nel telefono): compare subito dopo il caricamento.
export default function HomeRisposte({ domande }: { domande: RisposteHome[] }) {
  // Il codice (una stringa) come istantanea: stabile tra una lettura e l'altra, come vuole useSyncExternalStore.
  const codice = useSyncExternalStore(ascoltaVisto, () => domande.find((x) => risposteNuove(x.codice, x.ultima))?.codice ?? null, () => null);
  const d = domande.find((x) => x.codice === codice);
  if (!d) return null;
  const [primo] = d.nomi;
  const altri = d.persone - 1; // persone (per telefono), non risposte: una persona può consigliare 3 posti
  return (
    <section className="mt-4" data-testid="home-risposte" aria-label="Risposte alla tua domanda">
      <TracciaFunzione nome="home_risposte" contesto="home" />
      <Link
        href={`/chiedi/${d.codice}`}
        className="flex min-h-16 items-center gap-3 rounded-card border border-accent/25 bg-white p-3 shadow-card active:scale-[0.99] transition-transform duration-150"
      >
        <span aria-hidden className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[20px]">
          💬
          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-accent" />
        </span>
        <span className="min-w-0 flex-1">
          <span data-testid="home-risposte-chi" className="block text-[15px] font-display font-semibold leading-snug text-text">
            {primo ?? "Un amico"}
            {altri > 0 ? ` e ${altri === 1 ? "un altro" : `altri ${altri}`} ti hanno risposto` : " ti ha risposto"}
          </span>
          <span data-testid="home-risposte-domanda" className="mt-0.5 line-clamp-2 text-[13px] font-sans leading-snug text-text-muted">
            {d.risposte === 1 ? "1 consiglio" : `${d.risposte} consigli`} per «{d.testo}»
          </span>
        </span>
        <ChevronRight size={18} aria-hidden className="shrink-0 text-text-muted" />
      </Link>
    </section>
  );
}

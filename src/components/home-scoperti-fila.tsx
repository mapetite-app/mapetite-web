"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { readLastView } from "@/lib/last-view";
import { cityNear } from "@/lib/named-city";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { quartiereDi } from "@/lib/scaffali-salvati";
import type { Scoperto } from "@/lib/scoperti";
import { useCitta } from "@/components/home-per-te";

// Le card di «Scoperti su Mapetite» (blocco 2 "Scoperta", Lorenzo 2/12): posti veri con il verdetto, come «Per te»
// (stessa larghezza e stessi tondi), più alte per il verdetto in corsivo. Usate dalla home e da Amici vuota.
const SERIF = "font-[family-name:var(--font-newsreader)]";

// Proposta 135 «↻ Ci tornano» (11/12): la pillola compare solo se almeno 2 posti superano la soglia (3 persone tornate,
// decisa dal server); accesa tiene solo quelli, nello stesso ordine dei gusti. Sotto la soglia niente pillola, mai uno «0».
export function ScopertiFila({ posti }: { posti: Scoperto[] }) {
  const [ritorni, setRitorni] = useState(false);
  const conRitorno = posti.filter((p) => p.tornati > 0);
  const pillola = conRitorno.length >= 2;
  const visibili = pillola && ritorni ? conRitorno : posti.filter((p) => !p.soloRitorni);
  return (
    <>
    {pillola && (
      <button
        type="button"
        data-testid="scoperti-ci-tornano"
        aria-pressed={ritorni}
        onClick={() => setRitorni((v) => !v)}
        className={`mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-pill border px-3.5 text-sm font-display font-semibold transition-colors ${ritorni ? "border-brand bg-brand text-white" : "border-border bg-white text-text"}`}
      >
        <span aria-hidden>↻</span> Ci tornano
        <span className={`text-xs font-sans font-medium ${ritorni ? "text-white/80" : "text-text-muted"}`}>{conRitorno.length}</span>
      </button>
    )}
    <div className="-mx-4 mt-3 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
      {visibili.map((p) => {
        const meta = [categoryLabel(p.category), quartiereDi(p)].filter(Boolean).join(" · ");
        return (
          <Link
            key={p.id}
            href={`/locali/${encodeURIComponent(p.id)}`}
            data-testid="home-scoperto"
            className="flex w-[72vw] max-w-[17.5rem] shrink-0 snap-start flex-col gap-2 rounded-card border border-border bg-white p-3 shadow-sm active:scale-[0.99]"
          >
            <span className="flex items-center gap-3">
              <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface text-2xl">{getCategoryEmoji(p.category, p.name)}</span>
              <span className="min-w-0 flex-1">
                <span className={`${SERIF} line-clamp-2 text-[18px] font-medium leading-[1.15] text-text`}>{p.name}</span>
                {meta && <span className="mt-0.5 block truncate text-xs font-sans text-text-muted">{meta}</span>}
              </span>
            </span>
            <span data-testid="home-scoperto-verdetto" className={`${SERIF} line-clamp-2 text-[15px] italic leading-snug text-[#4a4f55]`}>{p.verdict}</span>
            {(p.perche || p.tornati > 0) && (
              <span className="mt-auto flex flex-col gap-1">
                {p.tornati > 0 && (
                  <span data-testid="home-scoperto-tornati" className="text-xs font-sans font-semibold leading-snug text-brand">↻ {p.tornati} ci sono tornati</span>
                )}
                {p.perche && !(p.tornati > 0 && p.perche.startsWith("Salvato da")) && (
                  <span data-testid="home-scoperto-perche" className="flex items-start gap-1 text-xs font-sans font-medium leading-snug text-[#c2410c]">
                    <span aria-hidden>✦</span>
                    <span className="line-clamp-1">{p.perche}</span>
                  </span>
                )}
              </span>
            )}
          </Link>
        );
      })}
    </div>
    </>
  );
}

// 8/12 notte: chi non è entrato o non ha la città nel profilo (in produzione quasi tutti) vedeva la home senza un solo
// posto vero. Il server prepara Roma e Milano, il telefono sceglie la città come «Per te» (posizione già permessa o
// ultima mappa, altrimenti Roma): a chi è a Milano non si mostra Roma (revisore 3/12). Meno di 2 posti: niente sezione.
const noop = () => () => {};
export function ScopertiPerCitta({ liste }: { liste: Record<string, Scoperto[]> }) {
  // Revisore 8/12 notte: il server non sa la città e mandava Roma, che a Milano si vedeva per un attimo. Ora la
  // sezione nasce solo sul telefono, con l'ultima mappa letta subito (useCitta la legge dopo un giro).
  const pronto = useSyncExternalStore(noop, () => true, () => false);
  const scelta = useCitta(null);
  const vista = pronto ? readLastView() : null;
  const daVista = vista ? cityNear(vista.lat, vista.lng) : null;
  if (!pronto) return null;
  const citta = daVista === "Roma" || daVista === "Milano" ? daVista : scelta;
  const posti = liste[citta] ?? [];
  if (posti.filter((p) => !p.soloRitorni).length < 2) return null;
  return (
    <section data-testid="home-scoperti" data-citta={citta} aria-labelledby="home-scoperti-titolo" className="mt-8">
      <h2 id="home-scoperti-titolo" className={`${SERIF} text-[28px] font-medium leading-none text-text`}>Scoperti su Mapetite</h2>
      <p className="mt-1.5 text-xs font-sans text-text-muted">Salvati da chi usa Mapetite a {citta}, con il nostro verdetto.</p>
      <ScopertiFila posti={posti} />
    </section>
  );
}

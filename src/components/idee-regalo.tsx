"use client";

import { useState } from "react";
import Link from "next/link";
import { Gift } from "lucide-react";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { cityFromAddress } from "@/lib/city";
import { conRegalo, testoRegalo } from "@/lib/regalo";
import { trackFeature } from "@/lib/track";

// "Cosa gli regalo?" (proposta 107, 5/12 — social): sul profilo di un amico, i posti che vuole provare da più tempo
// come idee regalo. Un tocco su "Regalalo" manda a lui il link della pagina del posto con "🎁 Ti porto qui" (105).
// Solo posti già visibili sul suo profilo pubblico (niente lucchetto, niente date al telefono): nessun dato nuovo.
// Zero chiamate Google o AI.
export type PostoRegalo = { place_id: string; name: string; category: string | null; address: string | null };

export default function IdeeRegalo({ nome, posti }: { nome: string; posti: PostoRegalo[] }) {
  const [nota, setNota] = useState<string | null>(null);
  if (posti.length === 0) return null;

  const regala = async (p: PostoRegalo) => {
    trackFeature("regalo_posto", { tipo: "porto", da: "profilo-amico" });
    const url = conRegalo(`${window.location.origin}/locali/${p.place_id}`, "porto");
    const text = `${testoRegalo("porto", p.name)} · su Mapetite`;
    try {
      if (typeof navigator.share === "function") await navigator.share({ title: p.name, text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setNota("Link copiato: mandalo a " + nome);
        setTimeout(() => setNota(null), 2500);
      }
    } catch {
      // Foglio di condivisione chiuso: nessun errore da mostrare.
    }
  };

  return (
    <section data-testid="idee-regalo" aria-labelledby="idee-regalo-titolo" className="mt-6">
      <div className="px-4">
        <h2 id="idee-regalo-titolo" className="truncate font-title text-xl font-semibold leading-tight text-text">🎁 Un regalo per {nome}</h2>
        <p className="mt-0.5 text-[13px] text-text-muted">Vuole provarli da più tempo</p>
      </div>
      <ul className="mt-2 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {posti.map((p) => {
          const meta = [categoryLabel(p.category), cityFromAddress(p.address)].filter(Boolean).join(" · ");
          return (
            <li key={p.place_id} className="flex w-[min(62vw,220px)] shrink-0 snap-start flex-col rounded-card border border-[#e3e7e7] bg-white p-3 shadow-card">
              <Link href={`/locali/${p.place_id}`} data-testid="idee-regalo-posto" className="flex flex-1 items-start gap-2 active:opacity-70">
                <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#f6f7f7] text-[20px]">{getCategoryEmoji(p.category, p.name)}</span>
                <span className="min-w-0">
                  <span data-testid="idee-regalo-nome" className="line-clamp-2 font-[family-name:var(--font-newsreader)] text-[17px] font-medium leading-tight text-text">{p.name}</span>
                  {meta && <span className="mt-0.5 block truncate text-[12px] text-text-muted">{meta}</span>}
                </span>
              </Link>
              <button
                type="button"
                data-testid="idee-regalo-manda"
                onClick={() => void regala(p)}
                aria-label={`Ti porto qui: regala a ${nome} ${p.name}`}
                className="mt-3 inline-flex min-h-10 items-center justify-center gap-1.5 self-start rounded-pill border border-accent bg-white px-3 text-[13px] font-display font-semibold text-[#c2410c] active:scale-[0.98]"
              >
                <Gift size={14} aria-hidden /> Ti porto qui
              </button>
            </li>
          );
        })}
      </ul>
      {nota && <p role="status" data-testid="idee-regalo-nota" className="px-4 text-xs font-sans text-brand">{nota}</p>}
    </section>
  );
}

import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { cityFromAddress } from "@/lib/city";
import { quartiereDi } from "@/lib/scaffali-salvati";
import type { MotivoNoiDue } from "@/lib/social-view";

// "Tu e Giulia" (proposta 110, 3/12 — scoperta + prenotazione): sul profilo di un amico, i posti per una serata insieme.
// Revisore 3/12: un carosello compatto (il profilo resta dell'amico), motivi corti, e il tocco apre davvero Prenota
// (/mappa?salvato=<id>&prenota=2: la mia scheda con il foglio Prenota per 2 già aperto). Zero chiamate Google.
export type PostoNoiDue = { place_id: string; name: string; category: string | null; address: string | null; lat: number | null; lng: number | null; motivo: MotivoNoiDue };

const MOTIVO: Record<MotivoNoiDue, (nome: string) => string> = {
  entrambi: () => "Da provare per entrambi",
  "piaciuto-a-lui": (nome) => `👍 Piaciuto a ${nome}`,
  "piaciuto-a-me": () => "👍 Piaciuto a te",
};

const luogo = (p: PostoNoiDue) => (p.lat != null && p.lng != null ? quartiereDi({ lat: Number(p.lat), lng: Number(p.lng) }) : null) ?? cityFromAddress(p.address);

export default function NoiDue({ posti, nome }: { posti: PostoNoiDue[]; nome: string }) {
  if (posti.length === 0) return null;
  return (
    <section data-testid="noi-due" aria-labelledby="noi-due-titolo" className="mt-6">
      <div className="px-4">
        <h2 id="noi-due-titolo" className="truncate font-title text-xl font-semibold leading-tight text-text">Tu e {nome}</h2>
        <p className="mt-0.5 text-[13px] text-text-muted">Dove andare insieme</p>
      </div>
      <ul className="mt-2 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {posti.map((p) => {
          const meta = [categoryLabel(p.category), luogo(p)].filter(Boolean).join(" · ");
          return (
            <li key={p.place_id} className="w-[min(62vw,220px)] shrink-0 snap-start">
              <Link
                href={`/mappa?salvato=${p.place_id}&prenota=2`}
                data-testid="noi-due-posto"
                aria-label={`Prenota per 2 da ${p.name}`}
                className="flex h-full flex-col rounded-card border border-[#e3e7e7] bg-white p-3 shadow-card active:scale-[0.99] transition-transform duration-150"
              >
                <span className="flex items-start gap-2">
                  <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#f6f7f7] text-[20px]">{getCategoryEmoji(p.category, p.name)}</span>
                  <span data-testid="noi-due-nome" className="line-clamp-2 min-w-0 font-[family-name:var(--font-newsreader)] text-[17px] font-medium leading-tight text-text">{p.name}</span>
                </span>
                <span data-testid="noi-due-motivo" className="mt-2 block truncate text-[12px] font-medium text-[#4a4f55]">{MOTIVO[p.motivo](nome)}</span>
                {meta && <span className="block truncate text-[12px] text-text-muted">{meta}</span>}
                <span className="mt-2 inline-flex min-h-9 items-center justify-center gap-1 self-start rounded-pill bg-accent px-3 text-[13px] font-display font-semibold text-white">
                  <CalendarCheck size={14} aria-hidden /> Prenota per 2
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { cityFromAddress } from "@/lib/city";
import type { MotivoNoiDue } from "@/lib/social-view";

// "Noi due" (proposta 110, 3/12 — Blocco 2 scoperta + Blocco 3 prenotazione): sul profilo di un amico, i posti per una
// serata insieme. Ogni riga apre la mia scheda del posto (lo ho salvato), dove c'è Prenota con il messaggio già scritto.
// Zero chiamate Google: solo i suoi posti pubblici e i miei tag.
export type PostoNoiDue = { place_id: string; name: string; category: string | null; address: string | null; motivo: MotivoNoiDue };

const MOTIVO: Record<MotivoNoiDue, (nome: string) => string> = {
  entrambi: () => "Da provare per tutti e due",
  "piaciuto-a-lui": (nome) => `Piace a ${nome}, tu vuoi provarlo`,
  "piaciuto-a-me": (nome) => `Piace a te, ${nome} vuole provarlo`,
};

export default function NoiDue({ posti, nome }: { posti: PostoNoiDue[]; nome: string }) {
  if (posti.length === 0) return null;
  return (
    <section data-testid="noi-due" aria-labelledby="noi-due-titolo" className="mx-4 mt-6 rounded-card border border-accent/25 bg-accent-light/60 p-4">
      <h2 id="noi-due-titolo" className="truncate font-title text-xl font-semibold leading-tight text-text">
        Tu e {nome}
      </h2>
      <p className="mt-0.5 text-[13px] text-text-muted">Dove andare insieme: tocca un posto per prenotare.</p>
      <ul className="mt-3 overflow-hidden rounded-card border border-[#e3e7e7] bg-white">
        {posti.map((p, i) => {
          const meta = [categoryLabel(p.category), cityFromAddress(p.address)].filter(Boolean).join(" · ");
          return (
            <li key={p.place_id} className={i ? "border-t border-[#e3e7e7]" : ""}>
              <Link href={`/mappa?salvato=${p.place_id}`} data-testid="noi-due-posto" className="flex min-h-16 items-center gap-3 px-3 py-2.5 active:bg-black/[0.03]">
                <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#f6f7f7] text-[22px]">{getCategoryEmoji(p.category, p.name)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-[family-name:var(--font-newsreader)] text-[18px] font-medium leading-tight text-text">{p.name}</span>
                  <span data-testid="noi-due-motivo" className="mt-0.5 line-clamp-2 text-[13px] font-medium leading-snug text-accent">{MOTIVO[p.motivo](nome)}</span>
                  {meta && <span className="block truncate text-[12px] text-text-muted">{meta}</span>}
                </span>
                <span className="flex shrink-0 items-center text-[13px] font-display font-semibold text-brand">
                  Prenota <ChevronRight size={15} aria-hidden />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

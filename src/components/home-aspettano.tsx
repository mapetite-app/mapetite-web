import Link from "next/link";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { quartiereDi } from "@/lib/scaffali-salvati";
import { salvatoDa, type Aspetta } from "@/lib/ti-aspettano";

// «Ti aspettano» (proposta 131, 10/12): la fila dei tuoi Da provare in home, card come «Scoperti su Mapetite»
// (stessa larghezza e verdetto in corsivo). Tocco → la scheda del salvato sulla mappa (/mappa?salvato=UUID).
const SERIF = "font-[family-name:var(--font-newsreader)]";

export default function HomeAspettano({ posti, adesso }: { posti: Aspetta[]; adesso: Date }) {
  if (posti.length === 0) return null;
  return (
    <section data-testid="home-aspettano" aria-labelledby="home-aspettano-titolo" className="mt-8">
      <h2 id="home-aspettano-titolo" className={`${SERIF} text-[28px] font-medium leading-none text-text`}>Ti aspettano</h2>
      <p className="mt-1.5 text-xs font-sans text-text-muted">I tuoi da provare, salvati da più tempo.</p>
      <div className="-mx-4 mt-3 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {posti.map((p) => {
          const zona = p.lat != null && p.lng != null ? quartiereDi({ lat: p.lat, lng: p.lng }) : null;
          const meta = [categoryLabel(p.category), zona].filter(Boolean).join(" · ");
          return (
            <Link
              key={p.id}
              href={`/mappa?salvato=${encodeURIComponent(p.id)}`}
              data-testid="home-aspetta"
              className="flex w-[72vw] max-w-[17.5rem] shrink-0 snap-start flex-col gap-2 rounded-card border border-border bg-white p-3 shadow-sm active:scale-[0.99]"
            >
              <span className="flex items-center gap-3">
                <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface text-2xl">{getCategoryEmoji(p.category, p.name)}</span>
                <span className="min-w-0 flex-1">
                  <span className={`${SERIF} line-clamp-2 text-[18px] font-medium leading-[1.15] text-text`}>{p.name}</span>
                  {meta && <span className="mt-0.5 block truncate text-xs font-sans text-text-muted">{meta}</span>}
                </span>
              </span>
              {p.verdict && (
                <span data-testid="home-aspetta-verdetto" className={`${SERIF} line-clamp-2 text-[15px] italic leading-snug text-[#4a4f55]`}>{p.verdict}</span>
              )}
              {/* Revisore 10/12: la tua nota vale quanto il verdetto per ritrovare il motivo; con il verdetto sta su una riga. */}
              {p.note && (
                <span data-testid="home-aspetta-nota" className={`${p.verdict ? "line-clamp-1" : "line-clamp-2"} text-[13px] font-sans leading-snug text-[#4a4f55]`}>
                  <span className="font-semibold text-text">La tua nota:</span> {p.note}
                </span>
              )}
              <span data-testid="home-aspetta-quando" className="mt-auto flex items-center gap-1 text-xs font-sans font-medium text-text-muted">
                <span aria-hidden>📌</span>
                {salvatoDa(p.salvatoIl, adesso)}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

import Link from "next/link";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { quartiereDi } from "@/lib/scaffali-salvati";
import { loadScoperti } from "@/lib/scoperti";
import type { MappaGusto } from "@/lib/mappa-gusto";

// "Scoperti su Mapetite" (blocco 2 "Scoperta", Lorenzo 2/12): posti veri, non tipi di posto, salvati da chi usa
// Mapetite nella tua città e che tu non hai. Card come "Per te" (stessa larghezza e stessi tondi), più alte per
// il verdetto in corsivo, come nei Salvati. Meno di 2 posti: la sezione non c'è (una card sola sembra un errore).
const SERIF = "font-[family-name:var(--font-newsreader)]";

// Proposta 113 (5/12): la stessa sezione in Amici quando non segui nessuno, così la pagina non è mai vuota.
export default async function HomeScoperti({ userId, citta, gusto, inAmici = false }: { userId: string | null; citta: string | null; gusto: MappaGusto | null; inAmici?: boolean }) {
  // Revisore 3/12: senza città nel profilo niente sezione (a chi è a Milano non si mostra Roma); solo con l'accesso.
  if (!userId || (citta !== "Roma" && citta !== "Milano")) return null;
  const dove = citta;
  const posti = await loadScoperti(userId, dove, gusto);
  if (posti.length < 2) return null;
  return (
    <section data-testid={inAmici ? "amici-scoperti" : "home-scoperti"} aria-labelledby="home-scoperti-titolo" className="mt-8">
      <h2 id="home-scoperti-titolo" className={`${SERIF} ${inAmici ? "text-[24px]" : "text-[28px]"} font-medium leading-none text-text`}>{inAmici ? `Intanto, scoperti a ${dove}` : "Scoperti su Mapetite"}</h2>
      <p className="mt-1.5 text-xs font-sans text-text-muted">{inAmici ? "Salvati da chi usa Mapetite. Quando segui qualcuno, qui vedi i suoi posti." : `Salvati da chi usa Mapetite a ${dove}. Tu non li hai ancora.`}</p>
      <div className="-mx-4 mt-3 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {posti.map((p) => {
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
              {p.perche && (
                <span data-testid="home-scoperto-perche" className="mt-auto flex items-start gap-1 text-xs font-sans font-medium leading-snug text-[#c2410c]">
                  <span aria-hidden>✦</span>
                  <span className="line-clamp-1">{p.perche}</span>
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

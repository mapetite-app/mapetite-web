import Link from "next/link";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { cityFromAddress } from "@/lib/city";

// «Ci torna» (proposta 134, 11/12; PROBLEMI.md 52): sul profilo pubblico, sopra i suoi posti, quelli dove la persona è
// tornata 2 volte o più. Dal reel non si capisce se un posto è buono o solo di moda: il posto dove un amico TORNA sì.
// Solo dalla vista pubblica (niente lucchetto, niente «Non fa per me», interruttore «Mostra i posti dove torno»).
// Mai la data delle visite. Nessun posto: la sezione non c'è.
export type PostoCiTorna = { place_id: string; name: string; category: string | null; address: string | null; visite: number };

const MAX = 5;

export default function CiTorna({ nome, posti, isMe = false }: { nome: string; posti: PostoCiTorna[]; isMe?: boolean }) {
  if (posti.length === 0) return null;
  return (
    <section aria-labelledby="ci-torna-titolo" data-testid="ci-torna" className="mx-4 mt-6">
      <h2 id="ci-torna-titolo" className="font-title text-xl font-semibold text-text">{isMe ? "Dove torni" : `${nome} ci torna`}</h2>
      <p className="mt-0.5 text-xs font-sans text-text-muted">{isMe ? "I posti dove torni: li vede chi apre il tuo profilo." : "I posti dove torna, più di una volta."}</p>
      <ul className="mt-2 overflow-hidden rounded-card border border-border bg-white shadow-card">
        {posti.slice(0, MAX).map((p, i) => {
          const meta = [categoryLabel(p.category), cityFromAddress(p.address)].filter(Boolean).join(" · ");
          return (
            <li key={p.place_id} className={i > 0 ? "border-t border-border" : ""}>
              <Link href={`/locali/${p.place_id}`} data-testid="ci-torna-posto" className="flex min-h-14 items-center gap-3 px-4 py-2.5 active:bg-surface">
                <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-surface text-xl">{getCategoryEmoji(p.category, p.name)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-[15px] font-semibold text-text">{p.name}</span>
                  {meta && <span className="block truncate text-xs font-sans text-text-muted">{meta}</span>}
                </span>
                <span data-testid="ci-torna-volte" className="shrink-0 rounded-pill bg-accent-light px-2.5 py-1 text-xs font-display font-semibold text-accent">↻ {p.visite} volte</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

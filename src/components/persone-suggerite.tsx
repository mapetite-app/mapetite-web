"use client";

import Link from "next/link";
import Avatar from "@/components/avatar";
import SeguiButton from "@/components/segui-button";
import { personName, profilePath } from "@/lib/handle";
import type { GustoComune, PersonaMia } from "@/lib/social";

// "Persone che potresti conoscere" (3/12, ordinate per gusto dal 5/12): in /profilo/persone e in Amici.
// Card orizzontale: chi seguono le persone che segui. Gusti in comune detti da 3 posti salvati da tutti e due, oppure
// da 2 piaciuti a entrambi (revisore 5/12: è il segnale più forte, basta anche sotto i 3 posti).
const MIN_COMUNI_SUGGERITO = 3;
const MIN_PIACIUTI_SUGGERITO = 2;
const contaGusto = (g?: GustoComune) => !!g && (g.posti >= MIN_COMUNI_SUGGERITO || g.piaciuti >= MIN_PIACIUTI_SUGGERITO);

function Suggerito({ p, viewer, gusto, returnPath }: { p: PersonaMia & { id: string; handle: string }; viewer: string; gusto?: GustoComune; returnPath: string }) {
  const nome = personName(p);
  const altri = p.in_comune - 1;
  // "tramite" è sempre un profilo pubblico che segui (la funzione non conta i privati).
  const comuni = contaGusto(gusto) ? gusto! : null;
  const perche = comuni
    ? `Tramite ${p.tramite ?? "chi segui"}`
    : `Tra chi segui: ${p.tramite ?? "qualcuno"}${altri > 0 ? ` e ${altri === 1 ? "un'altra persona" : `altre ${altri} persone`}` : ""}`;
  return (
    <li data-testid="persona-suggerita" className="flex w-[148px] shrink-0 snap-start flex-col items-center rounded-card border border-[#e3e7e7] bg-white px-3 pb-3 pt-4 text-center shadow-card">
      <Link href={profilePath(p.handle)} className="flex w-full flex-col items-center active:opacity-70">
        <Avatar person={p} size={64} />
        <span className="mt-2 block w-full truncate font-display text-[14px] font-semibold text-text">{nome}</span>
        <span className="block w-full truncate text-[12px] text-text-muted">@{p.handle}</span>
        {comuni ? (
          // Gusti in comune (5/12): la ragione più forte per seguire qualcuno, solo da dati veri (salvati pubblici).
          <span className="mt-1 block min-h-8 w-full text-[12px] leading-4">
            <span data-testid="persona-suggerita-gusti" className="block truncate font-semibold text-brand">
              🤝 {comuni.posti} posti in comune
            </span>
            <span data-testid="persona-suggerita-perche" className="block truncate text-text-muted">
              {comuni.piaciuti > 0 ? `${comuni.piaciuti} piaciut${comuni.piaciuti === 1 ? "o" : "i"} a entrambi` : perche}
            </span>
          </span>
        ) : (
          <span data-testid="persona-suggerita-perche" className="mt-1 line-clamp-2 min-h-8 text-[12px] leading-4 text-text-muted">{perche}</span>
        )}
      </Link>
      <div className="mt-2">
        <SeguiButton viewerId={viewer} targetId={p.id} targetName={nome} initialFollowing={false} returnPath={returnPath} compact />
      </div>
    </li>
  );
}

/**
 * Ordine per gusto (5/12): prima chi ha più posti piaciuti a tutti e due, poi più posti in comune (da 3 in su), poi
 * persone in comune e i più recenti. Mai per numero di seguaci: niente premio alla popolarità (VISIONE).
 * Chi ti segue già non compare (sta in "Seguaci" con "Ricambia").
 */
export function ordinaSuggeriti(persone: PersonaMia[], gusti: Record<string, GustoComune>) {
  const forza = (id: string) => { const g = gusti[id]; return contaGusto(g) ? g : { posti: 0, piaciuti: 0 }; };
  return persone
    .filter((p): p is PersonaMia & { id: string; handle: string } => p.gruppo === "suggerito" && !!p.id && !!p.handle && !p.mi_segue)
    .map((p) => ({ p, g: forza(p.id) }))
    .sort((a, b) => b.g.piaciuti - a.g.piaciuti || b.g.posti - a.g.posti || b.p.in_comune - a.p.in_comune || (b.p.quando ?? "").localeCompare(a.p.quando ?? ""))
    .map((x) => ({ ...x.p, conGusti: x.g.posti > 0 }));
}

export default function PersoneSuggerite({
  persone,
  viewer,
  gusti,
  returnPath,
  titolo = "grande",
  max,
}: {
  persone: PersonaMia[];
  viewer: string;
  gusti: Record<string, GustoComune>;
  returnPath: string;
  titolo?: "grande" | "piccolo";
  max?: number;
}) {
  const tutti = ordinaSuggeriti(persone, gusti);
  const lista = max ? tutti.slice(0, max) : tutti;
  if (lista.length === 0) return null;
  const conGusti = lista.some((p) => p.conGusti);
  const sotto = conGusti ? "Prima chi ha i tuoi gusti." : "Le seguono le persone che segui.";
  return (
    <section aria-labelledby="suggeriti-titolo" className={titolo === "grande" ? "mt-7" : "mt-6"} data-testid="persone-suggerite">
      {titolo === "grande" ? (
        <>
          <h2 id="suggeriti-titolo" className="font-title text-[20px] leading-tight text-text">Persone che potresti conoscere</h2>
          <p className="mt-0.5 text-[13px] text-text-muted">{sotto}</p>
        </>
      ) : (
        // In Amici: stesso stile delle altre sezioni (titoletto maiuscolo), una riga di perché.
        <>
          <h2 id="suggeriti-titolo" className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Potresti conoscere</h2>
          <p className="mt-0.5 text-[13px] text-text-muted">{sotto}</p>
        </>
      )}
      <ul className="-mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2">
        {lista.map((p) => <Suggerito key={p.id} p={p} viewer={viewer} gusto={gusti[p.id]} returnPath={returnPath} />)}
      </ul>
    </section>
  );
}

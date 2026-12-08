import Link from "next/link";
import Avatar from "@/components/avatar";
import SeguiButton from "@/components/segui-button";
import NovitaPallino from "@/components/novita-pallino";
import TracciaFunzione from "@/components/traccia-funzione";
import { personName, profilePath } from "@/lib/handle";
import { whenLabel } from "@/lib/social-view";
import { OPINION_LIKE } from "@/lib/tags";

export { trovaNovita } from "@/lib/amici-novita";
import type { Novita } from "@/lib/amici-novita";

/** Le righe del feed già dette in «Novità» (amico + posto): il feed Attività sotto le salta (revisore: doppione). */
export function righeInNovita(novita: Novita[]): Set<string> {
  return new Set(novita.flatMap((n) => (n.tipo === "seguace" || n.tipo === "risposta" ? [] : [`${n.riga.user_id}|${n.riga.place_id}`])));
}

export default function NovitaAmici({ novita, viewer }: { novita: Novita[]; viewer: string }) {
  if (novita.length === 0) return null;
  const nome = (p: { display_name?: string | null; handle?: string | null }) => personName(p).split(/\s+/)[0];
  return (
    <section className="mt-6" aria-labelledby="novita-titolo" data-testid="amici-novita">
      <TracciaFunzione nome="amici_novita" contesto="amici" />
      <h2 id="novita-titolo" className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Novità per te</h2>
      <ul className="mt-2 overflow-hidden rounded-card border border-[#e3e7e7] bg-white shadow-card">
        {novita.map((n) => {
          if (n.tipo === "risposta") {
            // «Ti hanno risposto» (8/12): chi ha risposto alla mia domanda di «Chiedi agli amici»; il tocco apre le risposte.
            const d = n.domanda;
            const [primo] = d.nomi;
            const altri = d.persone - 1; // persone (per telefono), non risposte: una persona può consigliare 3 posti
            return (
              <li key={`r-${d.codice}`} data-testid="novita" data-tipo="risposta" className="border-b border-[#eef0f0] last:border-b-0">
                <Link href={`/chiedi/${d.codice}`} className="flex items-center gap-3 px-3.5 py-3 active:bg-[#f6f7f7]">
                  <span aria-hidden className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[18px]">💬<NovitaPallino quando={n.quando} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] leading-snug text-text">
                      {primo ? <b className="font-semibold">{primo}</b> : "Un amico"}
                      {altri > 0 ? ` e ${altri === 1 ? "un altro" : `altri ${altri}`} ti hanno risposto` : " ti ha risposto"}
                    </span>
                    <span className="block truncate text-[12px] text-text-muted">«{d.testo}»</span>
                  </span>
                </Link>
              </li>
            );
          }
          if (n.tipo === "seguace") {
            const p = n.persona;
            const testo = (
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] leading-snug text-text"><b className="font-semibold">{nome(p)}</b> ti segue</span>
                <span className="block text-[12px] text-text-muted">{whenLabel(n.quando)}</span>
              </span>
            );
            return (
              <li key={`s-${p.id}`} data-testid="novita" data-tipo="seguace" className="flex items-center gap-3 border-b border-[#eef0f0] px-3.5 py-3 last:border-b-0">
                {p.handle && p.is_public ? (
                  <Link href={profilePath(p.handle)} className="flex min-w-0 flex-1 items-center gap-3 active:opacity-70">
                    <span className="relative shrink-0"><Avatar person={p} size={40} /><NovitaPallino quando={n.quando} /></span>
                    {testo}
                  </Link>
                ) : (
                  <span className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="relative shrink-0"><Avatar person={p} size={40} /><NovitaPallino quando={n.quando} /></span>
                    {testo}
                  </span>
                )}
                {/* Si segue solo un profilo pubblico (regola del database): agli altri niente pulsante. */}
                {p.is_public && p.id && (
                  <span className="shrink-0 whitespace-nowrap">
                    <SeguiButton viewerId={viewer} targetId={p.id} targetName={personName(p)} initialFollowing={false} returnPath="/amici" compact etichetta="Ricambia" />
                  </span>
                )}
              </li>
            );
          }
          const s = n.riga;
          const chi = nome(s);
          const piaciuto = n.tipo === "provato" && !!s.tags?.includes(OPINION_LIKE);
          return (
            <li key={`${n.tipo}-${s.place_id}`} data-testid="novita" data-tipo={n.tipo} className="border-b border-[#eef0f0] last:border-b-0">
              <Link href={`/locali/${encodeURIComponent(s.place_id)}`} className="flex items-center gap-3 px-3.5 py-3 active:bg-[#f6f7f7]">
                <span className="relative shrink-0"><Avatar person={s} size={40} /><NovitaPallino quando={n.quando} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] leading-snug text-text">
                    {n.tipo === "provato" ? (
                      <><b className="font-semibold">{chi}</b> ha provato <b className="font-semibold">{s.name}</b>: è nei tuoi Da provare</>
                    ) : (
                      <><b className="font-semibold">{chi}</b> vuole provare <b className="font-semibold">{s.name}</b>: a te è piaciuto</>
                    )}
                  </span>
                  {/* Revisore 5/12 notte: niente data (è quella del salvataggio, non della visita) e niente «Consiglialo»
                      (prometteva un'azione che non c'è): il tocco apre la scheda del locale. */}
                  {piaciuto && <span data-testid="novita-piaciuto" className="mt-1 inline-flex items-center rounded-pill bg-accent/10 px-2 py-0.5 text-[12px] font-semibold text-accent">👍 Consigliato</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

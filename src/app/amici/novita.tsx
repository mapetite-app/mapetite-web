import Link from "next/link";
import Avatar from "@/components/avatar";
import SeguiButton from "@/components/segui-button";
import TracciaFunzione from "@/components/traccia-funzione";
import type { PersonaMia, PublicSaved } from "@/lib/social";
import { personName, profilePath } from "@/lib/handle";
import { whenLabel } from "@/lib/social-view";
import { OPINION_DISLIKE, OPINION_LIKE } from "@/lib/tags";

// «Novità» in Amici (5/12 notte, blocco 1 "Social"): le tre cose che chi segue gli amici vuole sapere, in cima alla
// pagina invece che sepolte nel feed. (1) Chi ha iniziato a seguirti e non ricambi: «Segui anche tu». (2) Un amico ha
// provato un posto che hai tra i Da provare: il suo parere arriva quando serve. (3) Un amico vuole provare un posto
// dove sei già stato e ti è piaciuto: puoi dirgli com'è. Solo righe pubbliche (salvati_pubblici, mie_persone) e i
// miei tag; zero Google. Al massimo 4 righe, le più recenti; niente sezione se non c'è niente.
const MAX = 4;
const GIORNI = 30;
const VISITATO = "Già visitato";

type Novita =
  | { tipo: "seguace"; quando: string; persona: PersonaMia }
  | { tipo: "provato"; quando: string; riga: PublicSaved }
  | { tipo: "vuole"; quando: string; riga: PublicSaved };

export function trovaNovita(persone: PersonaMia[], attivita: PublicSaved[], mieiTag: Record<string, string[]>, now = new Date()): Novita[] {
  const dal = new Date(now.getTime() - GIORNI * 86_400_000).toISOString();
  const out: Novita[] = [];
  for (const p of persone) {
    if (p.gruppo !== "seguace" || p.io_seguo || !p.id || !p.quando || p.quando < dal) continue;
    if (!p.display_name && !p.handle) continue; // senza nome niente riga: "Qualcuno ti segue" non aiuta
    out.push({ tipo: "seguace", quando: p.quando, persona: p });
  }
  const visti = new Set<string>();
  for (const s of attivita) {
    if (s.created_at < dal || visti.has(s.place_id)) continue;
    const miei = mieiTag[s.place_id];
    if (!miei || miei.includes(OPINION_DISLIKE)) continue;
    const loProvato = !!s.tags?.includes(VISITATO);
    const ioProvato = miei.includes(VISITATO);
    if (loProvato && !ioProvato) {
      out.push({ tipo: "provato", quando: s.created_at, riga: s });
      visti.add(s.place_id);
    } else if (!loProvato && ioProvato && miei.includes(OPINION_LIKE)) {
      out.push({ tipo: "vuole", quando: s.created_at, riga: s });
      visti.add(s.place_id);
    }
  }
  // Prima i pareri sui posti (aiutano a scegliere), poi i nuovi seguaci; dentro, i più recenti.
  const peso = (n: Novita) => (n.tipo === "seguace" ? 1 : 0);
  return out.sort((a, b) => peso(a) - peso(b) || b.quando.localeCompare(a.quando)).slice(0, MAX);
}

/** Le righe del feed già dette in «Novità» (amico + posto): il feed Attività sotto le salta (revisore: doppione). */
export function righeInNovita(novita: Novita[]): Set<string> {
  return new Set(novita.flatMap((n) => (n.tipo === "seguace" ? [] : [`${n.riga.user_id}|${n.riga.place_id}`])));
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
                    <Avatar person={p} size={40} />
                    {testo}
                  </Link>
                ) : (
                  <span className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar person={p} size={40} />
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
                <Avatar person={s} size={40} />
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

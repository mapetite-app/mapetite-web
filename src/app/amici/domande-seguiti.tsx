import Link from "next/link";
import Avatar from "@/components/avatar";
import TracciaFunzione from "@/components/traccia-funzione";
import { personName } from "@/lib/handle";
import { whenLabel } from "@/lib/social-view";
import type { PublicProfile } from "@/lib/social";
import type { DomandaSeguito } from "@/lib/chiedi-amici-server";

// «Giulia chiede» (proposta 126, 8/12): le domande di «Chiedi agli amici» che le persone che segui hanno scelto di far
// vedere a chi le segue (consenso per ogni domanda, spento di base). Ultimi 7 giorni, al massimo 3. «Consiglia» apre la
// stessa pagina del link di WhatsApp, con i tuoi salvati già pronti. Zero Google.
export default function DomandeSeguiti({ domande, seguiti }: { domande: DomandaSeguito[]; seguiti: PublicProfile[] }) {
  const righe = domande.flatMap((d) => { const p = seguiti.find((x) => x.id === d.chi); return p ? [{ d, p }] : []; });
  if (righe.length === 0) return null;
  return (
    <section className="mt-6" aria-labelledby="domande-seguiti-titolo" data-testid="amici-domande">
      <TracciaFunzione nome="amici_domande" contesto="amici" />
      <h2 id="domande-seguiti-titolo" className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Ti chiedono un consiglio</h2>
      {/* Revisore 8/12: righe compatte in un riquadro solo (come Novità), tasto a contorno: niente tre pulsanti pieni. */}
      <ul className="mt-2 overflow-hidden rounded-card border border-[#e3e7e7] bg-white shadow-card">
        {righe.map(({ d, p }) => (
          <li key={d.codice} data-testid="amici-domanda" className="border-b border-[#eef0f0] last:border-b-0">
            <div className="flex items-center gap-3 px-3.5 py-3">
              <Avatar person={p} size={40} />
              <span className="min-w-0 flex-1">
                {/* Revisore 8/12: a 320 px si taglia il nome, mai la data. */}
                <span className="flex min-w-0 text-[12px] text-text-muted">
                  <b className="min-w-0 truncate font-semibold text-text">{personName(p).split(/\s+/)[0]}</b>
                  <span className="shrink-0 whitespace-pre"> chiede · <span suppressHydrationWarning>{whenLabel(d.creata)}</span></span>
                </span>
                <span data-testid="amici-domanda-testo" className="mt-0.5 line-clamp-2 block text-[14px] leading-snug text-text">«{d.testo}»</span>
              </span>
              {/* Minore dell'8/12: chi ha già risposto da questo telefono vede «✓ Consigliato» (si riapre per vedere o
                  aggiungere un altro posto), non di nuovo «Consiglia». */}
              {d.consigliato ? (
                <Link href={`/chiedi/${d.codice}`} data-testid="amici-domanda-consigliato" aria-label={`Hai già consigliato un posto a ${personName(p)}: apri la domanda`} className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-pill bg-[#eef3f3] px-3.5 font-display text-[13px] font-semibold text-brand active:scale-95">
                  <span aria-hidden>✓</span> Consigliato
                </Link>
              ) : (
                <Link href={`/chiedi/${d.codice}`} data-testid="amici-domanda-rispondi" aria-label={`Consiglia un posto a ${personName(p)}`} className="inline-flex min-h-10 shrink-0 items-center rounded-pill border border-brand px-3.5 font-display text-[13px] font-semibold text-brand active:scale-95">
                  Consiglia
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

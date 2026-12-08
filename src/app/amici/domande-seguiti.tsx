import Link from "next/link";
import Avatar from "@/components/avatar";
import TracciaFunzione from "@/components/traccia-funzione";
import { personName } from "@/lib/handle";
import { whenLabel } from "@/lib/social-view";
import type { PublicProfile } from "@/lib/social";
import type { DomandaSeguito } from "@/lib/chiedi-amici-server";

// «Giulia chiede» (proposta 126, 8/12): le domande di «Chiedi agli amici» che le persone che segui hanno scelto di far
// vedere a chi le segue (consenso per ogni domanda, spento di base). Ultimi 7 giorni, al massimo 3. «Rispondi» apre la
// stessa pagina del link di WhatsApp, con i tuoi salvati già pronti. Zero Google.
export default function DomandeSeguiti({ domande, seguiti }: { domande: DomandaSeguito[]; seguiti: PublicProfile[] }) {
  const righe = domande.flatMap((d) => { const p = seguiti.find((x) => x.id === d.chi); return p ? [{ d, p }] : []; });
  if (righe.length === 0) return null;
  return (
    <section className="mt-6" aria-labelledby="domande-seguiti-titolo" data-testid="amici-domande">
      <TracciaFunzione nome="amici_domande" contesto="amici" />
      <h2 id="domande-seguiti-titolo" className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Ti chiedono un consiglio</h2>
      <ul className="mt-2 flex flex-col gap-2.5">
        {righe.map(({ d, p }) => (
          <li key={d.codice} data-testid="amici-domanda" className="rounded-card border border-[#e3e7e7] bg-white p-3.5 shadow-card">
            <div className="flex items-center gap-2.5">
              <Avatar person={p} size={32} />
              <p className="min-w-0 flex-1 truncate text-[13px] text-text-muted">
                <b className="font-semibold text-text">{personName(p).split(/\s+/)[0]}</b> chiede · <span suppressHydrationWarning>{whenLabel(d.creata)}</span>
              </p>
            </div>
            <p data-testid="amici-domanda-testo" className="mt-2 font-title text-[17px] leading-snug text-text">«{d.testo}»</p>
            <Link href={`/chiedi/${d.codice}`} data-testid="amici-domanda-rispondi" className="mt-3 flex min-h-11 items-center justify-center rounded-pill bg-brand px-5 font-display text-sm font-semibold text-white active:scale-[0.98]">
              Consiglia un posto
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

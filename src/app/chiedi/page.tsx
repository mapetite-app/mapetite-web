import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { loadMyFollowCounts, loadMySocial, viewerId } from "@/lib/social";
import { mieDomande } from "@/lib/chiedi-amici-server";
import { whenLabel } from "@/lib/social-view";
import ChiediForm from "./chiedi-form";

// "Chiedi agli amici" (proposta 122): scrivi la domanda, la mandi con un link su WhatsApp; sotto le domande
// fatte negli ultimi 30 giorni con quante risposte. Una cosa principale: la domanda.

export const metadata: Metadata = { title: "Chiedi agli amici · Mapetite" };

export default async function ChiediPage() {
  const viewer = await viewerId();
  if (!viewer) redirect("/login?next=%2Fchiedi");
  const [domande, follow, mio] = await Promise.all([mieDomande(viewer), loadMyFollowCounts(viewer).catch(() => null), loadMySocial(viewer).catch(() => null)]);
  // Revisore 8/12: Amici mostra solo chi ha la mappa pubblica e un @nome; con il profilo privato la promessa
  // «la vede chi ti segue» sarebbe falsa, quindi niente proposta.
  const visibile = !!mio && !("stato" in mio) && mio.is_public && !!mio.handle;
  const seguaci = visibile ? follow?.seguaci ?? 0 : 0;
  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-[#f6f7f7]">
      <div className="mx-auto max-w-md px-4 pb-10 pt-4" data-testid="chiedi">
        <Link href="/amici" className="-ml-2 inline-flex min-h-11 items-center gap-0.5 px-2 text-sm font-display font-semibold text-brand">
          <ChevronLeft size={18} aria-hidden /> Amici
        </Link>
        <h1 className="mt-1 font-title text-3xl font-semibold text-text">Chiedi agli amici</h1>
        <p className="mt-1 text-sm font-sans text-text-muted">Le risposte arrivano tutte qui, non si perdono nella chat.</p>
        <ChiediForm seguaci={seguaci} />
        {domande.length > 0 && (
          <section className="mt-8" aria-labelledby="mie-domande">
            <h2 id="mie-domande" className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Le tue domande</h2>
            <ul data-testid="chiedi-mie" className="mt-2 divide-y divide-border overflow-hidden rounded-card border border-[#e3e7e7] bg-white">
              {domande.map((d) => (
                <li key={d.codice}>
                  <Link href={`/chiedi/${d.codice}`} data-testid="chiedi-mia" className="flex min-h-14 items-center gap-3 px-4 py-3 active:bg-[#f6f7f7]">
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[15px] font-sans text-text">{d.testo}</span>
                      <span className="mt-0.5 block text-xs font-sans text-text-muted">
                        <span suppressHydrationWarning>{whenLabel(d.creata)}</span>
                        {/* Minore dell'8/12: si vede quali domande sono anche nel feed di chi ti segue. */}
                        {d.seguaci && <span data-testid="chiedi-mia-seguaci" aria-label="la vedono anche i tuoi seguaci"> · 👥 seguaci</span>}
                      </span>
                    </span>
                    <span data-testid="chiedi-mia-conta" className={`shrink-0 rounded-pill px-2.5 py-1 text-xs font-display font-semibold ${d.risposte > 0 ? "bg-accent/10 text-accent" : "bg-[#f0f2f2] text-text-muted"}`}>
                      {d.risposte === 0 ? "Nessuna risposta" : d.risposte === 1 ? "1 risposta" : `${d.risposte} risposte`}
                    </span>
                    <ChevronRight size={16} aria-hidden className="shrink-0 text-text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

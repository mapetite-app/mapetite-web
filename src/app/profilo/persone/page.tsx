import type { Metadata } from "next";
import Link from "next/link";
import { gustiConPersone, loadMiePersone, loadMySocial, viewerId } from "@/lib/social";
import PersoneView from "./persone-view";

export const metadata: Metadata = { title: "Seguaci e seguiti · Mapetite" };

// Seguaci e seguiti toccabili (Blocco 1, passo 3 — Lorenzo 2/12, "la parte social"): dal profilo, i due numeri
// aprono questa pagina. Due schede (Seguaci / Seguiti) come Instagram e Places, con Segui in un tocco, e sotto
// "Persone che potresti conoscere": chi seguono le persone che segui. Zero chiamate Google, una sola lettura.
export default async function PersonePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await viewerId();
  const tab = (await searchParams).tab === "seguiti" ? "seguiti" : "seguaci";

  if (!viewer) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="font-title text-2xl font-semibold text-text">Seguaci e seguiti</h1>
        <p className="max-w-xs text-sm text-text-muted">Accedi per vedere chi ti segue e trovare amici con i tuoi gusti.</p>
        <Link href="/login?next=%2Fprofilo%2Fpersone" className="inline-flex min-h-11 items-center rounded-pill bg-brand px-5 text-sm font-display font-semibold text-white">
          Accedi
        </Link>
      </div>
    );
  }

  const [persone, mio] = await Promise.all([loadMiePersone(), loadMySocial(viewer)]);
  const me = "stato" in mio ? null : mio;
  // Suggeriti ordinati per gusti in comune (5/12): solo i profili pubblici suggeriti, dai loro salvati pubblici.
  const idSuggeriti = (persone ?? []).flatMap((p) => (p.gruppo === "suggerito" && p.id ? [p.id] : []));
  const gusti = await gustiConPersone(viewer, idSuggeriti);
  return (
    <PersoneView
      viewer={viewer}
      tabIniziale={tab}
      persone={persone}
      pubblico={!!me?.is_public && !!me.handle}
      handle={me?.handle ?? null}
      gusti={gusti}
    />
  );
}

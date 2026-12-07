import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { viewerId, myPlaceIds } from "@/lib/social";
import { loadMySaved } from "@/lib/raccolte-server";
import { CODICE_RE, RISPONDENTE_RE } from "@/lib/chiedi-amici";
import { RISPONDENTE_COOKIE, leggiDomanda } from "@/lib/chiedi-amici-server";
import { zonaDi } from "@/lib/voto-gruppo-server";
import { categoryLabel } from "@/lib/category-label";
import DomandaAmici, { type MioPosto } from "./domanda";

// "Chiedi agli amici" (proposta 122): la pagina della domanda, pubblica. Chi la apre da WhatsApp consiglia un
// posto con un nome (dai suoi salvati se ha Mapetite, se no scritto a mano); chi ha chiesto vede le risposte
// raccolte per posto e le salva in un tocco.

type Props = { params: Promise<{ codice: string }> };

export const metadata: Metadata = {
  title: "Mi consigli un posto? · Mapetite",
  description: "Un amico ti chiede un consiglio: rispondi con un tocco, basta il tuo nome.",
  openGraph: { title: "Mi consigli un posto?", description: "Un amico ti chiede un consiglio: rispondi con un tocco, basta il tuo nome.", locale: "it_IT", type: "website", siteName: "Mapetite" },
  robots: { index: false },
};

export default async function DomandaPage({ params }: Props) {
  const { codice } = await params;
  const io = await viewerId();
  const r = (await cookies()).get(RISPONDENTE_COOKIE)?.value ?? null;
  const stato = CODICE_RE.test(codice) ? await leggiDomanda(codice, io, r && RISPONDENTE_RE.test(r) ? r : null) : null;
  if (!stato || stato === "errore") {
    return (
      <main data-testid="domanda-non-trovata" className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center bg-bg px-6 text-center">
        <p aria-hidden className="text-4xl">💬</p>
        <h1 className="mt-3 font-title text-2xl font-semibold text-brand">{stato === "errore" ? "Non riesco ad aprire la domanda" : "Questa domanda non c'è più"}</h1>
        <p className="mt-2 text-sm font-sans text-text-muted">{stato === "errore" ? "Riprova tra poco." : "Le domande restano 30 giorni."}</p>
        <Link href="/" className="mt-6 flex min-h-12 items-center justify-center rounded-pill bg-brand px-6 font-display text-sm font-semibold text-white">Scopri Mapetite</Link>
      </main>
    );
  }
  // Chi risponde con un account sceglie dai suoi posti (prima i provati); chi ha chiesto vede "✓ Già tuo".
  let miei: MioPosto[] = [];
  let giaMiei: string[] = [];
  if (io && !stato.sonoIo) {
    const salvati = await loadMySaved(io).catch(() => []);
    miei = salvati
      .map((s) => ({ s, provato: s.tags.includes("Già visitato") }))
      .sort((a, b) => Number(b.provato) - Number(a.provato))
      .slice(0, 300)
      .map(({ s, provato }) => ({ id: s.placeId, nome: s.name, tipo: categoryLabel(s.category, s.name), zona: zonaDi(s), provato, verdetto: s.verdict ?? null }));
  }
  giaMiei = io ? (stato.sonoIo ? [...(await myPlaceIds(io))] : miei.map((p) => p.id)) : [];
  return <DomandaAmici iniziale={stato} viewer={io} miei={miei} giaMiei={giaMiei} />;
}

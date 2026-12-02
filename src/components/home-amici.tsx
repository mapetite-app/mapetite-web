import Link from "next/link";
import { PostoCard } from "@/components/posto-persona";
import { loadFeed, loadVerdetti, myPlaceIds } from "@/lib/social";
import { personName } from "@/lib/handle";
import { OPINION_DISLIKE } from "@/lib/tags";

// "Dai tuoi amici" in home (Lorenzo, 2/12, blocco 2 "Scoperta"): i posti salvati o provati di recente dalle persone
// che segui e che tu non hai ancora, uno per posto, i provati prima. Solo righe già pubbliche (salvati_pubblici) e
// il verdetto Mapetite in cache: zero chiamate Google. Senza nessuno da seguire o senza posti nuovi la sezione non c'è.
const MAX = 8;

export default async function HomeAmici({ userId }: { userId: string }) {
  const feed = await loadFeed(userId);
  if (feed.stato !== "ok" || feed.attivita.length === 0) return null;
  const miei = await myPlaceIds(userId);
  const visti = new Set<string>();
  const nuovi = feed.attivita.filter((s) => {
    if (miei.has(s.place_id) || visti.has(s.place_id) || s.tags?.includes(OPINION_DISLIKE)) return false;
    visti.add(s.place_id);
    return true;
  });
  // Prima i posti dove gli amici sono stati davvero, poi quelli che vogliono provare; dentro, dal più recente.
  const provato = (s: (typeof nuovi)[number]) => (s.tags?.includes("Già visitato") ? 0 : 1);
  const scelti = [...nuovi].sort((a, b) => provato(a) - provato(b) || b.created_at.localeCompare(a.created_at)).slice(0, MAX);
  if (scelti.length === 0) return null;
  const verdetti = await loadVerdetti(scelti.map((s) => s.place_id));
  const persone = new Map(feed.seguiti.map((p) => [p.id, personName(p)]));
  return (
    <section data-testid="home-amici" aria-labelledby="home-amici-titolo" className="mt-7">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 id="home-amici-titolo" className="font-title text-[22px] leading-tight text-text">Dai tuoi amici</h2>
        <Link href="/amici" data-testid="home-amici-tutti" className="flex min-h-11 items-center text-[13px] font-medium text-brand active:opacity-70">Tutti</Link>
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {scelti.map((s) => (
          <PostoCard key={s.place_id} spot={s} verdict={verdetti[s.place_id] ?? null} di={persone.get(s.user_id) ?? personName(s)} />
        ))}
      </div>
    </section>
  );
}

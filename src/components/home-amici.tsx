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
  const [feed, miei] = await Promise.all([loadFeed(userId), myPlaceIds(userId)]);
  if (feed.stato !== "ok" || feed.attivita.length === 0) return null;
  // Prima i posti dove gli amici sono stati davvero, poi quelli che vogliono provare; dentro, dal più recente.
  // Si ordina PRIMA di togliere i doppioni (revisore 2/12): se Giulia c'è stata e Marco vuole provarlo, vince "Provato".
  const provato = (s: (typeof feed.attivita)[number]) => (s.tags?.includes("Già visitato") ? 0 : 1);
  const ordinati = [...feed.attivita].sort((a, b) => provato(a) - provato(b) || b.created_at.localeCompare(a.created_at));
  const visti = new Set<string>();
  const scelti = ordinati.filter((s) => {
    if (miei.has(s.place_id) || visti.has(s.place_id) || s.tags?.includes(OPINION_DISLIKE)) return false;
    visti.add(s.place_id);
    return true;
  }).slice(0, MAX);
  if (scelti.length === 0) return null;
  const verdetti = await loadVerdetti(scelti.map((s) => s.place_id));
  const persone = new Map(feed.seguiti.map((p) => [p.id, personName(p)]));
  return (
    <section data-testid="home-amici" aria-labelledby="home-amici-titolo" className="mt-7">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 id="home-amici-titolo" className="font-title text-[22px] leading-tight text-text">Dai tuoi amici</h2>
        <Link href="/amici" data-testid="home-amici-tutti" className="flex min-h-11 items-center text-[13px] font-medium text-brand active:opacity-70">Vedi tutti</Link>
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {scelti.map((s) => (
          <PostoCard key={s.place_id} spot={s} verdict={verdetti[s.place_id] ?? null} di={(persone.get(s.user_id) ?? personName(s)).split(/\s+/)[0]} />
        ))}
      </div>
    </section>
  );
}

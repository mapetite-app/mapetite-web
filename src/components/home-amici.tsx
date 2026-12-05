import Link from "next/link";
import { PostoCard } from "@/components/posto-persona";
import { loadFeed, loadVerdetti, myPlaceIds, type PublicSaved } from "@/lib/social";
import { personName } from "@/lib/handle";
import { OPINION_DISLIKE } from "@/lib/tags";
import { cityFromAddress } from "@/lib/city";

// "Dai tuoi amici" in home (Lorenzo, 2/12, blocco 2 "Scoperta"): i posti salvati o provati di recente dalle persone
// che segui e che tu non hai ancora, uno per posto. Solo righe già pubbliche (salvati_pubblici) e il verdetto Mapetite
// in cache: zero chiamate Google. Senza nessuno da seguire o senza posti nuovi la sezione non c'è.
// 5/12: prima i posti della tua città (un amico in vacanza a Lisbona non deve riempire la home di Roma), poi quelli
// scelti da più amici, poi i provati; più amici sullo stesso posto diventano "di Giulia e Marco".
const MAX = 8;

type Riga = PublicSaved;

const stessaCitta = (a: string | null, b: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

export function diChi(nomi: string[]): string {
  if (nomi.length <= 1) return nomi[0] ?? "";
  if (nomi.length === 2) return `${nomi[0]} e ${nomi[1]}`;
  return `${nomi[0]} e altri ${nomi.length - 1}`;
}

export default async function HomeAmici({ userId, citta = null }: { userId: string; citta?: string | null }) {
  const [feed, miei] = await Promise.all([loadFeed(userId), myPlaceIds(userId)]);
  if (feed.stato !== "ok" || feed.attivita.length === 0) return null;
  const persone = new Map(feed.seguiti.map((p) => [p.id, personName(p)]));
  const provato = (s: Riga) => !!s.tags?.includes("Già visitato");
  // Un gruppo per posto: la riga da mostrare (un provato vince su un "da provare"), chi l'ha scelto (una volta per
  // persona, chi c'è stato davvero per primo), la data più recente.
  type Gruppo = { riga: Riga; chi: { id: string; nome: string }[]; quando: string; provato: boolean };
  const gruppi = new Map<string, Gruppo>();
  for (const s of feed.attivita) {
    if (miei.has(s.place_id) || s.tags?.includes(OPINION_DISLIKE)) continue;
    const io = { id: s.user_id, nome: (persone.get(s.user_id) ?? personName(s)).split(/\s+/)[0] };
    const g = gruppi.get(s.place_id) ?? { riga: s, chi: [], quando: s.created_at, provato: provato(s) };
    gruppi.set(s.place_id, g);
    const altri = g.chi.filter((p) => p.id !== io.id);
    if (provato(s)) {
      g.chi = [io, ...altri];
      if (!g.provato) { g.riga = s; g.provato = true; }
    } else if (altri.length === g.chi.length) g.chi.push(io);
    if (s.created_at > g.quando) g.quando = s.created_at;
  }
  const casa = (g: { riga: Riga }) => (citta && stessaCitta(cityFromAddress(g.riga.address), citta) ? 0 : 1);
  const scelti = [...gruppi.values()]
    .sort((a, b) => casa(a) - casa(b) || b.chi.length - a.chi.length || Number(b.provato) - Number(a.provato) || b.quando.localeCompare(a.quando))
    .slice(0, MAX);
  if (scelti.length === 0) return null;
  const verdetti = await loadVerdetti(scelti.map((g) => g.riga.place_id));
  return (
    <section data-testid="home-amici" aria-labelledby="home-amici-titolo" className="mt-7">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 id="home-amici-titolo" className="font-title text-[22px] leading-tight text-text">Dai tuoi amici</h2>
        <Link href="/amici" data-testid="home-amici-tutti" className="flex min-h-11 items-center text-[13px] font-medium text-brand active:opacity-70">Vedi tutti</Link>
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {scelti.map((g) => (
          <PostoCard key={g.riga.place_id} spot={g.riga} verdict={verdetti[g.riga.place_id] ?? null} di={diChi(g.chi.map((p) => p.nome))} provatoDa={g.chi.length > 1 ? (g.provato ? g.chi[0].nome : "") : null} />
        ))}
      </div>
    </section>
  );
}

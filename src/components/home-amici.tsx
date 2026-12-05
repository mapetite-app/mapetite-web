import Link from "next/link";
import { PostoCard } from "@/components/posto-persona";
import { loadFeed, loadVerdetti, myPlaceIds, type PublicSaved } from "@/lib/social";
import { personName } from "@/lib/handle";
import { OPINION_DISLIKE } from "@/lib/tags";
import { cityFromAddress } from "@/lib/city";
import { puntiMappa, type Punto } from "@/lib/punti-mappa";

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
  // Ingresso alla mappa degli amici (5/12 notte): in fondo al carosello, la forma dei loro posti a puntini (SVG, zero
  // aperture Mapbox). Tutti i posti nuovi del feed, non solo gli 8 delle card; da 2 puntini, come «La mia mappa».
  const sullaMappa = [...gruppi.values()].flatMap((g) => {
    const lat = Number(g.riga.lat), lng = Number(g.riga.lng);
    return g.riga.lat != null && g.riga.lng != null && Number.isFinite(lat) && Number.isFinite(lng) ? [{ lat, lng, visited: g.provato, citta: cityFromAddress(g.riga.address) }] : [];
  });
  const casaPrima = citta ? sullaMappa.filter((p) => stessaCitta(p.citta, citta)) : [];
  const pool = casaPrima.length >= 2 ? casaPrima : sullaMappa;
  const mappa = puntiMappa(pool, pool.map((p) => p.citta));
  // Revisore 5/12 notte: il numero conta solo i posti disegnati (la città inquadrata), mai quelli di altre città.
  // Il feed legge le ultime 60 righe: oltre, il numero sarebbe basso, quindi niente numero.
  const disegnati = mappa ? pool.length - mappa.altrove : 0;
  const verdetti = await loadVerdetti(scelti.map((g) => g.riga.place_id));
  return (
    <section data-testid="home-amici" aria-labelledby="home-amici-titolo" className="mt-7">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 id="home-amici-titolo" className="font-title text-[22px] leading-tight text-text">Dai tuoi amici</h2>
        <Link href="/amici" data-testid="home-amici-tutti" className="flex min-h-11 items-center text-[13px] font-medium text-brand active:opacity-70">Vedi tutti</Link>
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {/* La card della mappa al secondo posto: si vede già spuntare a destra della prima (in fondo nessuno ci arrivava). */}
        {scelti.flatMap((g, i) => [
          <PostoCard key={g.riga.place_id} spot={g.riga} verdict={verdetti[g.riga.place_id] ?? null} di={diChi(g.chi.map((p) => p.nome))} provatoDa={g.chi.length > 1 ? (g.provato ? g.chi[0].nome : "") : null} />,
          ...(i === 0 && mappa && mappa.punti.length >= 2 ? [<CardMappaAmici key="mappa" punti={mappa.punti} citta={mappa.citta} totale={feed.attivita.length < 60 ? disegnati : null} />] : []),
        ])}
      </div>
    </section>
  );
}

function CardMappaAmici({ punti, citta, totale }: { punti: Punto[]; citta: string | null; totale: number | null }) {
  // Revisore 5/12 notte: il disegno in alto a tutta larghezza, come la copertina di una lista (a 320 px l'SVG di lato
  // schiacciava titolo, legenda e pulsante). Qualche "strada" tenue perché sembri una mappa, puntini più grandi.
  const W = 240, H = 84;
  const provati = punti.some((p) => p.visited), daProvare = punti.some((p) => !p.visited);
  const sotto = totale == null ? `I loro posti${citta ? ` a ${citta}` : ""}` : `${totale === 1 ? "1 posto nuovo" : `${totale} posti nuovi`}${citta ? ` a ${citta}` : " per te"}`;
  return (
    <Link
      href="/amici/mappa"
      data-testid="home-amici-mappa"
      aria-label={`Apri la mappa degli amici: ${sotto}`}
      className="flex min-h-40 w-[78%] max-w-[280px] shrink-0 snap-start flex-col overflow-hidden rounded-card border border-[#e3e7e7] bg-white shadow-card active:scale-[0.99] transition-transform duration-150"
    >
      <svg aria-hidden viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="block h-[84px] w-full bg-[#eef3f3]" data-testid="home-amici-mappa-svg">
        <g stroke="#dde6e6" strokeWidth={6} fill="none" strokeLinecap="round">
          <path d={`M-10 ${H * 0.7} C ${W * 0.3} ${H * 0.5}, ${W * 0.55} ${H * 0.95}, ${W + 10} ${H * 0.6}`} />
          <path d={`M${W * 0.35} -10 L ${W * 0.48} ${H + 10}`} />
        </g>
        <g stroke="#e4ebeb" strokeWidth={2.5} fill="none">
          <path d={`M-10 ${H * 0.25} L ${W + 10} ${H * 0.18}`} />
          <path d={`M${W * 0.75} -10 L ${W * 0.68} ${H + 10}`} />
          <path d={`M${W * 0.12} -10 L ${W * 0.2} ${H + 10}`} />
        </g>
        {/* I puntini in un quadrato al centro: proporzioni vere (puntiMappa), la striscia fa da sfondo. */}
        {punti.map((p, i) => (
          <circle key={i} cx={W / 2 + (p.x - 0.5) * H} cy={12 + p.y * (H - 24)} r={p.visited ? 6.5 : 5.5} fill={p.visited ? "#ff6b4a" : "#1a3c40"} stroke="#ffffff" strokeWidth={2} />
        ))}
      </svg>
      <span className="flex flex-1 flex-col justify-between p-3.5">
        <span className="min-w-0">
          <span className="block truncate font-title text-xl font-semibold leading-tight text-text">Sulla mappa</span>
          <span data-testid="home-amici-mappa-sotto" className="mt-0.5 block truncate text-[13px] text-text-muted">{sotto}</span>
        </span>
        <span className="mt-2 flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2.5 whitespace-nowrap text-[12px] text-[#33373d] max-[359px]:invisible">
            {provati && <span className="flex items-center gap-1"><span aria-hidden className="h-2 w-2 rounded-full bg-accent" />provati</span>}
            {daProvare && <span className="flex items-center gap-1"><span aria-hidden className="h-2 w-2 rounded-full bg-brand" />da provare</span>}
          </span>
          <span className="inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-pill bg-brand px-3.5 text-[13px] font-display font-semibold text-white">Apri ›</span>
        </span>
      </span>
    </Link>
  );
}

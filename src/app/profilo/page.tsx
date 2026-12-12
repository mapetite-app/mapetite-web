import { createClient, getUser } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { optInServer } from "@/lib/beta-server";
import { mieDomande } from "@/lib/chiedi-amici-server";
import Link from "next/link";
import { BookOpen, CalendarCheck, ChevronDown, EyeOff, ChevronRight, Download, FolderHeart, Globe, History, IdCard, MessageSquareText, Repeat, Send, Settings, SlidersHorizontal, Sparkles, Store, Trophy } from "lucide-react";
import ProfiloSezione from "@/components/profilo-sezione";
import { GRIGLIA_CLASS, TILE_CLASS, TileBody } from "@/components/profilo-tessera";
import ProfiloRicerche from "@/components/profilo-ricerche";
import BookingReminder from "@/components/booking-reminder";
import ProfiloPrenotazioni from "@/components/profilo-prenotazioni";
import ProfiloRaccolte, { type RaccoltaRow } from "@/components/profilo-raccolte";
import { summarizeCollections } from "@/lib/raccolte";
import { loadRaccoltePrivate } from "@/lib/raccolte-server";
import VisitPrompt, { type VisitCandidate } from "@/components/visit-prompt";
import { zoneDeiSalvati } from "@/lib/salvati-zone";
import { isWanted } from "@/lib/tags";
import ProfiloSocial from "@/components/profilo-social";
import InvitaAmico from "@/components/invita-amico";
import { loadMyFollowCounts, loadMyGems, loadMySocial, loadVerdetti, mioInvito } from "@/lib/social";
import ProfiloPosti, { type PostoPersona } from "@/components/profilo-posti";
import CondividiLink from "@/components/condividi-link";
import Avatar from "@/components/avatar";
import MappaPuntini, { mappaMia } from "@/components/mappa-puntini";
import RendiPubblica from "@/components/rendi-pubblica";
import { likedPlaces, recentVisited } from "@/lib/social-view";
import { topByCity } from "@/lib/classifica";
import { OPINION_DISLIKE } from "@/lib/tags";
import { ScopritoreRiga } from "@/components/scopritore";
import ProfiloClassifica, { type ClassificaRow } from "@/components/profilo-classifica";
import { isMissingColumn } from "@/lib/classifica";
import { isMissingVisitedAt, POSTO_FISSO, visiteDi } from "@/lib/diario";
import { annoDa, buildAnno, stagioneAnno } from "@/lib/anno-tavola";
import { loadAnnoRows } from "@/lib/anno-tavola-server";
import ProfiloAccount from "@/components/profilo-account";
import PostiFissi, { type PostoFisso } from "@/components/posti-fissi";
import ProfiloGusti from "@/components/profilo-gusti";
import ProfiloAmati from "@/components/profilo-amati";
import { amatiValidi } from "@/lib/tipi-locale";
import { ATMOSPHERES, CUISINES, OCCASIONS, PRICE_RANGES } from "@/lib/preferences";
import { pulisciMappa, SCOPERTE, tipoDa } from "@/lib/mappa-gusto";
import { cityFromAddress } from "@/lib/city";
import { profilePath } from "@/lib/handle";
import PersoneNascoste from "@/components/persone-nascoste";
import { personeNascoste, type PersonaNascosta } from "@/lib/moderazione-server";

type SavedPlaceRow = {
  created_at: string;
  rank_score?: number | null; // solo nei dati finti del giro (la colonna si legge a parte)
  visite?: number | null; // idem (posti fissi, letta a parte)
  solo_per_me?: boolean | null; // idem (lucchetto "Solo per me", letto a parte)
  tags: string[] | null;
  note: string | null;
  places: {
    id: string;
    name: string;
    category: string | null;
    address: string | null;
    lat?: number | null;
    lng?: number | null;
  } | null;
};

type ReviewRow = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  places: {
    name: string;
  } | null;
};

// I due tag di stato (dati esistenti): non sono "raccolte", hanno i loro contatori.
const STATE_DONE = "Già visitato";

// Link alla mappa aperta sui salvati, eventualmente filtrati (parametri letti da map-view).
function savedHref(filter?: { stato?: "voglio" | "fatto"; tag?: string }): string {
  const params = new URLSearchParams({ vista: "salvati" });
  if (filter?.stato) params.set("stato", filter.stato);
  if (filter?.tag) params.set("tag", filter.tag);
  return `/mappa?${params.toString()}`;
}

// Solo in sviluppo con E2E_FAKE_USER: profilo finto letto dal cookie "e2e_profilo"
// (scritto da scripts/e2e/giro.mjs), perché il test non può simulare le letture fatte dal server.
// In produzione NODE_ENV è sempre "production" e questo ramo non si attiva.
type GustoRow = { gusto?: unknown; cuisines?: string[] | null; occasions?: string[] | null; atmospheres?: string[] | null; price_range?: string | null };

async function e2eProfile(): Promise<{ email: string; saved: SavedPlaceRow[]; reviews: ReviewRow[]; classifica: boolean; diario: boolean; senzaGusto: boolean; gusto: GustoRow | null; nascosti: PersonaNascosta[] } | null> {
  if (process.env.NODE_ENV !== "development" || !process.env.E2E_FAKE_USER) return null;
  const raw = (await cookies()).get("e2e_profilo")?.value;
  if (!raw) return null;
  try {
    const data = JSON.parse(decodeURIComponent(raw));
    return { email: data.email ?? "tester@example.com", saved: data.saved ?? [], reviews: data.reviews ?? [], classifica: data.classifica !== false, diario: data.diario !== false, senzaGusto: data.senzaGusto === true, gusto: data.gusto && typeof data.gusto === "object" ? (data.gusto as GustoRow) : null, nascosti: Array.isArray(data.nascosti) ? (data.nascosti as PersonaNascosta[]) : [] };
  } catch {
    return null;
  }
}

// "Il tuo gusto" (revisore 2/11, sesto giro): fino a 4 pillole vere dal profilo, nell'ordine cucina, occasione,
// atmosfera, prezzo; se ne manca qualcuna, i tipi di posto con 👍 della mappa del gusto, le zone e "famosi o
// chicche". Niente di dedotto o inventato.
function pilloleGusto(g: GustoRow | null): { emoji: string; testo: string }[] {
  if (!g) return [];
  const mappa = pulisciMappa(g.gusto, () => true);
  const cuisines = Array.isArray(g.cuisines) ? g.cuisines : [];
  const occasions = Array.isArray(g.occasions) ? g.occasions : [];
  const atmospheres = Array.isArray(g.atmospheres) ? g.atmospheres : [];
  const out: { emoji: string; testo: string }[] = [];
  const cucina = CUISINES.find((c) => cuisines.includes(c.value));
  const tipi = mappa.su.map(tipoDa).filter((t): t is NonNullable<ReturnType<typeof tipoDa>> => t != null);
  if (cucina) out.push({ emoji: cucina.emoji, testo: cucina.label });
  else if (tipi[0]) out.push({ emoji: tipi[0].emoji, testo: tipi[0].titolo });
  const occasione = OCCASIONS.find((o) => occasions.includes(o.value));
  if (occasione) out.push({ emoji: occasione.emoji, testo: occasione.label });
  const atmosfera = ATMOSPHERES.find((a) => atmospheres.includes(a.value));
  if (atmosfera) out.push({ emoji: atmosfera.emoji, testo: atmosfera.label });
  const prezzo = PRICE_RANGES.find((r) => r.value === g.price_range);
  if (prezzo) out.push({ emoji: "", testo: `${prezzo.value} ${prezzo.description.toLowerCase()}` });
  const altre = [
    ...tipi.slice(cucina ? 0 : 1).map((t) => ({ emoji: t.emoji, testo: t.titolo })),
    ...mappa.zone.map((z) => ({ emoji: "📍", testo: z })),
    ...SCOPERTE.filter((x) => x.value === mappa.scoperta).map((x) => ({ emoji: "", testo: x.label })),
  ];
  for (const a of altre) if (out.length < 4 && !out.some((o) => o.testo === a.testo)) out.push(a);
  return out.slice(0, 4);
}

function Stars({ rating }: { rating: number }) {
  const filled = Math.round(Math.max(0, Math.min(5, rating)));
  return (
    <span aria-label={`${filled} stelle su 5`}>
      <span className="text-star">{"★".repeat(filled)}</span>
      <span className="text-border">{"★".repeat(5 - filled)}</span>
    </span>
  );
}

export default async function ProfiloPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // "Nuova" raccolta dai Salvati (/profilo?raccolta=nuova): il pannello delle raccolte nasce aperto.
  const nuovaRaccolta = (await searchParams).raccolta === "nuova";
  const supabase = await createClient();
  const fake = await e2eProfile();
  const { data: userData } = fake ? { data: null } : await getUser();
  const user = fake ? { id: process.env.E2E_FAKE_USER!, email: fake.email } : userData?.user ?? null;

  if (!user) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="font-title text-2xl text-text">Il tuo profilo ti aspetta</p>
        <p className="max-w-xs text-sm text-text-muted">
          Accedi per ritrovare i tuoi locali salvati, le recensioni e i tuoi gusti.
        </p>
        <div className="flex gap-2">
          <a href="/login?next=%2Fprofilo" className="inline-flex min-h-11 items-center rounded-pill bg-brand px-5 text-sm font-display font-semibold text-white">
            Accedi
          </a>
          <a href="/signup?next=%2Fprofilo" className="inline-flex min-h-11 items-center rounded-pill border border-border px-5 text-sm font-display font-semibold text-brand">
            Crea un account
          </a>
        </div>
        <div className="w-full max-w-xs">
          <ProfiloAccount loggedIn={false} />
        </div>
      </div>
    );
  }

  // Profilo pubblico (social): "in arrivo" finché la migrazione 20261015_social non è applicata.
  const socialPromise = loadMySocial(user.id);
  // Scopritori (5.6): null senza la migrazione 20261016_scopritori → la riga non compare.
  const gemsPromise = loadMyGems(user.id);
  const [{ data: savedRaw }, { data: reviewsRaw }] = fake
    ? [{ data: fake.saved }, { data: fake.reviews }]
    : await Promise.all([
    supabase
      .from("saved_places")
      .select("created_at, tags, note, places (id, name, category, address, lat, lng)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("reviews")
      .select("id, rating, comment, created_at, places (name)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const saved = (savedRaw ?? []) as unknown as SavedPlaceRow[];
  // Classifica personale (piano 4.3): letta a parte, così senza la colonna rank_score (migrazione
  // 20261015_classifica non applicata) il resto del profilo non cambia e la sezione resta nascosta.
  let ranks: Map<string, number> | null = null;
  if (fake) {
    ranks = fake.classifica ? new Map(fake.saved.flatMap((r) => (r.places && r.rank_score != null ? [[r.places.id, Number(r.rank_score)] as [string, number]] : []))) : null;
  } else {
    const { data: rankRaw, error: rankError } = await supabase
      .from("saved_places").select("place_id, rank_score").eq("user_id", user.id).not("rank_score", "is", null);
    if (rankError && !isMissingColumn(rankError)) console.error("[profilo] lettura classifica fallita:", rankError.message);
    if (!rankError) ranks = new Map((rankRaw ?? []).map((r) => [r.place_id as string, Number(r.rank_score)]));
  }
  // Diario (4.4): la data della visita esiste solo con la migrazione 20261015_diario; senza, il
  // foglio "Com'è andata?" chiede solo voto e nota. Lettura minima, solo per saperlo.
  let diaryWithDate = false;
  if (fake) {
    diaryWithDate = fake.diario;
  } else {
    const { error: dErr } = await supabase.from("saved_places").select("visited_at").eq("user_id", user.id).limit(1);
    if (dErr && !isMissingVisitedAt(dErr)) console.error("[profilo] lettura diario fallita:", dErr.message);
    diaryWithDate = !dErr;
  }
  // Posti fissi (PROPOSTE.md 8): saved_places.visite, migrazione 20261020b_visite. Senza la colonna
  // la lettura fallisce e la sezione non compare.
  let visite = new Map<string, number>();
  if (fake) {
    visite = new Map(fake.saved.flatMap((r) => (r.places && r.visite != null ? [[r.places.id, Number(r.visite)] as [string, number]] : [])));
  } else {
    const { data: vRaw, error: vErr } = await supabase.from("saved_places").select("place_id, visite").eq("user_id", user.id).gte("visite", POSTO_FISSO);
    if (vErr && !/\bvisite\b/.test(vErr.message ?? "")) console.error("[profilo] lettura posti fissi fallita:", vErr.message);
    if (!vErr) visite = new Map((vRaw ?? []).map((r) => [r.place_id as string, Number(r.visite)]));
  }
  // Lucchetto "Solo per me" (proposta 59, colonna solo_per_me della 20261115f) sulla mia lista (3/12): letto a parte,
  // senza la colonna nessun lucchetto.
  let soloPerMe = new Set<string>();
  if (fake) {
    soloPerMe = new Set(fake.saved.flatMap((r) => (r.places && r.solo_per_me ? [r.places.id] : [])));
  } else {
    const { data: lRaw, error: lErr } = await supabase.from("saved_places").select("place_id").eq("user_id", user.id).eq("solo_per_me", true);
    if (lErr && !/solo_per_me/.test(lErr.message ?? "")) console.error("[profilo] lettura lucchetti fallita:", lErr.message);
    if (!lErr) soloPerMe = new Set((lRaw ?? []).map((r) => r.place_id as string));
  }
  // Mappa del gusto (sprint 25/10): chi si è registrato prima non l'ha fatta. Un invito, finché manca.
  // Nella stessa lettura i gusti scelti (cucine, occasioni, prezzo) per le pillole "Il tuo gusto".
  let senzaGusto = false;
  let gustoRow: GustoRow | null = null;
  if (fake) {
    senzaGusto = fake.senzaGusto;
    gustoRow = fake.gusto;
  } else {
    const { data: g, error: gErr } = await supabase.from("profiles").select("gusto, cuisines, occasions, atmospheres, price_range").eq("id", user.id).maybeSingle();
    if (!gErr) {
      gustoRow = g as GustoRow | null;
      senzaGusto = !gustoRow?.gusto;
    } else {
      // Senza la colonna gusto (migrazione 20261021_mappa_gusto non applicata): solo i gusti del primo accesso vecchio.
      const { data: g2 } = await supabase.from("profiles").select("cuisines, occasions, atmospheres, price_range").eq("id", user.id).maybeSingle();
      gustoRow = g2 as GustoRow | null;
    }
  }
  const pillole = pilloleGusto(gustoRow);
  // "I miei gusti" (5/11): i tipi di locale scelti dal catalogo ampio, dentro profiles.gusto.
  const amati = amatiValidi(pulisciMappa(gustoRow?.gusto, () => true).amati);
  // Proposta 82, minore (24/11): le persone nascoste, per "Mostra di nuovo" in Impostazioni.
  const nascostiPromise: Promise<PersonaNascosta[]> = fake ? Promise.resolve(fake.nascosti) : personeNascoste(user.id).catch(() => []);
  const [social, gems, codiceInvito, raccoltePrivate, nascosti, follow] = await Promise.all([socialPromise, gemsPromise, mioInvito(), loadRaccoltePrivate(user.id), nascostiPromise, loadMyFollowCounts(user.id)]);
  const reviews = (reviewsRaw ?? []) as unknown as ReviewRow[];

  // Nome dall'email ("giulia@…"): con l'iniziale maiuscola, come un nome (revisore 2/11). Il nome scelto resta com'è.
  const fromEmail = (user.email ?? "").split("@")[0];
  const name = (!("stato" in social) && social.display_name) || (fromEmail ? fromEmail.charAt(0).toLocaleUpperCase("it") + fromEmail.slice(1) : "") || "Il mio profilo";
  // Tre numeri come il profilo di Places: salvati / voglio andarci / ci sono stato. Sono l'unico
  // ingresso ai salvati dal profilo (Semplificare 5, 17/10): l'elenco vero è la scheda "Salvati".
  // Revisore 2/11: un salvato senza stato è "Da provare" (come nei Salvati), senza scrivere nel database.
  const wantCount = saved.filter((r) => isWanted(r.tags)).length;
  const doneCount = saved.filter((r) => r.tags?.includes(STATE_DONE)).length;
  // "Il tuo anno a tavola" (proposta 49): invito solo a dicembre, con almeno un posto provato (a gennaio chi non ha
  // visite dell'anno prima finirebbe sullo stato vuoto: la pagina resta raggiungibile dal diario).
  // Nel giro automatico il cookie "e2e_anno" lo accende anche fuori stagione (solo in sviluppo).
  const e2eAnno = process.env.NODE_ENV === "development" && !!process.env.E2E_FAKE_USER && !!(await cookies()).get("e2e_anno");
  // Solo con almeno un posto provato in QUESTO anno (revisore 25/11): una lettura in più, solo a dicembre.
  const invitoAnno = doneCount > 0 && (stagioneAnno() || e2eAnno) && buildAnno((await loadAnnoRows()) ?? [], annoDa()).provati > 0;
  const counters = [
    // Lessico (revisore 8/11): "Provati" per i numeri e i titoli, "Ci sono stato" solo per l'azione sulla scheda.
    { label: saved.length === 1 ? "Salvato" : "Salvati", value: saved.length, href: savedHref(), id: "salvati" },
    { label: "Da provare", value: wantCount, href: savedHref({ stato: "voglio" }), id: "voglio" },
    { label: doneCount === 1 ? "Provato" : "Provati", value: doneCount, href: savedHref({ stato: "fatto" }), id: "fatto" },
  ];

  // Raccolte = i tag dell'utente (esclusi i due di stato): le gestisce il componente client.
  const raccoltaRows: RaccoltaRow[] = saved.flatMap((row) =>
    row.places ? [{ placeId: row.places.id, name: row.places.name, address: row.places.address, category: row.places.category, tags: row.tags ?? [] }] : [],
  );
  // Stesso conteggio delle cartelle mostrate (summarizeCollections esclude stati e opinioni come
  // "Mi è piaciuto"): prima contava anche le opinioni e diceva "Raccolte 1" senza nessuna raccolta (giro 1/11, D47).
  const raccolteCount = summarizeCollections(saved).length;

  const classificaRows: ClassificaRow[] = saved.flatMap((r) =>
    r.places && r.tags?.includes(STATE_DONE)
      ? [{ placeId: r.places.id, name: r.places.name, category: r.places.category, address: r.places.address, score: ranks?.get(r.places.id) ?? null }]
      : [],
  );

  // "Ci sei stato?" (?beta=ci-sei-stato): i "Da provare" (anche senza stato), dal più vecchio (la soglia di 7
  // giorni nel componente). Il componente tiene solo quelli vicini a dove sei (revisore 2/11: proponeva Milano a Roma).
  const coords = (r: SavedPlaceRow) => (r.places && Number.isFinite(r.places.lat) && Number.isFinite(r.places.lng) ? { lat: Number(r.places.lat), lng: Number(r.places.lng) } : null);
  const visitCandidates: VisitCandidate[] = saved
    .filter((r) => r.places && isWanted(r.tags))
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .slice(0, 40)
    .map((r) => ({ id: r.places!.id, name: r.places!.name, category: r.places!.category, tags: r.tags ?? [], savedAt: r.created_at, note: r.note, ...coords(r) }));
  // Senza posizione né ultima vista sulla mappa: "casa" è la zona con più salvati (media dei suoi posti).
  const zonaCasa = zoneDeiSalvati(saved.flatMap((r) => { const c = coords(r); return c ? [{ ...c, address: r.places!.address }] : []; }))[0];
  const casa = zonaCasa
    ? { lat: zonaCasa.posti.reduce((s, p) => s + p.lat, 0) / zonaCasa.posti.length, lng: zonaCasa.posti.reduce((s, p) => s + p.lng, 0) / zonaCasa.posti.length }
    : null;

  const postiFissi: PostoFisso[] = saved
    .flatMap((r) => (r.places ? [{ id: r.places.id, name: r.places.name, category: r.places.category, visite: visiteDi(r.tags, visite.get(r.places.id)) }] : []))
    .filter((p) => p.visite >= POSTO_FISSO)
    .sort((a, b) => b.visite - a.visite || a.name.localeCompare(b.name, "it"));

  const pubblico = !("stato" in social) && social.is_public && social.handle ? social.handle : null;

  // "I miei posti" (Lorenzo, 2/12: "il profilo dove raccolgo tutti i locali"): sul proprio profilo, subito sotto
  // il nome, gli stessi blocchi che vedono gli amici sulla pagina pubblica (preferiti, raccolte, lista con Tutti /
  // Provati / Da provare e la ricerca), ma con tutti i propri posti, anche quelli col lucchetto. Fuori solo i
  // "Non fa per me". Zero chiamate Google: righe già lette, verdetti dalla cache di Mapetite.
  const mieiPosti = saved.flatMap((r) =>
    r.places && !r.tags?.includes(OPINION_DISLIKE)
      ? [{ place_id: r.places.id, name: r.places.name, category: r.places.category, address: r.places.address, lat: r.places.lat ?? null, lng: r.places.lng ?? null, tags: r.tags ?? [], created_at: r.created_at, note: r.note }]
      : [],
  );
  const topMiei = ranks
    ? topByCity(mieiPosti.flatMap((p) => (p.tags.includes(STATE_DONE) && ranks!.has(p.place_id) ? [{ ...p, city: cityFromAddress(p.address), score: ranks!.get(p.place_id)! }] : [])), 3)
    : [];
  const posizioniMiei: Record<string, number> = Object.fromEntries(topMiei.flatMap(([, list]) => list.map((p, i) => [p.place_id, i + 1] as const)));
  const likedMiei = likedPlaces(mieiPosti, topMiei.flatMap(([, list]) => list.map((p) => p.place_id)));
  const recentMiei = recentVisited(mieiPosti);
  // Proposta 133: «Non mi va più» (👎 senza visita) esce dai Da provare anche qui; resta in Salvati → Tutti.
  const wantMiei = mieiPosti.filter((p) => isWanted(p.tags));
  // «La mia mappa» a puntini (5/12): da 2 posti con le coordinate.
  // Bocciata due volte il 5/12 mattina (7,5 e 8,0, poi corretta); terzo revisore 8,5 il 5/12 pomeriggio: accesa per tutti.
  // ?beta=-mappa-puntini la spegne.
  // «Chiedi agli amici» anche dal profilo (8/12): tessera con quante domande e risposte.
  const chiediOn = optInServer("chiedi", (await searchParams).beta, (await cookies()).get("mapetite.beta")?.value, true);
  const domandeAmici = chiediOn ? await mieDomande(user.id).catch(() => []) : [];
  const risposteAmici = domandeAmici.reduce((n, d) => n + d.risposte, 0);
  const puntiniAccesi = optInServer("mappa-puntini", (await searchParams).beta, (await cookies()).get("mapetite.beta")?.value, true);
  const laMiaMappa = puntiniAccesi ? mappaMia(mieiPosti.map((p) => ({ lat: p.lat, lng: p.lng, address: p.address, visitato: p.tags.includes(STATE_DONE) }))) : null;
  const conMappa = laMiaMappa != null;
  const verdettiMiei = mieiPosti.length ? await loadVerdetti([...likedMiei, ...recentMiei, ...wantMiei].map((p) => p.place_id)) : {};
  const posto = (p: (typeof mieiPosti)[number]): PostoPersona => ({ place_id: p.place_id, name: p.name, category: p.category, address: p.address, lat: p.lat, lng: p.lng, tags: p.tags, soloPerMe: soloPerMe.has(p.place_id), note: p.note });
  const raccolteMie = summarizeCollections(mieiPosti).map((c) => ({ name: c.name, count: c.count, href: savedHref({ tag: c.name }) }));
  const handle = !("stato" in social) ? social.handle : null;

  const REVIEWS_PREVIEW = 2;
  const icon = { size: 18, strokeWidth: 1.75 } as const;
  const row = "flex min-h-14 items-center gap-3 border-t border-border px-4 py-2 active:bg-surface";

  // Il tuo gusto: in cima se la mappa del gusto manca (è l'invito a farla), sennò sotto i posti.
  const cardGusto = (
    <>
      {/* Il tuo gusto (revisore 2/11, sesto giro): il blocco principale del profilo. Fino a 4 pillole vere dal
          profilo; "Modifica" apre la mappa del gusto, "Condividi" la carta. Niente link doppione sotto. */}
      <section data-testid="profilo-gusto" aria-labelledby="gusto-titolo" className="mb-6 rounded-card border border-[#e3e7e7] bg-white px-4 pb-4 pt-2 shadow-card">
        <div className="flex items-center gap-1">
          <h2 id="gusto-titolo" className="min-w-0 flex-1 font-title text-[22px] leading-tight text-text">Il tuo gusto</h2>
          {!senzaGusto && (
            <Link href="/me" data-testid="profilo-gusto-mappa" aria-label="Modifica il tuo gusto" className="flex min-h-11 items-center px-2 text-[13px] font-medium text-brand active:opacity-70">
              Modifica
            </Link>
          )}
          <Link href="/profilo/gusto" data-testid="profilo-carta-gusto" className="-mr-2 flex min-h-11 items-center gap-1 px-2 text-[13px] font-medium text-brand active:opacity-70">
            <IdCard size={15} strokeWidth={1.75} aria-hidden /> Condividi
          </Link>
        </div>
        {senzaGusto ? (
          // Mappa del gusto non ancora fatta: l'invito sta qui, in cima (non chiuso in Impostazioni),
          // perché da lì ricerca, verdetti e "per te" parlano di chi usa l'app.
          <Link href="/onboarding" data-testid="invito-mappa-gusto" className="flex min-h-12 items-center gap-3 active:opacity-70">
            <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-light text-accent"><Sparkles size={17} strokeWidth={1.75} /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-sans text-[15px] font-medium text-text">Fai la tua mappa del gusto</span>
              <span className="block truncate text-xs text-text-muted">1 minuto: da lì ricerca e verdetti parlano di te</span>
            </span>
            <ChevronRight aria-hidden size={16} className="shrink-0 text-text-muted" />
          </Link>
        ) : pillole.length > 0 ? (
          <ul aria-label="I tuoi gusti" className="mt-1 flex flex-wrap gap-2">
            {pillole.map((x) => (
              <li key={x.testo} data-testid="profilo-gusto-pillola" className="inline-flex min-h-9 items-center gap-1.5 rounded-pill bg-[#f0f2f2] px-3.5 text-[14px] font-medium text-[#33373d]">
                {x.emoji && <span aria-hidden>{x.emoji}</span>}
                {x.testo}
              </li>
            ))}
          </ul>
        ) : (
          // Mappa fatta ma senza scelte leggibili: una frase sola, il gesto è "Modifica" sulla riga del titolo.
          // Con "I miei gusti" già scelti (riquadro sotto) non si dice "nessuna preferenza": si contraddiceva.
          <p data-testid="profilo-gusto-vuoto" className="mt-1 text-[14px] text-text-muted">{amati.length ? "Zone, occasioni e spesa: tocca Modifica per aggiungerle." : "Nessuna preferenza scelta: tocca Modifica per aggiungerle."}</p>
        )}
        {/* I miei gusti (Lorenzo, 5/11): tutti i tipi di locale che piacciono, con lo stesso selettore del primo
            accesso, dentro lo stesso riquadro (revisore 5/11: due riquadri quasi omonimi confondevano). */}
        <ProfiloAmati iniziali={amati} />
      </section>
    </>
  );

  return (
    // Fondo carta come Salvati e Importa (revisore 1/11, terzo giro): stesso foglio in tutte le schermate.
    <div className="min-h-[calc(100dvh-4rem)] bg-[#f6f7f7] md:min-h-[calc(100dvh-3.5rem)]">
    <div className="mx-auto max-w-2xl px-4 pb-8 pt-6">
      {/* Profilo corto (giro 1/11, correzione 10): in vista solo chi sei, i tre numeri e "Le mie cose".
          Tutto il resto sta in "Impostazioni" in fondo, chiusa. Una sola "Impostazioni" (revisore, 1/11):
          l'ingranaggio in alto apriva la stessa riga, era un doppione. */}
      {/* Intestazione (revisore 2/11, sesto giro): chi sei e i tre numeri compatti sotto il nome, come Places.
          Il blocco principale sotto è "Il tuo gusto"; poi "Le mie cose". L'email sta in Impostazioni → account. */}
      <header className="mb-4">
        <div className="flex items-center gap-4">
          <Avatar person={{ display_name: name, handle }} size={72} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-title text-[28px] leading-tight text-text">{name}</h1>
            {handle && <p data-testid="profilo-handle" className="truncate text-sm text-text-muted">@{handle}</p>}
            {/* Seguaci e seguiti (3/12, Blocco 1 passo 3): ognuno apre il suo elenco, con Segui in un tocco e
                "Persone che potresti conoscere". */}
            {follow && (
              <p data-testid="profilo-follow" className="-ml-1 flex items-center text-[13px] text-text-muted">
                <Link href="/profilo/persone?tab=seguaci" data-testid="profilo-seguaci" className="flex min-h-11 items-center gap-1 px-1 active:opacity-70">
                  <span className="font-semibold text-text">{follow.seguaci}</span> {follow.seguaci === 1 ? "seguace" : "seguaci"}
                </Link>
                <span aria-hidden className="text-[#c3cbcb]">·</span>
                <Link href="/profilo/persone?tab=seguiti" data-testid="profilo-seguiti" className="flex min-h-11 items-center gap-1 px-1 active:opacity-70">
                  <span className="font-semibold text-text">{follow.seguiti}</span> {follow.seguiti === 1 ? "seguito" : "seguiti"}
                </Link>
              </p>
            )}
          </div>
        </div>
        {/* La mia guida: numeri toccabili, ognuno apre la mappa sui salvati già filtrati. */}
        <nav aria-label="La mia guida" data-testid="guida-contatori" className="-ml-1 mt-1 flex flex-wrap items-center text-[13px] text-text-muted">
          {counters.map((c, i) => {
            const corpo = (
              <>
                <span className="font-semibold text-text">{c.value}</span>
                <span className="lowercase">{c.label}</span>
                {i < counters.length - 1 && <span aria-hidden className="pl-1 text-[#c3cbcb]">·</span>}
              </>
            );
            // Revisore 5/12: con «La mia mappa» sotto, «N salvati» non apre la stessa mappa una seconda volta.
            return c.id === "salvati" && conMappa ? (
              <span key={c.id} data-testid={`guida-${c.id}`} className="flex min-h-11 items-center gap-1 px-1">{corpo}</span>
            ) : (
              <Link key={c.id} href={c.href} data-testid={`guida-${c.id}`} className="flex min-h-11 items-center gap-1 px-1 active:opacity-70">
                {corpo}
              </Link>
            );
          })}
        </nav>
        {/* Una sola azione forte (2/12): condividere la propria mappa. Da privato, la stessa riga porta all'interruttore. */}
        {!("stato" in social) && mieiPosti.length > 0 && (
          <div className="mt-2 flex gap-2" data-testid="profilo-azioni">
            {pubblico ? (
              <>
                <CondividiLink path={profilePath(pubblico)} cosa="profilo" title={`${name} su Mapetite`} text="Ecco i miei posti preferiti su Mapetite" testId="profilo-condividi-mappa" variant="solid" label="Condividi mappa" className="flex-1" />
                <Link href={profilePath(pubblico)} data-testid="come-ti-vedono-link" className="inline-flex min-h-11 items-center gap-1 rounded-pill border border-border bg-white px-4 text-sm font-display font-semibold text-brand active:scale-[0.98]">
                  <Globe size={15} aria-hidden /> Anteprima
                </Link>
              </>
            ) : (
<RendiPubblica userId={user.id} handleIniziale={social.handle ?? ""} nomeIniziale={social.display_name ?? ""} />
            )}
          </div>
        )}
      </header>

      {/* I prossimi tavoli (4/12, blocco 3 passo 2): la prossima prenotazione come un appuntamento, subito sotto chi sei.
          Era una tessera con il numero in "Le mie cose". Senza prenotazioni in arrivo non c'è. */}
      <ProfiloPrenotazioni />
      {senzaGusto && mieiPosti.length > 0 && cardGusto}
      {/* La mia mappa a puntini (5/12): la forma dei miei posti, senza Mapbox; tocco → la mappa vera. */}
      {laMiaMappa && (
        <MappaPuntini
          mappa={laMiaMappa}
          href={savedHref()}
          provati={laMiaMappa.punti.filter((p) => p.visited).length}
          daProvare={laMiaMappa.punti.filter((p) => !p.visited).length}
        />
      )}
      {/* I miei posti (2/12): la cosa principale del profilo. */}
      {mieiPosti.length > 0 ? (
        <div className="-mx-4 -mt-2 mb-6">
          <ProfiloPosti
            isMe
            viewer={user.id}
            all={mieiPosti.map(posto)}
            liked={likedMiei.map(posto)}
            recent={recentMiei.map(posto)}
            want={wantMiei.map(posto)}
            mine={[]}
            verdetti={verdettiMiei}
            posizioni={posizioniMiei}
            raccolte={raccolteMie}
            senzaMappe
            diario={{ withDate: diaryWithDate }}
          />
        </div>
      ) : (
        <section data-testid="profilo-posti-vuoto" className="mb-6 rounded-card border border-[#e3e7e7] bg-white p-5 text-center shadow-card">
          <p aria-hidden className="text-3xl">📍</p>
          <p className="mt-1 font-title text-xl text-text">La tua mappa è vuota</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-text-muted">Salva i posti che scopri: qui li ritrovi tutti, e gli amici vedono dove ti piace andare.</p>
          <Link href="/importa" className="mt-3 inline-flex min-h-11 items-center rounded-pill bg-brand px-5 text-sm font-display font-semibold text-white">Salva il primo posto</Link>
        </section>
      )}

      {(!senzaGusto || mieiPosti.length === 0) && cardGusto}

      {invitoAnno && (
        <Link href="/profilo/anno" data-testid="profilo-anno" className="mb-6 flex min-h-14 items-center gap-3 rounded-card bg-brand px-4 py-3 text-white shadow-card active:opacity-90">
          <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent" />
          <span className="min-w-0 flex-1">
            <span className="block font-display text-[15px] font-semibold">Il tuo {annoDa()} a tavola</span>
            <span className="block truncate text-xs text-white/70">La mappa dei posti dove sei stato, da condividere</span>
          </span>
          <ChevronRight aria-hidden size={16} className="shrink-0 text-white/80" />
        </Link>
      )}

      {/* Le mie cose: ogni funzione del profilo a un tocco, con il suo numero. */}
      <section aria-labelledby="mie-cose-titolo" data-testid="profilo-mie-cose" className="mb-6">
        <h2 id="mie-cose-titolo" className="mb-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Le mie cose</h2>
        <div className={GRIGLIA_CLASS}>
          {/* Le raccolte si guardano nei Salvati, dove sono già copertine (revisore 1/11: era un doppione).
              Rinomina, unisci ed elimina restano in "Impostazioni" → "Gestisci le raccolte". */}
          {/* Con almeno una raccolta le copertine stanno già in cima (2/12): la tessera resta solo per crearne la prima. */}
          {raccolteCount === 0 && (
          <Link href={"/profilo?raccolta=nuova"} data-testid="tessera-raccolte" className={TILE_CLASS}>
            <TileBody icon={<FolderHeart {...icon} />} label="Raccolte" count={raccolteCount} sub="Per occasione" invito="Crea la prima" />
          </Link>
          )}
          <Link href="/profilo/diario" data-testid="profilo-diario" className={TILE_CLASS}>
            <TileBody icon={<BookOpen {...icon} />} label="Diario" count={doneCount} sub="Posti provati" invito="Segna il primo posto" />
          </Link>
          {ranks ? (
            <a href="#classifica" data-testid="tessera-classifica" className={TILE_CLASS}>
              <TileBody icon={<Trophy {...icon} />} label="Classifica" count={classificaRows.length} sub="La tua top" invito="Vota il primo posto" />
            </a>
          ) : (
            <a href="#ricerche" data-testid="tessera-ricerche" className={TILE_CLASS}>
              <TileBody icon={<History {...icon} />} label="Ricerche" sub="Da rifare" />
            </a>
          )}
          {chiediOn && (
            <Link href="/chiedi" data-testid="profilo-chiedi" className={TILE_CLASS}>
              <TileBody icon={<MessageSquareText {...icon} />} label="Chiedi" count={domandeAmici.length} sub={risposteAmici === 1 ? "1 risposta" : `${risposteAmici} risposte`} invito="Agli amici" />
            </Link>
          )}
          {/* "Importa" non è più nella barra in basso: si raggiunge da qui. */}
          <Link href="/importa" data-testid="profilo-importa" className={TILE_CLASS}>
            <TileBody icon={<Download {...icon} />} label="Importa" sub="Link e file" />
          </Link>
          {/* La carta del gusto non è più una tessera: sta in "Il tuo gusto" sotto i numeri ("Condividi"). */}
        </div>
      </section>

      {/* Raccolte e classifica: pannelli chiusi (non si vedono). Le raccolte si aprono da "Gestisci le
          raccolte" in Impostazioni, da /profilo#raccolte o da "Nuova" nei Salvati; la classifica dalla sua tessera. */}
      <ProfiloSezione id="raccolte" pannello aperta={nuovaRaccolta} icon={<FolderHeart {...icon} />} title="Le tue raccolte" hint="Per occasione o per viaggio">
        <ProfiloRaccolte userId={user.id} initialRows={raccoltaRows} privateIniziali={raccoltePrivate} />
      </ProfiloSezione>
      {ranks ? (
        <ProfiloSezione id="classifica" pannello icon={<Trophy {...icon} />} title="La tua classifica" hint="I posti dove sei stato, dal preferito">
          <ProfiloClassifica userId={user.id} initialRows={classificaRows} />
        </ProfiloSezione>
      ) : (
        // Senza classifica la tessera "Ricerche" porta qui (e in Impostazioni non c'è la riga doppia).
        <ProfiloSezione id="ricerche" pannello icon={<History {...icon} />} title="Le tue ricerche" hint="Da rifare con un tocco">
          <ProfiloRicerche />
        </ProfiloSezione>
      )}

      {/* Promemoria che compaiono solo quando servono. */}
      <BookingReminder />
      <VisitPrompt userId={user.id} candidates={visitCandidates} withDate={diaryWithDate} casa={casa} />

      {/* Impostazioni: tutto il resto, chiuso. Ogni riga si apre al tocco; i link "#…" da altre
          pagine (es. #cosa-so-di-te, #profilo-pubblico) aprono sia "Impostazioni" sia la riga. */}
      <div className="mt-2 overflow-hidden rounded-card border border-border bg-white">
        <ProfiloSezione id="altro" testId="profilo-altro" icon={<Settings {...icon} />} title="Impostazioni" hint="Gusti, raccolte, inviti, account">
          <div className="-mx-4 -mb-4">
            <Link href="/me" data-testid="profilo-gusti-link" className={row}>
              <SlidersHorizontal {...icon} aria-hidden className="shrink-0 text-brand" />
              <span className="min-w-0 flex-1">
                <span className="block font-sans text-[15px] font-medium text-text">I tuoi gusti</span>
                <span className="block truncate text-xs text-text-muted">Mappa del gusto e preferenze</span>
              </span>
              <ChevronRight aria-hidden size={16} className="text-text-muted" />
            </Link>
            {/* Gestione delle raccolte (rinomina, unisci, elimina, nuova): apre il pannello "Le tue raccolte". */}
            <a href="#raccolte" data-testid="profilo-gestisci-raccolte" className={row}>
              <FolderHeart {...icon} aria-hidden className="shrink-0 text-brand" />
              <span className="min-w-0 flex-1">
                <span className="block font-sans text-[15px] font-medium text-text">Gestisci le raccolte</span>
                <span className="block truncate text-xs text-text-muted">Rinomina, unisci, elimina</span>
              </span>
              <ChevronRight aria-hidden size={16} className="text-text-muted" />
            </a>
            {/* Prenotazioni (revisore 2/11): la tessera in "Le mie cose" c'è solo quando ce n'è una; qui sempre. */}
            <Link href="/prenotazioni" data-testid="profilo-prenotazioni-link" className={row}>
              <CalendarCheck {...icon} aria-hidden className="shrink-0 text-brand" />
              <span className="min-w-0 flex-1">
                <span className="block font-sans text-[15px] font-medium text-text">Prenotazioni</span>
                <span className="block truncate text-xs text-text-muted">Le richieste fatte dalle schede</span>
              </span>
              <ChevronRight aria-hidden size={16} className="text-text-muted" />
            </Link>
            {/* Memoria dei gusti dell'assistente (piano 1.4): vedere e cancellare. */}
            <ProfiloSezione id="gusti" icon={<Sparkles {...icon} />} title="Cosa so di te" hint="I gusti che l’assistente ricorda">
              <ProfiloGusti userId={user.id} />
            </ProfiloSezione>
            {gems && (
              <div className="border-t border-border px-4 pb-3 [&>details]:mt-0">
                <ScopritoreRiga gemme={gems.gemme} provate={gems.provate} />
              </div>
            )}
            {postiFissi.length > 0 && (
              <ProfiloSezione id="posti-fissi" icon={<Repeat {...icon} />} title="I tuoi posti fissi" hint={`${postiFissi.length} ${postiFissi.length === 1 ? "posto dove torni" : "posti dove torni"}`}>
                <PostiFissi posti={postiFissi} handle={"stato" in social || !social.is_public ? null : social.handle} userId={user.id} />
              </ProfiloSezione>
            )}
            {reviews.length > 0 && (
              <ProfiloSezione id="recensioni" testId="profilo-recensioni" icon={<MessageSquareText {...icon} />} title="Le mie recensioni" hint={`${reviews.length} ${reviews.length === 1 ? "recensione" : "recensioni"}`}>
                <ul className="space-y-2">
                  {reviews.slice(0, REVIEWS_PREVIEW).map((review) => (
                    <ReviewItem key={review.id} review={review} />
                  ))}
                </ul>
                {reviews.length > REVIEWS_PREVIEW && (
                  <details className="group mt-2">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-1 rounded-pill border border-border text-sm font-display font-semibold text-brand [&::-webkit-details-marker]:hidden">
                      Vedi tutte le {reviews.length}
                      <ChevronDown aria-hidden size={16} className="transition-transform duration-150 group-open:rotate-180" />
                    </summary>
                    <ul className="mt-2 space-y-2">
                      {reviews.slice(REVIEWS_PREVIEW).map((review) => (
                        <ReviewItem key={review.id} review={review} />
                      ))}
                    </ul>
                  </details>
                )}
              </ProfiloSezione>
            )}
            {/* Invito (piano 9.1): il proprio link personale. */}
            <ProfiloSezione id="invita" icon={<Send {...icon} />} title="Invita un amico" hint="Il tuo link personale">
              <InvitaAmico userId={user.id} handle={"stato" in social ? null : social.handle} codice={codiceInvito} senzaNome={!("stato" in social) && !social.display_name?.trim()} privato={!("stato" in social) && !(social.is_public && social.handle)} />
            </ProfiloSezione>
            {/* Profilo pubblico: solo quando la parte social c'è davvero (niente righe "in arrivo", revisore 1/11). */}
            {!("stato" in social) && (
              <ProfiloSezione
                id="pubblico"
                icon={<Globe {...icon} />}
                title="Profilo pubblico"
                hint={social.is_public ? "Pubblico: gli amici ti trovano" : "Privato"}
              >
                <ProfiloSocial userId={user.id} initial={social} />
              </ProfiloSezione>
            )}
            {/* Persone nascoste (proposta 82, minore): solo se ce n'è almeno una. */}
            {nascosti.length > 0 && (
              <ProfiloSezione id="nascosti" testId="profilo-nascosti" icon={<EyeOff {...icon} />} title="Persone nascoste" hint={`${nascosti.length} ${nascosti.length === 1 ? "persona" : "persone"}`}>
                <PersoneNascoste iniziali={nascosti} />
              </ProfiloSezione>
            )}
            {ranks && (
              <ProfiloSezione id="ricerche" icon={<History {...icon} />} title="Le tue ricerche" hint="Da rifare con un tocco">
                <ProfiloRicerche />
              </ProfiloSezione>
            )}
            {/* Premium (piano 8b) non compare finché è solo "in arrivo" (revisore 1/11): la pagina /premium resta. */}
            {/* Lato ristoratori (piano 8). */}
            <Link href="/per-i-ristoratori" data-testid="profilo-ristoratori" className={row}>
              <Store {...icon} aria-hidden className="shrink-0 text-brand" />
              <span className="min-w-0 flex-1">
                <span className="block font-sans text-[15px] font-medium text-text">Hai un locale?</span>
                <span className="block truncate text-xs text-text-muted">Mapetite per i ristoratori</span>
              </span>
              <ChevronRight aria-hidden size={16} className="text-text-muted" />
            </Link>
            <div className="border-t border-border px-4 pb-4">
              {user.email && <p data-testid="profilo-email" className="truncate pt-3 text-xs text-text-muted">Accesso come {user.email}</p>}
              <ProfiloAccount loggedIn compatto />
            </div>
          </div>
        </ProfiloSezione>
      </div>
    </div>
    </div>
  );
}

function ReviewItem({ review }: { review: ReviewRow }) {
  return (
    <li className="rounded-card border border-border bg-white p-4 shadow-card">
      <p className="font-display font-semibold text-text">{review.places?.name ?? "Locale sconosciuto"}</p>
      <div className="mt-1">
        <Stars rating={review.rating} />
      </div>
      {review.comment && <p className="mt-1.5 text-sm text-text-muted">{review.comment}</p>}
    </li>
  );
}

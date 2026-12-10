import Link from "next/link";
import { Suspense } from "react";
import { optInServer } from "@/lib/beta-server";
import Form from "next/form";
import { SlidersHorizontal, Sparkles } from "lucide-react";
import LogoMark from "@/components/logo-mark";
import { cookies } from "next/headers";
import HomeIntro, { IntroAgain } from "@/components/home-intro";
import HomePerTe, { HomeClassifiche, HomePillole, InvitoGusto } from "@/components/home-per-te";
import { momentoDi } from "@/lib/home-proposte";
import { pulisciMappa, type MappaGusto } from "@/lib/mappa-gusto";
import { ZONE } from "@/lib/gusti";
import { getCategoryEmoji } from "@/lib/emoji";
import HomeSearchInput from "@/components/home-search-input";
import ProvaReel from "@/components/prova-reel";
import BookingReminder from "@/components/booking-reminder";
import DomandaSettimanale from "@/components/domanda-settimanale";
import { createClient, getUser } from "@/lib/supabase/server";
import { isWanted } from "@/lib/tags";
import HomeAmici from "@/components/home-amici";
import BetaRicorda from "@/components/beta-ricorda";
import HomeMappaPubblica from "@/components/home-mappa-pubblica";
import HomeScoperti from "@/components/home-scoperti";
import HomeVisti from "@/components/home-visti";
import DaParteRiepilogo from "@/components/da-parte-riepilogo";
import HomeRisposte, { type RisposteHome } from "@/components/home-risposte";
import { mieDomande } from "@/lib/chiedi-amici-server";
import { VISTO_COOKIE, primaConRisposteNuove, vistiDaCookie } from "@/lib/chiedi-amici";
import HomeAspettano from "@/components/home-aspettano";
import { CANDIDATI_ASPETTANO, scegliAspettano, type Aspetta, type RigaSalvato } from "@/lib/ti-aspettano";

type SavedRow = RigaSalvato;

// Salvati per la striscia "I tuoi posti": totale, "Da provare" (tag "Da provare") e le emoji degli
// ultimi. In sviluppo con E2E_FAKE_USER li legge dal cookie "e2e_profilo" del giro automatico, come il profilo.
async function savedSummary(supabase: Awaited<ReturnType<typeof createClient>>, userId: string | null): Promise<{ total: number; want: number; emoji: string[]; gid: string[]; aspettano: Aspetta[] }> {
  let rows: SavedRow[] = [];
  if (process.env.NODE_ENV === "development" && process.env.E2E_FAKE_USER) {
    const raw = (await cookies()).get("e2e_profilo")?.value;
    if (raw) {
      try { rows = JSON.parse(decodeURIComponent(raw)).saved ?? []; } catch { /* cookie non valido */ }
    }
  } else if (userId) {
    const { data } = await supabase.from("saved_places").select("created_at, tags, note, places(id, category, name, google_place_id, lat, lng, business_status)").eq("user_id", userId).order("created_at", { ascending: false });
    rows = (data ?? []) as unknown as SavedRow[];
  }
  // «Ti aspettano» (proposta 131): i verdetti dei Da provare più vecchi dalla cache place_synthesis, leggibile da tutti
  // (zero Google, zero AI).
  const candidati = scegliAspettano(rows, new Map(), CANDIDATI_ASPETTANO);
  let verdetti = new Map<string, string>();
  const gidDi = new Map(rows.map((r) => [r.places?.id, r.places?.google_place_id]));
  const gids = candidati.map((a) => gidDi.get(a.id)).filter((g): g is string => !!g);
  if (gids.length > 0) {
    try {
      const { data: sint } = await supabase.from("place_synthesis").select("place_id, verdict").in("place_id", gids);
      verdetti = new Map((sint ?? []).map((x: { place_id: string; verdict: string | null }) => [x.place_id, x.verdict?.trim() ?? ""]).filter(([, v]) => v) as [string, string][]);
    } catch { /* senza verdetti restano nota e data */ }
  }
  const emoji = [...new Set(rows.map((r) => getCategoryEmoji(r.places?.category ?? null, r.places?.name ?? null)))].slice(0, 3);
  // "Da provare" conta anche i salvati senza stato, come Salvati e Profilo (revisore 2/11).
  return { total: rows.length, want: rows.filter((r) => isWanted(r.tags)).length, emoji, gid: rows.map((r) => r.places?.google_place_id).filter((g): g is string => !!g), aspettano: scegliAspettano(rows, verdetti, CANDIDATI_ASPETTANO) };
}

// Nome, città e mappa del gusto per il saluto e le proposte. Senza colonne o senza profilo: niente.
type Profilo = { nome: string | null; citta: string | null; gusto: MappaGusto | null; iniziato: boolean; privata?: { handle: string; nome: string } | null };
async function profilo(supabase: Awaited<ReturnType<typeof createClient>>, userId: string | null): Promise<Profilo> {
  const zonaNota = (z: string) => ZONE.some((x) => x.nome === z);
  if (process.env.NODE_ENV === "development" && process.env.E2E_FAKE_USER) {
    const raw = (await cookies()).get("e2e_gusto")?.value;
    try {
      const g = raw ? JSON.parse(decodeURIComponent(raw)) : null;
      return { nome: g?.nome ?? null, citta: g?.city ?? null, gusto: g ? pulisciMappa(g, zonaNota) : null, iniziato: Boolean(g), privata: g?.privata ? { handle: g.privata.handle ?? "", nome: g.privata.nome ?? "" } : null };
    } catch { return { nome: null, citta: null, gusto: null, iniziato: false }; }
  }
  if (!userId) return { nome: null, citta: null, gusto: null, iniziato: false };
  // Mappa privata? (colonne della parte social, lette a parte e in parallelo: senza la migrazione 20261015_social
  // nessun invito).
  const [{ data, error }, { data: soc, error: socErr }] = await Promise.all([
    supabase.from("profiles").select("display_name, city, gusto, onboarding_completed").eq("id", userId).maybeSingle(),
    supabase.from("profiles").select("handle, is_public").eq("id", userId).maybeSingle(),
  ]);
  if (error || !data) return { nome: null, citta: null, gusto: null, iniziato: false };
  const r = data as { display_name?: string | null; city?: string | null; gusto?: unknown; onboarding_completed?: boolean | null };
  const s = soc as { handle?: string | null; is_public?: boolean | null } | null;
  const privata = !socErr && s && !s.is_public ? { handle: s.handle ?? "", nome: r.display_name?.trim() ?? "" } : null;
  return { nome: r.display_name?.trim().split(/\s+/)[0] ?? null, citta: r.city ?? null, gusto: r.gusto ? pulisciMappa(r.gusto, zonaNota) : null, iniziato: Boolean(r.onboarding_completed) || Boolean(r.gusto), privata };
}

// Home (mockup A del 21/10, scelto da Lorenzo): saluto con l'ora e il nome, un campo "Cosa cerchi?",
// le ricerche recenti, "Per te" (proposte dalle ricerche e dalla mappa del gusto), i tuoi posti e le
// classifiche della città. Tutto porta a /mappa?q=…: nessuna chiamata a pagamento in home.
// <Form> di Next: con JS niente ricaricamento completo, e /mappa si precarica mentre si scrive.
export default async function Home({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  // Arrivo da "Elimina il mio account" (profilo): conferma che è andata.
  const sp = await searchParams;
  const accountEliminato = sp.account === "eliminato";
  // "Dai tuoi amici" (2/12, quarto revisore 8,6): accesa per tutti dal 5/12, dopo "prima la tua città"; ?beta=-amici-home la spegne.
  const amiciHome = optInServer("amici-home", sp.beta, (await cookies()).get("mapetite.beta")?.value, true);
  const supabase = await createClient();
  const { data } = await getUser();
  const loggedIn = !!data?.user;
  const userId = data?.user?.id ?? null;
  // Solo in sviluppo (giro automatico): l'utente finto conta come entrato, con salvati e gusti dai cookie.
  const utenteFinto = process.env.NODE_ENV === "development" && !!process.env.E2E_FAKE_USER && !(await cookies()).get("e2e_anonimo");
  // «Ti hanno risposto» (8/12): segue «Chiedi agli amici» (?beta=-chiedi la spegne anche qui).
  const chiedi = optInServer("chiedi", sp.beta, (await cookies()).get("mapetite.beta")?.value, true);
  // Nel giro le domande finte restano nella memoria del server tra un giro e l'altro: in sviluppo la card si legge
  // solo col cookie «e2e_home_risposte», così i controlli della home scritti prima non cambiano.
  const io = userId ?? (utenteFinto && (await cookies()).get("e2e_home_risposte") ? process.env.E2E_FAKE_USER! : null);
  const [saved, prof, risposte] = await Promise.all([savedSummary(supabase, userId), profilo(supabase, userId), chiedi && io ? risposteRecenti(io, new Date()) : Promise.resolve(null)]);
  const now = new Date();
  const ora = momentoDi(now);
  // Città: quella scelta al primo accesso, o quella della prima zona; Roma e Milano hanno le classifiche.
  const zonaCitta = prof.gusto?.zone[0] ? ZONE.find((z) => z.nome === prof.gusto!.zone[0])?.citta ?? null : null;
  // Senza città nel profilo la decide il telefono (posizione o ultima mappa): vedi useCitta.
  const cittaProfilo = prof.citta ?? zonaCitta;
  const parole = ora.domanda.split(" ");
  const enfasi = parole.pop();

  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-[#f6f7f7] px-4 pb-8 md:min-h-[calc(100dvh-3.5rem)]">
      {/* D3 (prova dell'8/11): l'intro solo a chi è nuovo davvero; chi ha già salvati o ha fatto il primo
          accesso non la rivede su un telefono nuovo ("Come funziona" in fondo la riapre). */}
      {!accountEliminato && <HomeIntro loggedIn={loggedIn} giaDentro={(loggedIn || utenteFinto) && (saved.total > 0 || prof.iniziato)} />}
      <div className="mx-auto w-full max-w-md">
        {accountEliminato && (
          <p role="status" data-testid="account-eliminato" className="mt-4 rounded-card border border-border bg-surface px-4 py-3 text-center text-sm text-text">
            <span className="block font-display font-semibold text-brand">Account eliminato</span>
            I tuoi dati sono stati cancellati. Grazie di aver provato Mapetite.
          </p>
        )}

        <header className="flex items-center justify-between pt-5">
          <span className="flex items-center gap-2">
            <LogoMark size={30} />
            <span className="font-display text-xl font-semibold tracking-tight text-brand">mapetite</span>
          </span>
          {loggedIn && (
            <Link href="/profilo" aria-label="Il tuo profilo" data-testid="home-avatar" className="flex h-11 w-11 items-center justify-center rounded-full bg-brand font-display text-base font-semibold text-white">
              {(prof.nome ?? data?.user?.email ?? "?").charAt(0).toUpperCase()}
            </Link>
          )}
        </header>

        {/* Prenotazioni (Lorenzo, 8/11: "gli ricordi con un banner"): in cima alla home, prima di tutto il
            resto, il tavolo di oggi o di domani; poi "Com'è andata?". Senza prenotazioni non occupa spazio. */}
        <div className="mt-4 empty:hidden">
          <BookingReminder />
        </div>

        <p data-testid="home-momento" className="mt-7 text-xs font-display font-semibold uppercase tracking-[0.16em] text-text-muted">
          {ora.etichetta}{cittaProfilo ? ` · ${cittaProfilo}` : ""}
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-newsreader)] text-[40px] font-medium leading-[1.05] tracking-tight text-text">
          {parole.join(" ")} <em className="text-brand">{enfasi}</em>{prof.nome ? `, ${prof.nome}` : ""}?
        </h1>

        <Form action="/mappa" className="mt-5 flex items-center gap-1.5 rounded-pill border border-border bg-white py-2 pl-4 pr-2 shadow-card">
          <Sparkles size={18} className="shrink-0 text-accent" aria-hidden />
          <HomeSearchInput />
          <Link
            href="/mappa?filtri=1"
            data-testid="home-filtri"
            aria-label="Cerca con i filtri"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-brand active:scale-95"
          >
            <SlidersHorizontal size={19} aria-hidden />
          </Link>
          <button type="submit" aria-label="Cerca" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-lg text-white active:scale-95">
            →
          </button>
        </Form>
        <HomePillole momento={ora.momento} weekend={ora.weekend} cittaProfilo={cittaProfilo} gusto={prof.gusto} />

        {/* Proposta 75: chi non ha l'account prova subito con un reel e vede il verdetto prima di registrarsi. */}
        {!loggedIn && !utenteFinto && <ProvaReel />}

        <div className="mt-4 empty:hidden">
          {/* Domanda settimanale (piano 7.6): una volta ogni 7 giorni, a chi è tornato almeno una volta. */}
          <DomandaSettimanale />
        </div>

        {/* «Ti hanno risposto» (8/12): le risposte a «Chiedi agli amici» arrivano anche qui, dove si decide. */}
        {risposte && risposte.length > 0 && <HomeRisposte domande={risposte} iniziale={primaConRisposteNuove(risposte, vistiDaCookie((await cookies()).get(VISTO_COOKIE)?.value))?.codice ?? null} />}

        <HomePerTe gusto={prof.gusto} cittaProfilo={cittaProfilo} momento={ora.momento} weekend={ora.weekend} />

        {/* «Li hai guardati» (proposta 127): i posti aperti e non salvati negli ultimi 7 giorni, dal telefono.
            Sotto «Per te»: arriva dopo il caricamento e così non sposta la parte alta della home. */}
        <HomeVisti userId={userId ?? (utenteFinto ? process.env.E2E_FAKE_USER! : null)} salvati={saved.gid} />
        {/* Sotto «Li hai guardati» (revisore 9/12: sopra spostava la card appena toccata). «Tienilo da parte» (proposta 129): senza account, i posti tenuti su questo telefono, con «Entra e tienili». */}
        {!loggedIn && !utenteFinto && <DaParteRiepilogo dove="home" />}

        {/* Blocco 2 "Scoperta" (Lorenzo 2/12): posti veri salvati da chi usa Mapetite, che tu non hai. Zero Google. */}
        <Suspense fallback={null}>
          <HomeScoperti userId={userId ?? (utenteFinto ? process.env.E2E_FAKE_USER! : null)} citta={cittaProfilo} gusto={prof.gusto} />
        </Suspense>

        {/* Revisore 8/12 notte: l'invito chiude le file di posti («Per te», «Li hai guardati», «Scoperti») senza separarle. */}
        <InvitoGusto gusto={prof.gusto} loggedIn={loggedIn} />

        <BetaRicorda flag="amici-home" />
        {amiciHome && (userId || utenteFinto) && (
          <Suspense fallback={null}>
            <HomeAmici userId={userId ?? process.env.E2E_FAKE_USER!} citta={cittaProfilo} />
          </Suspense>
        )}

        {/* «Ti aspettano» (proposta 131, 10/12): i tuoi Da provare veri, prima i più vecchi, sopra la striscia «I tuoi posti». */}
        <HomeAspettano posti={saved.aspettano} adesso={now.toISOString()} userId={userId ?? (utenteFinto ? process.env.E2E_FAKE_USER! : null)} />

        {saved.total > 0 && (
          <section data-testid="home-salvati" className="mt-6 flex flex-wrap items-center gap-3 rounded-card border border-border bg-white p-3 shadow-sm">
            <Link href="/mappa?vista=salvati" data-testid="home-salvati-tutti" className="flex min-h-12 min-w-0 flex-1 items-center gap-3 active:scale-[0.99]">
              <span aria-hidden className="flex shrink-0 -space-x-2">
                {saved.emoji.map((e) => (
                  <span key={e} className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-surface text-base">{e}</span>
                ))}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-display font-semibold text-text">I tuoi posti · {saved.total}</span>
                <span className="block truncate text-xs font-sans text-text-muted">
                  {saved.want > 0 ? `${saved.want} da provare` : saved.total === 1 ? "1 salvato" : `${saved.total} salvati`}
                </span>
              </span>
            </Link>
            {saved.want > 0 && (
              <Link href="/stasera" data-testid="home-salvati-stasera" className="flex min-h-11 shrink-0 items-center rounded-pill bg-accent px-3.5 text-sm font-display font-semibold text-white active:scale-95">
                Stasera?
              </Link>
            )}
            {/* Un invito alla volta (revisore 3/12): finché c'è "Fai la tua mappa del gusto" questo aspetta. */}
            {saved.total >= 3 && prof.privata && prof.gusto && prof.gusto.su.length > 0 && (userId || utenteFinto) && (
              <div className="basis-full">
                <HomeMappaPubblica userId={userId ?? process.env.E2E_FAKE_USER!} handle={prof.privata.handle} nome={prof.privata.nome} />
              </div>
            )}
          </section>
        )}

        <HomeClassifiche momento={ora.momento} weekend={ora.weekend} cittaProfilo={cittaProfilo} adesso={now.getTime()} gusto={prof.gusto} />

        <p className="mt-6 flex justify-center text-xs font-sans text-text-muted">
          <IntroAgain />
        </p>
      </div>
    </div>
  );
}

// La domanda di «Chiedi agli amici» con l'ultima risposta più recente, negli ultimi 7 giorni. Nessuna chiamata a
// Google: legge domande_amici e domande_risposte. Se qualcosa non va, la card semplicemente non c'è.
const RISPOSTE_GIORNI = 7;
// Tutte le candidate (max 10, la più recente prima): il telefono mostra la prima con risposte non ancora viste
// (revisore 8/12: con una sola candidata, una domanda già vista nascondeva quella con risposte nuove).
async function risposteRecenti(utente: string, now: Date): Promise<RisposteHome[]> {
  const dal = now.getTime() - RISPOSTE_GIORNI * 86_400_000;
  const domande = await mieDomande(utente, now).catch(() => []);
  return domande.filter((x) => x.risposte > 0 && x.ultima && Date.parse(x.ultima) >= dal)
    .sort((a, b) => Date.parse(b.ultima!) - Date.parse(a.ultima!)).slice(0, 10)
    .map((d) => ({ codice: d.codice, testo: d.testo, ultima: d.ultima!, nomi: d.nomi, persone: d.persone, risposte: d.risposte }));
}

import { testoSulGlutine } from "@/lib/glutine";
import { optInServer } from "@/lib/beta-server";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import Avatar from "@/components/avatar";
import AmiciIntanto from "./amici-intanto";
import { loadMySaved } from "@/lib/raccolte-server";
import { PostoCard } from "@/components/posto-persona";
import { gustiConPersone, loadRitorni, loadAmici, loadCreatorLists, loadFeed, loadMiePersone, loadMyGems, loadMySocial, loadScopritori, loadVerdetti, mieiTagPerPosto, mioInvito, myPlaceIds, viewerId } from "@/lib/social";
import NovitaAmici, { righeInNovita, trovaNovita } from "./novita";
import { RISPONDENTE_COOKIE, domandeDeiSeguiti, mieDomande } from "@/lib/chiedi-amici-server";
import { RISPONDENTE_RE } from "@/lib/chiedi-amici";
import DomandeSeguiti from "./domande-seguiti";
import PersoneSuggerite from "@/components/persone-suggerite";
import SalvaDaAmico from "@/components/salva-da-amico";
import ScopritoriAmici from "./scopritori-amici";
import { personName, profilePath } from "@/lib/handle";
import { groupActivity, isVisited, whenLabel } from "@/lib/social-view";
import { OPINION_LIKE } from "@/lib/tags";
import CiAndiamo from "@/components/ci-andiamo";
import CercaPersone from "./cerca-persone";
import AmicoRiga from "./amico";
import InvitoSospeso from "./invito-sospeso";
import SenzaInvitoSospeso from "./senza-invito-sospeso";
import CreatorListe from "./creator-liste";
import InvitaAmico from "@/components/invita-amico";
import HomeScoperti from "@/components/home-scoperti";
import { createClient } from "@/lib/supabase/server";
import { pulisciMappa, type MappaGusto } from "@/lib/mappa-gusto";
import { ZONE } from "@/lib/gusti";

// Città e mappa del gusto per gli Scoperti della pagina vuota (proposta 113), come in home: la città scelta o quella
// della prima zona. Nel giro automatico dal cookie e2e_gusto. Senza città niente sezione (non si indovina Roma).
async function cittaEGusto(userId: string): Promise<{ citta: string | null; gusto: MappaGusto | null }> {
  const zonaNota = (z: string) => ZONE.some((x) => x.nome === z);
  let city: string | null = null;
  let raw: unknown = null;
  if (process.env.NODE_ENV === "development" && process.env.E2E_FAKE_USER) {
    try { const g = JSON.parse(decodeURIComponent((await cookies()).get("e2e_gusto")?.value ?? "null")); city = g?.city ?? null; raw = g; } catch { /* niente */ }
  } else {
    const { data } = await (await createClient()).from("profiles").select("city, gusto").eq("id", userId).maybeSingle();
    city = (data as { city?: string | null } | null)?.city ?? null;
    raw = (data as { gusto?: unknown } | null)?.gusto ?? null;
  }
  const gusto = raw ? pulisciMappa(raw, zonaNota) : null;
  const zona = gusto?.zone[0] ? ZONE.find((z) => z.nome === gusto.zone[0])?.citta ?? null : null;
  return { citta: city ?? zona, gusto };
}

// Amici (piano 5.2): chi segui, cosa ha salvato o dove è stato, e la ricerca delle persone.
// Stile Places "People": riga di avatar in alto, poi attività con le card dei locali.

export const metadata: Metadata = { title: "Amici · Mapetite" };

export default async function AmiciPage({ searchParams }: { searchParams: Promise<{ beta?: string | string[] }> }) {
  // «Chiedi agli amici» (proposta 122): bocciata due volte il 7/12, terzo revisore 8,5 APPROVATA l'8/12 → accesa per
  // tutti; si spegne con ?beta=-chiedi.
  const chiedi = optInServer("chiedi", (await searchParams).beta, (await cookies()).get("mapetite.beta")?.value, true);
  const viewer = await viewerId();

  if (!viewer) {
    return (
      <div className="flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center gap-4 bg-[#f6f7f7] px-6 text-center" data-testid="amici-accedi">
        {/* Revisore 1/11 (terzo giro): icona a tratto teal al posto dell'emoji blu. */}
        <span aria-hidden data-testid="amici-icona" className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-brand"><Users size={30} strokeWidth={1.6} /></span>
        <p className="font-title text-2xl text-text">I posti dei tuoi amici</p>
        <p className="max-w-xs text-sm text-text-muted">Accedi per seguire gli amici e vedere dove sono stati e dove vogliono andare.</p>
        <div className="flex gap-2">
          <a href="/login?next=%2Famici" className="inline-flex min-h-11 items-center rounded-pill bg-brand px-5 text-sm font-display font-semibold text-white">Accedi</a>
          <a href="/signup?next=%2Famici" className="inline-flex min-h-11 items-center rounded-pill border border-border px-5 text-sm font-display font-semibold text-brand">Crea un account</a>
        </div>
      </div>
    );
  }

  const [feed, creators] = await Promise.all([loadFeed(viewer), loadCreatorLists(viewer)]);
  const seguo = feed.stato === "in-arrivo" ? [] : feed.seguiti.map((p) => p.id);
  // Amici (ci si segue a vicenda, 14/11): tutti con il foglio "Togli dagli amici"; quelli con il profilo privato
  // si vedono per nome, mai i posti. Chi segui senza essere amici resta un link al suo profilo.
  // "Potresti conoscere" (5/12): chi seguono le persone che segui, prima chi ha i tuoi gusti. Solo se segui qualcuno.
  // Revisore 5/12: letto insieme agli amici, non dopo.
  // «Novità» (5/12 notte): le persone si leggono sempre (anche chi non segue nessuno può avere nuovi seguaci), più i
  // miei tag per incrociare i posti degli amici con i miei Da provare e provati.
  // «Ti hanno risposto» (8/12): le risposte alle mie domande di «Chiedi agli amici» in cima a Novità (letta insieme).
  // «Giulia chiede» (proposta 126): le domande che chi segui ha fatto vedere ai seguaci.
  const [amici, persone, mieiTag, mieDomandeAmici, domandeSeguiti] = feed.stato === "in-arrivo"
    ? [[], [], {} as Record<string, string[]>, [], []]
    : await Promise.all([
      loadAmici(), loadMiePersone().then((x) => x ?? []),
      feed.attivita.length > 0 ? mieiTagPerPosto(viewer) : Promise.resolve({} as Record<string, string[]>),
      chiedi ? mieDomande(viewer).catch(() => []) : Promise.resolve([]),
      chiedi ? domandeDeiSeguiti(seguo, rispondenteValido((await cookies()).get(RISPONDENTE_COOKIE)?.value)).catch(() => []) : Promise.resolve([]),
    ]);
  const novita = feed.stato === "in-arrivo" ? [] : trovaNovita(persone, feed.attivita, mieiTag, new Date(), mieDomandeAmici);
  const giaInNovita = righeInNovita(novita);
  const attivitaFeed = feed.stato === "in-arrivo" ? [] : feed.attivita.filter((s) => !giaInNovita.has(`${s.user_id}|${s.place_id}`));
  const soloNovita = feed.stato !== "in-arrivo" && feed.attivita.length > 0 && attivitaFeed.length === 0;
  const suggeriti = feed.stato !== "in-arrivo" && feed.seguiti.length > 0 ? persone : [];
  const gustiPersone = await gustiConPersone(viewer, suggeriti.flatMap((p) => (p.gruppo === "suggerito" && p.id ? [p.id] : [])));
  const amiciIds = new Set(amici.map((a) => a.id));
  const soloSeguiti = feed.stato === "in-arrivo" ? [] : feed.seguiti.filter((p) => !amiciIds.has(p.id));
  // Senza nome non si accetta un invito (lo vedrà l'amico) né si ha il link: serve a "Diventa amico" e a InvitaAmico.
  const mioSocial = feed.stato === "in-arrivo" ? await loadMySocial(viewer) : feed.mio;
  const senzaNome = !!mioSocial && !("stato" in mioSocial) && !mioSocial.display_name?.trim();
  // Scopritori (5.6): null senza la migrazione 20261016_scopritori → la sezione non compare.
  // Miei posti (4/12, Salva in un tocco dal feed): "✓ Già tuo" al posto del tasto.
  // «Ci tornano» (proposta 134, 11/12): i posti dove chi segui è tornato 2 volte o più, prima di «Attività».
  const ritorni = seguo.length > 0 && feed.stato !== "in-arrivo" ? await loadRitorni(seguo, 8) : [];
  // Revisore 11/12: niente doppioni, un posto già in «Ci tornano» non si ripete in «Attività».
  const inRitorni = new Set(ritorni.map((r) => `${r.user_id}|${r.place_id}`));
  const attivitaSenzaRitorni = attivitaFeed.filter((s) => !inRitorni.has(`${s.user_id}|${s.place_id}`));
  const soloSopra = soloNovita || (attivitaFeed.length > 0 && attivitaSenzaRitorni.length === 0);
  const [scopritori, mieGemme, verdettiTutti, miei] = seguo.length > 0 && feed.stato !== "in-arrivo"
    ? await Promise.all([loadScopritori(seguo), loadMyGems(viewer), loadVerdetti([...feed.attivita, ...ritorni].map((s) => s.place_id)), feed.attivita.length + ritorni.length > 0 ? myPlaceIds(viewer) : Promise.resolve(new Set<string>())])
    : [null, null, {} as Record<string, string>, new Set<string>()];
  // Proposta 91: con la riga "celiaco" accesa su questo telefono i verdetti che parlano di glutine non si mostrano.
  const verdetti: Record<string, string> = optInServer("celiaco", null, (await cookies()).get("mapetite.beta")?.value) ? Object.fromEntries(Object.entries(verdettiTutti).map(([k, v]) => [k, testoSulGlutine(v)]).filter((e): e is [string, string] => e[1] != null)) : verdettiTutti;
  const hasCreators = creators.some((c) => c.places.length > 0);
  // Nessun amico e nessuno seguito (revisore 14/11, quarto giro): lo stato vuoto è l'invito, non una frase.
  const vuota = feed.stato !== "in-arrivo" && feed.seguiti.length === 0 && amici.length === 0;
  const codiceInvito = vuota ? await mioInvito() : null;
  const scopertiVuota = vuota ? await cittaEGusto(viewer) : null;
  const privato = feed.stato !== "in-arrivo" && !feed.mio?.is_public;
  const creatorSection = (
    <div id="creator" className="scroll-mt-4">
      <CreatorListe creators={creators} viewer={viewer} seguo={seguo} />
    </div>
  );
  const chip = "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-pill border border-[#e1e5e5] bg-white px-4 text-sm font-sans font-medium text-brand active:scale-95";

  return (
    // Fondo carta come Salvati (revisore 1/11, terzo giro).
    <div className="min-h-[calc(100dvh-4rem)] bg-[#f6f7f7] md:min-h-[calc(100dvh-3.5rem)]">
    <div className="mx-auto max-w-2xl px-4 pb-10 pt-6" data-testid="amici">
      <h1 className="font-title text-3xl font-semibold text-text">Amici</h1>
      {/* Revisori 15/11: il sottotitolo dice quello che la pagina fa davvero (prima prometteva "chi ha gusti come i tuoi"). */}
      <p data-testid="amici-sottotitolo" className="mt-1 text-balance text-sm font-sans text-text-muted">Dove sono stati e dove vogliono andare i tuoi amici.</p>
      <InvitoSospeso senzaNome={senzaNome} />

      {feed.stato === "in-arrivo" ? (
        // Revisore 2/11: niente più "Gli amici arrivano presto" a tutta pagina: le cose vere che si fanno già.
        <AmiciIntanto userId={viewer} saved={await loadMySaved(viewer).catch(() => [])} codice={await mioInvito()} senzaNome={senzaNome} />
      ) : (
        <>
          {/* Trova persone: la ricerca per nome, come "Search by name" di Places. */}
          <div className="mt-4" id="trova">
            <CercaPersone viewerId={viewer} seguo={seguo} />
          </div>

          {/* Ingressi compatti: le altre cose della pagina, a un tocco. */}
          <nav aria-label="Scorciatoie" data-testid="amici-ingressi" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
            {/* «Chiedi agli amici» (proposta 122, 7/12): la domanda con un link, le risposte in una pagina sola.
                Con la pagina vuota sta dentro l'invito, a tutta larghezza (8/12): niente doppione. */}
            {chiedi && !vuota && (
              <Link href="/chiedi" data-testid="amici-chiedi" className={chip}>
                <span aria-hidden>💬</span> Chiedi agli amici
              </Link>
            )}
            {/* "La mappa degli amici" (5/12): tutti i loro posti su una mappa, come Mapstr. Solo se segui qualcuno. */}
            {feed.seguiti.length > 0 && (
              <Link href="/amici/mappa" data-testid="amici-mappa" className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-pill border border-brand bg-brand px-4 text-sm font-sans font-medium text-white active:scale-95">
                <span aria-hidden>🗺️</span> I loro posti sulla mappa
              </Link>
            )}
            <Link href="/gruppi" data-testid="amici-gruppi" className={chip}>
              <span aria-hidden>🍽️</span> Liste di gruppo
            </Link>
            {hasCreators && (
              <a href="#creator" data-testid="amici-vai-creator" className={chip}>
                <span aria-hidden>⭐</span> Creator da seguire
              </a>
            )}
            {/* Gli amici che non sono ancora su Mapetite: il link personale (sta nel profilo, si apre da solo).
                Con la pagina vuota l'invito è già sotto, a tutta larghezza: niente doppione. */}
            {!vuota && (
              <SenzaInvitoSospeso>
                <Link href="/profilo#invita" data-testid="amici-invita" className={chip}>
                  <span aria-hidden>💌</span> Invita un amico
                </Link>
              </SenzaInvitoSospeso>
            )}
          </nav>

          <DomandeSeguiti domande={domandeSeguiti} seguiti={feed.seguiti} />
          <NovitaAmici novita={novita} viewer={viewer} />

          {/* Senza nessuno da seguire, i creator sono il primo passo: vengono subito. */}
          {feed.seguiti.length === 0 && creatorSection}

          {amici.length + soloSeguiti.length > 0 && (
            <section className="mt-6" aria-labelledby="seguiti-titolo">
              {/* Revisore 14/11 (terzo giro): "Amici" quando lo sono (vi seguite a vicenda), non "Chi segui". */}
              <h2 id="seguiti-titolo" data-testid="seguiti-titolo" className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                {soloSeguiti.length === 0 ? "Amici" : amici.length === 0 ? "Chi segui" : "Amici e chi segui"} · {amici.length + soloSeguiti.length}
              </h2>
              <ul data-testid="seguiti" className="-mx-4 mt-2 flex gap-3 overflow-x-auto px-4 pb-1">
                {amici.map((a) => <AmicoRiga key={a.id} amico={a} />)}
                {soloSeguiti.map((p) => (
                  <li key={p.id} className="shrink-0">
                    <Link href={profilePath(p.handle)} className="flex w-16 flex-col items-center gap-1 text-center">
                      <Avatar person={p} size={52} />
                      <span className="w-full truncate text-[11px] font-display text-text">{personName(p)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {scopritori && <ScopritoriAmici amici={scopritori} mie={mieGemme} viewer={viewer} />}

          {/* «Ci tornano» (proposta 134): il posto fisso di un amico vale più di dieci reel. Una card per posto e
              persona, «＋ Salva» in un tocco come in Attività. Nessun ritorno: niente sezione. */}
          {ritorni.length > 0 && (
            <section className="mt-6" aria-labelledby="ci-tornano-titolo" data-testid="amici-ci-tornano">
              <h2 id="ci-tornano-titolo" className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Ci tornano</h2>
              <p className="mt-1 text-[13px] font-sans text-text-muted">I posti dove i tuoi amici tornano più volte.</p>
              <div className="-mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
                {ritorni.map((r) => {
                  const chi = personName(r).split(/\s+/)[0];
                  return (
                    <div key={`${r.user_id}-${r.place_id}`} data-testid="ci-tornano-card" className="flex w-[78%] max-w-[280px] shrink-0 snap-start flex-col">
                      <div className="relative flex-1">
                        <PostoCard spot={r} di={chi} ritorni={r.visite} verdict={verdetti[r.place_id] ?? null} pieno={miei.has(r.place_id) ? "pillola" : "tondo"} />
                        <SalvaDaAmico userId={viewer} placeId={r.place_id} nome={r.name} chi={chi} giaMio={miei.has(r.place_id)} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Revisore 15/11: con la pagina vuota sotto c'è solo l'invito, niente intestazione "Attività". */}
          <section className="mt-6" aria-labelledby={vuota ? undefined : "attivita-titolo"} aria-label={vuota ? "Invita un amico" : undefined}>
            {!vuota && !soloSopra && <h2 id="attivita-titolo" data-testid="attivita-titolo" className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Attività</h2>}
            {vuota ? (
              <SenzaInvitoSospeso>
                <div data-testid="amici-vuoto" className="mt-2">
                  <InvitaAmico userId={viewer} handle={feed.mio?.handle ?? null} codice={codiceInvito} senzaNome={senzaNome} vuoto chiedi={chiedi} />
                </div>
                {scopertiVuota && <HomeScoperti userId={viewer} citta={scopertiVuota.citta} gusto={scopertiVuota.gusto} inAmici />}
              </SenzaInvitoSospeso>
            ) : soloSopra ? null : feed.attivita.length === 0 ? (
              <p data-testid="amici-nessuna-attivita" className="mt-2 rounded-card border border-[#e3e7e7] bg-white p-5 text-center text-sm font-sans text-text-muted">
                {feed.seguiti.length === 0 ? "I tuoi amici hanno il profilo privato: i loro posti non si vedono." : "Chi segui non ha ancora salvato posti. Torna più tardi."}
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {groupActivity(attivitaSenzaRitorni).map((group) => {
                  const first = group[0];
                  const name = personName(first);
                  const others = group.length - 1;
                  return (
                    <li key={`${first.user_id}-${first.created_at}`} data-testid="attivita" className="py-4">
                      <div className="flex items-start gap-3">
                        <Link href={profilePath(first.handle)} aria-label={`Profilo di ${name}`}>
                          <Avatar person={first} size={40} />
                        </Link>
                        <p className="min-w-0 flex-1 text-[15px] font-sans leading-snug text-text-muted">
                          <Link href={profilePath(first.handle)} className="font-display font-semibold text-text">{name}</Link>{" "}
                          {isVisited(first) ? "ha provato" : "ha salvato"}{" "}
                          <span className="font-display font-semibold text-text">{first.name}</span>
                          {others > 0 && <> e {others === 1 ? "un altro posto" : `altri ${others} posti`}</>}
                          <span className="block text-xs text-text-muted">{whenLabel(first.created_at)}</span>
                        </p>
                      </div>
                      <div className="-mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
                        {group.slice(0, 10).map((s) => (
                          <div key={s.place_id} data-testid="card-attivita-box" className="flex w-[78%] max-w-[280px] shrink-0 snap-start flex-col">
                            <div className="relative flex-1">
                              <PostoCard spot={s} verdict={verdetti[s.place_id] ?? null} pieno={miei.has(s.place_id) ? "pillola" : "tondo"} />
                              <SalvaDaAmico userId={viewer} placeId={s.place_id} nome={s.name} chi={name.split(/\s+/)[0]} giaMio={miei.has(s.place_id)} />
                            </div>
                            {/* Proposta 111: sotto la card, secondario rispetto a "＋ Salva". */}
                            <CiAndiamo placeId={s.place_id} nome={s.name} provato={isVisited(s)} piaciuto={!!s.tags?.includes(OPINION_LIKE)} />
                          </div>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* "Fatti trovare" (revisore 14/11, quarto giro): uscito dal primo accesso, qui un riquadro discreto. Il
              profilo si rende pubblico da /profilo, dove si vede prima cosa vedranno gli altri.
              Revisore 15/11: nello stato vuoto una cosa sola, "Manda il tuo link"; "Fatti trovare" quando c'è qualcuno. */}
          {privato && !vuota && (
            <section data-testid="amici-fatti-trovare" data-invito-mappa className="mt-6 flex items-center gap-3 rounded-card border border-[#e3e7e7] bg-white px-4 py-3">
              <span aria-hidden className="text-xl">🙋</span>
              <p className="min-w-0 flex-1 text-[13px] font-sans leading-snug text-text-muted">
                <span className="block font-display text-[14px] font-semibold text-text">Fatti trovare</span>
                Gli amici ti cercano per nome solo con il profilo pubblico.
              </p>
              <Link href="/profilo#profilo-pubblico" data-testid="amici-rendi-pubblico" className="inline-flex min-h-11 shrink-0 items-center px-1 font-display text-sm font-semibold text-brand">
                Rendi pubblico
              </Link>
            </section>
          )}

          <PersoneSuggerite persone={suggeriti} viewer={viewer} gusti={gustiPersone} returnPath="/amici" titolo="piccolo" max={8} />

          {feed.seguiti.length > 0 && creatorSection}
        </>
      )}
    </div>
    </div>
  );
}

// Il telefono che ha già risposto a una domanda (cookie casuale di «Chiedi agli amici», mai legato a una persona).
function rispondenteValido(v: string | undefined): string | null {
  return v && RISPONDENTE_RE.test(v) ? v : null;
}

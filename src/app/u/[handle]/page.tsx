import type { Metadata } from "next";
import Link from "next/link";
import { MapPin } from "lucide-react";
import Avatar from "@/components/avatar";
import SeguiButton from "@/components/segui-button";
import CondividiLink from "@/components/condividi-link";
import InvitoMapetite from "@/components/invito-mapetite";
import ProfiloMappa from "@/components/profilo-mappa";
import ProfiloIndietro from "@/components/profilo-indietro";
import SocialInArrivo from "@/components/social-in-arrivo";
import ProfiloPosti from "@/components/profilo-posti";
import { OPINION_DISLIKE } from "@/lib/tags";
import CiTorna from "@/components/ci-torna";
import { MAX_POSTI_PROFILO, loadProfilePage, loadRitorni, loadScopritori, loadVerdetti, myPlaceIds, myTagsFor } from "@/lib/social";
import NoiDue from "@/components/noi-due";
import IdeeRegalo from "@/components/idee-regalo";
import { ScopritoreBadge } from "@/components/scopritore";
import { personName, profileMapPath, profilePath } from "@/lib/handle";
import { contaStati, gustiInComune, likedPlaces, mapSpots, noiDue, plural, publicCollections, recentVisited, topTypes } from "@/lib/social-view";
import { categoryLabel } from "@/lib/category-label";
import { tipoPlurale } from "@/lib/scaffali-salvati";
import { publicCollectionPath } from "@/lib/raccolte";
import { loadPublicRanks } from "@/lib/classifica-server";
import { topByCity } from "@/lib/classifica";
import { cityFromAddress } from "@/lib/city";
import CreatorBadge from "@/components/creator-badge";

// Profilo pubblico di una persona (piano 5.1): si apre anche senza account (link condiviso).
// Solo se la persona ha scelto di renderlo pubblico; mai note private, mai gusti dichiarati.

type Props = { params: Promise<{ handle: string }> };

// "bar, forni e pizzerie"
const elenco = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const data = await loadProfilePage(handle);
  if (data.stato !== "ok") return { title: "Profilo · Mapetite" };
  const name = personName(data.profile);
  const conti = contaStati(data.places, data.profile, MAX_POSTI_PROFILO);
  const description = `${name} su Mapetite: ${plural(conti.provati, "posto provato", "posti provati")}, ${plural(conti.daProvare, "da provare", "da provare")}${data.profile.city ? ` a ${data.profile.city}` : ""}.`;
  return {
    title: `${name} (@${data.profile.handle}) · Mapetite`,
    description,
    openGraph: { title: `${name} su Mapetite`, description, locale: "it_IT", type: "profile", siteName: "Mapetite" },
  };
}

// Chi guarda con l'accesso (arriva da Amici) ha la freccia Indietro; chi apre il link da fuori vede il marchio.
function TopBar({ indietro = false }: { indietro?: boolean }) {
  return (
    <div className="flex min-h-11 items-center justify-between px-4 pt-3">
      {indietro ? (
        <ProfiloIndietro />
      ) : (
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-pill bg-brand px-3 py-1.5 font-display text-xs font-semibold text-white"
        >
          <span aria-hidden className="h-2 w-2 rounded-full bg-accent" />
          Mapetite
        </Link>
      )}
    </div>
  );
}

export default async function ProfiloPubblicoPage({ params }: Props) {
  const { handle } = await params;
  const data = await loadProfilePage(handle);

  if (data.stato === "in-arrivo") {
    return (
      <main className="mx-auto min-h-dvh max-w-md bg-bg pb-10" data-testid="profilo-pubblico-in-arrivo">
        <TopBar />
        <div className="px-4 pt-6">
          <SocialInArrivo titolo="I profili pubblici arrivano presto" />
        </div>
      </main>
    );
  }

  if (data.stato === "non-trovato") {
    return (
      <main className="mx-auto min-h-dvh max-w-md bg-bg pb-10" data-testid="profilo-non-trovato">
        <TopBar />
        <section className="mx-4 mt-6 rounded-card border border-border bg-surface p-6 text-center">
          <p aria-hidden className="text-4xl">🔒</p>
          <p className="mt-2 font-display text-lg font-semibold text-brand">Profilo non disponibile</p>
          <p className="mx-auto mt-1 max-w-xs text-sm font-sans text-text-muted">
            Questo profilo non esiste oppure è privato. Chiedi a chi te l&apos;ha mandato di renderlo pubblico dal suo profilo.
          </p>
        </section>
        <InvitoMapetite returnPath="/amici" />
      </main>
    );
  }

  const { profile, places, iFollow, isMe, viewer, creator } = data;
  const name = personName(profile);
  const path = profilePath(profile.handle);
  const spots = mapSpots(places);
  const collections = publicCollections(places);
  // 14/11: "I suoi preferiti", "Raccolte", "I suoi posti" (pillole Tutti / Provati / Da provare / In comune). Tutto dalle righe
  // già pubbliche (niente note, niente "Non fa per me", niente data della visita: resta privata).
  const recent = recentVisited(places);
  const want = places.filter((p) => !p.tags?.includes("Già visitato")); // salvato e non ancora visitato = da provare
  // Classifica (piano 4.3): i primi 3 di ogni città aprono "Gli è piaciuto"; nascosta senza la migrazione.
  // Scopritori (5.6): badge "💎 Scopritore" solo se ha gemme e la migrazione è applicata.
  const [ranks, scopritori, mine, ritorni] = await Promise.all([
    loadPublicRanks(profile.id),
    loadScopritori([profile.id]),
    viewer && !isMe ? myPlaceIds(viewer) : Promise.resolve(new Set<string>()),
    loadRitorni([profile.id], 5), // «Ci torna» (proposta 134)
  ]);
  // "Voi due" (proposta 110): solo per chi guarda con l'accesso il profilo di un altro, dai tag dei miei salvati in comune.
  const inComune = places.filter((p) => mine.has(p.place_id)).map((p) => p.place_id);
  const mieiTag = viewer && !isMe && inComune.length > 0 ? await myTagsFor(viewer, inComune) : {};
  const insieme = inComune.length > 0 ? noiDue(places, mieiTag) : [];
  // "Gusti in comune" (proposta 109): solo da 5 posti salvati tutti e due in su.
  const comune = gustiInComune(places, mieiTag);
  // "Un regalo per Giulia" (proposta 107): i suoi "da provare" più vecchi, tolti quelli già in "Tu e Giulia". Solo per chi
  // guarda con l'accesso il profilo di un altro; l'ordine si decide qui, le date non vanno al telefono.
  const inNoiDue = new Set(insieme.map((p) => p.place_id));
  // Revisore 5/12: solo per chi segui (non per un creator o uno sconosciuto) e mai sui posti che hai segnato "Non fa per me".
  const regali = viewer && !isMe && iFollow ? [...want].filter((p) => !inNoiDue.has(p.place_id) && !mieiTag[p.place_id]?.includes(OPINION_DISLIKE)).sort((a, b) => a.created_at.localeCompare(b.created_at)).slice(0, 3) : [];
  const scopritore = scopritori?.find((s) => s.id === profile.id && s.gemme > 0) ?? null;
  // Posizione in classifica PER CITTÀ (1, 2, 3): il numero sulla card c'è solo se viene da qui.
  const perCitta = ranks
    ? topByCity(recent.flatMap((p) => (ranks.has(p.place_id) ? [{ ...p, city: cityFromAddress(p.address), score: ranks.get(p.place_id)! }] : [])), 3)
    : [];
  const posizioni: Record<string, number> = Object.fromEntries(perCitta.flatMap(([, list]) => list.map((p, i) => [p.place_id, i + 1] as const)));
  const liked = likedPlaces(places, perCitta.flatMap(([, list]) => list.map((p) => p.place_id)));
  const tipi = topTypes(places, (c) => categoryLabel(c));
  // Verdetto Mapetite sulle righe (come le card degli amici): chi apre il link capisce perché andarci.
  const verdetti = await loadVerdetti([...liked, ...recent, ...want].map((p) => p.place_id));
  // Al telefono solo questi campi: niente date (il giorno in cui un posto è segnato "provato" dice quando
  // la persona ci è stata), niente id o nome di chi l'ha salvato. L'ordine resta quello deciso qui.
  const posto = (p: (typeof places)[number]) => ({ place_id: p.place_id, name: p.name, category: p.category, address: p.address, lat: p.lat, lng: p.lng, tags: (p.tags ?? []).filter((t) => t !== OPINION_DISLIKE) }); // anche se la vista lo togliesse già (revisore 8/11)
  const conti = contaStati(places, profile, MAX_POSTI_PROFILO);
  const stats = [
    { label: "provati", value: conti.provati, id: "visitati" },
    { label: "da provare", value: conti.daProvare, id: "da-provare" },
    { label: profile.seguaci === 1 ? "seguace" : "seguaci", value: profile.seguaci, id: "seguaci" },
    { label: profile.seguiti === 1 ? "seguito" : "seguiti", value: profile.seguiti, id: "seguiti" },
  ];

  return (
    <main className="mx-auto min-h-dvh max-w-md bg-bg pb-10" data-testid="profilo-pubblico">
      <TopBar indietro={!!viewer && !isMe} />

      <header className="px-4 pt-3">
        <div className="flex items-center gap-4">
          <Avatar person={profile} size={72} />
          <div className="min-w-0">
            <h1 className="truncate font-title text-2xl font-semibold leading-tight text-text">{name}</h1>
            <p className="truncate text-sm font-sans text-text-muted">@{profile.handle}</p>
            {(creator || scopritore) && (
              <p className="mt-1 flex flex-wrap gap-1.5">
                {creator && <CreatorBadge tipo={creator.tipo} />}
                {scopritore && <ScopritoreBadge gemme={scopritore.gemme} provate={scopritore.gemme_provate} />}
              </p>
            )}
            {profile.city && (
              <p className="mt-0.5 flex items-center gap-1 text-sm font-sans text-text-muted">
                <MapPin size={14} aria-hidden className="shrink-0 text-brand" />
                <span className="truncate">{profile.city}</span>
              </p>
            )}
          </div>
        </div>
        {profile.bio && <p data-testid="profilo-bio" className="mt-3 text-[15px] font-sans leading-relaxed text-text">{profile.bio}</p>}

        {/* Revisore 14/11: i numeri in una riga di testo (prima 4 caselle), poi i tipi che salva di più. */}
        <p data-testid="profilo-numeri" className="mt-3 flex flex-wrap items-baseline gap-x-1.5 text-[14px] leading-5 font-sans text-text-muted">
          {stats.map((s, i) => (
            <span key={s.id} data-testid={`numero-${s.id}`} className="whitespace-nowrap">
              <span className="font-semibold text-text">{s.value}</span> {s.label}
              {i < stats.length - 1 && <span aria-hidden className="ml-1.5">·</span>}
            </span>
          ))}
        </p>
        {tipi.length > 0 && (
          <p data-testid="profilo-tipi" className="mt-1 text-[14px] font-sans text-text-muted">
            Salva soprattutto <span className="text-text">{elenco(tipi.slice(0, 3).map((t) => tipoPlurale(t.tipo).toLowerCase()))}</span>
          </p>
        )}

        {comune && (
          <p data-testid="profilo-gusti-comune" className="mt-2 flex items-center gap-1.5 text-[14px] font-sans text-text-muted">
            <span aria-hidden>🤝</span>
            <span>
              <span className="font-semibold text-brand">{comune.posti} posti in comune</span>
              {comune.piaciuti > 0 && <> · {comune.piaciuti === 1 ? "1 piaciuto" : `${comune.piaciuti} piaciuti`} a entrambi</>}
            </span>
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {isMe ? (
            <Link href="/profilo#profilo-pubblico" className="inline-flex min-h-11 items-center rounded-pill border border-border bg-white px-5 text-sm font-display font-semibold text-brand">
              Modifica profilo
            </Link>
          ) : (
            <SeguiButton viewerId={viewer} targetId={profile.id} targetName={name} initialFollowing={iFollow} returnPath={path} />
          )}
          <CondividiLink
            path={path}
            cosa="profilo"
            title={`${name} su Mapetite`}
            text={isMe ? "Ecco i miei posti preferiti su Mapetite" : `I posti di ${name} su Mapetite`}
            testId="condividi-profilo"
          />
        </div>
        {/* Revisore 14/11: la mappa è l'immagine del profilo, subito sotto Segui (prima stava in fondo). */}
        <ProfiloMappa spots={spots.map((s) => ({ lat: s.lat, lng: s.lng, visited: s.visited }))} href={profileMapPath(profile.handle)} name={name} />
      </header>

      <NoiDue nome={name.split(/\s+/)[0]} posti={insieme.map((p) => ({ place_id: p.place_id, name: p.name, category: p.category, address: p.address, lat: p.lat, lng: p.lng, motivo: p.motivo }))} />

      <CiTorna nome={name.split(/\s+/)[0]} isMe={isMe} posti={ritorni.map((r) => ({ place_id: r.place_id, name: r.name, category: r.category, address: r.address, visite: r.visite }))} />

      {places.length === 0 ? (
        <p data-testid="profilo-vuoto" className="mx-4 mt-6 rounded-card border border-border bg-surface p-5 text-center text-sm font-sans text-text-muted">
          {name} non ha ancora posti pubblici sulla mappa.
        </p>
      ) : (
        <ProfiloPosti
          isMe={isMe}
          viewer={viewer}
          all={places.map(posto)}
          liked={liked.map(posto)}
          recent={recent.map(posto)}
          want={want.map(posto)}
          mine={places.flatMap((p) => (mine.has(p.place_id) ? [p.place_id] : []))} // solo quelli in comune: gli altri salvati di chi guarda non lasciano il server
          verdetti={verdetti}
          posizioni={posizioni}
          raccolte={collections.map((c) => ({ ...c, href: publicCollectionPath(profile.handle, c.name) }))}
        />
      )}

      {/* Revisore 5/12: dopo i suoi posti, il profilo si apre sulla persona. */}
      <IdeeRegalo nome={name.split(/\s+/)[0]} posti={regali.map((p) => ({ place_id: p.place_id, name: p.name, category: p.category, address: p.address }))} />

      {!viewer && <InvitoMapetite returnPath={path} />}
    </main>
  );
}

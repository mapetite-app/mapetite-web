import { cache } from "react";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import { isValidHandle } from "@/lib/handle";
import { OPINION_DISLIKE, OPINION_LIKE } from "@/lib/tags";

// Parte social (piano 5.1–5.4): letture lato server per /u/<handle>, /amici, la scheda pubblica
// del locale e le impostazioni del profilo.
// Si legge SOLO dalle viste pubbliche (profili_pubblici, salvati_pubblici: mai la nota privata)
// e dai propri follow. Se la migrazione 20261015_social.sql non è ancora applicata (viste,
// tabella o colonne mancanti) ogni lettura restituisce "in-arrivo": la pagina lo dice con
// garbo invece di rompersi.

export type PublicProfile = {
  id: string;
  handle: string;
  display_name: string | null;
  bio: string | null;
  city: string | null;
  visitati: number;
  da_provare: number;
  seguaci: number;
  seguiti: number;
};

export type PublicSaved = {
  user_id: string;
  handle: string;
  display_name: string | null;
  place_id: string;
  tags: string[] | null;
  created_at: string;
  name: string;
  category: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  visite?: number; // proposta 134: solo da loadRitorni (2+ e con «Mostra i posti dove torno» acceso), altrimenti assente
};

export type MySocial = {
  handle: string | null;
  display_name: string | null;
  bio: string | null;
  city: string | null;
  is_public: boolean;
};

export type InArrivo = { stato: "in-arrivo" };

// Creator e critici (piano 5.6b): lo decide solo Mapetite (migrazione 20261016_creator.sql).
export type CreatorInfo = { id: string; tipo: string | null };

// Righe pubbliche lette per un profilo (anche contaStati in social-view lo sa: oltre, valgono i contatori).
export const MAX_POSTI_PROFILO = 300;
const PROFILE_COLUMNS = "id, handle, display_name, bio, city, visitati, da_provare, seguaci, seguiti";
const SAVED_COLUMNS = "user_id, handle, display_name, place_id, tags, created_at, name, category, address, lat, lng";

// ── Test automatico ──────────────────────────────────────────────────────────
// Solo in sviluppo con E2E_FAKE_USER: dati finti dal cookie "e2e_social" (scritto da
// scripts/e2e/giro.mjs), perché il test non può simulare le letture del server. Senza cookie
// la parte social risulta "in arrivo" (nessuna lettura verso Supabase durante il giro).
// In produzione NODE_ENV è sempre "production" e questo ramo non si attiva.
type FakeSocial = {
  inArrivo?: boolean;
  profili?: PublicProfile[];
  salvati?: PublicSaved[];
  seguo?: string[];
  seguaci?: number; // quanti seguono chi guarda (solo i conteggi del proprio profilo)
  miei?: string[]; // UUID dei locali salvati da chi guarda ("In comune", "Salva anche tu")
  mio?: MySocial;
  creator?: CreatorInfo[];
  scopritori?: ScopritoreRow[]; // assente = migrazione 20261016_scopritori non applicata
  verdetti?: Record<string, string>; // UUID del locale → verdetto Mapetite
  amici?: Amico[]; // amici reciproci (miei_amici), anche con il profilo privato
  invito?: string; // il mio codice d'invito (mio_invito)
  anteprime?: Record<string, { nome: string | null; handle: string | null; amico?: boolean }>; // codice → chi invita
  persone?: PersonaMia[]; // righe di mie_persone (seguaci, seguiti, suggeriti)
  mieiTag?: Record<string, string[]>; // UUID del locale → miei tag ("Noi due")
};
const dev = () => process.env.NODE_ENV === "development" && !!process.env.E2E_FAKE_USER;

async function fake(): Promise<FakeSocial | "in-arrivo" | null> {
  if (!dev()) return null;
  const raw = (await cookies()).get("e2e_social")?.value;
  if (!raw) return "in-arrivo";
  try {
    const data = JSON.parse(decodeURIComponent(raw)) as FakeSocial;
    return data.inArrivo ? "in-arrivo" : data;
  } catch {
    return "in-arrivo";
  }
}

// Chi sta guardando (null = nessun accesso). In sviluppo con E2E_FAKE_USER l'utente finto,
// o nessuno con il cookie "e2e_anonimo", come in /stasera e /locali.
export const viewerId = cache(async (): Promise<string | null> => {
  if (dev()) return (await cookies()).get("e2e_anonimo") ? null : process.env.E2E_FAKE_USER!;
  const { data } = await getUser();
  return data?.user?.id ?? null;
});

function logMissing(where: string, error: { code?: string; message: string }) {
  console.error(`[social] ${where}: ${error.code ?? ""} ${error.message} (migrazione 20261015_social non applicata?)`);
}

// Id di chi segue l'utente (solo i propri follow, RLS).
export async function followedIds(userId: string): Promise<string[] | InArrivo> {
  const f = await fake();
  if (f === "in-arrivo") return { stato: "in-arrivo" };
  if (f) return f.seguo ?? [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("follows").select("followed_id").eq("follower_id", userId);
  if (error) {
    logMissing("follows", error);
    return { stato: "in-arrivo" };
  }
  return (data ?? []).map((r) => r.followed_id as string);
}

// UUID dei locali salvati da chi guarda (solo i propri, RLS): "In comune" e "Salva anche tu" sul
// profilo di un altro. Se la lettura fallisce si torna a un insieme vuoto (nessun "In comune").
export async function myPlaceIds(userId: string): Promise<Set<string>> {
  const f = await fake();
  if (f === "in-arrivo") return new Set();
  if (f) return new Set(f.miei ?? []);
  const supabase = await createClient();
  const { data, error } = await supabase.from("saved_places").select("place_id").eq("user_id", userId).limit(2000);
  if (error) {
    console.error(`[social] miei salvati: ${error.code ?? ""} ${error.message}`);
    return new Set();
  }
  return new Set((data ?? []).map((r) => r.place_id as string));
}

// Tag dei miei salvati tra i locali dati (solo i propri, RLS): "Noi due" sul profilo di un amico (proposta 110).
export async function myTagsFor(userId: string, placeIds: string[]): Promise<Record<string, string[]>> {
  if (placeIds.length === 0) return {};
  const f = await fake();
  if (f === "in-arrivo") return {};
  if (f) return Object.fromEntries(Object.entries(f.mieiTag ?? {}).filter(([k]) => placeIds.includes(k)));
  const supabase = await createClient();
  const { data, error } = await supabase.from("saved_places").select("place_id, tags").eq("user_id", userId).in("place_id", placeIds.slice(0, MAX_POSTI_PROFILO));
  if (error) {
    console.error(`[social] miei tag: ${error.code ?? ""} ${error.message}`);
    return {};
  }
  return Object.fromEntries((data ?? []).map((r) => [r.place_id as string, (r.tags as string[] | null) ?? []]));
}

// ── Profilo pubblico /u/<handle> ─────────────────────────────────────────────
export type ProfilePage =
  | InArrivo
  | { stato: "non-trovato" }
  | { stato: "ok"; profile: PublicProfile; places: PublicSaved[]; iFollow: boolean; isMe: boolean; viewer: string | null; creator: CreatorInfo | null };

export const loadProfilePage = cache(async (rawHandle: string): Promise<ProfilePage> => {
  const handle = decodeURIComponent(rawHandle).toLowerCase();
  if (!isValidHandle(handle)) return { stato: "non-trovato" };
  const viewer = await viewerId();
  const f = await fake();
  if (f === "in-arrivo") return { stato: "in-arrivo" };

  let profile: PublicProfile | null;
  let places: PublicSaved[];
  if (f) {
    profile = (f.profili ?? []).find((p) => p.handle === handle) ?? null;
    places = profile ? (f.salvati ?? []).filter((s) => s.user_id === profile!.id) : [];
  } else {
    const supabase = await createClient();
    const { data, error } = await supabase.from("profili_pubblici").select(PROFILE_COLUMNS).eq("handle", handle).maybeSingle();
    if (error) {
      logMissing("profili_pubblici", error);
      return { stato: "in-arrivo" };
    }
    profile = (data as PublicProfile | null) ?? null;
    places = [];
    if (profile) {
      const { data: s, error: sErr } = await supabase
        .from("salvati_pubblici")
        .select(SAVED_COLUMNS)
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(MAX_POSTI_PROFILO);
      if (sErr) logMissing("salvati_pubblici", sErr);
      places = (s as PublicSaved[] | null) ?? [];
    }
  }
  if (!profile) return { stato: "non-trovato" };

  let iFollow = false;
  if (viewer && viewer !== profile.id) {
    const ids = await followedIds(viewer);
    iFollow = Array.isArray(ids) && ids.includes(profile.id);
  }
  const creator = (await loadCreators([profile.id]))[0] ?? null;
  return { stato: "ok", profile, places, iFollow, isMe: viewer === profile.id, viewer, creator };
});

// ── «Ci torna» (proposta 134, 11/12) ────────────────────────────────────────
// I posti dove queste persone sono tornate 2 volte o più, dalla vista pubblica (colonna visite della migrazione
// 20261211b_ci_torna: 0 se spento in Impostazioni, se non provato o se meno di 2). Prima chi ci è tornato di più,
// a parità il salvato più recente. Senza la migrazione la lettura fallisce e la sezione non c'è.
export type Ritorno = PublicSaved & { visite: number };
export async function loadRitorni(userIds: string[], max = 12): Promise<Ritorno[]> {
  if (userIds.length === 0) return [];
  const f = await fake();
  if (f === "in-arrivo") return [];
  // Revisore 11/12: a turno tra le persone (il primo posto di ognuna, poi il secondo…), così un amico con tanti posti
  // fissi non riempie da solo la fila.
  const ordina = (xs: Ritorno[]) => {
    xs.sort((a, b) => b.visite - a.visite || b.created_at.localeCompare(a.created_at));
    const giro = new Map<string, number>();
    return xs.map((x) => { const n = giro.get(x.user_id) ?? 0; giro.set(x.user_id, n + 1); return { x, n }; })
      .sort((a, b) => a.n - b.n).map(({ x }) => x).slice(0, max);
  };
  if (f) return ordina((f.salvati ?? []).filter((x): x is Ritorno => userIds.includes(x.user_id) && (x.visite ?? 0) >= 2).map((x) => ({ ...x })));
  const supabase = await createClient();
  const { data, error } = await supabase.from("salvati_pubblici").select(`${SAVED_COLUMNS}, visite`).in("user_id", userIds.slice(0, 100)).gte("visite", 2).order("visite", { ascending: false }).order("created_at", { ascending: false }).limit(max * 3);
  if (error) {
    console.error(`[social] ritorni: ${error.code ?? ""} ${error.message} (migrazione 20261211b_ci_torna non applicata?)`);
    return [];
  }
  return ordina(((data ?? []) as Ritorno[]).filter((x) => !(x.tags ?? []).includes(OPINION_DISLIKE)));
}

// ── Feed di /amici ───────────────────────────────────────────────────────────
export type FeedPage = InArrivo | { stato: "ok"; seguiti: PublicProfile[]; attivita: PublicSaved[]; mio: MySocial | null };

export async function loadFeed(userId: string): Promise<FeedPage> {
  const ids = await followedIds(userId);
  if (!Array.isArray(ids)) return ids;
  const mio = await loadMySocial(userId);
  const meState = "stato" in mio ? null : mio;
  if (ids.length === 0) return { stato: "ok", seguiti: [], attivita: [], mio: meState };

  const f = await fake();
  if (f && f !== "in-arrivo") {
    return {
      stato: "ok",
      seguiti: (f.profili ?? []).filter((p) => ids.includes(p.id)),
      attivita: (f.salvati ?? []).filter((s) => ids.includes(s.user_id)).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 60),
      mio: meState,
    };
  }
  const supabase = await createClient();
  const [{ data: profili, error: pErr }, { data: salvati, error: sErr }] = await Promise.all([
    supabase.from("profili_pubblici").select(PROFILE_COLUMNS).in("id", ids),
    supabase.from("salvati_pubblici").select(SAVED_COLUMNS).in("user_id", ids).order("created_at", { ascending: false }).limit(60),
  ]);
  if (pErr || sErr) {
    logMissing("feed", (pErr ?? sErr)!);
    return { stato: "in-arrivo" };
  }
  return { stato: "ok", seguiti: (profili as PublicProfile[]) ?? [], attivita: (salvati as PublicSaved[]) ?? [], mio: meState };
}

// "La mappa degli amici" (blocco 1 e 2, 5/12, come Mapstr): tutti i posti pubblici di chi segui con le coordinate,
// non solo gli ultimi 60 del feed. Solo salvati_pubblici (niente lucchetti, niente note): zero chiamate Google.
export const AMICI_MAPPA_MAX = 500;
const AMICI_MAPPA_AMICI = 50;
export async function loadAmiciMappa(userId: string): Promise<{ stato: "ok"; seguiti: PublicProfile[]; salvati: PublicSaved[] } | InArrivo> {
  const ids = await followedIds(userId);
  if (!Array.isArray(ids)) return ids;
  if (ids.length === 0) return { stato: "ok", seguiti: [], salvati: [] };
  const conPunto = (s: PublicSaved) => Number.isFinite(s.lat) && Number.isFinite(s.lng);
  const f = await fake();
  if (f && f !== "in-arrivo") {
    return {
      stato: "ok",
      seguiti: (f.profili ?? []).filter((p) => ids.includes(p.id)),
      salvati: (f.salvati ?? []).filter((s) => ids.includes(s.user_id) && conPunto(s)),
    };
  }
  const supabase = await createClient();
  const conPosizione = () => supabase.from("salvati_pubblici").select(SAVED_COLUMNS).not("lat", "is", null).not("lng", "is", null).order("created_at", { ascending: false });
  // Limite per amico (5/12 notte): con un tetto unico di 500 righe, un amico con 600 salvati nascondeva tutti gli altri.
  // Ognuno ha la sua parte dei 500 (almeno 10), una lettura per amico, fino a 50 amici: il totale resta entro 500.
  // Revisore 5/12 notte: una lettura fallita toglie solo quell'amico, non tutta la mappa.
  // Oltre 50 amici: i primi 50 nell'ordine di followedIds (non i più attivi); da rivedere quando gli utenti crescono.
  const scelti = ids.slice(0, AMICI_MAPPA_AMICI);
  const perAmico = Math.max(10, Math.ceil(AMICI_MAPPA_MAX / scelti.length));
  const [{ data: profili, error: pErr }, letture] = await Promise.all([
    supabase.from("profili_pubblici").select(PROFILE_COLUMNS).in("id", ids),
    Promise.all(scelti.map((id) => conPosizione().eq("user_id", id).limit(perAmico))),
  ]);
  const sErr = letture.every((l) => l.error) ? letture[0]?.error ?? null : null;
  for (const l of letture) if (l.error && !sErr) logMissing("mappa amici (un amico)", l.error);
  const salvati = letture
    .flatMap((l) => (l.data as PublicSaved[] | null) ?? [])
    .sort((x, y) => y.created_at.localeCompare(x.created_at));
  if (pErr || sErr) {
    logMissing("mappa amici", (pErr ?? sErr)!);
    return { stato: "in-arrivo" };
  }
  return { stato: "ok", seguiti: (profili as PublicProfile[]) ?? [], salvati: salvati.filter(conPunto) };
}

// Verdetto Mapetite dei posti del feed (UUID del locale → verdetto), come fa Places con la sua riga
// di descrizione. È un testo nostro (place_synthesis), mai un contenuto Google; se la lettura
// fallisce le card restano senza, come prima.
export async function loadVerdetti(placeIds: string[]): Promise<Record<string, string>> {
  const ids = [...new Set(placeIds)].slice(0, 60);
  if (ids.length === 0) return {};
  const f = await fake();
  if (f && f !== "in-arrivo") return Object.fromEntries(Object.entries(f.verdetti ?? {}).filter(([k]) => ids.includes(k)));
  if (f) return {};
  const supabase = await createClient();
  const { data: places, error } = await supabase.from("places").select("id, google_place_id").in("id", ids);
  if (error) { console.error("[amici] lettura places fallita:", error.message); return {}; }
  const byGoogle = new Map((places ?? []).flatMap((p) => (p.google_place_id ? [[p.google_place_id as string, p.id as string] as const] : [])));
  if (byGoogle.size === 0) return {};
  const { data: synth, error: sErr } = await supabase.from("place_synthesis").select("place_id, verdict").in("place_id", [...byGoogle.keys()]);
  if (sErr) { console.error("[amici] lettura place_synthesis fallita:", sErr.message); return {}; }
  const out: Record<string, string> = {};
  for (const r of synth ?? []) {
    const v = (r.verdict as string | null)?.trim();
    const id = byGoogle.get(r.place_id as string);
    if (v && id) out[id] = v;
  }
  return out;
}

// ── "N amici ci sono stati" nella scheda pubblica del locale ─────────────────
export type FriendsAtPlace = { visitati: PublicSaved[]; daProvare: PublicSaved[] };

export async function loadFriendsAtPlace(placeId: string): Promise<FriendsAtPlace | null> {
  const viewer = await viewerId();
  if (!viewer) return null;
  const ids = await followedIds(viewer);
  if (!Array.isArray(ids) || ids.length === 0) return null;
  let rows: PublicSaved[];
  const f = await fake();
  if (f && f !== "in-arrivo") {
    rows = (f.salvati ?? []).filter((s) => s.place_id === placeId && ids.includes(s.user_id));
  } else {
    const supabase = await createClient();
    const { data, error } = await supabase.from("salvati_pubblici").select(SAVED_COLUMNS).eq("place_id", placeId).in("user_id", ids).limit(50);
    if (error) {
      logMissing("salvati_pubblici", error);
      return null;
    }
    rows = (data as PublicSaved[]) ?? [];
  }
  const visitati = rows.filter((r) => r.tags?.includes("Già visitato"));
  const daProvare = rows.filter((r) => !r.tags?.includes("Già visitato") && r.tags?.includes("Da provare"));
  return visitati.length + daProvare.length > 0 ? { visitati, daProvare } : null;
}

// Stessa lettura dalla scheda della mappa (/api/places/amici), dove l'id può essere il Place ID
// Google di un risultato di ricerca: si cerca la riga in places (lettura pubblica) solo dopo aver
// visto che chi guarda è collegato e segue qualcuno, così chi non ha amici non costa nulla.
// Nel giro automatico (dati finti dal cookie) l'id si usa così com'è.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function loadFriendsAtAnyPlace(id: string): Promise<FriendsAtPlace | null> {
  const viewer = await viewerId();
  if (!viewer) return null;
  const ids = await followedIds(viewer);
  if (!Array.isArray(ids) || ids.length === 0) return null;
  if (UUID_RE.test(id) || (await fake())) return loadFriendsAtPlace(id);
  const supabase = await createClient();
  const { data, error } = await supabase.from("places").select("id").eq("google_place_id", id).limit(1).maybeSingle<{ id: string }>();
  if (error) console.error("[social] places per Place ID:", error.message);
  return data?.id ? loadFriendsAtPlace(data.id) : null;
}

// ── Impostazioni del proprio profilo pubblico (/profilo) ─────────────────────
export async function loadMySocial(userId: string): Promise<MySocial | InArrivo> {
  const f = await fake();
  if (f === "in-arrivo") return { stato: "in-arrivo" };
  if (f) return f.mio ?? { handle: null, display_name: null, bio: null, city: null, is_public: false };
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("handle, display_name, bio, city, is_public").eq("id", userId).maybeSingle();
  if (error) {
    logMissing("profiles", error);
    return { stato: "in-arrivo" };
  }
  const d = data as Partial<MySocial> | null;
  return { handle: d?.handle ?? null, display_name: d?.display_name ?? null, bio: d?.bio ?? null, city: d?.city ?? null, is_public: d?.is_public === true };
}

// Seguaci e seguiti di chi apre il proprio profilo (2/12, "il profilo dove raccolgo tutti i locali"): due conteggi
// sulla tabella follows (la regola follows_select_own lascia leggere i follow che riguardano chi guarda). Nei dati finti
// del giro: seguiti = "seguo", seguaci = "seguaci" del cookie. Senza la tabella: null, i due numeri non compaiono.
export async function loadMyFollowCounts(userId: string): Promise<{ seguaci: number; seguiti: number } | null> {
  const f = await fake();
  if (f === "in-arrivo") return null;
  if (f) return { seguaci: f.seguaci ?? 0, seguiti: (f.seguo ?? []).length };
  const supabase = await createClient();
  const [a, b] = await Promise.all([
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("followed_id", userId),
    supabase.from("follows").select("followed_id", { count: "exact", head: true }).eq("follower_id", userId),
  ]);
  if (a.error || b.error) {
    logMissing("follows (conteggi)", (a.error ?? b.error)!);
    return null;
  }
  return { seguaci: a.count ?? 0, seguiti: b.count ?? 0 };
}

// ── Creator e critici (piano 5.6b) ───────────────────────────────────────────
// Senza la migrazione 20261016_creator.sql (vista creator_pubblici mancante) nessuno è creator:
// niente badge, sezione nascosta. Mai un errore a schermo.
type CreatorRow = { id: string; handle: string; creator_tipo: string | null };

/** Creator tra gli id dati (o i primi, senza id). Lista vuota se la migrazione manca. */
export async function loadCreators(ids?: string[], limit = 12): Promise<CreatorInfo[]> {
  const f = await fake();
  if (f === "in-arrivo") return [];
  if (f) return (f.creator ?? []).filter((c) => !ids || ids.includes(c.id)).slice(0, limit);
  const supabase = await createClient();
  let q = supabase.from("creator_pubblici").select("id, handle, creator_tipo").limit(limit);
  if (ids) q = q.in("id", ids);
  const { data, error } = await q;
  if (error) {
    console.error(`[social] creator_pubblici: ${error.code ?? ""} ${error.message} (migrazione 20261016_creator non applicata?)`);
    return [];
  }
  return ((data as CreatorRow[] | null) ?? []).map((r) => ({ id: r.id, tipo: r.creator_tipo }));
}

export type CreatorList = { profile: PublicProfile; tipo: string | null; places: PublicSaved[] };

/** "Liste dei creator da seguire": profilo pubblico e posti pubblici di ogni creator (escluso chi guarda). */
export async function loadCreatorLists(viewer: string | null): Promise<CreatorList[]> {
  const creators = (await loadCreators()).filter((c) => c.id !== viewer);
  if (creators.length === 0) return [];
  const ids = creators.map((c) => c.id);
  let profili: PublicProfile[];
  let salvati: PublicSaved[];
  const f = await fake();
  if (f && f !== "in-arrivo") {
    profili = (f.profili ?? []).filter((p) => ids.includes(p.id));
    salvati = (f.salvati ?? []).filter((s) => ids.includes(s.user_id));
  } else {
    const supabase = await createClient();
    const [{ data: p, error: pErr }, { data: s, error: sErr }] = await Promise.all([
      supabase.from("profili_pubblici").select(PROFILE_COLUMNS).in("id", ids),
      supabase.from("salvati_pubblici").select(SAVED_COLUMNS).in("user_id", ids).order("created_at", { ascending: false }).limit(600),
    ]);
    if (pErr || sErr) {
      logMissing("creator", (pErr ?? sErr)!);
      return [];
    }
    profili = (p as PublicProfile[]) ?? [];
    salvati = (s as PublicSaved[]) ?? [];
  }
  return creators.flatMap((c) => {
    const profile = profili.find((p) => p.id === c.id);
    return profile ? [{ profile, tipo: c.tipo, places: salvati.filter((s) => s.user_id === c.id) }] : [];
  });
}

// ── Scopritori (piano 5.6) ───────────────────────────────────────────────────
// Due numeri per persona dalla vista scopritori_pubblici (solo profili pubblici). Senza la
// migrazione 20261016_scopritori la lettura fallisce e si restituisce null: classifica e badge
// semplicemente non compaiono.
export type ScopritoreRow = { id: string; handle: string; display_name: string | null; gemme: number; gemme_provate: number };

export async function loadScopritori(ids: string[]): Promise<ScopritoreRow[] | null> {
  const f = await fake();
  if (f === "in-arrivo") return null;
  if (f) return f.scopritori ? f.scopritori.filter((r) => ids.includes(r.id)) : null;
  if (ids.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("scopritori_pubblici").select("id, handle, display_name, gemme, gemme_provate").in("id", ids);
  if (error) {
    console.error(`[social] scopritori: ${error.code ?? ""} ${error.message} (migrazione 20261016_scopritori non applicata?)`);
    return null;
  }
  return (data as ScopritoreRow[]) ?? [];
}

// Le proprie gemme, anche con il profilo privato (lettura dei propri salvati, RLS).
// null = colonna places.poco_conosciuto assente (migrazione non applicata).
export async function loadMyGems(userId: string): Promise<{ gemme: number; provate: number } | null> {
  const f = await fake();
  if (f === "in-arrivo") return null;
  if (f) {
    if (!f.scopritori) return null;
    const me = f.scopritori.find((r) => r.id === userId);
    return { gemme: me?.gemme ?? 0, provate: me?.gemme_provate ?? 0 };
  }
  const supabase = await createClient();
  // Proposta 59: anche i posti delle raccolte col lucchetto non contano (come nella vista degli amici).
  const { data: prof } = await supabase.from("profiles").select("raccolte_private").eq("id", userId).maybeSingle();
  const privateRacc = ((prof as { raccolte_private?: string[] | null } | null)?.raccolte_private ?? []).filter(Boolean);
  const leggi = (conSuggerito: boolean) => supabase
    .from("saved_places")
    .select(conSuggerito ? "tags, suggerito, places!inner(poco_conosciuto)" : "tags, places!inner(poco_conosciuto)")
    .eq("user_id", userId)
    .eq("places.poco_conosciuto", true)
    // Proposta 59: come nella vista degli amici, i posti col lucchetto non contano (stessi numeri a confronto).
    .eq("solo_per_me", false);
  // 10/12: i posti suggeriti dal primo accesso (proposta 130) contano solo se provati, come nella vista
  // scopritori_pubblici (migrazione 20261210). Senza la colonna si legge come prima.
  let { data, error } = await leggi(true);
  if (error?.code === "42703" || error?.code === "PGRST204") ({ data, error } = await leggi(false));
  if (error) {
    console.error(`[social] mie gemme: ${error.code ?? ""} ${error.message} (migrazione 20261016_scopritori non applicata?)`);
    return null;
  }
  const rows = ((data ?? []) as unknown as { tags: string[] | null; suggerito?: boolean | null }[])
    .filter((r) => !(r.tags ?? []).some((t) => privateRacc.includes(t)))
    .filter((r) => !(r.suggerito && !r.tags?.includes("Già visitato")));
  return { gemme: rows.length, provate: rows.filter((r) => r.tags?.includes("Già visitato")).length };
}

// ── Inviti tra amici (migrazione 20261114c_inviti_sicuri) ─────────────────────
// Codice d'invito casuale e segreto di chi guarda ("i-" + 12 cifre). null se la funzione non c'è
// ancora: allora il link resta quello vecchio, che conta gli arrivi ma non rende amici.
export type Amico = { id: string; display_name: string | null; handle: string | null; is_public: boolean };

export async function mioInvito(): Promise<string | null> {
  const f = await fake();
  if (f === "in-arrivo") return null;
  if (f) return f.invito ?? null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("mio_invito");
  if (error) { console.error(`[social] mio_invito: ${error.code ?? ""} ${error.message}`); return null; }
  return typeof data === "string" ? data : null;
}

// Chi invita, per la pagina d'arrivo: il nome che si è scelto (ha mandato lui il link), il @nome solo se pubblico,
// e se chi guarda è già suo amico (migrazione 20261114f: "Siete già amici" invece di "Diventa amico").
export type AnteprimaInvito = { nome: string | null; handle: string | null; amico: boolean };
export async function anteprimaInvito(codice: string): Promise<AnteprimaInvito | null | "errore"> {
  const f = await fake();
  // Dato finto coerente: chi invita è "già amico" anche se sta tra gli amici del cookie (per nome).
  if (f && f !== "in-arrivo") { const a = f.anteprime?.[codice]; return a ? { ...a, amico: a.amico === true || (!!a.nome && (f.amici ?? []).some((x) => x.display_name === a.nome)) } : null; }
  if (f === "in-arrivo" && dev()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("anteprima_invito", { p_codice: codice });
  if (error) { console.error(`[social] anteprima_invito: ${error.code ?? ""} ${error.message}`); return "errore"; }
  const r = data as { nome?: string | null; handle?: string | null; amico?: boolean } | null;
  return r ? { nome: r.nome ?? null, handle: r.handle ?? null, amico: r.amico === true } : null;
}

// Gli amici (ci si segue a vicenda): per nome anche con il profilo privato, mai i loro posti.
export async function loadAmici(): Promise<Amico[]> {
  const f = await fake();
  if (f === "in-arrivo") return [];
  if (f) return f.amici ?? [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("miei_amici");
  if (error) { console.error(`[social] miei_amici: ${error.code ?? ""} ${error.message}`); return []; }
  return (data as Amico[] | null) ?? [];
}

// ── Seguaci, seguiti e "Persone che potresti conoscere" (/profilo/persone, Blocco 1 passo 3, 3/12) ──────────
// Una sola funzione nel database (mie_persone, migrazione 20261203_mie_persone): nome solo dei profili pubblici e
// degli amici; i privati arrivano senza id né nome e si contano soltanto. Senza la migrazione: null.
export type PersonaMia = {
  gruppo: "seguace" | "seguito" | "suggerito";
  id: string | null;
  handle: string | null;
  display_name: string | null;
  is_public: boolean;
  io_seguo: boolean;
  mi_segue: boolean;
  in_comune: number;
  tramite: string | null;
  quando: string | null;
};

export async function loadMiePersone(): Promise<PersonaMia[] | null> {
  const f = await fake();
  if (f === "in-arrivo") return null;
  if (f) return f.persone ?? [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("mie_persone");
  if (error) {
    console.error(`[social] mie_persone: ${error.code ?? ""} ${error.message} (migrazione 20261203_mie_persone non applicata?)`);
    return null;
  }
  return (data as PersonaMia[] | null) ?? [];
}

// "Persone che potresti conoscere" ordinate per gusto (5/12, sessione delle 14:05): per ogni suggerito quanti posti
// abbiamo salvato tutti e due e quanti sono piaciuti a entrambi, dai SOLI salvati pubblici (salvati_pubblici: niente
// lucchetti, niente note) e dai miei. Due letture in tutto, zero Google. Se una lettura fallisce: {} (ordine di prima).
export type GustoComune = { posti: number; piaciuti: number };
export async function gustiConPersone(viewer: string, ids: string[]): Promise<Record<string, GustoComune>> {
  if (ids.length === 0) return {};
  const f = await fake();
  if (f === "in-arrivo") return {};
  let loro: { user_id: string; place_id: string; tags: string[] | null }[];
  let mieiTag: Record<string, string[]>;
  if (f) {
    loro = (f.salvati ?? []).filter((s) => ids.includes(s.user_id));
    mieiTag = { ...Object.fromEntries((f.miei ?? []).map((id) => [id, [] as string[]])), ...(f.mieiTag ?? {}) };
  } else {
    const supabase = await createClient();
    const [a, b] = await Promise.all([
      supabase.from("salvati_pubblici").select("user_id, place_id, tags").in("user_id", ids.slice(0, 30)).limit(3000),
      supabase.from("saved_places").select("place_id, tags").eq("user_id", viewer).limit(2000),
    ]);
    if (a.error || b.error) {
      console.error(`[social] gusti dei suggeriti: ${(a.error ?? b.error)!.message}`);
      return {};
    }
    loro = (a.data as typeof loro | null) ?? [];
    mieiTag = Object.fromEntries((b.data ?? []).map((r) => [r.place_id as string, (r.tags as string[] | null) ?? []]));
  }
  const NO = OPINION_DISLIKE;
  const piace = (t: string[] | null | undefined) => !!t && t.includes("Già visitato") && t.includes(OPINION_LIKE) && !t.includes(NO);
  const out: Record<string, GustoComune> = {};
  for (const r of loro) {
    const miei = mieiTag[r.place_id];
    if (!miei || miei.includes(NO)) continue; // i loro 👎 non arrivano: la vista salvati_pubblici li toglie
    const g = (out[r.user_id] ??= { posti: 0, piaciuti: 0 });
    g.posti++;
    if (piace(r.tags) && piace(miei)) g.piaciuti++;
  }
  return out;
}

// I miei tag per posto (UUID del locale → tag), solo i miei salvati (RLS): «Novità» in Amici (5/12 notte) incrocia
// i posti degli amici con i miei Da provare e i miei provati. Se la lettura fallisce: {} (niente novità sui posti).
export async function mieiTagPerPosto(viewer: string): Promise<Record<string, string[]>> {
  const f = await fake();
  if (f === "in-arrivo") return {};
  if (f) return { ...Object.fromEntries((f.miei ?? []).map((id) => [id, [] as string[]])), ...(f.mieiTag ?? {}) };
  const supabase = await createClient();
  const { data, error } = await supabase.from("saved_places").select("place_id, tags").eq("user_id", viewer).limit(2000);
  if (error) {
    console.error(`[social] miei tag: ${error.code ?? ""} ${error.message}`);
    return {};
  }
  return Object.fromEntries((data ?? []).map((r) => [r.place_id as string, (r.tags as string[] | null) ?? []]));
}

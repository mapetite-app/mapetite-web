"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, Clock, Phone } from "lucide-react";
import { isOpenAt } from "@/lib/filter-options";
import { oraAlTocco, oreStasera, type OraStasera } from "@/lib/ore-stasera";
import { apertoInFesta, festaAlTocco, isGiornoFesta, oreFeste, type InfoFeste } from "@/lib/feste-orari";
import { telHref } from "@/lib/booking";
import { useInfoLocale } from "@/components/posto-locale";
import { festaDelMenu, pulisciMenuFeste } from "@/lib/menu-feste";
import { fraseProposta, propostaDelGiorno, pulisciProposta } from "@/lib/proposta-giorno";
import type { OpeningPeriods } from "@/lib/google-places";
import { createClient } from "@/lib/supabase/client";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { cityFromAddress } from "@/lib/city";
import { distanceLabel } from "@/lib/distance";
import { track } from "@/lib/track";
import { isStateTag, tagDisplay } from "@/lib/tags";
import { postoStasera } from "@/lib/serate";
import {
  STATE_DONE,
  STATE_WANT,
  citiesOf,
  collectionsOf,
  directionsUrl,
  matches,
  pickThree,
  inProgramma,
  oggiRoma,
  type Choices,
  type SavedSpot,
} from "@/lib/stasera";
import { verdettoSenzaGlutine } from "@/lib/glutine-schermo";

// Proposta 97: la data di oggi (ora di Roma). Per la demo `?oggi=2026-12-20`
// finge solo la data (le ore delle feste in pagina); gli orari restano quelli veri di Google, quindi un
// giorno fuori dai 7 coperti da Google resta "non ancora noto": mai un "aperto" inventato.
// In un giorno di festa le ore di oggi portano la data: seguono le regole delle feste come "Il 25 a pranzo".
const conData = (o: OraStasera, oggi: string): OraStasera => (isGiornoFesta(oggi) ? { ...o, data: oggi } : o);
function oggiDiProva(): string {
  let oggi = oggiRoma();
  try {
    const q = new URLSearchParams(window.location.search).get("oggi");
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) oggi = q;
  } catch { /* la data vera */ }
  return oggi;
}

// Proposta 84: letture degli orari Google al massimo per un tocco di "Proponimi" o "Altri 3".
const LETTURE_PER_TOCCO = 10;

type Geo = "idle" | "cerco" | "ok" | "negata" | "assente";
// Miniature sotto "Proponimi": una fila sola, al massimo tre più "+N" (revisore 2/11, sesto giro: due file
// finivano sotto la barra in basso).
const ANTEPRIMA_MAX = 3;
type Pos = { lat: number; lng: number };

// Lettura dei salvati come in /mappa (saved_places → places), più il verdetto già in cache
// (place_synthesis, per Google Place ID). Nessuna chiamata a Google o all'AI.
async function loadSaved(userId: string): Promise<{ spots: SavedSpot[]; verdicts: Record<string, string> }> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("saved_places")
    .select("tags, note, piano_al, places(id, name, category, address, lat, lng, google_place_id)")
    .eq("user_id", userId);
  if (error) throw error;
  const spots: SavedSpot[] = [];
  for (const row of data ?? []) {
    const p = row.places as unknown as {
      id: string; name: string; category: string | null; address: string | null;
      lat: number | null; lng: number | null; google_place_id: string | null;
    } | null;
    if (!p?.id || !p.name) continue;
    spots.push({
      id: p.id,
      name: p.name,
      category: p.category ?? null,
      address: p.address ?? null,
      lat: p.lat ?? null,
      lng: p.lng ?? null,
      googlePlaceId: p.google_place_id ?? null,
      tags: ((row.tags as string[] | null) ?? []).filter((t) => typeof t === "string"),
      note: (row.note as string | null)?.trim() || null,
      pianoAl: typeof row.piano_al === "string" ? row.piano_al : null,
    });
  }
  // Proposta 69: quali salvati hanno detto "stasera c'è posto" (solo locali verificati, parola del titolare).
  // Un di più: se la lettura fallisce (o mancano le colonne) nessuna pillola, il resto non cambia.
  // Letta in parallelo con i verdetti (minore del revisore, 19/11): una sola attesa invece di due.
  const leggiPosto = async () => {
    const ids = spots.map((s) => s.id);
    for (let i = 0; i < ids.length; i += 150) {
      const { data: ver, error: verErr } = await supabase
        .from("places")
        .select("id, verified_at, giorni_tranquilli, giorni_tranquilli_at")
        .in("id", ids.slice(i, i + 150))
        .not("verified_at", "is", null);
      if (verErr) { if (verErr.code !== "42703") console.error("[stasera] lettura locali verificati fallita:", verErr); return; }
      const conPosto = new Set((ver ?? []).filter((r) => postoStasera({ verificato: true, giorni: r.giorni_tranquilli, at: (r.giorni_tranquilli_at as string | null) ?? null })).map((r) => r.id as string));
      for (const s of spots) if (conPosto.has(s.id)) s.postoStasera = true;
    }
  };
  const verdicts: Record<string, string> = {};
  const leggiVerdetti = async () => {
    const googleIds = spots.map((s) => s.googlePlaceId).filter((g): g is string => !!g);
    if (googleIds.length === 0) return;
    // Il verdetto è un di più: se la lettura fallisce, le proposte restano senza.
    const { data: rows, error: synthError } = await supabase
      .from("place_synthesis")
      .select("place_id, verdict")
      .in("place_id", googleIds);
    if (synthError) console.error("[stasera] lettura place_synthesis fallita:", synthError);
    for (const r of rows ?? []) {
      const v = verdettoSenzaGlutine(r.verdict as string | null);
      if (v) verdicts[r.place_id as string] = v;
    }
  };
  await Promise.all([leggiPosto().catch((e) => console.error("[stasera] posto:", e)), leggiVerdetti().catch((e) => console.error("[stasera] verdetti:", e))]);
  return { spots, verdicts };
}

function Pill({ active, onClick, children, testId }: { active: boolean; onClick: () => void; children: React.ReactNode; testId?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      data-testid={testId}
      className={`min-h-12 rounded-pill px-5 text-[15px] font-medium transition-[transform,background-color] duration-150 active:scale-[0.97] ${
        active ? "bg-brand text-white" : "border border-[#e1e5e5] bg-white text-[#33373d]"
      }`}
    >
      {children}
    </button>
  );
}

// Proposta 84: con un'ora scelta, la card dice se a quell'ora è aperto (orari Google) o se non si sa.
// Proposta 97: in un giorno di festa "aperto" solo con gli orari delle feste detti a Google; se non ci sono,
// "non ancora noti" e il tasto Chiama (telefono letto da Google nella stessa lettura, mai salvato).
// aperto: undefined = orari non letti (errore o tetto): allora non si dice "non ancora noti" (revisore 29/11).
type Orario = { ora: OraStasera; aperto: boolean | null | undefined; tel?: string | null } | null;

// Proposta 97 con la 90: nel giorno di festa scelto, se il locale verificato ha detto il menu di quel giorno,
// "🎄 Menu delle feste 65 € · bevande incluse · dice il locale". Letto dalla stessa risposta della scheda
// (Supabase, nessuna chiamata Google); per gli altri locali non compare niente.
function MenuFesteRiga({ id, data }: { id: string; data: string }) {
  const info = useInfoLocale(id);
  const f = info?.verificato && info.feste ? pulisciMenuFeste(info.feste.prezzo, info.feste.bevande, info.feste.giorni, info.feste.gruppi, info.feste.at, info.feste.carta) : null;
  const m = festaDelMenu(f, data);
  if (!m) return null;
  return (
    <p data-testid="stasera-menu-feste" className="mt-1 flex items-start gap-1 text-[13px] text-text">
      <span aria-hidden className="inline-flex w-3.5 shrink-0 justify-center text-[12px] leading-5">🎄</span>
      <span className="min-w-0">
        <span className="whitespace-nowrap">Menu feste {m.prezzo}{"\u00a0"}€{"\u00a0"}·</span>{" "}
        <span className="whitespace-nowrap">bevande {m.bevande ? "incl." : "escluse"}</span>{" "}
        {/* Revisore 1/12: "anche alla carta" sulla riga di "dice il locale", così a 360 px non diventa una colonnina. */}
        <span className="block whitespace-nowrap text-text-muted">{m.carta && <><span data-testid="stasera-feste-carta" className="text-text">anche alla carta</span>{"\u00a0·\u00a0"}</>}dice il locale</span>
      </span>
    </p>
  );
}

// "Il martedì da noi" (PROPOSTE.md 101): se il locale verificato ha una proposta per il giorno dell'ora scelta (senza ora:
// oggi), "🍽️ Il martedì: pasta e vino, 18 € · dice il locale". Stessa risposta della scheda, nessuna chiamata Google.
// Mai nei giorni di festa: lì vale il menu delle feste.
// Minori della 101 (1/12): il giorno si guarda sull'ora scelta. Un'ora con la data è un giorno di festa (niente proposta);
// le altre ore sono di oggi, e "oggi" è la stessa data usata per le feste (anche con `?oggi=` della demo).
function giornoProposta(ora: OraStasera | undefined, oggi: string): number | null {
  if (ora?.data || isGiornoFesta(oggi)) return null;
  const d = new Date(`${oggi}T12:00:00Z`).getUTCDay();
  return Number.isNaN(d) ? null : d;
}
function PropostaRiga({ id, giorno }: { id: string; giorno: number }) {
  const info = useInfoLocale(id);
  const p = info?.verificato && info.proposta ? propostaDelGiorno(pulisciProposta(info.proposta.giorno, info.proposta.testo, info.proposta.prezzo, info.proposta.at), giorno) : null;
  if (!p) return null;
  return (
    <p data-testid="stasera-proposta-giorno" className="mt-1 flex items-start gap-1 text-[13px] text-text">
      <span aria-hidden className="inline-flex w-3.5 shrink-0 justify-center text-[12px] leading-5">🍽️</span>
      <span className="min-w-0">
        {fraseProposta(p)}
        <span className="block whitespace-nowrap text-text-muted">dice il locale</span>
      </span>
    </p>
  );
}

function SpotCard({ spot, verdict, pos, orario, tuttiIgnoti = false }: { spot: SavedSpot; verdict: string | null; pos: Pos | null; orario: Orario; tuttiIgnoti?: boolean }) {
  const festa = !!orario?.ora.data;
  const ignoto = festa && orario?.aperto === null;
  const emoji = getCategoryEmoji(spot.category, spot.name);
  const city = cityFromAddress(spot.address);
  const dist = pos && spot.lat != null && spot.lng != null ? distanceLabel(pos, { lat: spot.lat, lng: spot.lng }) : null;
  const where = [categoryLabel(spot.category), city, dist ? `a ${dist}` : null].filter(Boolean).join(" · ");
  const want = spot.tags.includes(STATE_WANT);
  const done = spot.tags.includes(STATE_DONE);
  const planned = !done && inProgramma(spot, oggiRoma());
  // Raccolte = tag scritti dall'utente: niente stati né "Com'era?" (👍/👎 non sono raccolte).
  const raccolte = spot.tags.filter((t) => !isStateTag(t) && t.trim());
  const mapHref = spot.lat != null && spot.lng != null ? `/mappa?salvato=${spot.id}` : "/mappa?vista=salvati";

  return (
    <li data-testid="stasera-proposta" data-id={spot.id} className="rounded-card border border-[#e3e7e7] bg-white p-4 text-text shadow-card">
      {/* Semplificare (18/10): nome e foto aprono il posto sulla mappa; sotto resta un solo pulsante, Percorso. */}
      <Link href={mapHref} data-testid="stasera-mappa" aria-label={`Apri ${spot.name} nella mappa`} className="flex items-start gap-3 active:opacity-80">
        <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-btn bg-accent-light text-3xl leading-none">
          {emoji}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-title text-lg font-semibold leading-snug text-brand">{spot.name}</h2>
          {where && <p className="mt-0.5 text-sm text-text-muted">{where}</p>}
          {orario?.aperto && (
            <p data-testid="stasera-orario" className="mt-1 flex items-start gap-1 text-[13px] font-semibold text-brand">
              <Clock aria-hidden size={14} className="mt-0.5 shrink-0" />
              <span className="min-w-0">
                {orario.ora.id === "adesso" ? "Aperto adesso" : `Aperto ${orario.ora.label.toLowerCase()}`}
                {festa && <span className="font-normal text-text-muted"> · orari delle feste di Google</span>}
              </span>
            </p>
          )}
          {ignoto && !tuttiIgnoti && (
            <p data-testid="stasera-festa-ignoto" className="mt-1 flex items-start gap-1 text-[13px] text-text-muted">
              <Clock aria-hidden size={14} className="mt-0.5 shrink-0" />
              Orari delle feste non noti
            </p>
          )}
          {festa && orario?.ora.data && <MenuFesteRiga id={spot.googlePlaceId ?? spot.id} data={orario.ora.data} />}
          {(() => { const g = giornoProposta(orario?.ora, oggiDiProva()); return g == null ? null : <PropostaRiga id={spot.googlePlaceId ?? spot.id} giorno={g} />; })()}
          {(planned || want || done) && (
            <span
              data-testid="stasera-stato"
              className={`mt-1.5 inline-block rounded-pill px-2.5 py-0.5 font-display text-xs font-semibold ${(planned || want) && !spot.postoStasera ? "bg-accent text-white" : "bg-surface text-text-muted"}`}
            >
              {/* Una sola pillola corallo per card (minore del revisore, 19/11): con "c'è posto" lo stato diventa tenue. */}
              {planned ? "📅 Avevi detto: ci vado" : want ? "📌 Da provare" : "✓ Ci sono stato"}
            </span>
          )}
          {spot.postoStasera && (
            <span data-testid="stasera-posto" className="mt-1.5 flex w-fit items-center gap-1 rounded-pill bg-accent-light px-2.5 py-0.5 font-display text-xs font-semibold text-accent">
              🌙 Stasera c&apos;è posto
              <span className="font-sans font-normal text-text-muted">· dice il locale</span>
            </span>
          )}
        </div>
        <ChevronRight aria-hidden size={20} className="mt-1 shrink-0 text-text-muted" />
      </Link>

      {spot.note && (
        <p data-testid="stasera-nota" className="mt-3 border-l-2 border-accent pl-3 text-[15px] italic text-text">
          “{spot.note}”
          <span className="mt-0.5 block text-xs not-italic text-text-muted">La tua nota</span>
        </p>
      )}

      {verdict && (
        <div data-testid="stasera-verdetto" className="mt-3 rounded-btn bg-surface px-3 py-2.5">
          <p className="font-display text-[11px] font-semibold uppercase tracking-wider text-brand">Il verdetto Mapetite</p>
          <p className="mt-0.5 text-sm text-text">{verdict}</p>
        </div>
      )}

      {raccolte.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {raccolte.map((t) => (
            <span key={t} className="rounded-pill bg-[#eef1f1] px-2.5 py-0.5 font-display text-xs font-medium text-[#33373d]">{tagDisplay(t)}</span>
          ))}
        </div>
      )}

      {/* Giorno di festa senza orari detti a Google: l'azione giusta è chiamare (tasto pieno), Percorso passa sotto. */}
      {/* Revisore 29/11 (4): Chiama e Percorso affiancati, card più bassa; Chiama resta l'azione piena. */}
      <div className="mt-4 flex gap-2">
        {ignoto && orario?.tel && (
          <a
            href={telHref(orario.tel)}
            data-testid="stasera-chiama"
            onClick={() => track("funzione", null, { nome: "feste_chiama" })}
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-pill bg-brand font-display text-sm font-semibold text-white active:scale-[0.98]"
          >
            <Phone size={15} aria-hidden /> Chiama
          </a>
        )}
        <a
          href={directionsUrl(spot)}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="stasera-percorso"
          onClick={() => track("percorso", { id: spot.id, lat: spot.lat ?? undefined, lng: spot.lng ?? undefined }, { fonte: "stasera" })}
          className={`flex min-h-11 flex-1 items-center justify-center rounded-pill font-display text-sm font-semibold active:scale-[0.98] ${ignoto && orario?.tel ? "border border-[#d6dcdc] bg-white text-brand" : "bg-brand text-white"}`}
        >
          Percorso
        </a>
      </div>
    </li>
  );
}

export default function StaseraView({ userId }: { userId: string }) {
  const [spots, setSpots] = useState<SavedSpot[] | null>(null);
  const [verdicts, setVerdicts] = useState<Record<string, string>>({});
  const [loadError, setLoadError] = useState(false);
  const [occasion, setOccasion] = useState<string | null>(null);
  const [onlyNew, setOnlyNew] = useState(true);
  const [wantNear, setWantNear] = useState(false);
  const [city, setCity] = useState<string | null>(null);
  const [pos, setPos] = useState<Pos | null>(null);
  const [geo, setGeo] = useState<Geo>("idle");
  const [proposals, setProposals] = useState<SavedSpot[] | null>(null);
  const [shown, setShown] = useState<Set<string>>(new Set());
  const [restarted, setRestarted] = useState(false);
  // Proposta 69: "🌙 Dove c'è posto" (solo se almeno un salvato lo ha detto oggi).
  const [soloPosto, setSoloPosto] = useState(false);
  // Proposta 84 "Fra 2 ore": ora scelta (null = qualsiasi). Gli orari Google si chiedono solo qui, al tocco
  // di "Proponimi"/"Altri 3", per al massimo 5 salvati, e restano in memoria finché la pagina è aperta.
  const [oraId, setOraId] = useState<string | null>(null);
  const [controllo, setControllo] = useState(false);
  const [orariKo, setOrariKo] = useState(false);
  // true = zero proposte perché le letture del tocco sono finite, non perché sono tutti chiusi.
  const [controllati, setControllati] = useState(false);
  const [orari, setOrari] = useState<Record<string, OpeningPeriods | null>>({});
  // Proposta 97: per i salvati già letti, i giorni di festa detti a Google e il telefono (solo in memoria).
  const [festeInfo, setFesteInfo] = useState<Record<string, InfoFeste>>({});

  const load = useCallback(() => {
    let alive = true;
    loadSaved(userId).then(
      (r) => { if (alive) { setSpots(r.spots); setVerdicts(r.verdicts); setLoadError(false); } },
      (e) => { console.error("[stasera] lettura salvati fallita:", e); if (alive) setLoadError(true); },
    );
    return () => { alive = false; };
  }, [userId]);
  useEffect(() => load(), [load]);

  const askPosition = useCallback(() => {
    if (!("geolocation" in navigator)) { setGeo("assente"); setWantNear(false); return; }
    setGeo("cerco");
    setWantNear(true);
    setCity(null);
    navigator.geolocation.getCurrentPosition(
      (p) => { setPos({ lat: p.coords.latitude, lng: p.coords.longitude }); setGeo("ok"); },
      (err) => { setGeo(err.code === err.PERMISSION_DENIED ? "negata" : "assente"); setWantNear(false); },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60 * 1000 },
    );
  }, []);

  // Se la posizione è già permessa, "Vicino a me" si accende da solo (nessuna richiesta a sorpresa).
  useEffect(() => {
    let alive = true;
    navigator.permissions?.query({ name: "geolocation" as PermissionName })
      .then((st) => { if (alive && st.state === "granted") askPosition(); })
      .catch(() => {});
    return () => { alive = false; };
  }, [askPosition]);

  const choices: Choices = useMemo(
    () => ({ occasion, onlyNew, near: wantNear && pos ? pos : null, city, soloPosto }),
    [occasion, onlyNew, wantNear, pos, city, soloPosto],
  );
  // Quanti salvati con posto stasera rispettano le altre scelte (la pillola c'è solo se almeno uno, o se è accesa).
  const nPosto = useMemo(() => (spots ?? []).filter((s) => s.postoStasera && matches(s, { ...choices, soloPosto: false })).length, [spots, choices]);
  const collections = useMemo(() => collectionsOf(spots ?? []), [spots]);
  const cities = useMemo(() => citiesOf(spots ?? []), [spots]);
  const matching = useMemo(() => (spots ?? []).filter((s) => matches(s, choices)), [spots, choices]);
  // Le ore si ricalcolano quando arrivano i salvati e a ogni ritorno alle scelte ("Cambia scelte"); quella
  // usata per le proposte si fissa al tocco (revisore 24/11: con la pagina aperta per ore "Adesso" restava vecchio).
  const ore = useMemo(() => {
    if (!spots) return [];
    const oggi = oggiDiProva();
    return [...oreStasera().map((o) => conData(o, oggi)), ...oreFeste(oggi)];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spots, proposals]);
  // Un'ora scelta che nel frattempo è passata (es. "Alle 13" alle 12:35) non vale più: niente ora nascosta.
  const oraValida = ore.some((o) => o.id === oraId) ? oraId : null;
  const [oraUsata, setOraUsata] = useState<OraStasera | null>(null);
  const ora = proposals ? oraUsata : null;
  // undefined = non ancora chiesto; null = orari non noti; true/false da Google.
  const apertoAlle = (s: SavedSpot, o: OraStasera, cache = orari, fc = festeInfo): boolean | null | undefined => {
    if (!s.googlePlaceId || !(s.googlePlaceId in cache)) return undefined;
    if (o.data) return apertoInFesta(fc[s.googlePlaceId], o.data, o.t.hour, o.t.minute);
    return isOpenAt(cache[s.googlePlaceId], o.t);
  };
  const chiuso = (s: SavedSpot) => !!ora && apertoAlle(s, ora) === false;
  const matchCount = matching.length;
  const apribili = ora ? matching.filter((s) => !chiuso(s)).length : matchCount;
  // Un tocco alla volta anche con due tocchi rapidissimi (lo stato "controllo" arriva solo al rendering dopo).
  const occupato = useRef(false);

  // Sceglie fino a 3 posti; con un'ora chiede a Google gli orari dei 5 candidati migliori non ancora noti e
  // tiene i primi 3 non chiusi (orari non noti = il posto resta). `budget` vale per tutto il tocco: al massimo
  // LETTURE_PER_TOCCO letture, anche quando "Altri 3" ricomincia il giro (revisore 24/11: si arrivava a 30).
  // Se gli orari non arrivano, si propone come prima. `cache` è una copia degli orari già noti.
  const scegli = async (skip: Set<string>, cache: Record<string, OpeningPeriods | null>, fc: Record<string, InfoFeste>, o: OraStasera | null, budget: { n: number }): Promise<{ picks: SavedSpot[]; ko: boolean; esaurito: boolean }> => {
    if (!spots) return { picks: [], ko: false, esaurito: false };
    if (!o) return { picks: pickThree(spots, choices, skip), ko: false, esaurito: false };
    let ko = false;
    // Aperti già confermati nel primo giro: nel secondo restano davanti, mai rimescolati via (revisore 25/11).
    let trovati: SavedSpot[] = [];
    for (let giro = 0; giro < 2; giro++) {
      const salta = new Set([...skip, ...trovati.map((s) => s.id), ...spots.filter((s) => apertoAlle(s, o, cache, fc) === false).map((s) => s.id)]);
      const cand = [...trovati, ...pickThree(spots, choices, salta, 5 - trovati.length)];
      const daChiedere = cand.map((s) => s.googlePlaceId).filter((g): g is string => !!g && !(g in cache)).slice(0, Math.max(0, budget.n));
      if (daChiedere.length > 0) {
        budget.n -= daChiedere.length;
        try {
          const r = await fetch("/api/stasera/orari", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: daChiedere }) });
          if (!r.ok) throw new Error(`orari ${r.status}`);
          const j = (await r.json()) as { orari?: Record<string, OpeningPeriods | null>; feste?: Record<string, InfoFeste> };
          for (const [g, f] of Object.entries(j.feste ?? {})) if (f && Array.isArray(f.speciali)) fc[g] = f;
          for (const g of daChiedere) {
            if (j.orari && g in j.orari) cache[g] = j.orari[g];
            else ko = true; // oltre il tetto del giorno: orari non noti, il posto resta
          }
        } catch (e) {
          console.error("[stasera] orari non disponibili:", e);
          ko = true;
        }
      }
      // Un posto mai controllato (letture del tocco finite) non si propone come se fosse aperto (revisore 24/11):
      // resta solo se gli orari non sono arrivati per un errore (ko) o se non ha un Place ID.
      const visto = (s: SavedSpot) => apertoAlle(s, o, cache, fc) !== undefined || !s.googlePlaceId || ko;
      // Prima gli aperti confermati, poi (solo con l'avviso) quelli senza orari; dentro ogni gruppo l'ordine del gusto.
      const buoni = cand.filter((s) => visto(s) && apertoAlle(s, o, cache, fc) !== false);
      const picks = [...buoni.filter((s) => apertoAlle(s, o, cache, fc) === true), ...buoni.filter((s) => apertoAlle(s, o, cache, fc) !== true)].slice(0, 3);
      // Zero proposte con salvati ancora da controllare (oltre a questi candidati): non è "tutti chiusi".
      const esaurito = picks.length === 0 && spots.some((s) => matches(s, choices) && !skip.has(s.id) && !visto(s));
      // Meno di 3 aperti e letture ancora disponibili: secondo giro sui prossimi salvati (revisore 25/11).
      // In un giorno di festa i "non ancora noti" non bastano a fermare il giro (revisore 29/11): si cerca ancora
      // finché ci sono meno di 3 aperti confermati da Google, sempre dentro il tetto di letture.
      const pieni = o.data ? picks.filter((s) => apertoAlle(s, o, cache, fc) === true).length >= 3 : picks.length >= 3;
      if (pieni || cand.length === trovati.length || ko || budget.n <= 0 || giro === 1) return { picks, ko, esaurito };
      trovati = picks;
    }
    return { picks: [], ko, esaurito: false };
  };

  // L'ora scelta, ricalcolata adesso; resta valida finché non è passata (es. "Alle 20" alle 20:10 vale "Adesso").
  // Un giorno di festa ormai passato o fuori dai 7 giorni coperti da Google vale "qualsiasi ora".
  const oraDelTocco = (id: string | null): OraStasera | null => {
    if (!id) return null;
    const oggi = oggiDiProva();
    if (id.startsWith("f")) return festaAlTocco(id, oggi);
    return conData(oraAlTocco(id), oggi);
  };

  const propose = async (id: string | null = oraValida) => {
    if (!spots || occupato.current) return;
    occupato.current = true;
    setControllo(true);
    const o = oraDelTocco(id);
    const cache = { ...orari };
    const fc = { ...festeInfo };
    const { picks, ko, esaurito } = await scegli(new Set(), cache, fc, o, { n: LETTURE_PER_TOCCO });
    setOrari(cache);
    setFesteInfo(fc);
    setControllati(esaurito);
    setOraUsata(o);
    setControllo(false);
    occupato.current = false;
    setProposals(picks);
    setShown(new Set(picks.map((p) => p.id)));
    setRestarted(false);
    setOrariKo(ko);
    window.scrollTo({ top: 0 });
  };

  const more = async () => {
    if (!spots || !proposals || occupato.current) return;
    occupato.current = true;
    setControllo(true);
    const o = oraUsata;
    const cache = { ...orari };
    const fc = { ...festeInfo };
    const budget = { n: LETTURE_PER_TOCCO };
    const primo = await scegli(shown, cache, fc, o, budget);
    let { picks, ko } = primo;
    let nextShown = new Set([...shown, ...picks.map((p) => p.id)]);
    let again = false;
    // Letture finite con salvati ancora da controllare: non si ricomincia il giro ("Altri 3" continua).
    if (picks.length === 0 && !primo.esaurito) {
      // Visti tutti: si ricomincia il giro, evitando di riproporre subito gli stessi.
      ({ picks, ko } = await scegli(new Set(proposals.map((p) => p.id)), cache, fc, o, budget));
      if (picks.length === 0) ({ picks, ko } = await scegli(new Set(), cache, fc, o, budget));
      nextShown = new Set(picks.map((p) => p.id));
      again = true;
    }
    setOrari(cache);
    setFesteInfo(fc);
    setControllati(primo.esaurito);
    setControllo(false);
    occupato.current = false;
    setProposals(picks);
    setShown(nextShown);
    setRestarted(again);
    setOrariKo(ko);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // "Alle 13" è il pranzo: il titolo non dice "per stasera".
  // "Adesso" di giorno: "per adesso" (revisore 24/11).
  const quando = ora?.id.startsWith("f") ? `per ${ora.riepilogo}` : ora?.id === "13" ? "per pranzo" : ora?.id === "adesso" && ora.t.hour < 17 ? "per adesso" : "per stasera";
  // Proposta 97 (minore): se nessuna delle proposte ha orari delle feste noti, una sola spiegazione sopra la lista
  // invece della stessa riga ripetuta in ogni card.
  const tuttiIgnoti = !!ora?.data && !!proposals && proposals.length > 1 && !orariKo && proposals.every((p) => apertoAlle(p, ora) === null);
  const summary = [occasion ? tagDisplay(occasion) : "Qualsiasi occasione", city ? `a ${city}` : choices.near ? "vicino a te" : "ovunque", onlyNew ? "da provare" : "anche dove sono stato", soloPosto ? "dove c'è posto" : null, ora?.riepilogo ?? null].filter(Boolean).join(" · ");

  return (
    <main data-testid="stasera" className="-mb-[calc(var(--nav-height-mobile)+var(--nav-sporgenza))] min-h-dvh bg-[#f6f7f7] pb-[var(--nav-height-mobile)] text-text md:mb-0 md:min-h-[calc(100dvh-3.5rem)] md:pb-0">
      <div className="mx-auto max-w-md px-4 pb-32 pt-6">
        {/* Testata come Salvati (revisore 1/11, terzo giro): freccia, poi sopra-titolo e titolo allineati a sinistra. */}
        <Link href="/profilo" aria-label="Torna al profilo" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-text active:bg-black/5">
          <ArrowLeft size={22} aria-hidden />
        </Link>
        <p data-testid="stasera-sopra" className="mb-1.5 mt-1 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Dai tuoi salvati</p>

        {loadError ? (
          <div className="mt-16 text-center">
            <p className="font-display text-lg font-semibold">Non riesco a leggere i tuoi salvati.</p>
            <p className="mt-1 text-sm text-text-muted">Controlla la connessione e riprova.</p>
            <button type="button" onClick={() => { setLoadError(false); load(); }} className="mt-4 min-h-11 rounded-pill bg-accent px-6 font-display text-sm font-semibold text-white">
              Riprova
            </button>
          </div>
        ) : spots === null ? (
          <div aria-busy="true" aria-label="Carico i tuoi salvati" className="space-y-4">
            <div className="h-20 w-3/4 animate-pulse rounded-card bg-black/[0.06]" />
            <div className="h-12 w-full animate-pulse rounded-pill bg-black/[0.06]" />
            <div className="h-12 w-2/3 animate-pulse rounded-pill bg-black/[0.06]" />
          </div>
        ) : spots.length === 0 ? (
          <div data-testid="stasera-vuoto">
            <h1 className="font-title text-[36px] font-medium leading-[1.05] tracking-tight">Stasera dove andiamo?</h1>
            <p className="mt-3 max-w-xs text-[15px] text-text-muted">
              Qui scegli tra i posti che hai salvato. Non ne hai ancora nessuno: cercane uno o porta qui quelli che hai già su Google Maps e Instagram.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Link href="/mappa" className="flex min-h-12 w-full max-w-xs items-center justify-center rounded-pill bg-accent font-display font-semibold text-white">
                Cerca un locale
              </Link>
              <Link href="/importa" className="flex min-h-12 w-full max-w-xs items-center justify-center rounded-pill border border-[#d6dcdc] bg-white font-display font-semibold text-brand">
                Importa i tuoi posti
              </Link>
            </div>
          </div>
        ) : proposals ? (
          <section aria-label="Proposte per stasera">
            <h1 className="font-title text-[32px] font-medium leading-tight tracking-tight text-balance">
              {proposals.length === 0 && controllati ? "Chiusi quelli che ho controllato" : proposals.length === 0 ? `Tutti chiusi ${ora?.id === "adesso" ? "adesso" : ora?.label.toLowerCase() ?? ""}` : proposals.length === 1 ? `Ecco un'idea ${quando}` : `Ecco ${proposals.length} idee ${quando}`}
            </h1>
            {proposals.length > 0 && <p data-testid="stasera-riepilogo" className="mt-1 text-sm text-text-muted text-pretty">{summary}</p>}
            {restarted && <p data-testid="stasera-ricomincio" className="mt-2 text-sm text-text-muted">Li hai visti tutti: ricomincio il giro.</p>}
            {proposals.length === 0 && (
              <div data-testid="stasera-tutti-chiusi" className="mt-3">
                <p className="text-[15px] text-text-muted">{controllati ? "Chiusi quelli che ho controllato: tocca «Altri 3» per i prossimi, o prova un'altra ora:" : `I salvati che ho controllato sono chiusi ${ora?.riepilogo ?? ""}. Prova un'altra ora:`}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {ore.filter((o) => o.id !== ora?.id).map((o) => (
                    <Pill key={o.id} testId="stasera-altra-ora" active={false} onClick={() => { setOraId(o.id); void propose(o.id); }}>{o.label}</Pill>
                  ))}
                  <Pill testId="stasera-altra-ora" active={false} onClick={() => { setOraId(null); void propose(null); }}>Qualsiasi ora</Pill>
                </div>
              </div>
            )}
            {orariKo && proposals.length > 0 && (
              <p data-testid="stasera-orari-ko" role="status" className="mt-2 text-sm text-text-muted">Non riesco a leggere tutti gli orari adesso: controlla prima di andare.</p>
            )}
            {tuttiIgnoti && (
              <p data-testid="stasera-feste-tutti-ignoti" role="status" className="mt-2 flex items-start gap-1 text-sm text-text-muted">
                <Clock aria-hidden size={14} className="mt-[3px] shrink-0" />
                <span className="text-pretty">Orari delle feste non noti: chiedi prima di andare.</span>
              </p>
            )}
            <ul className="mt-5 space-y-3">
              {proposals.map((s) => (
                <SpotCard key={s.id} spot={s} verdict={s.googlePlaceId ? verdicts[s.googlePlaceId] ?? null : null} pos={pos} tuttiIgnoti={tuttiIgnoti} orario={ora ? { ora, aperto: apertoAlle(s, ora), tel: s.googlePlaceId ? festeInfo[s.googlePlaceId]?.tel ?? null : null } : null} />
              ))}
            </ul>
            <div className="sticky bottom-[var(--nav-height-mobile)] -mx-4 mt-5 flex gap-2 bg-gradient-to-t from-[#f6f7f7] from-60% to-transparent px-4 pb-[calc(0.75rem+var(--nav-sporgenza))] pt-6">
              <button
                type="button"
                onClick={() => setProposals(null)}
                className="min-h-12 flex-1 rounded-pill border border-[#d6dcdc] bg-white font-display font-semibold text-brand active:scale-[0.98]"
              >
                Cambia scelte
              </button>
              {apribili > proposals.length && (
                <button
                  type="button"
                  onClick={more}
                  disabled={controllo}
                  aria-busy={controllo}
                  data-testid="stasera-altri"
                  className="min-h-12 flex-1 rounded-pill bg-accent font-display font-semibold text-white shadow-float active:scale-[0.98] disabled:opacity-80"
                >
                  {controllo ? "Controllo…" : "Altri 3"}
                </button>
              )}
            </div>
          </section>
        ) : (
          <section aria-label="Le tue scelte">
            <h1 className="font-title text-[36px] font-medium leading-[1.05] tracking-tight">Stasera dove andiamo?</h1>
            <p className="mt-2 text-[15px] text-text-muted">{spots.length === 1 ? "Tre tocchi e scegli: per ora hai un solo salvato." : `Tre tocchi e scegli tra i tuoi ${spots.length} salvati.`}</p>

            <h2 className="mb-2.5 mt-7 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Che occasione?</h2>
            <div data-testid="stasera-occasione" className="flex flex-wrap gap-2">
              <Pill active={occasion === null} onClick={() => setOccasion(null)}>Qualsiasi</Pill>
              {collections.slice(0, 7).map((t) => (
                <Pill key={t} active={occasion === t} onClick={() => setOccasion(occasion === t ? null : t)}>{tagDisplay(t)}</Pill>
              ))}
            </div>
            {collections.length === 0 && (
              <p className="mt-2 text-xs text-text-muted">Aggiungi tag ai tuoi salvati (es. Romantico, Con amici) per scegliere anche l&apos;occasione.</p>
            )}

            <h2 className="mb-2.5 mt-6 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Dove?</h2>
            <div data-testid="stasera-distanza" className="flex flex-wrap gap-2">
              <Pill active={wantNear} onClick={askPosition}>{geo === "cerco" ? "Cerco dove sei…" : "📍 Vicino a me"}</Pill>
              {cities.length > 1 && cities.slice(0, 3).map((c) => (
                <Pill key={c} active={!wantNear && city === c} onClick={() => { setWantNear(false); setCity(city === c ? null : c); }}>{c}</Pill>
              ))}
              <Pill active={!wantNear && !city} onClick={() => { setWantNear(false); setCity(null); }}>Ovunque</Pill>
            </div>
            {geo === "negata" && (
              <p data-testid="stasera-posizione-negata" role="status" className="mt-2 text-xs text-text-muted">
                Non vedo dove sei: per «Vicino a me» consenti la posizione a Mapetite nelle impostazioni del browser. Intanto cerco ovunque.
              </p>
            )}
            {geo === "assente" && (
              <p role="status" className="mt-2 text-xs text-text-muted">Posizione non disponibile adesso: intanto cerco ovunque.</p>
            )}

            <h2 className="mb-2.5 mt-6 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">A che ora?</h2>
            <div data-testid="stasera-ora" className="flex flex-wrap gap-2">
              {ore.map((o) => (
                <Pill key={o.id} active={oraValida === o.id} onClick={() => { const nuova = oraValida === o.id ? null : o.id; setOraId(nuova); if (nuova) track("funzione", null, { nome: "stasera_ora", ora: nuova }); }}>
                  {o.label}
                </Pill>
              ))}
            </div>

            <h2 className="mb-2.5 mt-6 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Che voglia?</h2>
            <div data-testid="stasera-novita" className="flex flex-wrap gap-2">
              <Pill active={onlyNew} onClick={() => setOnlyNew(true)}>📌 Da provare</Pill>
              <Pill active={!onlyNew} onClick={() => setOnlyNew(false)}>Anche dove sono stato</Pill>
            </div>
            {(nPosto > 0 || soloPosto) && (
              <div className="mt-2 flex flex-wrap gap-2">
                <Pill testId="stasera-solo-posto" active={soloPosto} onClick={() => { setSoloPosto(!soloPosto); if (!soloPosto) track("funzione", null, { nome: "stasera_posto", risultati: nPosto }); }}>
                  🌙 Dove c&apos;è posto · {nPosto}
                </Pill>
              </div>
            )}

            {matchCount === 0 ? (
              <div data-testid="stasera-nessuno" className="mt-8 rounded-card border border-[#e3e7e7] bg-white p-4">
                <p className="font-display font-semibold">Nessun salvato con queste scelte.</p>
                <p className="mt-0.5 text-sm text-text-muted">Allarga con un tocco:</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {occasion && (
                    <button type="button" data-testid="stasera-allarga" onClick={() => setOccasion(null)} className="min-h-11 rounded-pill border border-brand/30 bg-white px-4 font-display text-sm font-semibold text-brand">
                      Qualsiasi occasione
                    </button>
                  )}
                  {(choices.near || city) && (
                    <button type="button" data-testid="stasera-allarga" onClick={() => { setWantNear(false); setCity(null); }} className="min-h-11 rounded-pill border border-brand/30 bg-white px-4 font-display text-sm font-semibold text-brand">
                      Cerca ovunque
                    </button>
                  )}
                  {soloPosto && (
                    <button type="button" data-testid="stasera-allarga" onClick={() => setSoloPosto(false)} className="min-h-11 rounded-pill border border-brand/30 bg-white px-4 font-display text-sm font-semibold text-brand">
                      Anche gli altri posti
                    </button>
                  )}
                  {onlyNew && (
                    <button type="button" data-testid="stasera-allarga" onClick={() => setOnlyNew(false)} className="min-h-11 rounded-pill border border-brand/30 bg-white px-4 font-display text-sm font-semibold text-brand">
                      Anche dove sono stato
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="sticky bottom-[var(--nav-height-mobile)] -mx-4 mt-4 bg-gradient-to-t from-[#f6f7f7] from-70% to-transparent px-4 pb-[calc(0.75rem+var(--nav-sporgenza))] pt-4">
                <button
                  type="button"
                  onClick={() => void propose()}
                  disabled={controllo}
                  aria-busy={controllo}
                  data-testid="stasera-proponi"
                  className="min-h-14 w-full rounded-pill bg-accent font-display text-[17px] font-semibold text-white shadow-float active:scale-[0.98] disabled:opacity-80"
                >
                  {controllo ? "Controllo gli orari…" : matchCount >= 3 ? "Proponimi 3 posti" : matchCount === 1 ? "Proponimi l'unico posto" : `Proponimi i ${matchCount} posti`}
                </button>
                <p data-testid="stasera-conteggio" className="mt-2 text-center text-xs text-text-muted">
                  {matchCount === 1 ? "1 salvato" : `${matchCount} salvati`} con queste scelte
                </p>
              </div>
            )}
            {/* Revisore 2/11, terzo giro: sotto il pulsante il 40% dello schermo era vuoto. Ora i salvati veri che
                rispettano le scelte (emoji e nome), aggiornati a ogni tocco; un tocco apre il posto sulla mappa. */}
            {matchCount > 0 && (
              <section data-testid="stasera-anteprima" aria-label="I salvati con queste scelte" className="mt-3 pb-[calc(var(--nav-height-mobile)+var(--nav-sporgenza))] md:pb-0">
                <ul className="grid grid-cols-4 gap-2">
                  {matching.slice(0, ANTEPRIMA_MAX).map((s) => (
                    <li key={s.id}>
                      <Link
                        href={s.lat != null && s.lng != null ? `/mappa?salvato=${s.id}` : "/mappa?vista=salvati"}
                        data-testid="stasera-anteprima-posto"
                        className="flex h-full flex-col items-center gap-1.5 rounded-card border border-[#e3e7e7] bg-white px-2 pb-2.5 pt-3 text-center active:scale-[0.97]"
                      >
                        <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f0f2f2] text-[22px] leading-none">{getCategoryEmoji(s.category, s.name)}</span>
                        <span className="line-clamp-2 text-[12.5px] font-medium leading-tight text-text">{s.name}</span>
                      </Link>
                    </li>
                  ))}
                  {matchCount > ANTEPRIMA_MAX && (
                    <li>
                      <Link
                        href="/mappa?vista=salvati"
                        data-testid="stasera-anteprima-altri"
                        aria-label={`Altri ${matchCount - ANTEPRIMA_MAX} salvati`}
                        className="flex h-full min-h-[92px] flex-col items-center justify-center gap-0.5 rounded-card border border-[#e3e7e7] bg-[#f0f2f2] px-2 text-center active:scale-[0.97]"
                      >
                        <span className="font-title text-[22px] font-semibold leading-none text-brand">+{matchCount - ANTEPRIMA_MAX}</span>
                        <span className="text-[12px] text-text-muted">altri</span>
                      </Link>
                    </li>
                  )}
                </ul>
              </section>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

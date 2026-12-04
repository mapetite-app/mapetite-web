"use client";

import { useTestoGlutine } from "@/lib/glutine-schermo";
import Link from "next/link";
import { useMemo, useState } from "react";
import { BookmarkCheck, BookmarkPlus, Check, Lock, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import DiarioFoglio from "@/components/diario-foglio";
import { dayKey, withVisited, withVoto } from "@/lib/diario";
import { saveVisit } from "@/lib/diario-write";
import { track, trackFeature } from "@/lib/track";
import { browserClient } from "@/lib/supabase/client-lazy";
import { segnalaSalvato } from "@/lib/invito-mappa";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { cityFromAddress } from "@/lib/city";
import { matchesQuery } from "@/lib/social-view";
import { quartiereDi } from "@/lib/scaffali-salvati";
import { MappaPunti } from "@/components/profilo-mappa";
import { StatoPillola } from "@/components/posto-persona";

// I posti di una persona sul suo profilo pubblico. Revisore 14/11 (secondo giro): tre sezioni sole,
// "I suoi preferiti", "Raccolte" e una lista unica "I suoi posti" con le pillole Tutti / Provati /
// Da provare / In comune; un posto tra i preferiti non si ripete nella lista. Solo dati della vista salvati_pubblici
// (mai note né "Non fa per me"). Ogni posto apre la sua scheda; chi guarda con l'accesso lo salva
// anche lui con un tocco ("Da provare", come il pulsante della pagina del locale).
// Revisore 14/11: stesso linguaggio dei Salvati (nomi in serif, righe in un unico riquadro, Salva dentro la riga).
export type PostoPersona = {
  place_id: string;
  name: string;
  category: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  tags: string[] | null;
  note?: string | null; // solo sul proprio profilo: la nota privata, per non perderla nel foglio "Com'è andata?"
  soloPerMe?: boolean; // solo sul proprio profilo: lucchetto "Solo per me" (gli altri non lo vedono mai)
  // Nessuna data: il giorno in cui un posto è stato salvato come "provato" dice quando ci è stato.
  // L'ordine ("Di recente") lo decide il server.
};

export type RaccoltaPersona = { name: string; count: number; href: string };

const ANTEPRIMA = 6; // righe prima di "Mostra tutti"
const CERCA_DA = 15; // la ricerca compare solo con più di 15 posti
const PUNTI_RACCOLTA = 60; // copertina di una raccolta: al massimo 60 posti per scegliere la zona
const SERIF = "font-[family-name:var(--font-newsreader)]";
const PAPER = "bg-[#f6f7f7]";
const LINE = "border-[#e3e7e7]";
// Revisore 14/11 (secondo giro): a 360 px "In comune" andava a capo da sola. Pillole più strette (13 px, gap 6)
// su una sola fila: 4 etichette ≈ 305 px in 328 utili; se un telefono è più stretto la fila scorre, con il margine.
const CHIP = "inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-pill bg-white px-2.5 text-[13px] font-sans font-medium text-text shadow-card active:scale-95";
const FILA = "-mx-4 flex gap-1.5 overflow-x-auto px-4 py-0.5 [scrollbar-width:none]";
const CHIP_ON = "inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-pill bg-brand px-2.5 text-[13px] font-sans font-medium text-white shadow-card active:scale-95";
// Tondo con l'emoji in basso a destra delle copertine delle raccolte: 28 px a 6 px dal bordo, più mezzo puntino.
const ANGOLO_TONDO = { w: 40, h: 40 };

type Filtro = "tutti" | "provati" | "da-provare" | "in-comune";

type SalvaStato = "salvo" | "errore";

function Titolo({ id, children, extra = null, mio = false }: { id: string; children: React.ReactNode; extra?: React.ReactNode; mio?: boolean }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-2">
      {/* Sul proprio profilo (2/12) i titoli hanno il colore del testo, come gli altri titoli di /profilo. */}
      <h2 id={id} className={`font-title text-xl font-semibold ${mio ? "text-text" : "text-brand"}`}>{children}</h2>
      {extra}
    </div>
  );
}

// Dove sta: il quartiere (Roma e Milano, entro 1 km dal centro) o, se non c'è, la città dall'indirizzo.
function luogo(p: PostoPersona): string | null {
  const q = p.lat != null && p.lng != null ? quartiereDi({ lat: Number(p.lat), lng: Number(p.lng) }) : null;
  return q ?? cityFromAddress(p.address);
}

const metaDi = (p: PostoPersona) => [categoryLabel(p.category), luogo(p)].filter(Boolean).join(" · ");
const conCoordinate = (rows: PostoPersona[]) =>
  rows.flatMap((p) => (p.lat != null && p.lng != null && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)) ? [{ lat: Number(p.lat), lng: Number(p.lng), visited: !!p.tags?.includes("Già visitato") }] : []));

export default function ProfiloPosti({
  isMe,
  viewer,
  all,
  liked,
  recent,
  want,
  mine: mineInit,
  verdetti,
  posizioni = {},
  raccolte = [],
  senzaMappe = false,
  diario = null,
}: {
  isMe: boolean;
  viewer: string | null;
  all: PostoPersona[];
  liked: PostoPersona[];
  recent: PostoPersona[];
  want: PostoPersona[];
  mine: string[];
  verdetti: Record<string, string>;
  posizioni?: Record<string, number>; // place_id → posizione nella sua classifica di quella città (1, 2, 3)
  raccolte?: RaccoltaPersona[];
  // Il proprio profilo (2/12): copertine delle raccolte solo con le emoji, nessuna immagine Mapbox in più.
  senzaMappe?: boolean;
  // Il proprio profilo (3/12, Blocco 1 passo 5): "✓ Ci sono stato" dalla riga e poi "Com'è andata?" (👍/👎, nota).
  diario?: { withDate: boolean } | null;
}) {
  // Proposta 91 (29/11): con la riga accesa i verdetti che parlano di glutine non si mostrano.
  const sulGlutine = useTestoGlutine();
  const [mine, setMine] = useState(() => new Set(mineInit));
  const [stato, setStato] = useState<Record<string, SalvaStato>>({});
  const [query, setQuery] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("tutti");
  const [aperta, setAperta] = useState(false);
  const canSave = !!viewer && !isMe;
  const router = useRouter();
  // Tag cambiati qui ("Ci sono stato", voto): valgono subito sulla riga, senza ricaricare.
  const [tagsOra, setTagsOra] = useState<Record<string, string[]>>({});
  const [segno, setSegno] = useState<Record<string, "busy" | "errore">>({});
  const [foglio, setFoglio] = useState<PostoPersona | null>(null);
  const tagsDi = (p: PostoPersona) => tagsOra[p.place_id] ?? p.tags ?? [];
  const puoSegnare = isMe && !!viewer && !!diario;
  const ciSonoStato = async (p: PostoPersona) => {
    if (!viewer || segno[p.place_id] === "busy") return;
    setSegno((x) => ({ ...x, [p.place_id]: "busy" }));
    const tags = withVisited(tagsDi(p));
    // Con la data già qui (revisore 3/12): anche con "Salta" nel foglio il diario sa quando.
    const res = await saveVisit(viewer, p.place_id, { tags, ...(diario?.withDate ? { visited_at: dayKey(new Date()) } : {}) });
    if (res === "errore") { setSegno((x) => ({ ...x, [p.place_id]: "errore" })); return; }
    setSegno((x) => { const n = { ...x }; delete n[p.place_id]; return n; });
    setTagsOra((t) => ({ ...t, [p.place_id]: tags }));
    track("ci_sono_stato", { id: p.place_id }, { fonte: "profilo-lista" });
    setFoglio({ ...p, tags });
  };
  // "In comune" con i propri salvati di partenza: un posto appena salvato qui non sposta la pillola.
  const comuni = useMemo(() => (canSave ? all.filter((p) => mineInit.includes(p.place_id)) : []), [all, mineInit, canSave]);
  // Lista unica: prima i provati (dal più recente), poi i da provare; senza i preferiti già in alto.
  const resto = useMemo(() => {
    const top = new Set(liked.map((p) => p.place_id));
    return [...recent, ...want].filter((p) => !top.has(p.place_id));
  }, [liked, recent, want]);
  // Copertine delle raccolte: la zona vera dei suoi posti di quella raccolta (come gli scaffali dei Salvati), da tutti
  // i suoi posti con coordinate della raccolta (al massimo 60), non dai primi; sotto i 3 puntini resta l'emoji.
  const copertine = useMemo(
    () => Object.fromEntries(raccolte.map((r) => {
      const posti = all.filter((p) => p.tags?.includes(r.name));
      return [r.name, { punti: conCoordinate(posti).slice(0, PUNTI_RACCOLTA), emoji: [...new Set(posti.map((p) => getCategoryEmoji(p.category, p.name)))].slice(0, 3) }];
    })),
    [raccolte, all],
  );

  const salva = async (placeId: string) => {
    if (!viewer || mine.has(placeId) || stato[placeId] === "salvo") return;
    setStato((s) => ({ ...s, [placeId]: "salvo" }));
    const client = await browserClient().catch(() => null);
    const error = client
      ? (await client.from("saved_places").insert({ user_id: viewer, place_id: placeId, tags: ["Da provare"], note: null })).error
      : { code: "offline" };
    if (!error || error.code === "23505") {
      if (!error) segnalaSalvato();
      setMine((m) => new Set(m).add(placeId));
      setStato((s) => { const next = { ...s }; delete next[placeId]; return next; });
    } else {
      setStato((s) => ({ ...s, [placeId]: "errore" }));
    }
  };

  // Funzioni che restituiscono JSX (non componenti annidati: lo stato resta tra un render e l'altro).
  function salvaBtn(p: PostoPersona, sopra = false) {
    if (!canSave) return null;
    const mio = mine.has(p.place_id);
    const st = stato[p.place_id];
    const base = `flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:scale-95 transition-transform duration-150${sopra ? " shadow-[0_1px_4px_rgba(0,0,0,0.12)]" : ""}`;
    if (mio) {
      return (
        <span data-testid="salvato-anche-tu" role="img" aria-label="È già tra i tuoi salvati" className={`${base} bg-accent-light text-accent`}>
          <BookmarkCheck size={18} strokeWidth={2} aria-hidden />
        </span>
      );
    }
    return (
      <button
        type="button"
        data-testid="salva-anche-tu"
        aria-label={st === "errore" ? `Non salvato: riprova a salvare ${p.name}` : `Salva ${p.name} anche tu`}
        disabled={st === "salvo"}
        onClick={() => void salva(p.place_id)}
        className={`${base} ${sopra ? "bg-white" : "border border-border bg-white"} text-brand ${st === "errore" ? "ring-2 ring-error" : ""} disabled:opacity-60`}
      >
        <BookmarkPlus size={18} strokeWidth={2} aria-hidden />
      </button>
    );
  }

  // Riga come nei Salvati: miniatura, nome in serif, tipo · quartiere, verdetto Mapetite; Salva dentro la riga.
  const riga = (p: PostoPersona, primo: boolean, showState = false, badge: React.ReactNode = null, testId = "posto-persona") => {
    const meta = metaDi(p);
    const verdict = sulGlutine(verdetti[p.place_id]);
    const provato = tagsDi(p).includes("Già visitato");
    const piaciuto = isMe && tagsDi(p).includes("Mi è piaciuto") && !badge;
    return (
      <li key={p.place_id} className={`flex items-center gap-1 pr-2 ${primo ? "" : `border-t ${LINE}`}`}>
        <Link
          href={`/locali/${p.place_id}`}
          data-testid={testId}
          className="flex min-h-[76px] min-w-0 flex-1 items-start gap-3 py-3 pl-3 text-left transition-colors active:bg-black/[0.03]"
        >
          <span aria-hidden className={`mt-0.5 flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] ${PAPER} text-[26px] leading-none`}>
            {getCategoryEmoji(p.category, p.name)}
          </span>
          <span className="min-w-0 flex-1">
            <span className={`${SERIF} block truncate text-[19px] font-medium leading-tight tracking-[-0.01em] text-text`}>{p.name}</span>
            {(meta || (isMe && p.soloPerMe)) && (
              <span className="mt-0.5 flex min-w-0 items-center gap-1 text-[13px] text-text-muted">
                {isMe && p.soloPerMe && <Lock data-testid="posto-solo-per-me" aria-label="Solo per te: gli amici non lo vedono" size={12} strokeWidth={2.25} className="shrink-0" />}
                <span className="truncate">{meta}</span>
              </span>
            )}
            {verdict && <span data-testid="posto-persona-verdetto" className={`${SERIF} mt-1 line-clamp-2 text-[15px] italic leading-snug text-[#4a4f55]`}>{verdict}</span>}
            {(showState || badge || piaciuto) && (
              <span className="mt-1 flex flex-wrap gap-1.5">
                {badge}
                {piaciuto && <span data-testid="posto-mi-piace" className="inline-flex items-center rounded-pill bg-accent-light px-2 py-0.5 text-[12px] font-display font-semibold text-accent">👍</span>}
                {showState && <StatoPillola provato={provato} />}
              </span>
            )}
          </span>
        </Link>
        {salvaBtn(p)}
        {puoSegnare && !provato && (
          // Revisore 3/12: il cerchio da solo si capiva a metà, sotto c'è la parola; l'errore si legge, non solo l'anello.
          <button
            type="button"
            data-testid="ci-sono-stato-riga"
            aria-label={segno[p.place_id] === "errore" ? `Non riuscito, riprova: ${p.name}` : `Segna come provato: ${p.name}`}
            disabled={segno[p.place_id] === "busy"}
            onClick={() => void ciSonoStato(p)}
            className="flex min-h-11 w-14 shrink-0 flex-col items-center justify-center gap-0.5 py-1 active:scale-95 transition-transform duration-150 disabled:opacity-60"
          >
            <span aria-hidden className={`flex h-9 w-9 items-center justify-center rounded-full border bg-white text-brand ${segno[p.place_id] === "errore" ? "border-error text-error" : "border-border"}`}>
              <Check size={18} strokeWidth={2.25} />
            </span>
            <span data-testid="ci-sono-stato-etichetta" aria-live="polite" className={`text-[11px] font-medium leading-none ${segno[p.place_id] === "errore" ? "text-error" : "text-text-muted"}`}>
              {segno[p.place_id] === "errore" ? "Riprova" : "Provato?"}
            </span>
          </button>
        )}
      </li>
    );
  };

  // Il 👍 dei preferiti (con il numero se viene dalla sua classifica di quella città).
  const badgeDi = (p: PostoPersona) => {
    const pos = posizioni[p.place_id];
    const citta = cityFromAddress(p.address);
    return (
      <span
        data-testid="piaciuto-badge"
        title={pos ? `N.${pos} nella ${isMe ? "tua" : "sua"} classifica${citta ? ` di ${citta}` : ""}` : isMe ? "Tra i tuoi preferiti" : "Tra i suoi preferiti"}
        className="mt-0.5 inline-flex shrink-0 items-center rounded-pill bg-accent-light px-2 py-0.5 text-[12px] font-display font-semibold text-accent"
      >
        {pos ? `👍 N.${pos}` : "👍"}
      </span>
    );
  };

  const elenco = (rows: PostoPersona[], showState = false) => (
    <ul className={`overflow-hidden rounded-card border ${LINE} bg-white shadow-card`}>{rows.map((p, i) => riga(p, i === 0, showState))}</ul>
  );

  const isProvato = (p: PostoPersona) => tagsDi(p).includes("Già visitato");
  const gruppi: Record<Filtro, PostoPersona[]> = {
    tutti: resto,
    provati: resto.filter(isProvato),
    "da-provare": resto.filter((p) => !isProvato(p)),
    "in-comune": comuni,
  };
  const pillole: { id: Filtro; label: string }[] = [
    { id: "tutti", label: "Tutti" },
    { id: "provati", label: "Provati" },
    { id: "da-provare", label: "Da provare" },
    { id: "in-comune", label: "In comune" },
  ];
  // Una pillola solo se ha posti; "Provati" e "Da provare" solo se non coincidono con "Tutti" (doppione).
  const visibili = pillole.filter((f) => f.id === "tutti" || (f.id === "in-comune" ? comuni.length > 0 : gruppi[f.id].length > 0 && gruppi[f.id].length < resto.length));
  const cercando = query.trim().length > 0;
  // La ricerca guarda tutti i suoi posti (anche i preferiti), dentro la pillola scelta.
  const fonte = !cercando ? gruppi[filtro] : filtro === "tutti" ? all : filtro === "in-comune" ? comuni : all.filter((p) => isProvato(p) === (filtro === "provati"));
  const righe = cercando ? fonte.filter((p) => matchesQuery([p.name, categoryLabel(p.category), luogo(p), cityFromAddress(p.address)].filter(Boolean).join(" "), query)) : fonte;
  const mostrate = aperta || cercando ? righe : righe.slice(0, ANTEPRIMA);
  // Lo stato sulla riga solo dove la pillola non lo dice già.
  const conStato = filtro === "tutti" || filtro === "in-comune";
  const suoi = isMe ? "tuoi" : "suoi";

  return (
    <div data-testid="profilo-posti">
      {foglio && viewer && diario && (
        <DiarioFoglio
          place={{ name: foglio.name, category: foglio.category }}
          initial={{ date: dayKey(new Date()), voto: null, note: foglio.note ?? null }}
          withDate={diario.withDate}
          mode="nuova"
          onSave={async (v) => {
            const tags = withVoto(tagsDi(foglio), v.voto);
            const res = await saveVisit(viewer, foglio.place_id, { tags, ...(v.note !== (foglio.note ?? "") ? { note: v.note || null } : {}), ...(diario.withDate ? { visited_at: v.date } : {}) });
            if (res === "errore") return false;
            setTagsOra((t) => ({ ...t, [foglio.place_id]: tags }));
            trackFeature("diario", { fonte: "profilo-lista", stato: "nuova", voto: v.voto ?? "nessuno" });
            setFoglio(null);
            router.refresh();
            return true;
          }}
          onClose={() => { trackFeature("diario", { fonte: "profilo-lista", stato: "saltato" }); setFoglio(null); router.refresh(); }}
          foto={{ userId: viewer, placeId: foglio.place_id, contesto: "profilo-lista" }}
        />
      )}
      {liked.length > 0 && (
        <section className="mt-6" aria-labelledby="piaciuti-titolo" data-testid="profilo-piaciuti">
          <div className="px-4"><Titolo mio={isMe} id="piaciuti-titolo">{isMe ? "I tuoi preferiti" : "I suoi preferiti"}</Titolo></div>
          {/* Revisore 14/11 (secondo giro): un solo preferito senza foto non vale una card larga con il fondo grigio vuoto:
              riga compatta come nella lista, con il 👍. Da 2 in su, le card. */}
          {liked.length === 1 ? (
            <div className="px-4" data-testid="piaciuto-item">
              <ul className={`overflow-hidden rounded-card border ${LINE} bg-white shadow-card`}>{riga(liked[0], true, false, badgeDi(liked[0]), "piaciuto-card")}</ul>
            </div>
          ) : (
          <ul className={liked.length === 2 ? "flex gap-3 px-4 pb-2" : "flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]"}>
            {liked.map((p) => {
              const verdict = sulGlutine(verdetti[p.place_id]);
              const meta = metaDi(p);
              return (
                <li key={p.place_id} data-testid="piaciuto-item" className={`relative flex shrink-0 ${liked.length === 2 ? "min-w-0 flex-1" : "w-[70%] max-w-[260px] snap-start"}`}>
                  <Link
                    href={`/locali/${p.place_id}`}
                    data-testid="piaciuto-card"
                    className={`flex w-full flex-col overflow-hidden rounded-card border ${LINE} bg-white shadow-card active:scale-[0.99] transition-transform duration-150`}
                  >
                    <span aria-hidden className={`flex h-[92px] items-center justify-center ${PAPER} text-[46px] leading-none`}>{getCategoryEmoji(p.category, p.name)}</span>
                    <span className="flex flex-1 flex-col p-3">
                      {/* Revisore 14/11 (sesto giro): a 360 px con due card "Fatamorgana" diventava "Fatamorgar" (tagliato
                          dal 👍 accanto). Il nome prende la larghezza che gli serve e il 👍 va sotto se non ci sta;
                          una parola più larga della card va a capo invece di essere tagliata. */}
                      <span className="flex flex-wrap items-start gap-x-2 gap-y-1">
                        <span data-testid="piaciuto-nome" className={`${SERIF} line-clamp-2 min-w-0 max-w-full flex-[1_1_auto] text-[19px] font-medium leading-tight tracking-[-0.01em] text-text [overflow-wrap:anywhere]`}>{p.name}</span>
                        {badgeDi(p)}
                      </span>
                      {meta && <span className="mt-0.5 block truncate text-[13px] text-text-muted">{meta}</span>}
                      {verdict && <span data-testid="piaciuto-verdetto" className={`${SERIF} mt-1 line-clamp-2 text-[15px] italic leading-snug text-[#4a4f55]`}>{verdict}</span>}
                    </span>
                  </Link>
                  <span className="absolute right-2 top-2">{salvaBtn(p, true)}</span>
                </li>
              );
            })}
          </ul>
          )}
        </section>
      )}

      {raccolte.length > 0 && (
        <section className="mt-6" aria-labelledby="raccolte-titolo" data-testid="profilo-raccolte-sezione">
          <div className="px-4"><Titolo mio={isMe} id="raccolte-titolo">Raccolte</Titolo></div>
          <ul data-testid="profilo-raccolte" className="flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
            {raccolte.map((r) => {
              const c = copertine[r.name];
              return (
                <li key={r.name} className="w-[148px] shrink-0 snap-start">
                  <Link href={r.href} data-testid="raccolta-pubblica-link" className="block active:scale-[0.98] transition-transform duration-150">
                    <span className={`relative block h-[96px] overflow-hidden rounded-[16px] border ${LINE} ${PAPER}`}>
                      <span aria-hidden className="absolute inset-0 flex items-center justify-center gap-1 text-[28px] leading-none">{c?.emoji.map((e) => <span key={e}>{e}</span>)}</span>
                      {!senzaMappe && c && c.punti.length > 0 && (
                        <MappaPunti punti={c.punti} w={148} h={96} margine={14} minPunti={3} angolo={ANGOLO_TONDO} testId="raccolta-copertina-mappa" dotTestId="raccolta-copertina-puntino">
                          <span aria-hidden className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white text-[15px] leading-none shadow-[0_1px_3px_rgba(0,0,0,0.18)]">{c.emoji[0]}</span>
                        </MappaPunti>
                      )}
                    </span>
                    <span className={`${SERIF} mt-1.5 block truncate text-[17px] font-medium leading-tight text-text`}>{r.name}</span>
                    <span className="block text-[12px] text-text-muted">{r.count === 1 ? "1 posto" : `${r.count} posti`}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {resto.length + comuni.length > 0 && (
        <section className="mt-6 px-4" aria-labelledby="posti-titolo" data-testid="profilo-lista">
          <Titolo mio={isMe} id="posti-titolo">I {suoi} posti</Titolo>
          {all.length > CERCA_DA && (
            <label className="mb-2 flex min-h-11 items-center gap-2 rounded-pill border border-border bg-white px-4 focus-within:border-brand">
              <Search size={16} aria-hidden className="shrink-0 text-text-muted" />
              <span className="sr-only">Cerca nei {suoi} posti</span>
              <input
                type="search"
                data-testid="cerca-posti-persona"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Cerca nei ${suoi} ${all.length} posti`}
                className="min-w-0 flex-1 bg-transparent text-[15px] font-sans text-text outline-none"
              />
            </label>
          )}
          {visibili.length > 1 && (
            <div className={`${FILA} mb-3`} role="group" aria-label="Quali posti">
              {visibili.map((f) => {
                const on = filtro === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    data-testid={`filtro-${f.id}`}
                    aria-pressed={on}
                    onClick={() => { setFiltro(f.id); setAperta(false); }}
                    className={on ? CHIP_ON : CHIP}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          )}
          {righe.length === 0 ? (
            <p data-testid="posti-nessuno" className="rounded-card border border-border bg-surface p-4 text-center text-sm font-sans text-text-muted">Nessun posto così.</p>
          ) : (
            elenco(mostrate, conStato)
          )}
          {righe.length > ANTEPRIMA && !cercando && (
            <button
              type="button"
              data-testid="mostra-tutti-lista"
              onClick={() => setAperta((v) => !v)}
              className="mt-2 flex min-h-11 w-full items-center justify-center rounded-pill border border-border bg-white text-sm font-display font-semibold text-brand active:scale-[0.99]"
            >
              {aperta ? "Mostra meno" : `Mostra tutti (${righe.length})`}
            </button>
          )}
        </section>
      )}
    </div>
  );
}

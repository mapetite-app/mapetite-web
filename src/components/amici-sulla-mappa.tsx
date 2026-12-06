"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Marker } from "react-map-gl/mapbox";
import Supercluster from "supercluster";
import { Check, Plus, Users, X } from "lucide-react";
import { getCategoryEmoji } from "@/lib/emoji";
import { PostoCard } from "@/components/posto-persona";
import { annullaPostoAmico, salvaPostoAmico } from "@/lib/salva-da-amico";
import { segnalaSalvato } from "@/lib/invito-mappa";
import { trackFeature } from "@/lib/track";
import type { Chi } from "@/lib/amici-posti";

// Proposta 121 (6/12, blocchi 1 e 2): "＋ Amici" sulla mappa dei Salvati. Una mappa sola per scegliere: i posti
// degli amici che non hai compaiono accanto ai tuoi, più piccoli e bianchi (i tuoi restano i protagonisti), con
// l'iniziale dell'amico. Un tocco apre la card col verdetto e "＋" Salva tra i Da provare. Mapstr lo fa solo con
// l'abbonamento; qui è gratis. Zero Google; i segnalini stanno sulla mappa già aperta (nessuna apertura Mapbox).

export type PostoAmico = { id: string; name: string; category: string | null; address: string | null; lat: number; lng: number; chi: Chi[]; verdetto: string | null };

function diChi(nomi: string[]): string {
  if (nomi.length <= 1) return nomi[0] ?? "";
  if (nomi.length === 2) return `${nomi[0]} e ${nomi[1]}`;
  return `${nomi[0]} e altri ${nomi.length - 1}`;
}

// Letti una volta sola, al primo ingresso nella mappa dei Salvati (la pillola compare solo se ci sono posti).
export function usePostiAmici(attivo: boolean): PostoAmico[] | null {
  const [posti, setPosti] = useState<PostoAmico[] | null>(null);
  const chiesto = useRef(false);
  useEffect(() => {
    if (!attivo || chiesto.current) return;
    chiesto.current = true;
    // Niente annullamento all'uscita: in sviluppo l'effetto gira due volte e la seconda non rilegge.
    fetch("/api/amici/posti", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { posti: [] }))
      .then((j: { posti?: PostoAmico[] }) => setPosti(Array.isArray(j.posti) ? j.posti : []))
      .catch(() => setPosti([]));
  }, [attivo]);
  return posti;
}

// Dove guardare quando si accendono: i tuoi posti in vista più quelli degli amici entro ~15 km dal centro della
// mappa (un amico in vacanza a Lisbona non deve rimpicciolire la mappa fino a mezza Europa).
export function riquadroConAmici(miei: { lat: number; lng: number }[], amici: { lat: number; lng: number }[], centro: { lat: number; lng: number }): { riquadro: [[number, number], [number, number]]; altrove: { lat: number; lng: number } | null } | null {
  if (amici.length === 0) return null;
  const km = (a: { lat: number; lng: number }, c: { lat: number; lng: number }) => Math.hypot((a.lat - c.lat) * 111, (a.lng - c.lng) * 111 * Math.cos((c.lat * Math.PI) / 180));
  let vicini = amici.filter((a) => km(a, centro) <= 15);
  let tutti = [...miei.filter((m) => km(m, centro) <= 15), ...vicini];
  // Nessun posto degli amici qui (revisore 6/12: Milano in vista, amici a Roma): si va dal loro posto più vicino.
  let altrove: { lat: number; lng: number } | null = null;
  if (vicini.length === 0) {
    const primo = [...amici].sort((a, b) => km(a, centro) - km(b, centro))[0];
    altrove = primo;
    vicini = amici.filter((a) => km(a, primo) <= 15);
    tutti = vicini;
  }
  const lats = tutti.map((p) => p.lat);
  const lngs = tutti.map((p) => p.lng);
  const pad = 0.002;
  return { riquadro: [[Math.min(...lngs) - pad, Math.min(...lats) - pad], [Math.max(...lngs) + pad, Math.max(...lats) + pad]], altrove };
}

// Vicino a un punto (entro 20 km): per accendere la zona dei tuoi salvati dove la mappa è andata.
export function entro20km(a: { lat: number; lng: number }, b: { lat: number; lng: number }): boolean {
  return Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 111 * Math.cos((b.lat * Math.PI) / 180)) <= 20;
}

// Margini dell'inquadratura secondo l'altezza della mappa (revisore 6/12: a 667 px restava una fascia di 110 px).
export function marginiAmici(h: number): { top: number; bottom: number; left: number; right: number } {
  // Sotto c'è il carosello dei tuoi posti (~42% dell'altezza sui telefoni piccoli), sopra barra e pillole.
  const top = h < 700 ? 150 : 230;
  const bottom = Math.min(300, Math.round(h * 0.42));
  return { top, bottom, left: 40, right: 40 };
}

// Corallo provati, teal da provare: la stessa legenda di /amici/mappa (revisore 6/12: sui Salvati mancava).
// Con il filtro "Ci sono stato" / "Da provare" acceso solo la voce che si vede (revisore 6/12).
export function LegendaAmici({ solo }: { solo: "provati" | "provare" | null }) {
  return (
    <span data-testid="salvati-amici-legenda" aria-label={solo === "provati" ? "Posti provati dagli amici" : solo === "provare" ? "Posti che gli amici vogliono provare" : "Posti degli amici. Corallo: provati. Teal: da provare."} className="flex min-h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-pill bg-surface/95 px-3 text-[11px] font-sans text-text-muted shadow-float">
      {solo !== "provare" && <span aria-hidden className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full border-2 border-accent bg-white" />provati</span>}
      {solo !== "provati" && <span aria-hidden className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full border-2 border-brand bg-white" />da provare</span>}
    </span>
  );
}

export function PillolaAmici({ n, accesa, onToggle }: { n: number; accesa: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      data-testid="salvati-amici"
      aria-pressed={accesa}
      aria-label={accesa ? `Nascondi i ${n} posti dei tuoi amici` : `Mostra anche i ${n} posti dei tuoi amici`}
      onClick={onToggle}
      className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-pill px-3 text-xs font-display font-semibold shadow-float active:scale-95 ${accesa ? "bg-brand text-white" : "bg-surface text-brand"}`}
    >
      {accesa ? <Users size={13} aria-hidden /> : <Plus size={13} strokeWidth={2.5} aria-hidden />}
      Amici <span className={accesa ? "text-white/75" : "text-text-muted"}>{n}</span>
      {accesa && <X size={12} aria-hidden />}
    </button>
  );
}

// I segnalini (dentro <Map>): raggruppati quando sono vicini, come in /amici/mappa; il tocco su un gruppo avvicina.
export function SegnaliniAmici({ posti, zoom, scelto, onScegli, onAvvicina }: {
  posti: PostoAmico[]; zoom: number; scelto: string | null;
  onScegli: (p: PostoAmico) => void; onAvvicina: (posti: PostoAmico[], zoom: number) => void;
}) {
  const indice = useMemo(() => {
    const i = new Supercluster<{ id: string }>({ radius: 30, maxZoom: 16 });
    i.load(posti.map((p) => ({ type: "Feature" as const, properties: { id: p.id }, geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] } })));
    return i;
  }, [posti]);
  const perId = useMemo(() => new Map(posti.map((p) => [p.id, p])), [posti]);
  const gruppi = useMemo(() => indice.getClusters([-180, -85, 180, 85], Math.floor(zoom)), [indice, zoom]);
  return (
    <>
      {gruppi.map((g) => {
        const [lng, lat] = g.geometry.coordinates;
        const props = g.properties as { cluster?: boolean; point_count?: number; id?: string };
        if (props.cluster) {
          const gid = g.id as number;
          return (
            <Marker key={`ga-${gid}`} longitude={lng} latitude={lat} anchor="center" style={{ zIndex: 101 }}
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                const foglie = indice.getLeaves(gid, Infinity).flatMap((f) => { const p = perId.get((f.properties as { id: string }).id); return p ? [p] : []; });
                let z = 17;
                try { z = indice.getClusterExpansionZoom(gid); } catch { /* stesso punto */ }
                if (z > 16 && foglie[0]) { onScegli(foglie[0]); return; }
                onAvvicina(foglie, z);
              }}>
              <button type="button" data-testid="pin-amico-gruppo" aria-label={`${props.point_count} posti dei tuoi amici qui: avvicina`}
                className="flex h-8 min-w-8 items-center justify-center gap-0.5 rounded-full border-2 border-brand bg-white px-1.5 text-xs font-display font-bold text-brand shadow-card active:scale-95">
                <Users size={11} aria-hidden />{props.point_count}
              </button>
            </Marker>
          );
        }
        const p = perId.get(props.id ?? "");
        if (!p) return null;
        const attivo = p.id === scelto;
        const provato = p.chi.some((c) => c.provato);
        return (
          // Sopra i nomi dei tuoi segnalini (zIndex fino a 100): altrimenti un posto dell'amico sotto un nome non si tocca.
          <Marker key={`amico-${p.id}`} longitude={p.lng} latitude={p.lat} anchor="center" style={{ zIndex: attivo ? 102 : 101 }}
            onClick={(e) => { e.originalEvent.stopPropagation(); onScegli(p); }}>
            <button type="button" data-testid="pin-amico" data-place={p.id} data-stato={provato ? "provato" : "provare"}
              aria-label={`${p.name}, di ${diChi(p.chi.map((c) => c.nome))}`}
              className={`relative flex items-center justify-center rounded-full border-2 bg-white leading-none shadow-card transition-transform ${provato ? "border-accent" : "border-brand"} ${attivo ? "h-11 w-11 scale-110 text-lg ring-2 ring-accent" : "h-8 w-8 text-sm"}`}>
              {getCategoryEmoji(p.category, p.name)}
              <span aria-hidden className={`absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-display font-bold leading-none text-white ${provato ? "bg-accent" : "bg-brand"}`}>
                {p.chi.length > 1 ? p.chi.length : p.chi[0]?.nome.slice(0, 1).toUpperCase()}
              </span>
            </button>
          </Marker>
        );
      })}
    </>
  );
}

// La card del posto toccato, sopra la barra in basso: verdetto, di chi è, "＋" Salva tra i Da provare.
// Dopo il Salva il posto passa tra i tuoi (onSalvato) e la card resta con "Annulla" per 5 secondi.
export function CardAmico({ posto, userId, onSalvato, onAnnullato, onChiudi }: {
  posto: PostoAmico; userId: string;
  onSalvato: (p: PostoAmico) => void; onAnnullato: (p: PostoAmico) => void; onChiudi: () => void;
}) {
  const [stato, setStato] = useState<"idle" | "saving" | "fatto" | "errore">("idle");
  const [nuovo, setNuovo] = useState<string | null>(null);
  // Dopo il Salva la card si chiude da sola quando "Annulla" scade (revisore 6/12: restava aperta per sempre).
  useEffect(() => {
    if (stato !== "fatto") return;
    const t = setTimeout(() => { setNuovo(null); onChiudi(); }, 5000);
    return () => clearTimeout(t);
  }, [stato, onChiudi]);
  const provati = posto.chi.filter((c) => c.provato).map((c) => c.nome);
  const salva = async () => {
    setStato("saving");
    try {
      const id = await salvaPostoAmico(userId, posto.id, posto.chi[0]?.nome ?? "");
      setNuovo(id);
    } catch (e) {
      console.error(`[amici-sulla-mappa] ${e instanceof Error ? e.message : String(e)}`);
      setStato("errore");
      return;
    }
    setStato("fatto");
    trackFeature("salva_da_amico", { stato: "salvato", da: "mappa_salvati" });
    segnalaSalvato();
    onSalvato(posto);
  };
  const annulla = async () => {
    const id = nuovo;
    if (!id) return;
    setNuovo(null);
    try {
      await annullaPostoAmico(userId, id);
      trackFeature("salva_da_amico", { stato: "annullato", da: "mappa_salvati" });
      setStato("idle");
      onAnnullato(posto);
    } catch (e) {
      console.error(`[amici-sulla-mappa] annulla: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  return (
    <div className="pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-3 lg:right-[var(--pannello)]" style={{ bottom: "calc(var(--nav-height-mobile) + var(--nav-sporgenza, 0px) + 0.5rem)" }}>
      <div data-testid="card-amico" className="pointer-events-auto relative w-full max-w-md">
        {/* Sopra la card (sotto c'è la barra dell'app): il posto ora è tuo, "Annulla" per 5 secondi. */}
        {stato === "fatto" ? (
          <div role="status" data-testid="card-amico-salvato" className="mb-2 flex items-center justify-between gap-3 rounded-card bg-[#1c1c1e] py-1.5 pl-4 pr-1.5 text-sm font-sans text-white shadow-card">
            <span className="min-w-0 truncate">📌 Salvato · Da provare</span>
            {nuovo ? (
              <button type="button" data-testid="card-amico-annulla" onClick={() => void annulla()} className="min-h-10 shrink-0 rounded-pill px-3 font-display font-semibold text-accent active:opacity-70">Annulla</button>
            ) : (
              <button type="button" data-testid="card-amico-chiudi" onClick={onChiudi} className="min-h-10 shrink-0 rounded-pill px-3 font-display font-semibold text-white/80 active:opacity-70">Chiudi</button>
            )}
          </div>
        ) : null}
        <div className="relative">
        {stato === "fatto" ? (
          <span role="status" data-testid="card-amico-fatto" className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white shadow-card">
            <Check size={20} strokeWidth={2.5} aria-hidden />
            <span className="sr-only">{posto.name} salvato tra i tuoi Da provare</span>
          </span>
        ) : (
          <button type="button" data-testid="card-amico-salva" onClick={salva} disabled={stato === "saving"}
            aria-label={stato === "errore" ? `Non salvato: riprova a salvare ${posto.name}` : `Salva ${posto.name} tra i tuoi Da provare`}
            className={stato === "errore"
              ? "absolute right-3 top-3 z-10 inline-flex min-h-11 items-center rounded-pill bg-white px-3 text-[12px] font-display font-semibold text-[#a3381f] shadow-card active:scale-95"
              : "absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand shadow-card active:scale-95 disabled:opacity-70"}>
            {stato === "errore" ? <span aria-hidden>Non salvato · Riprova</span> : <Plus size={22} strokeWidth={2.25} aria-hidden />}
          </button>
        )}
        <PostoCard
          pieno="tondo"
          spot={{ place_id: posto.id, name: posto.name, category: posto.category, address: posto.address, lat: posto.lat, lng: posto.lng, tags: provati.length > 0 ? ["Già visitato"] : [] }}
          verdict={posto.verdetto}
          di={diChi(posto.chi.map((c) => c.nome))}
          provatoDa={posto.chi.length > 1 ? (provati.length > 0 ? diChi(provati) : "") : null}
        />
        </div>
      </div>
    </div>
  );
}

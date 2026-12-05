"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import Supercluster from "supercluster";
import Map, { Marker, type MapRef } from "react-map-gl/mapbox";
import "mapbox-gl/dist/mapbox-gl.css";
import { ChevronLeft } from "lucide-react";
import { useAperturaMapbox } from "@/lib/mapbox-tetto";
import MappaInPausa from "@/components/mappa-in-pausa";
import { getCategoryEmoji } from "@/lib/emoji";
import { cityFromAddress } from "@/lib/city";
import { vernicaMappaCalda, type MappaVernice } from "@/lib/mappa-calda";
import { PostoCard } from "@/components/posto-persona";
import SalvaDaAmico from "@/components/salva-da-amico";
import Avatar from "@/components/avatar";
import { trackFeature } from "@/lib/track";

export type Chi = { id: string; nome: string; handle: string; provato: boolean; piaciuto: boolean };
export type PostoAmici = {
  id: string; name: string; category: string | null; address: string | null; lat: number; lng: number;
  chi: Chi[]; mio: boolean; verdetto: string | null; quando: string;
};
type Amico = { id: string; nome: string; handle: string; display_name: string | null; n: number };

// Stessa forma di "Dai tuoi amici" in home: "Giulia", "Giulia e Marco", "Giulia e altri 2".
function diChi(nomi: string[]): string {
  if (nomi.length <= 1) return nomi[0] ?? "";
  if (nomi.length === 2) return `${nomi[0]} e ${nomi[1]}`;
  return `${nomi[0]} e altri ${nomi.length - 1}`;
}

type Bounds = [[number, number], [number, number]];
function bounds(p: { lat: number; lng: number }[]): Bounds {
  const lats = p.map((s) => s.lat);
  const lngs = p.map((s) => s.lng);
  const pad = p.length === 1 ? 0.008 : 0.002;
  return [[Math.min(...lngs) - pad, Math.min(...lats) - pad], [Math.max(...lngs) + pad, Math.max(...lats) + pad]];
}
const stessa = (a: string | null, b: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
// Dove guardare: i posti nella tua città, o il gruppo più fitto (entro 25 km). Un amico in vacanza a Lisbona non
// deve rimpicciolire la mappa fino a mezza Europa; gli altri posti restano lì, a un pizzico di distanza.
function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = (a.lat - b.lat) * 111;
  const dLng = (a.lng - b.lng) * 111 * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  return Math.hypot(dLat, dLng);
}
function inquadra(posti: PostoAmici[], citta: string | null): PostoAmici[] {
  const qui = posti.filter((p) => stessa(cityFromAddress(p.address), citta));
  const base = qui.length > 0 ? qui : posti;
  let meglio: PostoAmici[] = base;
  let n = -1;
  for (const p of base) {
    const vicini = posti.filter((q) => km(p, q) <= 25);
    if (vicini.length > n) { n = vicini.length; meglio = vicini; }
  }
  return meglio;
}

const ALTO = 150; // spazio della testata sopra la mappa (titolo e pillole)
const CARD = 230; // spazio della card in basso quando un posto è scelto

export default function AmiciMappa({ userId, posti, amici: amiciIniziali, citta, seguiNessuno }: { userId: string; posti: PostoAmici[]; amici: Amico[]; citta: string | null; seguiNessuno: boolean }) {
  const mapbox = useAperturaMapbox();
  const mapRef = useRef<MapRef | null>(null);
  // I posti che erano già tuoi all'apertura restano fuori; uno salvato adesso resta in vista con "✓ Già tuo".
  const [giaMiei] = useState(() => new Set(posti.filter((p) => p.mio).map((p) => p.id)));
  const nuovi = useMemo(() => posti.filter((p) => !giaMiei.has(p.id)), [posti, giaMiei]);
  // Verdetto e amici letti all'apertura (revisore 5/12): dopo il Salva la pagina si rilegge, il posto diventa "tuo" e
  // il server non manda più il suo verdetto; la card e i numeri dei filtri restano quelli di prima.
  const [verdetti] = useState(() => new globalThis.Map(posti.map((p) => [p.id, p.verdetto])));
  const [amici] = useState(() => amiciIniziali.map((a) => ({ ...a, n: posti.filter((p) => !p.mio && p.chi.some((c) => c.id === a.id)).length })).filter((a) => a.n > 0));
  const [amico, setAmico] = useState<string | null>(null);
  const [scelto, setScelto] = useState<string | null>(null);
  const visibili = useMemo(() => (amico ? nuovi.filter((p) => p.chi.some((c) => c.id === amico)) : nuovi), [nuovi, amico]);
  // Segnalini vicini raggruppati (revisore 5/12: quello sotto non si toccava), come in /mappa: un tondo col numero,
  // il tocco avvicina fino a separarli. Fino a 500 posti: l'indice si rifà solo quando cambia il filtro.
  const [zoom, setZoom] = useState<number | null>(null);
  const indice = useMemo(() => {
    const i = new Supercluster<{ id: string }>({ radius: 34, maxZoom: 17 });
    i.load(visibili.map((p) => ({ type: "Feature" as const, properties: { id: p.id }, geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] } })));
    return i;
  }, [visibili]);
  const perId = useMemo(() => new globalThis.Map(visibili.map((p) => [p.id, p])), [visibili]);
  const gruppi = useMemo(() => (zoom == null ? [] : indice.getClusters([-180, -85, 180, 85], Math.floor(zoom))), [indice, zoom]);
  const sceltoPosto = visibili.find((p) => p.id === scelto) ?? null;
  // Quali posti sono inquadrati adesso: quelli fuori (un'altra città) restano a un tocco con "+N a Milano".
  const [zona, setZona] = useState<Set<string>>(() => new Set(inquadra(nuovi, citta).map((p) => p.id)));
  const [iniziale] = useState(() => (nuovi.length > 0 ? bounds(nuovi.filter((p) => zona.has(p.id))) : null));
  const altrove = visibili.filter((p) => !zona.has(p.id));
  const altroveMeta = (() => {
    if (altrove.length === 0) return null;
    const meta = inquadra(altrove, null);
    const citta = [...new Set(altrove.map((p) => cityFromAddress(p.address) ?? "?"))];
    return { meta, etichetta: citta.length === 1 && citta[0] !== "?" ? `+${altrove.length} a ${citta[0]}` : `+${altrove.length} altrove` };
  })();
  const vai = (lista: PostoAmici[]) => {
    setZona(new Set(lista.map((p) => p.id)));
    mapRef.current?.fitBounds(bounds(lista), { padding: { top: ALTO + 44, bottom: 60, left: 36, right: 36 }, maxZoom: 15, duration: 600 });
  };
  const giaTuoi = posti.length - nuovi.length;

  const scegliAmico = (id: string | null) => {
    setAmico(id);
    setScelto(null);
    trackFeature("mappa_amici", { filtro: id ? "amico" : "tutti" });
    const lista = id ? nuovi.filter((p) => p.chi.some((c) => c.id === id)) : nuovi;
    if (lista.length === 0) return;
    vai(inquadra(lista, citta));
  };
  const scegli = (p: PostoAmici) => {
    setScelto(p.id);
    trackFeature("mappa_amici", { tocco: "segnalino" });
    // Il segnalino non deve finire sotto la card: se è nella parte bassa, la mappa sale un po'.
    const map = mapRef.current;
    if (!map) return;
    const pt = map.project([p.lng, p.lat]);
    const h = map.getContainer().clientHeight;
    if (pt.y > h - CARD - 30 || pt.y < ALTO) map.easeTo({ center: [p.lng, p.lat], offset: [0, -(CARD - ALTO) / 2], duration: 400 });
  };

  const testata = (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-[#f6f7f7] via-[#f6f7f7]/90 to-transparent px-4 pb-6 pt-[calc(0.75rem+env(safe-area-inset-top))]">
      <div className="pointer-events-auto flex items-center gap-3">
        <Link href="/amici" aria-label="Torna ad Amici" data-testid="mappa-amici-indietro" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand shadow-card active:scale-95">
          <ChevronLeft size={22} aria-hidden />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate font-title text-[22px] font-semibold leading-tight text-text">La mappa degli amici</h1>
          <p data-testid="mappa-amici-conteggio" className="flex items-center gap-2 truncate text-[13px] font-sans text-text-muted">
            {nuovi.length === 0 ? "Nessun posto nuovo per te" : `${nuovi.length} ${nuovi.length === 1 ? "posto che non hai" : "posti che non hai"}`}
            {nuovi.length > 0 && (
              <span className="flex items-center gap-2 max-[359px]:hidden" aria-label="Corallo: provati. Teal: da provare.">
                <span aria-hidden className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-accent" />provati</span>
                <span aria-hidden className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-brand" />da provare</span>
              </span>
            )}
          </p>
        </div>
      </div>
      {amici.length > 1 && (
        <div role="group" aria-label="Di chi" data-testid="mappa-amici-filtri" className="pointer-events-auto -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
          <button type="button" onClick={() => scegliAmico(null)} aria-pressed={amico === null} data-testid="mappa-amici-tutti"
            className={`inline-flex min-h-10 shrink-0 items-center rounded-pill px-4 text-sm font-display font-semibold shadow-card active:scale-95 ${amico === null ? "bg-brand text-white" : "bg-white text-brand"}`}>
            Tutti
          </button>
          {amici.map((a) => (
            <button key={a.id} type="button" onClick={() => scegliAmico(a.id)} aria-pressed={amico === a.id} data-testid="mappa-amici-filtro"
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-pill pl-1.5 pr-3.5 text-sm font-display font-semibold shadow-card active:scale-95 ${amico === a.id ? "bg-brand text-white" : "bg-white text-brand"}`}>
              <Avatar person={a} size={28} />
              {a.nome}
              <span className={amico === a.id ? "text-white/75" : "text-text-muted"}>{a.n}</span>
            </button>
          ))}
        </div>
      )}
      {altroveMeta && mapbox === "ok" && (
        <button type="button" data-testid="mappa-amici-altrove" onClick={() => { setScelto(null); vai(altroveMeta.meta); trackFeature("mappa_amici", { tocco: "altrove" }); }}
          className="pointer-events-auto mt-2 inline-flex min-h-9 items-center gap-1 rounded-pill bg-white px-3.5 text-[13px] font-display font-semibold text-brand shadow-card active:scale-95">
          {altroveMeta.etichetta} ›
        </button>
      )}
    </div>
  );

  // Pagina senza mappa (zero aperture Mapbox): nessuno seguito o nessun posto nuovo.
  if (seguiNessuno || nuovi.length === 0) {
    return (
      <div className="relative min-h-[calc(100dvh-4rem)] bg-[#f6f7f7] md:min-h-[calc(100dvh-3.5rem)]" data-testid="mappa-amici">
        {testata}
        <div data-testid="mappa-amici-vuota" className="mx-auto flex max-w-sm flex-col items-center gap-3 px-6 pt-40 text-center">
          <span aria-hidden className="text-5xl">🗺️</span>
          <p className="font-title text-2xl text-text">{seguiNessuno ? "Qui vedi i posti dei tuoi amici" : "Hai già tutti i loro posti"}</p>
          <p className="text-sm text-text-muted">
            {seguiNessuno
              ? "Segui qualcuno e i suoi posti compaiono sulla mappa, insieme a quelli degli altri."
              : `${giaTuoi === 1 ? "L'unico posto dei tuoi amici è già" : `Tutti i ${giaTuoi} posti dei tuoi amici sono già`} tra i tuoi.`}
          </p>
          <Link href={seguiNessuno ? "/amici#trova" : "/amici"} className="mt-1 inline-flex min-h-11 items-center rounded-pill bg-brand px-5 text-sm font-display font-semibold text-white active:scale-95">
            {seguiNessuno ? "Trova persone" : "Torna ad Amici"}
          </Link>
        </div>
      </div>
    );
  }

  const provati = sceltoPosto ? sceltoPosto.chi.filter((c) => c.provato).map((c) => c.nome) : [];
  return (
    <div className="relative h-[calc(100dvh-4rem)] overflow-hidden bg-[#e8e8e4] md:h-[calc(100dvh-3.5rem)]" data-testid="mappa-amici">
      {mapbox === "pausa" ? (
        // Mappa in pausa (tetto del mese, revisore 5/12): gli stessi posti in elenco, con il Salva.
        <div data-testid="mappa-amici-elenco" className="h-full overflow-y-auto bg-[#f6f7f7] px-4 pb-6 pt-[170px]">
          <div className="mx-auto flex max-w-md flex-col gap-3">
            {visibili.map((p) => {
              const prov = p.chi.filter((c) => c.provato).map((c) => c.nome);
              return (
                <div key={p.id} className="relative">
                  <SalvaDaAmico userId={userId} placeId={p.id} nome={p.name} chi={p.chi[0]?.nome ?? ""} giaMio={p.mio} />
                  <PostoCard pieno="tondo" spot={{ place_id: p.id, name: p.name, category: p.category, address: p.address, lat: p.lat, lng: p.lng, tags: prov.length > 0 ? ["Già visitato"] : [] }}
                    verdict={verdetti.get(p.id) ?? null} di={diChi(p.chi.map((c) => c.nome))} provatoDa={p.chi.length > 1 ? (prov.length > 0 ? diChi(prov) : "") : null} />
                </div>
              );
            })}
          </div>
        </div>
      ) : mapbox !== "ok" ? <MappaInPausa stato={mapbox} className="h-full w-full" /> : (
        <Map
          ref={mapRef}
          mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
          initialViewState={iniziale ? { bounds: iniziale, fitBoundsOptions: { padding: { top: ALTO, bottom: 40, left: 36, right: 36 }, maxZoom: 15 } } : undefined}
          style={{ width: "100%", height: "100%", isolation: "isolate" }}
          mapStyle="mapbox://styles/mapbox/light-v11"
          language="it"
          attributionControl={false}
          onClick={() => setScelto(null)}
          // Spostata a mano (revisore 5/12): "inquadrati" sono i posti in vista, la pillola conta solo quelli fuori.
          onLoad={(e) => { vernicaMappaCalda(e.target as unknown as MappaVernice); setZoom(e.target.getZoom()); }}
          onMoveEnd={(e) => {
            setZoom(e.target.getZoom());
            if (!(e as { originalEvent?: unknown }).originalEvent) return;
            const b = e.target.getBounds();
            if (!b) return;
            const dentro = visibili.filter((p) => b.contains([p.lng, p.lat]));
            if (dentro.length > 0) setZona(new Set(dentro.map((p) => p.id)));
          }}
        >
          {gruppi.filter((g) => (g.properties as { cluster?: boolean }).cluster).map((g) => {
            const gid = g.id as number;
            const n = (g.properties as { point_count: number }).point_count;
            const [lng, lat] = g.geometry.coordinates;
            return (
              <Marker key={`g-${gid}`} longitude={lng} latitude={lat} anchor="center" style={{ zIndex: 2 }}
                onClick={(e) => {
                  e.originalEvent.stopPropagation();
                  const foglie = indice.getLeaves(gid, Infinity).flatMap((f) => { const p = perId.get((f.properties as { id: string }).id); return p ? [p] : []; });
                  let z = 18;
                  try { z = indice.getClusterExpansionZoom(gid); } catch { /* stesso punto */ }
                  // Posti nello stesso punto (non si separano): si apre il primo, gli altri restano a un pizzico.
                  if (z > 17 && foglie[0]) { scegli(foglie[0]); return; }
                  mapRef.current?.fitBounds(bounds(foglie), { padding: { top: ALTO + 44, bottom: 60, left: 48, right: 48 }, maxZoom: Math.max(z, 13), duration: 500 });
                }}>
                <button type="button" data-testid="pin-amici-gruppo" aria-label={`${n} posti qui: avvicina`}
                  className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-brand text-sm font-display font-semibold text-white shadow-float active:scale-95">
                  {n}
                </button>
              </Marker>
            );
          })}
          {(zoom == null ? visibili : gruppi.flatMap((g) => ((g.properties as { cluster?: boolean }).cluster ? [] : [perId.get((g.properties as { id: string }).id)!].filter(Boolean)))).map((p) => {
            const stati = p.chi.some((c) => c.provato);
            const attivo = p.id === scelto;
            return (
              <Marker key={p.id} longitude={p.lng} latitude={p.lat} anchor="bottom" style={{ zIndex: attivo ? 10 : 1 }}
                onClick={(e) => { e.originalEvent.stopPropagation(); scegli(p); }}>
                <button type="button" data-testid="pin-amici" data-place={p.id} data-stato={stati ? "stati" : "provare"}
                  aria-label={`${p.name}, di ${diChi(p.chi.map((c) => c.nome))}`}
                  className={`relative flex items-center justify-center rounded-full border-2 text-lg leading-none shadow-float transition-transform ${attivo ? "h-12 w-12 scale-110 border-white ring-2 ring-accent" : "h-10 w-10 border-white"} ${stati ? "bg-accent" : "bg-brand"}`}>
                  {getCategoryEmoji(p.category, p.name)}
                  {/* Di chi è, senza aprire la card: l'iniziale dell'amico, o quanti amici l'hanno scelto. */}
                  <span aria-hidden className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-[1.5px] border-white bg-white px-1 text-[10px] font-display font-bold leading-none text-brand shadow-card">
                    {p.chi.length > 1 ? p.chi.length : p.chi[0]?.nome.slice(0, 1).toUpperCase()}
                  </span>
                </button>
              </Marker>
            );
          })}
        </Map>
      )}
      {testata}
      {sceltoPosto && (
        <div data-testid="mappa-amici-card" className="absolute inset-x-3 bottom-9 z-20 mx-auto max-w-md" /* sopra il logo Mapbox */>
          <div className="relative">
            <SalvaDaAmico key={sceltoPosto.id} userId={userId} placeId={sceltoPosto.id} nome={sceltoPosto.name} chi={sceltoPosto.chi[0]?.nome ?? ""} giaMio={sceltoPosto.mio} />
            <PostoCard
              pieno="tondo"
              spot={{ place_id: sceltoPosto.id, name: sceltoPosto.name, category: sceltoPosto.category, address: sceltoPosto.address, lat: sceltoPosto.lat, lng: sceltoPosto.lng, tags: provati.length > 0 ? ["Già visitato"] : [] }}
              verdict={verdetti.get(sceltoPosto.id) ?? null}
              di={diChi(sceltoPosto.chi.map((c) => c.nome))}
              provatoDa={sceltoPosto.chi.length > 1 ? (provati.length > 0 ? diChi(provati) : "") : null}
            />
          </div>
        </div>
      )}
    </div>
  );
}

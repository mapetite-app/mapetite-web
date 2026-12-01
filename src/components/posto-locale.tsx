"use client";

import { fraseProposta, propostaAttuale, pulisciProposta } from "@/lib/proposta-giorno";
import { useEffect, useState } from "react";
import { frasePosto } from "@/lib/serate";
import { fraseApertura } from "@/lib/aperto-dal";
import { frasePrezzo } from "@/lib/prezzo-locale";
import { oggiRomaFeste, pulisciMenuFeste, rigaMenuFeste } from "@/lib/menu-feste";
import { fraseGlutineLocale, pulisciGlutineLocale } from "@/lib/glutine-locale";
import { useOptIn } from "@/lib/beta";
import { TAVOLATA_DA, pezziSenzaDoppione, pezziTavolate, pulisciTavolate, troppiPer } from "@/lib/tavolate";

// Parola del titolare nella scheda (POSIZIONAMENTO.md: "al massimo un badge e una riga"):
// se il titolare l'ha detto, "🌙 Martedì c'è posto". Solo locali verificati; per tutti gli altri
// non compare niente (nemmeno uno spazio vuoto). Dati da /api/ristoratore/serate.
// Il badge "Verificato" non sta qui: la scheda lo mette come spunta accanto al nome (Semplificare,
// 20/10), la pagina pubblica del locale ha il suo.
export type InfoLocale = { verificato: boolean; giorni: number[]; at: string | null; apertoDal?: string | null; prezzo?: { min?: unknown; max?: unknown; bevande?: unknown } | null; omaggio?: { testo?: unknown; soglia?: unknown } | null; feste?: { prezzo?: unknown; bevande?: unknown; giorni?: unknown; gruppi?: unknown; at?: unknown; carta?: unknown } | null; glutine?: { piatti?: unknown; separati?: unknown; afc?: unknown; at?: unknown } | null; tavolate?: { max?: unknown; caparra?: unknown; disdetta?: unknown; at?: unknown } | null; proposta?: { giorno?: unknown; testo?: unknown; prezzo?: unknown; at?: unknown } | null };

// Una sola richiesta per locale anche se la scheda la chiede da più punti (pillole e omaggio):
// la risposta resta in memoria 60 secondi, poi si rilegge (il titolare può averla cambiata).
const cache = new Map<string, { at: number; p: Promise<InfoLocale | null> }>();

export function leggiInfoLocale(venueId: string): Promise<InfoLocale | null> {
  const c = cache.get(venueId);
  if (c && Date.now() - c.at < 60_000) return c.p;
  // Al massimo 3 secondi (revisore 17/11): la fascia € di Google della scheda aspetta questa risposta.
  const p = fetch(`/api/ristoratore/serate?id=${encodeURIComponent(venueId)}`, { signal: AbortSignal.timeout(3000) })
    .then((r) => (r.ok ? (r.json() as Promise<InfoLocale>) : null))
    .then((j) => (j?.verificato ? j : null))
    .catch(() => { cache.delete(venueId); return null; /* senza rete: niente riga */ });
  cache.set(venueId, { at: Date.now(), p });
  return p;
}

/** Info del titolare per un locale (UUID o Place ID Google); null finché non arriva o se non è verificato. */
export function useInfoLocale(venueId: string): InfoLocale | null {
  return useInfoLocaleStato(venueId).info;
}

/** Come useInfoLocale, più "pronto": la risposta è arrivata (anche vuota o fallita). Serve a non far lampeggiare
 *  la fascia € di Google che va nascosta accanto al prezzo del titolare (revisore 4, 17/11). */
export function useInfoLocaleStato(venueId: string): { info: InfoLocale | null; pronto: boolean } {
  const [info, setInfo] = useState<{ id: string; info: InfoLocale | null } | null>(null);

  useEffect(() => {
    let vivo = true;
    leggiInfoLocale(venueId).then((j) => { if (vivo) setInfo({ id: venueId, info: j }); });
    return () => { vivo = false; };
  }, [venueId]);

  // Scheda passata a un altro locale: niente dati del precedente.
  return info?.id === venueId ? { info: info.info, pronto: true } : { info: null, pronto: false };
}


/** Il menu delle feste del titolare verificato, se oggi c'è ancora qualcosa da dire (PROPOSTE.md 90). */
function festeDi(info: InfoLocale | null) {
  const f = info?.verificato && info.feste ? pulisciMenuFeste(info.feste.prezzo, info.feste.bevande, info.feste.giorni, info.feste.gruppi, info.feste.at, info.feste.carta) : null;
  return rigaMenuFeste(f, oggiRomaFeste());
}

/** "Piatti senza glutine, preparati a parte" del titolare verificato (PROPOSTE.md 92), o null. */
function glutineDi(info: InfoLocale | null): string | null {
  return info?.verificato && info.glutine ? fraseGlutineLocale(pulisciGlutineLocale(info.glutine.piatti, info.glutine.separati, info.glutine.afc, info.glutine.at)) : null;
}

/** "Il martedì: pasta e vino, 18 €" del titolare verificato (PROPOSTE.md 101), se non è più vecchia di 8 settimane, o null. */
export function propostaDi(info: InfoLocale | null) {
  const p = info?.verificato && info.proposta ? propostaAttuale(pulisciProposta(info.proposta.giorno, info.proposta.testo, info.proposta.prezzo, info.proposta.at)) : null;
  return p;
}

/** Pillola "🌙 … c'è posto · dice il locale", o niente. */
export function PostoPillola({ info, conPrezzo = false }: { info: InfoLocale | null; conPrezzo?: boolean }) {
  const posto = frasePosto(info);
  // Nella scheda, con il prezzo del locale, "c'è posto" sta già nel riquadro del prezzo (PrezzoLocale).
  if (!posto || (conPrezzo && info?.verificato && (frasePrezzo(info.prezzo) || festeDi(info) || glutineDi(info) || propostaDi(info)))) return null;
  return (
    <span data-testid="posto-stasera" className="inline-flex items-center gap-1 rounded-pill bg-accent-light px-2.5 py-0.5 text-xs font-display font-semibold text-accent">
      🌙 {posto}
      <span className="font-sans font-normal text-text-muted">· dice il locale</span>
    </span>
  );
}

/** Pillola "🆕 Aperto da 3 mesi" (parola del titolare verificato, primo anno), o niente. */
export function AperturaPillola({ info }: { info: InfoLocale | null }) {
  const f = info?.verificato ? fraseApertura(info.apertoDal) : null;
  if (!f) return null;
  return (
    <span data-testid="aperto-da-poco" className="inline-flex items-center gap-1 rounded-pill bg-brand/10 px-2.5 py-0.5 text-xs font-display font-semibold text-brand">
      <span aria-hidden>🆕</span> {f}
    </span>
  );
}

/** "💶 25–35 € a testa · dice il locale" (parola del titolare verificato, PROPOSTE.md 65), o niente.
 *  Mai mescolata con la fascia € di Google: è un'altra fonte e lo dice.
 *  Revisore 3 (17/11): con anche "c'è posto" le due frasi del titolare stanno in UN solo riquadro che finisce
 *  con "· dice il locale" (prima il prezzo restava senza fonte e i segnali andavano su 3–4 righe). */
export function PrezzoLocale({ info }: { info: InfoLocale | null }) {
  const prezzo = info?.verificato ? frasePrezzo(info.prezzo, true) : null;
  // "Menu delle feste" (PROPOSTE.md 90): nello stesso riquadro, al posto del prezzo di tutti i giorni (revisore 26/11:
  // due riquadri del titolare e due "dice il locale" portavano i segnali a 5 righe). Il prezzo di sempre resta nel title.
  const feste = festeDi(info);
  // "Senza glutine" (PROPOSTE.md 92): un pezzo in più dello stesso riquadro, un solo "dice il locale".
  const glutine = glutineDi(info);
  // "Il martedì da noi" (PROPOSTE.md 101): un pezzo in più dello stesso riquadro, un solo "dice il locale".
  // Terzo revisore 30/11: con la proposta il prezzo di sempre resta nel title (come con le feste), il riquadro non va a 5 righe a 360 px.
  const proposta = propostaDi(info);
  if (!prezzo && !feste && !glutine && !proposta) return null;
  // Con il menu delle feste "c'è posto" resta corto (revisore 26/11 (2): con l'elenco dei giorni il riquadro andava su 5 righe a 360 px).
  const posto0 = frasePosto(info);
  const posto = feste && posto0 ? posto0.replace(/\s*\(anche [^)]*\)$/, "") : posto0;
  // Ogni pezzo porta il suo "·" in fondo, così una riga che va a capo non comincia mai con un punto.
  const pezzi: { id: string; testo: string }[] = [
    ...(feste ? [{ id: "menu-feste-scheda", testo: `🎄 ${feste.prezzo}, ${feste.dettagli.join("\u00a0· ")}` }] : prezzo && !proposta ? [{ id: "prezzo-locale", testo: `💶 ${prezzo}` }] : []),
    ...(proposta ? [{ id: "proposta-scheda", testo: `🍽️ ${fraseProposta(proposta)}` }] : []),
    ...(glutine ? [{ id: "glutine-locale", testo: `🌾 ${glutine}` }] : []),
    ...(posto ? [{ id: "posto-stasera", testo: `🌙 ${posto}` }] : []),
  ];
  return (
    <span data-testid="parola-locale" title={frasePrezzo(info?.prezzo) ?? undefined} className={`inline-flex flex-wrap items-center gap-x-1 ${pezzi.length > 1 || feste || proposta ? "rounded-btn py-[3px]" : "rounded-pill py-0.5"} bg-accent-light px-2.5 text-xs font-display font-semibold text-accent`}>
      {pezzi.map((x) => (
        <span key={x.id}><span data-testid={x.id}>{x.testo}</span><span aria-hidden className="font-sans font-normal text-text-muted">{"\u00a0·"}</span></span>
      ))}
      <span className="font-sans font-normal text-text-muted">dice il locale</span>
    </span>
  );
}

/** Le regole del locale per i gruppi (PROPOSTE.md 95), solo per chi organizza una tavolata (`persone` ≥ 6):
 *  "👥 Tavolate fino a 14 · caparra da 10 persone · disdetta gratis 48 ore prima · dice il locale".
 *  Se il gruppo supera il massimo, prima la frase che lo dice. Senza dati del titolare niente (mai indovinate). */
export function TavolateRiga({ info, persone, gruppo = false, className = "" }: { info: InfoLocale | null; persone: number | null | undefined; gruppo?: boolean; className?: string }) {
  // Bocciata due volte (28/11): spenta per tutti, si prova con ?beta=tavolate.
  const acceso = useOptIn("tavolate");
  // Sesto revisore 28/11 (CEO): il numero di persone letto da una frase libera non è mai affidabile ("15 colleghi e 2
  // clienti", "8-10 persone", "sala fino a 30 persone"). Dalla ricerca (`gruppo`) solo le regole del locale, senza
  // "Siete in N"; il numero e "siete troppi" solo da un dato vero (`persone`: prenotazione o tavolo del voto).
  const n = persone != null && persone >= TAVOLATA_DA ? persone : null;
  if (!acceso || (!n && !gruppo) || !info?.verificato || !info.tavolate) return null;
  const t = pulisciTavolate(info.tavolate.max, info.tavolate.caparra, info.tavolate.disdetta, info.tavolate.at);
  const pezzi = n ? pezziSenzaDoppione(t, n) : pezziTavolate(t);
  const troppi = n ? troppiPer(t, n) : null;
  if (!pezzi.length && !troppi) return null;
  return (
    <p data-testid="tavolate-scheda" className={`text-[13px] font-sans leading-snug text-text ${className}`}>
      {troppi && <span data-testid="tavolate-troppi" className="block font-display font-semibold text-error">{troppi}</span>}
      {pezzi.length > 0 && <span aria-hidden>👥 </span>}
      {pezzi.length > 0 && <span className="font-display font-semibold text-brand">{pezzi.join("\u00a0· ")}</span>}
      <span className="text-text-muted">{pezzi.length ? "\u00a0· dice il locale" : "dice il locale"}</span>
    </p>
  );
}

export default function PostoLocale({ venueId, prezzo = null }: { venueId: string; prezzo?: InfoLocale["prezzo"] }) {
  const letta = useInfoLocale(venueId);
  // Pagina pubblica: il prezzo arriva già dal server (niente salto della pagina, e resta anche se la richiesta fallisce).
  const info: InfoLocale | null = prezzo ? { verificato: true, giorni: letta?.giorni ?? [], at: letta?.at ?? null, prezzo, feste: letta?.feste ?? null, glutine: letta?.glutine ?? null, proposta: letta?.proposta ?? null } : letta;
  // Pagina pubblica del locale: anche il prezzo a testa del titolare (PROPOSTE.md 65), nello stesso riquadro di "c'è posto".
  const conPrezzo = !!(info?.verificato && frasePrezzo(info.prezzo));
  const conFeste = !!festeDi(info);
  if (!frasePosto(info) && !conPrezzo && !conFeste && !glutineDi(info) && !propostaDi(info)) return null;
  return (
    <p data-testid="posto-locale" className="mt-2 flex flex-wrap items-center gap-1.5">
      <PrezzoLocale info={info} />
      <PostoPillola info={info} conPrezzo />
    </p>
  );
}

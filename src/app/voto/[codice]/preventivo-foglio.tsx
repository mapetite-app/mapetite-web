"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, MapPin, MessageCircle, Minus, Phone, Plus, X } from "lucide-react";
import { loadBookings, telHref, whatsappNumber } from "@/lib/booking";
import { trackFeature } from "@/lib/track";
import { PERSONE_MAX, PERSONE_MIN, giornoRoma, type VotoPosto, type VotoStato } from "@/lib/voto-gruppo";
import { BUDGET, ESIGENZE, giornoEsteso, messaggioPreventivo, personeIniziali, type Budget, type Esigenza, type Pasto } from "@/lib/preventivo";

// "Chiedi un preventivo" (proposta 98): il foglio di chi organizza. Scelte a tocco, il messaggio si scrive da solo e
// lo manda lui dal suo telefono. Il telefono del locale è quello ricordato da "Manda al gruppo" (solo per 2 giorni,
// solo sul telefono di chi ha creato il voto): senza, si copia il messaggio e si apre il locale su Maps.
// Niente si indovina: senza giorno "nei prossimi giorni", senza pranzo/cena "per un gruppo".

const romaOra = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const pastoDa = (ora: string | null | undefined): Pasto | null => (ora && /^\d{1,2}:\d{2}$/.test(ora) ? (Number(ora.split(":")[0]) < 16 ? "pranzo" : "cena") : null);

export default function PreventivoFoglio({ stato, posto, telefono, nome, onChiesto, onClose }: {
  stato: VotoStato; posto: VotoPosto; telefono: string | null; nome: string; onChiesto: () => void; onClose: () => void;
}) {
  const oggi = giornoRoma(new Date());
  const domani = giornoRoma(new Date(), 1);
  const votanti = new Set(stato.voti.map((v) => v.nome)).size;
  // Precompilato solo da quello che il gruppo ha già deciso: il tavolo fissato, poi la prenotazione fatta con
  // Mapetite. Se no nessun giorno e nessun pasto, e le persone almeno quante hanno votato.
  const [prima] = useState(() => {
    const t = stato.tavolo;
    if (t && t.posto === posto.id) {
      const d = new Date(t.alle);
      const ora = romaOra.format(d);
      return { giorno: giornoRoma(d) as string | null, ora: ora as string | null, pasto: pastoDa(ora), persone: t.persone };
    }
    try {
      const b = loadBookings().filter((x) => (x.placeId === posto.gid || x.placeId === posto.id) && x.date && x.date >= oggi).sort((a, z) => z.createdAt - a.createdAt)[0];
      if (b?.date) return { giorno: b.date as string | null, ora: b.time ?? null, pasto: null as Pasto | null, persone: Math.min(PERSONE_MAX, Math.max(PERSONE_MIN, b.people ?? 0, votanti)) };
    } catch { /* storage non disponibile */ }
    return { giorno: null as string | null, ora: null as string | null, pasto: null as Pasto | null, persone: personeIniziali(votanti, PERSONE_MIN, PERSONE_MAX) };
  });
  const [giorno, setGiorno] = useState<string | null>(prima.giorno);
  const [pasto, setPasto] = useState<Pasto | null>(prima.pasto);
  const [persone, setPersone] = useState(prima.persone);
  const [budget, setBudget] = useState<Budget | null | undefined>(undefined);
  const [esigenze, setEsigenze] = useState<Esigenza[]>([]);
  const [copiato, setCopiato] = useState(false);
  const [chiamato, setChiamato] = useState(false);
  const foglio = useRef<HTMLDivElement>(null);
  const altro = giorno != null && giorno !== oggi && giorno !== domani;
  // L'ora del tavolo resta anche cambiando giorno (il messaggio la scrive solo insieme a un giorno).
  const testo = messaggioPreventivo({ giorno, ora: prima.ora, pasto, persone, budget: budget ?? null, esigenze, nome });
  const wa = whatsappNumber(telefono);
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(posto.nome)}${posto.gid ? `&query_place_id=${encodeURIComponent(posto.gid)}` : ""}`;

  // Il fuoco va nel foglio (Esc chiude) e la pagina sotto non scorre.
  // Alla chiusura il fuoco torna al tasto che ha aperto il foglio.
  useEffect(() => {
    const tasto = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    foglio.current?.focus();
    const prima = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prima;
      if (tasto?.isConnected) tasto.focus({ preventScroll: true });
    };
  }, []);

  const fatto = (via: string) => {
    trackFeature("preventivo", { stato: "chiesto", contesto: via, risultati: persone });
    onChiesto();
  };
  const copia = async () => {
    // Copiare non vuol dire aver mandato: il segno "chiesto" lo mette chi organizza, col tasto sotto.
    try { await navigator.clipboard.writeText(testo); setCopiato(true); trackFeature("preventivo", { stato: "copiato" }); } catch { /* resta da leggere nell'anteprima */ }
  };
  const tocca = (e: Esigenza) => setEsigenze((xs) => (xs.includes(e) ? xs.filter((x) => x !== e) : [...xs, e]));
  // Un secondo tocco sulla scelta fatta la toglie: si può sempre tornare a "non detto".
  const sceltaGiorno = (g: string) => setGiorno((x) => (x === g ? null : g));
  const sceltaPasto = (p: Pasto) => setPasto((x) => (x === p ? null : p));

  const chip = (sel: boolean) => `flex min-h-11 items-center justify-center gap-1 rounded-pill px-4 font-display text-sm font-semibold ${sel ? "bg-brand text-white" : "border border-border bg-bg text-text"}`;
  const etichetta = "text-[12px] font-display font-semibold uppercase tracking-wide text-text-muted";
  const primario = "flex min-h-12 basis-full items-center justify-center gap-1.5 rounded-pill bg-brand px-3 font-display text-[15px] font-semibold text-white active:scale-[0.98]";
  const secondario = "flex min-h-12 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-pill border border-border bg-bg px-3 font-display text-[15px] font-semibold text-brand active:scale-[0.98]";
  // La prima via è quella forte, a tutta larghezza: WhatsApp se c'è un cellulare, se no la chiamata; senza telefono
  // Copia e, accanto, "Apri su Maps" (lì c'è il numero del locale).
  const forte = wa ? "wa" : telefono ? "tel" : "copia";

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        ref={foglio}
        role="dialog"
        aria-modal="true"
        aria-label={`Chiedi un preventivo a ${posto.nome}`}
        data-testid="preventivo-foglio"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-[1.5rem] bg-bg shadow-float outline-none"
      >
        {/* Il contenuto scorre; i tasti stanno sotto, fuori dallo scorrimento, e non coprono mai l'anteprima. */}
        <div data-testid="preventivo-corpo" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3 pt-3">
          <div aria-hidden className="mx-auto mb-2 h-1 w-10 rounded-full bg-border" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-display font-semibold uppercase tracking-wide text-accent">Chiedi un preventivo</p>
              <h2 className="mt-0.5 font-title text-2xl font-semibold leading-tight text-text">{posto.nome}</h2>
            </div>
            <button type="button" onClick={onClose} aria-label="Chiudi" data-testid="preventivo-chiudi" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-text-muted">
              <X size={18} />
            </button>
          </div>

          <p className={`${etichetta} mt-4`}>Quando</p>
          <div role="radiogroup" aria-label="Giorno" className="mt-1.5 flex flex-wrap gap-2">
            <button type="button" role="radio" aria-checked={giorno === oggi} data-testid="preventivo-oggi" onClick={() => sceltaGiorno(oggi)} className={chip(giorno === oggi)}>Oggi</button>
            <button type="button" role="radio" aria-checked={giorno === domani} data-testid="preventivo-domani" onClick={() => sceltaGiorno(domani)} className={chip(giorno === domani)}>Domani</button>
            <label className={`${chip(altro)} relative cursor-pointer`}>
              <span>{altro && giorno ? (giornoEsteso(giorno) ?? "Altro giorno") : "Altro giorno"}</span>
              <input type="date" data-testid="preventivo-data" aria-label="Altro giorno" min={oggi} value={giorno ?? ""} onChange={(e) => setGiorno(e.target.value || null)} className="absolute inset-0 cursor-pointer opacity-0" />
            </label>
          </div>
          <div role="radiogroup" aria-label="Pranzo o cena" className="mt-2 flex gap-2">
            {(["pranzo", "cena"] as const).map((p) => (
              <button key={p} type="button" role="radio" aria-checked={pasto === p} data-testid="preventivo-pasto" data-id={p} onClick={() => sceltaPasto(p)} className={chip(pasto === p)}>{p === "pranzo" ? "Pranzo" : "Cena"}</button>
            ))}
          </div>

          <div className="mt-3 flex min-h-12 items-center justify-between rounded-pill border border-border bg-bg px-1.5" role="group" aria-label="Persone">
            <button type="button" aria-label="Una persona in meno" data-testid="preventivo-meno" disabled={persone <= PERSONE_MIN} onClick={() => setPersone((n) => Math.max(PERSONE_MIN, n - 1))} className="flex h-11 w-11 items-center justify-center rounded-full text-brand disabled:opacity-40"><Minus size={16} /></button>
            <span data-testid="preventivo-persone" className="whitespace-nowrap font-display text-[15px] font-semibold text-text">{persone} persone</span>
            <button type="button" aria-label="Una persona in più" data-testid="preventivo-piu" disabled={persone >= PERSONE_MAX} onClick={() => setPersone((n) => Math.min(PERSONE_MAX, n + 1))} className="flex h-11 w-11 items-center justify-center rounded-full text-brand disabled:opacity-40"><Plus size={16} /></button>
          </div>

          <p className={`${etichetta} mt-4`}>Budget a testa</p>
          <div role="radiogroup" aria-label="Budget a testa" className="mt-1.5 flex flex-wrap gap-2">
            {BUDGET.map((b) => (
              <button key={b.label} type="button" role="radio" aria-checked={budget === b.id} data-testid="preventivo-budget" data-id={b.id ?? "nonso"} onClick={() => setBudget(b.id)} className={chip(budget === b.id)}>{b.label}</button>
            ))}
          </div>

          <p className={`${etichetta} mt-4`}>Alcuni di noi sono</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {ESIGENZE.map((e) => {
              const sel = esigenze.includes(e.id);
              return (
                <button key={e.id} type="button" aria-pressed={sel} data-testid="preventivo-esigenza" data-id={e.id} onClick={() => tocca(e.id)} className={chip(sel)}>
                  {sel && <Check size={14} aria-hidden />}{e.label}
                </button>
              );
            })}
          </div>

          <p data-testid="preventivo-testo" className="mt-4 rounded-card bg-surface p-3.5 text-sm font-sans italic leading-relaxed text-text">“{testo}”</p>
        </div>

        <div data-testid="preventivo-azioni" className="shrink-0 border-t border-border px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          <div className="flex flex-wrap gap-2">
            {wa && (
              <a href={`https://wa.me/${wa}?text=${encodeURIComponent(testo)}`} target="_blank" rel="noopener noreferrer" data-testid="preventivo-whatsapp" onClick={() => { fatto("whatsapp"); onClose(); }} className={forte === "wa" ? primario : secondario}>
                <MessageCircle size={16} aria-hidden /> WhatsApp
              </a>
            )}
            {telefono && (
              <a href={telHref(telefono)} data-testid="preventivo-chiama" onClick={() => { setChiamato(true); trackFeature("preventivo", { stato: "chiamato" }); }} className={forte === "tel" ? primario : secondario}>
                <Phone size={16} aria-hidden /> Chiama
              </a>
            )}
            <button type="button" data-testid="preventivo-copia" onClick={() => void copia()} className={forte === "copia" ? primario.replace("basis-full", "flex-1") : secondario}>
              {copiato ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copiato ? "Copiato" : "Copia"}
            </button>
            {!telefono && (
              <a href={maps} target="_blank" rel="noopener noreferrer" data-testid="preventivo-maps" className={secondario}>
                <MapPin size={16} aria-hidden /> Apri su Maps
              </a>
            )}
          </div>
          {(chiamato || copiato) && (
            <button type="button" data-testid="preventivo-segna" onClick={() => { fatto(chiamato ? "telefono" : "copiato"); onClose(); }} className="mt-2 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-pill bg-surface px-4 font-display text-sm font-semibold text-brand">
              <Check size={15} aria-hidden /> Segna come chiesto
            </button>
          )}
          <p data-testid="preventivo-nota" className="mt-1.5 text-center text-[12px] font-sans text-text-muted">
            {telefono ? "Lo mandi tu dal tuo telefono: Mapetite non invia niente." : "Copia il messaggio e mandalo al locale."}
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

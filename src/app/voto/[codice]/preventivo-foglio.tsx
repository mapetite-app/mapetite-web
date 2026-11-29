"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, MessageCircle, Minus, Phone, Plus, X } from "lucide-react";
import { loadBookings, telHref, whatsappNumber } from "@/lib/booking";
import { trackFeature } from "@/lib/track";
import { PERSONE_MAX, PERSONE_MIN, giornoRoma, type VotoPosto, type VotoStato } from "@/lib/voto-gruppo";
import { BUDGET, ESIGENZE, giornoEsteso, messaggioPreventivo, type Budget, type Esigenza } from "@/lib/preventivo";

// "Chiedi un preventivo" (proposta 98): il foglio di chi organizza. Quattro scelte a tocco, il messaggio si scrive
// da solo e lo manda lui dal suo telefono. Il telefono del locale è quello ricordato da "Manda al gruppo".

const romaOra = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export default function PreventivoFoglio({ stato, posto, telefono, nome, onChiesto, onClose }: {
  stato: VotoStato; posto: VotoPosto; telefono: string | null; nome: string; onChiesto: () => void; onClose: () => void;
}) {
  const oggi = giornoRoma(new Date());
  const domani = giornoRoma(new Date(), 1);
  // Precompilato: dal tavolo fissato, poi dalla prenotazione fatta con Mapetite, se no oggi e chi ha votato.
  const [prima] = useState(() => {
    const t = stato.tavolo;
    if (t && t.posto === posto.id) {
      const d = new Date(t.alle);
      return { giorno: giornoRoma(d), ora: romaOra.format(d) as string | null, persone: t.persone };
    }
    try {
      const b = loadBookings().filter((x) => (x.placeId === posto.gid || x.placeId === posto.id) && x.date && x.date >= oggi).sort((a, z) => z.createdAt - a.createdAt)[0];
      if (b?.date) return { giorno: b.date, ora: null, persone: Math.min(PERSONE_MAX, Math.max(PERSONE_MIN, b.people ?? 2)) };
    } catch { /* storage non disponibile */ }
    const votanti = new Set(stato.voti.map((v) => v.nome)).size;
    return { giorno: oggi, ora: null, persone: Math.min(PERSONE_MAX, Math.max(PERSONE_MIN, t?.persone ?? votanti)) };
  });
  const [giorno, setGiorno] = useState(prima.giorno);
  const [persone, setPersone] = useState(prima.persone);
  const [budget, setBudget] = useState<Budget | null | undefined>(undefined);
  const [esigenze, setEsigenze] = useState<Esigenza[]>([]);
  const [copiato, setCopiato] = useState(false);
  const altro = giorno !== oggi && giorno !== domani;
  // L'ora si scrive solo se il giorno è ancora quello del tavolo.
  const ora = giorno === prima.giorno ? prima.ora : null;
  const testo = messaggioPreventivo({ giorno, ora, persone, budget: budget ?? null, esigenze, nome });
  const wa = whatsappNumber(telefono);

  const fatto = (via: string) => {
    trackFeature("preventivo", { stato: "chiesto", contesto: via, risultati: persone });
    onChiesto();
  };
  const copia = async () => {
    try { await navigator.clipboard.writeText(testo); setCopiato(true); fatto("copiato"); } catch { /* resta da leggere nell'anteprima */ }
  };
  const tocca = (e: Esigenza) => setEsigenze((xs) => (xs.includes(e) ? xs.filter((x) => x !== e) : [...xs, e]));

  const chip = (sel: boolean) => `flex min-h-11 items-center justify-center gap-1 rounded-pill px-4 font-display text-sm font-semibold ${sel ? "bg-brand text-white" : "border border-border bg-bg text-text"}`;
  const etichetta = "text-[12px] font-display font-semibold uppercase tracking-wide text-text-muted";
  const primario = "flex min-h-12 basis-full items-center justify-center gap-1.5 rounded-pill bg-brand px-3 font-display text-[15px] font-semibold text-white active:scale-[0.98]";
  const secondario = "flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-pill border border-border bg-bg px-3 font-display text-[15px] font-semibold text-brand active:scale-[0.98]";
  // La prima via è quella forte, a tutta larghezza: WhatsApp se c'è un cellulare, se no la chiamata, se no copia.
  const forte = wa ? "wa" : telefono ? "tel" : "copia";

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40" onClick={onClose} onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Chiedi un preventivo a ${posto.nome}`}
        data-testid="preventivo-foglio"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[1.5rem] bg-bg px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 shadow-float"
      >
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
          <button type="button" role="radio" aria-checked={giorno === oggi} data-testid="preventivo-oggi" onClick={() => setGiorno(oggi)} className={chip(giorno === oggi)}>Oggi</button>
          <button type="button" role="radio" aria-checked={giorno === domani} data-testid="preventivo-domani" onClick={() => setGiorno(domani)} className={chip(giorno === domani)}>Domani</button>
          <label className={`${chip(altro)} relative cursor-pointer`}>
            <span>{altro ? (giornoEsteso(giorno) ?? "Altro giorno") : "Altro giorno"}</span>
            <input type="date" data-testid="preventivo-data" aria-label="Altro giorno" min={oggi} value={giorno} onChange={(e) => { if (e.target.value) setGiorno(e.target.value); }} className="absolute inset-0 cursor-pointer opacity-0" />
          </label>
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

        {/* I tasti restano in vista anche a 360 px, dove il foglio scorre. */}
        <div data-testid="preventivo-azioni" className="sticky bottom-0 -mx-4 mt-1 bg-bg px-4 pb-1 pt-2">
          <div className="flex flex-wrap gap-2">
            {wa && (
              <a href={`https://wa.me/${wa}?text=${encodeURIComponent(testo)}`} target="_blank" rel="noopener noreferrer" data-testid="preventivo-whatsapp" onClick={() => { fatto("whatsapp"); onClose(); }} className={forte === "wa" ? primario : secondario}>
                <MessageCircle size={16} aria-hidden /> WhatsApp
              </a>
            )}
            {telefono && (
              <a href={telHref(telefono)} data-testid="preventivo-chiama" onClick={() => trackFeature("preventivo", { stato: "chiamato" })} className={forte === "tel" ? primario : secondario}>
                <Phone size={16} aria-hidden /> Chiama
              </a>
            )}
            <button type="button" data-testid="preventivo-copia" onClick={() => void copia()} className={forte === "copia" ? primario : secondario}>
              {copiato ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copiato ? "Copiato" : "Copia"}
            </button>
          </div>
          <p className="mt-1.5 text-center text-[12px] font-sans text-text-muted">Lo mandi tu dal tuo telefono: Mapetite non invia niente.</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

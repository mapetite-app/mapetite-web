"use client";

import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { useOptIn } from "@/lib/beta";
import { DISDETTA_ORE, TAVOLATE_MAX, TAVOLATE_MIN, pezziTavolate, pulisciTavolate, type Tavolate } from "@/lib/tavolate";

// "Per le tavolate" nel pannello del ristoratore (PROPOSTE.md, proposta 95): tre scelte a tocco, niente testo libero.
// Le vede solo chi organizza un gruppo (ricerca per 6 o più, prenotazione di gruppo, pagina del voto): "Tavolate fino
// a 14 · caparra da 10 persone · disdetta gratis 48 ore prima · dice il locale". Toccare di nuovo una scelta già
// premuta la toglie ("non lo dico"). Nell'esempio dimostrativo si prova ma non si salva.
type Stato = { max: number | null; caparra: number | null; disdetta: number | null };
const chiave = (t: Stato | Tavolate | null) => (t ? `${t.max}|${t.caparra}|${t.disdetta}` : "");
const chip = (on: boolean) => `min-h-11 min-w-0 rounded-btn border px-2 text-sm font-display font-semibold active:scale-95 ${on ? "border-brand bg-brand text-white" : "border-border bg-white text-brand"}`;

function Contatore({ valore, min, max, onCambia, testId, etichetta }: { valore: number; min: number; max: number; onCambia: (n: number) => void; testId: string; etichetta: string }) {
  return (
    <div role="group" aria-label={etichetta} className="flex min-h-11 min-w-0 flex-1 items-center justify-between rounded-btn border border-brand bg-white px-1">
      <button type="button" aria-label="Una persona in meno" data-testid={`${testId}-meno`} disabled={valore <= min} onClick={() => onCambia(valore - 1)} className="flex h-11 w-11 items-center justify-center rounded-full text-brand disabled:opacity-40"><Minus size={16} /></button>
      <span data-testid={`${testId}-n`} className="whitespace-nowrap font-display text-sm font-semibold text-text">{valore} persone</span>
      <button type="button" aria-label="Una persona in più" data-testid={`${testId}-piu`} disabled={valore >= max} onClick={() => onCambia(valore + 1)} className="flex h-11 w-11 items-center justify-center rounded-full text-brand disabled:opacity-40"><Plus size={16} /></button>
    </div>
  );
}

export default function TavolateModulo({ placeId, iniziale, verificato, demo }: { placeId: string; iniziale: Tavolate | null; verificato: boolean; demo: boolean }) {
  const [scelta, setScelta] = useState<Stato>({ max: iniziale?.max ?? null, caparra: iniziale?.caparra ?? null, disdetta: iniziale?.disdetta ?? null });
  const [salvato, setSalvato] = useState<Tavolate | null>(iniziale);
  const [stato, setStato] = useState<"fermo" | "salvo" | "fatto" | "errore">("fermo");
  const [errore, setErrore] = useState<string | null>(null);

  if (!verificato) return <p className="text-sm font-sans text-text-muted">Si accende quando il locale è verificato.</p>;

  const pulito = pulisciTavolate(scelta.max, scelta.caparra, scelta.disdetta, new Date().toISOString());
  const cambiato = chiave(pulito) !== chiave(salvato);
  const cambia = (x: Partial<Stato>) => {
    setScelta((p) => {
      const n = { ...p, ...x };
      // La caparra "da N" non supera mai il massimo delle tavolate.
      if (n.max != null && n.caparra != null && n.caparra > n.max) n.caparra = n.max;
      return n;
    });
    setStato("fermo");
  };

  const salva = async (t: Tavolate | null) => {
    const metti = (f: Tavolate | null) => {
      setSalvato(f);
      setScelta({ max: f?.max ?? null, caparra: f?.caparra ?? null, disdetta: f?.disdetta ?? null });
      setStato("fatto");
    };
    if (demo) { metti(t); return; }
    setStato("salvo");
    setErrore(null);
    try {
      const r = await fetch("/api/ristoratore/serate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: placeId, tavolate: t ? { max: t.max, caparra: t.caparra, disdetta: t.disdetta } : null }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(typeof j.error === "string" ? j.error : "Non sono riuscito a salvare.");
      metti(j.tavolate ? pulisciTavolate(j.tavolate.max, j.tavolate.caparra, j.tavolate.disdetta, j.tavolate.at) : null);
    } catch (e) {
      setErrore(e instanceof Error ? e.message : "Non sono riuscito a salvare.");
      setStato("errore");
    }
  };

  const conCaparra = scelta.caparra != null && scelta.caparra > 0;
  const tetto = scelta.max ?? TAVOLATE_MAX;
  const pezzi = pezziTavolate(cambiato ? pulito : salvato);
  return (
    <div data-testid="tavolate-modulo">
      <p className="text-sm font-sans text-text">Tavolate fino a</p>
      <div className="mt-1.5 flex gap-1.5">
        {scelta.max == null ? (
          <button type="button" data-testid="tavolate-max-metti" onClick={() => cambia({ max: 12 })} className={`${chip(false)} flex-1`}>Dillo</button>
        ) : (
          <>
            <Contatore etichetta="Tavolate fino a" testId="tavolate-max" valore={scelta.max} min={TAVOLATE_MIN} max={TAVOLATE_MAX} onCambia={(n) => cambia({ max: n })} />
            <button type="button" data-testid="tavolate-max-togli" aria-label="Non dire il massimo" onClick={() => cambia({ max: null })} className="min-h-11 px-2 text-sm font-display font-semibold text-text-muted underline underline-offset-2">Togli</button>
          </>
        )}
      </div>

      <p className="mt-3 text-sm font-sans text-text">Caparra</p>
      <div role="group" aria-label="Caparra" className="mt-1.5 grid grid-cols-2 gap-1.5">
        <button type="button" aria-pressed={scelta.caparra === 0} data-testid="tavolate-caparra-no" onClick={() => cambia({ caparra: scelta.caparra === 0 ? null : 0 })} className={chip(scelta.caparra === 0)}>Senza caparra</button>
        <button type="button" aria-pressed={conCaparra} data-testid="tavolate-caparra-si" onClick={() => cambia({ caparra: conCaparra ? null : Math.min(10, tetto) })} className={chip(conCaparra)}>Per i gruppi</button>
      </div>
      {conCaparra && (
        <div className="mt-1.5 flex items-center gap-2">
          <span className="shrink-0 text-sm font-sans text-text-muted">da</span>
          <Contatore etichetta="Caparra da" testId="tavolate-caparra" valore={scelta.caparra!} min={2} max={tetto} onCambia={(n) => cambia({ caparra: n })} />
        </div>
      )}

      <p className="mt-3 text-sm font-sans text-text">Disdetta gratis: quante ore prima</p>
      <div role="group" aria-label="Disdetta gratis: quante ore prima" className="mt-1.5 grid grid-cols-3 gap-1.5">
        {DISDETTA_ORE.map((h) => (
          <button key={h} type="button" aria-pressed={scelta.disdetta === h} data-testid={`tavolate-disdetta-${h}`} onClick={() => cambia({ disdetta: scelta.disdetta === h ? null : h })} className={chip(scelta.disdetta === h)}>
            {h} ore
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" data-testid="tavolate-salva" disabled={!cambiato || stato === "salvo" || !pulito} onClick={() => salva(pulito)}
          className="min-h-11 rounded-pill bg-accent px-5 text-sm font-display font-semibold text-white active:scale-95 disabled:opacity-40">
          {stato === "salvo" ? "Salvo…" : "Salva"}
        </button>
        {salvato && (!cambiato || !pulito) && stato !== "salvo" && (
          <button type="button" data-testid="tavolate-togli" onClick={() => salva(null)} className="min-h-11 px-2 text-sm font-display font-semibold text-text-muted underline underline-offset-2">
            Togli tutto
          </button>
        )}
        {stato === "fatto" && !cambiato && (
          <span role="status" className="inline-flex items-center gap-1 text-sm font-sans text-success">
            <Check size={16} aria-hidden /> {demo ? "Fatto (esempio: non si salva)" : "Salvato"}
          </span>
        )}
        {stato === "errore" && errore && <span role="alert" className="text-sm font-sans text-error">{errore}</span>}
      </div>
      <p data-testid="tavolate-anteprima" className="mt-3 text-xs font-sans leading-snug text-text-muted">
        {pezzi.length ? (
          <>A chi organizza un gruppo: <strong className="font-display text-text">👥 {pezzi.join(" · ")}</strong> · dice il locale.</>
        ) : (
          "Niente detto: chi organizza un gruppo non vede nessuna regola."
        )}
      </p>
    </div>
  );
}

/** Spenta per tutti dopo due bocciature (28/11): la sezione del pannello si vede solo con ?beta=tavolate. */
export function SoloConTavolate({ children }: { children: React.ReactNode }) {
  return useOptIn("tavolate") ? <>{children}</> : null;
}

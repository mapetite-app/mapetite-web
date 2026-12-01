"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { GIORNI_SETTIMANA, ORDINE_PANNELLO, PROPOSTE_FISSE, fraseProposta, prezzoMinProposta, prezzoMaxProposta, propostaAttuale, pulisciProposta, testoProposta, type PropostaGiorno } from "@/lib/proposta-giorno";

// "Il martedì da noi" nel pannello del ristoratore (PROPOSTE.md, proposta 101): un giorno, cosa propone, quanto costa.
// Chi ha salvato il locale la vede in "Stasera dove andiamo?" quel giorno, e chi apre la scheda nel riquadro del
// titolare, con "dice il locale". Dopo 8 settimane senza riconferma sparisce: "Riconferma" la rimette in vista.
// Nell'esempio dimostrativo si prova ma non si salva.
const cifre = (v: string, n: number) => v.replace(/[^0-9]/g, "").slice(0, n);
const chiave = (p: Pick<PropostaGiorno, "giorno" | "testo" | "prezzo"> | null) => (p ? `${p.giorno}|${p.testo}|${p.prezzo}` : "");
const ABBR = ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"];

export default function PropostaGiornoModulo({ placeId, iniziale, verificato, demo }: { placeId: string; iniziale: PropostaGiorno | null; verificato: boolean; demo: boolean }) {
  const [giorno, setGiorno] = useState<number | null>(iniziale?.giorno ?? null);
  const [testo, setTesto] = useState(iniziale?.testo ?? "");
  const [prezzo, setPrezzo] = useState(iniziale ? String(iniziale.prezzo) : "");
  const [salvato, setSalvato] = useState<PropostaGiorno | null>(iniziale);
  const [stato, setStato] = useState<"fermo" | "salvo" | "fatto" | "errore">("fermo");
  const [errore, setErrore] = useState<string | null>(null);
  const [uscito, setUscito] = useState(false);

  if (!verificato) return <p className="text-sm font-sans text-text-muted">Si accende quando il locale è verificato.</p>;

  const vuoto = giorno == null && testo.trim() === "" && prezzo === "";
  const pulito = vuoto ? null : pulisciProposta(giorno, testo, prezzo, new Date().toISOString());
  const valido = vuoto || pulito != null;
  const cambiato = valido && chiave(pulito) !== chiave(salvato);
  const scaduta = !!salvato && !propostaAttuale(salvato);
  const avviso = !valido && uscito
    ? giorno == null ? "Scegli il giorno."
      : !testo ? "Scegli cosa proponi."
        : `Prezzo a persona tra ${prezzoMinProposta(testo)} e ${prezzoMaxProposta(testo)} €.`
    : null;

  const salva = async (p: PropostaGiorno | null) => {
    if (demo) {
      setSalvato(p ? { ...p, at: new Date().toISOString() } : null);
      setGiorno(p?.giorno ?? null);
      setTesto(p?.testo ?? "");
      setPrezzo(p ? String(p.prezzo) : "");
      setStato("fatto");
      return;
    }
    setStato("salvo");
    setErrore(null);
    try {
      const r = await fetch("/api/ristoratore/serate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: placeId, proposta: p ? { giorno: p.giorno, testo: p.testo, prezzo: p.prezzo } : null }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(typeof j.error === "string" ? j.error : "Non sono riuscito a salvare.");
      const n = j.proposta ? pulisciProposta(j.proposta.giorno, j.proposta.testo, j.proposta.prezzo, j.proposta.at) : null;
      setSalvato(n);
      setGiorno(n?.giorno ?? null);
      setTesto(n?.testo ?? "");
      setPrezzo(n ? String(n.prezzo) : "");
      setStato("fatto");
    } catch (e) {
      setErrore(e instanceof Error ? e.message : "Non sono riuscito a salvare.");
      setStato("errore");
    }
  };

  const campo = "min-h-11 rounded-card border border-border bg-white px-3 text-sm font-sans text-text";
  const daMostrare = cambiato ? pulito : salvato;
  const riga = daMostrare ? testoProposta(daMostrare) : null;
  return (
    <div data-testid="proposta-giorno">
      <div className="grid grid-cols-4 gap-1" role="group" aria-label="Giorno della proposta">
        {ORDINE_PANNELLO.map((g) => {
          const on = giorno === g;
          return (
            <button key={g} type="button" aria-pressed={on} aria-label={GIORNI_SETTIMANA[g]} data-testid="proposta-giorno-tasto"
              onClick={() => { setGiorno(on ? null : g); setStato("fermo"); }}
              className={`min-h-11 min-w-11 rounded-btn border px-1 text-sm font-display font-semibold active:scale-95 ${on ? "border-brand bg-brand text-white" : "border-border bg-white text-brand"}`}>
              {ABBR[g]}
            </button>
          );
        })}
      </div>
      {/* Niente testo libero (secondo revisore 30/11): una scelta dall'elenco, come gli altri moduli del pannello. */}
      {/* Due colonne (minori della 101, 1/12): a capo libero "Menu degustazione" restava da solo in una riga. */}
      <div className="mt-3 grid grid-cols-2 gap-1.5" role="group" aria-label="Cosa proponi quel giorno">
        {PROPOSTE_FISSE.map((x) => {
          const on = testo === x;
          return (
            <button key={x} type="button" aria-pressed={on} data-testid="proposta-cosa" onClick={() => { setTesto(on ? "" : x); setStato("fermo"); }}
              className={`min-h-11 rounded-btn border px-2 py-1 text-sm font-sans leading-tight active:scale-95 ${on ? "border-brand bg-brand text-white" : "border-border bg-white text-text"}`}>
              {x.charAt(0).toUpperCase() + x.slice(1)}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2 text-sm font-sans text-text">
          A persona
          <input type="text" inputMode="numeric" pattern="[0-9]*" data-testid="proposta-prezzo" aria-label="Prezzo a persona della proposta (euro)" value={prezzo}
            onChange={(e) => { setPrezzo(cifre(e.target.value, 3)); setStato("fermo"); setUscito(false); }} onBlur={() => setUscito(true)} className={`${campo} w-20`} />
          €
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" data-testid="proposta-salva" disabled={!(cambiato || (scaduta && valido && !vuoto)) || stato === "salvo"} onClick={() => salva(pulito)}
          className="min-h-11 rounded-pill bg-accent px-5 text-sm font-display font-semibold text-white active:scale-95 disabled:opacity-40">
          {stato === "salvo" ? "Salvo…" : scaduta && !cambiato ? "Riconferma" : "Salva"}
        </button>
        {salvato && valido && !cambiato && stato !== "salvo" && (
          <button type="button" data-testid="proposta-togli" onClick={() => salva(null)} className="min-h-11 px-2 text-sm font-display font-semibold text-text-muted underline underline-offset-2">
            Togli
          </button>
        )}
        {stato === "fatto" && !cambiato && (
          <span role="status" className="inline-flex items-center gap-1 text-sm font-sans text-success">
            <Check size={16} aria-hidden /> {demo ? "Fatto (esempio: non si salva)" : "Salvato"}
          </span>
        )}
        {stato === "errore" && errore && <span role="alert" className="text-sm font-sans text-error">{errore}</span>}
        {avviso && <span role="alert" className="text-sm font-sans text-error">{avviso}</span>}
      </div>
      <p data-testid="proposta-anteprima" className="mt-3 text-xs font-sans leading-snug text-text-muted">
        {riga && daMostrare ? (
          scaduta && !cambiato
            ? <>Non più in vista: è di più di 8 settimane fa. Se vale ancora, tocca Riconferma.</>
            : !valido
              ? <>Ora in vista, finché non salvi: <strong className="font-display text-text">🍽️ {fraseProposta(daMostrare)}</strong> · dice il locale.</>
            : <>Nella tua scheda e, quel giorno, in Stasera per chi ti ha salvato: <strong className="font-display text-text">🍽️ {fraseProposta(daMostrare)}</strong> · dice il locale. Vale 8 settimane.</>
        ) : (
          "Nessuna proposta: nella tua scheda non compare niente."
        )}
      </p>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { TESTO_MAX, TESTO_MIN, messaggioDomanda } from "@/lib/chiedi-amici";
import { trackFeature } from "@/lib/track";

// "Chiedi agli amici" (proposta 122): la domanda e, una volta creata, il link da mandare. Due passi nella stessa
// card: prima scrivi, poi "Manda su WhatsApp" (un link vero, non una finestra aperta dopo l'attesa: i telefoni
// bloccano le finestre che non nascono da un tocco).

const ESEMPI = ["Cena con i miei, zona Prati, niente di caro", "Un aperitivo all'aperto per sabato?", "Pizza buona vicino a Porta Venezia?"];

// «seguaci»: quante persone seguono chi chiede. Con almeno una, dopo il link c'è «Falla vedere anche a chi ti segue»
// (proposta 126, 8/12): consenso esplicito per ogni domanda, spento di base.
export default function ChiediForm({ seguaci = 0 }: { seguaci?: number }) {
  const router = useRouter();
  const [testo, setTesto] = useState("");
  const [invio, setInvio] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);
  const [codice, setCodice] = useState<string | null>(null);
  const [copiato, setCopiato] = useState<"no" | "si" | "errore">("no");
  const [aiSeguaci, setAiSeguaci] = useState<"no" | "invio" | "si" | "errore">("no");
  const pulito = testo.replace(/\s+/g, " ").trim();

  const crea = async () => {
    if (invio) return;
    if (pulito.length < TESTO_MIN) { setErrore("Scrivi cosa cerchi, anche poche parole."); return; }
    setErrore(null);
    setInvio(true);
    try {
      const res = await fetch("/api/chiedi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ testo: pulito }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data?.codice !== "string") { setErrore(typeof data?.error === "string" ? data.error : "Non sono riuscito a creare il link. Riprova."); return; }
      setCodice(data.codice);
      router.refresh(); // «Le tue domande» sotto (revisore 7/12)
      trackFeature("chiedi_amici", { stato: "creata" });
    } catch {
      setErrore("Sei offline? Riprova tra poco.");
    } finally {
      setInvio(false);
    }
  };

  if (codice) {
    const url = `${window.location.origin}/chiedi/${codice}`;
    const msg = messaggioDomanda(pulito, url);
    const aiSeguaciOn = async (on: boolean) => {
      setAiSeguaci("invio");
      try {
        const res = await fetch(`/api/chiedi/${codice}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seguaci: on }) });
        setAiSeguaci(res.ok ? (on ? "si" : "no") : "errore");
        if (res.ok) trackFeature("chiedi_amici", { stato: on ? "seguaci" : "seguaci_no" });
      } catch { setAiSeguaci("errore"); }
    };
    const copia = async () => {
      try { await navigator.clipboard.writeText(msg); setCopiato("si"); } catch { setCopiato("errore"); }
    };
    return (
      <div data-testid="chiedi-pronta" className="mt-5 rounded-card border border-[#e3e7e7] bg-white p-4 shadow-card">
        <p className="flex items-center gap-1.5 text-xs font-display font-semibold uppercase tracking-[0.12em] text-brand"><Check size={14} aria-hidden /> Domanda pronta</p>
        <p className="mt-2 text-[17px] font-title leading-snug text-text">«{pulito}»</p>
        <a
          data-testid="chiedi-whatsapp"
          href={`https://wa.me/?text=${encodeURIComponent(msg)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackFeature("chiedi_amici", { stato: "whatsapp" })}
          className="mt-4 flex min-h-12 items-center justify-center rounded-pill bg-brand px-5 font-display text-[15px] font-semibold text-white active:scale-[0.98]"
        >
          Manda su WhatsApp
        </a>
        <div className="mt-2 flex items-center justify-between gap-2">
          <button type="button" data-testid="chiedi-copia" onClick={() => void copia()} className="inline-flex min-h-11 items-center gap-1.5 px-1 text-sm font-display font-semibold text-brand">
            {copiato === "si" ? <><Check size={15} aria-hidden /> Copiato</> : <><Copy size={15} aria-hidden /> Copia il messaggio</>}
          </button>
          <Link href={`/chiedi/${codice}`} data-testid="chiedi-vedi" className="inline-flex min-h-11 items-center px-1 text-sm font-display font-semibold text-brand underline underline-offset-2">
            Vedi le risposte
          </Link>
        </div>
        {copiato === "errore" && <p role="alert" className="mt-1 text-xs font-sans text-error">Non riesco a copiare: usa «Manda su WhatsApp».</p>}
        {seguaci > 0 && (
          <div className="mt-2 border-t border-[#eef0f0] pt-2">
            {aiSeguaci === "si" ? (
              <p data-testid="chiedi-seguaci-fatto" className="flex min-h-11 items-center gap-1.5 px-1 text-sm font-sans text-text-muted">
                <Check size={15} aria-hidden className="shrink-0 text-brand" /> <span className="min-w-0 flex-1">La vede anche chi ti segue, in Amici</span>
                <button type="button" data-testid="chiedi-seguaci-annulla" onClick={() => void aiSeguaciOn(false)} className="min-h-11 shrink-0 px-1 font-display font-semibold text-brand">Annulla</button>
              </p>
            ) : (
              <button type="button" data-testid="chiedi-seguaci" onClick={() => void aiSeguaciOn(true)} disabled={aiSeguaci === "invio"} className="flex min-h-11 w-full items-start gap-1.5 px-1 py-2 text-left disabled:opacity-60">
                <Users size={15} aria-hidden className="mt-0.5 shrink-0 text-brand" />
                <span>
                  <span className="block text-sm font-display font-semibold text-brand">{seguaci === 1 ? "Falla vedere anche a chi ti segue" : `Falla vedere ai tuoi ${seguaci} seguaci`}</span>
                  <span className="block text-xs font-sans text-text-muted">In Amici, per 7 giorni. Vedranno anche le risposte.</span>
                </span>
              </button>
            )}
            {aiSeguaci === "errore" && <p role="alert" className="mt-1 text-xs font-sans text-error">Non ci sono riuscito: riprova.</p>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-card border border-[#e3e7e7] bg-white p-4 shadow-card">
      <label htmlFor="chiedi-testo" className="text-sm font-display font-semibold text-text">Cosa cerchi?</label>
      <textarea
        id="chiedi-testo"
        data-testid="chiedi-testo"
        value={testo}
        onChange={(e) => { setTesto(e.target.value.slice(0, TESTO_MAX)); setErrore(null); }}
        maxLength={TESTO_MAX}
        rows={3}
        placeholder="Es. cena con i miei il 26, zona Prati, niente di caro"
        className="mt-2 w-full resize-none rounded-[14px] border border-border bg-surface px-4 py-3 text-[16px] font-sans leading-snug text-text outline-none focus:border-brand"
      />
      {!pulito && (
        <div className="-mx-4 mt-1 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Esempi">
          {ESEMPI.map((e) => (
            <button key={e} type="button" data-testid="chiedi-esempio" onClick={() => setTesto(e)} className="min-h-9 shrink-0 rounded-pill border border-[#e1e5e5] bg-white px-3 text-[13px] font-sans text-text-muted active:scale-95">
              {e}
            </button>
          ))}
        </div>
      )}
      {errore && <p role="alert" data-testid="chiedi-errore" className="mt-2 text-xs font-sans text-error">{errore}</p>}
      <button
        type="button"
        data-testid="chiedi-crea"
        onClick={() => void crea()}
        disabled={invio}
        className="mt-3 flex min-h-12 w-full items-center justify-center rounded-pill bg-brand px-5 font-display text-[15px] font-semibold text-white active:scale-[0.98] disabled:opacity-60"
      >
        {invio ? "Preparo il link…" : "Prepara il link"}
      </button>
      <p className="mt-2 text-center text-xs font-sans text-text-muted">Per rispondere basta un nome, senza account.</p>
    </div>
  );
}

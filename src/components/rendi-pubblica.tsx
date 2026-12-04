"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Globe, Lock } from "lucide-react";
import { browserClient } from "@/lib/supabase/client-lazy";
import { cleanHandle, isValidHandle } from "@/lib/handle";
import { NON_FA_PER_ME_NOTA, PUBBLICO_CHI, PUBBLICO_MAI, PUBBLICO_REVOCA, PUBBLICO_VEDONO } from "@/lib/privacy-profilo";
import { dimenticaMioNome } from "@/lib/share-place";

// "Rendila pubblica" dal profilo in un foglio solo (Lorenzo, 2/12: il social deve partire). Prima bisognava aprire
// Impostazioni → Profilo pubblico, inventarsi un @nome, accendere l'interruttore e salvare: con 7 utenti, zero profili
// pubblici. Qui nome e @nome sono già proposti (dal nome scelto o dall'email), si vede cosa vedono gli altri e cosa
// mai (stessi testi di /privacy e del foglio in Impostazioni), e un tocco salva tutto. Il consenso resta esplicito:
// spento di default, niente si accende senza il tocco su "Rendi pubblica".
export default function RendiPubblica({
  userId,
  handleIniziale,
  nomeIniziale,
  etichetta = "Fai vedere la tua mappa",
  leggero = false,
}: {
  userId: string;
  handleIniziale: string;
  nomeIniziale: string;
  etichetta?: string; // in home (3/12): "Rendila visibile", più corto
  leggero?: boolean; // in home: un link, non un pulsante pieno
}) {
  const [aperto, setAperto] = useState(false);
  return (
    <>
      <button
        type="button"
        data-testid="rendi-pubblica"
        data-invito-mappa
        onClick={() => setAperto(true)}
        className={leggero
          ? "inline-flex min-h-11 items-center gap-0.5 px-1 text-[13px] font-display font-semibold text-brand active:opacity-60"
          : "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-pill bg-brand px-4 text-sm font-display font-semibold text-white active:scale-[0.98] transition-transform duration-150"}
      >
        {!leggero && <Globe size={16} aria-hidden />} {etichetta}{leggero && <span aria-hidden> ›</span>}
      </button>
      {aperto && <RendiPubblicaFoglio userId={userId} handleIniziale={handleIniziale} nomeIniziale={nomeIniziale} onChiudi={() => setAperto(false)} />}
    </>
  );
}

// Il foglio da solo (4/12): lo apre anche l'invito dopo un salvataggio (src/components/invito-mappa.tsx), così
// testi della privacy e scrittura restano in un posto solo. onChiudi(true) = la mappa è diventata pubblica.
export function RendiPubblicaFoglio({
  userId,
  handleIniziale,
  nomeIniziale,
  onChiudi,
}: {
  userId: string;
  handleIniziale: string;
  nomeIniziale: string;
  onChiudi: (pubblica: boolean) => void;
}) {
  const router = useRouter();
  const [handle, setHandle] = useState(handleIniziale);
  const [nome, setNome] = useState(nomeIniziale);
  const [stato, setStato] = useState<"idle" | "salvo">("idle");
  const [errore, setErrore] = useState<string | null>(null);

  const salva = async () => {
    setErrore(null);
    if (!isValidHandle(handle)) {
      setErrore("Il @nome deve avere da 3 a 20 caratteri: lettere, numeri, punto o trattino basso.");
      return;
    }
    setStato("salvo");
    const client = await browserClient().catch(() => null);
    if (!client) { setStato("idle"); setErrore("Sei offline: riprova."); return; }
    const { error } = await client
      .from("profiles")
      .update({ handle, display_name: nome.trim().slice(0, 40) || null, is_public: true, updated_at: new Date().toISOString() })
      .eq("id", userId);
    if (error) {
      setStato("idle");
      setErrore(error.code === "23505" ? `«@${handle}» è già preso: provane un altro.` : "Non sono riuscito a salvare. Riprova tra poco.");
      return;
    }
    dimenticaMioNome();
    setStato("idle");
    onChiudi(true);
    router.refresh();
  };

  const input = "min-w-0 flex-1 bg-transparent text-[15px] font-sans font-normal text-text outline-none";
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center" data-testid="rendi-pubblica-foglio">
      <button type="button" aria-label="Annulla" onClick={() => onChiudi(false)} className="absolute inset-0 bg-black/40" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rendi-pubblica-titolo"
        className="relative flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-y-auto rounded-t-[24px] bg-white px-4 pt-3 shadow-float"
      >
        <span aria-hidden className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />
        <h3 id="rendi-pubblica-titolo" className="font-title text-[22px] leading-tight text-text">La tua mappa, per gli amici</h3>
        <p className="mt-1 text-sm text-text-muted">Ti trovano col tuo @nome e vedono dove ti piace andare.</p>

        <div className="mt-4 space-y-3">
          <label className="block text-sm font-display font-semibold text-text">
            Il tuo @nome
            <span className="mt-1 flex min-h-11 items-center rounded-btn border border-border bg-white px-3 focus-within:border-brand">
              <span aria-hidden className="text-[15px] font-sans font-normal text-text-muted">@</span>
              <input
                data-testid="rendi-pubblica-handle"
                value={handle}
                onChange={(e) => { setHandle(cleanHandle(e.target.value)); setErrore(null); }}
                autoCapitalize="none"
                autoComplete="off"
                maxLength={20}
                placeholder="giulia.rm"
                className={input}
              />
            </span>
          </label>
          <label className="block text-sm font-display font-semibold text-text">
            Nome da mostrare
            <span className="mt-1 flex min-h-11 items-center rounded-btn border border-border bg-white px-3 focus-within:border-brand">
              <input data-testid="rendi-pubblica-nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} placeholder="es. Giulia" className={input} />
            </span>
          </label>
        </div>

        <p className="mt-4 text-sm text-text">{PUBBLICO_CHI}:</p>
        <ul data-testid="rendi-pubblica-vedono" className="mt-2 space-y-1.5 rounded-card border border-border bg-surface px-4 py-3 text-sm text-text">
          {PUBBLICO_VEDONO.map((c) => (
            <li key={c} className="flex gap-2"><Globe size={14} aria-hidden className="mt-0.5 shrink-0 text-accent" />{c}</li>
          ))}
        </ul>
        <p className="mt-3 flex gap-2 text-sm text-text">
          <Lock size={14} aria-hidden className="mt-0.5 shrink-0 text-brand" />
          <span><span className="font-semibold">Mai:</span> {PUBBLICO_MAI.join(", ")}.</span>
        </p>
        <p className="mt-2 text-xs text-text-muted">
          {NON_FA_PER_ME_NOTA} {PUBBLICO_REVOCA}{" "}
          <Link href="/privacy#profilo-pubblico" className="font-semibold text-brand underline underline-offset-2">Privacy</Link>
        </p>

        {errore && <p role="alert" data-testid="rendi-pubblica-errore" className="mt-3 text-sm text-error">{errore}</p>}

        <div className="sticky bottom-0 -mx-4 mt-4 flex flex-col gap-2 border-t border-border bg-white px-4 pt-3">
          <button
            type="button"
            data-testid="rendi-pubblica-si"
            disabled={stato === "salvo"}
            onClick={() => void salva()}
            className="flex min-h-12 w-full items-center justify-center rounded-pill bg-accent px-5 text-sm font-display font-semibold text-white active:scale-[0.99] disabled:opacity-60"
          >
            {stato === "salvo" ? "Salvo…" : "Rendi pubblica"}
          </button>
          <button
            type="button"
            onClick={() => onChiudi(false)}
            className="flex min-h-12 w-full items-center justify-center rounded-pill border border-border px-5 text-sm font-display font-semibold text-brand active:scale-[0.99]"
          >
            Non ora
          </button>
          <span aria-hidden className="block h-[calc(4px+env(safe-area-inset-bottom))]" />
        </div>
      </div>
    </div>
  );
}

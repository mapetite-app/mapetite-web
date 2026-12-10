"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal } from "lucide-react";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { quartiereDi } from "@/lib/scaffali-salvati";
import { readLastView } from "@/lib/last-view";
import { cityNear } from "@/lib/named-city";
import { browserClient } from "@/lib/supabase/client-lazy";
import { trackFeature } from "@/lib/track";
import { MIN_ASPETTANO, ordinaPerCitta, salvatoDa, tagsNonMiVa, vecchioAbbastanza, type Aspetta } from "@/lib/ti-aspettano";

// «Ti aspettano» (proposta 131, 10/12): la fila dei tuoi Da provare in home, card come «Scoperti su Mapetite»
// (stessa larghezza e verdetto in corsivo). Tocco → la scheda del salvato sulla mappa (/mappa?salvato=UUID).
// Proposta 132 (10/12 sera): con l'ultima mappa in una città, prima i posti di quella città (nessuna posizione chiesta).
// Proposta 133 (10/12 sera): sulle card salvate da più di 2 mesi «⋯ → Non mi va più» lo toglie dai Da provare (resta
// nei salvati con 👎, privato), con «Annulla». Segnale di gusto implicito (VISIONE: comportamenti, non voti).
const SERIF = "font-[family-name:var(--font-newsreader)]";
const noop = () => () => {};

type Tolto = { posto: Aspetta; stato: "ok" | "errore" | "annulla-errore" };

async function scriviTags(userId: string, placeId: string, tags: string[]): Promise<boolean> {
  const client = await browserClient().catch(() => null);
  if (!client) return false;
  const { error } = await client.from("saved_places").update({ tags }).eq("user_id", userId).eq("place_id", placeId);
  return !error;
}

export default function HomeAspettano({ posti, adesso, userId }: { posti: Aspetta[]; adesso: string; userId: string | null }) {
  const router = useRouter();
  // Come «Scoperti»: la fila nasce sul telefono, con l'ultima mappa già letta (niente salto di ordine dopo il primo disegno).
  const pronto = useSyncExternalStore(noop, () => true, () => false);
  const [tolti, setTolti] = useState<Set<string>>(() => new Set());
  const [aperto, setAperto] = useState<string | null>(null);
  const [avviso, setAvviso] = useState<Tolto | null>(null);
  const [occupato, setOccupato] = useState(false);
  // Revisore 10/12 sera: un blocco che vale subito (lo stato React arriva dopo: due tocchi mandavano due scritture).
  const blocco = useRef(false);
  // Dove rimettere il focus quando la domanda si chiude con «Sì, tienilo» (il «⋯» di quella card).
  const rifocus = useRef<string | null>(null);
  const titolo = useRef<HTMLHeadingElement>(null);
  // L'avviso riuscito si chiude da solo dopo 8 secondi, come i messaggi di Places; quello d'errore resta finché lo chiudi.
  useEffect(() => {
    if (avviso?.stato !== "ok") return;
    const t = setTimeout(() => {
      // Revisore 10/12 sera: se il focus era su «Annulla», non deve finire sul fondo della pagina.
      if (document.activeElement?.closest("[data-testid=home-aspetta-avviso]")) titolo.current?.focus();
      setAvviso((a) => (a === avviso ? null : a));
    }, 8000);
    return () => clearTimeout(t);
  }, [avviso]);

  const ora = new Date(adesso);
  // Il server disegna la fila dal più vecchio (niente salto della pagina); sul telefono, letta l'ultima mappa, la riordina.
  const vista = pronto ? readLastView() : null;
  const restanti = posti.filter((p) => !tolti.has(p.id));
  const { posti: mostrati, citta } = ordinaPerCitta(restanti, vista ? cityNear(vista.lat, vista.lng) : null, cityNear);
  // Sotto i 2 la fila sparisce, ma l'avviso con «Annulla» resta finché serve.
  if (mostrati.length < MIN_ASPETTANO && !avviso) return null;

  const nonMiVa = async (p: Aspetta) => {
    if (!userId || blocco.current) return;
    blocco.current = true;
    setOccupato(true);
    setAperto(null);
    setTolti((s) => new Set(s).add(p.id));
    const ok = await scriviTags(userId, p.id, tagsNonMiVa(p.tags));
    if (ok) {
      trackFeature("non_mi_va_piu", { giorni: Math.round((ora.getTime() - Date.parse(p.salvatoIl)) / 86_400_000) });
      setAvviso({ posto: p, stato: "ok" });
      router.refresh();
    } else {
      setTolti((s) => { const n = new Set(s); n.delete(p.id); return n; });
      setAvviso({ posto: p, stato: "errore" });
    }
    blocco.current = false;
    setOccupato(false);
  };

  const annulla = async () => {
    if (!avviso || !userId || blocco.current) return;
    const p = avviso.posto;
    blocco.current = true;
    setOccupato(true);
    const ok = await scriviTags(userId, p.id, p.tags);
    if (ok) {
      trackFeature("non_mi_va_piu_annulla", {});
      setTolti((s) => { const n = new Set(s); n.delete(p.id); return n; });
      setAvviso(null);
      router.refresh();
    } else {
      // Terzo revisore 10/12: se «Annulla» non riesce, lo si dice e si può riprovare.
      setAvviso({ posto: p, stato: "annulla-errore" });
    }
    blocco.current = false;
    setOccupato(false);
  };

  // Terzo revisore 10/12: l'avviso in basso, sopra la barra (come «Salva da un amico»), così la pagina non salta.
  const avvisoEl = avviso && typeof document !== "undefined" && createPortal(
    <p role="status" data-testid="home-aspetta-avviso" className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-2 rounded-card bg-[#1c1c1e] py-2 pl-4 pr-2 text-sm font-sans text-white shadow-card">
      <span className="min-w-0 flex-1 truncate">
        {avviso.stato === "ok" ? <>👎 <span className="font-semibold">{avviso.posto.name}</span> non è più da provare</> : avviso.stato === "errore" ? "Non sono riuscito a toglierlo: riprova." : "Non sono riuscito ad annullare: riprova."}
      </span>
      {avviso.stato !== "errore" ? (
        // Il bottone che hai toccato è sparito: il focus va su «Annulla».
        <button type="button" autoFocus data-testid="home-aspetta-annulla" disabled={occupato} onClick={() => void annulla()} className="min-h-11 shrink-0 rounded-pill px-3 font-display font-semibold text-accent disabled:opacity-60">
          Annulla
        </button>
      ) : (
        <button type="button" autoFocus onClick={() => setAvviso(null)} className="min-h-11 shrink-0 rounded-pill px-3 font-display font-semibold text-accent">
          OK
        </button>
      )}
    </p>,
    document.body,
  );

  return (
    <section data-testid="home-aspettano" data-citta={citta ?? ""} aria-labelledby="home-aspettano-titolo" className="mt-8">
      <h2 ref={titolo} tabIndex={-1} id="home-aspettano-titolo" className={`${SERIF} text-[28px] font-medium leading-none text-text`}>Ti aspettano</h2>
      <p data-testid="home-aspettano-sotto" className="mt-1.5 text-xs font-sans text-text-muted">
        {citta ? `I tuoi da provare: prima quelli a ${citta}.` : "I tuoi da provare, salvati da più tempo."}
      </p>
      {mostrati.length >= MIN_ASPETTANO && (
        <div key={citta ?? "tutti"} data-testid="home-aspettano-fila" className="-mx-4 mt-3 flex items-start snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
          {mostrati.map((p) => {
            const zona = p.lat != null && p.lng != null ? quartiereDi({ lat: p.lat, lng: p.lng }) : null;
            const meta = [categoryLabel(p.category), zona].filter(Boolean).join(" · ");
            const menu = !!userId && vecchioAbbastanza(p.salvatoIl, ora);
            const carta = "flex w-[72vw] max-w-[17.5rem] shrink-0 snap-start flex-col gap-2 rounded-card border border-border bg-white p-3 shadow-sm";
            if (aperto === p.id) {
              return (
                <div key={p.id} role="group" aria-label={`Ti va ancora? ${p.name}`} data-testid="home-aspetta-chiedi" className={`${carta} h-[10.75rem] justify-between`}>
                  <span>
                    <span className={`${SERIF} line-clamp-2 text-[18px] font-medium leading-[1.15] text-text`}>{p.name}</span>
                    <span className="mt-1 block text-[13px] font-sans leading-snug text-text-muted">{salvatoDa(p.salvatoIl, ora)}. Ti va ancora?</span>
                  </span>
                  <span className="flex flex-col gap-2">
                    {/* La domanda nasce dal tocco su «⋯»: il focus la segue. */}
                    <button type="button" autoFocus data-testid="home-aspetta-non-mi-va" disabled={occupato} onClick={() => void nonMiVa(p)} className="min-h-11 rounded-pill border border-border bg-white px-3 text-sm font-display font-semibold text-brand active:scale-95 disabled:opacity-60">
                      👎 Non mi va più
                    </button>
                    <button type="button" data-testid="home-aspetta-tienilo" onClick={() => { setAperto(null); rifocus.current = p.id; }} className="min-h-11 rounded-pill bg-brand px-3 text-sm font-display font-semibold text-white active:scale-95">
                      Sì, tienilo
                    </button>
                  </span>
                </div>
              );
            }
            return (
              <div key={p.id} className="relative flex shrink-0 snap-start">
                <Link href={`/mappa?salvato=${encodeURIComponent(p.id)}`} data-testid="home-aspetta" className={`${carta} h-[10.75rem] active:scale-[0.99]`}>
                  <span className="flex items-center gap-3">
                    <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface text-2xl">{getCategoryEmoji(p.category, p.name)}</span>
                    <span className={`min-w-0 flex-1 ${menu ? "pr-7" : ""}`}>
                      <span className={`${SERIF} line-clamp-2 text-[18px] font-medium leading-[1.15] text-text`}>{p.name}</span>
                      {meta && <span className="mt-0.5 block truncate text-xs font-sans text-text-muted">{meta}</span>}
                    </span>
                  </span>
                  {p.verdict && (
                    <span data-testid="home-aspetta-verdetto" className={`${SERIF} line-clamp-2 text-[15px] italic leading-snug text-[#4a4f55]`}>{p.verdict}</span>
                  )}
                  {/* Revisore 10/12: la tua nota vale quanto il verdetto per ritrovare il motivo; con il verdetto sta su una riga. */}
                  {p.note && (
                    <span data-testid="home-aspetta-nota" className={`${p.verdict ? "line-clamp-1" : "line-clamp-2"} text-[13px] font-sans leading-snug text-[#4a4f55]`}>
                      <span className="font-semibold text-text">La tua nota:</span> {p.note}
                    </span>
                  )}
                  <span data-testid="home-aspetta-quando" className="mt-auto flex items-center gap-1 text-xs font-sans font-medium text-text-muted">
                    <span aria-hidden>📌</span>
                    {salvatoDa(p.salvatoIl, ora)}
                  </span>
                </Link>
                {menu && (
                  <button
                    type="button"
                    ref={(el) => { if (el && rifocus.current === p.id) { rifocus.current = null; el.focus(); } }}
                    data-testid="home-aspetta-menu"
                    aria-label={`Altro su ${p.name}`}
                    onClick={() => setAperto(p.id)}
                    className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-full text-text-muted active:scale-95"
                  >
                    <MoreHorizontal size={18} aria-hidden />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {avvisoEl}
    </section>
  );
}

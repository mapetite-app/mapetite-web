"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { Place } from "@/app/mappa/map-view";
import { getCategoryEmoji } from "@/lib/emoji";
import { cityFromAddress } from "@/lib/city";
import { quartiereDi } from "@/lib/scaffali-salvati";
import { oggiRoma } from "@/lib/stasera";
import { MIN_SALVATI_GENNAIO, chiaveChiusaGennaio, etichettaGennaio, postiGennaio, stagioneGennaio } from "@/lib/gennaio";
import { trackFeature } from "@/lib/track";

// "Gennaio leggero" (proposta 102): dal 7 al 31 gennaio, una riga in cima a Salvati, chiusa come "Cena delle feste?"
// (89), che si apre con un tocco: fino a 3 tuoi "Da provare" con prezzo fino a €€, prima quelli che aspettano da più
// tempo. Un tocco su un posto apre la sua scheda; "Non quest'anno" la chiude fino al gennaio dopo (memoria del telefono).
// Per la demo: `?oggi=2027-01-12` nell'indirizzo finge la data (solo questa card).

const subscribeNothing = () => () => {};

function oggiDiProva(): string {
  try {
    const q = new URLSearchParams(window.location.search).get("oggi");
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
  } catch {
    // niente indirizzo leggibile: la data vera
  }
  return oggiRoma();
}

function letta(chiave: string): boolean {
  try { return window.localStorage.getItem(chiave) === "1"; } catch { return false; }
}

export default function GennaioCard({ posti, totale, onOpen }: { posti: Place[]; totale: number; onOpen: (p: Place) => void }) {
  const oggi = useSyncExternalStore(subscribeNothing, oggiDiProva, () => "");
  const giaChiusa = useSyncExternalStore(subscribeNothing, () => (oggi ? letta(chiaveChiusaGennaio(oggi)) : false), () => true);
  const [chiusa, setChiusa] = useState(false);
  const [aperta, setAperta] = useState(false);
  const scelti = useMemo(() => postiGennaio(posti, (p) => cityFromAddress(p.address)), [posti]);
  const cittaScelta = useMemo(() => {
    const tutte = new Set(posti.map((p) => cityFromAddress(p.address)).filter(Boolean));
    const c = scelti[0] ? cityFromAddress(scelti[0].address) : null;
    return tutte.size > 1 && c ? c : null;
  }, [posti, scelti]);
  const mostra = !!oggi && stagioneGennaio(oggi) && totale >= MIN_SALVATI_GENNAIO && !giaChiusa && !chiusa && scelti.length > 0;
  useEffect(() => { if (mostra) trackFeature("gennaio_vista", { risultati: scelti.length }); }, [mostra, scelti.length]);

  if (!mostra) return null;

  const chiudi = () => {
    try { window.localStorage.setItem(chiaveChiusaGennaio(oggi), "1"); } catch { /* resta chiusa finché non si ricarica */ }
    setChiusa(true);
    requestAnimationFrame(() => (document.querySelector('[data-testid="salvati-lista-posti"] button, [data-testid="salvati-lista-posti"] a') as HTMLElement | null)?.focus());
    trackFeature("gennaio_chiudi", {});
  };

  return (
    <section data-testid="gennaio-card" aria-labelledby="gennaio-titolo" className="mt-2 overflow-hidden rounded-card border border-[#e3e7e7] bg-white shadow-card">
      <button
        type="button"
        data-testid="gennaio-apri"
        aria-expanded={aperta}
        aria-controls={aperta ? "gennaio-posti" : undefined}
        onClick={() => { if (!aperta) trackFeature("gennaio_apri", {}); setAperta((a) => !a); }}
        className="flex min-h-[56px] w-full items-center gap-3 px-4 py-2 text-left active:bg-[#f6f7f7]"
      >
        <span className="min-w-0 flex-1">
          <span id="gennaio-titolo" className="block font-title text-[17px] font-semibold leading-tight text-brand">Gennaio leggero</span>
          <span data-testid="gennaio-sotto" className="block truncate text-[13px] text-text-muted">{scelti.length} dei tuoi da provare{cittaScelta ? ` a ${cittaScelta}` : ""}, fino a €€</span>
        </span>
        <ChevronDown size={18} aria-hidden className={`shrink-0 text-text-muted transition-transform motion-reduce:transition-none ${aperta ? "rotate-180" : ""}`} />
      </button>
      {aperta && (<>
        <ul id="gennaio-posti" className="border-t border-[#eef1f1]" aria-label="I tuoi posti da provare, fino a €€">
          {scelti.map((posto) => {
            const zona = quartiereDi(posto);
            return (
              <li key={posto.id} className="border-t border-[#eef1f1] first:border-t-0">
                <button
                  type="button"
                  data-testid="gennaio-posto"
                  onClick={() => { trackFeature("gennaio_posto", {}); onOpen(posto); }}
                  className="flex min-h-[52px] w-full items-center gap-3 px-4 py-1.5 text-left active:bg-[#f6f7f7]"
                >
                  <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#f1f4f4] text-lg">{getCategoryEmoji(posto.category, posto.name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-text">{posto.name}</span>
                    <span data-testid="gennaio-motivo" className="block truncate text-[12.5px] text-text-muted">{etichettaGennaio(posto, oggi)}{zona ? ` · ${zona}` : ""}</span>
                  </span>
                  <ChevronRight size={18} aria-hidden className="shrink-0 text-text-muted" />
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center justify-between gap-2 border-t border-[#eef1f1] px-4 py-1.5">
          <span className="min-w-0 text-[12.5px] text-text-muted">Prezzo da Google</span>
          <button type="button" data-testid="gennaio-non-quest-anno" onClick={chiudi} className="min-h-11 shrink-0 whitespace-nowrap px-1 text-[14px] font-semibold text-[#4a4f55] active:scale-95">
            Non quest&apos;anno
          </button>
        </div>
      </>)}
    </section>
  );
}

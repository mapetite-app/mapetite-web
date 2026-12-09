"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Check, Plus } from "lucide-react";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { cityFromAddress } from "@/lib/city";
import { quartiereDi } from "@/lib/scaffali-salvati";
import { quickSavePlace } from "@/lib/quick-save";
import { loginToSaveUrl, rememberPendingSave } from "@/lib/pending-save";
import { segnalaSalvato } from "@/lib/invito-mappa";
import { track, trackFeature } from "@/lib/track";
import { iscrivitiVisti, pulisciVisti, togliVisto, vistiGrezzi, VISTI_GIORNI, type Visto } from "@/lib/visti-recenti";

// «Li hai guardati» (proposta 127, 8/12): in home i posti di cui hai aperto la scheda negli ultimi 7 giorni e che non
// hai salvato. Il bisogno di VISIONE.md è "non perderlo quando lo incontri": oggi chi guarda un posto e non lo salva
// lo perde. Card come «Scoperti su Mapetite» (stessa larghezza, verdetto in corsivo), «＋» in un tocco come nel feed
// Amici (fuori dal link: un pulsante dentro un link non si tocca bene). Tutto dal telefono: zero Google, zero AI.
const SERIF = "font-[family-name:var(--font-newsreader)]";
const TONDO = "absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-150 active:scale-95";

const nessuno = () => "[]";

function quando(t: number, adesso: number): string {
  const giorni = Math.floor((new Date(adesso).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 86_400_000);
  return giorni <= 0 ? "Oggi" : giorni === 1 ? "Ieri" : `${giorni} giorni fa`;
}

export default function HomeVisti({ userId, salvati }: { userId: string | null; salvati: string[] }) {
  const grezzi = useSyncExternalStore(iscrivitiVisti, vistiGrezzi, nessuno);
  const [adesso] = useState(() => Date.now());
  const [fatti, setFatti] = useState<Record<string, "saving" | "fatto" | "errore">>({});
  const giaSalvati = useMemo(() => new Set(salvati), [salvati]);
  // Revisore 8/12: i posti salvati da qui restano in vista con «✓» finché si è in home (prima sparivano subito, perché
  // la memoria da cui nascono le card li dimenticava); un posto già salvato altrove non compare.
  const [tenuti, setTenuti] = useState<Visto[]>([]);
  const visti = useMemo(() => {
    let raw: unknown = [];
    try { raw = JSON.parse(grezzi); } catch { /* dati rovinati: nessuna card */ }
    const lista = pulisciVisti(raw, adesso).filter((v) => !giaSalvati.has(v.id));
    for (const t of tenuti) if (!lista.some((v) => v.id === t.id)) lista.push(t);
    return lista.sort((a, b) => b.t - a.t);
  }, [grezzi, adesso, giaSalvati, tenuti]);
  if (visti.length === 0) return null;

  const salva = async (v: Visto) => {
    const place = { id: v.id, name: v.name, category: v.category, address: v.address, lat: v.lat, lng: v.lng, rating: v.rating, priceLevel: v.priceLevel };
    if (!userId) {
      // Senza accesso (proposta 129): resta su questo telefono e passa nei salvati dopo l'accesso; la card mostra «✓».
      // Senza avviso (revisore 9/12): in home l'invito a entrare è il riepilogo qui sotto, non un doppione.
      if (!rememberPendingSave({ ...place, tags: null, note: null }, ["Da provare"], false)) { window.location.assign(loginToSaveUrl(v.name)); return; }
      setFatti((f) => ({ ...f, [v.id]: "fatto" }));
      setTenuti((t) => [...t, v]);
      togliVisto(v.id);
      return;
    }
    // «Riprova» dopo un errore deve riprovare (revisore 8/12): si fermano solo il salvataggio in corso e quello fatto.
    if (fatti[v.id] === "saving" || fatti[v.id] === "fatto") return;
    setFatti((f) => ({ ...f, [v.id]: "saving" }));
    try {
      const { uuid, already } = await quickSavePlace(userId, place, ["Da provare"]);
      setFatti((f) => ({ ...f, [v.id]: "fatto" }));
      trackFeature("home_visti", { stato: "salvato" });
      if (!already) { track("salva", { id: uuid, lat: v.lat, lng: v.lng }, { fonte: "home_visti", stato: "Da provare" }); segnalaSalvato(); }
      // La card resta qui con «✓» finché si è in home; la memoria lo dimentica subito.
      setTenuti((t) => [...t, v]);
      togliVisto(v.id);
    } catch {
      setFatti((f) => ({ ...f, [v.id]: "errore" }));
    }
  };

  return (
    <section data-testid="home-visti" aria-labelledby="home-visti-titolo" className="mt-8">
      <h2 id="home-visti-titolo" className={`${SERIF} text-[28px] font-medium leading-none text-text`}>Li hai guardati</h2>
      <p className="mt-1.5 text-xs font-sans text-text-muted">Non li hai salvati. Restano qui {VISTI_GIORNI} giorni.</p>
      <div className="-mx-4 mt-3 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {visti.map((v) => {
          const zona = quartiereDi(v) ?? cityFromAddress(v.address);
          const meta = [categoryLabel(v.category), zona].filter(Boolean).join(" · ");
          const stato = fatti[v.id];
          return (
            <div key={v.id} data-testid="home-visto" className="relative w-[72vw] max-w-[17.5rem] shrink-0 snap-start">
              <Link
                href={`/mappa?visto=${encodeURIComponent(v.id)}`}
                onClick={() => trackFeature("home_visti", { stato: "aperto" })}
                data-testid="home-visto-apri"
                className="flex h-full flex-col gap-2 rounded-card border border-border bg-white p-3 pr-14 shadow-sm active:scale-[0.99]"
              >
                <span className="flex items-center gap-3">
                  <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface text-2xl">{getCategoryEmoji(v.category, v.name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className={`${SERIF} line-clamp-2 text-[18px] font-medium leading-[1.15] text-text`}>{v.name}</span>
                    {meta && <span className="mt-0.5 block truncate text-xs font-sans text-text-muted">{meta}</span>}
                  </span>
                </span>
                {v.verdict && <span data-testid="home-visto-verdetto" className={`${SERIF} line-clamp-2 text-[15px] italic leading-snug text-[#4a4f55]`}>{v.verdict}</span>}
                <span className="mt-auto text-xs font-sans text-text-muted">Visto {quando(v.t, adesso).toLowerCase()}</span>
              </Link>
              {stato === "fatto" ? (
                <span data-testid="home-visto-salvato" role="status" className={`${TONDO} bg-brand text-white`} aria-label={userId ? `${v.name} è tra i tuoi Da provare` : `${v.name} è tenuto da parte su questo telefono`}>
                  <Check size={18} aria-hidden />
                </span>
              ) : (
                <button
                  type="button"
                  data-testid="home-visto-salva"
                  onClick={() => void salva(v)}
                  disabled={stato === "saving"}
                  aria-label={stato === "errore" ? `Riprova a salvare ${v.name}` : `Salva ${v.name} tra i Da provare`}
                  className={`${TONDO} ${stato === "errore" ? "w-auto! px-3 bg-accent text-white" : "bg-surface text-brand"} disabled:opacity-60`}
                >
                  {/* Revisore 8/12: dopo un errore lo dice a parole, non solo col colore. */}
                  {stato === "errore" ? <span className="font-display text-xs font-semibold">Riprova</span> : <Plus size={20} aria-hidden />}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

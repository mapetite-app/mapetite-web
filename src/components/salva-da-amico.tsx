"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Plus } from "lucide-react";
import { browserClient } from "@/lib/supabase/client-lazy";
import { trackFeature } from "@/lib/track";
import { segnalaSalvato } from "@/lib/invito-mappa";

// "Salva" in un tocco sulle card del feed Amici (blocco 1, passo 4, Lorenzo 2/12): il posto di un amico finisce
// tra i tuoi "Da provare" con "Te l'ha consigliato <nome>". Sta sopra la card (fratello del link, mai dentro:
// un pulsante dentro un link non si può toccare bene). Chi ha già il posto vede "✓ Già tuo", senza azione.
const WANT_TAG = "Da provare";
const TONDO = "absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full shadow-card active:scale-95 transition-transform duration-150";

export default function SalvaDaAmico({ userId, placeId, nome, chi, giaMio }: { userId: string; placeId: string; nome: string; chi: string; giaMio: boolean }) {
  const [stato, setStato] = useState<"idle" | "saving" | "fatto" | "errore">(giaMio ? "fatto" : "idle");
  const router = useRouter();
  // "Annulla" (minore del 4/12): per 5 secondi dopo il salvataggio, una barra in basso lo toglie. Si cancella solo la
  // riga appena creata da questo tocco (id letto dall'inserimento), mai un salvato che c'era già.
  const [nuovo, setNuovo] = useState<string | null>(null);
  const [annullato, setAnnullato] = useState(false);
  useEffect(() => {
    if (!nuovo) return;
    const t = setTimeout(() => setNuovo(null), 5000);
    // Una barra alla volta (revisore 5/12): un altro salvataggio chiude questa.
    const chiudi = (e: Event) => { if ((e as CustomEvent<string>).detail !== nuovo) setNuovo(null); };
    window.addEventListener("mapetite:salva-amico", chiudi);
    window.dispatchEvent(new CustomEvent("mapetite:salva-amico", { detail: nuovo }));
    return () => { clearTimeout(t); window.removeEventListener("mapetite:salva-amico", chiudi); };
  }, [nuovo]);
  const annulla = async (id: string) => {
    setNuovo(null);
    try {
      const client = await browserClient();
      const { error } = await client.from("saved_places").delete().eq("id", id).eq("user_id", userId);
      if (error) throw new Error(error.message);
      trackFeature("salva_da_amico", { stato: "annullato" });
      setAnnullato(true);
      setStato("idle");
      router.refresh();
    } catch (e) {
      console.error(`[salva-amico] annulla: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  // Nel body (giro 5/12): dentro la card la barra restava sotto il resto della pagina e non si toccava.
  const barra = nuovo && typeof document !== "undefined" && createPortal(
    <div role="status" data-testid="salva-amico-annulla-barra" className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-card bg-[#1c1c1e] py-2 pl-4 pr-2 text-sm font-sans text-white shadow-card">
      <span className="flex min-w-0 items-baseline gap-1"><span className="min-w-0 truncate">{nome}</span>{" "}<span className="shrink-0">· Da provare</span></span>
      <button type="button" data-testid="salva-amico-annulla" onClick={() => void annulla(nuovo)} className="min-h-10 shrink-0 rounded-pill px-3 font-display font-semibold text-accent active:opacity-70">
        Annulla
      </button>
    </div>,
    document.body,
  );
  if (giaMio && !annullato) {
    return (
      <span data-testid="salva-amico-gia" className="absolute right-3 top-3 z-10 inline-flex h-7 items-center gap-1 rounded-pill bg-white/15 px-2.5 text-[11px] font-display font-semibold text-white">
        <Check size={12} aria-hidden /> Già tuo
        {barra}
      </span>
    );
  }
  if (stato === "fatto") {
    return (
      <span role="status" data-testid="salva-amico-fatto" className={`${TONDO} bg-accent text-white`}>
        <Check size={20} strokeWidth={2.5} aria-hidden />
        <span className="sr-only">{nome} salvato tra i tuoi Da provare</span>
        {barra}
      </span>
    );
  }
  const salva = async () => {
    setStato("saving");
    // Revisore 4/12: anche un errore lanciato (rete giù) rimette il tasto, mai bloccato su "saving".
    try {
      const client = await browserClient();
      const riga = { user_id: userId, place_id: placeId, tags: [WANT_TAG] };
      const opz = { onConflict: "user_id,place_id", ignoreDuplicates: true } as const;
      let { data, error } = await client.from("saved_places").upsert({ ...riga, consigliato_da: chi }, opz).select("id");
      // Colonna consigliato_da non ancora creata (migrazione 20261115e): si salva senza il nome.
      if (error?.code === "PGRST204" || error?.code === "42703") ({ data, error } = await client.from("saved_places").upsert(riga, opz).select("id"));
      if (error) throw new Error(`${error.code ?? ""} ${error.message}`);
      // Con ignoreDuplicates torna la riga solo se è nuova: solo allora si può annullare.
      const id = (data as { id: string }[] | null)?.[0]?.id ?? null;
      setNuovo(id);
      setAnnullato(false);
    } catch (e) {
      console.error(`[salva-amico] ${e instanceof Error ? e.message : String(e)}`);
      setStato("errore");
      return;
    }
    trackFeature("salva_da_amico", { stato: "salvato" });
    setStato("fatto");
    segnalaSalvato();
    // Lo stesso posto può stare in due gruppi del feed: la pagina si rilegge e l'altra card dice "Già tuo".
    router.refresh();
  };
  return (
    <button
      type="button"
      onClick={salva}
      disabled={stato === "saving"}
      data-testid="salva-amico"
      aria-label={stato === "errore" ? `Non salvato: riprova a salvare ${nome}` : `Salva ${nome} tra i tuoi Da provare`}
      className={stato === "errore"
        ? "absolute right-3 top-3 z-10 inline-flex min-h-11 items-center rounded-pill bg-white px-3 text-[12px] font-display font-semibold text-[#a3381f] shadow-card active:scale-95"
        : `${TONDO} bg-white text-brand disabled:opacity-70`}
    >
      {stato === "errore" ? <span aria-hidden>Non salvato · Riprova</span> : <Plus size={22} strokeWidth={2.25} aria-hidden />}
    </button>
  );
}

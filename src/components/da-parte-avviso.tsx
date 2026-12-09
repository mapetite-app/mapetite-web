"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { browserClient } from "@/lib/supabase/client-lazy";
import { quickSavePlace } from "@/lib/quick-save";
import { segnalaSalvato } from "@/lib/invito-mappa";
import { track, trackFeature } from "@/lib/track";
import { DA_PARTE_EVENTO, UUID, loginDaParteUrl, postiDaParte, prendiDaParte, rimettiDaParte, type DaParte } from "@/lib/da-parte";

// «Tienilo da parte» (proposta 129, 9/12). Un solo componente per tutta l'app (layout):
// - senza accesso: dopo un Salva, una card in alto «📌 Tenuto da parte» con «Entra e tienilo» (mai un salto al login
//   in mezzo a una ricerca); sparisce da sola.
// - con l'accesso: se su questo telefono ci sono posti tenuti da parte, li salva una volta sola e lo dice.
//   Sulla mappa lo fa map-view (deve anche aggiornare segnalini e Salvati), quindi qui si salta /mappa.
// Revisore 9/12: in basso sopra la barra (come «Salvato» della mappa), per non coprire ricerca e indietro; 5 secondi.
const DURATA_MS = 5_000;
export const DA_PARTE_PASSATI = "mapetite:da-parte-passati";
export const DA_PARTE_FALLITI = "mapetite:da-parte-falliti";
// L'avviso di errore una volta per visita (revisore 9/12): con la rete giù non deve ricomparire a ogni pagina.
const ERRORE_DETTO = "mapetite.da-parte-errore-detto";
function erroreGiaDetto(): boolean {
  try { if (sessionStorage.getItem(ERRORE_DETTO)) return true; sessionStorage.setItem(ERRORE_DETTO, "1"); } catch { /* niente */ }
  return false;
}

/** Salva i posti tenuti da parte nel conto: dati Google dal catalogo (/api/places/add), UUID diretti. */
export async function salvaDaParte(userId: string, lista: DaParte[]): Promise<{ fatti: number; falliti: DaParte[] }> {
  let fatti = 0;
  const falliti: DaParte[] = [];
  const passati: string[] = [];
  for (const v of lista) {
    try {
      if (UUID.test(v.place.id)) {
        const { error } = await (await browserClient()).from("saved_places").insert({ user_id: userId, place_id: v.place.id, tags: v.tags, note: null });
        if (error && error.code !== "23505") throw new Error("insert");
        if (!error) track("salva", { id: v.place.id, lat: v.place.lat, lng: v.place.lng }, { fonte: "da_parte", stato: v.tags[0] });
      } else {
        const { uuid, already } = await quickSavePlace(userId, v.place, v.tags);
        if (!already) track("salva", { id: uuid, lat: v.place.lat, lng: v.place.lng }, { fonte: "da_parte", stato: v.tags[0] });
      }
      fatti++;
      passati.push(v.place.id);
    } catch {
      falliti.push(v); // revisore 9/12: chi chiama lo rimette sul telefono, mai perso in silenzio
    }
  }
  if (fatti > 0) {
    trackFeature("da_parte", { stato: "salvati", n: fatti });
    segnalaSalvato();
    // La pagina del locale (salva-locale.tsx) passa a «Già salvato» invece di dire ancora «Salva».
    window.dispatchEvent(new CustomEvent(DA_PARTE_PASSATI, { detail: { ids: passati } }));
  }
  return { fatti, falliti };
}

type Avviso = { tipo: "tenuto"; nome: string; n: number } | { tipo: "passati"; n: number; falliti: number };

export default function DaParteAvviso({ userId }: { userId: string | null }) {
  const pathname = usePathname();
  const [avviso, setAvviso] = useState<Avviso | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mostra = (a: Avviso) => {
    setAvviso(a);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAvviso(null), DURATA_MS);
  };

  useEffect(() => {
    if (userId) return;
    const su = (e: Event) => {
      const d = (e as CustomEvent<{ nome: string; n: number } | null>).detail;
      if (d) { mostra({ tipo: "tenuto", nome: d.nome, n: d.n }); trackFeature("da_parte", { stato: "tenuto", n: d.n }); }
    };
    window.addEventListener(DA_PARTE_EVENTO, su);
    return () => window.removeEventListener(DA_PARTE_EVENTO, su);
  }, [userId]);

  // Una volta per pagina; quelli non passati tornano sul telefono e si riprovano alla pagina dopo.
  const inCorso = useRef(false);
  useEffect(() => {
    if (!userId || inCorso.current || pathname.startsWith("/mappa")) return;
    if (postiDaParte().length === 0) return;
    inCorso.current = true;
    void salvaDaParte(userId, prendiDaParte()).then(({ fatti, falliti }) => {
      rimettiDaParte(falliti);
      inCorso.current = false;
      if (falliti.length > 0 && erroreGiaDetto()) { if (fatti > 0) mostra({ tipo: "passati", n: fatti, falliti: 0 }); return; }
      // Sulla pagina del locale la barra dice già «È tra i tuoi salvati» (revisore 9/12): niente doppione per un posto solo.
      if (falliti.length === 0 && fatti === 1 && pathname.startsWith("/locali/")) return;
      if (fatti > 0 || falliti.length > 0) mostra({ tipo: "passati", n: fatti, falliti: falliti.length });
    });
  }, [userId, pathname]);

  // Dalla mappa (map-view salva lì i posti tenuti da parte): quelli non passati.
  useEffect(() => {
    if (!userId) return;
    const su = (e: Event) => {
      const n = (e as CustomEvent<{ n: number }>).detail?.n ?? 0;
      if (n > 0 && !erroreGiaDetto()) mostra({ tipo: "passati", n: 0, falliti: n });
    };
    window.addEventListener(DA_PARTE_FALLITI, su);
    return () => window.removeEventListener(DA_PARTE_FALLITI, su);
  }, [userId]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  if (!avviso) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 z-[56] flex justify-center px-3" style={{ bottom: "calc(var(--nav-height-mobile) + var(--nav-sporgenza) + 0.5rem)" }}>
      <div role="status" data-testid="da-parte-avviso" className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-card bg-brand p-3 pl-4 text-white shadow-float">
        <span aria-hidden className="text-xl">📌</span>
        {avviso.tipo === "tenuto" ? (
          <>
            <span className="min-w-0 flex-1 whitespace-nowrap text-[15px] font-display font-semibold leading-snug">
              {avviso.n === 1 ? "Tenuto da parte" : `${avviso.n} posti tenuti da parte`}
            </span>
            <Link
              href={loginDaParteUrl(avviso.n, avviso.nome)}
              data-testid="da-parte-entra"
              onClick={() => trackFeature("da_parte", { stato: "entra" })}
              className="inline-flex min-h-11 shrink-0 items-center rounded-pill bg-accent px-3 text-sm font-display font-semibold text-white active:scale-95"
            >
              {avviso.n === 1 ? "Non perderlo" : "Non perderli"}
            </Link>
          </>
        ) : (
          <>
            <span className="min-w-0 flex-1 text-[15px] font-display font-semibold leading-snug">
              {avviso.n === 0
                ? (avviso.falliti === 1 ? "Non sono riuscito a salvare il posto tenuto da parte: riprovo dopo" : `Non sono riuscito a salvare ${avviso.falliti} posti tenuti da parte: riprovo dopo`)
                : avviso.n === 1 ? "Il posto tenuto da parte è nei tuoi salvati" : `I ${avviso.n} posti tenuti da parte sono nei tuoi salvati`}
              {avviso.n > 0 && avviso.falliti > 0 && <span className="block text-xs font-sans font-normal text-white/75">{avviso.falliti === 1 ? "Uno non è passato: riprovo." : `${avviso.falliti} non sono passati: riprovo.`}</span>}
            </span>
            {avviso.n > 0 && <Link href="/mappa?vista=salvati" className="inline-flex min-h-11 shrink-0 items-center rounded-pill bg-white/15 px-4 text-sm font-display font-semibold active:scale-95">
              Vedi
            </Link>}
          </>
        )}
        <button type="button" onClick={() => setAvviso(null)} aria-label="Chiudi" className="-mr-1 flex h-11 w-9 shrink-0 items-center justify-center text-white/70">
          <X size={18} aria-hidden />
        </button>
      </div>
    </div>
  );
}

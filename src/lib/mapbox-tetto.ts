"use client";

import { useEffect, useState } from "react";

// Tetto mensile Mapbox (Lorenzo, 1/12/2026): ogni mappa chiede il via libera a /api/mapbox/apertura prima di
// aprirsi. "pausa" = tetto del mese raggiunto: la mappa non si apre fino al 1° del mese dopo (mese UTC).
// Per non rallentare l'apertura, l'ultimo esito resta 10 minuti nel telefono: con un "via libera" recente la
// mappa si apre subito e il conteggio parte in parallelo. Senza risposta entro 2 secondi la mappa si apre
// (il tetto lascia 5.000 aperture di margine sotto le 50.000 gratuite).

export type StatoMapbox = "attesa" | "ok" | "pausa";

const CHIAVE = "mapetite:mapbox-tetto";
const VALIDO_MS = 10 * 60 * 1000;
const mese = () => new Date().toISOString().slice(0, 7);

type Esito = { pausa: boolean; mese: string; t: number };

function leggi(): Esito | null {
  try {
    const e = JSON.parse(localStorage.getItem(CHIAVE) ?? "null") as Esito | null;
    return e && e.mese === mese() ? e : null;
  } catch {
    return null;
  }
}

function scrivi(pausa: boolean) {
  try {
    localStorage.setItem(CHIAVE, JSON.stringify({ pausa, mese: mese(), t: Date.now() } satisfies Esito));
  } catch {
    /* telefono senza spazio o in navigazione privata: si chiede ogni volta */
  }
}

export function useAperturaMapbox(): StatoMapbox {
  const [stato, setStato] = useState<StatoMapbox>("attesa");
  useEffect(() => {
    let vivo = true;
    const metti = (s: StatoMapbox) => { if (vivo) setStato(s); };
    const prima = leggi();
    // Via libera recente: la mappa si apre subito (in un secondo momento, non dentro l'effetto).
    if (prima && !prima.pausa && Date.now() - prima.t < VALIDO_MS) void Promise.resolve().then(() => metti("ok"));
    if (prima?.pausa) void Promise.resolve().then(() => metti("pausa"));
    const scaduto = setTimeout(() => setStato((s) => (vivo && s === "attesa" ? "ok" : s)), 2000);
    fetch("/api/mapbox/apertura", { method: "POST" })
      .then((r) => r.json() as Promise<{ pausa?: boolean }>)
      .then((j) => {
        const pausa = j.pausa === true;
        scrivi(pausa);
        // Una mappa già aperta resta aperta (l'apertura è già contata da Mapbox); la pausa vale dalla prossima.
        if (vivo) setStato((s) => (s === "ok" ? "ok" : pausa ? "pausa" : "ok"));
      })
      .catch(() => { if (vivo) setStato((s) => (s === "attesa" ? "ok" : s)); })
      .finally(() => clearTimeout(scaduto));
    return () => { vivo = false; clearTimeout(scaduto); };
  }, []);
  return stato;
}

export function primoDelMeseDopo(): string {
  const d = new Date();
  const dopo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
  return `1° ${dopo.toLocaleDateString("it-IT", { month: "long", timeZone: "UTC" })}`;
}

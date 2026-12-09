"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { trackFeature } from "@/lib/track";
import { DA_PARTE_GIORNI, UUID, daParteGrezzi, iscrivitiDaParte, loginDaParteUrl, pulisciDaParte } from "@/lib/da-parte";

// «Tienilo da parte» (proposta 129): chi non ha l'account ritrova qui i posti tenuti da parte su questo telefono
// (home e Salvati vuoti), con una sola azione: entrare per non perderli. Zero Google: solo ciò che è nel telefono.
const nessuno = () => "[]";
const MOSTRATI = 3;

export default function DaParteRiepilogo({ dove }: { dove: "home" | "salvati" }) {
  const grezzi = useSyncExternalStore(iscrivitiDaParte, daParteGrezzi, nessuno);
  const [adesso] = useState(() => Date.now());
  const lista = useMemo(() => {
    let raw: unknown = [];
    try { raw = JSON.parse(grezzi); } catch { /* dati rovinati: niente */ }
    return pulisciDaParte(raw, adesso);
  }, [grezzi, adesso]);
  if (lista.length === 0) return null;
  const n = lista.length;
  const altri = n - MOSTRATI;
  return (
    <section
      data-testid={`da-parte-${dove}`}
      aria-labelledby={`da-parte-${dove}-titolo`}
      className={`rounded-card border border-border bg-white p-4 text-left shadow-sm ${dove === "home" ? "mt-8" : ""}`}
    >
      <h2 id={`da-parte-${dove}-titolo`} className="flex items-center gap-2 text-[17px] font-display font-semibold text-text">
        <span aria-hidden>📌</span> {n === 1 ? "Un posto tenuto da parte" : `${n} posti tenuti da parte`}
      </h2>
      <ul className="mt-2 divide-y divide-border">
        {lista.slice(0, MOSTRATI).map((v) => {
          const riga = (
            <>
              <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-lg">{getCategoryEmoji(v.place.category, v.place.name)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-display font-semibold text-text">{v.place.name}</span>
                <span className="block truncate text-xs font-sans text-text-muted">{[categoryLabel(v.place.category), v.tags[0] === "Già visitato" ? "✓ Ci sei stato" : "Da provare"].filter(Boolean).join(" · ")}</span>
              </span>
            </>
          );
          return (
            <li key={v.place.id} data-testid="da-parte-posto">
              {/* Un tocco riapre il posto: la pagina pubblica (UUID) o la scheda sulla mappa, dal telefono (zero Google). */}
              <Link href={UUID.test(v.place.id) ? `/locali/${v.place.id}` : `/mappa?visto=${encodeURIComponent(v.place.id)}`} className="flex min-h-12 items-center gap-3 py-1.5">{riga}</Link>
            </li>
          );
        })}
      </ul>
      {altri > 0 && <p className="mt-1 text-xs font-sans text-text-muted">e altri {altri}</p>}
      <p className="mt-2 text-xs font-sans text-text-muted">Restano su questo telefono {DA_PARTE_GIORNI} giorni. Entra e passano nei tuoi salvati, per sempre.</p>
      <Link
        href={loginDaParteUrl(n, lista[0].place.name)}
        data-testid="da-parte-riepilogo-entra"
        onClick={() => trackFeature("da_parte", { stato: "entra", da: dove })}
        className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-pill bg-brand px-5 text-[15px] font-display font-semibold text-white active:scale-95"
      >
        {n === 1 ? "Entra e tienilo" : "Entra e tienili"}
      </Link>
    </section>
  );
}

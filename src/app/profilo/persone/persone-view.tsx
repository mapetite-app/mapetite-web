"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, Lock, UserPlus } from "lucide-react";
import Avatar from "@/components/avatar";
import SeguiButton from "@/components/segui-button";
import CondividiLink from "@/components/condividi-link";
import { personName, profilePath } from "@/lib/handle";
import type { GustoComune, PersonaMia } from "@/lib/social";

type Tab = "seguaci" | "seguiti";

// Riga di una persona (stile Places "People" / Instagram): avatar, nome, @nome e una riga di contesto
// ("Ti segue", "Amici"), a destra Segui in un tocco. Chi ha il profilo privato (ma è amico) non ha link né Segui.
function Riga({ p, viewer }: { p: PersonaMia & { id: string }; viewer: string }) {
  const nome = personName(p);
  const amici = p.io_seguo && p.mi_segue;
  // Revisore 3/12: nella scheda Seguaci "Ti segue" è ovvio (e "Ricambia" lo dice già): solo "Vi seguite".
  const contesto = amici ? "Vi seguite" : null;
  const corpo = (
    <>
      <Avatar person={p} size={48} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display text-[15px] font-semibold text-text">{nome}</span>
        <span className="flex min-w-0 text-[13px] text-text-muted">
          <span className="truncate">{p.handle ? `@${p.handle}` : "Profilo privato"}</span>
          {contesto && <span className="shrink-0 whitespace-pre">{` · ${contesto}`}</span>}
        </span>
      </span>
    </>
  );
  return (
    <li data-testid="persona-riga" className="flex min-h-16 items-center gap-3 py-2">
      {p.handle ? (
        <Link href={profilePath(p.handle)} className="flex min-w-0 flex-1 items-center gap-3 active:opacity-70">{corpo}</Link>
      ) : (
        <span className="flex min-w-0 flex-1 items-center gap-3">{corpo}</span>
      )}
      {p.is_public && (
        <SeguiButton
          viewerId={viewer}
          targetId={p.id}
          targetName={nome}
          initialFollowing={p.io_seguo}
          returnPath="/profilo/persone"
          etichetta={p.mi_segue ? "Ricambia" : "Segui"}
          compact
        />
      )}
    </li>
  );
}

// Card orizzontale "Persone che potresti conoscere": chi seguono le persone che segui.
// Da quanti posti in comune lo si dice sulla card (sotto, due posti salvati da tutti e due direbbero poco).
const MIN_COMUNI_SUGGERITO = 3;

function Suggerito({ p, viewer, gusto }: { p: PersonaMia & { id: string; handle: string }; viewer: string; gusto?: GustoComune }) {
  const nome = personName(p);
  const altri = p.in_comune - 1;
  // "tramite" è sempre un profilo pubblico che segui (la funzione non conta i privati).
  const comuni = gusto && gusto.posti >= MIN_COMUNI_SUGGERITO ? gusto : null;
  const perche = comuni
    ? `Tramite ${p.tramite ?? "chi segui"}`
    : `Tra chi segui: ${p.tramite ?? "qualcuno"}${altri > 0 ? ` e ${altri === 1 ? "un'altra persona" : `altre ${altri} persone`}` : ""}`;
  return (
    <li data-testid="persona-suggerita" className="flex w-[148px] shrink-0 snap-start flex-col items-center rounded-card border border-[#e3e7e7] bg-white px-3 pb-3 pt-4 text-center shadow-card">
      <Link href={profilePath(p.handle)} className="flex w-full flex-col items-center active:opacity-70">
        <Avatar person={p} size={64} />
        <span className="mt-2 block w-full truncate font-display text-[14px] font-semibold text-text">{nome}</span>
        <span className="block w-full truncate text-[12px] text-text-muted">@{p.handle}</span>
        {comuni ? (
          // Gusti in comune (5/12): la ragione più forte per seguire qualcuno, solo da dati veri (salvati pubblici).
          <span className="mt-1 block min-h-8 w-full text-[12px] leading-4">
            <span data-testid="persona-suggerita-gusti" className="block truncate font-semibold text-brand">
              🤝 {comuni.posti} posti in comune
            </span>
            <span data-testid="persona-suggerita-perche" className="block truncate text-text-muted">
              {comuni.piaciuti > 0 ? `${comuni.piaciuti} piaciut${comuni.piaciuti === 1 ? "o" : "i"} a entrambi` : perche}
            </span>
          </span>
        ) : (
          <span data-testid="persona-suggerita-perche" className="mt-1 line-clamp-2 min-h-8 text-[12px] leading-4 text-text-muted">{perche}</span>
        )}
      </Link>
      <div className="mt-2">
        <SeguiButton viewerId={viewer} targetId={p.id} targetName={nome} initialFollowing={false} returnPath="/profilo/persone" compact />
      </div>
    </li>
  );
}

export default function PersoneView({
  viewer,
  tabIniziale,
  persone,
  pubblico,
  handle,
  gusti = {},
}: {
  viewer: string;
  tabIniziale: Tab;
  persone: PersonaMia[] | null;
  pubblico: boolean;
  handle: string | null;
  gusti?: Record<string, GustoComune>;
}) {
  const [tab, setTab] = useState<Tab>(tabIniziale);
  const tutte = persone ?? [];
  // Ordine garantito qui (revisore 3/12: union all nel database non lo promette): i più recenti prima; i suggeriti per persone in comune.
  const gruppo = (g: PersonaMia["gruppo"]) =>
    tutte.filter((p) => p.gruppo === g).sort((a, b) => (g === "suggerito" ? b.in_comune - a.in_comune : 0) || (b.quando ?? "").localeCompare(a.quando ?? ""));
  const seguaci = gruppo("seguace");
  const seguiti = gruppo("seguito");
  const lista = tab === "seguaci" ? seguaci : seguiti;
  const conNome = lista.filter((p): p is PersonaMia & { id: string } => !!p.id);
  const privati = lista.length - conNome.length;
  // Chi ti segue già sta in "Seguaci" con "Ricambia": qui non si ripete.
  // Ordine per gusto (5/12): prima chi ha più posti piaciuti a tutti e due, poi più posti in comune (da 3 in su),
  // poi l'ordine di prima (persone in comune, più recenti). Mai per numero di seguaci: niente premio alla popolarità.
  const forza = (id: string) => { const g = gusti[id]; return g && g.posti >= MIN_COMUNI_SUGGERITO ? g : { posti: 0, piaciuti: 0 }; };
  const suggeriti = gruppo("suggerito")
    .filter((p): p is PersonaMia & { id: string; handle: string } => !!p.id && !!p.handle && !p.mi_segue)
    .map((p, i) => ({ p, i, g: forza(p.id) }))
    .sort((a, b) => b.g.piaciuti - a.g.piaciuti || b.g.posti - a.g.posti || a.i - b.i)
    .map((x) => x.p);
  const conGusti = suggeriti.some((p) => forza(p.id).posti > 0);

  const scegli = (t: Tab) => {
    setTab(t);
    try { window.history.replaceState(null, "", `/profilo/persone?tab=${t}`); } catch {}
  };
  const tabCls = (on: boolean) =>
    `flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-pill text-[14px] font-display font-semibold transition-colors ${on ? "bg-white text-text shadow-card" : "text-text-muted"}`;

  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-[#f6f7f7] md:min-h-[calc(100dvh-3.5rem)]">
      <div className="mx-auto max-w-2xl px-4 pb-10 pt-3" data-testid="persone">
        <Link href="/profilo" data-testid="persone-indietro" className="-ml-2 inline-flex min-h-11 items-center gap-0.5 px-2 text-[15px] font-display font-semibold text-brand active:opacity-60">
          <ChevronLeft size={22} strokeWidth={2.25} aria-hidden /> Profilo
        </Link>
        <h1 className="mt-1 font-title text-[28px] leading-tight text-text">Le tue persone</h1>

        {persone === null ? (
          <p data-testid="persone-in-arrivo" className="mt-6 rounded-card border border-[#e3e7e7] bg-white p-5 text-center text-sm text-text-muted">
            Questa parte arriva a breve. Intanto trovi i tuoi amici in <Link href="/amici" className="font-semibold text-brand">Amici</Link>.
          </p>
        ) : (
          <>
            <div role="tablist" aria-label="Seguaci e seguiti" className="mt-4 flex gap-1 rounded-pill bg-[#eceff0] p-1">
              <button type="button" role="tab" aria-selected={tab === "seguaci"} data-testid="persone-tab-seguaci" onClick={() => scegli("seguaci")} className={tabCls(tab === "seguaci")}>
                Seguaci <span className="tabular-nums text-text-muted">{seguaci.length}</span>
              </button>
              <button type="button" role="tab" aria-selected={tab === "seguiti"} data-testid="persone-tab-seguiti" onClick={() => scegli("seguiti")} className={tabCls(tab === "seguiti")}>
                Seguiti <span className="tabular-nums text-text-muted">{seguiti.length}</span>
              </button>
            </div>

            <section role="tabpanel" aria-label={tab === "seguaci" ? "Seguaci" : "Seguiti"} className="mt-3 rounded-card border border-[#e3e7e7] bg-white px-4 py-1 shadow-card">
              {conNome.length > 0 && (
                <ul data-testid="persone-lista" className="divide-y divide-border">
                  {conNome.map((p) => <Riga key={`${tab}-${p.id}`} p={p} viewer={viewer} />)}
                </ul>
              )}
              {privati > 0 && (
                <p data-testid="persone-privati" className={`flex min-h-14 items-center gap-3 text-[13px] text-text-muted ${conNome.length ? "border-t border-border" : ""}`}>
                  <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f0f2f2] text-text-muted"><Lock size={18} strokeWidth={1.75} /></span>
                  {privati === 1 ? "Una persona con il profilo privato" : `${privati} persone con il profilo privato`}
                </p>
              )}
              {lista.length === 0 && (
                <div data-testid="persone-vuoto" className="flex flex-col items-center gap-3 px-2 py-6 text-center">
                  <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-light text-accent"><UserPlus size={24} strokeWidth={1.75} /></span>
                  {tab === "seguaci" ? (
                    <>
                      <p className="text-[15px] font-display font-semibold text-text">Ancora nessuno ti segue</p>
                      <p className="max-w-[17rem] text-[13px] text-text-muted">Manda la tua mappa a chi conosci: chi ti segue compare qui.</p>
                      {pubblico && handle ? (
                        <CondividiLink path={profilePath(handle)} cosa="profilo" title="La mia mappa su Mapetite" text="Ecco i miei posti preferiti su Mapetite" testId="persone-condividi" variant="solid" label="Condividi la mia mappa" />
                      ) : (
                        <Link href="/profilo#profilo-pubblico" data-testid="persone-rendi-pubblica" className="inline-flex min-h-11 items-center rounded-pill bg-brand px-5 text-sm font-display font-semibold text-white active:scale-[0.98]">
                          Fai vedere la tua mappa
                        </Link>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="text-[15px] font-display font-semibold text-text">Non segui ancora nessuno</p>
                      <p className="max-w-[17rem] text-[13px] text-text-muted">Segui amici e creator: i loro posti ti arrivano in home.</p>
                      <Link href="/amici#trova" data-testid="persone-trova" className="inline-flex min-h-11 items-center rounded-pill bg-brand px-5 text-sm font-display font-semibold text-white active:scale-[0.98]">
                        Trova amici
                      </Link>
                    </>
                  )}
                </div>
              )}
            </section>

            {suggeriti.length > 0 && (
              <section aria-labelledby="suggeriti-titolo" className="mt-7" data-testid="persone-suggerite">
                <h2 id="suggeriti-titolo" className="font-title text-[20px] leading-tight text-text">Persone che potresti conoscere</h2>
                <p className="mt-0.5 text-[13px] text-text-muted">{conGusti ? "Prima chi ha i tuoi gusti." : "Le seguono le persone che segui."}</p>
                <ul className="-mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2">
                  {suggeriti.map((p) => <Suggerito key={p.id} p={p} viewer={viewer} gusto={gusti[p.id]} />)}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

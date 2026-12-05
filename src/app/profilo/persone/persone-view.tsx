"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, Lock, UserPlus } from "lucide-react";
import Avatar from "@/components/avatar";
import SeguiButton from "@/components/segui-button";
import CondividiLink from "@/components/condividi-link";
import PersoneSuggerite from "@/components/persone-suggerite";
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
  // Ordine garantito qui (revisore 3/12: union all nel database non lo promette): i più recenti prima. I suggeriti
  // li ordina PersoneSuggerite (per gusti in comune).
  const gruppo = (g: PersonaMia["gruppo"]) =>
    tutte.filter((p) => p.gruppo === g).sort((a, b) => (b.quando ?? "").localeCompare(a.quando ?? ""));
  const seguaci = gruppo("seguace");
  const seguiti = gruppo("seguito");
  const lista = tab === "seguaci" ? seguaci : seguiti;
  const conNome = lista.filter((p): p is PersonaMia & { id: string } => !!p.id);
  const privati = lista.length - conNome.length;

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

            <PersoneSuggerite persone={tutte} viewer={viewer} gusti={gusti} returnPath="/profilo/persone" />
          </>
        )}
      </div>
    </div>
  );
}

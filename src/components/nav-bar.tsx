"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Bookmark, Earth, LogIn, Sparkles, UserRound, UsersRound, type LucideIcon } from "lucide-react";
import { logout } from "@/lib/supabase/actions";
import { dimenticaVisti } from "@/lib/visti-recenti";
import { withNext } from "@/lib/next-path";
import { eNuova, leggiAmiciVisto, scriviAmiciVisto } from "@/lib/amici-visto";

// Barra principale (piano 6.4): Assistente, Salvati, Mappa (al centro, tonda e più grande), Amici, Profilo.
// Lorenzo 16/10: la mappa al centro, come un mappamondo, così si capisce subito che è la mappa.
// "Dai un feedback" ed "Esci" stanno nel profilo (sezione "Account"). Da non registrati
// l'ultima voce è "Entra": porta all'accesso e poi riporta alla pagina dov'eri.

// "Entra" riporta alla pagina dov'eri (es. un locale condiviso, Stasera, Importa).
// Dalla mappa e dalla home no: dopo l'accesso si va comunque alla mappa.
// Da /login o /signup si conserva il `next` già presente.
function entraHref(pathname: string, search: string | null): string {
  if (pathname === "/login" || pathname === "/signup") {
    return withNext("/login", new URLSearchParams(search ?? "").get("next"));
  }
  if (pathname === "/" || pathname === "/mappa" || pathname.startsWith("/mappa/") || pathname.startsWith("/onboarding") || pathname.startsWith("/invito/")) return "/login";
  return withNext("/login", `${pathname}${search ? `?${search}` : ""}`);
}

// Link della voce "Salvati": la mappa aperta su "I miei salvati" (letto da map-view).
const SAVED_HREF = "/mappa?vista=salvati";

type Voce = {
  id: "esplora" | "assistente" | "salvati" | "amici" | "profilo" | "entra";
  label: string;
  href: string;
  Icon: LucideIcon;
  active: boolean;
};

const under = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

function voci(pathname: string, vista: string | null, search: string | null, loggedIn: boolean): Voce[] {
  const onMap = under(pathname, "/mappa");
  // Salvati: la mappa sui salvati e le pagine che nascono dai salvati (raccolte, "Stasera").
  const savedActive = (onMap && vista === "salvati") || under(pathname, "/raccolte") || under(pathname, "/stasera");
  return [
    { id: "assistente", label: "Assistente", href: "/assistente", Icon: Sparkles, active: under(pathname, "/assistente") },
    { id: "salvati", label: "Salvati", href: SAVED_HREF, Icon: Bookmark, active: savedActive },
    // Mappa (id "esplora"): solo sulla mappa, al centro della barra. Sulla home nessuna voce è
    // accesa: la home non è la mappa (giro 1/11, D5).
    { id: "esplora", label: "Mappa", href: "/mappa", Icon: Earth, active: onMap && !savedActive },
    // Amici: il feed, i profili delle persone (/u/<nome>) e le liste di gruppo (/gruppi).
    { id: "amici", label: "Amici", href: "/amici", Icon: UsersRound, active: under(pathname, "/amici") || under(pathname, "/u") || under(pathname, "/gruppi") },
    loggedIn
      ? { id: "profilo", label: "Profilo", href: "/profilo", Icon: UserRound, active: under(pathname, "/profilo") || under(pathname, "/me") }
      : { id: "entra", label: "Entra", href: entraHref(pathname, search), Icon: LogIn, active: under(pathname, "/login") || under(pathname, "/signup") || under(pathname, "/profilo") },
  ];
}

// Ritoccare la voce già accesa sulla mappa riporta all'inizio, come nelle app: "Salvati" riapre l'elenco
// dei salvati, "Mappa" torna a Esplora pulita (18/10: in alto non c'è più "Esplora / I miei salvati").
function ritocco(id: string, active: boolean, pathname: string) {
  if (active && pathname === "/mappa") window.dispatchEvent(new CustomEvent("mapetite:barra", { detail: id }));
}


// Proposta 118 (6/12): pallino corallo su «Amici» quando c'è una novità (le stesse di «Novità per te») arrivata dopo
// l'ultima visita ad Amici su questo telefono. Una lettura all'apertura dell'app e al ritorno dopo 10 minuti; l'ora
// della visita si scrive uscendo da Amici (o chiudendo l'app lì), così dentro Amici le righe nuove restano segnate.
const RILEGGI_MS = 10 * 60_000;
function useAmiciNovita(userId: string | null, suAmici: boolean): boolean {
  const [ultima, setUltima] = useState<string | null>(null);
  const [visto, setVisto] = useState<string | null>(null);
  const letta = useRef(0);
  const entrata = useRef<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let vivo = true;
    const leggi = () => {
      if (Date.now() - letta.current < RILEGGI_MS) return;
      fetch("/api/amici/novita", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!d) return;
          letta.current = Date.now(); // revisore 6/12: si segna solo una lettura riuscita
          if (vivo) setUltima(typeof d.ultima === "string" ? d.ultima : null);
        })
        .catch(() => { /* senza rete niente pallino */ });
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage si legge solo dopo il montaggio
    setVisto(leggiAmiciVisto());
    leggi();
    const alRitorno = () => { if (document.visibilityState === "visible") leggi(); };
    document.addEventListener("visibilitychange", alRitorno);
    return () => { vivo = false; document.removeEventListener("visibilitychange", alRitorno); };
  }, [userId]);

  useEffect(() => {
    if (!userId || !suAmici) return;
    entrata.current = new Date().toISOString();
    const segna = () => {
      if (!entrata.current) return;
      scriviAmiciVisto(entrata.current);
      setVisto(entrata.current);
    };
    const nascosta = () => { if (document.visibilityState === "hidden") segna(); };
    document.addEventListener("visibilitychange", nascosta);
    window.addEventListener("pagehide", segna);
    return () => { document.removeEventListener("visibilitychange", nascosta); window.removeEventListener("pagehide", segna); segna(); };
  }, [userId, suAmici]);

  return !suAmici && eNuova(ultima, visto);
}

export default function NavBar({ userId }: { userId: string | null }) {
  // useSearchParams va dentro Suspense; il fallback è la stessa barra senza i parametri.
  return (
    <Suspense fallback={<NavBarInner userId={userId} vista={null} search={null} />}>
      <NavBarWithParams userId={userId} />
    </Suspense>
  );
}

function NavBarWithParams({ userId }: { userId: string | null }) {
  const params = useSearchParams();
  return <NavBarInner userId={userId} vista={params.get("vista")} search={params.toString()} />;
}

function NavBarInner({ userId, vista, search }: { userId: string | null; vista: string | null; search: string | null }) {
  const pathname = usePathname();
  const items = voci(pathname, vista, search, !!userId);
  const amiciNovita = useAmiciNovita(userId, under(pathname, "/amici"));
  // Primo accesso a schermo intero (come Albo): la barra porterebbe fuori dal percorso.
  if (pathname.startsWith("/onboarding")) return null;

  return (
    <>
      {/* ── Mobile: barra fissa in basso, da app ──
          Altezza = h-16 (64px, comoda per il pollice) + pb env(safe-area-inset-bottom).
          VALORE GEMELLO: --nav-height-mobile in globals.css (4rem + safe area) deve restare
          sincronizzato con h-16. Se cambi l'altezza qui, aggiorna anche la variabile. */}
      <nav
        aria-label="Navigazione principale"
        data-testid="barra"
        data-app-nav
        className="fixed bottom-0 left-0 right-0 z-50 transform-gpu border-t border-border/70 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
          {items.map(({ id, label, href, Icon, active }) => {
            const ai = id === "assistente";
            if (id === "esplora") {
              // Mappa: cerchio più grande, con il mappamondo, dentro l'altezza della barra (se sporgesse
              // coprirebbe il centro delle barre fisse delle pagine: campo dell'assistente, Prenota…).
              return (
                <li key={id} className="flex">
                  <Link
                    href={href}
                    data-testid={`barra-${id}`}
                    aria-current={active ? "page" : undefined}
                    onClick={() => ritocco(id, active, pathname)}
                    className={`group flex flex-1 flex-col items-center justify-center gap-0.5 select-none outline-none [-webkit-tap-highlight-color:transparent] ${active ? "text-brand" : "text-text-muted"}`}
                  >
                    <span
                      aria-hidden
                      className={`flex h-[46px] w-[46px] items-center justify-center rounded-full bg-brand text-white shadow-card ring-2 transition-transform duration-200 group-active:scale-90 ${active ? "ring-accent/50" : "ring-transparent"}`}
                    >
                      <Icon className="h-6 w-6" strokeWidth={active ? 2.25 : 1.9} />
                    </span>
                    <span className={`text-[11px] leading-none font-display tracking-[0.01em] ${active ? "font-semibold" : "font-medium"}`}>
                      {label}
                    </span>
                  </Link>
                </li>
              );
            }
            return (
              <li key={id} className="flex">
                <Link
                  href={href}
                  data-testid={`barra-${id}`}
                  aria-current={active ? "page" : undefined}
                  aria-label={id === "amici" && amiciNovita ? "Amici, ci sono novità" : undefined}
                  onClick={() => ritocco(id, active, pathname)}
                  className={`group flex flex-1 flex-col items-center justify-center gap-1 select-none outline-none [-webkit-tap-highlight-color:transparent] transition-colors duration-150 ${
                    active ? "text-brand" : "text-text-muted"
                  }`}
                >
                  {/* Indicatore della voce attiva: pillola teal chiara dietro l'icona (dimensioni fisse: nessun salto). */}
                  <span
                    aria-hidden
                    className={`relative flex h-8 w-14 items-center justify-center rounded-pill transition-[background-color,transform] duration-200 group-active:scale-90 ${
                      active ? "bg-brand/10" : "bg-transparent"
                    }`}
                  >
                    <Icon
                      className={`h-[22px] w-[22px] ${ai && !active ? "text-accent" : ""}`}
                      strokeWidth={active ? 2.25 : 1.75}
                      fill={active && id === "salvati" ? "currentColor" : "none"}
                    />
                    {id === "amici" && amiciNovita && (
                      <span data-testid="barra-amici-novita" className="absolute right-[13px] top-[3px] h-2.5 w-2.5 rounded-full border-2 border-white bg-accent" />
                    )}
                  </span>
                  <span className={`text-[11px] leading-none font-display tracking-[0.01em] ${active ? "font-semibold" : "font-medium"}`}>
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* ── Desktop: barra fissa in alto ── */}
      <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-surface border-b border-border shadow-card hidden md:flex items-center justify-between px-6">
        <Link href="/" className="text-lg font-display font-semibold text-brand shrink-0">
          Mapetite
        </Link>

        <nav aria-label="Navigazione principale" className="flex items-center gap-1">
          {items
            .filter((v) => v.id !== "entra")
            .map(({ id, label, href, Icon, active }) => (
              <Link
                key={id}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-pill text-sm font-display transition-colors duration-150 ${
                  active ? "text-white bg-brand" : "text-text-muted hover:text-text hover:bg-brand/10"
                }`}
              >
                <span className="relative">
                  <Icon aria-hidden className={`h-5 w-5 ${id === "assistente" && !active ? "text-accent" : ""}`} strokeWidth={1.75} />
                  {id === "amici" && amiciNovita && <span aria-label="novità" role="img" className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-accent" />}
                </span>
                {label}
              </Link>
            ))}
        </nav>

        {userId ? (
          <form action={logout} onSubmit={() => dimenticaVisti()}>
            <button
              type="submit"
              className="rounded-btn bg-brand text-white px-4 py-2 text-sm font-display font-semibold hover:opacity-90 transition-opacity duration-150"
            >
              Esci
            </button>
          </form>
        ) : (
          <Link
            href={entraHref(pathname, search)}
            className="rounded-btn bg-brand text-white px-4 py-2 text-sm font-display font-semibold hover:opacity-90 transition-opacity duration-150"
          >
            Entra
          </Link>
        )}
      </header>
    </>
  );
}

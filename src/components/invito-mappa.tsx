"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Globe } from "lucide-react";
import { RendiPubblicaFoglio } from "@/components/rendi-pubblica";
import { trackFeature } from "@/lib/track";
import {
  SALVATO_EVENT,
  daProporre,
  homeMappaInPausa,
  leggiInvitoMappa,
  paginaSenzaInvito,
  scriviInvitoMappa,
} from "@/lib/invito-mappa";

// "Fai vedere la tua mappa agli amici?" subito dopo un salvataggio riuscito (Blocco 1, passo 2, 4/12). In produzione
// 0 profili pubblici su 7: il momento in cui uno ha appena salvato un posto è quello in cui ha senso chiederlo.
// - Solo con la mappa privata, al primo posto e (una volta) dal terzo in su; mai nel primo accesso né in /importa.
// - Leggero: una card in alto che non copre la conferma del salvataggio in basso e sparisce da sola.
// - "Scegli il tuo @nome" apre lo stesso foglio di /profilo (cosa vedono gli altri, cosa mai, "Rendi pubblica"):
//   il consenso resta esplicito, niente si accende da solo. "Non ora" la ferma per sempre su questo telefono,
//   e con lei la riga "La tua mappa è privata" in home (e viceversa: il "Non ora" in home ferma anche questa).
// - Una proposta alla volta: se in quel momento è aperto un altro foglio (es. "Com'è andata?"), questa aspetta.
const DURATA_MS = 15_000;
// Sulla mappa la card copre la barra di ricerca (revisore 4/12): lì dura meno.
const DURATA_MAPPA_MS = 8_000;
// Mappa già pubblica: lo si ricorda per la visita, così i salvataggi dopo non rileggono il profilo (revisore 4/12).
let giaPubblica = false;

type Privata = { handle: string; nome: string };

// Gli altri inviti alla mappa pubblica portano data-invito-mappa: se uno è nello schermo, questo non compare.
function altroInvitoInVista(): boolean {
  const h = window.innerHeight;
  return [...document.querySelectorAll("[data-invito-mappa]")].some((el) => {
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.bottom > 0 && r.top < h;
  });
}

export default function InvitoMappa({ userId }: { userId: string | null }) {
  const pathname = usePathname();
  const [invito, setInvito] = useState<Privata | null>(null);
  const [foglio, setFoglio] = useState<Privata | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const occupato = useRef(false);

  useEffect(() => {
    if (!userId) return;
    const onSalvato = async () => {
      if (occupato.current || paginaSenzaInvito(window.location.pathname)) return;
      const visto = leggiInvitoMappa();
      if (giaPubblica || visto === "no" || visto === "3" || homeMappaInPausa()) return;
      occupato.current = true;
      try {
        const r = await fetch("/api/invito-mappa", { cache: "no-store" }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
        const privata = r?.privata as Privata | null | undefined;
        if (r && r.privata === null) giaPubblica = true;
        const tipo = privata ? daProporre(Number(r.salvati) || 0, visto) : null;
        if (!privata || !tipo) return;
        // Lascia chiudere la finestra del salvataggio; se intanto si è aperto un altro foglio, niente invito ora.
        await new Promise((ok) => setTimeout(ok, 700));
        // Idem se sullo schermo c'è già un altro invito a rendere pubblica la mappa (riga in home, "Fatti trovare").
        if (document.querySelector('[aria-modal="true"]') || altroInvitoInVista() || paginaSenzaInvito(window.location.pathname)) return;
        scriviInvitoMappa(tipo);
        setInvito(privata);
        trackFeature("invito_mappa_pubblica", { stato: "mostrato", quando: tipo });
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setInvito(null), window.location.pathname.startsWith("/mappa") ? DURATA_MAPPA_MS : DURATA_MS);
      } finally {
        occupato.current = false;
      }
    };
    const on = () => { void onSalvato(); };
    window.addEventListener(SALVATO_EVENT, on);
    return () => {
      window.removeEventListener(SALVATO_EVENT, on);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [userId]);

  if (!userId) return null;
  return (
    <>
      {invito && !paginaSenzaInvito(pathname) && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-[55] flex justify-center px-4 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] md:top-14">
          <div
            role="status"
            data-testid="invito-mappa"
            className="pointer-events-auto w-full max-w-md rounded-card border border-border bg-white p-3 shadow-float"
          >
            <p className="flex items-start gap-2 text-[15px] font-display font-semibold leading-snug text-text">
              <Globe size={18} aria-hidden className="mt-0.5 shrink-0 text-accent" />
              Fai vedere la tua mappa agli amici?
            </p>
            <p className="mt-0.5 pl-[26px] text-[13px] leading-snug text-text-muted">Ora la vedi solo tu.</p>
            <div className="mt-2 flex items-center justify-end gap-1">
              <button
                type="button"
                data-testid="invito-mappa-no"
                onClick={() => {
                  scriviInvitoMappa("no");
                  trackFeature("invito_mappa_pubblica", { stato: "non-ora" });
                  setInvito(null);
                }}
                className="flex min-h-11 items-center px-3 text-sm font-display font-semibold text-text-muted active:opacity-60"
              >
                Non ora
              </button>
              <button
                type="button"
                data-testid="invito-mappa-si"
                onClick={() => {
                  trackFeature("invito_mappa_pubblica", { stato: "apri" });
                  if (timer.current) clearTimeout(timer.current);
                  setFoglio(invito);
                  setInvito(null);
                }}
                className="flex min-h-11 items-center rounded-pill bg-brand px-4 text-sm font-display font-semibold text-white active:scale-[0.98]"
              >
                Scegli il tuo @nome
              </button>
            </div>
          </div>
        </div>
      )}
      {foglio && (
        <RendiPubblicaFoglio
          userId={userId}
          handleIniziale={foglio.handle}
          nomeIniziale={foglio.nome}
          onChiudi={(pubblica) => {
            if (pubblica) trackFeature("invito_mappa_pubblica", { stato: "pubblica" });
            setFoglio(null);
          }}
        />
      )}
    </>
  );
}

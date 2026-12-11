"use client";

import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase/client-lazy";

// «Mostra i posti dove torno» (proposta 134, 11/12): con il profilo pubblico, chi lo apre vede «Giulia ci torna ·
// ↻ 3 volte» e gli amici la trovano in «Ci tornano». Acceso di default (migrazione 20261211b_ci_torna); spento,
// la vista pubblica dà 0 visite per tutti i tuoi posti, subito. Si salva al tocco, come «Rendi pubblico» spento.
// Senza la colonna (migrazione non applicata) o senza rete: la riga non c'è.
export default function MostraRitorni({ userId }: { userId: string }) {
  const [on, setOn] = useState<boolean | null>(null);
  const [errore, setErrore] = useState(false);
  useEffect(() => {
    let vivo = true;
    void (async () => {
      const client = await browserClient().catch(() => null);
      if (!client) return;
      const { data, error } = await client.from("profiles").select("mostra_ritorni").eq("id", userId).maybeSingle();
      const v = (data as { mostra_ritorni?: unknown } | null)?.mostra_ritorni;
      if (vivo && !error && typeof v === "boolean") setOn(v);
    })();
    return () => { vivo = false; };
  }, [userId]);
  if (on === null) return null;
  const cambia = async (next: boolean) => {
    setOn(next);
    setErrore(false);
    const client = await browserClient().catch(() => null);
    const res = client ? await client.from("profiles").update({ mostra_ritorni: next }).eq("id", userId) : null;
    if (!res || res.error) { setOn(!next); setErrore(true); }
  };
  return (
    <div data-testid="mostra-ritorni" className="mt-4 border-t border-border pt-4">
      <label className="flex cursor-pointer items-center justify-between gap-3">
        <span className="min-w-0">
          <span className="block font-display text-sm font-semibold text-text">Mostra i posti dove torno</span>
          <span className="block text-xs font-sans text-text-muted">«↻ 3 volte» sul profilo e per gli amici. Mai le date.</span>
        </span>
        <input type="checkbox" role="switch" name="mostra_ritorni" checked={on} aria-checked={on} onChange={(e) => void cambia(e.target.checked)} className="peer sr-only" />
        <span aria-hidden className="relative h-7 w-12 shrink-0 rounded-pill bg-border transition-colors duration-150 peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-brand after:absolute after:left-0.5 after:top-0.5 after:h-6 after:w-6 after:rounded-full after:bg-white after:shadow-card after:transition-transform after:duration-150 peer-checked:after:translate-x-5" />
      </label>
      {errore && <p role="alert" className="mt-1 text-xs font-sans text-error">Non sono riuscito a salvare: riprova.</p>}
    </div>
  );
}

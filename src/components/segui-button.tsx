"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { UserPlus, UserCheck, UserMinus } from "lucide-react";
import { browserClient } from "@/lib/supabase/client-lazy";
import { withNext } from "@/lib/next-path";
import { dimenticaMioNome } from "@/lib/share-place";

// "Segui" / "Segui già": scrive in follows con la sessione dell'utente (RLS: solo i propri
// follow, solo profili pubblici). Senza accesso porta alla registrazione e poi torna qui.
export default function SeguiButton({
  viewerId,
  targetId,
  targetName,
  initialFollowing,
  returnPath,
  onChange,
  compact = false,
  etichetta = "Segui",
}: {
  viewerId: string | null;
  targetId: string;
  targetName: string;
  initialFollowing: boolean;
  returnPath: string;
  onChange?: (following: boolean) => void;
  compact?: boolean;
  etichetta?: string; // "Ricambia" a chi ti segue già (/profilo/persone)
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 5/12: "Segui già" non toglie il follow al primo tocco (si tocca per sbaglio scorrendo): il primo tocco chiede
  // "Smetti di seguire?" per 4 secondi, il secondo conferma. Seguire resta un tocco solo.
  const [conferma, setConferma] = useState(false);
  useEffect(() => {
    if (!conferma) return;
    const t = setTimeout(() => setConferma(false), 4000);
    return () => clearTimeout(t);
  }, [conferma]);

  const size = compact ? "min-h-11 px-3 text-[13px]" : "min-h-11 px-5 text-sm";

  if (!viewerId) {
    return (
      <Link
        href={withNext("/signup", returnPath)}
        data-testid="segui"
        className={`inline-flex items-center justify-center gap-1.5 rounded-pill bg-accent font-display font-semibold text-white active:scale-95 ${size}`}
      >
        <UserPlus size={16} aria-hidden className="shrink-0" />
        Segui
      </Link>
    );
  }

  const toggle = async () => {
    if (busy) return;
    if (following && !conferma) {
      setConferma(true);
      return;
    }
    setConferma(false);
    setBusy(true);
    setError(null);
    const next = !following;
    const client = await browserClient().catch(() => null);
    if (!client) {
      setBusy(false);
      setError("Sei offline: riprova.");
      return;
    }
    const { error: err } = next
      ? await client.from("follows").insert({ follower_id: viewerId, followed_id: targetId })
      : await client.from("follows").delete().eq("follower_id", viewerId).eq("followed_id", targetId);
    setBusy(false);
    dimenticaMioNome();
    // 23505 = segui già (doppio tocco): lo stato giusto è "segui".
    if (err && !(next && err.code === "23505")) {
      setError("Non è andata. Riprova tra poco.");
      return;
    }
    setFollowing(next);
    onChange?.(next);
  };

  return (
    <span className="inline-flex flex-col items-start">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={following}
        aria-label={following ? (conferma ? `Conferma: smetti di seguire ${targetName}` : `Smetti di seguire ${targetName}`) : `Segui ${targetName}`}
        data-testid="segui"
        data-conferma={conferma ? "1" : undefined}
        className={`inline-flex items-center justify-center gap-1.5 rounded-pill font-display font-semibold active:scale-95 transition-colors duration-150 disabled:opacity-70 ${size} ${
          following ? (conferma ? "border border-error bg-white text-error" : "border border-border bg-white text-brand") : "bg-accent text-white"
        }`}
      >
        {following ? (
          conferma ? <UserMinus size={16} aria-hidden className="shrink-0" /> : <UserCheck size={16} aria-hidden className="shrink-0" />
        ) : (
          <UserPlus size={16} aria-hidden className="shrink-0" />
        )}
        {following ? (conferma ? "Smetti?" : "Segui già") : etichetta}
      </button>
      {error && (
        <span role="alert" className="mt-1 text-xs font-sans text-error">
          {error}
        </span>
      )}
    </span>
  );
}

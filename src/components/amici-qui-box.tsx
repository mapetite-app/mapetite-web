import Link from "next/link";
import Avatar from "@/components/avatar";
import { personName, profilePath } from "@/lib/handle";

// "2 amici ci sono stati · 1 lo vuole provare" (piani 5.3 e 6.2): solo tra le persone che segui.
// Usato dalla pagina pubblica del locale (dati dal server) e dalla scheda della mappa
// (dati da /api/places/amici). Nessun dato → chi lo usa non lo mostra.

// piaciuto (proposta 108, 3/12): il 👍 pubblico che l'amico ha messo al posto (lo vede già sul suo profilo pubblico).
export type FriendPerson = { user_id: string; handle: string; display_name: string | null; piaciuto?: boolean };

function sentence(n: number, one: string, many: string): string {
  return n === 1 ? `1 amico ${one}` : `${n} amici ${many}`;
}

export default function AmiciQuiBox({
  visitati,
  daProvare,
  className = "mx-5 mt-4",
}: {
  visitati: FriendPerson[];
  daProvare: FriendPerson[];
  className?: string;
}) {
  // Prima chi ha messo 👍, poi gli altri che ci sono stati, poi chi vuole provarlo (revisore 3/12).
  const people = [...visitati.filter((p) => p.piaciuto), ...visitati.filter((p) => !p.piaciuto), ...daProvare];
  if (people.length === 0) return null;
  const visited = new Set(visitati.map((p) => p.user_id));
  // "👍 A 2 amici su 3 è piaciuto" (proposta 108, come il "friend rating" di Beli ma solo con i 👍 veri; su al massimo
  // 50 amici letti, vedi loadFriendsAtPlace). Con un 👍 la riga dice solo quello: chi vuole provarlo resta nei nomi sotto.
  const piaciuti = visitati.filter((p) => p.piaciuto).length;
  const line = piaciuti > 0
    ? visitati.length === 1 ? `👍 A ${personName(visitati[0])} è piaciuto`
      : piaciuti === visitati.length ? `👍 Piaciuto a tutti e ${piaciuti} gli amici che ci sono stati`
      : piaciuti === 1 ? `👍 A ${personName(visitati.find((p) => p.piaciuto)!)} è piaciuto (1 su ${visitati.length})`
      : `👍 A ${piaciuti} amici su ${visitati.length} è piaciuto`
    : [
      visitati.length > 0 ? sentence(visitati.length, "ci è stato", "ci sono stati") : null,
      daProvare.length > 0 ? sentence(daProvare.length, "lo vuole provare", "lo vogliono provare") : null,
    ].filter(Boolean).join(" · ");

  return (
    <section data-testid="amici-qui" className={`${className} rounded-card border border-border bg-surface p-4`}>
      <div className="flex items-center gap-3">
        <span className="flex shrink-0 -space-x-2">
          {people.slice(0, 4).map((p) => (
            <Avatar key={p.user_id} person={p} size={32} className="ring-2 ring-surface" />
          ))}
        </span>
        <p className="min-w-0 font-display text-sm font-semibold text-brand">{line}</p>
      </div>
      <p className="mt-2 text-xs font-sans leading-relaxed text-text-muted">
        {people.slice(0, 6).map((p, i) => (
          <span key={p.user_id}>
            {i > 0 && ", "}
            <Link href={profilePath(p.handle)} className="font-display font-semibold text-text">{personName(p)}</Link>
            {visited.has(p.user_id) ? (p.piaciuto ? " (👍)" : " (l'ha provato)") : " (vuole provarlo)"}
          </span>
        ))}
        {people.length > 6 && ` e altri ${people.length - 6}`}
      </p>
    </section>
  );
}

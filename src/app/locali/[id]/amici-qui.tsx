import AmiciQuiBox from "@/components/amici-qui-box";
import { loadFriendsAtPlace } from "@/lib/social";

// "2 amici ci sono stati · 1 lo vuole provare" (piano 5.3): solo per chi ha l'accesso, solo tra
// le persone che segue, solo se ci sono dati. Altrimenti non si mostra nulla.
// Il riquadro è lo stesso della scheda della mappa (src/components/amici-qui-box.tsx).

export default async function AmiciQui({ placeId }: { placeId: string }) {
  const friends = await loadFriendsAtPlace(placeId);
  if (!friends) return null;
  // Al componente solo il 👍, mai gli altri tag (proposta 108).
  const slim = (p: (typeof friends.visitati)[number]) => ({ user_id: p.user_id, handle: p.handle, display_name: p.display_name, piaciuto: !!p.tags?.includes("Mi è piaciuto") });
  return <AmiciQuiBox visitati={friends.visitati.map(slim)} daProvare={friends.daProvare.map(slim)} />;
}

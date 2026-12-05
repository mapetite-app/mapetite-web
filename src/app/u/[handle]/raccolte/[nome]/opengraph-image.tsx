import { loadProfilePage } from "@/lib/social";
import { personInitial, personName } from "@/lib/handle";
import { isVisited, plural } from "@/lib/social-view";
import { isStateTag } from "@/lib/tags";
import { collectionFromParam, inCollection, placesLabel } from "@/lib/raccolte";
import { OG_SIZE, clip, immagineGenerica, immagineMappa } from "@/lib/og-mappa";

// Anteprima del link di una raccolta (5/12): «“Romantici”, la raccolta di Giulia», quanti posti, i primi nomi
// (gli stessi della descrizione del link) e la mappa a puntini. Profilo privato o raccolta vuota: card generica.
export const alt = "Una raccolta di posti su Mapetite";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ handle: string; nome: string }> }) {
  const { handle, nome } = await params;
  const name = collectionFromParam(nome);
  const data = await loadProfilePage(handle);
  const places = data.stato === "ok" && name && !isStateTag(name) ? inCollection(data.places, name) : [];
  if (data.stato !== "ok" || !name || places.length === 0) return immagineGenerica();
  const provati = places.filter(isVisited).length;
  const nomi = places.slice(0, 2).map((p) => clip(p.name, 22));
  return immagineMappa({
    iniziale: personInitial(data.profile),
    sopra: `La raccolta di ${personName(data.profile)}`,
    titolo: `“${name}”`,
    sotto: (citta) => `@${data.profile.handle}${citta ? ` · ${citta}` : ""}`,
    numeri: [placesLabel(places.length), provati > 0 ? plural(provati, "provato", "provati") : null].filter(Boolean).join(" · "),
    riga: `${nomi.join(", ")}${places.length > 2 ? ` e altri ${places.length - 2}` : ""}`,
    invito: "Apri la raccolta →",
    posti: places,
  });
}

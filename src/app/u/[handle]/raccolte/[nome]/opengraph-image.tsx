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
  return immagineMappa({
    iniziale: personInitial(data.profile),
    sopra: `La raccolta di ${personName(data.profile)}`,
    titolo: `“${name}”`,
    sotto: (citta) => `@${data.profile.handle}${citta ? ` · ${citta}` : ""}`,
    numeri: [placesLabel(places.length), provati > 0 ? plural(provati, "provato", "provati") : null].filter(Boolean).join(" · "),
    // Revisore 5/12: un nome solo e «e altri N» mai tagliato (prima due nomi troncati e «e al…»).
    riga: `${clip(places[0].name, 30)}${places.length > 1 ? ` e ${places.length === 2 ? "un altro" : `altri ${places.length - 1}`}` : ""}`,
    invito: "Apri la raccolta →",
    posti: places,
  });
}

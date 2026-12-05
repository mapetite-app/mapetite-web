import { MAX_POSTI_PROFILO, loadProfilePage } from "@/lib/social";
import { personInitial, personName } from "@/lib/handle";
import { contaStati, plural, topTypes } from "@/lib/social-view";
import { categoryLabel } from "@/lib/category-label";
import { tipoPlurale } from "@/lib/scaffali-salvati";
import { OG_SIZE, elenco, immagineGenerica, immagineMappa } from "@/lib/og-mappa";

// Anteprima del link della "mia mappa" (WhatsApp, Telegram, iMessage), 5/12: chi riceve il link vede subito
// di chi è, quanti posti ha provato, che tipi di posto ama e la forma della sua mappa (nessun nome di locale).
// Solo per i profili pubblici: un profilo privato o inesistente ha la card generica.
export const alt = "La mappa del gusto di una persona su Mapetite";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const data = await loadProfilePage(handle);
  if (data.stato !== "ok") return immagineGenerica();
  const { profile, places } = data;
  const conti = contaStati(places, profile, MAX_POSTI_PROFILO);
  const tipi = topTypes(places, (c) => categoryLabel(c), 3).map((t) => tipoPlurale(t.tipo).toLowerCase());
  return immagineMappa({
    iniziale: personInitial(profile),
    sopra: "La mappa di",
    titolo: personName(profile),
    sotto: (citta) => `@${profile.handle}${citta ?? profile.city ? ` · ${citta ?? profile.city}` : ""}`,
    numeri: [conti.provati > 0 ? plural(conti.provati, "provato", "provati") : null, conti.daProvare > 0 ? plural(conti.daProvare, "da provare", "da provare") : null].filter(Boolean).join(" · "),
    riga: tipi.length > 0 ? `Soprattutto ${elenco(tipi)}` : null,
    invito: "Guarda dove mangia →",
    posti: places,
  });
}

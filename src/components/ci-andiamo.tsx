"use client";

import { useSyncExternalStore } from "react";
import { MessageCircle } from "lucide-react";
import { trackFeature } from "@/lib/track";

// "Ci andiamo?" sotto la card del feed Amici (proposta 111, 4/12): apre WhatsApp con il messaggio già scritto
// per l'amico e il link al posto su Mapetite. wa.me senza numero fa scegliere il contatto: nessun dato passa
// da noi, solo il segnale d'uso (senza nome né testo). Azione secondaria: il tasto principale resta "＋ Salva".
export function messaggioCiAndiamo(posto: string, stato: "piaciuto" | "provato" | "da_provare", link: string | null): string {
  const testo = stato === "piaciuto"
    ? `Ti è piaciuto ${posto}: mi ci porti?`
    : stato === "provato"
      ? `Sei stato da ${posto}: com'è? Ci andiamo insieme questa settimana?`
      : `Ho visto che hai salvato ${posto} su Mapetite: ci andiamo insieme questa settimana?`;
  return link ? `${testo}\n${link}` : testo;
}

const nessunAscolto = () => () => {};

export default function CiAndiamo({ placeId, nome, provato, piaciuto }: { placeId: string; nome: string; provato: boolean; piaciuto: boolean }) {
  // L'indirizzo del sito si conosce solo nel telefono: sul server il messaggio parte senza link, poi si completa.
  const origine = useSyncExternalStore(nessunAscolto, () => window.location.origin, () => "");
  const stato = piaciuto ? "piaciuto" : provato ? "provato" : "da_provare";
  const link = origine ? `${origine}/locali/${placeId}` : null;
  const href = `https://wa.me/?text=${encodeURIComponent(messaggioCiAndiamo(nome, stato, link))}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="ci-andiamo"
      aria-label={`Ci andiamo? Scrivi su WhatsApp per andare insieme a ${nome}`}
      onClick={() => trackFeature("ci_andiamo", { stato })}
      className="mt-1 inline-flex min-h-11 self-start items-center gap-1.5 px-1 text-[13px] font-display font-semibold text-brand active:opacity-70"
    >
      <MessageCircle size={15} aria-hidden /> Ci andiamo?
    </a>
  );
}

import { loadScoperti } from "@/lib/scoperti";
import type { MappaGusto } from "@/lib/mappa-gusto";
import { ScopertiFila, ScopertiPerCitta } from "@/components/home-scoperti-fila";

// "Scoperti su Mapetite" (blocco 2 "Scoperta", Lorenzo 2/12): posti veri, non tipi di posto, salvati da chi usa
// Mapetite nella tua città e che tu non hai. Meno di 2 posti: la sezione non c'è (una card sola sembra un errore).
const SERIF = "font-[family-name:var(--font-newsreader)]";
const base = (posti: { soloRitorni?: boolean }[]) => posti.filter((p) => !p.soloRitorni).length;

// Proposta 113 (5/12): la stessa sezione in Amici quando non segui nessuno, così la pagina non è mai vuota.
export default async function HomeScoperti({ userId, citta, gusto, inAmici = false }: { userId: string | null; citta: string | null; gusto: MappaGusto | null; inAmici?: boolean }) {
  if (citta !== "Roma" && citta !== "Milano") {
    // 8/12 notte: senza città nel profilo (o senza accesso) la sceglie il telefono, tra le due liste preparate qui.
    if (inAmici) return null;
    const [roma, milano] = await Promise.all([loadScoperti(userId, "Roma", gusto), loadScoperti(userId, "Milano", gusto)]);
    if (base(roma) < 2 && base(milano) < 2) return null;
    return <ScopertiPerCitta liste={{ Roma: roma, Milano: milano }} />;
  }
  const dove = citta;
  const posti = await loadScoperti(userId, dove, gusto);
  if (base(posti) < 2) return null;
  return (
    <section data-testid={inAmici ? "amici-scoperti" : "home-scoperti"} aria-labelledby="home-scoperti-titolo" className="mt-8">
      <h2 id="home-scoperti-titolo" className={`${SERIF} ${inAmici ? "text-[24px]" : "text-[28px]"} font-medium leading-none text-text`}>{inAmici ? `Intanto, scoperti a ${dove}` : "Scoperti su Mapetite"}</h2>
      <p className="mt-1.5 text-xs font-sans text-text-muted">{inAmici ? "Salvati da chi usa Mapetite." : `Salvati da chi usa Mapetite a ${dove}. Tu non li hai ancora.`}</p>
      <ScopertiFila posti={posti} />
    </section>
  );
}

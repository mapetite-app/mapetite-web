// «Erano pieni? Ecco i tuoi piano B» (proposta 136, 12/12). Quando il locale dice no, i tuoi Da provare più adatti
// a prendere il suo posto: stesso tipo e stessa zona, poi solo stesso tipo nella stessa città, poi solo vicini. A parità,
// il salvato più vecchio (quello che aspetta da più tempo). Mai voto, recensioni o fama: sono posti che hai scelto tu.
// Puro: niente Google, niente AI; i dati vengono dai tuoi salvati e dalla cache dei verdetti.
import { distanceMeters } from "@/lib/distance";
import { stessoTipo } from "@/lib/scegli-tre";

export type CandidatoPianoB = {
  id: string; // places.id (UUID): /mappa?salvato=UUID apre la scheda
  gid: string | null; // Google Place ID, per riconoscere le prenotazioni fatte col Place ID
  name: string;
  category: string | null;
  lat: number;
  lng: number;
  zona: string | null;
  verdict: string | null;
  salvatoIl: string | null;
};
export type TipoPosto = { category: string | null; name: string };
export type PianoB = CandidatoPianoB & { vicino: boolean; tipo: boolean; metri: number | null };

export const PIANO_B_MAX = 3;
export const VICINO_M = 2_000; // «stessa zona»: a piedi o due fermate
export const CITTA_M = 15_000; // oltre, un posto dello stesso tipo è in un'altra città

export function scegliPianoB(
  pieno: { placeId: string; lat: number | null; lng: number | null },
  tipoPieno: TipoPosto | null,
  candidati: readonly CandidatoPianoB[],
  esclusi: ReadonlySet<string>,
  max = PIANO_B_MAX,
): PianoB[] {
  const dove = pieno.lat != null && pieno.lng != null ? { lat: pieno.lat, lng: pieno.lng } : null;
  const scelti = candidati.flatMap((c, i) => {
    if (c.id === pieno.placeId || c.gid === pieno.placeId || esclusi.has(c.id) || (c.gid && esclusi.has(c.gid))) return [];
    const metri = dove ? distanceMeters(dove, c) : null;
    const vicino = metri != null && metri <= VICINO_M;
    // Senza la posizione del posto pieno non si sa la città: il tipo da solo non basta (potrebbe essere a Milano).
    const tipo = !!tipoPieno && metri != null && metri <= CITTA_M && stessoTipo(tipoPieno, c);
    if (!vicino && !tipo) return [];
    const rango = vicino && tipo ? 0 : tipo ? 1 : 2;
    const t = c.salvatoIl ? Date.parse(c.salvatoIl) : NaN;
    return [{ i, rango, t: Number.isFinite(t) ? t : Infinity, p: { ...c, vicino, tipo, metri } }];
  });
  return scelti
    .sort((a, b) => a.rango - b.rango || a.t - b.t || a.i - b.i)
    .slice(0, max)
    .map((x) => x.p);
}

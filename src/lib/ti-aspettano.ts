// «Ti aspettano» (proposta 131, 10/12): in home i tuoi «Da provare» veri, prima quelli salvati da più tempo.
// Il bisogno di VISIONE.md è "ritrovarlo nel momento giusto": un posto salvato a ottobre oggi è sepolto in fondo ai
// Salvati. Ordine dalla data in cui l'hai salvato, mai dalla fama. Zero Google, zero AI: il verdetto viene dalla cache
// place_synthesis (se non c'è, la tua nota; se non c'è nemmeno quella, nessuna frase inventata).
import { isWanted } from "@/lib/tags";

export type Aspetta = {
  id: string; // UUID del posto in places: /mappa?salvato=UUID apre la sua scheda
  name: string;
  category: string | null;
  lat: number | null;
  lng: number | null;
  verdict: string | null;
  note: string | null;
  salvatoIl: string; // created_at del salvato
};

export type RigaSalvato = {
  created_at?: string | null;
  tags: string[] | null;
  note?: string | null;
  places: { id?: string | null; name: string | null; category: string | null; lat?: number | null; lng?: number | null; google_place_id?: string | null; business_status?: string | null; verdetto?: string | null } | null;
};

export const MIN_ASPETTANO = 2;
export const MAX_ASPETTANO = 8;

// I Da provare con un posto valido e non chiuso per sempre, il più vecchio prima (a parità, l'ordine di partenza).
export function scegliAspettano(righe: RigaSalvato[], verdetti: Map<string, string>): Aspetta[] {
  const validi = righe.flatMap((r, i) => {
    const p = r.places;
    if (!p?.id || !p.name || !r.created_at || !isWanted(r.tags)) return [];
    if (/CLOSED_PERMANENTLY/.test(p.business_status ?? "")) return [];
    const t = Date.parse(r.created_at);
    if (!Number.isFinite(t)) return [];
    const v = (p.google_place_id ? verdetti.get(p.google_place_id) : null) ?? p.verdetto ?? null;
    return [{ i, t, a: { id: p.id, name: p.name, category: p.category, lat: p.lat ?? null, lng: p.lng ?? null, verdict: v?.trim() || null, note: r.note?.trim() || null, salvatoIl: r.created_at } }];
  });
  if (validi.length < MIN_ASPETTANO) return [];
  return validi.sort((x, y) => x.t - y.t || x.i - y.i).slice(0, MAX_ASPETTANO).map((x) => x.a);
}

// "Salvato oggi", "ieri", "5 giorni fa", "3 settimane fa", "2 mesi fa", "più di un anno fa" (giorni nel fuso di Roma).
export function salvatoDa(iso: string, adesso: Date): string {
  const giorno = (d: Date) => {
    const s = d.toLocaleDateString("en-CA", { timeZone: "Europe/Rome" });
    return Date.parse(`${s}T00:00:00Z`);
  };
  const g = Math.round((giorno(adesso) - giorno(new Date(iso))) / 86_400_000);
  if (g <= 0) return "Salvato oggi";
  if (g === 1) return "Salvato ieri";
  if (g < 14) return `Salvato ${g} giorni fa`;
  if (g < 60) return `Salvato ${Math.floor(g / 7)} settimane fa`;
  if (g < 365) return `Salvato ${Math.floor(g / 30)} mesi fa`;
  return "Salvato più di un anno fa";
}

// Proposta 97 "Aperto a Natale?" (PROBLEMI.md 39): in "Stasera dove andiamo?" i giorni di festa vicini
// ("Il 25 a pranzo", "Il 31 sera"…) come ore da scegliere. Per un giorno di festa un salvato è "aperto" o
// "chiuso" SOLO se il locale ha detto a Google gli orari di quel giorno (specialDays, che Google dà per i
// 7 giorni coperti da currentOpeningHours); mai dedotto dagli orari di tutti i giorni: allora "non ancora noti".
// Senza import con "@/": il giro automatico lo importa direttamente con Node.
import type { OraStasera } from "./ore-stasera";

type Punto = { day?: number; hour?: number; minute?: number; date?: { year?: number; month?: number; day?: number } };
type Periodo = { open?: Punto; close?: Punto };
export type InfoFeste = { speciali: string[]; correnti: Periodo[] | null; tel: string | null };

// Giorno (MM-GG), etichetta e ora tipica del pasto. Il 24 e il 31 la sera, gli altri a pranzo.
const FESTE: { md: string; id: string; label: string; riepilogo: string; hour: number; minute: number }[] = [
  { md: "12-24", id: "f1224", label: "Il 24 sera", riepilogo: "il 24 sera", hour: 20, minute: 30 },
  { md: "12-25", id: "f1225", label: "Il 25 a pranzo", riepilogo: "il 25 a pranzo", hour: 13, minute: 0 },
  { md: "12-26", id: "f1226", label: "Il 26 a pranzo", riepilogo: "il 26 a pranzo", hour: 13, minute: 0 },
  { md: "12-31", id: "f1231", label: "Il 31 sera", riepilogo: "il 31 sera", hour: 21, minute: 0 },
  { md: "01-01", id: "f0101", label: "Il 1° a pranzo", riepilogo: "il 1° a pranzo", hour: 13, minute: 0 },
  { md: "01-06", id: "f0106", label: "Il 6 a pranzo", riepilogo: "il 6 a pranzo", hour: 13, minute: 0 },
];
// Google copre oggi e i 6 giorni dopo: oltre, il giorno non si propone (diremmo solo "non ancora noti").
const FINESTRA = 6;

const giornoUtc = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : NaN;
};
const isoDa = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** "AAAA-MM-GG" più n giorni. */
export function dataPiuGiorni(iso: string, n: number): string {
  const b = giornoUtc(iso);
  return Number.isNaN(b) ? iso : isoDa(b + n * 86_400_000);
}

/** Le scelte del filtro "Aperto quando?" (proposta 97): domani è una festa → la scelta di domani per lo stesso pasto
 *  lascia il posto al giorno di festa con il suo nome ("Il 25 a pranzo" al posto di "Domani a pranzo"), niente due
 *  scelte per lo stesso momento; l'altro pasto resta (il 23 "Domani a pranzo" c'è ancora, accanto a "Il 24 sera"). */
export function senzaDomaniDiFesta<T extends { id: string }>(scelte: T[], oggi: string): T[] {
  const f = FESTE.find((x) => x.md === dataPiuGiorni(oggi, 1).slice(5));
  if (!f) return scelte;
  const doppione = f.hour >= 18 ? "domani-cena" : "domani-pranzo";
  return scelte.filter((s) => s.id !== doppione);
}

/** "Aperto ora" di Google in un giorno di festa: vale solo se il locale ha detto a Google gli orari di oggi
 *  (specialDays); sennò null ("non si sa"), mai dedotto dagli orari di tutti i giorni (minore della 97: la mappa
 *  il 25 con "Adesso" o "Qualsiasi" diceva "Aperto ora" dagli orari normali). */
export function apertoOraInFesta(openNow: boolean | null, speciali: string[], oggi: string): boolean | null {
  return isGiornoFesta(oggi) && !speciali.includes(oggi) ? null : openNow;
}

export function isFesta(id: string | null | undefined): boolean {
  return !!id && FESTE.some((f) => f.id === id);
}

/** "AAAA-MM-GG" è uno dei giorni di festa? Quel giorno anche "Adesso" e "Alle 13" seguono le regole delle feste
 *  (revisore 29/11: il 25 alle 11 "Alle 13" diceva "aperto" dagli orari di tutti i giorni). */
export function isGiornoFesta(iso: string): boolean {
  return FESTE.some((f) => f.md === iso.slice(5));
}

/** Le feste da proporre con `oggi` ("AAAA-MM-GG", ora di Roma): solo quelle da domani a 6 giorni dopo (oggi ci
 *  sono già le ore di oggi, che in un giorno di festa seguono le regole delle feste). */
export function oreFeste(oggi: string): (OraStasera & { data: string })[] {
  const base = giornoUtc(oggi);
  if (Number.isNaN(base)) return [];
  const out: (OraStasera & { data: string })[] = [];
  for (let i = 0; i <= FINESTRA; i++) {
    const ms = base + i * 86_400_000;
    const data = isoDa(ms);
    const f = FESTE.find((x) => x.md === data.slice(5));
    if (!f) continue;
    // Il giorno di festa di oggi non si ripete: ci sono già "Adesso" e le ore dei pasti, con le regole delle feste.
    if (i === 0) continue;
    out.push({ id: f.id, label: f.label, riepilogo: f.riepilogo, data, t: { day: new Date(ms).getUTCDay(), hour: f.hour, minute: f.minute } });
  }
  return out;
}

/** Oggi a Roma ("AAAA-MM-GG"); nel telefono `?oggi=2026-12-20` lo finge per la demo e il giro (solo la data:
 *  gli orari restano quelli veri di Google, quindi fuori dai 7 giorni coperti tutto resta "non ancora noto"). */
export function oggiPerFeste(now = new Date()): string {
  if (typeof window !== "undefined") {
    try {
      const q = new URLSearchParams(window.location.search).get("oggi");
      if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
    } catch { /* la data vera */ }
  }
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** La festa scelta, ricalcolata al tocco (null se ormai fuori dalla finestra o passata). */
export function festaAlTocco(id: string, oggi: string): (OraStasera & { data: string }) | null {
  return oreFeste(oggi).find((o) => o.id === id) ?? null;
}

const minutiDi = (p: Punto | undefined, fallbackData: string): number | null => {
  if (!p) return null;
  const d = p.date?.year && p.date.month && p.date.day ? Date.UTC(p.date.year, p.date.month - 1, p.date.day) : giornoUtc(fallbackData);
  if (Number.isNaN(d)) return null;
  return d / 60_000 + (p.hour ?? 0) * 60 + (p.minute ?? 0);
};

/** Aperto quel giorno a quell'ora? true/false solo se il locale ha detto a Google gli orari di quel giorno;
 *  null = non ancora noti (nessun orario delle feste, o periodi senza data). */
export function apertoInFesta(info: InfoFeste | null | undefined, data: string, hour: number, minute: number): boolean | null {
  if (!info || !info.speciali.includes(data)) return null;
  const periodi = info.correnti ?? [];
  // Senza le date sui periodi non si sa a quale giorno vero si riferiscono: meglio "non ancora noti".
  if (periodi.length === 0 || !periodi.some((p) => p.open?.date?.year)) return null;
  const target = giornoUtc(data) / 60_000 + hour * 60 + minute;
  for (const p of periodi) {
    if (!p.open?.date?.year) continue;
    const o = minutiDi(p.open, data);
    if (o == null) continue;
    // Senza chiusura: aperto sempre (h24).
    if (!p.close) { if (target >= o) return true; continue; }
    const c = minutiDi(p.close, data);
    if (c == null) continue;
    if (target >= o && target < c) return true;
  }
  return false;
}

/** Il giorno (a Roma, "AAAA-MM-GG") di un momento, per sapere se una riapertura cade in un giorno di festa. */
export function dataRoma(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Sesto revisore 30/11: "apre domani alle 12" dagli orari di tutti i giorni non vale se domani è una festa. */
export function riaperturaInFesta(d: Date | null | undefined): boolean {
  return !!d && isGiornoFesta(dataRoma(d));
}

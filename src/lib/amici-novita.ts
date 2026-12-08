import type { PersonaMia, PublicSaved } from "@/lib/social";
import { OPINION_DISLIKE, OPINION_LIKE } from "@/lib/tags";

// «Novità» in Amici (5/12 notte, blocco 1 "Social"): le tre cose che chi segue gli amici vuole sapere, in cima alla
// pagina invece che sepolte nel feed. (1) Chi ha iniziato a seguirti e non ricambi: «Segui anche tu». (2) Un amico ha
// provato un posto che hai tra i Da provare: il suo parere arriva quando serve. (3) Un amico vuole provare un posto
// dove sei già stato e ti è piaciuto: puoi dirgli com'è. Solo righe pubbliche (salvati_pubblici, mie_persone) e i
// miei tag; zero Google. Al massimo 4 righe, le più recenti; niente sezione se non c'è niente.
const MAX = 4;
const GIORNI = 30;
const VISITATO = "Già visitato";

export type Novita =
  | { tipo: "seguace"; quando: string; persona: PersonaMia }
  | { tipo: "provato"; quando: string; riga: PublicSaved }
  | { tipo: "vuole"; quando: string; riga: PublicSaved }
  // «Ti hanno risposto» (8/12): una domanda di «Chiedi agli amici» con risposte (chi risponde può non avere l'app).
  | { tipo: "risposta"; quando: string; domanda: DomandaConRisposte };

export type DomandaConRisposte = { codice: string; testo: string; risposte: number; ultima: string | null; nomi: string[]; persone: number };

export function trovaNovita(persone: PersonaMia[], attivita: PublicSaved[], mieiTag: Record<string, string[]>, now = new Date(), domande: DomandaConRisposte[] = []): Novita[] {
  const dal = new Date(now.getTime() - GIORNI * 86_400_000).toISOString();
  const out: Novita[] = [];
  // Le risposte alle mie domande: al massimo le 2 più recenti (le altre sono in /chiedi).
  for (const d of domande.filter((x) => x.risposte > 0 && x.ultima && x.ultima >= dal).sort((a, b) => b.ultima!.localeCompare(a.ultima!)).slice(0, 2)) {
    out.push({ tipo: "risposta", quando: d.ultima!, domanda: d });
  }
  for (const p of persone) {
    if (p.gruppo !== "seguace" || p.io_seguo || !p.id || !p.quando || p.quando < dal) continue;
    if (!p.display_name && !p.handle) continue; // senza nome niente riga: "Qualcuno ti segue" non aiuta
    out.push({ tipo: "seguace", quando: p.quando, persona: p });
  }
  const visti = new Set<string>();
  for (const s of attivita) {
    if (s.created_at < dal || visti.has(s.place_id)) continue;
    const miei = mieiTag[s.place_id];
    if (!miei || miei.includes(OPINION_DISLIKE)) continue;
    const loProvato = !!s.tags?.includes(VISITATO);
    const ioProvato = miei.includes(VISITATO);
    if (loProvato && !ioProvato) {
      out.push({ tipo: "provato", quando: s.created_at, riga: s });
      visti.add(s.place_id);
    } else if (!loProvato && ioProvato && miei.includes(OPINION_LIKE)) {
      out.push({ tipo: "vuole", quando: s.created_at, riga: s });
      visti.add(s.place_id);
    }
  }
  // Prima le risposte alle mie domande e i pareri sui posti (aiutano a scegliere), poi i nuovi seguaci; dentro, i più recenti.
  const peso = (n: Novita) => (n.tipo === "seguace" ? 1 : 0);
  return out.sort((a, b) => peso(a) - peso(b) || b.quando.localeCompare(a.quando)).slice(0, MAX);
}

/** Proposta 118 (6/12): l'ora della novità più recente, per il pallino su «Amici» nella barra. null se non ce n'è. */
export function ultimaNovita(novita: Novita[]): string | null {
  return novita.reduce<string | null>((m, n) => (!m || n.quando > m ? n.quando : m), null);
}

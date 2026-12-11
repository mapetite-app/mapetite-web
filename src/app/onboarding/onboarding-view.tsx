"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ChevronRight } from "lucide-react";
import { accettaInvito, chiInvita, completeOnboarding, skipOnboarding, tieniTre, trePerTe, type PostoTre } from "./actions";
import { getCategoryEmoji } from "@/lib/emoji";
import { categoryLabel } from "@/lib/category-label";
import { quartiereDi } from "@/lib/scaffali-salvati";
import { CUISINES, OCCASIONS, ATMOSPHERES, PRICE_RANGES } from "@/lib/preferences";
import { DIETE, SCOPERTE, TIPI, capito, fraseCapito, dieteValide, pulisciMappa, scopertaDedotta, type Scoperta } from "@/lib/mappa-gusto";
import { ZONE } from "@/lib/gusti";
import { amatiInFrase, amatiValidi } from "@/lib/tipi-locale";
import SelettoreGusti, { contaScelti } from "@/components/selettore-gusti";
import { trackFeature } from "@/lib/track";
import { cityArea } from "@/lib/named-city";
import { saveLastView } from "@/lib/last-view";
import { clearStoredInvite, isFriendCode, readStoredInvite, testoInvitoNo } from "@/lib/invito";
import Avatar from "@/components/avatar";
import PrimoPosto from "./primo-posto";
import { rememberPendingLink } from "@/lib/save-from-link";

const SERIF = "font-[family-name:var(--font-newsreader)]";

// Risposte in corso, conservate sul telefono (decisione 13b del backlog): se al salvataggio
// l'accesso è scaduto si passa dal login e, tornati qui, le risposte sono ancora tutte al loro
// posto. Valgono 2 giorni; si cancellano quando il salvataggio parte o con "Salta".
const DRAFT_KEY = "mapetite.benvenuto";
const DRAFT_TTL_MS = 2 * 24 * 60 * 60 * 1000;

interface Draft {
  step: number;
  cuisines: string[];
  occasions: string[];
  atmospheres: string[];
  priceRange: string | null;
  city: string | null;
  otherCity: string;
  otherOpen: boolean;
  zone: string[];
  su: string[];
  giu: string[];
  visti: string[];
  scoperta: Scoperta | null;
  diete: string[];
  amati: string[];
}

function readDraftRaw(): string | null {
  try {
    return localStorage.getItem(DRAFT_KEY);
  } catch {
    return null;
  }
}

function saveDraft(d: Draft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...d, ts: Date.now() }));
  } catch { /* archiviazione non disponibile: si va avanti senza */ }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch { /* niente da fare */ }
}

const vuota = (d: Draft) => d.step === 0 && !d.city && !d.otherOpen && !d.zone.length && !d.visti.length && !d.occasions.length && !d.priceRange && !d.diete.length && !d.amati.length;

// Solo valori che l'onboarding conosce: il contenuto del telefono si ricontrolla come un input.
function parseDraft(raw: string | null): Draft | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw);
    if (!o || typeof o !== "object" || typeof o.ts !== "number" || Date.now() - o.ts > DRAFT_TTL_MS) return null;
    const pick = (v: unknown, allowed: readonly { value: string }[]) =>
      Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && allowed.some((a) => a.value === x)) : [];
    const city = CITIES.some((c) => c.value === o.city) ? o.city : null;
    const m = pulisciMappa(o, (z) => ZONE.some((x) => x.nome === z && x.citta === city));
    // Bozza del primo accesso a 7 passi (prima di "Cosa ti piace?", 5/11): dal secondo passo in poi si sposta di uno.
    const passo = Number.isInteger(o.step) ? (o.step >= 1 && !Array.isArray(o.amati) ? o.step + 1 : o.step) : 0;
    const d: Draft = {
      step: Math.min(Math.max(passo, 0), TOTAL - 1),
      cuisines: pick(o.cuisines, CUISINES),
      occasions: pick(o.occasions, OCCASIONS),
      atmospheres: pick(o.atmospheres, ATMOSPHERES),
      priceRange: PRICE_RANGES.some((p) => p.value === o.priceRange) ? o.priceRange : null,
      city,
      otherCity: typeof o.otherCity === "string" ? o.otherCity.slice(0, 40) : "",
      otherOpen: o.otherOpen === true,
      zone: m.zone,
      su: m.su,
      giu: m.giu,
      visti: Array.isArray(o.visti) ? o.visti.filter((x: unknown): x is string => typeof x === "string" && TIPI.some((t) => t.id === x)) : [...m.su, ...m.giu],
      scoperta: m.scoperta,
      diete: dieteValide(o.diete),
      amati: amatiValidi(o.amati),
    };
    return vuota(d) ? null : d;
  } catch {
    return null;
  }
}

// Primo accesso dopo la registrazione: la "mappa del gusto" (sprint 25/10, LORENZO.md).
// Una domanda per schermata, come Albo (collaudo 23/10: il vecchio passo 3 ne aveva quattro insieme):
// città e zone, dieci tipi di posto 👍/👎, famosi o chicche, cosa eviti a tavola, occasioni, spesa,
// poi "Ecco cosa ho capito di te" e subito i posti per te. Tutto saltabile.
// Un solo stile in tutti i passi (mockup A): titolo serif, scelta segnata in teal pieno, tasto principale teal.
const STEPS = [
  { title: "Dove esci di solito?", subtitle: "Città e zone: i consigli partono da lì." },
  { title: "Cosa ti piace?", subtitle: "Tocca tutto quello che ti va." },
  { title: "Ci andresti?", subtitle: "Dieci tipi di posto: 👍 o 👎, d'istinto." },
  { title: "Famosi o chicche?", subtitle: "Scegli quello che ti somiglia di più." },
  { title: "Come mangi?", subtitle: "Diete e cose che eviti: le terrò sempre presenti." },
  { title: "Per cosa esci di solito?", subtitle: "Anche più di una risposta." },
  { title: "Quanto spendi di solito?", subtitle: "A persona, per una cena." },
  { title: "Ecco cosa ho capito di te", subtitle: "" },
] as const;
const TOTAL = STEPS.length;
const PASSO_AMATI = 1;
const PASSO_TIPI = 2;
const PASSO_SCOPERTA = 3;
const PASSO_DIETE = 4;
const PASSO_OCCASIONI = 5;
const PASSO_SPESA = 6;
const PASSO_CAPITO = 7;
// L'invito di un amico (revisore 14/11, quarto giro): un passo a sé dopo "Ecco cosa ho capito", solo se c'è un
// invito. Fuori da STEPS, ma conta nel contatore: chi arriva da un link vede "N di 8" e l'invito è "8 di 8"
// (revisore 15/11: prima frase e invito dicevano tutti e due "7 di 7").
const PASSO_INVITO = TOTAL;
// "Salva il primo posto" (proposta 52): l'ultimo passo, dopo la frase (e l'invito, se c'è). Non per chi rifà
// il profilo né per chi deve tornare a una pagina precisa (next): loro finiscono come prima.
const PASSO_GESTO = TOTAL + 1;
// Proposta 130 "Comincia da questi 3" (9/12): tra la frase (o l'invito) e "Salva il primo posto", tre posti veri di
// «Scoperti su Mapetite» della sua città scelti per i suoi gusti, da tenere in un tocco. Solo se ce ne sono 3 adatti
// (Roma o Milano), solo per chi fa il primo accesso (come il gesto). Facoltativo come il gesto.
const PASSO_TRE = TOTAL + 2;

const CITIES = [
  { value: "Roma", emoji: "🏛️" },
  { value: "Milano", emoji: "🏙️" },
];

// Scelta segnata: lo stesso aspetto per card, pillole e prezzi (collaudo 23/10: erano due stili diversi).
// Revisore 7/11: le card erano ancora chiare con il bollino e le pillole teal piene. Ora tutto teal pieno,
// testo bianco e spunta, come le chip di "Cosa ti piace?".
// Revisore 7/11: sulle card niente transizione di colore (il testo diventava bianco prima dello sfondo: lampo bianco su bianco).
const SCELTA_ON = "border-brand bg-brand text-white";
const SCELTA_OFF = "border-border bg-white";
// Dentro una card scelta: testo bianco, riga sotto bianca attenuata, cerchio dell'emoji velato, bollino bianco.
const titoloCard = (on: boolean) => `font-display text-lg font-semibold ${on ? "text-white" : "text-brand"}`;
const rigaCard = (on: boolean) => `text-sm font-sans ${on ? "text-white/80" : "text-text-muted"}`;
const cerchioCard = (on: boolean) => `flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-2xl ${on ? "bg-white/15" : "bg-surface"}`;
const BOLLINO = "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-brand";
const MAX_ZONE = 3;
const TASTO = "flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-6 font-display text-[17px] font-semibold transition-opacity active:scale-[0.98] disabled:opacity-40";
const TASTO_PIENO = `${TASTO} bg-brand text-white shadow-float hover:opacity-90`;
const TASTO_VUOTO = `${TASTO} border-2 border-brand bg-transparent text-brand`;

function toggle(arr: string[], value: string): string[] {
  return arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
}

function Chip({
  item,
  selected,
  onToggle,
}: {
  item: { value: string; label: string; emoji: string };
  selected: boolean;
  onToggle: (value: string) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onToggle(item.value)}
      // Revisore 5/11: stesso aspetto delle chip di "Cosa ti piace?" (teal pieno con la spunta), un passo prima.
      className={`inline-flex min-h-11 items-center gap-2 rounded-pill border-2 px-4 py-1.5 font-display text-[15px] font-semibold transition-colors ${selected ? SCELTA_ON : `${SCELTA_OFF} text-brand`}`}
    >
      {/* Designer 7/11: la spunta prende il posto dell'emoji, così la chip non si allarga e la riga non si riordina. */}
      {/* Revisore 7/11: senza emoji (le zone) niente spunta: bastano il pieno teal e il testo bianco. */}
      {item.emoji && <span aria-hidden className="flex w-5 justify-center">{selected ? <Check size={16} strokeWidth={3} /> : item.emoji}</span>}
      <span>{item.label}</span>
    </button>
  );
}

// Le risposte salvate sul telefono si leggono dopo l'idratazione (sul server non ci sono):
// con una bozza il modulo riparte da lì, senza effetti che rimettono a posto lo stato.
const noSubscribe = () => () => {};
// Risposte già salvate nel profilo (per "Rifalla"): servono da punto di partenza, mai come bozza.
export type DalProfilo = { city: string | null; occasions: string[]; priceRange: string | null; zone: string[]; su: string[]; giu: string[]; scoperta: Scoperta | null; diete: string[]; cuisines?: string[]; atmospheres?: string[]; amati?: string[] };

// "nomeNoto": il nome già nel profilo (per esempio dall'accesso con Google): il passo dell'invito non lo richiede.
export default function OnboardingView({ next = null, dalProfilo = null, nomeNoto = null }: { next?: string | null; dalProfilo?: DalProfilo | null; nomeNoto?: string | null }) {
  const raw = useSyncExternalStore(noSubscribe, readDraftRaw, () => null);
  // La bozza si legge una volta sola, all'apertura: le risposte salvate mentre si risponde non devono
  // far ripartire la schermata con "Ho ritrovato le risposte" (collaudo 23/10: lo vedeva chi entrava la prima volta).
  const client = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [aperta, setAperta] = useState<{ raw: string | null } | null>(null);
  if (client && aperta === null) setAperta({ raw });
  const draft = parseDraft(aperta?.raw ?? null);
  const base: Draft | null = dalProfilo
    ? {
        // Cucine e atmosfere scelte in /me/preferenze: si tengono (prima "Rifalla" le sovrascriveva).
        step: 0, cuisines: dalProfilo.cuisines ?? [], atmospheres: dalProfilo.atmospheres ?? [],
        otherCity: dalProfilo.city && !CITIES.some((c) => c.value === dalProfilo.city) ? dalProfilo.city : "",
        city: CITIES.some((c) => c.value === dalProfilo.city) ? dalProfilo.city : null,
        otherOpen: !!dalProfilo.city && !CITIES.some((c) => c.value === dalProfilo.city),
        occasions: dalProfilo.occasions.filter((o) => OCCASIONS.some((x) => x.value === o)),
        priceRange: PRICE_RANGES.some((x) => x.value === dalProfilo.priceRange) ? dalProfilo.priceRange : null,
        zone: dalProfilo.zone, su: dalProfilo.su, giu: dalProfilo.giu, visti: [...dalProfilo.su, ...dalProfilo.giu],
        scoperta: dalProfilo.scoperta, diete: dalProfilo.diete, amati: amatiValidi(dalProfilo.amati),
      }
    : null;
  return <Benvenuto key={draft ? "ripreso" : "nuovo"} next={next} initial={draft ?? base} ripreso={draft != null} nomeNoto={nomeNoto?.trim() || null} rifalla={!!dalProfilo} />;
}

function Benvenuto({ next, initial, ripreso, nomeNoto, rifalla }: { next: string | null; initial: Draft | null; ripreso: boolean; nomeNoto: string | null; rifalla: boolean }) {
  const conGesto = !next && !rifalla;
  const router = useRouter();
  const [step, setStep] = useState(initial?.step ?? 0);
  const cuisines = initial?.cuisines ?? [];
  const atmospheres = initial?.atmospheres ?? [];
  const [occasions, setOccasions] = useState<string[]>(initial?.occasions ?? []);
  const [priceRange, setPriceRange] = useState<string | null>(initial?.priceRange ?? null);
  const [city, setCity] = useState<string | null>(initial?.city ?? null);
  const [otherCity, setOtherCity] = useState(initial?.otherCity ?? "");
  const [otherOpen, setOtherOpen] = useState(initial?.otherOpen ?? false);
  const [zone, setZone] = useState<string[]>(initial?.zone ?? []);
  // Quarta zona toccata: la riga sopra le zone lo dice per qualche secondo.
  const [troppeZone, setTroppeZone] = useState(false);
  useEffect(() => {
    if (!troppeZone) return;
    const t = setTimeout(() => setTroppeZone(false), 3000);
    return () => clearTimeout(t);
  }, [troppeZone]);
  const [su, setSu] = useState<string[]>(initial?.su ?? []);
  const [giu, setGiu] = useState<string[]>(initial?.giu ?? []);
  const [visti, setVisti] = useState<string[]>(initial?.visti ?? []);
  const [scoperta, setScoperta] = useState<Scoperta | null>(initial?.scoperta ?? null);
  const [diete, setDiete] = useState<string[]>(initial?.diete ?? []);
  const [amati, setAmati] = useState<string[]>(initial?.amati ?? []);
  // Il passo dei 10 tipi 👍/👎 si salta solo se i gusti si scelgono adesso (non per quelli già nel profilo).
  const [amatiToccati, setAmatiToccati] = useState(false);
  const saltaTipi = amatiToccati && amati.length > 0;
  // Il passo più avanti visto: le diete si mandano solo se la persona ha visto la loro domanda
  // (saltandola restano quelle di prima); "famosi o chicche" proposto dai 👍 e visto vale come scelta.
  const [maxVisto, setMaxVisto] = useState(initial?.step ?? 0);
  // "Salva il primo posto": incollata una lista di Maps, si accende "Porta qui tutti i tuoi salvati".
  const [listaIncollata, setListaIncollata] = useState(false);
  const [submitting, setSubmitting] = useState<"importa" | "mappa" | "condividi" | null>(null);
  // Proposta 130: i tre posti (con la chiave dei gusti da cui vengono), quelli segnati e quanti sono stati tenuti.
  const [tre, setTre] = useState<{ chiave: string; posti: PostoTre[] } | null>(null);
  const [treTolti, setTreTolti] = useState<string[]>([]);
  const chiaveTreRef = useRef<string | null>(null); // la chiave dei posti a cui si riferisce treTolti
  const [tenuti, setTenuti] = useState(0);
  const [tenendo, setTenendo] = useState(false);
  // Revisore 9/12: la freccia dal primo posto torna ai 3 solo se li hai visti (con la rete lenta arrivavano dopo).
  const [treVisti, setTreVisti] = useState(false);
  // Invito che collega da solo e "Fatti trovare dagli amici" (Lorenzo 14/11: "non riesco a trovare nessuno").
  // Invito di un amico: chi invita (codice + nome) e a che punto è la risposta.
  // "no": la persona ha detto "Non ora"; "scaduto": il database ha detto di no (motivo: link scaduto, già usato, troppi).
  const [invito, setInvito] = useState<{ codice: string; nome: string | null; stato: "chiedi" | "salvo" | "amici" | "errore" | "scaduto" | "nome" | "no"; motivo?: string } | null>(null);
  // Un solo campo "Il tuo nome", nel passo dell'invito. "Profilo pubblico" non sta più nel primo accesso
  // (revisore 14/11, quarto giro: l'ultima schermata era troppo carica): è in Amici, un riquadro discreto.
  // Revisore 15/11: chi ha già un nome non lo riscrive (il server lo scartava): si parte da quello.
  const [mioNome, setMioNome] = useState(nomeNoto ?? "");
  const nomeRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  // Ogni risposta si conserva subito sul telefono (vedi DRAFT_KEY). La prima schermata ancora
  // vuota non lascia niente: chi apre e chiude l'onboarding non si ritrova una bozza vuota.
  // Dopo la frase (invito, primo posto) la bozza riparte dalla frase.
  const draftNow: Draft = { step: Math.min(step, PASSO_CAPITO), cuisines, occasions, atmospheres, priceRange, city, otherCity, otherOpen, zone, su, giu, visti, scoperta, diete, amati };
  const draftJson = JSON.stringify(draftNow);
  // Le risposte prese dal profilo ("Rifalla") diventano bozza solo quando la persona cambia qualcosa.
  const [partenza] = useState(draftJson);
  // C'è una bozza sul telefono (ripresa o scritta in questa visita)? Serve a cancellarla quando si toglie
  // l'ultima risposta: Roma scelta e poi tolta tornava con la ricarica, perché la bozza vuota era uguale
  // alla partenza e non si cancellava (collaudo del 26/10, B2).
  const bozzaScritta = useRef(ripreso);
  useEffect(() => {
    const d = JSON.parse(draftJson) as Draft;
    if (vuota(d)) { if (bozzaScritta.current) { clearDraft(); bozzaScritta.current = false; } return; }
    if (!bozzaScritta.current && draftJson === partenza) return;
    saveDraft(d);
    bozzaScritta.current = true;
  }, [draftJson, partenza]);

  // Revisore 7/11: senza la barra dell'app niente spazio riservato in fondo (ogni passo scorreva di 64 px a vuoto).
  useEffect(() => {
    document.documentElement.setAttribute("data-primo-accesso", "");
    return () => document.documentElement.removeAttribute("data-primo-accesso");
  }, []);

  // Ogni schermata parte dall'alto (prima restava lo scorrimento della precedente: titolo tagliato).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);
  // Aggiornamento durante il render, non in un effetto.
  if (step > maxVisto) setMaxVisto(step);
  // "Ho ritrovato le risposte" solo all'arrivo: tornando al passo ripreso non ricompare (collaudo del 24/10).
  const [lasciato, setLasciato] = useState(false);
  if (!lasciato && step !== (initial?.step ?? 0)) setLasciato(true);
  // "Rifai tutto" chiede conferma: un tocco solo cancellava dieci risposte (collaudo del 24/10).
  const [confermaRifai, setConfermaRifai] = useState(false);
  useEffect(() => {
    if (!confermaRifai) return;
    const t = setTimeout(() => setConfermaRifai(false), 4000);
    return () => clearTimeout(t);
  }, [confermaRifai]);

  // Arrivato da un link d'invito: la registrazione è fatta, il pannello lo conta una volta.
  // Arrivato da un link d'invito: la registrazione si conta una volta. Se è il link personale di un amico
  // (codice "i-…") la fine del primo accesso chiede "Diventa amico" o "Non ora" (revisore 14/11: prima
  // si diventava amici da soli, senza un sì). Il codice resta nel telefono finché non si risponde.
  useEffect(() => {
    const codice = readStoredInvite();
    if (!codice) return;
    trackFeature("invito_registrato", { contesto: isFriendCode(codice) ? "amico" : codice });
    if (!isFriendCode(codice)) { clearStoredInvite(); return; }
    let vivo = true;
    chiInvita(codice)
      .then((r) => {
        if (!vivo || r === "rete") return; // rete o database giù: il codice resta e si riprova alla prossima apertura
        // Già amici (non succede a chi si è appena iscritto, ma il link può essere vecchio): niente da chiedere.
        if (r && !r.amico) setInvito({ codice, nome: r.nome, stato: "chiedi" });
        else clearStoredInvite();
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, []);

  // L'invito aspetta ancora un sì o un no: dopo la frase c'è il suo passo.
  const invitoAperto = !!invito && invito.stato !== "amici" && invito.stato !== "scaduto" && invito.stato !== "no";

  const rispondiInvito = async (si: boolean) => {
    if (!invito) return;
    if (!si) {
      trackFeature("invito_amico", { stato: "non_ora" });
      clearStoredInvite();
      setInvito({ ...invito, stato: "no" });
      return;
    }
    setInvito({ ...invito, stato: "salvo" });
    const r = await accettaInvito(invito.codice, mioNome.trim()).catch(() => ({ stato: "rete" as const }));
    trackFeature("invito_amico", { stato: r.stato === "ok" ? "amici" : r.stato === "no" ? r.motivo : r.stato });
    if (r.stato === "rete") { setInvito({ ...invito, stato: "errore" }); return; }
    if (r.stato === "nome") { setInvito({ ...invito, stato: "nome" }); nomeRef.current?.focus(); return; }
    clearStoredInvite();
    // Revisore 14/11: niente sparizioni silenziose, e il motivo vero (scaduto, già usato tra voi, troppi amici).
    if (r.stato === "ok") setInvito({ ...invito, nome: r.nome ?? invito.nome, stato: "amici" });
    else setInvito({ ...invito, stato: "scaduto", motivo: r.motivo });
  };

  // Stessi numeri del contatore (revisore 5/11): saltato il passo dei 10 tipi, la barra conta su un passo in meno.
  // Collaudo 7/11: il contatore passava da "2 di 8" a "3 di 7" appena si sceglievano i gusti (il passo dei 10 tipi
  // spariva). "Cosa ti piace?" e "Ci andresti?" sono la stessa domanda (i tuoi gusti): contano come un passo solo,
  // così il totale resta sempre 7 e il numero non salta mai.
  // Con un invito c'è un passo in più (l'ultimo). "Salva il primo posto" non conta: è facoltativo, la barra è piena
  // e al posto del numero c'è "Facoltativo" (il profilo è già finito con la frase).
  const totale = invito ? TOTAL : TOTAL - 1;
  const passoMostrato = step === PASSO_GESTO || step === PASSO_TRE ? totale : step <= PASSO_AMATI ? step + 1 : step;
  // Revisore 7/11 (8,3): da "Cosa ti piace?" a "Ci andresti?" il numero resta "2 di 7" e la barra sembrava ferma:
  // la barra avanza di mezzo passo, così il tocco si vede.
  const progress = ((step === PASSO_TIPI ? passoMostrato + 0.5 : passoMostrato) / totale) * 100;
  const config = STEPS[Math.min(step, TOTAL - 1)];
  const chosenCity = otherOpen ? otherCity.trim() || null : city;
  const zoneCitta = !otherOpen && city ? ZONE.filter((z) => z.citta === city) : [];
  // Solo le card votate: "Non lo conosco" spingeva verso i famosi (collaudo del 24/10, VISIONE).
  // Revisore 7/11: da un solo 👍 "Le chicche" era già scelto e finiva nella frase. Si propone da 3 voti in su.
  const dedotta = su.length + giu.length >= 3 ? scopertaDedotta(su, [...su, ...giu]) : null;
  const scopertaOra = scoperta ?? dedotta;
  // Lasciando il passo 3 la proposta dei 👍 diventa la scelta: prima si ricalcolava a ogni voto e la frase
  // diceva "giri alla larga dai posti turistici" senza che la persona l'avesse mai vista (collaudo del 24/10).
  const fissaScoperta = () => { if (step === PASSO_SCOPERTA && scoperta == null && dedotta) setScoperta(dedotta); };
  // Il tipo di posto da valutare adesso: quello riaperto dalla frase, se c'è; se no il primo non ancora visto.
  const [riaperta, setRiaperta] = useState<string | null>(null);
  const corrente = (riaperta ? TIPI.find((t) => t.id === riaperta) : null) ?? TIPI.find((t) => !visti.includes(t.id)) ?? null;
  // Card riaperta per cambiarla: si vede cosa avevi risposto (collaudo del 24/10).
  const prima = riaperta ? (su.includes(riaperta) ? "👍" : giu.includes(riaperta) ? "👎" : null) : null;
  // Al server la scelta vista al passo 3, anche se era quella proposta dai 👍 (prima si perdeva).
  // Al server solo la scelta vista: quella del passo 3 o la proposta dei 👍 fissata lasciandolo (fissaScoperta).
  // Prima con `scopertaVista` passava anche una proposta calcolata dopo, da 👍 dati correggendo dalla frase,
  // e la frase diceva "giri alla larga dai posti turistici" senza che la persona l'avesse mai vista (collaudo 26/10).
  // v: 2: "Famosi o chicche?" qui è una domanda vista; senza risposta il server non deduce niente (B1).
  const gusto = { v: 2 as const, zone, su, giu, scoperta, amati };

  // Proposta 130: i tre posti si chiedono arrivati alla frase (una lettura del database, zero Google) e di nuovo
  // se dalla frase si cambia un gusto. Già tenuti: non si richiedono (il passo resta com'era).
  const chiaveTre = conGesto && (chosenCity === "Roma" || chosenCity === "Milano") ? JSON.stringify([chosenCity, gusto]) : null;
  useEffect(() => {
    if (step !== PASSO_CAPITO || !chiaveTre || tenuti > 0) return;
    let vivo = true;
    const [c, g] = JSON.parse(chiaveTre) as [string, unknown];
    // 11/12: la scelta si azzera solo se cambiano i gusti; con la stessa chiave una risposta arrivata dopo il tocco
    // (Indietro e di nuovo avanti) non deve rimettere segnato il posto appena tolto.
    trePerTe(c, g).then((posti) => { if (vivo) { if (chiaveTreRef.current !== chiaveTre) setTreTolti([]); chiaveTreRef.current = chiaveTre; setTre({ chiave: chiaveTre, posti }); } }).catch(() => {});
    return () => { vivo = false; };
  }, [step, chiaveTre, tenuti]);
  const treOk = tenuti > 0 || (!!tre && tre.chiave === chiaveTre && tre.posti.length === 3);
  const treScelti = (tre?.posti ?? []).filter((p) => !treTolti.includes(p.id));
  const tieni = async () => {
    if (treScelti.length === 0) { trackFeature("benvenuto_tre", { contesto: "salta" }); setStep(PASSO_GESTO); return; }
    setTenendo(true);
    setError(null);
    const r = await tieniTre(treScelti.map((p) => p.id)).catch(() => ({ error: "Non sono riuscito a salvarli: controlla la connessione e riprova." }));
    setTenendo(false);
    if ("error" in r) { setError(r.error); return; }
    trackFeature("benvenuto_tre", { contesto: "tenuti", tenuti: r.salvati });
    setTenuti(r.salvati);
    setStep(PASSO_GESTO);
  };

  // Arrivati a correggere dalla frase: ogni passo ha "Torna alla frase" (collaudo 23/10: "Continua" portava avanti).
  const [tornaFrase, setTornaFrase] = useState(false);
  const tornaAllaFrase = () => { setTornaFrase(false); setRiaperta(null); setStep(PASSO_CAPITO); };
  // Per i lettori di schermo: l'esito del voto e la card dopo (aria-live, collaudo 23/10).
  const [esito, setEsito] = useState("");
  const vota = (id: string, voto: "su" | "giu" | "boh") => {
    // Rivotando lo stesso tipo resta al suo posto (in testa alla frase), non scivola in fondo dietro "e altri N".
    // Una card cambiata (era 👎, ora 👍) va in testa: in fondo finiva dietro "e un altro tipo di posto" (collaudo 26/10).
    const cambiata = riaperta === id && (voto === "su" ? giu.includes(id) : voto === "giu" ? su.includes(id) : false);
    setSu((p) => (voto === "su" ? (p.includes(id) ? p : cambiata ? [id, ...p] : [...p, id]) : p.filter((x) => x !== id)));
    setGiu((p) => (voto === "giu" ? (p.includes(id) ? p : cambiata ? [id, ...p] : [...p, id]) : p.filter((x) => x !== id)));
    const dopo = visti.includes(id) ? visti : [...visti, id];
    setVisti(dopo);
    setEsito(`${voto === "su" ? "Sì" : voto === "giu" ? "No" : "Mai provato"}: ${TIPI.find((t) => t.id === id)?.titolo ?? ""}.`);
    // Card riaperta dalla frase: rivotata, si torna sempre alla frase (prima solo se si erano votate tutte e dieci).
    // Riaperta dall'elenco "Fatto: …" del passo stesso: si torna all'elenco.
    if (riaperta === id) { if (tornaFrase) setTimeout(tornaAllaFrase, 250); else setRiaperta(null); return; }
    // Finiti i dieci: si passa da soli alla schermata dopo (o si torna alla frase, se si correggeva da lì).
    if (dopo.length >= TIPI.length) setTimeout(() => (tornaFrase ? tornaAllaFrase() : setStep(PASSO_SCOPERTA)), 250);
  };
  const annullaUltimo = () => {
    const ultimo = visti[visti.length - 1];
    if (!ultimo) return;
    setVisti((p) => p.slice(0, -1));
    setSu((p) => p.filter((x) => x !== ultimo));
    setGiu((p) => p.filter((x) => x !== ultimo));
  };

  // "Salva il primo posto": entrando, i gusti si salvano subito sul server (senza uscire dal primo accesso),
  // così chi va su Instagram a condividere un reel non li perde. Se non va (rete, accesso scaduto) restano
  // nella bozza e li salva la fine, come prima.
  // Proposta 130: stessa cosa entrando in "Comincia da questi 3" (i gusti salvati subito, poi i posti).
  const entraNeiTre = () => {
    setListaIncollata(false);
    setError(null);
    setStep(PASSO_TRE);
    setTreVisti(true);
    trackFeature("benvenuto_tre", { contesto: "visto" });
    void completeOnboarding({ cuisines, occasions, atmospheres, priceRange, city: chosenCity, dest: "gesto", next, gusto, diete: maxVisto >= PASSO_DIETE ? diete : undefined }).catch(() => {});
  };
  const entraNelGesto = () => {
    setListaIncollata(false);
    setStep(PASSO_GESTO);
    void completeOnboarding({ cuisines, occasions, atmospheres, priceRange, city: chosenCity, dest: "gesto", next, gusto, diete: maxVisto >= PASSO_DIETE ? diete : undefined }).catch(() => {});
  };

  const finish = async (dest: "importa" | "condividi" | "salvati" | null, link: string | null = null) => {
    setSubmitting(dest === "salvati" ? "mappa" : dest ?? "mappa");
    setError(null);
    // "condividi" si conta a parte (benvenuto_primo_posto): qui gonfiava le fini.
    if (dest !== "condividi") trackFeature(dest === "importa" ? "benvenuto_importa" : "benvenuto_fine", { contesto: `passo_${step + 1}`, tipi: visti.length, chicche: scopertaOra ?? "nessuna" });
    // La bozza si toglie prima: se il salvataggio va a buon fine il server porta altrove e qui
    // non si torna. Se non va (accesso scaduto, rete), si rimette com'era.
    clearDraft();
    // La città scelta diventa il punto di partenza di mappa, assistente e Sorprendimi su questo
    // telefono, anche senza gusti scelti o passando da Importa (18/10: un tester di Milano partiva da Roma).
    const area = chosenCity ? cityArea(chosenCity) : null;
    if (area) saveLastView({ lat: area.lat, lng: area.lng, zoom: 12 });
    let result: Awaited<ReturnType<typeof completeOnboarding>>;
    try {
      result = await completeOnboarding({ cuisines, occasions, atmospheres, priceRange, city: chosenCity, dest, link, next, gusto, diete: maxVisto >= PASSO_DIETE ? diete : undefined });
    } catch (err) {
      // Il rimando di Next dopo il salvataggio passa di qui come errore: va lasciato andare.
      if (err && typeof err === "object" && "digest" in err && String((err as { digest: unknown }).digest).startsWith("NEXT_")) throw err;
      // Rete caduta (succede in metro): la bozza torna e il pulsante si sblocca.
      saveDraft(draftNow);
      setError("Non sono riuscito a salvare: controlla la connessione e riprova.");
      setSubmitting(null);
      return;
    }
    if (result && "login" in result) {
      saveDraft(draftNow);
      // Accesso scaduto proprio mentre si incollava il primo posto: il link resta in attesa sul telefono e
      // dopo l'accesso lo ritrova Importa ("Incolla un link" già compilato), invece di perdersi.
      if (dest === "condividi" && link) rememberPendingLink(link);
      router.push(result.login);
      return;
    }
    if (result && "error" in result) {
      saveDraft(draftNow);
      setError(result.error);
      setSubmitting(null);
    }
  };

  // La scelta "chicche/famosi" che la persona ha visto già segnata al passo 3 e ha lasciato vale come
  // scelta. Una mai mostrata non entra nella sintesi.
  const gustoVisto = gusto;
  // Revisore 5/11: una dieta già detta in "Come mangi?" non si ripete tra i gusti ("Ti piacciono vegano… Sei vegano").
  const extra = { citta: chosenCity, priceRange, diete, occasions: OCCASIONS.filter((o) => occasions.includes(o.value)), amati: amatiInFrase(amati.filter((a) => !diete.includes(a))) };
  const righe = capito(gustoVisto, extra);
  const frase = fraseCapito(gustoVisto, extra, 3);
  // Dietro "Altro" solo ciò che la frase non dice già: quello che è nella frase si cambia toccando la parola.
  const nellaFrase = new Set(frase.flat().map((x) => x.k).filter(Boolean) as string[]);
  const righeAltre = righe.filter((r) => !nellaFrase.has(r.chiave));
  const PASSO_DI: Record<string, number> = { zone: 0, amati: PASSO_AMATI, su: PASSO_TIPI, giu: PASSO_TIPI, scoperta: PASSO_SCOPERTA, occasioni: PASSO_OCCASIONI, spesa: PASSO_SPESA, diete: PASSO_DIETE };
  // Scorrimento col dito sulla card (come Beli e Tinder): a destra 👍, a sinistra 👎.
  const [drag, setDrag] = useState<{ x0: number; dx: number } | null>(null);
  // "Altro": le righe del profilo che la frase non dice (chiuse: la frase basta).
  const [correggi, setCorreggi] = useState(false);
  // Aperte le righe, si portano in vista dopo il disegno: sopra i tasti in basso, ma mai sotto la barra in alto.
  useEffect(() => {
    if (!correggi) return;
    const el = document.querySelector("[data-testid=capito-righe]");
    const fondo = document.querySelector("[data-testid=benvenuto-fine], [data-testid=capito-avanti]")?.closest(".fixed")?.getBoundingClientRect().top ?? window.innerHeight;
    const cima = document.querySelector("[data-testid=benvenuto] > .sticky")?.getBoundingClientRect().bottom ?? 0;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const giu = Math.min(r.bottom + 12 - fondo, r.top - cima - 12);
    if (giu > 0) window.scrollBy({ top: giu, behavior: "smooth" });
  }, [correggi]);
  // Toccando una parola della frase si torna alla domanda che la cambia; poi "Torna alla frase".
  const cambia = (k: string, id?: string) => {
    setTornaFrase(true);
    setEsito("");
    if (id) { setRiaperta(id); setStep(PASSO_TIPI); return; }
    setStep(PASSO_DI[k] ?? 0);
  };
  // Card lasciata andare oltre la soglia: vola fuori dal lato giusto, poi arriva la prossima (come Beli).
  const [via, setVia] = useState<"su" | "giu" | null>(null);

  // Il tasto in basso dei passi a una domanda: "Torna alla frase" se si correggeva da lì, "Continua" con
  // una risposta, "Salta" senza (prima "Continua" e "Salta" insieme facevano la stessa cosa: collaudo 23/10).
  const risposto = step === 0 ? !!chosenCity : step === PASSO_AMATI ? amati.length > 0 : step === PASSO_SCOPERTA ? !!scopertaOra : step === PASSO_DIETE ? diete.length > 0 : step === PASSO_OCCASIONI ? occasions.length > 0 : step === PASSO_SPESA ? !!priceRange : true;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#f6f7f7]" data-testid="benvenuto" data-passo={step + 1}>
      {/* Barra di avanzamento (mockup A): freccia, barra teal, "2 di 7". */}
      <div className="sticky top-0 z-10 bg-[#f6f7f7] px-6 pb-2 pt-4">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <button
            type="button"
            onClick={() => { fissaScoperta(); if (tornaFrase) tornaAllaFrase(); else setStep((s) => (s === PASSO_GESTO && treOk && treVisti && tenuti === 0 ? (setListaIncollata(false), setError(null), PASSO_TRE) : s === PASSO_GESTO || s === PASSO_TRE ? (setListaIncollata(false), setError(null), invito ? PASSO_INVITO : PASSO_CAPITO) : s === PASSO_SCOPERTA && saltaTipi ? PASSO_AMATI : s - 1)); }}
            disabled={step === 0}
            aria-label={tornaFrase ? "Torna alla frase" : "Indietro"}
            className="-ml-2 flex min-h-11 min-w-11 shrink-0 items-center justify-center text-[#141414] disabled:opacity-0"
          >
            <ArrowLeft size={22} aria-hidden />
          </button>
          <div
            className="h-1.5 flex-1 overflow-hidden rounded-pill bg-[#e3e7e7]"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={totale}
            aria-valuenow={passoMostrato}
            aria-label="Avanzamento"
          >
            <div className="h-full rounded-pill bg-brand transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
          <span className="shrink-0 text-[13px] font-sans tabular-nums text-text-muted" data-testid="benvenuto-passo">
            {/* Revisore 5/11: non salta da 2 a 4; collaudo 7/11: nemmeno da "di 8" a "di 7". */}
            {step === PASSO_GESTO || step === PASSO_TRE ? "Facoltativo" : `${passoMostrato} di ${totale}`}
          </span>
          {/* Solo nella prima schermata e solo prima di aver risposto: "Salta" salta tutto (i gusti si danno
              dopo in "I tuoi gusti"). Tornando qui dalla frase o con la freccia cancellava tutte le risposte
              in un tocco (collaudo del 24/10). Dopo, ogni domanda ha il suo "Salta" in basso. */}
          {step === 0 && !tornaFrase && maxVisto === 0 && !ripreso && (
            <form action={skipOnboarding} className="-mr-2 shrink-0">
              {next && <input type="hidden" name="next" value={next} />}
              <button type="submit" data-testid="onboarding-salta" onClick={clearDraft} className="min-h-11 px-2 text-[15px] font-display font-semibold text-text-muted">
                Salta
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Contenuto */}
      {/* Revisore 7/11: nella frase, con le righe aperte, l'ultima nota finiva sotto i due tasti fissi. */}
      <div className={`mx-auto w-full max-w-lg flex-1 px-6 pt-3 ${step === PASSO_GESTO || step === PASSO_TRE ? "pb-[calc(9rem+env(safe-area-inset-bottom))]" : step >= PASSO_CAPITO ? "pb-[calc(11rem+env(safe-area-inset-bottom))]" : "pb-32"}`}>
        {/* Il passo dell'invito: in alto chi invita, come nella pagina d'invito (revisore 15/11: era mezzo vuoto). */}
        {step === PASSO_INVITO && invito && (
          <div data-testid="invito-avatar" className="mb-4">
            {invito.nome ? (
              <Avatar person={{ display_name: invito.nome }} size={72} className="ring-4 ring-accent-light" />
            ) : (
              <span aria-hidden className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-accent-light text-4xl">💌</span>
            )}
          </div>
        )}
        {/* Un solo titolo per tutti i passi (mockup A): serif grande e una riga sotto. */}
        <h1 className={`${SERIF} mb-1.5 text-balance text-[34px] font-medium leading-[1.06] tracking-[-0.02em] text-[#141414] min-[380px]:text-[38px] ${step === PASSO_TRE ? "[@media(max-height:760px)]:text-[28px]" : ""}`}>
          {step === PASSO_GESTO ? (tenuti > 0 ? "E i prossimi?" : "Salva il primo posto") : step === PASSO_TRE ? "Comincia da questi 3" : step === PASSO_INVITO ? `${invito?.nome ?? "Un amico"} ti ha invitato` : step === PASSO_CAPITO && frase.length === 0 ? "Partiamo da zero" : config.title}
        </h1>
        {config.subtitle && step !== PASSO_INVITO && step !== PASSO_GESTO && step !== PASSO_TRE && (
          <p className="mb-5 text-[15px] font-sans text-text-muted [@media(max-height:700px)]:mb-3">
            {step === PASSO_SCOPERTA && !scoperta && dedotta ? "L'ho scelto dai tuoi 👍: cambialo se non è così." : config.subtitle}
          </p>
        )}
        {step === PASSO_CAPITO && <div className="mb-4 min-[380px]:mb-5" />}
        {/* Non sulla card dei tipi né sulla frase finale: toglieva spazio e copriva i tasti a 360px (collaudo 23/10). */}
        {ripreso && !lasciato && step === initial?.step && step !== PASSO_TIPI && step < PASSO_CAPITO && (
          <p data-testid="benvenuto-ripreso" role="status" className="-mt-2 mb-5 rounded-btn bg-[#e8efee] px-3 py-2 text-sm font-sans text-brand">
            Ho ritrovato le risposte che avevi già dato: puoi continuare da qui.
          </p>
        )}

        {step === 0 && (
          <div className="flex flex-col gap-3" data-testid="benvenuto-citta">
            {CITIES.map((c) => {
              const on = !otherOpen && city === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setOtherOpen(false);
                    setCity(on ? null : c.value);
                    setZone([]);
                  }}
                  className={`flex min-h-16 w-full items-center gap-4 rounded-card border-2 px-4 text-left ${on ? SCELTA_ON : SCELTA_OFF}`}
                >
                  <span aria-hidden className={cerchioCard(on)}>{c.emoji}</span>
                  <span className={`flex-1 ${titoloCard(on)}`}>{c.value}</span>
                  {on && <span aria-hidden className={BOLLINO}><Check size={14} strokeWidth={3} /></span>}
                </button>
              );
            })}
            <div className={`rounded-card border-2 px-4 py-2.5 ${otherOpen ? SCELTA_ON : SCELTA_OFF}`}>
              <button
                type="button"
                aria-pressed={otherOpen}
                onClick={() => { setOtherOpen((o) => !o); setZone([]); }}
                className="flex min-h-11 w-full items-center gap-4 text-left"
              >
                <span aria-hidden className={cerchioCard(otherOpen)}>📍</span>
                <span className={`flex-1 ${titoloCard(otherOpen)}`}>Un&apos;altra città</span>
                {otherOpen && <span aria-hidden className={BOLLINO}><Check size={14} strokeWidth={3} /></span>}
              </button>
              {otherOpen && (
                <input
                  autoFocus
                  value={otherCity}
                  onChange={(e) => setOtherCity(e.target.value)}
                  maxLength={40}
                  placeholder="es. Torino"
                  aria-label="La tua città"
                  data-testid="benvenuto-altra-citta"
                  className="mt-3 w-full rounded-btn border border-border bg-white px-3 py-2.5 text-base text-text focus:border-brand focus:outline-none"
                />
              )}
            </div>
            {zoneCitta.length > 0 && (
              <div data-testid="benvenuto-zone" className="mt-2">
                {/* Revisore 7/11: la quarta zona toccata non faceva niente, senza dire perché. Ora la riga lo dice in corallo. */}
                <p data-testid="zone-limite" role="status" className={`mb-2.5 text-[15px] font-sans transition-colors ${troppeZone ? "font-semibold text-accent" : "text-text-muted"}`}>
                  {troppeZone ? `Massimo ${MAX_ZONE} zone: togline una per cambiare` : <>Le tue zone, fino a {MAX_ZONE} <span className="text-text-muted/80">(facoltativo)</span></>}
                </p>
                <div className="flex flex-wrap gap-2">
                  {zoneCitta.map((z) => (
                    <Chip
                      key={z.nome}
                      item={{ value: z.nome, label: z.nome, emoji: "" }}
                      selected={zone.includes(z.nome)}
                      onToggle={(v) => {
                        if (!zone.includes(v) && zone.length >= MAX_ZONE) { setTroppeZone(true); return; }
                        setTroppeZone(false);
                        setZone((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]));
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {step === PASSO_AMATI && (
          <div data-testid="benvenuto-amati">
            <SelettoreGusti compatto citta={chosenCity} scelti={amati} onChange={(v) => { setAmati(v); setAmatiToccati(true); }} />
          </div>
        )}

        {step === PASSO_TIPI && (
          <div data-testid="benvenuto-tipi">
            {corrente ? (
              <>
                {/* La pila (mockup A): le prossime due card si intravedono dietro, un po' ruotate. */}
                <div className="relative">
                {!riaperta && TIPI.filter((t) => !visti.includes(t.id) && t.id !== corrente.id).slice(0, 2).map((t, i) => (
                  <div
                    key={t.id}
                    aria-hidden
                    className="absolute inset-0 rounded-[1.75rem] shadow-card"
                    style={{ background: `linear-gradient(160deg, ${t.sfondo})`, transform: i === 0 ? "rotate(4deg) translate(10px, 6px)" : "rotate(-4deg) translate(-10px, 8px)", opacity: 0.9 }}
                  />
                ))}
                <div
                  data-testid="tipo-card"
                  key={corrente.id}
                  onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); setDrag({ x0: e.clientX, dx: 0 }); }}
                  onPointerMove={(e) => drag && setDrag({ ...drag, dx: e.clientX - drag.x0 })}
                  onPointerUp={() => {
                    if (drag && Math.abs(drag.dx) > 90 && !via) {
                      const dir = drag.dx > 0 ? "su" : "giu";
                      setVia(dir);
                      window.setTimeout(() => { setVia(null); vota(corrente.id, dir); }, 180);
                    }
                    setDrag(null);
                  }}
                  onPointerCancel={() => setDrag(null)}
                  // Alta quasi metà schermo anche sui telefoni bassi: a 360×740 più bassa l'emoji finiva sul contatore.
                  className="relative flex h-[clamp(15rem,44svh,23rem)] touch-pan-y select-none flex-col justify-end overflow-hidden rounded-[1.75rem] p-6 text-white shadow-float"
                  style={{
                    background: `linear-gradient(160deg, ${corrente.sfondo})`,
                    transform: via ? `translateX(${via === "su" ? 130 : -130}%) rotate(${via === "su" ? 14 : -14}deg)` : drag ? `translateX(${drag.dx}px) rotate(${drag.dx / 25}deg)` : undefined,
                    transition: drag ? "none" : "transform 180ms ease-in",
                  }}
                >
                  {drag && Math.abs(drag.dx) > 30 && (
                    // Dal lato opposto alla direzione (come Tinder): spostando a destra non esce dallo schermo (collaudo 23/10).
                    <span aria-hidden data-testid="tipo-cartellino" className={`absolute top-4 z-20 rounded-pill px-3 py-1 font-display text-sm font-bold ${drag.dx > 0 ? "left-4 bg-accent" : "right-4 bg-black/50"}`}>
                      {drag.dx > 0 ? "👍 Sì" : "👎 No"}
                    </span>
                  )}
                  {/* Contatore dei tipi dentro la card; riaperta dalla frase dice "Cambia" (prima "10 di 10": collaudo 23/10). */}
                  <span data-testid="tipi-contatore" className={`absolute left-5 top-5 z-10 rounded-pill ${drag && Math.abs(drag.dx) > 30 ? "opacity-0" : ""} bg-black/30 px-2.5 py-0.5 font-display text-xs font-semibold`}>{riaperta ? `Cambia la risposta${prima ? ` · prima ${prima}` : ""}` : `${visti.length + 1} di ${TIPI.length}`}</span>
                  {/* Luci calde sfocate e l'emoji al centro, come nel mockup: niente foto inventate. */}
                  <span aria-hidden className="pointer-events-none absolute left-6 top-10 h-20 w-20 rounded-full bg-[#ffd9a0]/35 blur-2xl" />
                  <span aria-hidden className="pointer-events-none absolute right-8 top-6 h-16 w-16 rounded-full bg-[#ffd9a0]/30 blur-2xl" />
                  <span aria-hidden className="relative flex min-h-0 flex-1 items-center justify-center pb-2 text-[4.25rem] leading-none drop-shadow-lg min-[380px]:text-[5.5rem]">{corrente.emoji}</span>
                  <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent" />
                  <span className="relative mb-2.5 inline-flex w-fit items-center gap-1.5 rounded-pill bg-white/85 px-3 py-1 font-display text-[13px] font-semibold text-[#141414]">
                    {corrente.famoso ? "Molto noto" : <><span className="text-accent" aria-hidden>✦</span> Chicca di quartiere</>}
                  </span>
                  <h2 className={`${SERIF} relative text-[30px] font-medium leading-[1.08]`}>{corrente.titolo}</h2>
                  <p className="relative mt-1.5 text-sm font-sans text-white/90">{corrente.riga}</p>
                </div>
                </div>
                {/* Tasti tondi grandi (mockup A): 👎 bianco, 👍 corallo, "Mai provato" in mezzo. */}
                {/* Revisore 7/11: a 360 px "Non lo conosco" toccava i tasti tondi: spazio fisso e tasti da 64 px sotto 380 px. */}
                <div className="mt-8 flex items-center justify-between gap-3 px-3 max-[380px]:px-1 [@media(max-height:760px)]:mt-6">
                  <button type="button" data-testid="tipo-giu" aria-label={`No, ${corrente.titolo}`} onClick={() => vota(corrente.id, "giu")} className="flex h-[4.5rem] w-[4.5rem] shrink-0 max-[380px]:h-16 max-[380px]:w-16 items-center justify-center rounded-full border border-border bg-white text-[2rem] shadow-card active:scale-95">
                    <span aria-hidden>👎</span>
                  </button>
                  <button type="button" data-testid="tipo-boh" onClick={() => vota(corrente.id, "boh")} className="min-h-11 whitespace-nowrap rounded-pill border border-border bg-white px-4 text-center text-[14px] font-display font-semibold text-text-muted active:scale-95">
                    Mai provato
                  </button>
                  <button type="button" data-testid="tipo-su" aria-label={`Sì, ${corrente.titolo}`} onClick={() => vota(corrente.id, "su")} className="flex h-[4.5rem] w-[4.5rem] shrink-0 max-[380px]:h-16 max-[380px]:w-16 items-center justify-center rounded-full bg-accent text-[2rem] shadow-[0_10px_28px_rgba(255,107,74,0.45)] active:scale-95">
                    <span aria-hidden>👍</span>
                  </button>
                </div>
                {/* Designer 7/11: tolta la riga "← trascina la card, oppure tocca →" (testo in più: i tasti si spiegano da soli). */}
                <p className="sr-only" aria-live="polite" data-testid="tipi-esito">{esito} {riaperta ? "Cambia la risposta" : `${visti.length + 1} di ${TIPI.length}`}: {corrente.titolo}.</p>
              </>
            ) : (
              <div data-testid="tipi-finiti">
                {/* Stesso stile dei titoli e delle scelte degli altri passi (collaudo del 24/10: sembrava un avviso). */}
                <p className="font-display text-lg font-semibold text-brand">
                  {su.length + giu.length === 0 ? "Non ne conosci nessuno" : <>{su.length === 0 ? "Nessuno ti piace" : `${su.length} ${su.length === 1 ? "ti piace" : "ti piacciono"}`}, {giu.length} no</>}
                </p>
                <p className="mt-0.5 text-[15px] font-sans text-text-muted">Tocca un posto per cambiare la risposta.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {TIPI.map((t) => (
                    <button key={t.id} type="button" data-testid="tipo-riapri" onClick={() => { setEsito(""); setRiaperta(t.id); }} aria-label={`Cambia: ${t.titolo}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-pill border-2 border-border bg-white px-3 text-sm font-sans text-text">
                      <span aria-hidden>{t.emoji}</span> {t.titolo} <span aria-hidden>{su.includes(t.id) ? "👍" : giu.includes(t.id) ? "👎" : "·"}</span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  data-testid="tipi-rifai"
                  onClick={() => { if (!confermaRifai) { setConfermaRifai(true); return; } setConfermaRifai(false); setVisti([]); setSu([]); setGiu([]); }}
                  className={`mt-4 flex min-h-11 items-center px-1 font-display text-[15px] font-semibold ${confermaRifai ? "text-accent" : "text-text-muted"}`}
                >
                  {confermaRifai ? "Sicuro? Tocca ancora per ricominciare" : "↺ Rifai tutti e dieci"}
                </button>
              </div>
            )}
          </div>
        )}

        {step === PASSO_SCOPERTA && (
          <div className="flex flex-col gap-3" role="radiogroup" aria-label="Famosi o chicche?" data-testid="benvenuto-scoperta">
            {SCOPERTE.map((sc) => {
              const on = scopertaOra === sc.value;
              return (
                <button
                  key={sc.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setScoperta(sc.value)}
                  className={`flex min-h-[4.5rem] w-full items-center gap-4 rounded-card border-2 px-4 py-3 text-left ${on ? SCELTA_ON : SCELTA_OFF}`}
                >
                  <span aria-hidden className={cerchioCard(on)}>{sc.value === "chicche" ? "💎" : sc.value === "famosi" ? "⭐" : "🍱"}</span>
                  <span className="min-w-0 flex-1">
                    <span className={`block ${titoloCard(on)}`}>{sc.label}</span>
                    <span className={`block ${rigaCard(on)}`}>{sc.riga}</span>
                  </span>
                  {on && <span aria-hidden className={BOLLINO}><Check size={14} strokeWidth={3} /></span>}
                </button>
              );
            })}
          </div>
        )}

        {step === PASSO_DIETE && (
          <div className="flex flex-wrap gap-2" data-testid="benvenuto-diete">
            {DIETE.map((d) => (
              <Chip key={d.id} item={{ value: d.id, label: d.label, emoji: d.emoji }} selected={diete.includes(d.id)} onToggle={(v) => setDiete((p) => toggle(p, v))} />
            ))}
          </div>
        )}

        {step === PASSO_OCCASIONI && (
          <div className="flex flex-wrap gap-2" data-testid="benvenuto-occasioni">
            {OCCASIONS.map((item) => (
              <Chip key={item.value} item={item} selected={occasions.includes(item.value)} onToggle={(v) => setOccasions((p) => toggle(p, v))} />
            ))}
          </div>
        )}

        {step === PASSO_SPESA && (
          <div className="grid grid-cols-2 gap-3" data-testid="benvenuto-spesa">
            {PRICE_RANGES.map((item) => {
              const on = priceRange === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPriceRange(on ? null : item.value)}
                  className={`relative flex min-h-20 flex-col items-center justify-center rounded-card border-2 px-2 py-2 ${on ? SCELTA_ON : SCELTA_OFF}`}
                >
                  <span className={`font-display text-xl font-bold ${on ? "text-white" : "text-brand"}`}>{item.value}</span>
                  <span className={rigaCard(on)}>{item.description}</span>
                  {on && <span aria-hidden className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-brand"><Check size={12} strokeWidth={3} /></span>}
                </button>
              );
            })}
          </div>
        )}

        {step === PASSO_CAPITO && (
          <div data-testid="benvenuto-capito">
            {frase.length > 0 ? (
              <>
                {/* La frase da amico: solo ciò che hai scelto, parole chiave sottolineate in corallo.
                    Toccarne una porta alla domanda che la cambia. */}
                <p data-testid="capito-frase" className={`${SERIF} text-[21px] leading-[1.42] text-[#141414] min-[380px]:text-[24px]`}>
                  {frase.map((f, i) => (
                    <span key={i}>
                      {i > 0 && " "}
                      {f.map((x, j) => x.k ? (
                        <span
                          key={j}
                          role="button"
                          tabIndex={0}
                          data-testid="capito-parola"
                          aria-label={`${x.t}: cambia`}
                          onClick={() => cambia(x.k!, x.id)}
                          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cambia(x.k!, x.id); } }}
                          // Uno span, non un <button>: il bottone non va a capo dentro la riga e spezzava la frase.
                          // Area di tocco invisibile più alta della riga (≥ 44px, collaudo 23/10): la parola resta com'è.
                          className="relative cursor-pointer after:absolute after:inset-x-0 after:-inset-y-3 after:content-[''] bg-[linear-gradient(transparent_62%,rgba(255,107,74,0.28)_62%)] [-webkit-box-decoration-break:clone] [box-decoration-break:clone]"
                        >
                          {x.t}
                        </span>
                      ) : <span key={j}>{x.t}</span>)}
                    </span>
                  ))}
                </p>
                <p className="mt-6 text-[15px] font-sans text-text-muted [@media(max-height:700px)]:mt-3">Non è così? Tocca una parola per cambiarla.</p>
                {righeAltre.length > 0 && (
                  <button type="button" data-testid="capito-correggi" aria-expanded={correggi} onClick={() => setCorreggi((v) => !v)} className="-ml-1 mt-1 flex min-h-11 items-center gap-1 px-1 text-left text-[15px] font-display font-semibold text-brand">
                    Il resto del profilo
                    <ChevronRight size={16} aria-hidden className={`shrink-0 transition-transform ${correggi ? "rotate-90" : ""}`} />
                  </button>
                )}
              </>
            ) : (
              <p data-testid="capito-vuoto" className={`${SERIF} text-[21px] leading-[1.42] text-[#141414] min-[380px]:text-[24px]`}>
                Non mi hai detto ancora niente: imparo da quello che salvi e cerchi. Puoi rifarla quando vuoi da &quot;I tuoi gusti&quot;.
              </p>
            )}
            {/* Le righe da correggere una per una: un tocco più in là, dietro "Altro". */}
            {correggi && righeAltre.length > 0 && (
              <ul data-testid="capito-righe" className="mt-1 overflow-hidden rounded-card border border-border bg-white shadow-card">
                {righeAltre.map((r, i) => (
                  <li key={r.chiave} className={i > 0 ? "border-t border-border" : ""}>
                    <button type="button" data-testid="capito-riga" onClick={() => cambia(r.chiave)} className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left active:bg-surface">
                      <span aria-hidden className="text-xl">{r.emoji}</span>
                      <span className="min-w-0 flex-1 text-[15px] font-sans leading-snug text-text">{r.testo}</span>
                      <ChevronRight aria-label="Cambia" size={18} className="shrink-0 text-text-muted" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {/* Senza risposte non c'è niente di cui "tenere conto": la frase si contraddiceva (collaudo 23/10). */}
            {frase.length > 0 && (
              <p className="mt-4 text-xs font-sans text-text-muted">Da ora ricerca, verdetti e ordine dei risultati tengono conto di questo.</p>
            )}
          </div>
        )}

        {/* L'invito di un amico, un passo a sé (una domanda per schermata, come Albo): il nome di chi invita nel
            titolo, il tuo nome (lo vedrà lui), "Diventa amico" e "Non ora" in basso. */}
        {step === PASSO_INVITO && invito && (
          <section data-testid="invito-amico" className="flex flex-col gap-4">
            {invito.stato === "amici" ? (
              <p data-testid="invito-collegato" className="flex items-start gap-3 rounded-card bg-brand p-4 text-[15px] font-sans leading-snug text-white shadow-card">
                <span aria-hidden className="text-2xl">🤝</span>
                <span>{invito.nome ? <>Tu e <span className="font-semibold">{invito.nome}</span> siete amici</> : "Siete amici"}: vi trovate in Amici.</span>
              </p>
            ) : invito.stato === "scaduto" ? (
              <p data-testid="invito-scaduto" data-motivo={invito.motivo ?? ""} className="rounded-card border border-border bg-white p-4 text-[15px] font-sans leading-snug text-text">{testoInvitoNo(invito.motivo ?? "", invito.nome)}</p>
            ) : invito.stato === "no" ? (
              <p data-testid="invito-non-ora" className="text-[15px] font-sans text-text-muted">Va bene. Gli amici li trovi quando vuoi in Amici.</p>
            ) : (
              <>
                <p data-testid="invito-domanda" className="text-[15px] font-sans text-text-muted">
                  {invito.stato === "errore" ? <span role="alert" className="text-error">Non ci sono riuscito: riprova.</span> : invito.stato === "nome" ? <span role="alert" className="text-error">Prima scrivi il tuo nome.</span> : nomeNoto ? `Da amici vi vedete per nome in Amici: ${invito.nome ?? "il tuo amico"} ti vedrà come ${nomeNoto}.` : `Da amici vi vedete per nome in Amici${invito.nome ? `: ${invito.nome} vedrà il tuo` : ""}.`}
                </p>
                {/* Il nome c'è già: niente campo (torna solo se il server lo chiede comunque). */}
                {(!nomeNoto || invito.stato === "nome") && <label className="block text-sm font-display font-semibold text-text">
                  Il tuo nome
                  <input
                    ref={nomeRef}
                    data-testid="invito-mio-nome"
                    value={mioNome}
                    onChange={(e) => { setMioNome(e.target.value); setError(null); }}
                    maxLength={40}
                    autoComplete="name"
                    placeholder="es. Giulia Rossi"
                    aria-invalid={invito.stato === "nome"}
                    className="mt-1.5 block min-h-12 w-full rounded-btn border border-border bg-white px-3 text-[16px] font-sans font-normal text-text outline-none focus:border-brand aria-[invalid=true]:border-error"
                  />
                </label>}
              </>
            )}
          </section>
        )}
        {step === PASSO_TRE && tre && (
          <section data-testid="benvenuto-tre" className="flex flex-col">
            <p className="text-[15px] font-sans leading-snug text-text-muted [@media(max-height:760px)]:text-[14px]">Scoperti a {chosenCity} da chi usa Mapetite, scelti per i tuoi gusti.</p>
            <ul className="mt-4 flex flex-col gap-3 [@media(max-height:760px)]:mt-3 [@media(max-height:760px)]:gap-2">
              {tre.posti.map((p) => {
                const on = !treTolti.includes(p.id);
                const meta = [categoryLabel(p.category), quartiereDi(p)].filter(Boolean).join(" · ");
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      data-testid="tre-posto"
                      aria-pressed={on}
                      onClick={() => setTreTolti((t) => (on ? [...t, p.id] : t.filter((x) => x !== p.id)))}
                      className={`flex w-full flex-col gap-1.5 rounded-card border-2 bg-white p-3 text-left [@media(max-height:760px)]:gap-1 [@media(max-height:760px)]:py-2 shadow-sm transition-colors active:scale-[0.99] ${on ? "border-brand" : "border-[#e3e7e7]"}`}
                    >
                      <span className="flex items-center gap-3">
                        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-surface text-2xl [@media(max-height:760px)]:h-9 [@media(max-height:760px)]:w-9 [@media(max-height:760px)]:text-xl">{getCategoryEmoji(p.category, p.name)}</span>
                        <span className="min-w-0 flex-1">
                          <span data-testid="tre-nome" className={`${SERIF} line-clamp-1 text-[18px] font-medium leading-[1.15] text-text`}>{p.name}</span>
                          {meta && <span className="mt-0.5 block truncate text-xs font-sans text-text-muted">{meta}</span>}
                        </span>
                        {/* Segnato: cerchio teal pieno con la spunta (come le scelte dei passi prima); tolto: "＋". */}
                        <span aria-hidden data-testid="tre-segno" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${on ? "bg-brand text-white" : "border-2 border-brand text-brand"}`}>
                          {on ? <Check size={18} strokeWidth={3} /> : <span className="text-[18px] leading-none">+</span>}
                        </span>
                      </span>
                      <span data-testid="tre-verdetto" className={`${SERIF} line-clamp-2 text-[15px] italic leading-snug text-[#4a4f55]`}>{p.verdict}</span>
                      {/* Revisore 9/12: «Salvato da N persone» qui sa di popolarità: solo i perché di gusto. */}
                      {p.perche && !p.perche.startsWith("Salvato da") && (
                        <span data-testid="tre-perche" className="flex items-start gap-1 text-xs [@media(max-height:700px)]:hidden font-sans font-medium leading-snug text-[#c2410c]">
                          <span aria-hidden>✦</span>
                          <span className="line-clamp-1">{p.perche}</span>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {step === PASSO_GESTO && tenuti > 0 && (
          <p data-testid="tre-tenuti" role="status" className="mb-3 flex items-center gap-2 rounded-card bg-brand/10 px-3 py-2.5 text-[15px] font-sans font-semibold text-brand">
            <Check size={18} strokeWidth={3} aria-hidden /> {tenuti === 1 ? "1 posto già nella tua mappa" : `${tenuti} posti già nella tua mappa`}
          </p>
        )}
        {step === PASSO_GESTO && <PrimoPosto busy={!!submitting} salvo={submitting === "condividi"} onSalva={(link) => void finish("condividi", link)} onLista={setListaIncollata} />}
      </div>

      {/* Pulsanti in basso, fissi sul fondo dello schermo (primo accesso a schermo intero, senza la barra dell'app). */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#f6f7f7]/95 px-6 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto max-w-lg">
          {step === PASSO_TIPI ? (
            // "Torna al precedente" qui sotto e non sotto i tasti: a 360×740 finiva mezzo coperto (collaudo 23/10).
            // Con una card riaperta dalla frase non c'è: annullava un'altra card.
            <div className="flex items-center justify-between gap-3">
              {visti.length > 0 && !riaperta && corrente ? (
                <button type="button" data-testid="tipo-indietro" onClick={annullaUltimo} className="flex min-h-12 items-center whitespace-nowrap px-1 font-display text-[15px] font-semibold text-text-muted">
                  ↶ Precedente
                </button>
              ) : <span />}
              {tornaFrase ? (
                <button type="button" data-testid="torna-frase" onClick={tornaAllaFrase} className="flex min-h-12 items-center gap-1 px-1 font-display text-[15px] font-semibold text-brand">
                  Torna alla frase <ArrowRight size={16} aria-hidden />
                </button>
              ) : (
                <button type="button" data-testid="tipi-basta" onClick={() => { setRiaperta(null); setStep(PASSO_SCOPERTA); }} className="flex min-h-12 items-center gap-1 whitespace-nowrap px-1 font-display text-[15px] font-semibold text-brand">
                  {corrente ? "Basta così" : "Continua"} <ArrowRight size={16} aria-hidden />
                </button>
              )}
            </div>
          ) : step < PASSO_CAPITO ? (
            <>
            {/* "Cosa ti piace?": quanti ne hai scelti, sempre in vista sopra il tasto. */}
            {step === PASSO_AMATI && (
              <p data-testid="gusti-contatore" aria-live="polite" className="mb-2 text-center font-display text-[14px] font-semibold text-brand">{contaScelti(amati.length)}</p>
            )}
            <button
              type="button"
              data-testid={tornaFrase ? "torna-frase" : "benvenuto-avanti"}
              // Revisore 5/11: chi ha scelto i suoi gusti non rivede la stessa domanda nei 10 tipi 👍/👎 (doppione).
              onClick={() => {
                fissaScoperta();
                // Quarto revisore 5/11: amare i posti vegani non vuol dire essere vegani: la dieta si sceglie solo in "Come mangi?".
                if (tornaFrase) tornaAllaFrase(); else setStep((s) => (s === PASSO_AMATI && saltaTipi ? PASSO_SCOPERTA : s + 1));
              }}
              disabled={step === 0 && !risposto}
              className={risposto || step === 0 || step === PASSO_DIETE || tornaFrase ? TASTO_PIENO : TASTO_VUOTO}
            >
              {/* "Come mangi?" senza scelte è una risposta: "Mangio di tutto", non "Salta". */}
              {tornaFrase ? "Torna alla frase" : risposto || step === 0 ? "Continua" : step === PASSO_DIETE ? "Mangio di tutto" : "Salta"}
            </button>
            </>
          ) : invitoAperto && step === PASSO_CAPITO ? (
            <button type="button" data-testid="capito-avanti" onClick={() => setStep(PASSO_INVITO)} className={TASTO_PIENO}>
              Continua <ArrowRight size={18} aria-hidden />
            </button>
          ) : invitoAperto && invito && step === PASSO_INVITO ? (
            <>
              {/* Spento finché manca il nome, ma leggibile (revisore 14/11: corallo sbiadito non si leggeva). */}
              <button type="button" data-testid="invito-si" onClick={() => rispondiInvito(true)} disabled={invito.stato === "salvo" || !mioNome.trim()} className={`${TASTO} ${mioNome.trim() ? "bg-accent text-white shadow-float" : "bg-[#e3e7e7] text-text-muted"} disabled:opacity-100`}>
                {invito.stato === "salvo" ? "Un attimo…" : `Diventa amico${invito.nome ? ` di ${invito.nome}` : ""}`}
              </button>
              <button type="button" data-testid="invito-no" onClick={() => rispondiInvito(false)} disabled={invito.stato === "salvo"} className="mt-1 flex min-h-11 w-full items-center justify-center font-display text-[15px] font-semibold text-text-muted">
                Non ora
              </button>
            </>
          ) : conGesto && step !== PASSO_GESTO && step !== PASSO_TRE ? (
            // Dopo la frase (o la risposta all'invito) viene "Salva il primo posto".
            <button type="button" data-testid="capito-gesto" onClick={() => (treOk && tenuti === 0 ? entraNeiTre() : entraNelGesto())} className={TASTO_PIENO}>
              Continua <ArrowRight size={18} aria-hidden />
            </button>
          ) : step === PASSO_TRE ? (
            <>
              <button type="button" data-testid="tre-tieni" onClick={() => void tieni()} disabled={tenendo} className={treScelti.length > 0 ? `${TASTO} bg-accent text-white shadow-float` : TASTO_PIENO}>
                {tenendo ? "Li metto nella tua mappa…" : treScelti.length === 3 ? "Tienili tutti e 3" : treScelti.length === 2 ? "Tieni questi 2" : treScelti.length === 1 ? "Tieni questo" : <>Continua <ArrowRight size={18} aria-hidden /></>}
              </button>
              {treScelti.length > 0 && (
                <button type="button" data-testid="tre-salta" onClick={() => { trackFeature("benvenuto_tre", { contesto: "salta" }); setError(null); setStep(PASSO_GESTO); }} disabled={tenendo} className="mt-1 flex min-h-11 w-full items-center justify-center font-display text-[15px] font-semibold text-text-muted">
                  Non ora
                </button>
              )}
            </>
          ) : step === PASSO_GESTO ? (
            <>
              {/* Facoltativo: finisce come prima, con la mappa sui posti per te (revisore 22/11: non "Più tardi", che sembrava una rinuncia). */}
              <button type="button" data-testid="benvenuto-fine" onClick={() => finish(tenuti > 0 ? "salvati" : null)} disabled={!!submitting} className={TASTO_VUOTO}>
                {submitting === "mappa" ? (tenuti > 0 ? "Apro la tua mappa…" : "Cerco i posti per te…") : tenuti > 0 ? <>Apri la mia mappa <ArrowRight size={18} aria-hidden /></> : <>Mostrami i posti per me <ArrowRight size={18} aria-hidden /></>}
              </button>
              <button
                type="button"
                data-testid="benvenuto-importa-si"
                onClick={() => finish("importa")}
                disabled={!!submitting}
                className={`mt-1 flex min-h-11 w-full items-center justify-center rounded-2xl font-display text-[15px] font-semibold text-brand transition-colors disabled:opacity-60 ${listaIncollata ? "bg-brand/10 ring-2 ring-brand" : ""}`}
              >
                {submitting === "importa" ? "Un attimo…" : "Porta qui tutti i tuoi salvati, gratis"}
              </button>
            </>
          ) : (
            <>
              <button type="button" data-testid="benvenuto-fine" onClick={() => finish(null)} disabled={!!submitting} className={TASTO_PIENO}>
                {/* Mockup A: "Apri la mia mappa →" (la mappa parte già sui posti per te). */}
                {submitting === "mappa" ? (next ? "Salvo i tuoi gusti…" : "Cerco i posti per te…") : next ? "Salva e continua" : <>Apri la mia mappa <ArrowRight size={18} aria-hidden /></>}
              </button>
              {/* I posti già salvati altrove (Google Maps, il link di un reel): dopo la sintesi, non al posto suo. */}
              <button
                type="button"
                data-testid="benvenuto-importa-si"
                onClick={() => finish("importa")}
                disabled={!!submitting}
                className="mt-1 flex min-h-11 w-full items-center justify-center font-display text-[15px] font-semibold text-brand disabled:opacity-60"
              >
                {submitting === "importa" ? "Un attimo…" : "Porta qui tutti i tuoi salvati, gratis"}
              </button>
            </>
          )}
          {error && <p className="mt-3 text-center text-sm text-error">{error}</p>}
        </div>
      </div>
    </div>
  );
}

import { randomBytes } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { zonaDi } from "@/lib/voto-gruppo-server";
import { DURATA_MS, MAX_AL_GIORNO, MAX_RISPOSTE, PER_TELEFONO, norm, primoNome, type DomandaStato, type Risposta } from "@/lib/chiedi-amici";

// "Chiedi agli amici" (proposta 122), lato server. Tabelle domande_amici e domande_risposte (migrazione
// 20261207_chiedi_amici): RLS senza policy, si leggono e si scrivono solo qui con la chiave di servizio.
// Dei posti scelti dalla mappa si salva solo l'UUID del catalogo; nome, zona e verdetto si leggono ogni volta
// da "places" e "place_synthesis". Nessuna chiamata a Google o all'AI.

export const RISPONDENTE_COOKIE = "mapetite_rispondente";

// Solo in sviluppo con E2E_FAKE_USER (giro automatico): domande in memoria del server, niente database.
const dev = () => process.env.NODE_ENV === "development" && !!process.env.E2E_FAKE_USER;
type RigaFinta = { id: string; rispondente: string; nome: string; posto: Risposta["posto"]; link: string | null; nota: string | null; creata: string };
type Finta = { codice: string; creatoDa: string; nome: string | null; testo: string; creata: string; risposte: RigaFinta[]; seguaci?: boolean };
const g = globalThis as unknown as { __domandeFinte?: Map<string, Finta> };
const finte = (): Map<string, Finta> => (g.__domandeFinte ??= new Map<string, Finta>());

export function nuovoCodice(): string {
  const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  return Array.from(randomBytes(18), (x) => alfabeto[x % alfabeto.length]).join("");
}
export function nuovoRispondente(): string {
  return randomBytes(18).toString("base64url");
}

// Limitatore per indirizzo IP (in memoria della singola istanza): un freno, non un tetto.
const PER_ORA = { crea: 20, rispondi: 30 } as const;
const visti = new Map<string, number[]>();
export function permesso(azione: keyof typeof PER_ORA, chiave: string, now = Date.now()): boolean {
  const k = `${azione}|${chiave}`;
  const recenti = (visti.get(k) ?? []).filter((t) => now - t < 3_600_000);
  if (recenti.length >= PER_ORA[azione]) { visti.set(k, recenti); return false; }
  recenti.push(now);
  visti.set(k, recenti);
  if (visti.size > 5000) for (const [kk, ts] of visti) if (ts.every((t) => now - t >= 3_600_000)) visti.delete(kk);
  return true;
}

const scaduta = (creata: string, now: Date) => now.getTime() - new Date(creata).getTime() > DURATA_MS;

/** Il nome di chi chiede, dal profilo (display_name). */
async function nomeDi(utente: string): Promise<string | null> {
  const { data } = await createAdminClient().from("profiles").select("display_name").eq("id", utente).maybeSingle<{ display_name: string | null }>();
  return data?.display_name?.trim().slice(0, 40) || null;
}

/** Crea la domanda. "troppe" = tetto di MAX_AL_GIORNO in 24 ore raggiunto. */
export async function creaDomanda(utente: string, testo: string, nomeFinto?: string | null): Promise<string | "troppe" | "errore"> {
  const codice = nuovoCodice();
  if (dev()) {
    finte().set(codice, { codice, creatoDa: utente, nome: nomeFinto ?? null, testo, creata: new Date().toISOString(), risposte: [] });
    return codice;
  }
  const { data, error } = await createAdminClient().rpc("crea_domanda_amici", {
    p_utente: utente, p_codice: codice, p_nome: await nomeDi(utente), p_testo: testo, p_tetto: MAX_AL_GIORNO,
  });
  if (error) { console.error(`[chiedi] creazione non riuscita ${error.code ?? ""} ${error.message}`); return "errore"; }
  return data ? codice : "troppe";
}

export type MiaDomanda = { codice: string; testo: string; creata: string; risposte: number; ultima: string | null; nomi: string[]; persone: number; seguaci: boolean };

/** Le domande che ho fatto (ultimi 30 giorni), con quante risposte, l'ora dell'ultima e i nomi di chi ha risposto
 *  (dal più recente, senza doppioni): servono a «Novità per te» in Amici (8/12). */
export async function mieDomande(utente: string, now = new Date()): Promise<MiaDomanda[]> {
  // Persone contate per telefono (revisore 8/12: «Luca Bianchi» e «Luca Neri» sono due persone, non una).
  const riassunto = (righe: { nome: string; creata: string; chi: string }[]) => {
    const ord = [...righe].sort((a, b) => b.creata.localeCompare(a.creata));
    const nomi = [...new Set(ord.map((r) => primoNome(r.nome)).filter((x): x is string => !!x))];
    return { risposte: righe.length, ultima: ord[0]?.creata ?? null, nomi, persone: new Set(righe.map((r) => r.chi)).size };
  };
  if (dev()) {
    return [...finte().values()].filter((d) => d.creatoDa === utente && !scaduta(d.creata, now))
      .sort((a, b) => b.creata.localeCompare(a.creata)).slice(0, 10)
      .map((d) => ({ codice: d.codice, testo: d.testo, creata: d.creata, seguaci: !!d.seguaci, ...riassunto(d.risposte.map((r) => ({ nome: r.nome, creata: r.creata, chi: r.rispondente }))) }));
  }
  const admin = createAdminClient();
  const { data, error } = await admin.from("domande_amici").select("id, codice, testo, created_at, visibile_seguaci")
    .eq("creato_da", utente).gte("created_at", new Date(now.getTime() - DURATA_MS).toISOString())
    .order("created_at", { ascending: false }).limit(10);
  if (error) { console.error(`[chiedi] mie domande ${error.code ?? ""} ${error.message}`); return []; }
  const righe = (data ?? []) as { id: string; codice: string; testo: string; created_at: string; visibile_seguaci: boolean | null }[];
  if (righe.length === 0) return [];
  const { data: r } = await admin.from("domande_risposte").select("domanda_id, rispondente, nome, created_at").in("domanda_id", righe.map((x) => x.id)).limit(MAX_RISPOSTE * 10);
  const per = new Map<string, { nome: string; creata: string; chi: string }[]>();
  for (const x of (r ?? []) as { domanda_id: string; rispondente: string; nome: string; created_at: string }[]) {
    const l = per.get(x.domanda_id) ?? [];
    l.push({ nome: x.nome, creata: x.created_at, chi: x.rispondente });
    per.set(x.domanda_id, l);
  }
  return righe.map((x) => ({ codice: x.codice, testo: x.testo, creata: x.created_at, seguaci: !!x.visibile_seguaci, ...riassunto(per.get(x.id) ?? []) }));
}

/** Proposta 126 (8/12): chi ha chiesto fa vedere la domanda anche a chi lo segue (consenso esplicito, solo sue). */
export async function mostraAiSeguaci(codice: string, utente: string, on: boolean): Promise<boolean> {
  if (dev()) {
    const d = finte().get(codice);
    if (!d || d.creatoDa !== utente) return false;
    d.seguaci = on;
    return true;
  }
  const { data, error } = await createAdminClient().from("domande_amici").update({ visibile_seguaci: on })
    .eq("codice", codice).eq("creato_da", utente).select("id");
  if (error) { console.error(`[chiedi] seguaci ${error.code ?? ""} ${error.message}`); return false; }
  return (data ?? []).length > 0;
}

export const DOMANDE_SEGUITI_GIORNI = 7;
// Revisore 8/12: una domanda per persona (la più recente), così una persona sola non riempie la sezione.
const unaPerPersona = <T,>(chi: (x: T) => string) => { const visti = new Set<string>(); return (x: T) => (visti.has(chi(x)) ? false : (visti.add(chi(x)), true)); };
export type DomandaSeguito = { codice: string; testo: string; chi: string; creata: string; consigliato: boolean };
/** Le domande delle persone che seguo, fatte vedere ai seguaci negli ultimi 7 giorni (le più recenti, max 3).
 *  `consigliato`: questo telefono (cookie del rispondente) ha già risposto → «✓ Consigliato» al posto di «Consiglia». */
export async function domandeDeiSeguiti(seguiti: string[], rispondente: string | null = null, now = new Date()): Promise<DomandaSeguito[]> {
  if (seguiti.length === 0) return [];
  const dal = new Date(now.getTime() - DOMANDE_SEGUITI_GIORNI * 86_400_000).toISOString();
  if (dev()) {
    return [...finte().values()].filter((d) => d.seguaci && seguiti.includes(d.creatoDa) && d.creata >= dal && d.risposte.length < MAX_RISPOSTE)
      .sort((a, b) => b.creata.localeCompare(a.creata)).filter(unaPerPersona((d) => d.creatoDa)).slice(0, 3)
      .map((d) => ({ codice: d.codice, testo: d.testo, chi: d.creatoDa, creata: d.creata, consigliato: !!rispondente && d.risposte.some((r) => r.rispondente === rispondente) }));
  }
  const admin = createAdminClient();
  const { data, error } = await admin.from("domande_amici").select("id, codice, testo, creato_da, created_at")
    .in("creato_da", seguiti.slice(0, 500)).eq("visibile_seguaci", true).gte("created_at", dal)
    .order("created_at", { ascending: false }).limit(10);
  if (error) { console.error(`[chiedi] domande dei seguiti ${error.code ?? ""} ${error.message}`); return []; }
  const righe = (data ?? []) as { id: string; codice: string; testo: string; creato_da: string; created_at: string }[];
  if (righe.length === 0) return [];
  // Revisore 8/12: una domanda piena non si propone più («Consiglia un posto» non funzionerebbe).
  const { data: r } = await admin.from("domande_risposte").select("domanda_id, rispondente").in("domanda_id", righe.map((x) => x.id)).limit(MAX_RISPOSTE * 10);
  const conta = new Map<string, number>();
  const mie = new Set<string>();
  for (const x of (r ?? []) as { domanda_id: string; rispondente: string }[]) {
    conta.set(x.domanda_id, (conta.get(x.domanda_id) ?? 0) + 1);
    if (rispondente && x.rispondente === rispondente) mie.add(x.domanda_id);
  }
  return righe.filter((d) => (conta.get(d.id) ?? 0) < MAX_RISPOSTE).filter(unaPerPersona((d) => d.creato_da)).slice(0, 3)
    .map((d) => ({ codice: d.codice, testo: d.testo, chi: d.creato_da, creata: d.created_at, consigliato: mie.has(d.id) }));
}

/** Lo stato della domanda per chi guarda. null = non esiste (o scaduta). */
export async function leggiDomanda(codice: string, viewer: string | null, rispondente: string | null, now = new Date()): Promise<DomandaStato | null | "errore"> {
  if (dev()) {
    const d = finte().get(codice);
    if (!d || scaduta(d.creata, now)) return null;
    const risposte = d.risposte.map((r) => ({ id: r.id, nome: r.nome, posto: r.posto, link: r.link, nota: r.nota, creata: r.creata, mia: !!rispondente && r.rispondente === rispondente }));
    return { codice, testo: d.testo, chi: primoNome(d.nome), sonoIo: viewer === d.creatoDa, creata: d.creata, risposte, piena: risposte.length >= MAX_RISPOSTE, mieRisposte: risposte.filter((r) => r.mia).length, seguaci: !!d.seguaci };
  }
  const admin = createAdminClient();
  const { data: d, error } = await admin.from("domande_amici").select("id, creato_da, nome, testo, created_at, visibile_seguaci").eq("codice", codice).maybeSingle<{ id: string; creato_da: string; nome: string | null; testo: string; created_at: string; visibile_seguaci: boolean | null }>();
  if (error) { console.error(`[chiedi] lettura ${error.code ?? ""} ${error.message}`); return "errore"; }
  if (!d || scaduta(d.created_at, now)) return null;
  const { data: righe, error: rErr } = await admin.from("domande_risposte").select("id, rispondente, nome, posto, posto_nome, link, nota, created_at")
    .eq("domanda_id", d.id).order("created_at", { ascending: true }).limit(MAX_RISPOSTE);
  if (rErr) { console.error(`[chiedi] lettura risposte ${rErr.message}`); return "errore"; }
  type R = { id: string; rispondente: string; nome: string; posto: string | null; posto_nome: string | null; link: string | null; nota: string | null; created_at: string };
  const rr = (righe ?? []) as R[];
  const ids = [...new Set(rr.flatMap((r) => (r.posto ? [r.posto] : [])))];
  type L = { id: string; name: string; category: string | null; address: string | null; lat: number | null; lng: number | null; google_place_id: string | null };
  const perId = new Map<string, L>();
  const verdetti = new Map<string, string>();
  if (ids.length > 0) {
    const { data: luoghi } = await admin.from("places").select("id, name, category, address, lat, lng, google_place_id").in("id", ids);
    for (const l of (luoghi ?? []) as L[]) perId.set(l.id, l);
    const gids = [...perId.values()].flatMap((l) => (l.google_place_id ? [l.google_place_id] : []));
    if (gids.length > 0) {
      // Il verdetto già in cache, come la pagina pubblica del locale: mai scritto qui.
      const { data: s } = await admin.from("place_synthesis").select("place_id, verdict").in("place_id", gids);
      for (const x of (s ?? []) as { place_id: string; verdict: string | null }[]) if (x.verdict?.trim()) verdetti.set(x.place_id, x.verdict.trim());
    }
  }
  const risposte: Risposta[] = rr.flatMap((r) => {
    const l = r.posto ? perId.get(r.posto) : null;
    const posto = l
      ? { id: l.id, gid: l.google_place_id, nome: l.name, categoria: l.category, zona: zonaDi(l), verdetto: l.google_place_id ? verdetti.get(l.google_place_id) ?? null : null }
      : r.posto_nome ? { id: null, gid: null, nome: r.posto_nome, categoria: null, zona: null, verdetto: null } : null;
    return posto ? [{ id: r.id, nome: r.nome, posto, link: r.link, nota: r.nota, creata: r.created_at, mia: !!rispondente && r.rispondente === rispondente }] : [];
  });
  return { codice, testo: d.testo, chi: primoNome(d.nome), sonoIo: viewer === d.creato_da, creata: d.created_at, risposte, piena: rr.length >= MAX_RISPOSTE, mieRisposte: risposte.filter((r) => r.mia).length, seguaci: !!d.visibile_seguaci };
}

export type EsitoRisposta = "ok" | "nessuno" | "piena" | "troppe" | "doppia" | "posto" | "errore";
export type RispostaInArrivo = { nome: string; posto: string | null; postoFinto?: Risposta["posto"]; postoNome: string | null; link: string | null; nota: string | null };

export async function rispondi(codice: string, rispondente: string, r: RispostaInArrivo, now = new Date()): Promise<EsitoRisposta> {
  if (dev()) {
    const d = finte().get(codice);
    if (!d || scaduta(d.creata, now)) return "nessuno";
    if (d.risposte.length >= MAX_RISPOSTE) return "piena";
    const mie = d.risposte.filter((x) => x.rispondente === rispondente);
    if (mie.length >= PER_TELEFONO) return "troppe";
    const posto = r.postoFinto ?? (r.postoNome ? { id: null, gid: null, nome: r.postoNome, categoria: null, zona: null, verdetto: null } : null);
    if (!posto) return "posto";
    if (mie.some((x) => (posto.id ? x.posto.id === posto.id : !x.posto.id && norm(x.posto.nome) === norm(posto.nome)))) return "doppia";
    d.risposte.push({ id: nuovoRispondente(), rispondente, nome: r.nome, posto, link: r.link, nota: r.nota, creata: new Date(now.getTime() + d.risposte.length).toISOString() });
    return "ok";
  }
  const admin = createAdminClient();
  if (r.posto) {
    const { data } = await admin.from("places").select("id").eq("id", r.posto).maybeSingle<{ id: string }>();
    if (!data) return "posto";
  }
  // Stesso posto con accenti o maiuscole diversi dallo stesso telefono (revisore 7/12): il database confronta solo lower().
  if (!r.posto && r.postoNome) {
    const { data: d } = await admin.from("domande_amici").select("id").eq("codice", codice).maybeSingle<{ id: string }>();
    if (d) {
      const { data: mie } = await admin.from("domande_risposte").select("posto_nome").eq("domanda_id", d.id).eq("rispondente", rispondente).limit(10);
      if (((mie ?? []) as { posto_nome: string | null }[]).some((x) => x.posto_nome && norm(x.posto_nome) === norm(r.postoNome!))) return "doppia";
    }
  }
  const { data, error } = await admin.rpc("rispondi_domanda_amici", {
    p_codice: codice, p_rispondente: rispondente, p_nome: r.nome, p_posto: r.posto, p_posto_nome: r.posto ? null : r.postoNome,
    p_link: r.link, p_nota: r.nota, p_tetto: MAX_RISPOSTE, p_per_telefono: PER_TELEFONO,
  });
  if (error) { console.error(`[chiedi] risposta non salvata ${error.code ?? ""} ${error.message}`); return "errore"; }
  return (["ok", "nessuno", "piena", "troppe", "doppia"].includes(data as string) ? data : "errore") as EsitoRisposta;
}

/** Toglie una risposta: la propria (stesso telefono) o, per chi ha chiesto, qualsiasi (revisore 7/12: moderazione). */
export async function togliRisposta(codice: string, rispondente: string | null, id: string, viewer: string | null): Promise<boolean> {
  if (dev()) {
    const d = finte().get(codice);
    if (!d) return false;
    const padrone = !!viewer && viewer === d.creatoDa;
    const prima = d.risposte.length;
    d.risposte = d.risposte.filter((x) => !(x.id === id && (padrone || (!!rispondente && x.rispondente === rispondente))));
    return d.risposte.length < prima;
  }
  const admin = createAdminClient();
  const { data: d } = await admin.from("domande_amici").select("id, creato_da").eq("codice", codice).maybeSingle<{ id: string; creato_da: string }>();
  if (!d) return false;
  const padrone = !!viewer && viewer === d.creato_da;
  if (!padrone && !rispondente) return false;
  let q = admin.from("domande_risposte").delete().eq("domanda_id", d.id).eq("id", id);
  if (!padrone) q = q.eq("rispondente", rispondente!);
  const { data, error } = await q.select("id");
  if (error) { console.error(`[chiedi] togli risposta ${error.message}`); return false; }
  return (data ?? []).length > 0;
}

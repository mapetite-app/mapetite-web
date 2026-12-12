"use client";

import { browserClient } from "@/lib/supabase/client-lazy";
import { cleanDate, isMissingVisitedAt, visiteDi } from "@/lib/diario";

// Scrittura del diario su saved_places (una sola riga, dell'utente). Se la colonna visited_at
// non esiste ancora (migrazione 20261015_diario non applicata) riprova senza la data: voto e
// nota si salvano comunque. Esito: "ok", "senza-data" (salvato tutto tranne la data) o "errore".
export type VisitPatch = { tags?: string[]; note?: string | null; visited_at?: string | null; visite?: number; visita_vista_al?: string };

export async function saveVisit(userId: string, placeId: string, patch: VisitPatch): Promise<"ok" | "senza-data" | "errore"> {
  const client = await browserClient().catch(() => null);
  if (!client) return "errore";
  const update = (p: VisitPatch) => client.from("saved_places").update(p).eq("user_id", userId).eq("place_id", placeId);
  const { error } = await update(patch);
  if (!error) return "ok";
  if (!("visited_at" in patch) || !isMissingVisitedAt(error)) return "errore";
  const rest = { ...patch };
  delete rest.visited_at;
  if (Object.keys(rest).length === 0) return "senza-data";
  const { error: e2 } = await update(rest);
  return e2 ? "errore" : "senza-data";
}

// «Ci sono tornato» più facile (12/12, dopo le proposte 134 e 135): una visita segnata da fuori della scheda — da una
// prenotazione passata («Com'è andata?») o da «I tuoi posti fissi» — finisce sulla mappa come nella scheda:
// - posto non salvato → salvato come provato (Già visitato), con la data della visita;
// - salvato ma non provato → tolto da «Da provare», provato, con la data;
// - già provato in un altro giorno → una visita in più (saved_places.visite), data = la più recente;
// - già provato quello stesso giorno → niente visita doppia (due tocchi non fanno due visite).
// Il voto (👍/👎), se c'è, prende il posto del precedente. Mai dati Google: solo tag, data e conteggio.
export type VisitaFuori = { esito: "nuova" | "tornato" | "stessa"; volte: number; placeId: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VOTI = ["Mi è piaciuto", "Non fa per me"];

export async function segnaVisitaFuori(userIdDato: string | null, place: string, date: string, voto: "Mi è piaciuto" | "Non fa per me" | null): Promise<VisitaFuori | "senza-posto" | null> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (!place.trim()) return "senza-posto";
  const client = await browserClient().catch(() => null);
  if (!client) return null;
  // Senza id (promemoria in home e profilo): quello della sessione sul telefono, senza chiamate in più.
  const userId = userIdDato ?? (await client.auth.getSession().catch(() => null))?.data.session?.user.id ?? null;
  if (!userId) return null;
  // Le prenotazioni vecchie possono avere l'id Google: si cerca il posto di Mapetite (se non c'è, niente da segnare).
  let placeId = UUID_RE.test(place) ? place : null;
  if (!placeId) {
    const { data } = await client.from("places").select("id").eq("google_place_id", place).limit(1).maybeSingle<{ id: string }>();
    placeId = data?.id ?? null;
  }
  // Posto mai entrato in Mapetite (vecchia prenotazione dall'id Google): niente da segnare, e non è un errore.
  if (!placeId) return "senza-posto";
  const { data, error } = await client.from("saved_places").select("tags, visited_at, visite").eq("user_id", userId).eq("place_id", placeId).maybeSingle<{ tags: string[] | null; visited_at: string | null; visite: number | null }>();
  if (error) return null;
  const conVoto = (tags: string[]) => (voto ? [...tags.filter((t) => !VOTI.includes(t)), voto] : tags);
  if (!data) {
    const { error: e } = await client.from("saved_places").insert({ user_id: userId, place_id: placeId, tags: conVoto(["Già visitato"]), visited_at: date });
    return e ? null : { esito: "nuova", volte: 1, placeId };
  }
  const tags = data.tags ?? [];
  const giorno = cleanDate(data.visited_at);
  if (!tags.includes("Già visitato")) {
    const nuovi = conVoto([...tags.filter((t) => t !== "Da provare"), "Già visitato"]);
    const { error: e } = await client.from("saved_places").update({ tags: nuovi, visited_at: date }).eq("user_id", userId).eq("place_id", placeId);
    return e ? null : { esito: "nuova", volte: 1, placeId };
  }
  const prima = visiteDi(tags, data.visite);
  // Provato senza data (righe vecchie, «Non ricordo»): può essere proprio questa cena. Si mette la data, senza contare
  // un ritorno: meglio una visita in meno che una inventata.
  if (!giorno && prima <= 1) {
    const { error: e } = await client.from("saved_places").update({ tags: conVoto(tags), visited_at: date }).eq("user_id", userId).eq("place_id", placeId);
    return e ? null : { esito: "stessa", volte: prima, placeId };
  }
  // Revisore 12/12 (grave): la cena di venerdì segnata sabato dalla scheda («Com'è andata?» parte da oggi) è la stessa
  // visita della prenotazione di venerdì. Con una visita sola e un giorno di scarto: si corregge la data, niente ritorno
  // (anche due uscite vere in giorni di fila contano una: meglio una visita in meno che una inventata).
  if (giorno && giorno !== date && prima <= 1 && Math.abs(Date.parse(`${giorno}T12:00:00Z`) - Date.parse(`${date}T12:00:00Z`)) <= 86_400_000) {
    const { error: e } = await client.from("saved_places").update({ tags: conVoto(tags), visited_at: date }).eq("user_id", userId).eq("place_id", placeId);
    return e ? null : { esito: "stessa", volte: prima, placeId };
  }
  if (giorno === date) {
    if (voto && !tags.includes(voto)) {
      const { error: e } = await client.from("saved_places").update({ tags: conVoto(tags) }).eq("user_id", userId).eq("place_id", placeId);
      if (e) return null;
    }
    return { esito: "stessa", volte: prima, placeId };
  }
  const volte = prima + 1;
  const visited_at = giorno && giorno > date ? giorno : date;
  const { error: e } = await client.from("saved_places").update({ tags: conVoto(tags), visite: volte, visited_at }).eq("user_id", userId).eq("place_id", placeId);
  return e ? null : { esito: "tornato", volte, placeId };
}

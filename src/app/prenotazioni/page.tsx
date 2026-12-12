import type { Metadata } from "next";
import { cookies } from "next/headers";
import PrenotazioniView from "./prenotazioni-view";
import { createClient, getUser } from "@/lib/supabase/server";
import { isWanted } from "@/lib/tags";
import { zonaDi } from "@/lib/voto-gruppo-server";
import type { PostoDaPrenotare } from "@/components/da-prenotare";

export const metadata: Metadata = {
  title: "Le mie prenotazioni · Mapetite",
  description: "Le richieste di prenotazione che hai mandato ai locali: in arrivo, confermate e passate.",
};

type Riga = {
  tags: string[] | null;
  consigliato_da?: string | null;
  places: { id: string; google_place_id?: string | null; name: string | null; category: string | null; address: string | null; lat: number | null; lng: number | null } | null;
};

// «Da prenotare» (7/12): i tuoi Da provare, letti dal server (zero Google). Fino a 40: la pagina ne mostra 4, tolti
// quelli che hanno già un tavolo in arrivo (le prenotazioni stanno sul telefono, il filtro lo fa la vista).
// In sviluppo con E2E_FAKE_USER li legge dal cookie "e2e_profilo" del giro automatico, come home e profilo.
async function daProvare(): Promise<{ posti: PostoDaPrenotare[]; totale: number }> {
  let righe: Riga[] = [];
  if (process.env.NODE_ENV === "development" && process.env.E2E_FAKE_USER) {
    const raw = (await cookies()).get("e2e_profilo")?.value;
    if (raw) { try { righe = JSON.parse(decodeURIComponent(raw)).saved ?? []; } catch { /* cookie non valido */ } }
  } else {
    const { data: u } = await getUser();
    if (!u?.user) return { posti: [], totale: 0 };
    const supabase = await createClient();
    const sel = "tags, places(id, google_place_id, name, category, address, lat, lng)";
    const leggi = (cols: string) => supabase.from("saved_places").select(cols).eq("user_id", u.user.id).order("created_at", { ascending: false }).limit(300);
    let { data, error } = await leggi(`${sel}, consigliato_da`);
    // Colonna consigliato_da non ancora creata (migrazione 20261115e): si legge senza.
    if (error) ({ data, error } = await leggi(sel));
    righe = (error ? [] : data ?? []) as unknown as Riga[];
  }
  const voglio = righe.filter((r) => r.places?.id && r.places.name && isWanted(r.tags) && !(r.tags ?? []).includes("Non fa per me") && r.places.lat != null && r.places.lng != null);
  // Senza coordinate la mappa non apre la scheda (revisore 7/12): quei posti restano fuori.
  // Prima i consigliati da un amico, poi l'ordine di salvataggio (più recenti prima). Mai la fama.
  const ordinati = [...voglio.filter((r) => r.consigliato_da), ...voglio.filter((r) => !r.consigliato_da)];
  const posti = ordinati.slice(0, 40).map((r) => {
    const p = r.places!;
    return { id: p.id, gid: p.google_place_id ?? null, name: p.name!, category: p.category, zona: zonaDi({ lat: p.lat ?? null, lng: p.lng ?? null, address: p.address }), consigliato: r.consigliato_da?.trim().split(/\s+/)[0] || null };
  });
  return { posti, totale: voglio.length };
}

// Le prenotazioni sono salvate nel telefono (src/lib/booking.ts): la pagina le legge lì, lato client.
// «Com'è andata?» sulle passate segna la visita sulla mappa (12/12): serve l'id di chi è entrato.
async function chiSono(): Promise<string | null> {
  if (process.env.NODE_ENV === "development" && process.env.E2E_FAKE_USER) return process.env.E2E_FAKE_USER;
  const { data } = await getUser();
  return data?.user?.id ?? null;
}

export default async function PrenotazioniPage() {
  const [{ posti, totale }, userId] = await Promise.all([daProvare(), chiSono()]);
  return <PrenotazioniView daProvare={posti} daProvareTotale={totale} userId={userId} />;
}

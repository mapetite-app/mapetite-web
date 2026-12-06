import { browserClient } from "@/lib/supabase/client-lazy";

// Salva il posto di un amico tra i tuoi "Da provare" con "Te l'ha consigliato <nome>" (feed Amici, mappa degli
// amici, "＋ Amici" sui Salvati). Torna l'id della riga solo se è nuova: solo quella si può annullare.
const WANT_TAG = "Da provare";

export async function salvaPostoAmico(userId: string, placeId: string, chi: string): Promise<string | null> {
  const client = await browserClient();
  const riga = { user_id: userId, place_id: placeId, tags: [WANT_TAG] };
  const opz = { onConflict: "user_id,place_id", ignoreDuplicates: true } as const;
  let { data, error } = await client.from("saved_places").upsert({ ...riga, consigliato_da: chi }, opz).select("id");
  // Colonna consigliato_da non ancora creata (migrazione 20261115e): si salva senza il nome.
  if (error?.code === "PGRST204" || error?.code === "42703") ({ data, error } = await client.from("saved_places").upsert(riga, opz).select("id"));
  if (error) throw new Error(`${error.code ?? ""} ${error.message}`);
  return (data as { id: string }[] | null)?.[0]?.id ?? null;
}

// Toglie solo la riga appena creata da quel tocco (id letto dall'inserimento), mai un salvato che c'era già.
export async function annullaPostoAmico(userId: string, id: string): Promise<void> {
  const client = await browserClient();
  const { error } = await client.from("saved_places").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}

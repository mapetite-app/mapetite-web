import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// "Chi ci è stato, su Mapetite" (PROBLEMI.md 3, recensioni e fiducia): tra chi ha segnato il locale
// come visitato e ha detto com'era (👍/👎), quanti 👍. SEMPRE aggregato; il conto parte da chi ha votato
// (chi non ha risposto non è un 👎: revisione 20/10). Sotto le 5 persone non si dice niente: con meno,
// qualche account di prova basterebbe a ricavare il voto di una persona vera. Legge saved_places con la chiave di servizio, solo dal server.
// GET ?id=<UUID o Place ID Google> → { persone, piaciuto, tornati }. Nessuna chiamata a Google.
// Proposta 135 «Ci tornano» (11/12): tornati = persone diverse con 2+ visite («Ci sono tornato»), senza 👎, contate
// a parte e dette solo da 3 in su (sotto: 0, e la scheda non dice niente). Etichetta, mai ordine.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VUOTO = { persone: 0, piaciuto: 0, tornati: 0 };
const SOGLIA = 5;
const SOGLIA_TORNATI = 3;
const CACHE = { headers: { "Cache-Control": "private, max-age=60" } };

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";
  if (!/^[A-Za-z0-9_-]{2,200}$/.test(id)) return NextResponse.json(VUOTO, CACHE);
  try {
    const db = createAdminClient();
    let uuid = UUID_RE.test(id) ? id : null;
    if (!uuid) {
      const { data } = await db.from("places").select("id").eq("google_place_id", id).limit(1).maybeSingle<{ id: string }>();
      uuid = data?.id ?? null;
    }
    if (!uuid) return NextResponse.json(VUOTO, CACHE);
    const [{ data, error }, rit] = await Promise.all([
      db.from("saved_places").select("user_id,tags").eq("place_id", uuid).contains("tags", ["Già visitato"]).limit(2000),
      // Revisore 11/12 (grave): come «Scoperti» — niente lucchetto né suggeriti, e solo chi l'ha davvero provato.
      db.from("saved_places").select("user_id,tags").eq("place_id", uuid).gte("visite", 2).eq("solo_per_me", false).eq("suggerito", false).contains("tags", ["Già visitato"]).limit(2000),
    ]);
    if (error) { console.error("[visite] lettura:", error.message); return NextResponse.json(VUOTO, CACHE); }
    if (rit.error) console.error("[visite] tornati:", rit.error.message);
    const tornatiChi = new Set(((rit.data ?? []) as { user_id: string; tags: string[] | null }[])
      .filter((r) => !(r.tags ?? []).includes("Non fa per me")).map((r) => r.user_id));
    const tornati = tornatiChi.size >= SOGLIA_TORNATI ? tornatiChi.size : 0;
    const chi = new Set<string>();
    const su = new Set<string>();
    for (const r of (data ?? []) as { user_id: string; tags: string[] | null }[]) {
      const tags = r.tags ?? [];
      if (tags.includes("Mi è piaciuto")) { chi.add(r.user_id); su.add(r.user_id); }
      else if (tags.includes("Non fa per me")) chi.add(r.user_id);
    }
    if (chi.size < SOGLIA) return NextResponse.json({ ...VUOTO, tornati }, CACHE);
    return NextResponse.json({ persone: chi.size, piaciuto: su.size, tornati }, CACHE);
  } catch (err) {
    console.error("[visite] errore:", err instanceof Error ? err.message : err);
    return NextResponse.json(VUOTO, CACHE);
  }
}

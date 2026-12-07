import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { clientKey } from "@/lib/ai-limit";
import { testoPulito } from "@/lib/chiedi-amici";
import { creaDomanda, permesso } from "@/lib/chiedi-amici-server";

// "Chiedi agli amici" (proposta 122): chi ha un account scrive la domanda e riceve il codice del link.
// Nessuna chiamata a Google o all'AI. Tetti: 10 domande in 24 ore per persona (nel database) e limitatore per IP.

const err = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { testo?: unknown; nome?: unknown } | null;
  const testo = testoPulito(body?.testo);
  if (!testo) return err(400, "Scrivi la domanda (da 3 a 160 caratteri).");
  const jar = await cookies();
  const dev = process.env.NODE_ENV === "development" && process.env.E2E_FAKE_USER ? process.env.E2E_FAKE_USER : null;
  let utente: string | null = null;
  // Giro: "e2e_chiedi_altro" crea la domanda a nome di un altro utente, per provare chi risponde con un account.
  if (dev) utente = jar.get("e2e_anonimo") ? null : jar.get("e2e_chiedi_altro") ? "00000000-0000-4000-8000-0000000000a2" : dev;
  else {
    const { data } = await (await createClient()).auth.getUser();
    utente = data?.user?.id ?? null;
  }
  if (!utente) return err(401, "Accedi per chiedere agli amici.");
  if (!permesso("crea", clientKey(request))) return err(429, "Troppe domande in poco tempo: riprova più tardi.");
  const codice = await creaDomanda(utente, testo, dev && typeof body?.nome === "string" ? body.nome.slice(0, 40) : null);
  if (codice === "troppe") return err(429, "Hai già fatto 10 domande oggi: riprova domani.");
  if (codice === "errore") return err(500, "Non sono riuscito a creare il link. Riprova.");
  console.log("[chiedi] nuova domanda");
  return NextResponse.json({ codice });
}

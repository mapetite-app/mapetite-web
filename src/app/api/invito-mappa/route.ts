import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

// Stato per l'invito "Fai vedere la tua mappa agli amici?" dopo un salvataggio (src/components/invito-mappa.tsx):
//  GET → { privata: { handle, nome } | null, salvati: N }
// privata = null se la mappa è già pubblica o se mancano le colonne della parte social (nessun invito).
// Solo il proprio profilo; nessuna scrittura (il consenso passa dal foglio "Rendi pubblica").
export async function GET() {
  // Giro automatico in sviluppo con E2E_FAKE_USER: dai cookie del profilo finto, come la home.
  if (process.env.NODE_ENV === "development" && process.env.E2E_FAKE_USER) {
    const jar = await cookies();
    const leggi = (nome: string) => {
      try { const v = jar.get(nome)?.value; return v ? JSON.parse(decodeURIComponent(v)) : null; } catch { return null; }
    };
    const gusto = leggi("e2e_gusto");
    const prof = leggi("e2e_profilo");
    const privata = gusto?.privata ? { handle: String(gusto.privata.handle ?? ""), nome: String(gusto.privata.nome ?? "") } : null;
    return NextResponse.json({ privata, salvati: Array.isArray(prof?.saved) ? prof.saved.length : 0 });
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Accedi." }, { status: 401 });
  const [{ data: soc, error: socErr }, { data: nome }, { count, error: cErr }] = await Promise.all([
    supabase.from("profiles").select("handle, is_public").eq("id", user.id).maybeSingle(),
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase.from("saved_places").select("place_id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);
  const s = soc as { handle?: string | null; is_public?: boolean | null } | null;
  const privata = !socErr && s && !s.is_public
    ? { handle: s.handle ?? "", nome: (nome as { display_name?: string | null } | null)?.display_name?.trim() ?? "" }
    : null;
  return NextResponse.json({ privata, salvati: cErr ? 0 : count ?? 0 }, { headers: { "Cache-Control": "no-store" } });
}

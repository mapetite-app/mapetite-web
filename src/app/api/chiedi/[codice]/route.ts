import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { clientKey } from "@/lib/ai-limit";
import { CODICE_RE, RISPONDENTE_RE, UUID_RE, linkPulito, nomePulito, notaPulita, postoNomePulito, type RispostaPosto } from "@/lib/chiedi-amici";
import { RISPONDENTE_COOKIE, leggiDomanda, mostraAiSeguaci, nuovoRispondente, permesso, rispondi, togliRisposta } from "@/lib/chiedi-amici-server";

// "Chiedi agli amici" (proposta 122): stato della domanda (GET), risposta senza account (POST), togli una mia
// risposta (DELETE ?id=). Il telefono che risponde ha un id casuale nel cookie (mai legato a una persona).

const NO_STORE = { "Cache-Control": "private, no-store" };
type Ctx = { params: Promise<{ codice: string }> };
const err = (status: number, error: string, esito?: string) => NextResponse.json({ error, esito }, { status, headers: NO_STORE });

async function viewer(): Promise<string | null> {
  if (process.env.NODE_ENV === "development" && process.env.E2E_FAKE_USER) {
    return (await cookies()).get("e2e_anonimo") ? null : process.env.E2E_FAKE_USER;
  }
  const { data } = await (await createClient()).auth.getUser();
  return data?.user?.id ?? null;
}
async function rispondente(): Promise<string | null> {
  const v = (await cookies()).get(RISPONDENTE_COOKIE)?.value;
  return v && RISPONDENTE_RE.test(v) ? v : null;
}

export async function GET(_request: Request, { params }: Ctx) {
  const { codice } = await params;
  if (!CODICE_RE.test(codice)) return err(404, "Link non valido.");
  const stato = await leggiDomanda(codice, await viewer(), await rispondente());
  if (stato === "errore") return err(500, "Non riesco a leggere la domanda.");
  if (!stato) return err(404, "Questa domanda non c'è più.");
  return NextResponse.json(stato, { headers: NO_STORE });
}

const MESSAGGI: Record<string, [number, string]> = {
  nessuno: [404, "Questa domanda non c'è più."],
  piena: [409, "Hanno già risposto in tanti: la domanda è piena."],
  troppe: [409, "Hai già consigliato 3 posti: bastano!"],
  doppia: [409, "Questo posto l'hai già consigliato."],
  posto: [400, "Non trovo questo posto: scrivine il nome."],
  errore: [500, "Non sono riuscito a salvare la risposta. Riprova."],
};

export async function POST(request: Request, { params }: Ctx) {
  const { codice } = await params;
  if (!CODICE_RE.test(codice)) return err(404, "Link non valido.");
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const nome = nomePulito(body?.nome);
  if (!nome) return err(400, "Scrivi il tuo nome (fino a 30 lettere).");
  const posto = typeof body?.posto === "string" && UUID_RE.test(body.posto) ? body.posto : null;
  const postoNome = posto ? null : postoNomePulito(body?.postoNome);
  if (!posto && !postoNome) return err(400, "Scrivi il nome del posto.");
  const link = linkPulito(body?.link);
  if (link === null) return err(400, "Il link deve essere di Google Maps, Instagram, TikTok o TheFork.");
  const nota = notaPulita(body?.nota);
  if (nota === "lunga") return err(400, "La riga può avere al massimo 140 caratteri.");
  if (!permesso("rispondi", clientKey(request))) return err(429, "Troppe risposte da qui: riprova tra poco.");

  // Giro automatico: il posto scelto dalla mappa arriva con nome e verdetto dal telefono (solo in sviluppo).
  let postoFinto: RispostaPosto | undefined;
  if (posto && process.env.NODE_ENV === "development" && process.env.E2E_FAKE_USER) {
    const f = (body?.finto ?? {}) as Record<string, unknown>;
    const s = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 200) : null);
    postoFinto = { id: posto, gid: null, nome: s(f.nome) ?? "Locale", categoria: s(f.categoria), zona: s(f.zona), verdetto: s(f.verdetto) };
  }

  const jar = await cookies();
  const letto = await rispondente();
  const chi = letto ?? nuovoRispondente();
  const esito = await rispondi(codice, chi, { nome, posto, postoFinto, postoNome, link: link || null, nota });
  if (esito !== "ok") { const [s, e] = MESSAGGI[esito]; return err(s, e, esito); }
  if (!letto) jar.set(RISPONDENTE_COOKIE, chi, { maxAge: 60 * 60 * 24 * 90, sameSite: "lax", path: "/", httpOnly: true, secure: process.env.NODE_ENV === "production" });
  const stato = await leggiDomanda(codice, await viewer(), chi);
  return NextResponse.json(stato && stato !== "errore" ? stato : { ok: true }, { headers: NO_STORE });
}

export async function DELETE(request: Request, { params }: Ctx) {
  const { codice } = await params;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const chi = await rispondente();
  const io = await viewer();
  if (!CODICE_RE.test(codice) || !/^[A-Za-z0-9_-]{8,64}$/.test(id) || (!chi && !io)) return err(400, "Richiesta non valida.");
  if (!(await togliRisposta(codice, chi, id, io))) return err(404, "Risposta non trovata.");
  const stato = await leggiDomanda(codice, io, chi);
  return NextResponse.json(stato && stato !== "errore" ? stato : { ok: true }, { headers: NO_STORE });
}

// Proposta 126 (8/12): «Falla vedere anche a chi ti segue» (true) o «Smetti» (false). Solo chi ha chiesto.
export async function PATCH(request: Request, { params }: Ctx) {
  const { codice } = await params;
  const body = (await request.json().catch(() => null)) as { seguaci?: unknown } | null;
  if (!CODICE_RE.test(codice) || typeof body?.seguaci !== "boolean") return err(400, "Richiesta non valida.");
  // Giro: "e2e_chiedi_altro" agisce come l'altro utente che ha creato la domanda.
  const io = process.env.NODE_ENV === "development" && process.env.E2E_FAKE_USER && (await cookies()).get("e2e_chiedi_altro")
    ? "00000000-0000-4000-8000-0000000000a2" : await viewer();
  if (!io) return err(401, "Accedi per farlo.");
  if (!(await mostraAiSeguaci(codice, io, body.seguaci))) return err(404, "Domanda non trovata.");
  return NextResponse.json({ ok: true, seguaci: body.seguaci }, { headers: NO_STORE });
}

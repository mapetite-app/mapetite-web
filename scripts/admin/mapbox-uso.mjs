// Tetto mensile Mapbox (Lorenzo, 1/12/2026): quante aperture della mappa questo mese, il tetto e quanto manca.
// Ogni sessione lo lancia a fine lavoro e mette la riga stampata nel messaggio finale a Lorenzo e nella PR.
// Sola lettura, con l'API di gestione Supabase: SUPABASE_ACCESS_TOKEN=… node scripts/admin/mapbox-uso.mjs
// Conta solo le aperture passate da /api/mapbox/apertura (sito, anteprime, sviluppo senza giro finto).
// Il dato ufficiale resta su console.mapbox.com → Statistics (lo vede Lorenzo).
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) {
  console.error("Manca SUPABASE_ACCESS_TOKEN.");
  process.exit(2);
}
const api = "https://api.supabase.com/v1/projects";
const h = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
const ref = process.env.SUPABASE_PROJECT_REF ?? (await (await fetch(api, { headers: h })).json()).find((p) => p.name === "mapetite")?.id;
if (!ref) {
  console.error("Progetto Supabase 'mapetite' non trovato.");
  process.exit(2);
}
const mese = new Date().toISOString().slice(0, 7);
const query = `select aperture, tetto from public.mapbox_uso where mese = '${mese}'`;
const r = await fetch(`${api}/${ref}/database/query/read-only`, { method: "POST", headers: h, body: JSON.stringify({ query }) });
if (!r.ok) {
  console.error(`Lettura non riuscita (${r.status}): la migrazione 20261201b_mapbox_tetto.sql è applicata?`);
  process.exit(2);
}
const [riga] = await r.json();
const aperture = riga?.aperture ?? 0;
const tetto = riga?.tetto ?? 45000;
const pct = Math.round((aperture / tetto) * 100);
const it = (n) => n.toLocaleString("it-IT");
const stato = aperture >= tetto ? " — MAPPA IN PAUSA fino al 1° del mese prossimo" : pct >= 80 ? " — ATTENZIONE, vicino al tetto" : "";
console.log(`Mapbox ${mese}: ${it(aperture)} aperture su ${it(tetto)} (${pct}%), mancano ${it(Math.max(0, tetto - aperture))}${stato}`);

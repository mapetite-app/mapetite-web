// Proposta 91 (29/11): sul server una funzione in prova è accesa se c'è ?beta=nome nell'indirizzo oppure se il
// telefono l'ha scelta (cookie "mapetite.beta", scritto da src/lib/beta.ts). "-nome" e "off" la spengono.
// Nessun import con alias: il giro automatico importa questo file da Node.

export function optInServer(flag: string, beta: string | string[] | undefined | null, cookie: string | null | undefined, predefinita = false): boolean {
  const url = (Array.isArray(beta) ? beta.join(",") : beta ?? "").split(",").map((f) => f.trim()).filter(Boolean);
  if (url.includes("off") || url.includes(`-${flag}`)) return false;
  if (url.includes(flag)) return true;
  let salvato: string[] = [];
  try { salvato = decodeURIComponent(cookie ?? "").split(",").map((f) => f.trim()); } catch { salvato = []; }
  if (salvato.includes(`-${flag}`) || salvato.includes("off")) return false;
  // Accesa per tutti (predefinita): resta accesa finché il telefono non sceglie "-nome".
  return predefinita || salvato.includes(flag);
}

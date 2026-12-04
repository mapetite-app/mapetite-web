// Invito "Fai vedere la tua mappa agli amici?" subito dopo un salvataggio (Blocco 1, passo 2 — Lorenzo 2/12: in
// produzione 0 profili pubblici su 7, il social resta vuoto). Il momento giusto è quando la persona ha appena
// salvato un posto: al primo, e di nuovo quando arriva al terzo se è ancora privata. Il consenso resta esplicito:
// l'invito apre lo stesso foglio di /profilo (src/components/rendi-pubblica.tsx), niente si accende da solo.
// Modulo senza dipendenze: lo usano i punti di salvataggio, l'invito, la riga in home e il giro automatico.

export const SALVATO_EVENT = "mapetite:salvato";

// Dove il telefono ricorda la risposta: "no" = "Non ora" (per sempre), "1" = già proposto al primo posto,
// "3" = già proposto dal terzo in su. Al massimo due proposte senza risposta, poi resta solo la riga in home.
export const INVITO_MAPPA_KEY = "mapetite.invito-mappa";
// La riga in home (src/components/home-mappa-pubblica.tsx): il suo "Non ora" ferma anche questo invito.
export const HOME_MAPPA_KEY = "mapetite.home-mappa-pubblica";
export const HOME_PAUSA_MS = 30 * 24 * 60 * 60 * 1000;

/** Da chiamare quando un posto nuovo è appena entrato nei salvati (mai per "era già salvato"). */
export function segnalaSalvato(): void {
  try {
    window.dispatchEvent(new Event(SALVATO_EVENT));
  } catch {
    // ignorato
  }
}

export function leggiInvitoMappa(): string | null {
  try { return window.localStorage.getItem(INVITO_MAPPA_KEY); } catch { return null; }
}
export function scriviInvitoMappa(v: "no" | "1" | "3"): void {
  try { window.localStorage.setItem(INVITO_MAPPA_KEY, v); } catch { /* storage non disponibile */ }
}

/** "Non ora" in home negli ultimi 30 giorni. */
export function homeMappaInPausa(now = Date.now()): boolean {
  try {
    const t = Number(window.localStorage.getItem(HOME_MAPPA_KEY));
    return Number.isFinite(t) && t > 0 && now - t < HOME_PAUSA_MS;
  } catch {
    return false;
  }
}

/**
 * Se proporre l'invito ora, dato quanti posti ha la persona dopo questo salvataggio e cosa ha già visto.
 * Al primo posto una volta; dal terzo in su una volta (anche se il primo è passato dall'import o dal primo accesso).
 */
export function daProporre(salvati: number, visto: string | null): "1" | "3" | null {
  if (visto === "no") return null;
  if (salvati >= 3) return visto === "3" ? null : "3";
  if (salvati === 1) return visto ? null : "1";
  return null;
}

/** Pagine dove l'invito non compare: primo accesso e import in blocco (tanti salvataggi di fila). */
export function paginaSenzaInvito(pathname: string | null): boolean {
  if (!pathname) return true;
  return pathname === "/importa" || pathname === "/onboarding" || pathname.startsWith("/onboarding/");
}

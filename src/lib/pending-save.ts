// "Salva" senza aver fatto l'accesso: dal 9/12 (proposta 129, «Tienilo da parte») il posto resta su questo telefono
// (src/lib/da-parte.ts) e passa da solo tra i salvati appena la persona entra o si registra. Prima si teneva un posto
// solo e si andava subito al login.
import type { Place } from "@/app/mappa/map-view";
import { postiDaParte, tieniDaParte } from "@/lib/da-parte";

// false se il telefono non lascia tenerlo (dati dei siti bloccati): chi chiama manda al login come prima.
export function rememberPendingSave(place: Place, tags: string[], avviso = true): boolean {
  return tieniDaParte({ id: place.id, name: place.name, category: place.category, address: place.address, lat: place.lat, lng: place.lng, rating: place.rating, priceLevel: place.priceLevel }, tags, avviso) > 0;
}

// Solo lettura (per dirlo nella pagina di accesso e registrazione), senza cancellarli.
export function peekPendingSave(): { nome: string; n: number } | null {
  const lista = postiDaParte();
  return lista.length > 0 ? { nome: lista[0].place.name, n: lista.length } : null;
}

/** Il login di prima, quando il telefono non lascia tenere niente da parte. */
export function loginToSaveUrl(name: string): string {
  return `/login?message=${encodeURIComponent(`Accedi o registrati per salvare “${name}”.`)}`;
}

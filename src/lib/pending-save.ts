// "Salva" senza aver fatto l'accesso: dal 9/12 (proposta 129, «Tienilo da parte») il posto resta su questo telefono
// (src/lib/da-parte.ts) e passa da solo tra i salvati appena la persona entra o si registra. Prima si teneva un posto
// solo e si andava subito al login.
import type { Place } from "@/app/mappa/map-view";
import { postiDaParte, tieniDaParte } from "@/lib/da-parte";

export function rememberPendingSave(place: Place, tags: string[]) {
  tieniDaParte({ id: place.id, name: place.name, category: place.category, address: place.address, lat: place.lat, lng: place.lng, rating: place.rating, priceLevel: place.priceLevel }, tags);
}

// Solo lettura (per dirlo nella pagina di accesso e registrazione), senza cancellarli.
export function peekPendingSave(): { nome: string; n: number } | null {
  const lista = postiDaParte();
  return lista.length > 0 ? { nome: lista[0].place.name, n: lista.length } : null;
}

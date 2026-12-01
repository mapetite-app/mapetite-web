// Mapbox mai dal vivo nei test (Lorenzo, 1/12/2026): a novembre i giri automatici hanno superato la soglia
// gratuita di "Map Loads for Web" e Mapbox ha addebitato 91,50 $. Mapbox non ha un tetto di spesa: l'unico
// freno è che nessuna richiesta dei test arrivi a Mapbox.
// Ogni contesto del browser di prova risponde da solo a *.mapbox.com: stile finto (solo sfondo, la mappa si
// apre e i segnalini si posano lo stesso), immagini statiche grigie, tutto il resto vuoto. Le regole dei
// singoli controlli (es. il conteggio delle mappe statiche nel giro) restano valide: Playwright prova prima le
// route registrate dopo.
// Uso: const browser = bloccaMapbox(await chromium.launch(...));
// Solo per una prova voluta e approvata da Lorenzo: E2E_MAPBOX_VERO=1 (costa).

const STILE = JSON.stringify({
  version: 8,
  name: "mapetite-test",
  sources: {},
  layers: [{ id: "land", type: "background", paint: { "background-color": "#e8e8e4" } }],
});
// PNG 1×1 grigio
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPo6OgAAAMIAYHvQ9W0AAAAAElFTkSuQmCC", "base64");
const MAPBOX = /^https?:\/\/([a-z0-9-]+\.)*mapbox\.com(\/|$)/i;

export const mapboxVero = () => process.env.E2E_MAPBOX_VERO === "1";

export async function bloccaMapboxContesto(ctx) {
  if (mapboxVero()) return;
  await ctx.route(MAPBOX, (r) => {
    const u = new URL(r.request().url());
    if (u.pathname.includes("/static/")) return r.fulfill({ contentType: "image/png", body: PNG });
    if (/^\/styles\/v1\/[^/]+\/[^/]+\/?$/.test(u.pathname)) return r.fulfill({ contentType: "application/json", body: STILE });
    return r.fulfill({ status: 204, body: "" });
  });
  // Tetto mensile (src/app/api/mapbox/apertura): le mappe finte dei test non si contano.
  await ctx.route("**/api/mapbox/apertura", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ pausa: false, simulato: true }) }));
}

export function bloccaMapbox(browser) {
  if (mapboxVero()) {
    console.warn("ATTENZIONE: E2E_MAPBOX_VERO=1, le mappe di questo giro sono vere e si pagano.");
    return browser;
  }
  const nuovoContesto = browser.newContext.bind(browser);
  browser.newContext = async (opz) => {
    const c = await nuovoContesto(opz);
    await bloccaMapboxContesto(c);
    return c;
  };
  const nuovaPagina = browser.newPage.bind(browser);
  browser.newPage = async (opz) => {
    const p = await nuovaPagina(opz);
    await bloccaMapboxContesto(p.context());
    return p;
  };
  return browser;
}

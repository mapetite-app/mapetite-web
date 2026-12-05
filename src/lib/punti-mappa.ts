// Mappa a puntini per l'anteprima del profilo (5/12): solo la città con più posti, proporzioni vere
// (longitudine schiacciata col coseno della latitudine), margine attorno. Nessuna mappa Mapbox.

export type Punto = { x: number; y: number; visited: boolean };

export function puntiMappa(
  spots: readonly { lat: number; lng: number; visited: boolean }[],
  citta: readonly (string | null)[] = [],
  max = 60,
): { punti: Punto[]; citta: string | null; altrove: number } | null {
  if (spots.length === 0) return null;
  // La città più presente decide l'inquadratura; senza città, tutti i punti entro 25 km dalla mediana.
  const conta = new Map<string, number>();
  for (const c of citta) if (c) conta.set(c, (conta.get(c) ?? 0) + 1);
  const top = [...conta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  // Revisore 5/12: i posti senza città leggibile restano candidati (stanno spesso nella stessa città).
  let scelti = top && citta.length === spots.length ? spots.filter((_, i) => citta[i] === top || citta[i] == null) : [...spots];
  if (scelti.length === 0) scelti = [...spots];
  // Centro = un posto vero (quello più vicino a tutti gli altri), mai la mediana di lat e lng prese da posti diversi.
  const k = Math.cos((scelti[0].lat * Math.PI) / 180);
  const kmLat = 111;
  const dist = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => Math.hypot((a.lat - b.lat) * kmLat, (a.lng - b.lng) * kmLat * k);
  const base = scelti.slice(0, 300);
  const centro = base.reduce((best, a) => {
    const tot = base.reduce((t, b) => t + Math.min(dist(a, b), 50), 0);
    return tot < best.tot ? { a, tot } : best;
  }, { a: base[0], tot: Infinity }).a;
  const mLat = centro.lat;
  const mLng = centro.lng;
  scelti = scelti.filter((s) => Math.hypot((s.lat - mLat) * kmLat, (s.lng - mLng) * kmLat * k) <= 25);
  // Revisore 5/12: "altrove" = fuori dalla città scelta o dai 25 km, contati prima del tetto dei punti disegnati.
  const altrove = spots.length - scelti.length;
  scelti = scelti.slice(0, max);
  if (scelti.length === 0) return null;

  const xs = scelti.map((s) => s.lng * k);
  const ys = scelti.map((s) => -s.lat);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  // Lato del quadrato: almeno ~1,5 km, così un posto solo (o tre vicini) non finiscono sui bordi.
  const lato = Math.max(maxX - minX, maxY - minY, 1.5 / kmLat);
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const margine = 0.14;
  const scala = (v: number, c: number) => 0.5 + ((v - c) / lato) * (1 - 2 * margine);
  // I provati sopra: si disegnano per ultimi.
  const punti = scelti
    .map((s, i) => ({ x: scala(xs[i], cx), y: scala(ys[i], cy), visited: s.visited }))
    .sort((a, b) => Number(a.visited) - Number(b.visited));
  return { punti, citta: top, altrove };
}

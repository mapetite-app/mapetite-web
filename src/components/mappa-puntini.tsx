import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { puntiMappa, type Punto } from "@/lib/punti-mappa";
import { cityFromAddress } from "@/lib/city";

// "La mia mappa" a puntini (5/12, Blocco 1): il profilo è "la mia mappa" ma non mostrava nessuna mappa.
// Disegno fatto qui (SVG), zero aperture Mapbox: corallo = provati, bianco = da provare. Tocco → la mappa vera
// sui salvati. Stesso disegno dell'anteprima del link della mappa, così chi condivide riconosce la sua.
type Posto = { lat: number | null; lng: number | null; address: string | null; visitato: boolean };

export type MappaMia = { punti: Punto[]; citta: string | null; altrove: number };

/** Da chiamare nella pagina: la stessa risposta decide se c'è la card (e se «N salvati» resta un link). Da 2 posti con le coordinate. */
export function mappaMia(posti: readonly Posto[]): MappaMia | null {
  const conCoord = posti.flatMap((p) => {
    const lat = Number(p.lat), lng = Number(p.lng);
    return p.lat != null && p.lng != null && Number.isFinite(lat) && Number.isFinite(lng) ? [{ lat, lng, visited: p.visitato, citta: cityFromAddress(p.address) }] : [];
  });
  if (conCoord.length < 2) return null;
  const m = puntiMappa(conCoord, conCoord.map((p) => p.citta));
  // Terzo revisore 5/12: un puntino solo in mezzo alla griglia sembra una mappa vuota (es. 2 posti in due città).
  return m && m.punti.length >= 2 ? m : null;
}

export default function MappaPuntini({ mappa, href, provati, daProvare }: { mappa: MappaMia; href: string; provati: number; daProvare: number }) {
  const fuori = mappa.altrove;
  const L = 120;
  return (
    <Link
      href={href}
      data-testid="mappa-puntini"
      aria-label={`Apri la mia mappa${mappa.citta ? ` di ${mappa.citta}` : ""}`}
      className="mb-6 flex items-center gap-4 rounded-card border border-[#e3e7e7] bg-white p-3 pl-4 shadow-card active:scale-[0.99]"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[16px] font-semibold text-text">La mia mappa</span>
        <span data-testid="mappa-puntini-citta" className="block truncate text-[13px] text-text-muted">
          {/* Terzo revisore 5/12: senza città «altrove» non dice rispetto a dove. */}
          {mappa.citta ?? "I tuoi posti"}
          {fuori > 0 ? (mappa.citta ? ` · +${fuori} altrove` : ` · +${fuori} in altre zone`) : ""}
        </span>
        {/* Solo la legenda: i numeri sono già nella riga sotto il nome (niente doppioni). */}
        <span className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-[#33373d]">
          {provati > 0 && (
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-accent" />
              Provati
            </span>
          )}
          {daProvare > 0 && (
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full border-2 border-brand bg-white" />
              Da provare
            </span>
          )}
        </span>
        <span className="mt-3 inline-flex items-center gap-0.5 text-[13px] font-medium text-brand">
          Apri la mappa <ChevronRight size={14} aria-hidden />
        </span>
      </span>
      <svg aria-hidden width={L} height={L} viewBox={`0 0 ${L} ${L}`} className="shrink-0 rounded-[14px] bg-[#eef3f3]" data-testid="mappa-puntini-svg">
        {[1, 2, 3].map((i) => (
          <g key={i} stroke="#dbe4e4" strokeWidth={1}>
            <line x1={(L * i) / 4} y1={0} x2={(L * i) / 4} y2={L} />
            <line x1={0} y1={(L * i) / 4} x2={L} y2={(L * i) / 4} />
          </g>
        ))}
        {mappa.punti.map((p, i) => (
          <circle
            key={i}
            data-visitato={p.visited ? "1" : "0"}
            cx={p.x * L}
            cy={p.y * L}
            r={p.visited ? 5.5 : 4.5}
            fill={p.visited ? "#ff6b4a" : "#ffffff"}
            stroke="#1a3c40"
            strokeWidth={p.visited ? 1.5 : 2}
          />
        ))}
      </svg>
    </Link>
  );
}

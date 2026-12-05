import { ImageResponse } from "next/og";
import { fonts } from "@/lib/og-fonts";
import { puntiMappa } from "@/lib/punti-mappa";
import { cityFromAddress } from "@/lib/city";
import { mapSpots } from "@/lib/social-view";
import type { PublicSaved } from "@/lib/social";

// Anteprime dei link della "mia mappa" e delle raccolte (5/12): a sinistra chi e quanto, a destra la forma della
// mappa a puntini (corallo = provati, bianco = da provare). Niente Mapbox, niente foto Google.
export const OG_SIZE = { width: 1200, height: 630 };
const TEAL = "#1a3c40";
const CORAL = "#ff6b4a";
const W = 440; // lato della mappa a puntini

export const clip = (t: string, max: number) => (t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t);
export const elenco = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`);

function Marchio() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ width: 22, height: 22, borderRadius: 999, background: CORAL }} />
      <div style={{ fontSize: 36, fontWeight: 700 }}>Mapetite</div>
    </div>
  );
}

async function opzioni() {
  const loaded = await fonts();
  return { opts: { ...OG_SIZE, fonts: loaded.length ? loaded : undefined }, font: loaded.length ? "Poppins" : undefined };
}

/** Card generica: profilo privato, inesistente o raccolta vuota (mai un errore, mai dati di chi non ha scelto). */
export async function immagineGenerica(): Promise<ImageResponse> {
  const { opts, font } = await opzioni();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 88px", background: TEAL, color: "white", fontFamily: font }}>
        <Marchio />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 80, fontWeight: 700, lineHeight: 1.05, letterSpacing: -1 }}>La mappa del gusto</div>
          <div style={{ marginTop: 20, fontSize: 34, color: "rgba(255,255,255,0.75)" }}>I locali giusti per te, non quelli di tutti.</div>
        </div>
      </div>
    ),
    opts,
  );
}

export async function immagineMappa({
  iniziale,
  sopra,
  titolo,
  sotto,
  numeri,
  riga,
  invito,
  posti,
}: {
  iniziale: string;
  sopra: string; // "La mappa di" / "La raccolta di Giulia"
  titolo: string;
  sotto: (citta: string | null) => string; // "@giulia.rm · Roma"
  numeri: string;
  riga: string | null;
  invito: string;
  posti: readonly PublicSaved[];
}): Promise<ImageResponse> {
  const { opts, font } = await opzioni();
  const citta = new Map(posti.map((p) => [p.place_id, cityFromAddress(p.address)]));
  const spots = mapSpots([...posti]);
  const mappa = puntiMappa(spots, spots.map((s) => citta.get(s.id) ?? null));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", padding: "64px 72px", background: TEAL, color: "white", gap: 56, fontFamily: font }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <Marchio />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <div style={{ width: 76, height: 76, flexShrink: 0, borderRadius: 999, background: CORAL, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 700 }}>
                {iniziale}
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ fontSize: 26, color: "rgba(255,255,255,0.7)" }}>{clip(sopra, 34)}</div>
                <div style={{ fontSize: titolo.length > 16 ? 48 : 60, fontWeight: 700, lineHeight: 1.05, letterSpacing: -1 }}>{clip(titolo, 24)}</div>
              </div>
            </div>
            <div style={{ marginTop: 18, fontSize: 28, color: "rgba(255,255,255,0.7)" }}>{sotto(mappa?.citta ?? null)}</div>
            {numeri && <div style={{ marginTop: 34, fontSize: 40, fontWeight: 700 }}>{numeri}</div>}
            {riga && <div style={{ marginTop: 10, fontSize: 30, color: "rgba(255,255,255,0.85)" }}>{clip(riga, 52)}</div>}
          </div>
          <div style={{ display: "flex", alignItems: "center", alignSelf: "flex-start", background: CORAL, borderRadius: 999, padding: "14px 28px", fontSize: 28, fontWeight: 700 }}>
            {invito}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ position: "relative", display: "flex", width: W, height: W, borderRadius: 36, background: "rgba(255,255,255,0.07)", border: "2px solid rgba(255,255,255,0.12)", overflow: "hidden" }}>
            {[1, 2, 3].map((i) => (
              <div key={`v${i}`} style={{ position: "absolute", left: (W * i) / 4, top: 0, width: 1, height: W, background: "rgba(255,255,255,0.08)" }} />
            ))}
            {[1, 2, 3].map((i) => (
              <div key={`h${i}`} style={{ position: "absolute", top: (W * i) / 4, left: 0, height: 1, width: W, background: "rgba(255,255,255,0.08)" }} />
            ))}
            {mappa ? (
              mappa.punti.map((p, i) => {
                const d = p.visited ? 26 : 20;
                return (
                  <div
                    key={i}
                    style={{ position: "absolute", left: p.x * W - d / 2, top: p.y * W - d / 2, width: d, height: d, borderRadius: 999, background: p.visited ? CORAL : "rgba(255,255,255,0.9)", border: `4px solid ${TEAL}` }}
                  />
                );
              })
            ) : (
              <div style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "center", padding: "0 48px", textAlign: "center", fontSize: 26, background: TEAL, color: "rgba(255,255,255,0.6)" }}>La mappa si sta riempiendo</div>
            )}
          </div>
          {mappa && (
            <div style={{ display: "flex", gap: 28, marginTop: 18, fontSize: 22, color: "rgba(255,255,255,0.7)" }}>
              {mappa.punti.some((p) => p.visited) && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 16, height: 16, borderRadius: 999, background: CORAL }} />
                  Provati
                </div>
              )}
              {mappa.punti.some((p) => !p.visited) && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 16, height: 16, borderRadius: 999, background: "rgba(255,255,255,0.9)" }} />
                  Da provare
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    ),
    opts,
  );
}

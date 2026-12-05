import { ImageResponse } from "next/og";
import { MAX_POSTI_PROFILO, loadProfilePage } from "@/lib/social";
import { personInitial, personName } from "@/lib/handle";
import { contaStati, mapSpots, plural, topTypes } from "@/lib/social-view";
import { categoryLabel } from "@/lib/category-label";
import { tipoPlurale } from "@/lib/scaffali-salvati";
import { cityFromAddress } from "@/lib/city";
import { puntiMappa } from "./punti-mappa";
import { fonts } from "@/lib/og-fonts";

// Anteprima del link della "mia mappa" (WhatsApp, Telegram, iMessage), 5/12: chi riceve il link vede subito
// di chi è, quanti posti ha provato, che tipi di posti ama e la forma della sua mappa (puntini, niente Mapbox,
// niente foto Google, nessun nome di locale). Solo per i profili pubblici: un profilo privato ha la card generica.
export const alt = "La mappa del gusto di una persona su Mapetite";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TEAL = "#1a3c40";
const CORAL = "#ff6b4a";

const elenco = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`);
const clip = (t: string, max: number) => (t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t);

function Marchio() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ width: 22, height: 22, borderRadius: 999, background: CORAL }} />
      <div style={{ fontSize: 36, fontWeight: 700 }}>Mapetite</div>
    </div>
  );
}

export default async function Image({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const [data, loaded] = await Promise.all([loadProfilePage(handle), fonts()]);
  const opts = { ...size, fonts: loaded.length ? loaded : undefined };
  const font = loaded.length ? "Poppins" : undefined;

  if (data.stato !== "ok") {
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

  const { profile, places } = data;
  const name = personName(profile);
  const conti = contaStati(places, profile, MAX_POSTI_PROFILO);
  const tipi = topTypes(places, (c) => categoryLabel(c), 3).map((t) => tipoPlurale(t.tipo).toLowerCase());
  const citta1 = new Map(places.map((p) => [p.place_id, cityFromAddress(p.address)]));
  const spots = mapSpots(places);
  const mappa = puntiMappa(spots, spots.map((s) => citta1.get(s.id) ?? null));
  const citta = mappa?.citta ?? profile.city;
  const numeri = [conti.provati > 0 ? plural(conti.provati, "provato", "provati") : null, conti.daProvare > 0 ? plural(conti.daProvare, "da provare", "da provare") : null].filter(Boolean).join(" · ");
  const W = 440; // lato della mappa a puntini

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", padding: "64px 72px", background: TEAL, color: "white", gap: 56, fontFamily: font }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <Marchio />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <div style={{ width: 76, height: 76, borderRadius: 999, background: CORAL, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 700 }}>
                {personInitial(profile)}
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ fontSize: 26, color: "rgba(255,255,255,0.7)" }}>La mappa di</div>
                <div style={{ fontSize: name.length > 16 ? 48 : 60, fontWeight: 700, lineHeight: 1.05, letterSpacing: -1 }}>{clip(name, 24)}</div>
              </div>
            </div>
            <div style={{ marginTop: 18, fontSize: 28, color: "rgba(255,255,255,0.7)" }}>
              {`@${profile.handle}${citta ? ` · ${citta}` : ""}`}
            </div>
            {numeri && <div style={{ marginTop: 34, fontSize: 40, fontWeight: 700 }}>{numeri}</div>}
            {tipi.length > 0 && <div style={{ marginTop: 10, fontSize: 30, color: "rgba(255,255,255,0.85)" }}>{clip(`Soprattutto ${elenco(tipi)}`, 52)}</div>}
          </div>
          <div style={{ display: "flex", alignItems: "center", alignSelf: "flex-start", gap: 10, background: CORAL, borderRadius: 999, padding: "14px 28px", fontSize: 28, fontWeight: 700 }}>
            Guarda dove mangia →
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
                    style={{
                      position: "absolute",
                      left: p.x * W - d / 2,
                      top: p.y * W - d / 2,
                      width: d,
                      height: d,
                      borderRadius: 999,
                      background: p.visited ? CORAL : "rgba(255,255,255,0.9)",
                      border: `4px solid ${TEAL}`,
                    }}
                  />
                );
              })
            ) : (
              <div style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "center", fontSize: 30, color: "rgba(255,255,255,0.6)" }}>La mappa si sta riempiendo</div>
            )}
          </div>
          {mappa && (
            <div style={{ display: "flex", gap: 28, marginTop: 18, fontSize: 22, color: "rgba(255,255,255,0.7)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 16, height: 16, borderRadius: 999, background: CORAL }} />
                Provati
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 16, height: 16, borderRadius: 999, background: "rgba(255,255,255,0.9)" }} />
                Da provare
              </div>
            </div>
          )}
        </div>
      </div>
    ),
    opts,
  );
}

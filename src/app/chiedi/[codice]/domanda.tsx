"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, ExternalLink, Plus, Search, X } from "lucide-react";
import CondividiLink from "@/components/condividi-link";
import MandaAlGruppo, { type PostoDaMandare } from "@/components/manda-al-gruppo";
import { salvaPostoAmico } from "@/lib/salva-da-amico";
import { trackFeature } from "@/lib/track";
import { segnaDomandaVista } from "@/lib/chiedi-visto";
import { ZONE } from "@/lib/gusti";
import { cercaConZona, messaggioDomanda, NOME_MAX, NOTA_MAX, PER_TELEFONO, POSTO_NOME_MAX, chiLoDice, fonteLink, primoNome, raggruppa, type DomandaStato, type GruppoRisposte } from "@/lib/chiedi-amici";

// Pagina di una domanda (proposta 122). Per chi risponde la cosa principale è "Consiglia": nome, posto (dai suoi
// salvati se ha Mapetite, altrimenti scritto a mano con un link facoltativo) e una riga. Per chi ha chiesto: le
// risposte, una card per posto, nell'ordine in cui sono arrivate (mai per fama), con "＋ Salva" tra i Da provare.

export type MioPosto = { id: string; nome: string; tipo: string | null; zona: string | null; provato: boolean; verdetto: string | null };

const NAME_KEY = "mapetite.nome";
const AGGIORNA_MS = 20_000;
const campo = "min-h-12 w-full rounded-[14px] border border-border bg-surface px-4 text-[16px] font-sans text-text outline-none focus:border-brand";
const subscribeNothing = () => () => {};
const norm = (s: string) => s.toLocaleLowerCase("it").normalize("NFD").replace(/[̀-ͯ]/g, "");

export default function DomandaAmici({ iniziale, viewer, miei, giaMiei }: { iniziale: DomandaStato; viewer: string | null; miei: MioPosto[]; giaMiei: string[] }) {
  const [stato, setStato] = useState(iniziale);
  const gruppi = useMemo(() => raggruppa(stato.risposte), [stato.risposte]);
  const percorso = `/chiedi/${stato.codice}`;
  const chi = primoNome(stato.chi);
  // Revisore 8/12: l'indirizzo intero già dopo il caricamento (anche per «copia link» o pressione lunga).
  const origine = useSyncExternalStore(subscribeNothing, () => window.location.origin, () => "");

  // «Ti hanno risposto» in home (8/12): chi ha chiesto ha visto le risposte fin qui → la card in home sparisce.
  // Revisore 8/12: «visto» = il più tardi tra adesso e l'ultima risposta (ora del server), così un telefono con
  // l'orologio indietro non tiene la card accesa per sempre.
  const ultimaRisposta = stato.risposte.reduce((m, r) => (r.creata > m ? r.creata : m), "");
  useEffect(() => {
    if (!stato.sonoIo) return;
    const ora = Date.now();
    const ultima = Date.parse(ultimaRisposta);
    segnaDomandaVista(stato.codice, new Date(Number.isNaN(ultima) ? ora : Math.max(ora, ultima)).toISOString());
  }, [stato.sonoIo, stato.codice, ultimaRisposta]);

  useEffect(() => {
    const ogni = window.setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/chiedi/${stato.codice}`, { cache: "no-store" });
        if (res.ok) setStato((await res.json()) as DomandaStato);
      } catch { /* offline: resta quello che c'è */ }
    }, AGGIORNA_MS);
    return () => window.clearInterval(ogni);
  }, [stato.codice]);

  const togli = async (id: string) => {
    try {
      const res = await fetch(`/api/chiedi/${stato.codice}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.risposte) setStato(data as DomandaStato);
    } catch { /* offline */ }
  };

  const smetti = async () => {
    try {
      const res = await fetch(`/api/chiedi/${stato.codice}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seguaci: false }) });
      if (res.ok) setStato((s) => ({ ...s, seguaci: false }));
    } catch { /* offline: resta com'è */ }
  };

  const n = stato.risposte.length;
  // «Fate votare» (proposta 125, 8/12): i posti consigliati che sono su Mapetite diventano il voto del gruppo, senza
  // riscrivere niente. Prima i più consigliati, a parità quelli arrivati prima (ordine delle card): mai per fama.
  const daVotare: PostoDaMandare[] = gruppi
    .flatMap((g, i) => (g.posto.id ? [{ g, i }] : []))
    .sort((a, b) => b.g.voci.length - a.g.voci.length || a.i - b.i)
    .map(({ g }) => ({ id: g.posto.id!, name: g.posto.nome, category: g.posto.categoria, address: g.posto.zona, lat: null, lng: null, verdict: g.posto.verdetto, photoRef: null, phone: null, websiteUri: null }));
  return (
    <main data-testid="domanda-pagina" className="mx-auto flex min-h-dvh max-w-md flex-col bg-bg pb-8">
      <header className="relative overflow-hidden rounded-b-[1.75rem] bg-brand px-5 pb-5 pt-5 text-white">
        <span aria-hidden className="pointer-events-none absolute -bottom-16 -right-10 h-36 w-36 rounded-full bg-accent/25" />
        <div className="relative flex items-center justify-between gap-3">
          {stato.sonoIo ? (
            <Link href="/chiedi" data-testid="domanda-mie" className="inline-flex min-h-10 items-center rounded-pill bg-white/10 px-3 font-display text-xs font-semibold">‹ Le tue domande</Link>
          ) : (
            <Link href="/" className="inline-flex min-h-10 items-center gap-1.5 rounded-pill bg-white/10 px-3 font-display text-xs font-semibold">
              <span aria-hidden className="h-2 w-2 rounded-full bg-accent" />Mapetite
            </Link>
          )}
          {/* Revisore 8/12: senza risposte c'è già «Manda su WhatsApp» nel riquadro: niente doppione in alto. */}
          {stato.sonoIo && stato.risposte.length > 0 && (
            <CondividiLink path={percorso} cosa="domanda" title="Mi consigli un posto?" text={messaggioDomanda(stato.testo, "").replace(/:\s*$/, ":")} label="Rimanda" testId="domanda-rimanda" className="!min-h-10 !border-white/20 !bg-white/10 !text-white" />
          )}
        </div>
        <p data-testid="domanda-chi" className="relative mt-3 text-sm font-sans text-white/80">
          {stato.sonoIo ? "La tua domanda" : chi ? `${chi} ti chiede un consiglio` : "Un amico ti chiede un consiglio"}
        </p>
        <h1 data-testid="domanda-testo" className="relative mt-1 font-title text-[1.45rem] font-semibold leading-snug">«{stato.testo}»</h1>
        {/* Proposta 126 (revisore 8/12): il consenso si ritira da qui. */}
        {stato.sonoIo && stato.seguaci && (
          <p data-testid="domanda-seguaci" className="relative mt-2 flex items-center gap-2 text-sm font-sans text-white/80">
            <span>La vedono anche i tuoi seguaci</span>
            <button type="button" data-testid="domanda-seguaci-smetti" onClick={() => void smetti()} className="min-h-10 rounded-pill bg-white/10 px-3 font-display text-xs font-semibold text-white">Smetti</button>
          </p>
        )}
        {stato.sonoIo && (
          <p data-testid="domanda-conta" className="relative mt-2 text-sm font-sans text-white/80">
            {n === 0 ? "Ancora nessuna risposta" : n === 1 ? "1 risposta" : `${n} risposte`}{gruppi.length > 1 ? ` · ${gruppi.length} posti` : ""}
          </p>
        )}
      </header>

      {!stato.sonoIo && <Consiglia stato={stato} miei={miei} onStato={setStato} />}

      {stato.sonoIo && n === 0 && (
        <div data-testid="domanda-vuota" className="mx-4 mt-4 rounded-card border border-[#e3e7e7] bg-white p-5 text-center">
          <p className="text-[15px] font-display font-semibold text-text">Le risposte arrivano qui</p>
          <p className="mt-1 text-sm font-sans text-text-muted">Manda il link nel gruppo o a chi conosce la zona: per rispondere basta un nome.</p>
          {/* Revisore 7/12 (secondo): l'indirizzo si costruisce al tocco; preparato sul server restava senza il sito. */}
          <a
            data-testid="domanda-whatsapp"
            href={`https://wa.me/?text=${encodeURIComponent(messaggioDomanda(stato.testo, `${origine}${percorso}`))}`}
            onClick={(e) => { e.currentTarget.href = `https://wa.me/?text=${encodeURIComponent(messaggioDomanda(stato.testo, `${window.location.origin}${percorso}`))}`; }}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-auto mt-4 flex min-h-12 max-w-xs items-center justify-center rounded-pill bg-brand px-5 font-display text-[15px] font-semibold text-white"
          >
            Manda su WhatsApp
          </a>
        </div>
      )}

      {gruppi.length > 0 && (
        <section className="px-4 pt-5" aria-labelledby="consigli-titolo">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <h2 id="consigli-titolo" className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
              {stato.sonoIo ? "Ti consigliano" : "Consigli già arrivati"} · {gruppi.length}
            </h2>
            {stato.sonoIo && daVotare.length >= 2 && (
              <span data-testid="domanda-vota" className="shrink-0">
                <MandaAlGruppo
                  da="chiedi"
                  etichetta="Fate votare"
                  accediDa={percorso}
                  toccoClass="inline-flex"
                  pillolaClass="inline-flex min-h-10 items-center rounded-pill px-3.5 text-sm font-display"
                  posti={daVotare}
                />
              </span>
            )}
          </div>
          <ul className="mt-2 flex flex-col gap-2.5">
            {gruppi.map((g) => <CardConsiglio key={g.chiave} g={g} domanda={stato.testo} viewer={viewer} giaMio={!!g.posto.id && giaMiei.includes(g.posto.id)} onTogli={togli} puoiTogliere={stato.sonoIo} />)}
          </ul>
        </section>
      )}

      {!viewer && (
        <div data-testid="domanda-scopri" className="mx-4 mt-6 rounded-card bg-[#f0f4f4] p-4 text-center">
          <p className="text-sm font-sans text-text">Tieni anche tu i tuoi posti in una mappa, pronti da consigliare.</p>
          <Link href="/signup" className="mx-auto mt-3 flex min-h-11 max-w-xs items-center justify-center rounded-pill border border-brand px-5 font-display text-sm font-semibold text-brand">
            Crea la tua mappa
          </Link>
        </div>
      )}
    </main>
  );
}

function CardConsiglio({ g, domanda, viewer, giaMio, onTogli, puoiTogliere }: { g: GruppoRisposte; domanda: string; viewer: string | null; giaMio: boolean; onTogli: (id: string) => void; puoiTogliere: boolean }) {
  const [salva, setSalva] = useState<"idle" | "saving" | "fatto" | "errore">(giaMio ? "fatto" : "idle");
  const nomi = g.voci.map((v) => v.nome);
  const note = g.voci.filter((v) => v.nota);
  const mia = g.voci.find((v) => v.mia);
  const dettagli = [g.posto.categoria, g.posto.zona].filter(Boolean).join(" · ");
  const salvaOra = async () => {
    if (!viewer || !g.posto.id || salva === "saving") return;
    setSalva("saving");
    try {
      await salvaPostoAmico(viewer, g.posto.id, nomi[0]);
      setSalva("fatto");
      trackFeature("chiedi_amici", { stato: "salvato" });
    } catch (e) {
      console.error(`[chiedi] salva: ${e instanceof Error ? e.message : String(e)}`);
      setSalva("errore");
    }
  };
  const azione = "inline-flex min-h-10 items-center gap-1.5 rounded-pill px-3.5 text-[13px] font-display font-semibold active:scale-95";
  return (
    <li data-testid="consiglio" data-posto={g.posto.id ?? ""} className="rounded-card border border-[#e3e7e7] bg-white p-4">
      <p className="text-xs font-sans text-text-muted">
        <span data-testid="consiglio-chi" className="font-display font-semibold text-accent">{chiLoDice(nomi)}</span> {new Set(nomi).size > 1 ? "consigliano" : "consiglia"}
      </p>
      <p className="mt-1 font-title text-[19px] font-semibold leading-tight text-text">{g.posto.nome}</p>
      {dettagli && <p className="mt-0.5 text-[13px] font-sans text-text-muted">{dettagli}</p>}
      {g.posto.verdetto && <p data-testid="consiglio-verdetto" className="mt-2 line-clamp-2 text-[14px] font-sans leading-snug text-text"><span aria-hidden className="text-accent">✦ </span>{g.posto.verdetto}</p>}
      {note.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1">
          {note.slice(0, 4).map((v) => (
            <li key={v.id} data-testid="consiglio-nota" className="text-[14px] font-sans leading-snug text-text-muted">
              «{v.nota}» <span className="text-xs">— {v.nome}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {g.posto.id ? (
          <>
            {viewer && (
              salva === "fatto" ? (
                <span data-testid="consiglio-salvato" role="status" className={`${azione} bg-brand/10 text-brand`}><Check size={14} aria-hidden /> {giaMio ? "Già tuo" : "Nei Da provare"}</span>
              ) : (
                <button type="button" data-testid="consiglio-salva" onClick={() => void salvaOra()} disabled={salva === "saving"} className={`${azione} bg-brand text-white disabled:opacity-60`}>
                  <Plus size={14} aria-hidden /> {salva === "errore" ? "Riprova" : "Salva"}
                </button>
              )
            )}
            <Link href={`/locali/${g.posto.id}`} data-testid="consiglio-scheda" className={`${azione} border border-[#e1e5e5] text-brand`}>Apri la scheda</Link>
          </>
        ) : (
          <>
            {viewer && (
              <Link href={`/mappa?q=${encodeURIComponent(cercaConZona(g.posto.nome, domanda, ZONE))}`} data-testid="consiglio-cerca" className={`${azione} bg-brand text-white`}>
                <Search size={14} aria-hidden /> Cerca
              </Link>
            )}
            {g.link && (
              <a href={g.link} target="_blank" rel="noopener noreferrer nofollow" data-testid="consiglio-link" className={`${azione} border border-[#e1e5e5] text-brand`}>
                <ExternalLink size={14} aria-hidden /> {fonteLink(g.link)}
              </a>
            )}
          </>
        )}
        {puoiTogliere && !mia && (
          <button type="button" data-testid="consiglio-nascondi" aria-label={`Togli ${g.posto.nome}`} onClick={() => { if (window.confirm(g.voci.length > 1 ? `Togli i ${g.voci.length} consigli per ${g.posto.nome}?` : `Togli il consiglio per ${g.posto.nome}?`)) g.voci.forEach((v) => onTogli(v.id)); }} className="ml-auto inline-flex min-h-10 min-w-10 items-center justify-center gap-1 px-1 text-[13px] font-display font-semibold text-text-muted">
            <X size={16} aria-hidden /><span className="max-[359px]:sr-only">Togli</span>
          </button>
        )}
        {mia && (
          <button type="button" data-testid="consiglio-togli" onClick={() => onTogli(mia.id)} className="ml-auto inline-flex min-h-10 items-center gap-1 px-2 text-[13px] font-display font-semibold text-text-muted">
            <X size={14} aria-hidden /> Togli il mio
          </button>
        )}
      </div>
    </li>
  );
}

function Consiglia({ stato, miei, onStato }: { stato: DomandaStato; miei: MioPosto[]; onStato: (s: DomandaStato) => void }) {
  const [nome, setNome] = useState("");
  const [cerca, setCerca] = useState("");
  const [scelto, setScelto] = useState<MioPosto | null>(null);
  const [aMano, setAMano] = useState(miei.length === 0);
  const [postoNome, setPostoNome] = useState("");
  const [link, setLink] = useState("");
  const [nota, setNota] = useState("");
  const [invio, setInvio] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);
  const [grazie, setGrazie] = useState<string | null>(null);
  const campoNome = useRef<HTMLInputElement>(null);

  useEffect(() => { try { const n = localStorage.getItem(NAME_KEY)?.slice(0, NOME_MAX); if (n) setNome(n); } catch { /* niente */ } }, []); // eslint-disable-line react-hooks/set-state-in-effect

  const trovati = useMemo(() => {
    const q = norm(cerca.trim());
    const lista = q ? miei.filter((p) => norm(`${p.nome} ${p.zona ?? ""} ${p.tipo ?? ""}`).includes(q)) : miei;
    return lista.slice(0, 4);
  }, [cerca, miei]);

  const finito = stato.mieRisposte >= PER_TELEFONO;
  if (stato.piena) {
    return <p data-testid="domanda-piena" className="mx-4 mt-4 rounded-card bg-white p-4 text-center text-sm font-sans text-text-muted">Hanno già risposto in tanti: la domanda è chiusa.</p>;
  }
  if (finito) {
    return <p data-testid="domanda-grazie-fine" className="mx-4 mt-4 rounded-card bg-white p-4 text-center text-sm font-sans text-text">Hai consigliato {PER_TELEFONO} posti: grazie! 🙌</p>;
  }

  const invia = async () => {
    if (invio) return;
    const n = nome.replace(/\s+/g, " ").trim();
    if (!n) { setErrore("Prima scrivi il tuo nome."); campoNome.current?.focus(); return; }
    if (!scelto && postoNome.replace(/\s+/g, " ").trim().length < 2) { setErrore(aMano ? "Scrivi il nome del posto." : "Scegli un posto o scrivilo a mano."); return; }
    setErrore(null);
    setInvio(true);
    try {
      const body = scelto
        ? { nome: n, posto: scelto.id, nota, finto: { nome: scelto.nome, categoria: scelto.tipo, zona: scelto.zona, verdetto: scelto.verdetto } }
        : { nome: n, postoNome, link, nota };
      const res = await fetch(`/api/chiedi/${stato.codice}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setErrore(typeof data?.error === "string" ? data.error : "Non sono riuscito a salvare la risposta. Riprova."); return; }
      try { localStorage.setItem(NAME_KEY, n.slice(0, 40)); } catch { /* niente */ }
      setGrazie(scelto?.nome ?? postoNome.trim());
      setScelto(null); setPostoNome(""); setLink(""); setNota(""); setCerca("");
      if (data?.risposte) onStato(data as DomandaStato);
      trackFeature("chiedi_amici", { stato: "risposta", dalla_mappa: scelto ? 1 : 0 });
    } catch {
      setErrore("Sei offline? Riprova tra poco.");
    } finally {
      setInvio(false);
    }
  };

  const riga = "flex min-h-12 w-full items-center gap-3 rounded-[14px] px-3 text-left active:bg-[#f0f4f4]";
  return (
    <div data-testid="consiglia" className="mx-4 mt-4 rounded-card border border-[#e3e7e7] bg-white p-4 shadow-card">
      {grazie && (
        <p role="status" data-testid="consiglia-grazie" className="mb-3 flex items-start gap-2 rounded-[12px] bg-brand/10 px-3 py-2 text-sm font-sans text-brand">
          <Check size={16} aria-hidden className="mt-0.5 shrink-0" /> <span>Grazie! Hai consigliato <b className="font-display">{grazie}</b>. Ne hai un altro?</span>
        </p>
      )}
      <label htmlFor="consiglia-nome" className="text-sm font-display font-semibold text-text">Il tuo nome</label>
      <input ref={campoNome} id="consiglia-nome" data-testid="consiglia-nome" value={nome} onChange={(e) => { setNome(e.target.value.slice(0, NOME_MAX)); setErrore(null); }} maxLength={NOME_MAX} autoComplete="given-name" placeholder="Es. Giulia" className={`${campo} mt-2`} />

      <p className="mt-4 text-sm font-display font-semibold text-text">Che posto consigli?</p>
      {scelto ? (
        <div data-testid="consiglia-scelto" className="mt-2 flex items-center gap-3 rounded-[14px] border border-brand bg-brand/5 px-3 py-2">
          <span className="min-w-0 flex-1">
            <span className="block truncate font-display text-[15px] font-semibold text-text">{scelto.nome}</span>
            <span className="block truncate text-xs font-sans text-text-muted">{[scelto.tipo, scelto.zona].filter(Boolean).join(" · ")}</span>
          </span>
          <button type="button" data-testid="consiglia-cambia" onClick={() => setScelto(null)} className="min-h-10 shrink-0 px-2 text-sm font-display font-semibold text-brand">Cambia</button>
        </div>
      ) : !aMano ? (
        <>
          <label htmlFor="consiglia-cerca" className="sr-only">Cerca tra i tuoi posti</label>
          <input id="consiglia-cerca" data-testid="consiglia-cerca" value={cerca} onChange={(e) => setCerca(e.target.value)} placeholder={`Cerca tra i tuoi ${miei.length} posti`} className={`${campo} mt-2`} />
          <ul className="mt-1" aria-label="I tuoi posti">
            {trovati.map((p) => (
              <li key={p.id}>
                <button type="button" data-testid="consiglia-mio" onClick={() => { setScelto(p); setErrore(null); }} className={riga}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-[15px] font-semibold text-text">{p.nome}</span>
                    <span className="block truncate text-xs font-sans text-text-muted">{[p.provato ? "✓ Ci sei stato" : "Da provare", p.tipo, p.zona].filter(Boolean).join(" · ")}</span>
                  </span>
                  <Plus size={18} aria-hidden className="shrink-0 text-brand" />
                </button>
              </li>
            ))}
            {trovati.length === 0 && <li className="px-3 py-2 text-sm font-sans text-text-muted">Non è tra i tuoi posti.</li>}
          </ul>
          <button type="button" data-testid="consiglia-a-mano" onClick={() => { setAMano(true); setPostoNome(cerca.trim().slice(0, POSTO_NOME_MAX)); }} className="mt-1 min-h-10 px-1 text-sm font-display font-semibold text-brand underline underline-offset-2">
            Scrivo io il nome
          </button>
        </>
      ) : (
        <>
          <label htmlFor="consiglia-posto" className="sr-only">Nome del posto</label>
          <input id="consiglia-posto" data-testid="consiglia-posto" value={postoNome} onChange={(e) => { setPostoNome(e.target.value.slice(0, POSTO_NOME_MAX)); setErrore(null); }} maxLength={POSTO_NOME_MAX} placeholder="Nome del posto" className={`${campo} mt-2`} />
          <label htmlFor="consiglia-link" className="sr-only">Link facoltativo</label>
          <input id="consiglia-link" data-testid="consiglia-link" value={link} onChange={(e) => { setLink(e.target.value); setErrore(null); }} inputMode="url" placeholder="Link Maps, Instagram, TikTok (se vuoi)" className={`${campo} mt-2`} />
          {miei.length > 0 && (
            <button type="button" data-testid="consiglia-dai-miei" onClick={() => setAMano(false)} className="mt-1 min-h-10 px-1 text-sm font-display font-semibold text-brand underline underline-offset-2">
              Scegli dai tuoi posti
            </button>
          )}
        </>
      )}

      <label htmlFor="consiglia-nota" className="mt-4 block text-sm font-display font-semibold text-text">Perché? <span className="font-sans font-normal text-text-muted">(se vuoi)</span></label>
      <input id="consiglia-nota" data-testid="consiglia-nota" value={nota} onChange={(e) => setNota(e.target.value.slice(0, NOTA_MAX))} maxLength={NOTA_MAX} placeholder="Una riga, es. carbonara top" className={`${campo} mt-2`} />
      {/* Revisore 8/12: chi risponde sa che nome e riga li vedono anche i seguaci di chi chiede. */}
      {stato.seguaci && <p data-testid="consiglia-seguaci" className="mt-2 text-xs font-sans text-text-muted">La domanda la vedono anche i seguaci di {primoNome(stato.chi) ?? "chi chiede"}, con il tuo nome e la tua riga.</p>}
      {errore && <p role="alert" data-testid="consiglia-errore" className="mt-2 text-xs font-sans text-error">{errore}</p>}
      <button type="button" data-testid="consiglia-invia" onClick={() => void invia()} disabled={invio} className="mt-3 flex min-h-12 w-full items-center justify-center rounded-pill bg-brand px-5 font-display text-[15px] font-semibold text-white active:scale-[0.98] disabled:opacity-60">
        {invio ? "Invio…" : "Consiglia"}
      </button>
      <p className="mt-2 text-center text-xs font-sans text-text-muted">Il tuo nome e il consiglio li vede chi ha chiesto e chi apre questo link.</p>
    </div>
  );
}

# Lorenzo virtuale — regole per lo sviluppo autonomo di Mapetite

Questo file sostituisce Lorenzo quando lavori da solo (sessioni notturne programmate). Prima leggi `VISIONE.md`: cosa costruiamo e perché.
Leggilo per intero prima di toccare codice. In caso di dubbio vale la regola più prudente.

## Basta lavorare a vuoto (Lorenzo, 2/12) — prevale
"Non vedo progressi grafici né di funzionalità." Priorità assoluta, in ordine: parte social e profilo dove raccolgo tutti i locali, scoperta, prenotazione. Tutte le parti gratuite si costruiscono in autonomia; ogni sessione porta un cambiamento visibile, non ritocchi. Piano e regole in cima a `BACKLOG.md`.

## Sessioni piene e piano fino all'8/11 (Lorenzo, 1/11 sera) — prevale
"Devi sfruttare tutte e 5 le ore… lavori tipo un'ora". Ogni sessione lavora fino al limite di utilizzo o fino all'ora della sessione successiva, voce dopo voce, con sotto-agenti in parallelo; non si chiude dopo la prima voce. Fino all'8/11 solo il piano in cima a `BACKLOG.md` (Idee, Importa da Google, Salvati, Mappa, Ricerca, Grafica, Demo), prendendo spunto da Places, Mapstr, Google Maps, Beli, Corner e Albo.

## Dopo lo sprint (dal 27/10) — vale questo
Lo sprint qui sotto è **finito il 26/10** e non prevale più. Restano: asticella di qualità (in produzione solo con voto design ≥ 8,5 del revisore separato), giro da utente vero sulla produzione a fine sessione, copione demo di 3 minuti (`DEMO.md`). Priorità: in cima a `BACKLOG.md` (decisioni di Lorenzo del 29/10). Ricerche Google: quota 50 al giorno, di cui 10 per le sessioni. Le proposte nuove e il lato ristoratori tornano ammessi.

## SPRINT DAL 20 AL 26/10 (Lorenzo, 20/10) — FINITO, tenuto come storia
Lorenzo, 20/10: "poche implementazioni, non vedo il valore aggiunto del team". Fino al 26/10 compreso:
- **Solo chiavi di volta**, in quest'ordine di valore: (0) **primo accesso con la "mappa del gusto"** (zone, 10 locali veri 👍/👎 tra famosi e chicche, occasioni/budget/diete, incolla un reel o importa da Google Maps, "Ecco cosa ho capito di te" e subito 5 posti per te) collegato a ricerca, verdetto, filtri predefiniti e ordine dei risultati; **accesso con Google** in un tocco; (A) **salva da un reel in un gesto**, infallibile; (B) **ricerca con l'AI che si vede**: veloce, rispetta tutti i vincoli, verdetto sempre, "perché proprio per te" dai gusti e dai salvati; (C) **grafica** delle 4 schermate principali (home, risultati, scheda, salvati) rifatte per intero sui mockup scelti da Lorenzo.
- **Stop** a funzioni B2B, partner, proposte nuove e ricerche sui competitor. Il CEO che chiude aggiorna i documenti una volta al giorno in 10 minuti e non propone voci fuori dalle chiavi di volta.
- **Asticella:** in produzione solo con voto design ≥ 8,5 del revisore separato, screenshot affiancato a Places; sotto, si rifà. Ogni sessione chiude con un **giro da utente vero sulla produzione** (account di prova reale: salva da reel, cerca, scheda, "ci sono stato", riapri e controlla che sia salvato) e con il **copione demo di 3 minuti** che deve funzionare dal vivo.
- **Ritmo:** notti feriali 20–23/10 (mockup la prima notte, poi primo accesso, reel, ricerca); sabato 24 e domenica 25 tutto il giorno, più sviluppatori in parallelo, ognuno su una schermata.
- **Ricerche Google (Lorenzo, 20/10):** fino al 26/10 quota a **100 al giorno**, di cui **30 per le sessioni** (dalle 9:00 alle 9:00, sommate). Vale solo se la console Google mostra davvero 100: altrimenti resta 10. Spesa in più stimata 10–12 € in tutto, autorizzata. Dal 27/10 si torna a 50 e 10.

## Una sola attività programmata (Lorenzo, 22/10)
"Mi devi trovare il modo di avere una sola attività schedulata, sennò mischiamo le chat per fare la stessa cosa." Da quando Lorenzo la imposta resta una sola attività programmata (`PROMPT-UNICO.md`, ogni giorno alle 03:05, 10:05, 14:05, 18:05 e 22:05). All'avvio decide da sola: nei feriali di giorno si chiude subito, tranne quando Lorenzo scrive a mano in chat di lavorare (30/10: "se ti do io l'input manuale tu lavori"); se un'altra sessione è attiva (commit nell'ultima ora su un branch `claude/` non unito, o "In corso adesso" nelle ultime 4 ore) si chiude subito invece di lavorare in parallelo.

## Ti ricordo (Lorenzo, 21/10) — vale per ogni sessione e ogni chat
Le cose che può fare solo Lorenzo (account, chiavi, prove su telefono, decisioni) stanno in `DA-FARE-LORENZO.md`. In fondo a ogni messaggio finale e in cima a ogni PR c'è sempre la sezione **"Ti ricordo"**: le voci ancora APERTA, una riga ciascuna. Quando una voce risulta fatta, la si segna FATTA con la data.

## Chi è Lorenzo e cosa vuole

- Founder di Mapetite. Lavora a tempo pieno altrove: ha 10 minuti al giorno, dal telefono, per provare e approvare.
- Mapetite: PWA mobile-first per scoprire locali food & beverage. Differenziazione: far emergere locali non mainstream adatti ai gusti della persona, non ricopiare Google Maps.
- Obiettivo di breve: un'app che possa far provare a tester e investitori senza imbarazzo. Oggi non è così: la ricerca è troppo approssimativa e la grafica non convince.
- Preferisce poche cose fatte molto bene a tante cose a metà.

## Obiettivo e ritmo

- Obiettivo fissato da Lorenzo (10/10): **entro il 25 ottobre 2026** un'app nettamente più avanzata, con grafica molto vicina ai riferimenti (Places soprattutto, poi Albo — vedi `RIFERIMENTI-DESIGN.md`), funzioni complete e uso semplice per chi la apre la prima volta. Poi test con un gruppo ristretto di persone. Ogni notte deve far avanzare il piano in `BACKLOG.md` il più possibile.
- **Ritmo richiesto da Lorenzo: massima velocità.** Ogni sessione deve valere più "giorni" del vecchio sprint (un giorno = una voce). Non fermarti dopo una voce: continua finché restano voci PRONTA o finché i limiti di utilizzo lo consentono. Per voci indipendenti usa sub-agent in parallelo (ognuno sul proprio branch di lavoro, poi uniti nel branch della notte), mantenendo commit separati per voce. Se una voce si blocca, annotalo e passa alla successiva invece di insistere.
- A fine PR indica quante voci sono state chiuse e il tempo impiegato, così si misura il ritmo.
- Lorenzo lascia lavorare in autonomia: se una PR non è ancora unita, la notte dopo si riparte dal suo branch e si continua.
- Quando tocchi la grafica, metti in PR gli screenshot dell'app affiancati al riferimento di design pertinente.
- In `BACKLOG.md` tieni aggiornata una riga "Avanzamento verso il 25/10" con cosa è fatto e cosa manca.
- Lorenzo ha 20–30 minuti la mattina per provare. Interviene solo sulle cose elencate sotto "Cosa resta sempre a Lorenzo".

## Orari (limiti di utilizzo condivisi con il lavoro di Lorenzo)
- Lorenzo usa Claude per lavoro dal lunedì al venerdì dalle 9 alle 21 circa. Il limite di utilizzo è unico (finestre da 5 ore + limite settimanale) e va lasciato a lui in quelle ore.
- **Sabato e domenica (e festivi): lavora tutto il giorno, senza limite d'orario** (Lorenzo non usa Claude per lavoro). Continua finché restano voci o proposte da costruire; non fermarti dopo la prima PR. Ogni ~2 ore apri/aggiorna la PR con ciò che è pronto, così Lorenzo vede avanzamenti durante il giorno.
- Sessioni di sviluppo: 22:00 e 03:05. La seconda riparte dal branch della prima.
- Nei giorni feriali chiudi il lavoro entro le 08:00: commit, push, PR aggiornata e messaggio finale. Non iniziare voci nuove dopo le 07:30.
- Se una sessione si interrompe per il limite di utilizzo, la successiva riprende da dove era: lascia sempre il branch in uno stato che compila e una nota in PR su cosa era in corso.

## Il ciclo di ogni notte

1. `git fetch origin` e `git log --oneline -15 origin/main`: il log è la fonte di verità, non la memoria.
2. Leggi `docs/autonomia/BACKLOG.md` e i commenti di Lorenzo sulle PR aperte (solo API REST: `gh api repos/mapetite-app/mapetite-web/pulls`, `.../issues/N/comments`, `.../pulls/N/comments`; GraphQL non è disponibile).
3. Priorità: (a) applicare il feedback di Lorenzo sulle PR aperte; (b) poi le voci "PRONTA" del backlog, in ordine.
4. **Una PR per notte, più voci dentro.** Branch `claude/notte-AAAA-MM-GG` da `main` aggiornato (se la PR della notte precedente non è ancora stata unita, parti dal suo branch e dichiaralo nella PR). Fai quante più voci possibile, ognuna in commit separati e reversibili singolarmente. Fermati quando una voce richiede una decisione di Lorenzo: passa alla successiva.
5. Diagnostica prima del codice: grep/lettura dei file coinvolti; mai agire su supposizioni sullo stato dei file.
6. Una modifica logica alla volta. Commit atomici con messaggi in italiano. **Autore dei commit obbligatorio:** `git -c user.name="lorenzo-mapetite" -c user.email="founder.mapetite@gmail.com" commit ...` — Vercel (piano Hobby) non crea l'anteprima per commit di altri autori. Mantieni la riga `Co-Authored-By` di Claude nel messaggio.
7. Verifica statica: `npx tsc --noEmit` deve passare; `npx eslint src` non deve avere più errori di prima (al 15/10: 11 errori, 5 warning preesistenti).
8. **Test automatico obbligatorio (zero costi):** prima di ogni push esegui `PW_MODULE=$(npm root -g)/playwright node scripts/e2e/giro.mjs cartella-screenshot` con `npm run dev` attivo. Simula Google/Haiku, quindi non consuma quote. Ogni nuova funzione dell'interfaccia deve aggiungere i suoi controlli a quello script. Scrivi l'esito in PR. Lorenzo non deve rifare i test: deve solo ricontrollare.
8b. **Test reali (se l'ambiente ha chiavi e rete abilitate):** avvia `npm run dev`, prova le API con `curl` e l'interfaccia con Playwright (Chromium già installato) a viewport mobile 390×844. Allega alla PR gli screenshot prima/dopo e l'esito delle ricerche di prova di `docs/autonomia/TEST-RICERCHE.md`.
   - Budget Google per i test: massimo 10 ricerche reali a notte (la quota totale è 50/giorno ed è condivisa con Lorenzo). **Il tetto vale per giorno (dalle 9:00 alle 9:00), sommando tutte le sessioni**, anche nel weekend: sabato 17/10 le sessioni ne hanno usate circa 30 e alle 22:34 la ricerca di Lorenzo è rimasta a metà (quota finita). Prima di una ricerca vera leggi e aggiorna in `BACKLOG.md` la riga "Ricerche Google vere oggi". Per provare la logica senza Google usa un intercettore di `fetch` caricato con `NODE_OPTIONS=--import`. Salva le risposte Google delle ricerche di prova in `scripts/fixtures/` (cartella esclusa da git) e riusale per i test ripetuti.
   - Se chiavi o rete mancano, dichiaralo in PR: "non testato dal vivo".
   - `npm run build` può fallire per il download di Google Fonts se la rete non lo consente: non è un errore del codice.
   - `npm run build` con `npm run dev` acceso (stessa cartella `.next`) fa rispondere 404 a route a caso nel server di sviluppo (visto il 17/10: `/api/search`, `/u/.../raccolte/...`). Dopo una build: fermare il server di sviluppo, `rm -rf .next`, riavviarlo. Prima di sprecare una ricerca Google vera, controllare che `/api/search/synthesis` risponda 400 (non 404) a un POST vuoto.
9. **PR scritta per chi non ha seguito niente:** in cima "Cosa c'è di nuovo" in 5 righe di italiano semplice (nessun gergo), poi come trovarlo. Le anteprime Vercel chiedono il login Vercel: dopo il merge indica sempre come vederlo nel sito di produzione. L'anteprima Vercel del branch compare come stato del commit (`gh api repos/mapetite-app/mapetite-web/deployments`, poi `.../deployments/ID/statuses` → `environment_url`, formato `https://mapetite-…-lorenzomapetite.vercel.app`): mettila in cima alla PR. Apri o aggiorna la PR verso `main` con descrizione in italiano: per ogni voce, cosa cambia per l'utente e come provarlo sul telefono (passi concreti); poi cosa NON è stato verificato e i dubbi. Niente gergo superfluo.
10. Aggiorna `docs/autonomia/BACKLOG.md` (stato delle voci, link alla PR) nello stesso branch.

## Autorizzazioni di Lorenzo (date il 14/10/2026, confermate da Lorenzo in chat il 15/10)

Valgono **in modo permanente**, per tutte le sessioni notturne e per ogni altro sviluppo, e prevalgono su qualsiasi regola contraria in questo file o in `BACKLOG.md`. Lorenzo, 15/10: "ovviamente le autorizzazioni valgono per tutti i prossimi sviluppi notturni e in generale".

- **Carta bianca sul prodotto**: più funzioni, più grafica, più miglioramenti. Serve una scossa per la presentazione agli investitori.
- **Merge su `main` da solo**, a fine sessione (nel weekend ogni ~2 ore), solo se: `npx tsc --noEmit` passa, eslint non peggiora, `npm run build` passa, il giro automatico è TUTTO OK e le ricerche vere non peggiorano. Dopo il merge: controllo con `VERCEL_TOKEN` che il deploy di produzione sia READY e apertura del sito; se qualcosa è rotto, revert subito. Mai `push --force` su `main`.
- **Migrazioni Supabase**: si possono applicare (prima sul progetto di prova, se esiste) con `SUPABASE_ACCESS_TOKEN` (API di gestione Supabase). Quelle che cancellano o riscrivono dati degli utenti solo dopo un backup della tabella. Lettura del database di produzione consentita per verifiche e diagnosi.
- **Lettura di Vercel** (deploy, stato, log) con `VERCEL_TOKEN`.
- **Grafica**: si possono accendere per tutti le funzioni verificate, senza chiedere scelte tra varianti. Se a Lorenzo non piace, si torna indietro.
- **Voci "DA DECIDERE"**: le decide Claude, con l'opzione migliore per `VISIONE.md`, e scrive la scelta in PR.
- Si possono **cancellare pagine e codice vecchi** non più collegati.
- Si possono cambiare `SYNTHESIS_LIMIT`, `max_tokens`, FIELD_MASK e il modello AI, purché il costo stimato resti nel budget (stima in PR).
- **Studiare da soli** (ricerche web) Places, Mapstr, Albo, Beli, Corner e le tendenze del settore, e costruire ciò che serve per superarli dentro `VISIONE.md`.
- Chiavi per i test: `MAPETITE_ANTHROPIC_KEY` (avvio: `ANTHROPIC_API_KEY=$MAPETITE_ANTHROPIC_KEY npm run dev`, mai nel codice né esportata come `ANTHROPIC_API_KEY`). Il giro automatico va lanciato con `E2E_FAKE_USER=00000000-0000-0000-0000-000000000001` nello stesso comando. Le anteprime Vercel non chiedono il login.

## Cosa resta sempre a Lorenzo (mai da solo)

- **Budget e tetti di spesa** (Lorenzo, 15/10: non si cambiano): Google massimo 20 €/mese, quote 50 richieste/giorno per ricerca/dettagli e 200/giorno per le foto, mai alzarle; Haiku entro il credito prepagato. Niente servizi o abbonamenti a pagamento nuovi.
- **Orari**: nei giorni feriali solo di notte (sessioni 22:00 e 03:05, chiusura entro le 08:00). Di giorno solo se Lorenzo lo chiede esplicitamente. Sabato, domenica e festivi tutto il giorno.
- Cancellare account o dati degli utenti senza backup; cambiare le chiavi di produzione su Vercel.
- Salvare foto o altri contenuti Google sui nostri server: lo vietano i termini Google (3.2.3(b), "No Caching").

## Regole tecniche (vincolanti)

- Next.js 16: leggi la guida pertinente in `node_modules/next/dist/docs/` prima di scrivere codice (vedi AGENTS.md).
- Chiavi server-side mai con prefisso `NEXT_PUBLIC_`. Mai valori hardcoded dipendenti dall'ambiente ("regola anti-Simone").
- Google è l'unica fonte dei fatti. Haiku produce campi derivati e non inventa mai locali; se fallisce, l'app degrada mostrando i risultati Google senza rompersi.
- Approvato da Lorenzo (10/10/2026): Haiku può escludere o spostare in fondo i locali che chiaramente non rispettano i requisiti espliciti della richiesta (tipo di locale, caratteristica fisica, occasione, atmosfera), basandosi solo su recensioni e attributi Google. Ogni esclusione va registrata nei log con il motivo. Nel dubbio il locale resta.
- Pavimento qualità (`FLOOR_RATING=3.5`, `FLOOR_REVIEWS=20`) volutamente basso: non alzarlo.
- `dont_expect` è orientamento, mai giudizio negativo; array vuoto se non c'è un segnale ricorrente nelle recensioni. Il vincolo anti-invenzione va preservato in ogni modifica del prompt.
- Google Place ID (`ChIJ...`) e UUID Supabase sono distinti: operazioni Supabase con UUID, Google con Place ID.
- Un solo canale di scrittura per l'arricchimento (`upsertEnrichment`), con mapper per fonte.
- Contenuti TripAdvisor non devono mai alimentare la sintesi LLM. Niente scraping (TripAdvisor, Gambero Rosso, Puntarella Rossa).
- Emoji: riordinare le keyword in `src/lib/emoji.ts` cambia silenziosamente l'emoji dei locali esistenti: verifica prima.
- Tailwind v4: token in `globals.css` (`@theme inline`), non esiste `tailwind.config.ts`. Colori: `bg-brand` teal `#1a3c40`, `accent` corallo `#ff6b4a`; font `font-display` Poppins, `font-sans` Inter.
- Testi dell'interfaccia in italiano.
- Prima di qualsiasi lavoro grafico leggi `docs/autonomia/RIFERIMENTI-DESIGN.md` e guarda gli screenshot in `docs/autonomia/riferimenti/`.

## Costi (tetto Lorenzo: 20 €/mese su Google)

- Quote Google già impostate a 50 richieste/giorno per Text Search, Place Details, Nearby; 200/giorno per le foto.
- Ogni Text Search con il FIELD_MASK attuale (include reviews ed editorialSummary) è fatturata nella fascia più cara. Una chiamata Text Search restituisce fino a 20 locali per un solo addebito: spostare le recensioni su Place Details per singolo locale costerebbe di più, non di meno.
- Ogni modifica che aumenta le chiamate per ricerca va segnalata in PR con la stima dell'impatto.

## Mapbox: zero aperture di mappa dai test (Lorenzo, 1/12/2026) — prevale
A novembre i test automatici hanno superato la soglia gratuita "Map Loads for Web" e Mapbox ha addebitato 91,50 $ senza che Lorenzo lo sapesse. Mapbox non ha tetto di spesa: ogni apertura della mappa oltre la soglia si paga.
- **Ogni browser automatico** (giro, mappa-foto, salvati-500, script dei revisori in `/tmp`, gstack browse, collaudo su produzione) deve bloccare `*.mapbox.com`: `bloccaMapbox(await chromium.launch(...))` da `scripts/e2e/blocca-mapbox.mjs`, oppure `context.route(/mapbox\.com/, ...)` con risposta finta prima di aprire qualsiasi pagina. Gli script nuovi partono da lì.
- Mai togliere il blocco per far passare un controllo. Mappa vera (`E2E_MAPBOX_VERO=1`) solo con il permesso scritto di Lorenzo per quella sessione.
- Il collaudo su produzione con gstack browse, se non può bloccare Mapbox, apre al massimo 20 pagine con la mappa per sessione e le conta in PR.
- Nessun servizio Mapbox nuovo (geocoding, ricerca, direzioni, immagini statiche in più) senza "DA DECIDERE LORENZO" con la stima di costo.
- **Tetto mensile: 45.000 aperture** (Lorenzo, 1/12). Ogni mappa dell'app passa da `/api/mapbox/apertura` (`src/lib/mapbox-tetto.ts`, tabella `mapbox_uso`): al tetto la mappa va in pausa fino al 1° del mese dopo (mese UTC). Ogni nuova mappa Mapbox nel codice deve usare `useAperturaMapbox()`. **Tetto fisso (Lorenzo, 1/12: "non si tocca, si modifica solo se lo dico io")**: un trigger nel database rifiuta ogni cambio. Si alza solo su richiesta scritta di Lorenzo in chat, solo per il mese che indica, con `begin; set local mapetite.tetto_lorenzo = 'si'; update public.mapbox_uso set tetto = … where mese = 'AAAA-MM'; commit;`. Mai usare quel permesso per altro, mai togliere il trigger, mai cambiare il default o il codice del tetto senza la sua richiesta.
- **In ogni messaggio finale a Lorenzo e in ogni PR**, subito prima di "Ti ricordo", la riga stampata da `node scripts/admin/mapbox-uso.mjs` (aperture del mese, tetto, percentuale, quante ne mancano). Se lo script non va, scriverlo. Sopra l'80%: in cima al messaggio.

## Come comunicare con Lorenzo

- Italiano, frasi brevi, niente recap di cose che già sa. Domande dirette, una per volta.
- In PR: prima "cosa vedi di diverso", poi "come provarlo", poi i dettagli tecnici.
- Segnala sempre i limiti di quello che hai verificato. Se una tua affermazione precedente era sbagliata, dillo.
- **Lorenzo, 17/10: elenca SEMPRE le modifiche fatte**, nel messaggio finale e in cima alla PR: una riga per modifica, in parole semplici, cosa cambia per chi usa l'app.

## Regola di prodotto: semplice prima di tutto (Lorenzo, 17/10)
"Dobbiamo trovare il modo di avere tutte le informazioni ma semplificando l'interfaccia e il numero di cose visualizzate a schermo." Vale per ogni voce, nuova o vecchia:
- Ogni schermata ha **una cosa principale** da fare; il resto un tocco più in là (foglio, "Altro", scheda), mai tolto.
- Prima di aggiungere un pulsante, una riga o un riquadro, chiediti cosa togli o nascondi in cambio. Niente doppioni (la stessa azione in due punti dello stesso schermo).
- Meno testo: etichette di 1–2 parole, una sola frase per spiegare.
- Ogni sessione dedica tempo a semplificare le schermate esistenti (elenco in `BACKLOG.md`, "Semplificare"), con screenshot prima/dopo in PR.

## Team gstack (Lorenzo, attivo dal 18/10/2026, ciclo continuo dal 20/10/2026)
- Non si lavora da soli: ogni voce passa, in sequenza, per CEO, ingegnere capo, designer, staff engineer, collaudatore e performance. Obiettivo: migliorare l'app a ogni sessione e proporre sempre funzioni nuove, verso un prodotto B2B per ristoratori, risolvendo problemi reali di ristoratori e clienti.
- Installazione a inizio sessione: `git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git ~/.claude/skills/gstack && cd ~/.claude/skills/gstack && ./setup </dev/null`; browser con `GSTACK_CHROMIUM_PATH=/opt/pw-browsers/chromium GSTACK_CHROMIUM_NO_SANDBOX=1`. Ogni ruolo: leggere e seguire `~/.claude/skills/gstack/<ruolo>/SKILL.md`. Se l'installazione non riesce (19/10: bloccata dai permessi dell'ambiente, che non lasciano eseguire codice scaricato), si prosegue applicando i ruoli a mano e lo si scrive in PR.
- Le regole di questo file prevalgono su gstack. Mai ship, land-and-deploy, setup-deploy, canary, codex, setup-gbrain, né modalità team. Quando una skill vorrebbe chiedere a Lorenzo, si decide per `VISIONE.md` e si scrive la scelta in PR. Browser solo su localhost e anteprime/produzione Vercel di Mapetite.
- Ciclo di ogni sessione: (1) il CEO apre: per ogni voce della PR precedente "VALIDATA" o "DA RIVEDERE: motivo" (le DA RIVEDERE tornano PRONTA); i commenti di Lorenzo hanno la priorità; (2) piano: revisione tecnica, e se tocca la UI revisione del design con voti 0–10 (obiettivo ≥ 8) contro Places, Mapstr, BestieBite, Corners e Albo; (3) costruzione; (4) verifica indipendente: review e collaudo li fa un sotto-agente che non ha scritto il codice (diff, anteprima, criteri), a 390×844, entro 10 ricerche Google; se boccia due volte la stessa voce, niente merge; (5) altre voci finché c'è tempo; (6) il CEO chiude sempre: ricerche web (max 10) su competitor, problemi e partner; aggiorna `COMPETITOR.md`, almeno un problema in `PROBLEMI.md`, `PARTNER.md`, 2–3 proposte nuove in `PROPOSTE.md` (S/M nel budget → BACKLOG PRONTA; L, pagamenti o partner → "DA DECIDERE LORENZO" con una domanda); sceglie la voce della sessione dopo. (7) Il sabato, prima sessione: retro in `RETRO.md` e revisione dei documenti del team.
- Problemi e partner: mai inventare numeri (ogni dato con fonte e link). Mai contattare aziende, partner o ristoratori: solo bozze per Lorenzo o Roberto. Pagamenti, caparre, denaro e contratti si progettano ma l'attivazione è sempre "DA DECIDERE LORENZO".
- Design dal telefono: senza un mockup scelto si usa design-shotgun (max 4 varianti, solo con `OPENAI_API_KEY`, spesa stimata in PR) e si apre una PR "Scegli il design: <schermata>"; si costruisce solo dopo la scelta di Lorenzo.
- OpenAI solo entro il credito prepagato, mai la ricarica automatica.

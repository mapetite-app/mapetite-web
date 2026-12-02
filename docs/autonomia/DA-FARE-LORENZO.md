# Cose che restano a Lorenzo

Chiesto da Lorenzo il 21/10: "ricordami quello che devo fare anche nelle prossime chat se non l'ho fatto, perché è importante che tu possa andare avanti".

**Regola per ogni sessione e ogni chat con Lorenzo:** in fondo al messaggio finale (e in cima a ogni PR) c'è sempre una sezione **"Ti ricordo"** con le voci ancora APERTA di questo file, una riga ciascuna, prima le più importanti.
- Quando Lorenzo dice che una cosa è fatta, o quando la sessione lo verifica da sola (per esempio il pulsante Google funziona, la chiave c'è su Vercel), la voce passa a FATTA, con la data.
- Le voci non si tolgono mai: si segnano FATTA.

## Aperte

**Istruzioni passo passo con i link: `ISTRUZIONI-LORENZO.md` (22/10).**

00. **Ricarica il credito Anthropic (Haiku) — APERTA di nuovo dal 28/11 alle 19:00 circa, 2 minuti.** La chiave di prova risponde "credit balance is too low"; l'ultimo verdetto nuovo nel database è del 27/11 alle 22:17. Se la chiave di produzione è sullo stesso account, verdetti, "perché" e ✓ dell'AI non escono più (l'app mostra solo Google). Prima: FATTA il 29/10 (verificato: primo verdetto nuovo in produzione alle 14:45 del 29/10, chiave di prova ok). Era aperta dal 23/10, 01:00. L'API risponde "credit balance is too low": in produzione l'AI non scrive più né verdetti per i locali nuovi né i "perché" (prova delle 01:00: 0 "perché" su 12, verdetto solo sui 10 già in memoria). La ricerca funziona ancora, ma senza AI non si capisce perché Mapetite è diversa.
   - console.anthropic.com → Plans & Billing → acquista credito (prepagato, senza ricarica automatica).
   - Come si verifica: le sessioni lo vedono da sole (il verdetto torna sui locali nuovi).
   - **24/10 alle 00:10: ancora a zero** (stesso errore; notifica mandata).
   - **23/10 alle 05:08: ancora a zero** (stesso errore). L'ultimo verdetto nuovo in produzione è delle 08:07 del 22/10. Da oggi `/admin/numeri` mostra "AI: ok" o "AI forse ferma" con l'ora dell'ultimo verdetto.
   - Consiglio: imposta anche un avviso di spesa nella console (Limits), così te ne accorgi prima che finisca.

0. **Una sola attività programmata — FATTA il 29/10** (Lorenzo: testo di `PROMPT-UNICO.md` aggiornato con "DOPO LO SPRINT", attività riattivata, orari corretti per l'ora italiana; la prima sessione della notte conferma). Era aperta dal 22/10. Metti in pausa quella del fine settimana e sostituisci il testo di quella dei feriali con `PROMPT-UNICO.md`, orari `5 3,10,14,18,22 * * *`. Così non partono mai due chat sulla stessa cosa.

1. **Accesso con Google in un tocco — FATTA il 29/10, in modalità "Test".** Google acceso su Supabase (verificato con l'API di gestione: `external_google_enabled` vero), Lorenzo ha provato e funziona. Per ora entrano solo gli account aggiunti come "Utenti di prova" (fino a 100).
1b. **Pubblicare l'app su Google ("Pubblica app") — FATTA il 1/11** (Lorenzo in chat: "l'ho già pubblicata"; se cambia qualcosa lo dice lui). Il pulsante in Google Auth Platform → Pubblico non si può premere. Finché resta in Test, ogni tester va aggiunto a mano in Pubblico → "Utenti di prova" → "+ Add users". Da guardare insieme quando si apre a tutti (serve uno screenshot della scritta sotto il pulsante).
1-vecchia. **Accesso con Google in un tocco (sprint, chiave 0) — FATTA il 29/10 (vedi sopra).** Il pulsante "Continua con Google" è già pronto e compare da solo quando Google è acceso su Supabase.
   - Su console.cloud.google.com → API e servizi → Credenziali → "Crea credenziali" → "ID client OAuth", tipo "Applicazione web".
   - In "URI di reindirizzamento autorizzati" metti l'indirizzo che mostra Supabase in Authentication → Providers → Google ("Callback URL").
   - Copia ID client e chiave segreta in Supabase (stessa pagina) e accendi Google.
   - Come si verifica: in /login compare "Continua con Google". Le sessioni lo controllano anche da sole con l'API di gestione Supabase (`external_google_enabled`; il 21/10 alle 23:00 era ancora spento).
2. **Quota Google — FATTA il 29/10** (screenshot di Lorenzo: SearchText, GetPlace, SearchNearby e Autocomplete a 50 al giorno; foto a 100, sotto il tetto di 200). Era: "Quota Google a 100 al giorno fino al 26/10". La regola dello sprint vale solo se la console Google mostra davvero 100.
   - Controlla su console.cloud.google.com → API e servizi → Places API (New) → Quote.
   - Dimmi il numero che vedi.
   - Dal 27/10 si torna a 50.
3. **Prove su telefoni veri (iPhone e Android) — APERTA.**
   - Installa l'app dalla home del telefono.
   - Fai il giro: salva da un reel, cerca, apri la scheda, segna "Ci sono stato".
   - Scrivi in una PR cosa non va. Da qui si prova solo un telefono simulato.
4. **Reel di Instagram letti dal link — SUPERATA il 29/10 (vedi voce 7: non serve più l'app Meta).** Senza, Instagram funziona con lo screenshot.
   - Crea un'app gratuita su developers.facebook.com con il tuo account e aggiungi il prodotto "oEmbed".
   - Mandami ID dell'app e "client token" (Impostazioni → Avanzate), oppure mettili su Vercel come `META_OEMBED_TOKEN` nel formato `IDAPP|CLIENTTOKEN`.
   - Il codice per usarla lo aggiunge il team quando la chiave c'è.
5. **Voti veri di Tripadvisor nella scheda — RIMANDATA il 29/10** (piano "Discover": primi 1.000 locali gratis, poi 0,015 $ a locale; è un servizio a pagamento nuovo e i voti Tripadvisor premiano i posti più recensiti: per ora no, se ne riparla con i ristoratori). Chiave ufficiale gratuita su tripadvisor.com/developers, da mettere su Vercel come `TRIPADVISOR_API_KEY`. Senza, resta solo il link di ricerca.
6. **Decisioni (29/10, risposte di Lorenzo in chat):**
   - avvisi push gratuiti come "si è liberato un tavolo" (proposta 6) — **SÌ** (FATTA la decisione, si costruisce);
   - omaggio del locale a chi torna (proposta 12) — **SÌ** (29/10, dopo la spiegazione in chat);
   - serata di pre-apertura con utenti scelti per gusto (proposta 9) — **SÌ** (si progetta; contattare i locali resta a Lorenzo/Roberto);
   - "cliente di parola": prenotazioni salvate sul server e mostrate al locale, con consenso (proposta 3) — **SÌ**;
   - "stasera c'è posto": bozza di richiesta a TheFork e Zenchef per Roberto (proposta 25) — **SÌ** (il team prepara la bozza, nessun contatto).
7. **Instagram letto dal link — CHIUSA il 29/10 notte (provato: Meta non dà la didascalia senza un'app approvata; resta lo screenshot, più "Guarda il reel qui" dentro l'app). Niente da fare per te.** Testo di prima — CAMBIATA il 29/10: dal 15/6/2026 Meta permette l'oEmbed di Instagram senza app né chiave (https://developers.facebook.com/blog/post/2026/06/15/tokenless-access-to-meta-oembed-apis/). Non serve più l'app Meta: lo costruisce il team. A Lorenzo servono solo 2–3 link di reel Instagram di locali per la prova. Prova di Lorenzo del 29/10: incollando un link Instagram "non funziona" (oggi l'app chiede lo screenshot).

8. **Accendere gli avvisi push (proposta 6) — APERTA dal 29/10 notte, 1 minuto.** Il codice è in produzione ma resta nascosto finché su Vercel non ci sono 4 variabili nuove (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`). Non cambiano nessuna chiave esistente e non costano niente. Basta che tu risponda in chat **"aggiungi tu le chiavi degli avvisi"**: la sessione dopo le genera e le mette su Vercel con il token, senza scriverle da nessuna parte. Passi a mano in `ISTRUZIONI-LORENZO.md`, punto "Avvisi push".
   - Come si verifica: dopo "Quando ci vai? → Stasera" compare "🔔 Avvisami quel giorno"; nel profilo c'è l'interruttore "Avvisi".

9. **Prima della demo: account Sofia e foto — APERTA dall'8/11, 3 minuti.**
   - L'account demo Sofia non c'è in produzione (prova dal vivo dell'8/11): dal computer `DEMO_PASSWORD='la-tua-password' node scripts/demo/crea-account-demo.mjs`. La password la scegli tu: per questo non la crea il team.
   - Le foto: alle 3 di notte dell'8/11 Google rispondeva "quota finita" su metà delle foto (la quota foto è a 100 al giorno, il tuo tetto è 200). Se vuoi le foto sicure in demo, alzala a 200 su console.cloud.google.com → Places API (New) → Quote. Decidi tu: il team non tocca le quote.

10. **Prenotazioni vere: richieste a Quandoo e TheFork — APERTA dall'8/11, 10 minuti.** Bozze pronte in `PARTNER.md` (API partner o affiliate per disponibilità e prenotazione per conto dell'utente, con commissione). Sono l'unico modo pulito per l'"assistente che prenota da solo". Le mandi tu (Claude non contatta nessuno).

11. **Privacy: avvocato ed età minima — APERTA dall'8/11, una decisione.** Prima di aprire l'app al pubblico: far rivedere `/privacy` (sezione "Profilo pubblico e amici", con le righe nuove del 14/11 su link d'invito che rende amici e "Trova amici dalla rubrica") e scegliere l'età minima alla registrazione (14 anni è il minimo in Italia per il consenso; oppure 16 o 18).

12. **"Scarica i tuoi salvati" (proposta 70) — APERTA dal 19/11, una decisione.** Pronta e approvata, ma non in produzione: nome e indirizzo dei locali vengono da Google e i termini Google vietano di esportarli fuori dal servizio. Scegli: (a) file solo con i tuoi dati (nota, raccolte, stato, data) più il link Google Maps del posto, senza nome e indirizzo; (b) aspettare il parere dell'avvocato (voce 11); (c) lasciar perdere.

14. **Pubblicare Mapetite sull'App Store — APERTA dal 22/11, 45 minuti tuoi + attesa Apple. Pacchetto iPhone PRONTO dal 23/11: passi esatti in `APP-IPHONE.md`** (iscrizione da persona fisica → 2 App ID e l'app in App Store Connect → chiave API → 4 segreti su GitHub → "Run workflow" → TestFlight). Testo di prima: **Lorenzo, 22/11 sera: vuole partire lunedì 23/11 mattina** (la spesa e l'iscrizione le fa lui; il team prepara il pacchetto nella notte). Costo: Apple Developer Program **99 € all'anno** (prezzo da ricontrollare all'iscrizione). Se la vuoi anche su Google Play: 25 $ una volta sola. **Passi tuoi:** (a) dimmi sì o no alla spesa; (b) iscriviti su developer.apple.com/programs con il tuo Apple ID (serve la verifica in due passaggi): come persona fisica basta un documento e in App Store compare il tuo nome come venditore; come società serve il numero D-U-N-S, gratuito ma con 1–2 settimane di attesa; (c) per caricare l'app serve un Mac con Xcode oppure un servizio di build nel cloud con piano gratuito: lo prepariamo noi. **Cosa facciamo noi:** impacchettiamo l'app (Capacitor) con funzioni da app vera, non solo il sito: **Condividi da Instagram e TikTok direttamente a Mapetite su iPhone** (oggi sul sito non si può) e avvisi push; aggiungiamo "Accedi con Apple" (Apple lo chiede quando c'è l'accesso con Google); prepariamo schede privacy, età minima (voce 11) e screenshot. **Rischio:** Apple rifiuta le app che sono solo un sito impacchettato (regola 4.2): per questo servono le funzioni sopra. **Tempi:** 1–3 giorni di revisione Apple dopo l'invio.

15. **Account di prova per la revisione Apple e impegno sulle segnalazioni — APERTA dal 23/11, 5 minuti.** (a) Crea un account Mapetite solo per Apple (email e password tue) e scrivilo in App Store Connect → "Informazioni per la revisione"; i testi da incollare sono in `APP-STORE-SCHEDA.md`. (b) Apple vuole che le segnalazioni sui contenuti degli utenti si decidano **entro 24 ore**: le trovi in `/admin/numeri` → "Contenuti segnalati" ("Togli per tutti" o "Lascia"). Dal 24/11 ogni sessione notturna le conta all'inizio (`scripts/admin/segnalazioni-aperte.mjs`) e, se ce n'è una da decidere, te lo scrive per primo nella notifica.

13. **Prova "Salvati di Instagram" con il tuo file vero — APERTA dal 22/11, 5 minuti (più l'attesa della mail di Instagram).** Su Instagram: Centro gestione account → Le tue informazioni e autorizzazioni → Scarica le tue informazioni → solo «Elementi salvati» (va bene HTML o JSON). Quando arriva la mail, scarica lo zip e caricalo in Mapetite: Importa → Altri modi → «Salvati di Instagram». Dimmi se l'elenco esce giusto (autori, date, raccolte): il lettore non è mai stato provato su un file vero di Meta.
16. **Accendi la parte social: rendi pubblica la tua mappa e manda il link a 3 amici — APERTA dal 2/12, 3 minuti.** In produzione 0 profili pubblici su 7: per questo Amici e "Dai tuoi amici" in home restano vuoti. Apri Profilo → "Fai vedere la tua mappa" → scegli il tuo @nome → "Rendi pubblica" → "Condividi mappa" a 3 amici (o "Invita un amico" in Amici). Quando seguono te e tu loro, in home compare "Dai tuoi amici".

## Fatte

- **Scelta del design (PR #87) — FATTA il 21/10:** "tutto come consigliato", deciso da Claude su autorizzazione di Lorenzo.
- **Unire le PR #88 e #89 — FATTA il 21/10**, dalla sessione del mattino (PR #90).

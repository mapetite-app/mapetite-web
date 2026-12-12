# Proposte del CEO

Idee nuove per far crescere Mapetite oltre il piano. Le scrive il team dopo aver letto `VISIONE.md`, `BACKLOG.md`, `PIANO-25-OTTOBRE.md`, `POSIZIONAMENTO.md`, `RICERCA-RISTORATORI.md`, `COMPETITOR.md` e `PROBLEMI.md`: niente doppioni di cose già fatte o già in piano.

**Formato di ogni proposta** (una sezione per data, le più nuove in alto):
- **Problema:** quale problema risolve (rimando a `PROBLEMI.md` se c'è).
- **Cosa fa:** per chi usa l'app, in 2–3 righe.
- **Da dove nasce:** quale competitor lo fa (o perché nessuno lo fa) e come lo facciamo meglio.
- **Valore per l'utente.**
- **Valore per il ristoratore:** cosa pagherebbe e perché.
- **Sforzo:** S (meno di un giorno), M (1–3 giorni), L (oltre).
- **Costo Google/Haiku:** stima per uso.
- **Stato proposto:** PRONTA se è S o M, sta nel budget e non servono pagamenti o partner; altrimenti **DA DECIDERE LORENZO** con una domanda di una riga.

Regole che valgono per tutte: una cosa principale per schermata; nessun numero inventato; mai premiare la popolarità (VISIONE).

---

## 12/12/2026 (sabato, CEO che chiude — tema: il secondo posto giusto, e la scoperta che non parte dalla fama)

### 136. "Erano pieni? Ecco i tuoi piano B": dopo un "no" del locale, i tuoi Da provare simili e vicini — FATTA 12/12 mattina
- **Problema:** `PROBLEMI.md`, 53: sotto le feste il posto scelto è pieno; senza un piano B pronto si ripiega sul solito.
- **Cosa fa:** in «Ti hanno risposto?» (112) e in «Le mie prenotazioni», accanto a Sì / Riscrivi, una terza risposta «Erano pieni». La richiesta passa tra le passate come «Pieno» e sotto compare «I tuoi piano B»: fino a 3 tuoi Da provare dello stesso tipo o della stessa zona (con verdetto dalla cache, «Salvato 2 mesi fa»), ognuno con «Prenota» che apre il foglio già esistente con giorno, ora e persone della richiesta di prima. Nessun Da provare adatto: la riga non compare.
- **Da dove nasce:** TheFork e Places propongono altri posti con disponibilità, scelti dal catalogo e per popolarità (`COMPETITOR.md` 12/12); nessuno riparte dai posti che **tu** avevi già scelto. Ordine: stessa zona e tipo, poi il salvato più vecchio; mai voto o numero di recensioni.
- **Valore per l'utente:** dal "no" a una nuova richiesta in due tocchi, senza rifare la ricerca. **Per il ristoratore:** il locale salvato e mai provato riceve una richiesta da chi l'aveva già scelto (domanda qualificata).
- **Sforzo:** S/M (un valore in più nello stato della prenotazione, una fila che riusa le card di «Ti aspettano», il foglio Prenota con i dati precompilati). **Costo Google/Haiku:** zero (salvati e cache nostri).
- **Stato proposto:** PRONTA.

### 137. "Le liste di Mapetite": due liste scritte a mano per chi arriva e non ha amici nell'app
- **Problema:** `PROBLEMI.md` 43 e 45: in produzione 0 profili pubblici e 4 posti in «Scoperti»; chi arriva trova Amici e Scoperta quasi vuoti. Google risponde con classifiche dei più amati (`COMPETITOR.md` 12/12).
- **Cosa fa:** in home, sotto «Scoperti su Mapetite», una fila «Le liste di Mapetite» con 2 liste curate a mano (es. «Trattorie di quartiere a Roma, non da reel», «Aperitivo a Milano senza fila»), 8 posti ciascuna, ognuno con una riga scritta da chi l'ha scelto e «📌 Salva la lista» in un tocco (riusa «Salva i N posti che non hai»). Le liste sono una raccolta pubblica di un profilo «Mapetite»: nessuna tabella nuova.
- **Da dove nasce:** Beli e Corner partono dagli amici (vuoto il primo giorno); Mapstr ha le mappe dei creator; Google le classifiche per popolarità. Una lista scelta da una persona, con il perché, è il contrario della classifica.
- **Valore per l'utente:** il primo giorno ha subito posti veri e non famosi da tenere. **Per il ristoratore:** entrare in una lista curata vale più di una stella (mai a pagamento: lo direbbe la pagina).
- **Sforzo:** S per il codice; i contenuti no. **Costo Google/Haiku:** zero (i posti si scelgono dai salvati già nel catalogo).
- **Stato proposto:** **DA DECIDERE LORENZO** — "Scegli tu i 16 posti delle prime 2 liste (Roma e Milano), o le compone il team dai salvati e tu le approvi?"

## 11/12/2026 (venerdì, CEO che chiude — tema: chi ci torna davvero, contro il posto di moda)

### 134. "Ci torna": i posti fissi di una persona sul suo profilo e nel feed degli amici — COSTRUITA 11/12 alle 22:05 (esito del revisore nel BACKLOG)
- **Problema:** `PROBLEMI.md`, 52: dal reel non si capisce se un posto è buono o solo di moda; il consiglio più affidabile è il posto dove un amico **torna**.
- **Cosa fa:** sul profilo pubblico di una persona, sopra i suoi salvati, una fila «Ci torna» con i posti segnati «Ci sono stato» 2 volte o più («↻ 3 volte»), gli stessi di «I tuoi posti fissi» che oggi vede solo lei. Nel feed di Amici, una card quando un amico ci torna per la seconda volta («Giulia ci è tornata: ↻ 2ª volta»), con «＋ Salva». Esclusi «Solo per me», raccolte private e profili non pubblici; in Impostazioni un interruttore «Mostra i posti dove torno» (acceso di default solo per i profili già pubblici).
- **Da dove nasce:** Mapstr conta le visite ripetute solo per te; Corner mostra dove sono stati gli amici, Beli i loro voti (COMPETITOR 11/12). Nessuno mostra **dove un amico torna**, che è il segnale più forte contro il posto di moda.
- **Valore per l'utente:** il "posto fisso" di un amico vale più di dieci reel; si salva in un tocco. **Per il ristoratore:** il passaparola di chi torna porta gente simile ai suoi abituali, non la fila di una settimana.
- **Sforzo:** S/M (una vista Supabase come `scopritori_pubblici`, una fila nel profilo pubblico che riusa `posti-fissi`, un tipo di evento nel feed). **Costo Google/Haiku:** zero (dati nostri, nessuna chiamata nuova).
- **Stato proposto:** PRONTA → **FATTA 11/12 alle 22:05 (#266)** (revisione 12/12).

### 135. "Ci tornano": in «Scoperti su Mapetite» e sulla scheda, i posti dove più persone sono tornate — COSTRUITA 11/12 alle 22:05 (esito del revisore nel BACKLOG)
- **Problema:** `PROBLEMI.md`, 52.
- **Cosa fa:** in «Scoperti su Mapetite», una pillola «↻ Ci tornano» che tiene solo i posti dove almeno 3 persone diverse hanno segnato «Ci sono stato» 2 volte o più; sulla scheda, nella pillola già esistente «chi c'è stato» (👍 4 su 5), un'aggiunta «· ↻ 3 ci sono tornati» con le stesse soglie. È un filtro e un'etichetta, **non** un ordine: il numero non sposta nessun posto in alto, e sotto le soglie non compare niente (nessun "0").
- **Da dove nasce:** Google, Beli e TheFork ordinano o premiano per numero di voti e recensioni (la trappola di VISIONE); nessuno usa il ritorno come segnale. Noi lo leggiamo dai comportamenti (VISIONE: "dove torni"), già nel database.
- **Valore per l'utente:** tra i posti scoperti da altri, quelli che reggono alla seconda visita. **Per il ristoratore:** "i clienti tornano" detto da persone vere, il dato che un domani può vedere nel pannello in forma aggregata.
- **Sforzo:** S (una colonna nella vista dei «Scoperti», un campo in più in `/api/places/visite`). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA → **FATTA 11/12 alle 22:05 (#266)** (revisione 12/12). Con il traffico di oggi la pillola resterà quasi sempre nascosta: si accende da sola con il gruppo di prova.

## 10/12/2026 (giovedì, sessione delle 03:05 — tema: ritrovare i posti salvati nel momento in cui si decide)

### 131. "Ti aspettano": in home i tuoi Da provare veri, prima i più vecchi — COSTRUITA 10/12 alle 03:05 (esito del revisore nel BACKLOG)
- **Problema:** `PROBLEMI.md`, 51.
- **Cosa fa:** in home, sopra «I tuoi posti · N / Stasera?», una fila con i Da provare (massimo 8, solo da 2 in su), il salvato da più tempo prima: emoji, nome, tipo · quartiere, verdetto Mapetite (o la tua nota), «📌 Salvato 2 mesi fa». Tocco → la scheda del salvato sulla mappa, con Prenota e Chiama.
- **Da dove nasce:** Places, Mapstr, Corner e Beli mostrano i salvati in una lista o su una mappa, i più recenti prima: quelli vecchi spariscono (COMPETITOR 10/12). Noi li rimettiamo davanti, dove si decide.
- **Valore per l'utente:** il posto salvato a ottobre torna in vista quando serve. **Per il ristoratore:** chi l'aveva salvato torna a sceglierlo (domanda qualificata, non pubblicità).
- **Sforzo:** S. **Costo Google/Haiku:** zero (verdetto dalla cache, una lettura Supabase in più). **Stato:** COSTRUITA.

### 132. "Ti aspettano" vicino a dove guardi — COSTRUITA 10/12 alle 22:05 (esito del revisore nel BACKLOG)
- **Problema:** `PROBLEMI.md`, 51: a Milano per lavoro, i Da provare di Roma non servono.
- **Cosa fa:** se l'ultima mappa aperta è in una città, in «Ti aspettano» prima i posti di quella città (poi gli altri, sempre dal più vecchio); il sottotitolo dice «a Milano». Nessuna posizione chiesta.
- **Da dove nasce:** Mapstr Plus avvisa vicino a un salvato, a pagamento (COMPETITOR 10/12); noi lo facciamo gratis e senza GPS.
- **Sforzo:** S. **Costo:** zero. **Stato proposto:** PRONTA → **FATTA 10/12 alle 22:05 (#264)** (revisione 12/12).

### 133. "Non mi va più" su un Da provare vecchio — COSTRUITA 10/12 alle 22:05 (esito del revisore nel BACKLOG)
- **Problema:** `PROBLEMI.md`, 51: dopo mesi un salvato non interessa più e sporca la lista.
- **Cosa fa:** sulle card di «Ti aspettano» salvate da più di 2 mesi, «⋯ → Non mi va più» lo toglie dai Da provare (resta nei salvati con «Non fa per me», annullabile). È un segnale di gusto implicito per i consigli (VISIONE: comportamenti, non voti).
- **Sforzo:** S. **Costo:** zero. **Stato proposto:** PRONTA → **FATTA 10/12 alle 22:05 (#264, passi 2 e 3 l'11/12, #265)** (revisione 12/12).

## 9/12/2026 (mercoledì, sessione delle 03:05 — tema: chi arriva per la prima volta trova subito posti veri e li salva)

### 129. "Tienilo da parte": salvare senza account, e i posti passano nella mappa quando ti registri — COSTRUITA 9/12 alle 03:05 (7 giorni invece di 30; esito dei revisori nel BACKLOG)
- **Problema:** `PROBLEMI.md`, 50: chi è nuovo vede un posto vero (Scoperti, pagina pubblica del locale, risposta a "Chiedi agli amici") ma per tenerlo deve prima registrarsi e fare la mappa del gusto; molti chiudono lì.
- **Cosa fa:** senza account, «📌 Salva in Mapetite» tiene il posto sul telefono in un tocco («✓ Tenuto da parte»). In home, sopra «Scoperti», una riga sola: «3 posti tenuti da parte · Crea la tua mappa per non perderli ›». Alla registrazione (anche dopo la mappa del gusto) passano tutti tra i «Da provare», con «consigliato da» se c'era; poi la memoria sul telefono si cancella. Massimo 20 posti, 30 giorni.
- **Da dove nasce:** Beli, Corner e Mapstr chiedono l'iscrizione prima di tenere qualunque posto; Google Maps chiede l'accesso (COMPETITOR 9/12). Noi facciamo il gesto che conta, "non perderlo quando lo incontri" (VISIONE), prima di chiedere qualcosa in cambio.
- **Valore per l'utente:** il primo posto tenuto in un secondo; l'account arriva quando ha già un motivo. **Per il ristoratore:** chi l'ha appena scoperto non lo perde; il salvataggio conta nel pannello solo dopo la registrazione.
- **Sforzo:** S/M (memoria sul telefono come «Li hai guardati», un passaggio al primo accesso che riusa il salvataggio esistente, la riga in home). **Costo Google/Haiku:** zero; sul telefono solo l'ID del posto (consentito da Google), niente dati Google sui nostri server prima della registrazione. Ordine dei posti tenuti: quello in cui li hai tenuti, mai la fama. **Stato proposto:** PRONTA → **FATTA 9/12 alle 03:05 (#258)** (revisione 12/12).

### 130. "Comincia con questi 3": alla fine della mappa del gusto, tre posti veri da tenere in un tocco — COSTRUITA 9/12 alle 22:05 (esito del revisore nel BACKLOG)
- **Problema:** `PROBLEMI.md`, 50: chi finisce la mappa del gusto arriva su una mappa vuota; «Mostrami i posti per me» lancia una ricerca Google (quota 50/giorno) e i posti si salvano uno per uno.
- **Cosa fa:** dopo «Ecco cosa ho capito di te», tre card di posti veri presi da «Scoperti su Mapetite» della sua città (salvati da almeno 2 persone), scelti per i suoi 👍 e per "famosi o chicche", con il verdetto e la riga «Perché per te» già esistente. Ognuna con «＋», più «Tienili tutti e 3». Poi la mappa si apre con quei posti già sopra. Con meno di 3 posti adatti, il passo non c'è e resta quello di oggi.
- **Da dove nasce:** Beli e Corner partono dagli amici (vuoto per chi non ne ha); Mapstr e Places partono da una mappa vuota. Noi partiamo da posti veri scelti da persone, ordinati dai gusti: "Poco conosciuto" prima, mai i più recensiti.
- **Valore per l'utente:** in dieci secondi la sua mappa ha già tre posti giusti per lui. **Per il ristoratore:** i posti scoperti dalla community arrivano a chi è appena entrato e ha quei gusti (domanda qualificata).
- **Sforzo:** S (riusa `loadScoperti`, «Perché per te» e il salvataggio; un passo in più, saltabile, nel primo accesso). **Costo Google/Haiku:** zero, e meno ricerche Google per chi sceglie i 3 posti invece di «Mostrami i posti per me». **Stato proposto:** PRONTA → **FATTA 9/12 alle 22:05 (#260)** (revisione 12/12) (dopo la 129, con cui condivide il passaggio dei posti nella mappa).

## 8/12/2026 (martedì, Immacolata, sessione delle 22:05 — tema: la home di chi arriva)

### 128. "Scoperti su Mapetite" anche a chi non è entrato — COSTRUITA 8/12 notte (esito del revisore nel BACKLOG)
- **Problema:** `PROBLEMI.md`, 49: la home di chi arriva (e di chi non ha la città nel profilo, quasi tutti in produzione) non mostra un solo posto vero: solo idee di ricerca. Chi la apre per la prima volta non capisce in dieci secondi cosa fa Mapetite (VISIONE.md).
- **Cosa fa:** la fila «Scoperti su Mapetite» (posti salvati da almeno 2 persone, con il verdetto) compare anche senza accesso e senza città nel profilo; la città la sceglie il telefono come «Per te» (ultima mappa o posizione già permessa, altrimenti Roma), detta nel sottotitolo. Tocco → pagina pubblica del locale.
- **Da dove nasce:** Beli e Corner mostrano posti veri solo dopo l'iscrizione e gli amici; Places e Mapstr partono vuoti. Noi mostriamo subito posti veri, scelti da persone e non dalla fama.
- **Valore per l'utente:** vede subito cosa trova qui. **Per il ristoratore:** chi arriva vede i posti salvati dalla community, non i più recensiti.
- **Sforzo:** S. **Costo:** zero Google, zero AI; due letture Supabase in più per la home di chi non ha città. Privacy invariata: solo posti di 2+ persone, mai chi.

## 8/12/2026 (martedì, Immacolata, sessione delle 18:05 — tema: la home di chi è nuovo)

### 127. "Li hai guardati": i posti aperti e non salvati tornano in home per 7 giorni — FATTA 8/12 sera (7,5 bocciata → corretta → 8,6 APPROVATA)
- **Problema:** `PROBLEMI.md`, 49: chi è nuovo (in produzione: 0 amici, pochi salvati) guarda dei posti in una ricerca, non li salva e li perde. È il bisogno di VISIONE.md alla lettera ("non perderlo quando lo incontri"), e la home oggi non lo copre: per chi è nuovo ha solo idee di ricerca, nessun posto vero.
- **Cosa fa:** in home, sotto «Per te», «Li hai guardati»: i posti di cui hai aperto la scheda (ricerca, mappa, assistente) negli ultimi 7 giorni e che non hai salvato, il più recente prima, con verdetto, zona e «Visto ieri». «＋» li mette tra i Da provare in un tocco; un tocco sulla card riapre la scheda senza rifare la ricerca.
- **Da dove nasce:** Google Maps ha "Visti di recente" ma senza verdetto e sepolto nel menu; Mapstr e Places non ricordano niente di quello che non salvi. Noi lo mettiamo dove si decide, con il verdetto.
- **Valore per l'utente:** zero posti persi tra "l'ho visto" e "lo salvo". **Per il ristoratore:** un posto guardato torna davanti a chi stava già scegliendo (domanda qualificata).
- **Sforzo:** S. **Costo Google/Haiku:** zero (tutto dal telefono, al massimo 8 posti, 7 giorni). **Stato:** COSTRUITA (esito del revisore nel BACKLOG).

## 8/12/2026 (martedì, Immacolata, sessione delle 03:05 — tema: dai consigli alla scelta)

### 125. "Fate votare": i posti consigliati dagli amici diventano il voto del gruppo — FATTA 8/12 (revisore 8,5 APPROVATA)
- **Problema:** `PROBLEMI.md`, 48.
- **Cosa fa:** nella pagina delle risposte di "Chiedi agli amici", con almeno 2 posti consigliati che sono già su Mapetite, il tasto «Fate votare»: si scelgono 2 o 3 posti (già scelti i più consigliati, a parità quelli arrivati prima) e parte il link del voto di gruppo che esiste già (56), senza account.
- **Da dove nasce:** le app di voto ("Where2Eat", "Dinner Winner") fanno votare posti presi a caso in zona; nessuna parte dai consigli degli amici (COMPETITOR 8/12).
- **Valore per l'utente:** dalla domanda al tavolo deciso senza riscrivere niente. **Per il ristoratore:** un tavolo di gruppo deciso prima, con il passaparola come origine (conteggio aggregato, mai chi).
- **Sforzo:** S (componente "Manda al gruppo" e voto già fatti). **Costo:** zero Google, zero AI. **Stato proposto:** PRONTA (dopo l'accensione della 122).

### 126. "Giulia chiede": le domande degli amici anche nel feed di Amici — FATTA 8/12 (7,5 bocciata → corretta → 8,6 APPROVATA)
- **Problema:** `PROBLEMI.md`, 45 e 47: il feed di Amici dice solo cosa salvano gli altri; una domanda mandata su WhatsApp la vede solo chi è in quella chat.
- **Cosa fa:** chi fa una domanda con "Chiedi agli amici" può spuntare «Falla vedere anche a chi mi segue» (spenta di base). Nel feed di chi lo segue compare la card «Giulia chiede: cena con i miei il 26, zona Prati» con «Rispondi», che apre la stessa pagina di risposta, con i propri salvati già pronti.
- **Da dove nasce:** Beli e Corner mostrano dove vanno gli amici ma non fanno domande; TheFork Feed mescola amici e influencer (COMPETITOR 7/12). Nessuno porta la domanda dentro il feed.
- **Valore per l'utente:** più risposte, da chi ha già i posti sulla mappa. **Per l'app:** un motivo in più per aprire Amici. **Per il ristoratore:** nessuno diretto.
- **Sforzo:** M (consenso nella domanda, una riga del feed, filtro per chi segue). **Costo:** zero Google, zero AI. **Stato proposto:** PRONTA (dopo l'accensione della 122).

## 7/12/2026 (lunedì, sessione delle 03:05 — tema: il passaparola che torna indietro)

### 122. "Chiedi agli amici": una domanda, le risposte in una pagina sola — FATTA: bocciata due volte il 7/12, terzo revisore 8,5 APPROVATA → ACCESA per tutti l'8/12 alle 03:05 (si spegne con `?beta=-chiedi`)
- **Problema:** `PROBLEMI.md`, 47: "dove vado?" si chiede su WhatsApp e le risposte si perdono nella chat.
- **Cosa fa:** in Amici (e dal profilo) «Chiedi agli amici»: scrivi la domanda ("Cena con i miei il 26, zona Prati, niente di caro") e la mandi con un link su WhatsApp. Chi apre il link risponde con un tocco: sceglie un posto dalla sua mappa (se ha Mapetite) o incolla un link di Google Maps o Instagram, più una riga sua; serve solo un nome, niente account. Tu vedi tutte le risposte in una pagina, una card per posto col verdetto, il nome di chi l'ha detto e «＋ Salva» (Da provare, "consigliato da").
- **Da dove nasce:** Beli e Corner fanno vedere dove vanno gli amici, ma non fanno domande; TheFork Feed mette amici e influencer nello stesso elenco ([Il Sole 24 Ore](https://en.ilsole24ore.com/art/thefork-also-becomes-social-network-and-introduces-voice-assistant-AHxYKAjB)). Nessuno raccoglie le risposte della chat. Riusiamo il link senza account di "Manda al gruppo" (56) e "consigliato da" (58).
- **Valore per l'utente:** la domanda di sempre, con risposte che restano e diventano posti salvati. Ordine delle risposte: per amico che ha risposto, mai per fama del posto. **Per l'app:** ogni domanda porta amici nuovi a vedere Mapetite. **Per il ristoratore:** "consigliato in risposta a una domanda" è la domanda più qualificata (conteggio aggregato nel pannello, mai chi).
- **Sforzo:** M (pagina della domanda, risposta senza account, riconoscere il posto dal link come già fa l'import). **Costo Google/Haiku:** zero per le risposte scelte dalla mappa; un link incollato usa il riconoscimento già esistente (1 Text Search, nel tetto di 50/giorno; da contare in PR). **Stato proposto:** PRONTA.

### 123. "I tuoi consigli": sul profilo, chi ha salvato e provato i posti che hai consigliato — DA RIVEDERE (7/12): «consigliato da» è un nome scritto a mano e privato di chi salva; serve prima un legame per id con il consenso di chi salva (sforzo M, non S)
- **Problema:** `PROBLEMI.md`, 47 e 45: chi consiglia non sa mai se il consiglio è servito, quindi smette; il social resta senza un motivo per tornare.
- **Cosa fa:** sul mio profilo, sotto i numeri, una riga «I tuoi consigli: 5 salvati dai tuoi amici · 2 provati · 👍 1» (solo se almeno 1). Un tocco apre l'elenco: «Giulia ha provato Da Mario, che le avevi consigliato 👍». In «Novità per te» (117) arriva la stessa riga quando succede. Nessuna classifica tra amici, nessun numero pubblico.
- **Da dove nasce:** Beli "Plated" mostra con chi mangi più spesso ([Spoon University](https://spoonuniversity.com/news/what-your-2025-beli-plated-says-about-you/)); nessuno mostra a chi consiglia che il suo consiglio è stato seguito. I dati ci sono già: "consigliato da" (58), "Ci sono stato" e 👍.
- **Valore per l'utente:** la soddisfazione del "avevi ragione", senza dover chiedere. **Per il ristoratore:** nessuno diretto; più consigli tra amici = più tavoli dal passaparola.
- **Sforzo:** S (una lettura dei salvati con "consigliato da" = me, una riga nel profilo, una voce in Novità). **Costo Google/Haiku:** zero. **Stato proposto:** PRONTA.

### 124. "Quanto a testa?": dopo la cena di gruppo, il messaggio pronto con la quota e il posto — FATTA 7/12: due bocciature, terzo revisore 8,5 APPROVATA → ACCESA per tutti la sera del 7/12
- **Problema:** dopo la tavolata delle feste qualcuno paga per tutti e poi deve chiedere i soldi; Satispay divide solo tra chi ha Satispay ([Punto Informatico](https://www.punto-informatico.it/fintech/conti/satyspay-suddividi-le-spese-e-paga-nei-negozi-con-semplicita/)).
- **Cosa fa:** in Le mie prenotazioni, il giorno dopo una prenotazione per 3 o più, accanto a "Com'è andata?" un tocco «Quanto a testa?»: scrivi il totale, l'app divide per il numero di persone e prepara il messaggio per il gruppo WhatsApp ("Ieri da X: 34 € a testa. Vi è piaciuto? Salvatelo qui: link"). Nessun pagamento passa da noi.
- **Da dove nasce:** Splitwise e Satispay sanno i soldi ma non il posto; noi sappiamo il posto e chi c'era. Il link al locale porta chi non ha l'app a salvarlo.
- **Valore per l'utente:** un fastidio in meno dopo cena. **Per il ristoratore:** il posto gira nel gruppo il giorno dopo, quando è piaciuto.
- **Sforzo:** S. **Costo:** zero. **Stato proposto:** PRONTA (solo messaggio; un pagamento vero nell'app sarebbe DA DECIDERE LORENZO).

## 6/12/2026 (domenica, sessione delle 03:05 — tema: gli amici che avvisano, i tavoli che non restano vuoti)

### 119. «Non ci vado più» per ogni prenotazione, non solo il giorno prima — FATTA 6/12: bocciata due volte (8,0, 8,2, 7,0), terzo revisore 8,6 → ACCESA per tutti alle 10:05
- **6/12 alle 14:05 (minori):** la disdetta si conta solo dopo «L'hai mandata?» e si annulla dalle passate (torna «Richiesta inviata»). Due revisori (8,2; 8,6 con un conteggio da correggere): corretto, 6/12 alle 18:05: revisore nuovo 8,0 (un pulsante fuori dal riquadro a 320 px) → corretto → **8,6 APPROVATA**; «toglila» con conferma.
- **Problema:** PROBLEMI 46: chi prenota presto e cambia programma non avvisa; la disdetta già scritta compariva solo nei promemoria del giorno prima e del giorno stesso.
- **Cosa fa:** in Le mie prenotazioni, «Altro» → «Non ci vado più»: il messaggio per il locale già scritto, con WhatsApp, Chiama o Copia.
- **Da dove nasce:** TheFork e i gestionali puntano su caparre e penali; nessuna app di chi esce rende facile avvisare per tempo.
- **Valore per l'utente:** disdire costa un tocco, senza imbarazzo. **Per il ristoratore:** il tavolo torna libero giorni prima (evento `prenotazione_disdetta` con le ore di anticipo, già nel pannello).
- **Sforzo:** S. **Costo:** zero.

### 120. "Lo vuole un amico?": prima di disdire, passa il tavolo a un amico
- **Problema:** PROBLEMI 46: a dicembre un tavolo disdetto è un tavolo che serviva a qualcuno; tra amici spesso c'è chi lo vorrebbe.
- **Cosa fa:** nella disdetta, sopra il messaggio al locale, «Passalo a un amico»: WhatsApp con "Ho un tavolo per 4 da X sabato alle 21: lo vuoi?" e il link alla scheda; se l'amico dice sì, il messaggio al locale diventa "cambia il nome della prenotazione".
- **Da dove nasce:** nessuno: le app dei locali parlano solo col locale. Da noi gli amici ci sono già (Amici, «Ci andiamo?»).
- **Valore per l'utente:** non butta via un tavolo difficile da trovare. **Per il ristoratore:** il coperto non si perde affatto.
- **Sforzo:** S. **Costo:** zero. **Stato:** FATTA 6/12 (revisore 8,0 → corretto → **8,5 APPROVATA**): nella disdetta, solo a tavolo confermato.

### 121. "Anche gli amici" sulla mia mappa: i loro posti sopra i miei, gratis
- **Problema:** per decidere guardo due mappe (la mia e quella degli amici); Mapstr fa sovrapporre le mappe solo con l'abbonamento Plus (COMPETITOR 6/12).
- **Cosa fa:** in Mappa, sui Salvati, una pillola «＋ Amici»: i posti degli amici che non ho compaiono come puntini più piccoli accanto ai miei, con l'iniziale; un tocco apre la card con «＋» Salva.
- **Valore per l'utente:** una mappa sola per scegliere. **Per il ristoratore:** il passaparola diventa visibile sulla mappa.
- **Sforzo:** M (map-view è grande; i dati sono quelli di `/amici/mappa`). **Costo:** zero Google, nessuna apertura Mapbox in più. **Stato:** COSTRUITA 6/12 alle 10:05 (esito del revisore nel BACKLOG).

## 5/12/2026 (sabato notte, sessione delle 22:05 — tema: il social che ti avvisa quando serve)

### 117. "Novità per te" in Amici: il parere dell'amico quando serve — FATTA 5/12 notte
- **Problema:** PROBLEMI 43: il feed Amici è un elenco cronologico; il segnale utile ("Giulia ha provato proprio il posto che volevo provare") si perde tra gli altri salvataggi.
- **Cosa fa:** in cima ad Amici, al massimo 4 righe degli ultimi 30 giorni: un amico ha provato un tuo Da provare (con «👍 Consigliato» se è piaciuto); un amico vuole provare un posto che a te è piaciuto ("Consiglialo"); chi ha iniziato a seguirti e non ricambi, con "Segui anche tu".
- **Da dove nasce:** Beli e Instagram hanno una pagina "attività" generica; nessuno incrocia i posti degli amici con la tua lista Da provare.
- **Valore per l'utente:** decide prima e meglio, col parere di chi conosce. **Per il ristoratore:** il passaparola tra amici diventa misurabile (evento `amici_novita`).
- **Sforzo:** S. **Costo:** zero Google; una lettura in più (i miei tag).

### 118. Pallino "novità" sulla voce Amici della barra in basso — FATTA 6/12
- **Problema:** "Novità per te" si vede solo aprendo Amici.
- **Cosa fa:** un pallino corallo sulla voce Amici quando c'è una novità che non hai ancora visto (ricordato su questo telefono), come Instagram e Beli.
- **Valore per l'utente:** sa quando vale la pena aprire Amici. **Per il ristoratore:** nessuno diretto.
- **Sforzo:** S. **Costo:** zero Google; una lettura leggera all'apertura. **Stato proposto:** PRONTA.

## 5/12/2026 (sabato sera, sessione delle 18:05 — tema: il social diventa una mappa)

### 116. "La mappa degli amici": tutti i loro posti su una mappa sola — FATTA 5/12 sera
- **Problema:** il feed Amici mostra gli ultimi salvataggi uno dopo l'altro; per decidere "dove andiamo stasera, qui vicino" serve vederli sulla mappa (PROBLEMI 43/45: il social deve servire anche con pochi amici).
- **Cosa fa:** da Amici, "🗺️ I loro posti sulla mappa": i posti pubblici di chi segui che non hai ancora, corallo se ci sono stati, teal se vogliono andarci, l'iniziale dell'amico sul segnalino (o quanti amici). Filtro per amico. Tocco: la card del feed con verdetto e "＋" Salva tra i Da provare ("consigliato da").
- **Da dove nasce:** Mapstr fa vedere la mappa di un amico alla volta; Beli e Corner hanno elenchi. Noi tutti insieme, solo i posti nuovi per te, con il verdetto.
- **Valore per l'utente:** scoperta dal giro di fiducia, sulla mappa, senza cercare.
- **Valore per il ristoratore:** "salvato da 3 amici di chi guarda" è domanda qualificata, misurabile (evento `mappa_amici`).
- **Sforzo:** S. **Costo:** zero Google; una apertura Mapbox per visita (nel tetto).

## 5/12/2026 (sabato, CEO che chiude — tema: il primo giorno del social, e il regalo che diventa una serata)

### 113. "Inizia da qui" in Amici quando non segui nessuno — FATTA 5/12 notte (sotto l'invito già presente, "Intanto, scoperti a Roma")
- **Problema:** `PROBLEMI.md`, 45.
- **Cosa fa:** in Amici, con zero persone seguite, al posto del feed vuoto tre passi con la spunta: "Fai vedere la tua mappa" (foglio già fatto), "Invita 3 amici" (messaggio già scritto con il link della tua mappa), "Segui chi è già qui" (persone pubbliche della tua città); sotto, gli Scoperti della tua città, così la pagina non è mai vuota.
- **Da dove nasce:** Beli fa invitare 4 persone prima di entrare ([Demand Curve](https://www.demandcurve.com/newsletters/growth-newsletter-285)); Appetite e Zest riempiono il feed con creator e "Per te" ([TechCrunch](https://techcrunch.com/2026/06/10/zest-launches-a-restaurant-discovery-app-powered-by-where-people-actually-eat/)). Noi senza cancello: si entra subito, i passi aiutano.
- **Valore per l'utente:** sa cosa fare il primo giorno. **Per il ristoratore:** nessuno diretto (più persone = più domanda).
- **Sforzo:** S. **Costo Google/Haiku:** zero. **Stato proposto:** PRONTA.

### 114. "Ci sto! Quando?" sulla pagina del regalo — FATTA 5/12 notte (risposta con venerdì e sabato già proposti; "Salva" c'era già)
- **Problema:** `PROBLEMI.md`, 42 e 43: il regalo "Ti porto qui" arriva, ma la risposta torna su WhatsApp a voce e la serata non si fissa.
- **Cosa fa:** chi apre il link con "🎁 Ti porto qui" vede sotto due tocchi: "Ci sto! Quando?" (risposta già scritta, con due date da scegliere) e "Salvalo" (Da provare, "regalato da").
- **Da dove nasce:** nessuno dei siti di buoni ([Winedering](https://www.winedering.com/it/gift/esperienze-da-regalare-a-natale), Holidoit) lega il regalo al giorno della cena.
- **Valore per l'utente:** dal regalo al tavolo prenotato. **Per il ristoratore:** un tavolo da 2 già deciso.
- **Sforzo:** S. **Costo:** zero. **Stato proposto:** PRONTA.

### 115. Accesso con invito per il gruppo di prova (stile Beli)
- **Problema:** `PROBLEMI.md`, 45.
- **Cosa fa:** per il gruppo chiuso, si entra solo con il link di un amico già dentro; ogni persona ha 3 inviti. Crea gruppi di amici veri invece di utenti isolati.
- **Da dove nasce:** Beli ([Demand Curve](https://www.demandcurve.com/newsletters/growth-newsletter-285)), con critiche per l'attrito.
- **Sforzo:** M. **Costo:** zero. **Stato proposto:** **DA DECIDERE LORENZO** — "Per i primi tester vuoi l'accesso solo su invito di un amico, o aperto a tutti?"

### 107. "Cosa gli regalo?" — FATTA 5/12 notte
- Sul profilo di un amico "🎁 Un regalo per Giulia": fino a 3 dei suoi da provare più vecchi (tolti quelli già in "Tu e Giulia"), "Ti porto qui" manda la pagina del posto col regalo. Solo dati già pubblici sul suo profilo: nessun interruttore nuovo.

## 4/12/2026 (venerdì, CEO che chiude — tema: dal feed degli amici al tavolo)

### 111. "Ci andiamo insieme?" dalla card del feed — FATTA 4/12 sera
- **Problema:** `PROBLEMI.md`, 43: il social non porta a uscire.
- **Cosa fa:** sulla card di un posto nel feed Amici, dopo "Salva", un tocco "Ci andiamo?" apre WhatsApp verso l'amico con il messaggio già scritto ("Ho visto che vuoi provare X: ci andiamo sabato?") e il link alla scheda.
- **Da dove nasce:** Corner fa fare piani con gli amici dentro l'app ([DNYUZ](https://dnyuz.com/?p=225468)); noi senza chat nostra, sul canale che tutti usano già.
- **Valore per l'utente:** dal "lo voglio provare anche io" all'uscita in un tocco. **Per il ristoratore:** tavoli da due o più che nascono dal passaparola.
- **Sforzo:** S. **Costo Google/Haiku:** zero. **Stato proposto:** PRONTA.

### 112. "Ti hanno confermato?" il giorno dopo la richiesta, dal profilo — FATTA 4/12 sera
- **Problema:** `PROBLEMI.md`, 44.
- **Cosa fa:** se il prossimo tavolo è "In attesa di conferma" da più di 12 ore, la card del profilo chiede "Ti hanno risposto?" con Sì / Riscrivi (WhatsApp col messaggio di prima).
- **Da dove nasce:** nessuno lo fa per le prenotazioni fuori piattaforma (un terzo del totale in Italia, [Beverfood](https://www.beverfood.com/ristorazione-2025-prenotazioni-digitali-e-fidelizzazione/)).
- **Valore per l'utente:** nessun tavolo nel limbo. **Per il ristoratore:** meno doppie prenotazioni e no-show.
- **Sforzo:** S. **Costo:** zero. **Stato proposto:** PRONTA.

## 3/12/2026 (giovedì, CEO che chiude — tema: far partire il social, dal gusto in comune alla cena insieme)

### 108. "👍 da 2 amici su 3" sulla scheda del locale
- **Problema:** `PROBLEMI.md`, 43: il social parte vuoto e, quando c'è, non aiuta a scegliere.
- **Cosa fa:** nella scheda, la riga "Amici qui" diventa un giudizio: "👍 2 dei 3 amici che ci sono stati" (dai loro 👍/👎 pubblici), toccabile per vedere chi.
- **Da dove nasce:** Beli mostra un "friend rating", la media dei voti degli amici ([Stanford Daily, 1/2026](https://stanforddaily.com/2026/01/20/from-one-beli-to-another-bringing-the-social-aspect-back-to-eating-out/)); noi senza voto da 1 a 10, solo 👍/👎 già salvati.
- **Valore per l'utente:** il parere di chi conosci, in una riga. **Per il ristoratore:** il passaparola diventa visibile (in futuro nel suo pannello: "piace a N persone che si seguono").
- **Sforzo:** S. **Costo Google/Haiku:** zero. **Stato proposto:** **3/12 notte: COSTRUITA** («👍 A 2 amici su 3 è piaciuto» sulla scheda e sulla pagina del locale). Revisore 7,5 → 8,7 → singolare corretto → **APPROVATA**.

### 109. "Gusti in comune: 72%" sul profilo di una persona
- **Problema:** `PROBLEMI.md`, 43: chi seguire? Senza un perché, nessuno segue nessuno.
- **Cosa fa:** sul profilo di un altro, sotto il nome, "Gusti in comune" calcolato solo da dati veri: posti salvati da entrambi, 👍 sugli stessi posti, stessi tipi di locale amati. Sotto i 5 posti in comune non si mostra (niente numeri a caso).
- **Da dove nasce:** Beli ha un "Match Score" con gli amici ([App Store](https://apps.apple.com/app/id1478375386)). Lo usiamo anche in "Persone che potresti conoscere" per ordinare i suggeriti per gusto, non per popolarità (VISIONE).
- **Valore per l'utente:** sa di chi fidarsi. **Per il ristoratore:** nessuno diretto.
- **Sforzo:** M. **Costo Google/Haiku:** zero. **Stato:** FATTA (3/12 sera, «N posti in comune · N piaciuti a entrambi», senza percentuale). Resta: ordinare i suggeriti per gusto.

### 110. "Dove andiamo noi due?": i da provare in comune con un amico, verso il tavolo
- **Problema:** `PROBLEMI.md`, 43 e 41: si salva per conto proprio, poi a cena si decide da zero; il tavolo prenotato all'ultimo salta.
- **Cosa fa:** sul profilo di un amico, il pulsante "Noi due": i posti che vogliamo provare entrambi (o che uno ha provato con 👍 e l'altro vuole provare), aperti adesso, con "Prenota" e il messaggio già scritto per due.
- **Da dove nasce:** Corner fa seguire gli amici sulla mappa ([App Store](https://apps.apple.com/app/id1668282277)), ma nessuno incrocia le due liste per decidere una serata.
- **Valore per l'utente:** la serata decisa in 10 secondi. **Per il ristoratore:** un tavolo da due già deciso, prenotato in anticipo.
- **Sforzo:** S/M (le liste ci sono già: "In comune" del profilo pubblico + foglio Prenota). **Costo Google/Haiku:** zero. **Stato proposto:** **3/12 notte: COSTRUITA, "Tu e Giulia" sul profilo di un amico, revisore 7,5 → corretto → 8,7 APPROVATA** (PR #233).

## 2/12/2026 (mercoledì, CEO che chiude — tema: regalare una cena a Natale)

### 105. "Ti porto qui": regala un posto della tua mappa, senza soldi
- **Problema:** `PROBLEMI.md`, 42: il buono di un solo ristorante vincola, la carta generica non dice niente di te.
- **Cosa fa:** nella scheda di un salvato, nel menu "Condividi", la voce "Regalalo". Si sceglie una frase a tocco ("Ti porto qui", "Ci andiamo insieme", "Offro io") e si manda il link: chi lo apre vede la scheda con in cima "🎁 Lorenzo ti porta qui" e un tasto "Salva" (anche senza account). Niente pagamento, niente prezzo inventato: il verdetto e i fatti restano quelli della scheda.
- **Da dove nasce:** Winedering e i siti di esperienze vendono buoni a importo libero; nessuna app di scoperta trasforma un salvato in un regalo. È anche un modo di far entrare nuove persone (chi riceve salva e scopre l'app).
- **Valore per l'utente:** un regalo personale in 10 secondi, anche il 24 sera. **Per il ristoratore:** un tavolo da 2 già deciso.
- **Sforzo:** S (una voce nel foglio Condividi, un parametro nel link della scheda, una riga in cima). **Costo Google/Haiku:** zero (la scheda è già in cache o si apre come oggi).
- **Stato proposto:** **2/12 notte: COSTRUITA, APPROVATA 8,7 al primo revisore.** Il menu ⋯ della scheda ha "Regalalo"; la pagina pubblica mostra il regalo in cima.

### 106. Buono regalo del locale verificato, pagato nell'app
- **Problema:** `PROBLEMI.md`, 42.
- **Cosa fa:** il locale verificato attiva nel pannello "Buono regalo" (importi fissi 30/50/80 €); dalla scheda si compra con un partner di pagamento e si manda per messaggio; il locale lo vede nel pannello e lo segna usato.
- **Sforzo:** L (pagamenti, rimborsi, scadenze, contratti). **Costo:** commissioni del partner, da capire.
- **Stato proposto:** **DA DECIDERE LORENZO** — "Vuoi che studiamo i buoni regalo dei locali verificati per il Natale 2027, con un partner di pagamento?"

### 107. "Cosa gli regalo?": i "da provare" di un amico come idee regalo
- **Problema:** `PROBLEMI.md`, 42: chi regala non sa dove l'amico vorrebbe andare.
- **Cosa fa:** nel profilo di un amico (solo se il suo profilo è pubblico o siete amici), sotto le sue raccolte, la riga "🎁 Vuole provare: 3 posti" con i suoi "Da provare" più vecchi; da lì "Ti porto qui" (105). Chi non vuole mostrarli lo spegne con un tocco nelle impostazioni del profilo (spento di default per i profili privati).
- **Valore per l'utente:** un regalo azzeccato senza chiedere. **Per il ristoratore:** domanda già qualificata.
- **Sforzo:** S/M (dati già nel profilo; una riga, un interruttore di privacy). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA → **FATTA 5/12 notte** (#240; doppione della voce 107 più in alto, revisione 12/12), dopo la 105 (privacy: da aggiungere in `/privacy`, DA-FARE 11 resta a Lorenzo).

## 1/12/2026 (martedì, CEO che chiude — tema: le cene delle feste, chi non si presenta e il menu fisso)

### 103. "Anche alla carta": il locale verificato dice se nei giorni di festa si può ordinare alla carta
- **Problema:** `PROBLEMI.md`, 41: a Natale il 72,4% dei locali fa solo il menu fisso (FIPE 2025, 82 € a persona); chi vuole spendere meno o mangia poco telefona a tutti per chiedere se si può ordinare alla carta.
- **Cosa fa:** nel modulo "Menu delle feste" del pannello (90) una scelta in più: "Solo menu" / "Anche alla carta". In Stasera, nella riga del giorno di festa, e nella scheda: "🎄 Menu feste 65 € · anche alla carta · dice il locale". Senza risposta del locale non si dice niente (mai dedotto).
- **Da dove nasce:** guide e app di prenotazione mostrano il prezzo del menu delle feste, non se c'è un'alternativa (`COMPETITOR.md` 1/12).
- **Valore per l'utente:** il pranzo del 26 coi parenti senza 80 € a testa obbligati. **Per il ristoratore:** tavoli in più da chi il menu fisso non lo prenderebbe.
- **Sforzo:** S (una colonna in più accanto al menu delle feste, una parola nella riga). **Costo Google/Haiku:** zero.
- **Stato proposto:** **1/12 notte: COSTRUITA, APPROVATA 8,5 al primo revisore.** PRONTA, da fare prima del 18/12 (controllato il 1/12: "Com'è andata?" dopo ogni prenotazione esiste già, quindi non serve una domanda nuova dopo le feste).

### 104. "La caparra del 31": il locale verificato la chiede, l'utente la paga nell'app
- **Problema:** `PROBLEMI.md`, 41: chi non si presenta al cenone costa una sera intera; la carta "a garanzia" in Italia è poco usata.
- **Cosa fa:** nel pannello, solo per i giorni di festa, il locale verificato chiede una caparra (per esempio 20 € a persona, scalata dal conto). Chi prenota da Mapetite la paga con un partner di pagamento (Satispay è già in `PARTNER.md`) e vede le regole di disdetta prima di pagare.
- **Valore:** il locale riduce i tavoli vuoti; chi prenota ha la conferma scritta del posto.
- **Sforzo:** L (pagamenti, rimborsi, regole di disdetta, contratti). **Costo:** commissioni del partner, da capire.
- **Stato proposto:** **DA DECIDERE LORENZO** — "Studiamo la caparra per le feste 2027 coi locali verificati, tramite un partner di pagamento?"

## 30/11/2026 (lunedì, CEO che chiude — tema: gennaio, spendere poco e bere senza alcol)

### 100. "Senza alcol, ma buono": la riga sulla scheda quando le recensioni parlano di analcolici veri
- **Problema:** `PROBLEMI.md`, 40. A gennaio molti escono bevendo meno o niente e non sanno quali dei loro posti hanno mocktail o vini dealcolati seri.
- **Cosa fa:** sulla scheda, una riga "🍹 Senza alcol: «ottimi i cocktail analcolici» (recensione Google)" solo se una recensione lo dice davvero; sennò niente. Nella ricerca "cocktail analcolici" la riga sale in cima al motivo.
- **Da dove nasce:** Google ha `servesCocktails` ma niente sugli analcolici; Beli e Mapstr non ne parlano. Noi lo diciamo con la frase vera, come per il glutine (91).
- **Valore per l'utente:** non entra in un cocktail bar per poi bere acqua tonica.
- **Valore per il ristoratore:** chi investe in una carta analcolica viene trovato; nel pannello del locale verificato, più avanti, lo può dire lui.
- **Sforzo:** S (stessa via di `testoSulGlutine`: parole chiave sulle recensioni già scaricate, citazione esatta).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA. **30/11 sera: BOCCIATA quattro volte** (con le liste di parole restano falsi positivi e si perde metà delle lodi vere): la riga è tolta dalla scheda; si rifà con la conferma dell'AI frase per frase (come `glutineConfermato`) quando torna il credito.

### 101. "Il martedì da noi": la proposta del giorno vuoto, detta dal locale, a chi l'ha salvato
- **Problema:** `PROBLEMI.md`, 40. Il sabato si riempie da solo, martedì e mercoledì no; il locale fa un menu fisso nei giorni deboli ma lo sa solo chi lo segue sui social.
- **Cosa fa:** nel pannello del locale verificato il titolare scrive una proposta per un giorno della settimana ("Martedì: pasta e vino 18 €"); in Stasera quel giorno compare come riga sotto il locale, solo a chi l'ha salvato, con "dice il locale".
- **Da dove nasce:** TheFork fa sconti in due Festival all'anno (primavera e autunno), non nel giorno vuoto del singolo locale; noi lo portiamo a chi ha già scelto quel posto.
- **Valore per l'utente:** un motivo concreto per andarci martedì, dai propri salvati.
- **Valore per il ristoratore:** riempie i giorni deboli senza sconti a commissione; è la "domanda qualificata" del piano Growth.
- **Sforzo:** M (campo nel pannello come il menu delle feste, 90; riga in Stasera come `MenuFesteRiga`).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA. **30/11 sera: FATTA, in produzione** (approvata 8,6 al terzo revisore; proposta da un elenco fisso, niente testo libero; riga in Stasera quel giorno, riquadro del titolare nella scheda; vale 8 settimane; migrazione `20261130_proposta_giorno.sql` applicata).

### 102. "Gennaio leggero": i tuoi salvati mai provati fino a €€
- **Problema:** `PROBLEMI.md`, 40. Dopo le feste si vuole spendere poco, ma si torna nel solito posto.
- **Cosa fa:** dal 7 al 31 gennaio, in cima ai Salvati, una fila "Da provare, fino a €€" con i posti salvati mai visitati e prezzo Google fino a €€ (senza prezzo noto restano fuori dalla fila, mai indovinati).
- **Da dove nasce:** Mapstr e Places filtrano per prezzo ma non ricordano cosa non hai ancora provato; noi uniamo le due cose nel momento giusto.
- **Valore per l'utente:** riscopre i posti salvati nel mese in cui conta il conto.
- **Valore per il ristoratore:** clienti nuovi nel mese più vuoto.
- **Sforzo:** M. Controllato il 30/11: i salvati hanno "visitato" ma non il prezzo Google (non si può tenere sui nostri server, termini Google 3.2.3(b)); si parte dal prezzo detto dal locale verificato (`prezzo-locale`) e dal prezzo letto nell'ultima ricerca nel telefono, mai indovinato.
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA. **1/12 notte: COSTRUITA in Salvati, APPROVATA 8,5 al primo revisore** (prezzo: il livello Google già mostrato nell'app, senza prezzo resta fuori).

## 29/11/2026 (domenica, CEO che chiude — tema: i giorni di festa e la cena dell'ufficio)

### 97. "Aperto a Natale?": i tuoi salvati aperti nei giorni di festa, detto da Google o "non ancora noto"
- **Problema:** `PROBLEMI.md` 39: tra il 24 dicembre e il 6 gennaio non sai chi dei tuoi posti è aperto; gli orari normali di Google, prima della settimana giusta, dicono "aperto" anche dove il 25 è chiuso.
- **Cosa fa:** dal 18/12 al 6/1, in "Stasera dove andiamo?" e nel filtro "Aperto a…" compaiono i giorni di festa vicini ("Il 24 sera", "Il 25 a pranzo", "Il 31 sera", "Il 1° a pranzo"). Per ogni salvato tre casi: "Aperto il 25 alle 13 · orari delle feste di Google"; "Chiuso il 25 · orari delle feste di Google"; "Orari delle feste non ancora noti: chiama" con il tasto Chiama. Mai dedotto dagli orari di tutti i giorni per un giorno di festa. Se il locale verificato ha il menu delle feste (90) per quel giorno, la riga lo aggiunge ("menu 65 € · lo dice il locale"). Ordine per gusto, mai per recensioni.
- **Da dove nasce:** Google Maps mostra gli orari delle feste un posto alla volta; le guide di Natale e Capodanno elencano i locali famosi a fine dicembre (`COMPETITOR.md` 29/11). Nessuno risponde a "chi dei **miei** posti è aperto il 26?". Google dà `currentOpeningHours.specialDays` per i 7 giorni successivi ([riferimento Places API](https://developers.google.com/maps/documentation/places/web-service/reference/rest/v1/places)): per questo i giorni compaiono solo quando Google li copre, e fuori finestra diciamo "non ancora noto".
- **Valore per l'utente:** il pranzo del 26 o il dopocena del 31 scelti in pochi secondi tra i posti che già voleva provare, senza telefonare a cinque locali. **Per il ristoratore:** chi resta aperto nei giorni di festa viene trovato da chi l'ha salvato; un motivo per tenere aggiornati gli orari su Google (e per verificare il locale e mettere il menu delle feste).
- **Sforzo:** S/M (aggiungere `specialDays` alla richiesta degli orari già usata da "Fra 2 ore", 84, e alla Text Search; una funzione "aperto in quel giorno solo se Google lo copre"; tre scelte di giorno legate alla data; una riga per salvato). **Costo Google/Haiku:** zero chiamate in più: è un sotto-campo degli orari già chiesti, stessa fascia di prezzo (da ricontrollare sul listino prima di costruire); Haiku zero. Gli orari si mostrano e basta, mai salvati (termini Google, 3.2.3(b)).
- **Stato proposto:** PRONTA, da costruire **prima del 18/12** (in demo: data di prova con `&oggi=2026-12-20` e una risposta Google registrata). **29/11 (sessione 10:05): COSTRUITA in "Stasera dove andiamo?", APPROVATA 8,5 al secondo revisore**; **minori (filtro della ricerca coi giorni di festa, menu delle feste nella card di Stasera, frase unica) APPROVATI 8,6 al quinto revisore il 29/11 alle 18:05** (il primo 7,5: il 25 stesso "Alle 13" diceva aperto dagli orari di tutti i giorni; riga spezzata; corretti). Listino controllato: `specialDays` e telefono sono della stessa fascia degli orari già letti (zero costi in più). Il giorno di festa stesso anche "Adesso" e le ore di oggi seguono gli orari delle feste. **29/11 (sessione 14:05): minori COSTRUITI ma BOCCIATI quattro volte sul design (4,0 / 8,0 / 7,8 / 8,2), non uniti; corretti, serve il quinto revisore** — nel filtro "Aperto quando?" della ricerca i giorni di festa (il giorno prima "Domani a pranzo/cena" lasciano il posto alla festa; nei giorni di festa anche "Stasera alle 21" segue solo gli orari delle feste; `currentOpeningHours.specialDays` aggiunto alla Text Search, stessa fascia, zero costi); card dei risultati "Aperto il 25 a pranzo" o "Orari delle feste non noti", mai "Aperto ora"; in Stasera la riga "🎄 Menu feste 65 € · bevande incluse · dice il locale" e una sola frase se nessuno ha gli orari delle feste.

### 98. "Chiedi un preventivo": la richiesta per la tavolata pronta da mandare al locale
- **Problema:** `PROBLEMI.md` 39: per la cena dell'ufficio chi organizza telefona a più locali e ripete ogni volta le stesse cose; il locale riceve richieste a metà ("siamo una ventina, a dicembre").
- **Cosa fa:** sulla scheda, solo nel contesto di gruppo (dal voto 56, da una lista di gruppo o cercando "per 12"), un tasto "Chiedi un preventivo". Un foglio con quattro campi a tocco: giorno (o due date alternative), persone, budget a testa (fasce, "non so"), esigenze (diete prese dai gusti dei membri del gruppo che l'hanno detto, solo come numero: "2 vegetariani, 1 senza glutine"). Il messaggio è pronto e lo manda **l'utente** dal suo WhatsApp o dalla sua email al contatto del locale (come "Non vado più"). Se il locale verificato ha detto le regole per le tavolate (95) o il menu delle feste (90), il foglio le mostra prima dell'invio. Nella pagina del voto, accanto a ogni candidato: "Preventivo chiesto il 2/12" (segnato a mano da chi organizza), per non chiedere due volte.
- **Da dove nasce:** TheFork e i gestionali prenotano un tavolo, non chiedono un preventivo di gruppo; le piattaforme di eventi aziendali lavorano con le location grandi (`COMPETITOR.md` 29/11). Nessuno fa partire la richiesta dai posti che il gruppo ha già scelto.
- **Valore per l'utente:** tre preventivi chiesti in due minuti, tutti con le stesse informazioni, e un confronto vero nel voto. **Per il ristoratore:** richieste complete (giorno, numero, budget, diete) invece di telefonate a metà; più tardi, nel pannello, "richieste di preventivo arrivate da Mapetite" (solo conteggi da 3 in su, come la proposta 3).
- **Sforzo:** S (un foglio, un testo composto, link `wa.me`/`mailto:`/tel già usati; una colonna "preventivo chiesto" sui candidati del voto). **Costo Google/Haiku:** zero (il telefono del locale arriva già dalla scheda; nessuna chiamata nuova).
- **Stato proposto:** PRONTA, da costruire **subito** (le cene aziendali si chiudono nella prima metà di dicembre, `PROBLEMI.md` 36). **29/11 notte (sessione 03:05): COSTRUITA nella pagina del voto, APPROVATA 8,6 al secondo revisore** (il primo 7,5: pasto ricavato dall'ora, senza telefono solo Copia; corretti). Accesa per tutti. Nel foglio niente riga delle tavolate (95 spenta).

### 99. "Regala una cena": un buono per un posto della lista di chi lo riceve
- **Problema:** `PROBLEMI.md` 39 e 35: a Natale si regalano cene, ma il buono generico finisce in un posto che non interessa, o non si usa; il ristoratore piccolo non ha un buono regalo online.
- **Cosa fa:** apri la lista condivisa di un amico (o una raccolta pubblica), scegli un suo "Da provare" e regali "una cena da 60 €" lì. L'amico riceve un link: "Ti hanno regalato una cena da Trattoria X, che avevi salvato". Il pagamento va al locale tramite un partner di pagamento (Satispay è già in `PARTNER.md`); il locale verificato accetta i buoni dal pannello. Solo locali verificati che hanno detto sì.
- **Da dove nasce:** i buoni regalo delle piattaforme valgono su tutta la rete e spingono i locali più visibili; nessuno regala il posto che la persona aveva già scelto. È il "ritrovarlo nel momento giusto" (VISIONE) trasformato in regalo.
- **Valore per l'utente:** un regalo che colpisce perché ricorda cosa voleva provare l'amico. **Per il ristoratore:** incasso anticipato a dicembre e un cliente nuovo che arriva già convinto; pagherebbe una piccola commissione sul buono.
- **Sforzo:** L (pagamenti, scadenze e rimborsi dei buoni, regole fiscali, contratto con il partner e con i locali). **Costo Google/Haiku:** zero; costi del partner di pagamento da capire.
- **Stato proposto:** **DA DECIDERE LORENZO** — "Vuoi che studiamo i buoni regalo per i locali verificati (con Satispay o un altro partner) per il Natale 2027?"

## 28/11/2026 (sabato, CEO che chiude — tema: la tavolata di dicembre, dopo il voto)

### 94. "Chi viene?": il link del voto diventa la conferma, e il numero giusto arriva al locale
- **Problema:** `PROBLEMI.md` 38: in tavolata il numero cambia fino all'ultimo e il locale prepara per chi non arriva; il voto (56) sceglie il posto ma non dice chi c'è davvero.
- **Cosa fa:** quando chi organizza risponde "Sì" a "L'hai prenotato?" sul vincitore, lo stesso link del voto mostra a tutti "Cena da Mario, ven 19 alle 20:30 · Ci sei? Sì / No" (un tocco, basta il nome, senza app come nel voto). Chi organizza vede "7 sì · 2 no · 3 senza risposta". Se i sì scendono sotto il numero prenotato, una sola riga: "Avvisa il locale: siete in 7" con il messaggio pronto (WhatsApp o chiamata, come "Non vado più"). Il giorno prima, chi non ha risposto vede la domanda in cima al link.
- **Da dove nasce:** i sondaggi di WhatsApp non sono legati alla prenotazione; TheFork e i gestionali vedono solo il numero detto da chi prenota; Ask Maps (ora anche in Italia, `COMPETITOR.md` 28/11) ragiona sui salvati di una persona sola. Nessuno collega il gruppo al tavolo.
- **Valore per l'utente:** chi organizza smette di contare i messaggi in chat e non fa brutte figure col locale. **Per il ristoratore:** sa ore prima che arrivano in 7 e non in 12; dopo, nel pannello, "tavolate da Mapetite avvisate in tempo" (solo conteggi da 3 in su, come la proposta 3).
- **Sforzo:** S/M (una colonna di stato sulla pagina del voto già esistente, una tabella "ci sono / non ci sono" con gli stessi limiti anti-abuso dei voti, una riga e un messaggio pronto; riuso di `Disdetta`). **Costo Google/Haiku:** zero.
- **Stato:** FATTA il 28/11 (sessione 10:05, approvata 8,5). Era: PRONTA, da costruire **prima di metà dicembre** (le cene aziendali si concentrano nelle due settimane prima del 24, `PROBLEMI.md` 36). In demo: un voto di prova già chiuso.

### 95. "Per le tavolate": le regole del locale per i gruppi, dette dal locale
- **Problema:** `PROBLEMI.md` 38: alcuni locali chiedono caparra o penali fino a 250 € per disdette a meno di 48 ore, altri no; chi prenota per 10 lo scopre al telefono o quando è tardi.
- **Cosa fa:** nel pannello del locale verificato tre campi a tocco: "Tavolate fino a N persone", "Caparra da N persone in su: sì / no", "Disdetta senza costi fino a 24 / 48 ore prima". Sulla scheda la riga compare **solo** nel contesto di gruppo (dal voto 56, da una lista di gruppo o con "per 8" nella ricerca): "Tavolate fino a 14 · caparra da 10 · disdici entro 48 ore · lo dice il locale". Nel promemoria della prenotazione di gruppo: "Disdetta senza costi fino a mercoledì alle 20:30". Niente testo libero; senza dati la riga non c'è (mai indovinata dalle recensioni).
- **Da dove nasce:** stesso riquadro unico del titolare di 65, 90 e 92. Nella 90 i gruppi erano stati tolti per tenere corta la riga: qui stanno in una riga a parte, visibile solo a chi organizza una tavolata. TheFork e i gestionali gestiscono la caparra, ma non dicono la regola prima della scelta.
- **Valore per l'utente:** sceglie sapendo già cosa rischia; il promemoria con la scadenza aiuta a disdire in tempo. **Per il ristoratore:** meno discussioni sulla caparra, meno tavolate disdette tardi; un motivo concreto per verificare il locale a dicembre.
- **Sforzo:** S (tre colonne nel profilo del locale verificato, un modulo nel pannello, una riga condizionata nella scheda, una frase nel promemoria). **Costo Google/Haiku:** zero.
- **Stato:** COSTRUITA il 28/11 (sessione 14:05), bocciata due volte (8,5 e 8,5, per "30 euro" letto come persone, corretto), **spenta per tutti dietro `?beta=tavolate`**: serve un terzo revisore nuovo. Costruita come proposta, con caparra "mai" o "da N persone" e disdetta 24/48/72 ore; la riga compare nella scheda cercando o prenotando per 6 o più e nella pagina del voto (prima del tavolo le regole, dopo la scadenza della disdetta con data e ora). Il promemoria in /prenotazioni resta da fare. Era: PRONTA. Non incassa niente: dice solo la regola. **28/11 sera:** terzo revisore nuovo 8,5 ma bocciata ("per 30 a cranio", "per 12 portate", "tavolo 12" ancora letti come persone). Corretto alla radice: la riga "Siete in N" compare solo se dopo il numero c'è un confine sicuro (fine frase, persone/amici, zona, giorno, ora); niente doppione del massimo; disdetta giusta anche col cambio d'ora; promemoria in /prenotazioni. **Resta spenta** (tre bocciature): serve un quarto revisore nuovo. **28/11 notte (sessione 22:05):** quarto revisore 8,5 bocciata (prezzi e minuti senza unità: "per 18 e 50 a testa", "consegna in 30", "per 30 in due"); corretta con la parola di persone obbligatoria; quinto revisore 8,5 bocciata ("siamo 8 coppie", "io e 7 amici"); corretta; sesto revisore 8,5 bocciata ("15 colleghi e 2 clienti", "8-10 persone", "sala fino a 30 persone"). **Decisione del CEO:** dalla ricerca la riga mostra solo le regole del locale (con il massimo), mai "Siete in N"; il numero e "siete troppi" solo da un dato vero (prenotazione, tavolo del voto). Promemoria: rosso solo sulla scadenza. Resta spenta: serve un revisore nuovo sulla regola nuova. **29/11 notte (sessione 03:05):** settimo revisore 8,5 bocciata (nell'assistente "Siete in 15" dalla frase), corretta; ottavo 8,0 bocciata (con la correzione la riga spariva nell'assistente), corretta. Ora il numero dalla frase non si mostra in nessun ingresso. Resta spenta: serve un nono revisore. **2/12 notte:** nono revisore 8,5 bocciata (assistente: "12 coperti" letti come persone; "trattoria per 8 persone" senza riga), corretta; decimo 8,5 bocciata (in prenotazione "per 6" senza riga), corretta. Resta spenta: serve un undicesimo revisore.

### 96. Caparra della tavolata divisa tra chi viene
- **Problema:** `PROBLEMI.md` 38: la caparra riduce i no-show (12,8% contro 5,4%, dato di settore), ma per un gruppo la anticipa una persona sola, che poi deve rincorrere gli altri.
- **Cosa fa:** con un partner di pagamento (Satispay è già in `PARTNER.md`), chi risponde "Ci sono" alla 94 versa la sua quota della caparra; il locale riceve la caparra intera. Se qualcuno disdice in tempo (regola della 95), la sua quota torna.
- **Da dove nasce:** TheFork e Zenchef chiedono la carta a chi prenota, non dividono tra i partecipanti; nessuna app di scoperta lo fa.
- **Valore per l'utente:** nessuno anticipa per tutti. **Per il ristoratore:** tavolate garantite senza fare il cassiere.
- **Sforzo:** L (pagamenti, rimborsi, contratti con il partner e con i locali). **Costo Google/Haiku:** zero; costi del partner di pagamento da capire.
- **Stato proposto:** **DA DECIDERE LORENZO** — "Vuoi che prepariamo con Satispay una bozza per la caparra di gruppo divisa tra i partecipanti?"

## 27/11/2026 (venerdì, CEO che chiude — tema: mangiare fuori senza glutine, senza rischi)

### 91. "Per chi è celiaco": una riga onesta sulla scheda, con la frase o con "nessuno ne parla"
- **Problema:** `PROBLEMI.md` 37: il celiaco non sa dove mangiare tranquillo; oggi il ✓ "senza glutine" compare solo quando le recensioni ne parlano bene, e il silenzio non si distingue dall'assenza di prova.
- **Cosa fa:** solo per chi ha "Senza glutine" tra i gusti (o lo scrive nella ricerca), sulla scheda una riga fissa sotto il verdetto. Tre casi: "✓ 3 recensioni ne parlano bene" con la frase (come "Come lo sai?", 18); "⚠️ una recensione parla di contaminazione" con la frase; "Nessuna recensione ne parla: chiedi al locale" con il tasto Chiama. Mai scritto "sicuro" o "adatto ai celiaci": solo cosa dicono le recensioni. L'ordine dei risultati non cambia per popolarità; un ⚠️ sposta il posto in fondo solo se la ricerca chiedeva il senza glutine (regola già approvata sui requisiti espliciti).
- **Da dove nasce:** Google e TheFork hanno il filtro "senza glutine" ma non dicono quanto è sicura la prova; AIC Mobile elenca i locali AFC ma non i posti che hai salvato tu. Nessuno dice "non lo sappiamo". È il verdetto che non inventa (VISIONE).
- **Valore per l'utente:** capisce in un colpo d'occhio se fidarsi, chiedere o lasciar perdere; chi esce con un amico celiaco sceglie senza imbarazzi. **Per il ristoratore:** chi cucina bene senza glutine viene trovato da chi lo cerca, anche senza la scritta sul menu (il 68% dei locali non AFC non la usa, `PROBLEMI.md` 37).
- **Sforzo:** S/M (le recensioni sono già nella Text Search; un campo in più nella sintesi Haiku, "glutine": bene / contaminazione / niente, con la frase esatta presa dalla recensione e controllata come le altre prove; una riga nella scheda). **Costo Google/Haiku:** Google zero; Haiku poche decine di token in più per sintesi, solo per chi ha il gusto attivo.
- **Stato proposto:** PRONTA. **27/11 sera:** costruita a regole, bocciata due volte (7,5 e 7,5), corretta e spenta dietro `?beta=celiaco`; prossimo passo: ✓ solo con la conferma dell'AI (vedi BACKLOG). **28/11:** seconda versione (✓ solo con la conferma dell'AI su tutte le recensioni lette; testi dell'AI sul glutine nascosti senza ✓; niente citazione per "ne parla"): prova AI 0 ✓ falsi su 71 trabocchetti; due revisori nuovi 6,5 e 8,0, tutto corretto: **resta spenta**, serve un terzo revisore. **28/11 sera:** terzo revisore nuovo 6,5, bocciata: punti forti delle card non filtrati sul glutine ("Ottimo per celiaci" accanto a un avviso), testi dell'AI visibili quando manca la riga 🌾 (scheda aperta da Salvati), rassicurazioni non prese ("ideale", "tranquillo", "certificato AIC", "coeliac"), recensioni oltre 600 caratteri tagliate prima dell'AI (l'avviso in fondo si perde). Resta spenta; da rifare con il filtro applicato a ogni testo dell'AI di quel locale, ovunque compaia. **28/11 notte (sessione 22:05):** terza versione (un filtro unico sui testi dell'AI, regole più severe, recensioni intere all'AI) bocciata dal quarto revisore 7,5 (13 ✓ falsi su 44 casi nuovi, rassicurazioni implicite, schermate fuori dalla mappa senza filtro). Quarta versione: con la riga accesa l'AI non parla mai di glutine, celiaci, intolleranze, frumento o contaminazioni, nemmeno accanto al ✓ (lo dice solo la riga 🌾 con la frase copiata); filtro anche in Stasera, Sorprendimi, assistente, Salvati brevi, raccolte, pagina del locale; regole: ogni segno di "dopo" e i sintomi tolgono il ✓; 0 ✓ falsi dalle regole sui 157 casi dei revisori. Resta spenta dietro `?beta=celiaco`. **29/11 notte (sessione 03:05), quinta versione alla fonte:** con la riga accesa ogni testo dell'AI che nomina glutine, celiaci o diete sparisce per intero (niente più taglio frase per frase, niente promesse orfane); la card e la scheda non ripiegano mai su una sintesi Google o una recensione che ne parla (le recensioni restano intere solo nella sezione "Cosa dicono"); la scelta `?beta=celiaco` va anche in un cookie, così la pagina del locale, le raccolte e "Chiedi ai tuoi posti" / "Dai tuoi salvati" la vedono; filtro anche nel salvataggio dal reel, nel profilo pubblico e sempre nell'anteprima di condivisione. **Resta spenta:** la conferma dell'AI del ✓ non è ancora provata dal vivo (credito Anthropic a zero). Stessa sessione: due revisori 7,0 e 7,0 (parole su diete e rassicurazioni sempre nuove; rimando al posto del verdetto solo nella card). **Decisione del CEO:** il filtro a regole non converge; la prossima versione fa scrivere all'AI un verdetto che non parla di glutine quando la riga è accesa (serve il credito).

### 92. "Il locale dice: senza glutine" nel pannello del titolare
- **Problema:** `PROBLEMI.md` 37: molti locali preparano piatti senza glutine ma non lo scrivono; il celiaco deve telefonare.
- **Cosa fa:** nel pannello del locale verificato tre scelte a tocco: "Piatti senza glutine: sì / su richiesta / no", "Preparati a parte: sì / no", "Socio AFC di AIC: sì / no". Sulla scheda, nel riquadro unico del titolare (come 65 e 90): "Senza glutine su richiesta, preparati a parte · lo dice il locale". Niente testo libero. Se le recensioni dicono il contrario (⚠️ della 91) si vedono tutte e due: il locale non può coprire una recensione.
- **Da dove nasce:** il "Il locale dice" (65) e il menu delle feste (90) hanno funzionato come strada per fatti che le recensioni non danno. TheFork chiede al locale le diete in modo generico; nessuno mette accanto la parola del locale e quella dei clienti.
- **Valore per l'utente:** sa prima cosa aspettarsi. **Per il ristoratore:** un motivo concreto per verificare il locale; i clienti celiaci tornano (e portano gli amici) dove si sentono sicuri.
- **Sforzo:** S (tre colonne nel profilo del locale verificato, un modulo nel pannello, una riga nella scheda). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA (dal vivo serve un locale verificato; in demo con il locale di prova). "Socio AFC" è dichiarato dal locale e va scritto come tale, finché non c'è un accordo con AIC (93). **28/11: FATTA, in produzione** (revisore 8,5; migrazione `20261128_glutine_locale` applicata).

### 93. Il segno "AFC" di AIC sulla scheda, con un accordo con l'Associazione Italiana Celiachia
- **Problema:** `PROBLEMI.md` 37: il 55% dei celiaci preferisce i locali della rete AFC (oltre 4.500), ma l'elenco sta in un'app a pagamento per chi non è socio, separata da dove le persone salvano i posti.
- **Cosa fa:** con un accordo, sulle schede dei locali della rete AFC un segno "AFC · Associazione Italiana Celiachia" con link all'app AIC; nella ricerca con "senza glutine", la pillola "Solo AFC". Il segno viene da AIC, non da noi e non dalle recensioni.
- **Da dove nasce:** stessa strada della Chiocciola Slow Food (proposta 57): un segnale di qualità dato da persone, non dalla popolarità. Nessuna app per chi esce lo mostra accanto ai posti salvati.
- **Valore per l'utente:** la garanzia AIC dove già sceglie. **Per il ristoratore:** i locali AFC trovati da chi li cerca; per AIC più visibilità della rete e dell'app.
- **Sforzo:** M dopo l'accordo (un elenco da AIC collegato ai Place ID, un segno, una pillola). Niente lettura delle loro pagine senza accordo. **Costo Google/Haiku:** zero.
- **Stato proposto:** **DA DECIDERE LORENZO** — "Vuoi che Roberto scriva ad AIC (bozza in `PARTNER.md`) per mostrare il segno AFC sulle schede?"

## 26/11/2026 (giovedì, CEO che chiude — tema: la cena delle feste, scelta in gruppo)

### 88. "Piace già a 3 di voi": nella lista di gruppo, i posti che i membri hanno già salvato
- **Problema:** `PROBLEMI.md` 36: la cena delle feste si sceglie in tanti e un mese prima, e nessuno decide. Oggi in una lista di gruppo si parte vuoti e qualcuno deve proporre a mano.
- **Cosa fa:** in cima a una lista di gruppo, una riga "Piace già a più di voi" con al massimo 3 posti salvati da almeno 2 membri (o segnati "Ci sono stato" con 👍), con "Salvato da Giulia e Marco". Un tocco: "Proponi" lo mette nella lista; da lì "Manda al gruppo" (56) fa votare. Mai i posti con il lucchetto "Solo per me" (59), mai quelli 👎 da qualcuno; con meno di 2 posti in comune la riga non compare.
- **Da dove nasce:** Google Ask Maps cerca nei salvati di una sola persona (`COMPETITOR.md`, 26/11); Beli confronta i gusti con il "Match Score", Corner e Mapstr mostrano le liste degli amici. Nessuno incrocia i salvati di un gruppo per dire dove andare insieme. È gusto condiviso, non popolarità: conta quanti del gruppo lo vogliono, non quante recensioni ha.
- **Valore per l'utente:** la tavolata decisa partendo da posti che piacciono già, in un minuto. **Per il ristoratore:** gruppi che arrivano già convinti; dopo, nel pannello, "Proposto in 4 liste di gruppo" (solo conteggi da 3 in su).
- **Sforzo:** S/M (salvataggi e membri dei gruppi già nel database; una query lato server, una riga nella vista del gruppo; revisione di privacy: i salvati dei membri non lasciano il server, si mostrano solo quelli in comune, come "In comune" sul profilo). **Costo Google/Haiku:** zero (foto nella quota di 200, altrimenti emoji).
- **Stato proposto:** PRONTA. **FATTA il 27/11 notte, accesa** (secondo revisore 8,7): "Già salvati da più di voi", solo numeri, solo profili pubblici, conta solo il proprio "Non fa per me" (migrazione `20261127_in_comune_gruppo`).

### 89. "Le feste si prenotano adesso": dal 1 al 20 dicembre, i tuoi 3 posti per la tavolata
- **Problema:** `PROBLEMI.md` 36: le tavolate di Natale si prenotano circa un mese prima e a metà dicembre i posti sono pieni (Zero, Gambero Rosso). Chi aspetta trova tutto esaurito.
- **Cosa fa:** dal 1 al 20 dicembre, in cima a Salvati una sola card "Cena delle feste? Si prenota adesso" con 3 posti scelti dai tuoi: prima quelli dove sei stato con 👍, poi i "Da provare" in raccolte con parole di gruppo o festa ("amici", "colleghi", "compleanno"); ordine per gusto, mai per recensioni. Sotto, "Manda al gruppo" (56) e "Prenota" dove c'è già. "Non quest'anno" la chiude fino a dicembre prossimo. Senza almeno 2 posti adatti la card non compare.
- **Da dove nasce:** TheFork e Google mostrano i menu di Natale dei locali famosi; Mapstr e Corner non ricordano niente. Noi partiamo dai posti che la persona ha già scelto, nel momento giusto (VISIONE: "ritrovarlo nel momento giusto").
- **Valore per l'utente:** la cena delle feste sistemata prima che sia tardi, da posti che già conosce o vuole provare. **Per il ristoratore:** tavolate prenotate presto da chi lo ama già.
- **Sforzo:** S (salvati, visite, 👍 e nomi delle raccolte già nel database; una card, un controllo di date, un "chiudi" in memoria del telefono). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA, da costruire **prima del 1/12**. In demo: si mostra cambiando la data di prova. **Costruita il 26/11** (sessione delle 03:05): riga in cima a Salvati che si apre, "Manda al gruppo" e "Non quest'anno"; "Prenota" sta nella scheda del posto. Bocciata due volte (7,5 e 7), corretta, **spenta** dietro `?beta=feste` (demo: `&oggi=2026-12-05`); serve un revisore nuovo prima del 1/12. **26/11 sera: terzo revisore 8,6, APPROVATA, accesa per tutti** (con la città detta nella riga quando i salvati sono in più città, "Feste di compleanno" non conta, "Cena di fine anno" e "Cena aziendale" sì).

### 90. "Menu delle feste" detto dal locale nel pannello
- **Problema:** `PROBLEMI.md` 36: il 72,4% dei locali punta su menu tutto compreso per Natale, 82 € a persona in media nel 2025 (analisi FIPE, [Gambero Rosso](https://www.gamberorosso.it/notizie/attualita/pranzo-natale-2025-ristorante-prezzi-analisi-fipe/)), ma chi ha salvato il posto non lo sa e deve chiamare.
- **Cosa fa:** nel pannello del locale verificato, "Menu delle feste": giorni (24, 25, 31 dicembre, 1 gennaio), prezzo a persona, bevande incluse sì/no, posti per gruppi fino a N. Sulla scheda una riga "Menu di Natale: 65 € · lo dice il locale" (stesso stile di "Il locale dice", 65). La riga sparisce da sola dopo il 6 gennaio. Niente testo libero da interpretare, niente recensioni.
- **Da dove nasce:** la 86 è stata fermata perché le recensioni non bastano; il prezzo detto dal locale era la strada indicata. TheFork mostra le offerte dei locali, ma non a chi li aveva già salvati.
- **Valore per l'utente:** sa quanto spende prima di proporlo al gruppo. **Per il ristoratore:** il menu delle feste davanti a chi lo vuole già provare; il primo motivo concreto per verificare il locale a dicembre.
- **Sforzo:** S/M (una tabella piccola o colonne nel profilo del locale verificato, un modulo nel pannello, una riga nella scheda). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA (serve almeno un locale verificato per vederla dal vivo; in demo con il locale di prova). **Costruita il 26/11 sera:** pannello (giorni, prezzo a persona, bevande; i gruppi tolti dopo il primo revisore per tenere corta la riga) e riga nel riquadro unico del titolare sulla scheda e sulla pagina pubblica, al posto del prezzo di tutti i giorni finché restano giorni delle feste. Migrazione `20261126_menu_feste`. **Accesa per tutti il 27/11** (quarto revisore 8,6).

## 25/11/2026 (mercoledì, CEO che chiude — tema: cene che devono valere la pena, e il riepilogo dell'anno)

### 86. "A pranzo costa meno": il menu del pranzo detto dalle recensioni, con la frase
- **Problema:** `PROBLEMI.md` 35: il 53% degli italiani prevede di tagliare la spesa al ristorante in questo trimestre (Confesercenti-Ipsos, 2/11/2026) e il pranzo cresce più della cena (FIPE, settembre 2026). Chi ha un posto in "Da provare" che costa troppo per una cena non sa che a pranzo si può provare spendendo meno.
- **Cosa fa:** sulla scheda, quando le recensioni Google già scaricate citano un menu del pranzo o del giorno con un prezzo ("menu pranzo a 15 €", "business lunch"), una riga "A pranzo: menu da 15 € · lo dice una recensione" che si apre sulla frase originale. In "Stasera dove andiamo?" con "Alle 13", quei salvati mostrano la stessa riga. Se le recensioni non lo dicono, la riga non c'è (mai stimato, mai inventato).
- **Da dove nasce:** TheFork mostra sconti decisi dal locale; Mapstr, Corner, Beli e Places non dicono niente del pranzo. Noi lo prendiamo dalla prova (le recensioni), come i ✓ dei requisiti.
- **Valore per l'utente:** prova il posto che sognava spendendo la metà, senza sorprese. **Per il ristoratore:** il pranzo, la fascia che cresce, mostrato a chi lo ha già salvato; dopo, dal pannello potrà confermarlo lui ("Il locale dice", come la 65).
- **Sforzo:** S/M (regola sulle recensioni già in memoria: parole del pranzo + cifra in €; una riga nella scheda e in "Stasera"; controllo del revisore sui falsi positivi, es. "a pranzo abbiamo speso 60 €"). **Costo Google/Haiku:** zero (nessuna chiamata nuova, nessun token in più).
- **Stato proposto:** PRONTA.
- **25/11 sera, CEO: FERMATA prima di costruirla.** Prova su locali veri (2 ricerche Google mirate al pranzo: "menu pranzo trattoria Prati Roma", "pranzo di lavoro ristorante Milano Isola"): **1 frase con menu e prezzo su 40 locali** (200 recensioni). Stesso limite della 51: con le 5 recensioni di Google la regola darebbe la riga a un locale su 40. Se si riprende: il prezzo del pranzo detto dal locale nel pannello (come "Prezzo a testa", proposta 65), non dalle recensioni.

### 87. "Il vostro anno su Mapetite": il riepilogo di dicembre per il ristoratore
- **Problema:** `PROBLEMI.md` 35 e 7: il locale vede i clienti spendere meno e non sa chi lo vorrebbe provare. ClearCOGS dà ai ristoratori USA un "Restaurant Wrapped" sui numeri di cassa ([Newswire](https://www.newswire.com/news/clearcogs-launches-industrys-first-restaurant-wrapped-delivering-year-end)); Beli fa il recap dell'anno solo per chi mangia ([Spoon University](https://spoonuniversity.com/news/what-your-2025-beli-plated-says-about-you/)).
- **Cosa fa:** a dicembre, nel pannello del locale verificato, una pagina "Il vostro 2026": quante persone lo hanno salvato, quante hanno segnato "Ci sono stato", da quali fonti (reel, Google Maps, ricerca: riprende la 76), il mese con più salvataggi, il piatto che le recensioni nominano di più (51). Solo conteggi da 3 in su, nessun nome. In fondo un'immagine verticale da condividere su Instagram ("Salvato da 140 persone su Mapetite nel 2026"), con il nostro logo.
- **Da dove nasce:** nessuna app di salvataggio restituisce al locale il riepilogo di chi lo vuole provare; è la "domanda qualificata" di `VISIONE.md` resa visibile in un colpo, nel mese in cui i locali fanno i conti.
- **Valore per l'utente:** nessuno diretto; indiretto: i locali che condividono l'immagine portano persone nuove nell'app. **Per il ristoratore:** il primo motivo concreto per verificare il locale e, dopo, per pagare il pannello.
- **Sforzo:** S/M (dati già nel database: salvataggi, fonti, visite; una pagina nel pannello; l'immagine con lo stesso motore delle anteprime `opengraph-image`). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA (revisione di sicurezza: soglia 3 e solo conteggi, come la 76). L'immagine non mostra foto Google (termini 3.2.3(b)): solo testo, emoji e logo.

## 24/11/2026 (martedì, sessione 03:05 — tema: chi sceglie all'ultimo minuto)

### 84. "Fra 2 ore": in "Stasera dove andiamo?" i salvati aperti all'ora in cui ci vai
- **Problema:** il 41% delle prenotazioni al ristorante in Italia arriva nelle 4 ore prima del pasto (Quandoo con FIPE, [Teleborsa, 19/02/2026](https://www.teleborsa.it/AMP/News/2026/02/19/fipe-e-quandoo-uniscono-le-forze-per-le-prenotazioni-online-111.html); `PROBLEMI.md`, 34). Chi decide alle 18 per le 21 vuole sapere cosa sarà aperto alle 21, non adesso.
- **Cosa fa:** in "Stasera dove andiamo?" tre pillole d'ora ("Adesso", "Alle 20", "Alle 21:30"); i salvati si filtrano con gli orari di Google per quell'ora, ordine come oggi (gusto, mai recensioni). Un posto senza orari noti resta, con "orari non noti".
- **Valore per l'utente:** la scelta del sabato sera in 10 secondi, dai propri salvati. **Per il ristoratore:** domanda dell'ultimo minuto, quella che riempie i tavoli vuoti.
- **Sforzo:** S/M. **Costo Google:** gli orari dei salvati NON sono nel nostro database (verificato il 24/11; i termini Google limitano la copia), quindi servono letture Place Details solo al tocco di un'ora, al massimo 5 salvati, campo `regularOpeningHours` soltanto (fascia più economica): fino a 5 chiamate per uso, dentro la quota di 50 al giorno solo se l'uso resta basso. Da misurare prima di accenderla per tutti.
- **Stato proposto:** PRONTA, con il conteggio delle chiamate in PR. **Costruita il 24/11 sera** (vedi BACKLOG): al massimo 10 letture per tocco, 20 nelle ultime 24 ore per tutta l'app, 0 € stimati.

### 85. "Aiuto" nell'app che risponde dalle domande vere
- **Problema:** Apple rifiuta le app che sembrano solo un sito impacchettato (regola 4.2) e l'affollamento di app "salva dal reel" è alto (`COMPETITOR.md`, 24/11): serve far vedere subito cosa facciamo di diverso. Oggi `/aiuto` ha 7 risposte fisse.
- **Cosa fa:** in fondo a `/aiuto`, "Non trovi la risposta?" apre "Dai un feedback" con la pagina già scritta (esiste già); nel pannello `/admin/numeri` le domande che arrivano più spesso, per aggiungerle a `/aiuto`. Nessuna AI.
- **Sforzo:** S. **Costo:** zero.
- **Stato proposto:** PRONTA (dopo i primi tester: senza domande vere non serve).

## 23/11/2026 (lunedì, sessione 22:05 — tema: pronti per la revisione Apple)

### 82. "Segnala e nascondi" sui contenuti degli altri membri
- **Problema:** recensioni e foto dei membri sono pubbliche, ma non c'era modo di segnalarle né di smettere di vedere chi le pubblica. Apple rifiuta le app con contenuti degli utenti senza segnalazione, blocco e un impegno a decidere entro 24 ore (regola 1.2, https://developer.apple.com/app-store/review/guidelines/#user-generated-content). È anche un problema vero per i ristoratori: una recensione falsa o offensiva oggi resta lì.
- **Cosa fa:** "⋯" accanto a ogni recensione e sotto ogni foto degli altri (solo da collegati): un foglio con il motivo (Offensiva, Falsa o pubblicità, Non c'entra, Altro) e "Segnala"; sotto, "Non mostrarmi più i contenuti di Giulia" (o "di questa persona" se il profilo è privato, senza mai rivelarne il nome). Segnalato, il contenuto sparisce subito per chi l'ha segnalato; nascosta la persona, spariscono le sue recensioni e foto. Lorenzo decide in `/admin/numeri` → "Contenuti segnalati": "Togli per tutti" o "Lascia".
- **Valore per l'utente:** fiducia nelle recensioni dei membri. **Per il ristoratore:** un canale per le recensioni false, argomento del pannello verificato.
- **Sforzo:** S/M (2 tabelle senza accesso diretto, una route, un foglio, una sezione del pannello). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA. **Costruita il 23/11 sera** (vedi BACKLOG).

### 83. Pagina "Aiuto" e scheda App Store pronta
- **Problema:** App Store Connect chiede un URL di assistenza pubblico; i testi della scheda (sottotitolo, descrizione, parole chiave, privacy) andavano scritti da zero da Lorenzo.
- **Cosa fa:** `/aiuto` (6 domande e il contatto, aperta senza account) e `APP-STORE-SCHEDA.md` con tutto da incollare, limiti di Apple già rispettati.
- **Stato proposto:** PRONTA. **FATTA il 23/11 sera.**

## 23/11/2026 (lunedì, sessione 03:05, CEO che chiude — tema: l'app iPhone)

### 79. "Accedi con Apple" (serve per l'App Store)
- **Problema:** Apple chiede un accesso che protegga l'email quando l'app offre "Continua con Google" (regola 4.8); senza, la revisione può rifiutare.
- **Cosa fa:** tasto "Accedi con Apple" sopra Google in /login e nel primo accesso, sul sito e nell'app (stesso giro nativo di Google: il plugin dell'app lo riconosce già perché passa da Supabase).
- **Valore:** un tocco con Face ID per chi ha l'iPhone; via libera alla revisione Apple.
- **Sforzo:** S per il codice (provider "apple" di Supabase, tasto che compare solo quando è acceso). **Costo:** zero (incluso nei 99 € di Apple).
- **Stato proposto:** PRONTA per il codice; la chiave "Sign in with Apple" la crea Lorenzo dopo l'iscrizione (`APP-IPHONE.md`, punto 6). **Codice FATTO il 23/11** (sessione delle 03:05): tasto nero "Continua con Apple" sopra Google in /login e /signup, visibile solo con Apple acceso su Supabase; nell'app iPhone passa dallo stesso giro nativo di Google.

### 80. Avvisi push nativi nell'app iPhone
- **Problema:** gli avvisi di oggi (proposte 6 e 72) funzionano solo con il sito installato; dentro l'app iPhone non arrivano. Sono anche la seconda funzione "da app vera" che Apple guarda (regola 4.2).
- **Cosa fa:** l'app registra il telefono con Apple (APNs) e il server manda lo stesso avviso per due strade: web push o APNs. Stesse regole di oggi (orari, uno ogni 6 giorni per locale).
- **Sforzo:** M (plugin push di Capacitor, colonna per il token, invio APNs dal server con la chiave .p8). **Costo:** zero.
- **Stato proposto:** PRONTA dopo l'iscrizione Apple (serve la chiave APNs di Lorenzo); prima vanno accese le chiavi degli avvisi (DA-FARE 8).

### 81. "Salva senza aprire l'app": il Condividi che salva da solo
- **Problema:** oggi il Condividi apre Mapetite su "Salva dal reel"; Korka e altri salvano restando dentro Instagram.
- **Cosa fa:** il foglio del Condividi mostra direttamente "È questo?" con nome e foto del posto e salva con un tocco, senza uscire da Instagram.
- **Sforzo:** M-L (l'estensione deve parlare con il server con l'accesso dell'utente: serve un gruppo di app condiviso e un token). **Costo:** come oggi (1 lettura AI e 1 ricerca Google per reel).
- **Stato proposto:** DA DECIDERE LORENZO dopo il primo giro su TestFlight. Domanda: "Il Condividi che apre l'app ti basta, o vuoi che salvi restando dentro Instagram?"

## 22/11/2026 (domenica sera, richieste di Lorenzo in chat)

### 78. "Potrebbe piacerti anche" sotto la scheda di ogni locale
- **Problema:** chi guarda un posto che gli piace deve rifare una ricerca per trovarne di simili. "Altri come questo" oggi c'è solo sui salvati con 👍 o "Ci sono stato", ed è un tasto che fa una ricerca Google nuova.
- **Cosa fa:** in fondo alla scheda di qualsiasi locale, una riga "Potrebbe piacerti anche" con 3–4 card che scorrono di lato (foto o emoji, nome, zona, una parola sul perché: "stessa cucina", "stessa spesa", "a 400 m"). Un tocco apre la scheda di quel locale.
- **Da dove prendere i posti, senza chiamate Google nuove:** (1) gli altri risultati della ricerca in corso non ancora aperti; (2) i locali del catalogo Mapetite già arricchiti (verdetti già pagati), vicini e simili per tipo, cucina, prezzo ed etichette; (3) i salvati degli amici. Ordine: somiglianza con il locale aperto e con i gusti della persona, **mai per numero di recensioni** (VISIONE: i famosi in fondo, come nella ricerca). Mai un posto chiuso, già 👎 o già salvato. Se non ci sono almeno 2 posti davvero simili la riga non compare: niente riempitivi.
- **Da dove nasce:** Google Maps ("Le persone cercano anche"), TheFork e Places mostrano simili per popolarità; noi per gusto e somiglianza, con i posti non mainstream.
- **Valore per l'utente:** dalla scheda al prossimo posto in un tocco, senza ricominciare. **Valore per il ristoratore:** visibilità davanti a chi sta già scegliendo un posto come il suo; dato per il pannello ("ti hanno visto da un locale simile").
- **Sforzo:** M. **Costo:** zero Google e zero Haiku (dati già nel database e nella ricerca); foto, se usate, nella quota di 200 al giorno, altrimenti emoji.
- **Stato proposto:** PRONTA, **prima voce** (Lorenzo, 22/11 sera: "quando uno sceglie un locale poi sotto ti compaia potrebbe piacerti anche"). **FATTA il 22/11** (sessione delle 18:05): fonti (1) e (2); i salvati degli amici restano per dopo (servono le loro posizioni in memoria).

## 22/11/2026 (domenica, sessione 03:05, CEO che chiude — tema: dal reel al tavolo)

### 76. "Arrivati dai reel" nel pannello del ristoratore
- **Problema:** `PROBLEMI.md` 32: Instagram porta il 14% delle prenotazioni (Incrementoo, 212.000 prenotazioni in 300 ristoranti, gen–ago 2025, [BeverFood](https://www.beverfood.com/ristorazione-2025-prenotazioni-digitali-e-fidelizzazione/)), ma il ristoratore non sa quali video lo fanno salvare.
- **Cosa fa:** nel pannello del locale verificato una riga "Salvato da un reel: 12 volte questo mese · 8 da Instagram, 4 da TikTok", solo con almeno 3 salvataggi (mai il singolo). Nessun nome, nessun link del reel di chi ha salvato.
- **Da dove nasce:** le app "salva dal reel" (Pintra, NextBite, ReelsMap) tengono il dato per sé; nessuna lo restituisce al locale.
- **Valore per l'utente:** nessuno diretto. **Per il ristoratore:** sa se i creator che lo citano portano clienti; è il primo numero che pagherebbe (domanda qualificata, VISIONE).
- **Sforzo:** S (la fonte del salvataggio è già salvata). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA (con controllo di sicurezza del revisore: soglia 3 e solo conteggi). **FATTA il 22/11** (sessione delle 10:05, revisore 8,7; anche nessuna fonte sotto 3).

### 77. "Mandalo a Mapetite" in un messaggio Instagram
- **Problema:** su iPhone le app web non compaiono nel menu Condividi: serve "Copia link" e poi incollare (2 gesti in più). Un founder racconta che salvare mandando il reel in un messaggio diretto è stato il "momento magico" del suo primo accesso ([Indie Hackers](https://www.indiehackers.com/post/i-kept-dming-myself-instagram-reels-i-never-visited-so-i-built-an-app-that-turns-them-into-a-map-d4e737ac1d)).
- **Cosa fa:** un account Instagram di Mapetite: mandi il reel in DM e il posto compare tra i tuoi salvati, con la risposta "Salvato: Felice a Testaccio".
- **Sforzo:** L (API Messenger di Meta per Instagram, account business, revisione dell'app da parte di Meta, collegare l'account Instagram alla persona).
- **Costo:** API Meta gratuita; 1 ricerca Google per reel come oggi.
- **Stato proposto:** **DA DECIDERE LORENZO** — Apriamo un account Instagram business di Mapetite per ricevere i reel in DM (serve la revisione di Meta)?

## 20/11/2026 (venerdì, CEO che chiude — tema: il piatto e l'ultimo minuto)

### 74. "Recensioni come vuole la legge": entro 30 giorni dalla visita, scadono dopo 2 anni
- **Problema:** `PROBLEMI.md` 31: la L. 34/2026 chiede recensioni di esperienze reali, scritte entro 30 giorni e non più vecchie di 2 anni.
- **Cosa fa:** "Com'è andata?" si apre solo nei 30 giorni dopo "Ci sono stato" (dopo, la visita resta ma la recensione pubblica no: "Sono passati più di 30 giorni"); le recensioni di oltre 2 anni non si mostrano più agli altri (restano all'autore); nel pannello del locale "Segnala questa recensione" con un motivo, che arriva a Lorenzo in `/admin/numeri`.
- **Da dove nasce:** [Gambero Rosso](https://www.gamberorosso.it/notizie/attualita/recensioni-false-ristoranti-nuove-regole/), [Il Post](https://www.ilpost.it/2026/04/07/nuove-regole-recensioni-false-ingannevoli-online-ristoranti-hotel/). Nessun concorrente consumer (Beli, Corner, Mapstr) lo dice.
- **Valore per l'utente:** recensioni di cui fidarsi. **Per il ristoratore:** regole chiare e un modo per segnalare. **Per l'app:** argomento per i ristoratori e per gli investitori (conformità già pronta).
- **Sforzo:** S (data della visita già salvata, `visited_at`; un controllo nel trigger, oggi sospeso, e uno nella lettura). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA per i 30 giorni e i 2 anni; la segnalazione dal pannello dopo (serve rivedere `/privacy`, DA-FARE voce 11). Prima di costruire: capire perché il trigger `reviews_da_visita` è stato sospeso (`20261116e`). **FATTA il 21/11** (sessione delle 14:05, revisore 8,5).
- **Esito (21/11, sessione delle 10:05):** il trigger era stato riacceso con la proposta 61 (`20261116f`, verificato sul database: esiste). Costruita la parte dei 30 giorni e dei 2 anni (migrazione `20261121_recensioni_legge`); la verifica resta dichiarativa (la data della visita la sceglie chi l'ha segnata). Esito del revisore nel BACKLOG.

### 75. "Provalo senza account": incolla un reel nella pagina d'ingresso e vedi il posto con il verdetto
- **Problema:** retro del 21/11: 7 utenti, 0 accessi in 7 giorni. Le app che salvano da Instagram ora sono tante (Korka, NextBite, Munchmark, ReelsMap, SpotSavor: [App Store](https://apps.apple.com/app/id6762612703), [NextBite](https://apps.apple.com/us/app/id6767959568), [Munchmark](https://apps.apple.com/app/munchmark/id6773109835)): chi arriva deve vedere in 10 secondi cosa abbiamo in più (il verdetto onesto, i posti non famosi).
- **Cosa fa:** nella prima schermata, prima di qualsiasi registrazione, un campo "Incolla un reel": si vede il posto con la foto, il verdetto e "Salvalo" (che chiede l'accesso solo lì). Un tentativo per telefono al giorno, per la quota.
- **Valore per l'utente:** capisce subito. **Per l'app:** i tester entrano dopo aver visto il risultato, non prima. **Per il ristoratore:** nessuno diretto.
- **Sforzo:** S/M (il salvataggio dal reel esiste; serve la versione senza account con un tetto). **Costo Google/Haiku:** al massimo 1 ricerca e 1 verdetto per prova, dentro le quote; tetto giornaliero complessivo (es. 5 prove al giorno per tutti) per non toccare i 50 di Google.
- **Stato proposto:** PRONTA, verificando prima che il primo accesso non lo faccia già (passo "incolla un reel").
- **Esito (21/11, sessione delle 10:05):** il primo accesso chiede già l'account (`/onboarding` rimanda a `/signup`): non lo faceva. Costruita in home per chi non ha l'account; tetto atomico di 5 prove al giorno (tabella `prove_reel`, migrazione `20261121b`). Esito del revisore nel BACKLOG.

### 71. "Il piatto del reel": il motivo per cui l'hai salvato, accanto a "Da ordinare"
- **Problema:** `PROBLEMI.md` 10 e 22: chi salva da un reel spesso ricorda solo il piatto, e la scheda non lo dice.
- **Cosa fa:** al salvataggio da un reel, se il titolo del video nomina un piatto dell'elenco di "Da ordinare" (proposta 51), lo si tiene con il salvato; nella scheda "Dal reel: la carbonara", e se le recensioni lette lo confermano "Da ordinare · carbonara · come nel reel". Mai dedotto: solo parole scritte nel titolo.
- **Da dove nasce:** BestieBite fa vedere il piatto nei video, ma bisogna riguardarli ([App Store](https://apps.apple.com/app/id6444921443)); Corner e Mapstr salvano il posto, non il perché.
- **Valore per l'utente:** il ricordo del reel torna intero. **Per il ristoratore:** sa quale piatto porta gente dai social (dato aggregato).
- **Sforzo:** S/M (una colonna sul salvato: dato dell'utente, non di Google). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA. **20/11 sera: in attesa** (usa l'elenco dei piatti della 51, fermata). Si può fare da sola: il piatto scritto nel titolo del reel è un dato dell'utente, non di Google; ma senza la conferma delle recensioni vale solo "Dal reel: la carbonara".

### 72. "Dimmi quando c'è posto" su un salvato
- **Problema:** `PROBLEMI.md` 30: in Italia il 41% delle prenotazioni arriva meno di 4 ore prima ([Teleborsa, Quandoo](https://www.teleborsa.it/AMP/News/2026/02/19/fipe-e-quandoo-uniscono-le-forze-per-le-prenotazioni-online-111.html)); chi decide all'ultimo telefona a posti pieni.
- **Cosa fa:** nella scheda di un salvato di un locale verificato, "🔔 Avvisami quando c'è posto": quando il titolare segna "stasera c'è posto" (proposta 1, già in produzione) arriva un avviso. Solo dalla parola del locale, mai stimato.
- **Da dove nasce:** Corner ha lanciato gli avvisi quando si libera un tavolo in un posto salvato ([dnyuz, luglio 2026](https://dnyuz.com/2026/07/21/a-startup-building-a-map-to-help-you-make-plans-with-friends-has-doubled-its-funding/)), ma su posti qualsiasi e con i dati delle piattaforme; noi dai tuoi salvati e dalla parola del titolare.
- **Valore per l'utente:** il posto che volevi provare, la sera giusta. **Per il ristoratore:** riempie i tavoli vuoti dell'ultimo minuto con chi l'aveva già scelto: è la "domanda qualificata" per cui pagherebbe.
- **Sforzo:** M. **Costo Google/Haiku:** zero. Dipende dagli avvisi push accesi (`DA-FARE-LORENZO.md` voce 8); senza, si costruisce spenta.
- **Stato proposto:** PRONTA (accesa solo dopo le chiavi degli avvisi).
- **Esito (21/11, sessione delle 22:05):** costruita. In "Le tue note" di un salvato di un locale verificato il tasto "🔔 Avvisami quando c'è posto"; quando il titolare aggiunge giorni con posto dal pannello, chi lo segue (e ha ancora il locale tra i salvati) riceve "Nome: stasera c'è posto · Lo dice il locale", al massimo uno ogni 6 giorni per locale (righe prenotate in un solo UPDATE: due salvataggi di fila non mandano due avvisi). Togliere giorni non manda niente. Tabella `avvisi_posto` (solo UUID, migrazione `20261121f`). Resta invisibile finché mancano le chiavi degli avvisi (DA-FARE voce 8) e finché nessun locale è verificato (in produzione: 0 al 21/11).

### 73. "Dove mangio la cacio e pepe?": il piatto come requisito della ricerca
- **Problema:** `PROBLEMI.md` 22: chi cerca un piatto riceve posti che "fanno cucina romana", senza sapere chi lo fa bene.
- **Cosa fa:** se la ricerca nomina un piatto dell'elenco di "Da ordinare", sulle card "✓ cacio e pepe · 3 recensioni su 5" con la frase al tocco (come i ✓ di oggi), e chi lo nomina sale tra i risultati già trovati da Google. Nessun posto nuovo, nessuna invenzione.
- **Da dove nasce:** Google Ask Maps risponde a domande su piatti senza dire da dove lo sa ([blog Google, 16/11](https://blog.google/products-and-platforms/products/maps/ask-maps-holiday-travel-features-2026/)); Beli e Mapstr non cercano nelle recensioni. Noi: la prova sotto il dito.
- **Valore per l'utente:** la ricerca rispetta il vincolo vero (VISIONE). **Per il ristoratore:** il suo piatto forte arriva a chi cerca proprio quello.
- **Sforzo:** S/M (riusa `da-ordinare.ts` sul testo della richiesta e sui risultati). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA, ma **prima verificare** se i ✓ della proposta 18 (`requisitiProvati` sulle parole chiave) la coprono già: con "cacio e pepe" tra le parole chiave il ✓ con la frase potrebbe esserci già. Attenzione al ranking: si sposta solo tra i risultati già trovati, e conta la prova, non il numero di recensioni (niente premio ai più famosi). **20/11 sera: verificata** (i ✓ della ricerca sono spenti in produzione, `REQUISITI_PROVA`, e non accettano requisiti di 3 parole: non la coprono). **Costruita e fermata con la 51**, da cui dipende (commit `b108e472`).

## 19/11/2026 (giovedì, CEO che chiude — tema: Google Maps ora risponde dai tuoi salvati)

### 69. "C'è posto stasera", tra i tuoi salvati
- **Problema:** `PROBLEMI.md` 29: al momento della scelta i salvati sono una lista muta; Google Ask Maps dal 16/11 risponde "quali dei miei salvati hanno posto".
- **Cosa fa:** nei Salvati (e nel "📌 Nei tuoi salvati" della barra quando la richiesta dice "stasera", "adesso", "c'è posto"), una pillola "🌙 C'è posto" che tiene solo i salvati il cui locale ha detto oggi "c'è posto" (pannello del ristoratore, proposta 25). Se nessuno lo ha detto, la pillola non compare: mai un "c'è posto" stimato.
- **Da dove nasce:** Google Ask Maps (disponibilità da sistemi di prenotazione, fonti non chiare), Places "Table Tonight" (solo tavoli, nessun legame col gusto). Noi: dai *tuoi* posti, con la fonte detta ("dice il locale").
- **Valore per l'utente:** dalla lista al tavolo in un tocco, senza telefonare a tre posti pieni. **Per il ristoratore:** il motivo concreto per verificarsi e aggiornare "c'è posto": arriva a chi l'ha già salvato, cioè domanda qualificata (VISIONE).
- **Sforzo:** S/M (lettura di `info_locale` per gli id dei salvati, una pillola, una regola nella barra). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA.

### 70. "Porta via i tuoi salvati": esporta in un file
- **Problema:** `PROBLEMI.md` 29 e VISIONE ("zero luoghi persi"): chi mette anni di posti in un'app teme di restarci chiuso; Google lega i salvati a Gemini e Calendar, Mapstr mette il muro dei 300 posti.
- **Cosa fa:** in Profilo › I tuoi dati, "Scarica i tuoi salvati": un file CSV (si apre con Excel e Google Fogli) con nome, indirizzo, link Google Maps, stato, tag, nota, chi te l'ha consigliato, data. Solo i dati della persona, nessun contenuto Google (niente recensioni né foto).
- **Da dove nasce:** nessuno dei concorrenti consumer lo mette in vista; è anche il diritto alla portabilità (art. 20 GDPR). Insieme a "Nessun tetto" (proposta 62): porti tutto dentro, porti tutto fuori.
- **Valore per l'utente:** fiducia per importare tutto da Google senza paura. **Per il ristoratore:** nessuno diretto; indiretto, più posti importati = più domanda misurata.
- **Sforzo:** S (una route che legge `saved_places` dell'utente e risponde con un CSV, un link nel Profilo). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA → **DA DECIDERE LORENZO (19/11).** Costruita e approvata dal revisore (8,5), ma tenuta fuori dalla produzione: nome e indirizzo dei locali trovati con Google sono contenuti Google, e metterli in un file esterno può urtare i termini Google (3.2.3, niente esportazione). Codice pronto nei commit `3e9a46f6` e `c7aff973`. **Domanda:** esportiamo il file solo con i dati della persona (nota, raccolte, stato, data) più il link Google Maps del posto, senza nome e indirizzo, o aspettiamo un parere?

## 18/11/2026 (mercoledì, CEO che chiude — tema "perché proprio a me" e salvati che tornano utili)

### 66. "Non contarlo nei miei gusti" sul singolo salvato
- **Problema:** `PROBLEMI.md` 28: i consigli imparano da tutto quello che salvi, anche dal posto salvato per i genitori, per una cena di lavoro o per un amico; la persona non può dire "questo non sono io".
- **Cosa fa:** nel foglio "Altro" del posto salvato, un interruttore "Non contarlo nei miei gusti". Il posto resta salvato e visibile; esce solo dai segnali che alimentano "Per te", "Altri come questo" e "Perché ti piacerà". Nessuna nuova schermata.
- **Da dove nasce:** Google Maps dal 22/10 usa salvati e ricerche per i consigli di Gemini e si può spegnere solo tutto insieme ("Consigli personalizzati", [Guida Google Maps](https://support.google.com/maps/answer/16833938)); Beli e Corner non lo prevedono. Noi lo diamo posto per posto.
- **Valore per l'utente:** i consigli restano suoi anche se salva per altri; capisce che "Per te" nasce dai suoi gesti. **Per il ristoratore:** dati di gusto più puliti, quindi domanda più qualificata nel pannello.
- **Sforzo:** S (una colonna sul salvato, un filtro nelle funzioni che leggono i gusti, una riga nel foglio). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA. **FATTA il 18/11 sera** (approvata 8,5; vedi BACKLOG).

### 67. "Da 5 recensioni, la più recente di 2 settimane fa": da quando parla il verdetto
- **Problema:** `PROBLEMI.md` 28: solo il 4% sa riconoscere sempre una recensione falsa (Altroconsumo, 5/3/2026); un giudizio da recensioni di due anni fa vale meno, ma oggi non si vede.
- **Cosa fa:** sotto il verdetto, una riga piccola: "Da 5 recensioni Google, la più recente di 2 settimane fa". Se la più recente ha più di un anno: "Recensioni di oltre un anno fa: potrebbe essere cambiato". Solo dati che Google ci dà già (`relativePublishTimeDescription`), mai stime.
- **Da dove nasce:** Google, TripAdvisor e TheFork mostrano le date recensione per recensione, ma nessuno dice da quando parla il riassunto dell'AI. Collegata alla 18 ("Come lo sai?") ma diversa: là la frase dietro un ✓, qui la freschezza dell'intero verdetto.
- **Valore per l'utente:** sa quanto fidarsi del verdetto in un colpo d'occhio; un posto cambiato di gestione non lo sorprende. **Per il ristoratore:** se ha cambiato cucina, le recensioni nuove contano subito di più di quelle vecchie, visibilmente.
- **Sforzo:** S (il campo arriva già nella risposta Google; salvarlo accanto al verdetto e una riga nella scheda). **Costo Google/Haiku:** zero (nessuna chiamata in più, FIELD_MASK invariato).
- **Stato proposto:** PRONTA. **FATTA il 18/11 sera** (approvata 8,6; vedi BACKLOG). Attenzione per chi la costruisce: il testo è relativo al momento della ricerca ("2 settimane fa"), quindi va salvato con la data del controllo o convertito in mese, mai mostrato vecchio come se fosse di oggi.

### 68. "L'avevi salvato perché…": il motivo originale torna con il posto
- **Problema:** il cuore di `VISIONE.md` (il ricordo si disperde: bandierine su Maps senza contesto) e `PROBLEMI.md` 28 (non si sa perché un posto viene riproposto). Quando un salvato riaffiora ("Sei vicino", "Da provare da mesi", "Dai tuoi salvati"), oggi si vede il nome ma non il motivo per cui la persona l'aveva salvato.
- **Cosa fa:** sulla card del salvato che riaffiora, una riga sola: "Salvato a marzo · dal reel di @nome: «la carbonara di Testaccio»" oppure "· la tua nota: «per il compleanno di Sara»". Solo cose già salvate (data, fonte, didascalia del reel o nota); se non c'è niente, la riga non compare.
- **Da dove nasce:** Google Maps (lista "Tutti i salvati" in prova, [Android Authority](https://androidauthority.com/google-maps-list-hide-apk-teardown-3697285)), Mapstr e Corner mostrano il posto, non il perché te l'eri segnato. Noi abbiamo il reel e la nota fin dal salvataggio.
- **Valore per l'utente:** il posto torna con il suo ricordo: "ah sì, quello della carbonara", e si decide subito. **Per il ristoratore:** il motivo per cui viene salvato (in forma aggregata, mai il singolo) è il dato che vorrebbe nel pannello: "ti salvano per la carbonara".
- **Sforzo:** S (dati già nel database; una riga nella card, testo tagliato a una riga). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA. **FATTA il 18/11 sera** (approvata 8,6; vedi BACKLOG). Il pezzo per il ristoratore (motivi aggregati nel pannello) è un secondo passo, da fare solo con almeno 3 salvataggi per non rivelare il singolo.

## 17/11/2026 (martedì, CEO che chiude — tema prezzo vero e app concorrenti)

### 64. "Quanto si spende davvero" (detto da chi c'è stato)
- **Problema:** `PROBLEMI.md` 27: il prezzo si scopre al conto; il simbolo € di Google non basta.
- **Cosa fa:** dopo "Ci sono stato", nel foglio "Com'è andata?", una riga facoltativa: "A testa: meno di 15 · 15–30 · 30–50 · oltre 50 €". Dalla terza risposta la scheda mostra "Chi c'è stato: 15–30 € a testa" (la fascia più scelta, mai i singoli).
- **Da dove nasce:** Google dà solo €–€€€€; Mapstr, Corner e Beli non lo chiedono. Lo leghiamo alla visita vera (proposta 61), quindi vale di più.
- **Valore per l'utente:** sa prima quanto spende, sceglie senza sorprese. **Per il ristoratore:** sa come viene percepito il suo prezzo nella zona (dato del pannello).
- **Sforzo:** S/M (una colonna sulla visita, una vista aggregata da 3 in su, una riga nel foglio e nella scheda). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA (dopo la 61).

### 65. "Fascia di prezzo confermata dal locale"
- **Problema:** `PROBLEMI.md` 27, lato ristoratore: recensioni "caro" per un prezzo che il cliente non conosceva.
- **Cosa fa:** nel pannello del ristoratore un campo "Prezzo medio a testa" (con o senza bevande); sulla scheda "Il locale dice: 25–35 €, bevande escluse", accanto a quello di chi c'è stato (64), mai mescolati.
- **Da dove nasce:** TheFork mostra il prezzo medio dichiarato dal locale; nessuna app di salvataggio lo affianca a quello vissuto dai clienti.
- **Valore per l'utente:** due numeri onesti invece di un simbolo. **Per il ristoratore:** controllo della propria presenza, uno dei motivi per cui pagherebbe (`VISIONE.md`).
- **Sforzo:** S (campo nel pannello già esistente, una riga nella scheda). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA. **17/11 notte: bocciata due volte (7,5 e 7,5). 17/11 sera: revisore 3 7,8 (prezzo senza fonte accanto a "c'è posto"), corretta (un solo riquadro del titolare con "dice il locale"); revisore 4: 8,5, sicurezza OK, APPROVATA. La spesa di chi c'è stato (64) resta sempre, anche accanto al prezzo del titolare.**

## 16/11/2026 (lunedì, CEO che chiude — tema recensioni vere e prenotazioni)

### 61. "C'è stato davvero": recensione solo da chi ha segnato la visita, entro 30 giorni
- **Problema:** `PROBLEMI.md` 26: recensioni di chi non c'è stato; le linee guida dell'Antitrust di ottobre 2026 chiedono di verificarlo.
- **Cosa fa:** stelle e commento della community si lasciano solo dopo "Ci sono stato", con il mese della visita; dopo 30 giorni il tasto diventa "Com'era?" solo per i propri appunti privati. Sulla scheda ogni recensione porta "C'è stato a novembre".
- **Da dove nasce:** Google e TripAdvisor accettano recensioni senza prova; Beli e Corner non lo dicono. Noi abbiamo già il gesto "Ci sono stato": basta legarlo alla recensione.
- **Valore per l'utente:** stelle di cui fidarsi. **Per il ristoratore:** "su Mapetite ti giudica solo chi è venuto": è un argomento di vendita del pannello.
- **Sforzo:** M (vincolo nel database con una funzione di controllo, data della visita già salvata, testi della scheda e della privacy; le recensioni vecchie senza visita restano ma senza la riga "C'è stato"). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA. **16/11 notte: costruita, bocciata due volte sull'interfaccia (7 e 7,5, sicurezza OK), non unita; commit `7ff18844`.** **16/11 sera: rifatta (un solo "Ci sono stato" per schermata), di nuovo bocciata due volte (7,5 e 7,5), corretta sul branch `claude/busy-mendel-19zrny`, non unita.**

### 62. "Nessun tetto": tutti i tuoi posti, gratis, detto dove conta
- **Problema:** il problema dei 500 cuoricini (richiesta di Lorenzo dell'8/11); Mapstr fa pagare oltre 300 posti salvati ([App Store](https://apps.apple.com/ca/app/id917288465)).
- **Cosa fa:** in Importa da Google e nel primo accesso, una riga sola: "Importa tutti i tuoi N posti: nessun limite, gratis". Nella demo è la risposta a "perché non Mapstr?".
- **Da dove nasce:** Mapstr Plus oltre 300 posti; Albo con la prova a tempo. Noi senza tetto.
- **Valore per l'utente:** porta tutto in un colpo, senza paura di un muro a pagamento. **Per il ristoratore:** più salvati = più dati aggregati.
- **Sforzo:** S (un testo, il numero dei posti trovati già c'è). **Costo Google/Haiku:** zero.
- **Stato:** FATTA il 16/11 sera, in produzione (PR #154, revisore 8,5). (Il "Com'era?" il giorno dopo il tavolo, pensato all'inizio come 62, c'è già in `booking-reminder.tsx`: tolto come doppione.)

### 63. Prenota dentro Mapetite con una piattaforma partner (come Resy in Beli)
- **Problema:** richiesta di Lorenzo dell'8/11 (prenotare dall'app); Resy l'ha fatto con Beli ([Resy](https://blog.resy.com/newsroom/resy-launches-reservations-in-beli/)).
- **Cosa fa:** disponibilità e prenotazione dentro la scheda, per i locali di una piattaforma partner (Quandoo o TheFork in Italia).
- **Sforzo:** L, serve un accordo. **Costo:** da definire con il partner.
- **Stato proposto:** **DA DECIDERE LORENZO** — Mandiamo la bozza a Quandoo citando il caso Resy–Beli come esempio? (bozze già in `PARTNER.md`, voce 10 di `DA-FARE-LORENZO.md`)

## 15/11/2026 (domenica, CEO che chiude — tema amici, fiducia e privacy)

### 58. "Te l'ha consigliato Giulia": il consiglio dell'amico resta attaccato al posto
- **Problema:** `PROBLEMI.md` 25: il consiglio degli amici è quello di cui ci si fida di più (66% per Doxa), ma arriva su WhatsApp e si perde.
- **Cosa fa:** quando un amico manda un posto con "Condividi", il link porta il suo nome (solo se l'ha scelto lui, e solo se siete amici su Mapetite o se mette il nome a mano). Chi salva da quel link vede sul salvato una riga "Te l'ha consigliato Giulia". Dopo "Ci sono stato", un tocco su "Dillo a Giulia" prepara il messaggio per WhatsApp ("Sono stato da Mario, avevi ragione"). In Salvati, un filtro "Dagli amici".
- **Da dove nasce:** TheFork mette amici e influencer nello stesso feed ([ItaliaOggi](https://www.italiaoggi.it/marketing-e-media/marketing/thefork-da-app-a-vero-e-proprio-social-network-g99oik87)); Corner e Beli mostrano dove vanno gli amici, ma un posto salvato non ricorda chi te l'ha detto. Noi teniamo il "devi andarci" di una persona precisa, e chiudiamo il giro con lei.
- **Valore per l'utente:** ritrova i consigli delle persone di cui si fida, al momento della scelta. **Per l'app:** ogni consiglio che torna indietro porta l'amico a riaprire Mapetite. **Per il ristoratore:** nel pannello, in forma aggregata, "N posti salvati su consiglio di un amico" (mai chi): il passaparola diventa visibile.
- **Sforzo:** M (parametro nel link di condivisione, una colonna sul salvato, riga in card e scheda, filtro, messaggio pronto; testo nella pagina `/privacy`). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA (dopo il merge di "trovare le persone", da cui riusa amici e nomi). **15/11 pomeriggio: costruita, IN PR** (bocciata due volte, 7,5 e 8,3, corretta). **15/11 sera: approvata 8,6 dal revisore nuovo, con il conteggio "Da un amico · N" nel pannello del ristoratore.**

### 59. Lucchetto sul singolo posto: "Solo per me"
- **Problema:** `PROBLEMI.md` 25 e richiesta di Lorenzo dell'8/11 (profilo e social nel rispetto della privacy): oggi il profilo pubblico è tutto o niente; chi ti segue vede ogni posto che salvi e quando, anche sulla pagina del locale (`src/lib/privacy-profilo.ts`). Chi vuole gli amici ma non vuole mostrare la cena romantica o il posto sotto casa deve spegnere tutto.
- **Cosa fa:** nel foglio Salva e nella scheda di un salvato, un lucchetto "Solo per me": quel posto sparisce dal profilo pubblico, dalla mappa vista dagli amici e da "chi l'ha salvato" sul locale. Lo stesso su una raccolta intera. Nessun interruttore nuovo in vista: il lucchetto sta nel foglio che si apre già.
- **Da dove nasce:** Mapstr lo fa per la mappa e per ogni singolo posto ([App Store FR](https://apps.apple.com/fr/app/mapstr/id917288465)); Corner, Beli e TheFork mostrano i tuoi posti agli amici senza questa scelta in vista. Noi lo mettiamo nel gesto del salvataggio, dove serve.
- **Valore per l'utente:** accende gli amici senza paura. **Per l'app:** più profili pubblici, quindi più amici e più consigli (proposta 58). **Per il ristoratore:** nessuno diretto; i dati aggregati restano (contano tutti i salvati, senza nomi).
- **Sforzo:** S/M (una colonna su `saved_places` e un filtro nelle viste pubbliche `salvati_pubblici` e simili: migrazione, prima sul progetto di prova; testi di `privacy-profilo.ts` e `/privacy` aggiornati insieme). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA (con controllo di sicurezza del revisore: nessuna vista pubblica deve far uscire i posti col lucchetto). **16/11 notte: lucchetto sulla raccolta intera approvato 8,6, sicurezza OK.** **15/11 sera: lucchetto sul singolo posto fatto (in Modifica), approvato 8,6, sicurezza OK.** In serata anche al primo salvataggio (8,6). Resta: lucchetto sulla raccolta intera.

### 60. "Il reel è segnato come pubblicità": detto in chiaro quando lo dice il reel stesso
- **Problema:** `PROBLEMI.md` 25: dal reel non si capisce se il consiglio è sincero o una cena offerta; per AGCOM (FAQ del 16/3/2026) anche un vantaggio non in denaro è promozione e va segnato con "ADV" o "Pubblicità" ([EcNews](https://www.ecnews.it/fiscale/societa-e-bilancio/bilancio/agcom-stringe-la-rete-sugli-influencer-le-nuove-faq-cambiano-le-regole-del-gioco/)).
- **Cosa fa:** quando salvi da un reel e la didascalia che leggiamo già contiene una dicitura esplicita ("#adv", "#ad", "pubblicità", "sponsorizzato", "in collaborazione con", "advertising"), sotto il posto appena salvato una riga neutra: "Il reel è segnato come pubblicità · il verdetto viene dalle recensioni". Senza dicitura la riga non c'è: mai indovinare, mai un giudizio sul locale o sul creator (stessa regola di `dont_expect`).
- **Da dove nasce:** nessuna delle app che salvano dai social (Corner, Albo, Mapstr) lo dice; TheFork mette i creator nel feed accanto agli amici. Noi siamo gli unici con il verdetto dalle recensioni, quindi possiamo dire "fidati delle recensioni, non solo del reel" con una prova.
- **Valore per l'utente:** sa da dove arriva il consiglio, senza dover leggere i tag. **Per il ristoratore:** chi non paga i creator non viene confuso con chi lo fa; per tutti, il verdetto resta lo stesso.
- **Sforzo:** S (controllo di testo sulla didascalia in `reel-save.tsx` / `src/lib/reel.ts`, una riga nell'interfaccia, un controllo nel giro automatico). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA. **16/11 notte: bocciata quattro volte in tutto (7,5; 6; 7; 5) per falsi positivi; in pausa** (commit `724097bd`): si riprende solo con un segnale sicuro, non con regole sul testo.

## 14/11/2026 (sabato, CEO che chiude — tema scelta in gruppo e posti non di massa)

### 55. "Tre, non trenta": la scelta ristretta a 3 posti diversi tra loro
- **Problema:** `PROBLEMI.md` 24: davanti a troppe opzioni non si decide (il 14% si dice indeciso, oltre 13 minuti sulle recensioni secondo TheFork, dato letto solo dall'estratto).
- **Cosa fa:** in fondo ai risultati e in "Stasera dove andiamo?", un tasto "Scegli tra 3": restano 3 posti che non si somigliano (per esempio uno vicino, uno nuovo per te, un 💎 poco conosciuto), ognuno con una riga "perché questo" presa dal verdetto già calcolato. Si torna alla lista con un tocco.
- **Da dove nasce:** Google e TheFork danno elenchi lunghi; Places sceglie a mano ma per tutti. Nessuno restringe sui gusti della persona e dice perché proprio quei tre.
- **Valore per l'utente:** decidere in un minuto. **Per il ristoratore:** il posto di quartiere compare accanto a quello famoso invece di finire in fondo alla lista (la scelta dei 3 non usa il numero di recensioni: VISIONE).
- **Sforzo:** S (solo scelta e ordine sui risultati già arrivati). **Costo Google/Haiku:** zero chiamate in più.
- **Stato proposto:** PRONTA. **Fatta il 14/11 sera** (branch `claude/busy-mendel-33jv1h`): tasto "Scegli tra 3" nei risultati, vedi BACKLOG.

### 56. "Manda al gruppo": i 3 posti su WhatsApp, si vota senza app
- **Problema:** `PROBLEMI.md` 24: i sondaggi di WhatsApp contengono solo parole, non posti; le nostre liste di gruppo chiedono di iscriversi prima di vedere i posti.
- **Cosa fa:** dai "3" (proposta 55) o da una raccolta, "Manda al gruppo" crea un link con foto, nome, zona e verdetto dei posti; chi lo apre vota con un tocco senza account (basta un nome), vede chi ha votato cosa, e il voto si chiude all'ora scelta ("entro le 18"). Chi ha proposto riceve il vincitore e il tasto "Prenota". Iscriversi è un invito alla fine, mai un obbligo per votare.
- **Da dove nasce:** WhatsApp ha i sondaggi ([Money.it](https://www.money.it/come-fare-sondaggio-su-whatsapp)) e sta aggiungendo la chiusura a orario ([Smartworld](https://www.smartworld.it/news/whatsapp-gruppi-novita-sondaggi-tutti-creazione-rapida.html)); Corner e Albo condividono liste, ma non fanno votare chi non ha l'app. Noi uniamo i due pezzi, con il verdetto onesto dentro.
- **Valore per l'utente:** la serata decisa in chat in pochi minuti. **Per l'app:** ogni link porta amici nuovi che vedono Mapetite funzionare senza installarlo. **Per il ristoratore:** un gruppo già deciso a uscire che vota il suo locale (dato aggregato per il pannello).
- **Sforzo:** M (pagina pubblica del voto, una tabella voti con limiti anti-abuso, riuso dei gruppi esistenti). **Costo Google/Haiku:** zero chiamate in più (foto solo dei 3 posti, entro la quota foto di 200/giorno).
- **Stato proposto:** PRONTA (con un revisore di design: la pagina del voto deve stare in una schermata a 390×844). **FATTA il 21/11** (sessione delle 14:05, revisore 8,5; da una raccolta: non ancora).

### 57. "Chiocciola Slow Food" sulla scheda, con un accordo con Slow Food Editore
- **Problema:** VISIONE: far emergere i posti non di massa ma buoni; oggi lo deduciamo solo dalle recensioni Google (`PROBLEMI.md` 22).
- **Cosa fa:** sulla scheda e sulla card, un segno discreto "Chiocciola Slow Food 2027" per i locali premiati dalla guida Osterie d'Italia, con link all'app ufficiale. Solo con dati avuti da Slow Food Editore per accordo: niente lettura delle loro pagine.
- **Da dove nasce:** la guida 2027 premia 335 locali su 1.952 recensiti ([Dissapore](https://www.dissapore.com/ristoranti/le-migliori-osterie-ditalia-del-2027-secondo-slow-food-regione-per-regione/)) e ha un'app propria con acquisti interni ([App Store](https://apps.apple.com/app/id6752800992)). Nessuna app di salvataggio la mostra. È un segnale scritto da persone e non legato al numero di recensioni.
- **Valore per l'utente:** la trattoria vera riconoscibile a colpo d'occhio. **Per il ristoratore:** il premio porta clienti tutto l'anno, non solo a chi compra la guida. **Per Slow Food:** lettori nuovi verso la guida e l'app.
- **Sforzo:** L (accordo, poi S per mostrare il segno). **Costo Google/Haiku:** zero.
- **Stato proposto:** DA DECIDERE LORENZO: "Scriviamo a Slow Food Editore per mostrare la Chiocciola sulle schede, con link alla loro app?" (bozza in `PARTNER.md`).

## 8/11/2026 (domenica, CEO che chiude — tema tester e primo accesso). Dal 9/11.

### 53. "Questo mese ne provo 3": obiettivo legato ai tuoi "Da provare"
- **Problema:** `PROBLEMI.md` 9 e 18: il "voglio andarci" non diventa una serata.
- **Cosa fa:** in Salvati, una riga sola: "Questo mese: 1 di 3 provati" con i tre "Da provare" più vecchi e vicini; un tocco su "Ci sono stato" fa avanzare il conto. Si sceglie il numero (1, 3, 5) o si toglie.
- **Da dove nasce:** Beli ha l'obiettivo annuale di posti da provare ([Stanford Daily](https://stanforddaily.com/2026/01/20/from-one-beli-to-another-bringing-the-social-aspect-back-to-eating-out/)), ma su posti qualsiasi; noi sui posti che hai scelto tu, non sui più famosi.
- **Valore per l'utente:** i salvati diventano uscite. **Per il ristoratore:** domanda vera da chi l'ha già salvato (dato aggregato per il lato ristoratori).
- **Sforzo:** S. **Costo Google/Haiku:** zero (solo dati già salvati).
- **Stato proposto:** PRONTA dal 9/11. **20/11: rimandata dal CEO.** Il giorno della visita (`visited_at`) si scrive solo se si salva "Com'è andata?" con una data: con "Ci sono stato" e "Salta" resta vuoto, quindi il conto "1 di 3 questo mese" direbbe meno del vero. Prima serve una scelta: scrivere oggi come giorno della visita a ogni "Ci sono stato" (tocca anche la regola delle recensioni della proposta 61, che conta la visita entro 30 giorni). Da fare insieme, con un revisore.

### 54. "Qualcosa non va?" per i tester
- **Problema:** `PROBLEMI.md` 23: con il gruppo chiuso, i difetti che i tester incontrano si perdono in chat.
- **Cosa fa:** nel Profilo (non su ogni schermata: una cosa principale per schermata), una riga "Qualcosa non va?" che apre un foglio con una frase e lo screenshot facoltativo; arriva in `/admin/numeri` con la pagina e l'ora.
- **Da dove nasce:** nessuna delle app viste lo offre in chiaro; serve a noi per il test.
- **Valore per l'utente:** si sente ascoltato. **Per il ristoratore:** nessuno diretto.
- **Sforzo:** S. **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA dal 9/11. **FATTA il 18/11 notte** (approvata 8,7: la riga "Dai un feedback" apre il foglio; vedi BACKLOG).

## 7/11/2026 (sabato, CEO che chiude — tema scheda, primo accesso e demo). Fino all'8/11 restano ferme (piano di Lorenzo): si fanno dopo.

### 50. "Qui scrivono soprattutto romani": chi ha scritto le recensioni, detto in chiaro
- **Problema:** `PROBLEMI.md` 22: in centro la trattoria vera e la trappola per turisti si somigliano sulla mappa.
- **Cosa fa:** nella scheda, una riga sola sotto il verdetto quando il segnale è netto: "Recensioni lette: 4 su 5 in italiano" oppure "Recensioni lette: quasi tutte in inglese". Conta solo le recensioni che Google ci manda già (al massimo 5), dice sempre quante sono, e senza un segnale netto la riga non c'è.
- **Da dove nasce:** Gambero Rosso fa una guida a mano per evitare le trappole del Tridente ([Gambero Rosso](https://www.gamberorosso.it/notizie/rubriche/miniguide/dove-mangiare-centro-roma/)); nelle app viste nessuno lo dice. È il caso della VISIONE (4.396 recensioni in inglese messo primo).
- **Valore per l'utente:** capisce in un secondo se è un posto di quartiere. **Per il ristoratore:** il locale onesto in zona turistica smette di confondersi con gli altri.
- **Sforzo:** S (prima verificare che `originalText.languageCode` arrivi già con il FIELD_MASK attuale). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA dal 9/11. **19/11 sera: costruita, approvata dal revisore e poi tolta prima del merge.** Prova con 2 ricerche Google vere: con `languageCode=it` (come chiede l'app) Google sceglie recensioni nella lingua della richiesta. Trattoria Da Enzo al 29, il posto più turistico di Trastevere, esce con 5 recensioni su 5 in italiano, e Da Teo lo stesso. La riga "tutte in italiano" sarebbe falsa proprio dove serve. Codice nel commit `9a709452`, annullato. Si riprende solo con una Text Search senza `languageCode` (cambia la lingua dei testi passati all'AI: da provare a parte, con un costo da stimare) oppure non si fa.

### 51. "Da ordinare": il piatto che le recensioni nominano di più, con la prova
- **Problema:** `PROBLEMI.md` 22 e 10: la scheda dice com'è il posto, non cosa prendere; chi arriva da un reel spesso ricorda solo il piatto.
- **Cosa fa:** nella scheda, una riga "Da ordinare: cacio e pepe · 3 recensioni su 5", solo se almeno 2 recensioni lette nominano lo stesso piatto; un tocco mostra la frase della recensione (come i ✓). Senza prova la riga non c'è, mai inventata.
- **Da dove nasce:** BestieBite fa vedere il piatto nei video, ma bisogna guardarli ([App Store](https://apps.apple.com/app/id6444921443)); nelle app viste nessuno lo scrive in una riga con la prova.
- **Valore per l'utente:** sa cosa prendere prima di sedersi. **Per il ristoratore:** il suo piatto forte arriva a chi cerca proprio quello.
- **Sforzo:** S/M (un campo in più nella sintesi già fatta, con la regola anti-invenzione). **Costo Google/Haiku:** zero chiamate in più; poche decine di token in uscita nella chiamata Haiku che c'è già.
- **Stato proposto:** PRONTA dal 9/11. **20/11: costruita senza AI** (scelta del CEO: elenco di piatti veri e conteggio, zero token e niente da inventare), vedi BACKLOG. **20/11 sera: FERMATA dal CEO.** Quarta bocciatura (revisore 4: 53 falsi su 77 frasi: "terribile", "nn era buona", "come no", "🙄", "da Roscioli", "anni fa"). Regola rovesciata (vale solo la frase breve "carbonara ottima") provata su 40 locali veri di Testaccio e Trastevere: 0 righe. La versione di prima: 3 su 40, di cui 2 dubbie ("fonduta di cacio e pepe" su un carciofo, "forse il piatto più buono"). Con le 5 recensioni che dà Google le regole danno o frasi false o niente. Codice nel commit `b108e472`. Se si riprende: solo con l'AI che legge le recensioni intere (dentro la chiamata dei verdetti) e il codice che controlla il piatto nell'elenco e la frase copiata.

### 52. "Prova il gesto": il primo salvataggio insegnato nel primo accesso
- **Problema:** chi installa l'app non sa che si salva dal "Condividi" di Instagram o Maps; in una demo va spiegato a voce (VISIONE: niente che funzioni solo se sai dove cliccare).
- **Cosa fa:** dopo "Ecco cosa ho capito di te", una schermata facoltativa con un'animazione di 3 passi ("Nel reel tocca Condividi → Mapetite", su iPhone "Copia link → incolla qui") e un campo per incollare subito un link vero; "Salta" sempre in vista. Non allunga il percorso di chi ha fretta.
- **Da dove nasce:** Albo ha una schermata che insegna a salvare dal "Condividi" dentro il primo accesso, ma il suo primo accesso è lungo e finisce con la prova a pagamento ([ScreensDesign](https://screensdesign.com/showcase/albo-save-organise)). Noi: una schermata sola, gratis, con il salvataggio vero.
- **Valore per l'utente:** il primo posto salvato nel primo minuto. **Per il ristoratore:** nessuno diretto.
- **Sforzo:** S (riusa `reel-save.tsx` e la pagina Importa). **Costo Google/Haiku:** zero, salvo la ricerca del link incollato (come oggi).
- **Stato proposto:** PRONTA dal 9/11 (con un revisore di design: deve stare in una schermata a 390×844). **FATTA il 22/11** (sessione delle 03:05: passo facoltativo "Salva il primo posto" dopo la frase; vedi BACKLOG).

## 6/11/2026 (notte, sessione 03:05, CEO che chiude — tema Grafica e Salvati). Fino all'8/11 restano ferme (piano di Lorenzo): si fanno dopo.

### 48. "Perché ti piacerà": il motivo personale scritto, non un punteggio
- **Problema:** Beli dà un numero "quanto ti piacerà" che gli utenti trovano poco preciso ([Stanford Daily](https://stanforddaily.com/2026/01/20/from-one-beli-to-another-bringing-the-social-aspect-back-to-eating-out/)); un numero senza motivo non si verifica (`PROBLEMI.md`, 10).
- **Cosa fa:** nella scheda, sotto il verdetto, una riga sola quando c'è un legame vero con i tuoi segnali: "Come Roscioli e Armando, che ti sono piaciuti: trattoria romana, €€". Solo tipo, fascia di prezzo e zona dei tuoi 👍, mai inventato; senza legame la riga non c'è.
- **Da dove nasce:** Beli (punteggio), Mapstr Plus ("AI sui tuoi gusti", a pagamento). Noi: il motivo in parole, gratis, dal primo 👍.
- **Valore per l'utente:** capisce perché quel posto è per lui. **Per il ristoratore:** clienti già affini al suo locale.
- **Sforzo:** S. **Costo Google/Haiku:** zero (dati già salvati).
- **Stato proposto:** PRONTA dal 9/11. **18/11 notte: costruita, bocciata due volte (8,0 e 8,2), corretta sul branch `claude/busy-mendel-6x97h8`, non unita; serve un revisore nuovo.** **18/11 sera: approvata dal revisore 4 (8,5), in produzione con la PR #165.**

### 49. "Il tuo anno a tavola": la mappa di dove sei stato
- **Problema:** i "Ci sono stato" restano una lista; manca il motivo per tornare nell'app a fine anno (`PROBLEMI.md`, 9).
- **Cosa fa:** a dicembre, dal profilo, una pagina da condividere: la mappa dei posti visitati nel 2026, i 3 preferiti (👍), il quartiere più girato, il tipo di locale più scelto. Solo dati dell'utente.
- **Da dove nasce:** Beli mostra la mappa di dove hai mangiato nel tempo; Spotify Wrapped ha reso il riepilogo un rito. Nessuna app di posti lo fa in italiano e con i "da provare" del 2027 accanto.
- **Valore per l'utente:** un ricordo da condividere che porta amici nell'app. **Per il ristoratore:** compare nelle storie dei clienti.
- **Sforzo:** M. **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA dal 9/11 (da fare entro metà dicembre). **Costruita il 25/11** (sessione delle 03:05, `/profilo/anno`; vedi BACKLOG).

## 5/11/2026 (notte, sessione 03:05, CEO che chiude — tema Ricerca). Fino all'8/11 restano ferme (piano di Lorenzo): si fanno dopo.

### 46. "Perché è qui": una riga che spiega l'ordine dei risultati
- **Problema:** voti e numero di recensioni sono manipolabili (`PROBLEMI.md`, 20: recensioni false e "review bombing"); chi cerca non sa perché un posto è primo e torna a fidarsi del voto più alto.
- **Cosa fa:** toccando "8 posti" in cima ai risultati, un foglio dice in 3 righe come sono ordinati: "Prima chi risponde a tutto quello che hai chiesto, poi i più vicini ai tuoi gusti. I posti con molte più recensioni degli altri non salgono per questo (3 messi più in basso)."
- **Da dove nasce:** Google Maps e TripAdvisor non spiegano l'ordine; Beli mostra un punteggio "quanto ti piacerà" senza dire perché. Noi l'ordine lo abbiamo già (log `[search-mainstream]`, `da_parte`): basta dirlo.
- **Valore per l'utente:** capisce in 10 secondi che Mapetite non è "il più famoso in cima" (VISIONE).
- **Valore per il ristoratore:** il piccolo locale vede che non deve comprare recensioni per emergere.
- **Sforzo:** S. **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA dal 9/11. **20/11 sera: costruita in versione ridotta** (scelta del CEO): nel pannello dei risultati "🧭 Tonnarello ha molte più recensioni degli altri: l'ho messo dopo i primi 3. La fama da sola non fa salire.", solo quando succede davvero. Niente frase generica sull'ordine: l'ordine parte da Google, che conta anche la fama, e una frase come "il numero di recensioni non fa salire nessuno" sarebbe falsa.

### 47. "Più tranquillo, più economico": correggi la ricerca con un tocco
- **Problema:** dopo la prima lista, per cambiare un dettaglio si riscrive tutta la frase (`PROBLEMI.md`, 18: al momento della scelta non si ritrova il posto giusto).
- **Cosa fa:** sotto la frase dei risultati, 3 chip scelti dall'AI dalla richiesta ("più tranquillo", "spendere meno", "più vicino"): un tocco rifà la ricerca con il vincolo in più, la frase resta leggibile in cima.
- **Da dove nasce:** "Ask Maps" di Google fa domande di seguito in chat, ma solo in inglese e con ricadute sulla ricerca generica per le domande sfumate ([TechSpot](https://www.techspot.com/news/111670-google-maps-gets-conversational-gemini-powered-ask-maps.html)); noi in italiano, con un tocco, senza chat.
- **Valore per l'utente:** dalla prima lista al posto giusto in due tocchi.
- **Valore per il ristoratore:** domanda più precisa ("tranquillo", "economico") nei numeri della zona.
- **Sforzo:** M. **Costo Google/Haiku:** una Text Search in più per tocco (quota 50/giorno: "spendere meno" e "più vicino" filtrano i risultati già arrivati senza Google, solo "più tranquillo" ne usa una).
- **Stato proposto:** PRONTA dal 9/11. **21/11 sera: già coperta, il CEO la chiude.** Con una ricerca attiva, sotto la barra ci sono le "aggiunte rapide" (`REFINEMENTS` in `map-view.tsx`: un tocco aggiunge il vincolo alla frase e rifà la ricerca), più "Affina" nel pannello e i filtri rapidi "Aperto ora", "Fino a €€", "Voto 4,5+" che non chiamano Google. La parte che mancherebbe (chip scelti dall'AI) costerebbe una chiamata Haiku in più per ricerca senza vantaggio visibile.

## 4/11/2026 (notte, sessione 22:05 del 3/11, CEO che chiude — tema Mappa)

### 43. "I miei · Tutti" sulla mappa: i salvati si accendono e si spengono con un tocco
- **Problema:** sulla mappa i segnalini dei salvati e quelli dei risultati si mescolano.
- **Cosa fa:** una pillola sulla mappa, "I miei · Tutti": "I miei" solo i salvati (con la spunta su chi c'è stato), "Tutti" aggiunge i risultati. La scelta resta sul telefono.
- **Da dove nasce:** Google prova "Nascondi/Mostra sulla mappa" per i salvati ([Android Authority](https://androidauthority.com/google-maps-list-hide-apk-teardown-3697285)); Mapstr passa tra "mia mappa" e "suggerimenti". Noi in una pillola sola.
- **Valore per l'utente:** in un tocco vede solo i posti scelti da lui. **Per il ristoratore:** separa "visto tra i salvati" da "visto in una ricerca".
- **Sforzo:** S (prima controllare che `?beta=pin-salvati` non faccia già lo stesso). **Costo:** zero.
- **Stato proposto:** PRONTA. **4/11: DA RIVEDERE** — i salvati sulla mappa generale li ha scartati Lorenzo il 14/10 (BACKLOG 11c: "solo in I miei salvati, mai sulla mappa generale"); sulla mappa dei risultati ci sono già i segnalini "Dai tuoi salvati" scelti per la ricerca. Non si fa senza un sì di Lorenzo.

### 44. "Chiedi a questa raccolta", con le risposte come segnalini
- **Problema:** `PROBLEMI.md` 18: dentro una raccolta non si può chiedere "quale per domenica a pranzo?".
- **Cosa fa:** con una raccolta accesa, la ricerca dei Salvati diventa "Chiedi a Romantico…": l'AI sceglie solo tra i posti della raccolta, con il perché dalle recensioni già lette.
- **Da dove nasce:** Google prova "Chiedi" dentro le liste, ma Ask Maps non c'è in Italia e capisce solo l'inglese. Noi riusiamo "Chiedi ai tuoi posti" (33).
- **Sforzo:** S. **Costo:** zero Google, una chiamata Haiku per domanda (come oggi).
- **Stato proposto:** PRONTA. **FATTA il 4/11 notte** (lista dei Salvati: con una raccolta accesa "Chiedi a Romantico"; il server legge solo i salvati con quel tag). Le risposte come segnalini sulla mappa: non ancora.

### 45. "Ha chiuso?" sui salvati
- **Problema:** `PROBLEMI.md` 19.
- **Cosa fa:** quando un salvato passa già da Google (scheda, ricerca, "Altri come questo"), si tiene anche lo stato (aperto, chiuso per sempre, chiuso temporaneamente). Chiuso per sempre: grigio sulla mappa e nella lista, "Ha chiuso · simili qui vicino", in fondo. Mai cancellato da solo.
- **Sforzo:** S/M (colonna nuova, stile del segnalino). **Costo:** zero chiamate in più (`businessStatus` è un campo base; va verificato che non cambi la fascia di prezzo delle chiamate già fatte).
- **Stato proposto:** PRONTA, solo nella versione senza chiamate in più.
- **Stato:** FATTA il 4/11 sera (branch `claude/busy-mendel-wnyqkh`), senza chiamate in più. Manca "simili qui vicino".

## 3/11/2026 (notte, sessione 03:05, CEO che chiude — solo ciò che si vede aprendo l'app, piano fino all'8/11)

### 40. "Da provare da mesi": i salvati dimenticati tornano su
- **Problema:** `PROBLEMI.md` 18: i posti salvati mesi fa scivolano in fondo e non si riaprono più.
- **Cosa fa:** nei Salvati, quando ci sono posti "Da provare" salvati da più di 60 giorni, una riga sola sopra la lista: "3 posti aspettano da mesi" che accende il filtro. Nella riga del posto, al posto della distanza se lontano, "salvato a luglio".
- **Da dove nasce:** Mapstr e Beli ordinano per data ma non riportano su i dimenticati ([recensione Mapstr](https://tara-anbudaiyan.squarespace.com/mapstr-app-review)).
- **Valore per l'utente:** ritrova i posti che aveva voglia di provare, senza cercarli.
- **Valore per il ristoratore:** domanda dormiente che si riaccende (misurabile nel pannello).
- **Sforzo:** S (data di salvataggio già presente, `created_at`).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA. **FATTA il 3/11 sera** ("⏳ N posti aspettano da mesi", PR #125); il 6/11 la riga è diventata l'ordine "Da più tempo" (PR #130).

### 41. "Aperto ora" sui salvati
- **Problema:** il revisore del 3/11 non ha trovato "Aperto ora" nei Salvati: i salvati non hanno gli orari.
- **Cosa fa:** filtro rapido "Aperto ora" nella fila dei Salvati, con gli orari letti da Google solo per i posti della città in cui sei, una volta al giorno.
- **Valore per l'utente:** "dove andiamo adesso?" risolto tra i propri posti, in un tocco.
- **Sforzo:** M.
- **Costo Google/Haiku:** Place Details con gli orari per ogni salvato della zona: con 30 salvati a Roma sono fino a 30 chiamate al giorno per utente, oltre la quota di 50. Si regge solo con una cache del giorno condivisa tra utenti (permessa: è dato di servizio, non contenuto) o leggendo gli orari solo al tocco del filtro.
- **Stato proposto:** DA DECIDERE LORENZO — **Domanda:** "Aperto ora" sui salvati vale qualche chiamata Google al giorno in più (dentro i 20 €/mese)?

### 42. Copertine delle raccolte a mosaico nella fila dei Salvati
- **Problema:** le raccolte nei Salvati sono pillole con un'icona; Places e Albo mostrano una copertina con i posti.
- **Cosa fa:** fila separata di copertine 2×2 con le emoji (o le foto proprie) dei primi 4 posti, sotto la ricerca; la fila dei filtri resta solo per lo stato.
- **Sforzo:** S (`summarizeCollections` dà già l'anteprima).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA (con un revisore di design, la fila in più deve stare entro 160 px dal primo posto).

## 2/11/2026 (notte, sessione 22:06, CEO che chiude — solo ciò che si vede aprendo l'app, piano fino all'8/11)

### 38. Posti delle liste completati gratis dal catalogo, prima di Google
- **Problema:** `PROBLEMI.md` 17: i .csv delle liste di Google non hanno la posizione; oggi si completano 10 al giorno (quota), una lista di 60 posti richiede 6 giorni.
- **Cosa fa:** prima di spendere una chiamata, il posto della lista si cerca nel catalogo di Mapetite per nome e città (dal nome del file o dalle altre righe della stessa lista): se c'è un solo locale con quel nome nella città, si salva subito, gratis. Solo i casi dubbi vanno a Google.
- **Da dove nasce:** Mapstr apre i file di Google ma non dice come completa i posti senza posizione ([Mapstr](https://mapstr.com/fonctionnalites/importer-des-adresses)); noi abbiamo un catalogo che cresce con ogni utente.
- **Valore per l'utente:** la lista arriva intera subito, non a rate.
- **Valore per il ristoratore:** nessuno diretto; più salvati = più domanda misurata nel pannello.
- **Sforzo:** S/M (ricerca per nome normalizzato in `places`, solo corrispondenze uniche).
- **Costo Google/Haiku:** in meno (ogni posto già noto risparmia 1 chiamata).
- **Stato proposto:** PRONTA → **costruita il 21/11 e FERMATA dal CEO**: il catalogo di produzione ha 46 locali, il risparmio oggi è quasi zero. Codice sul branch `claude/tjde01-catalogo`; si accende quando il catalogo ha qualche centinaio di locali a Roma e Milano.

### 39. Dopo il file di Google: "Ecco le tue raccolte" come copertine
- **Problema:** dopo l'import si vede solo "Salvati 23": non si capisce che le liste sono diventate raccolte.
- **Cosa fa:** al posto del riepilogo, le raccolte nate dal file (una per lista) come copertine piccole con nome e numero di posti, un tocco per aprirle; sotto "Vedili sulla mappa".
- **Da dove nasce:** Places e Mapstr mostrano le raccolte come copertine; nessuno le mostra subito dopo l'import.
- **Valore per l'utente:** capisce in un colpo d'occhio che i suoi anni di liste sono arrivati, ordinati.
- **Valore per il ristoratore:** nessuno diretto.
- **Sforzo:** S (riusa le copertine dei Salvati).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA. **FATTA il 2/11 notte** (copertine "Apri la raccolta" dopo il file di Google), in produzione con la PR #123.

## 1/11/2026 (notte, sessione 03:06, CEO che chiude)

### 36. "Ti ricordi di disdire?" il giorno prima, solo per chi tende a dimenticare
- **Problema:** `PROBLEMI.md` 16: il no-show nasce soprattutto dal dimenticarsi di disdire, non dalla malafede.
- **Cosa fa:** la sera prima di una prenotazione fatta da Mapetite, una riga in home (e l'avviso push, quando acceso): "Domani alle 20:30 da Nome · Ci vai? Sì / Non più". "Non più" apre il messaggio di disdetta già scritto. Chi ha già confermato non vede niente.
- **Da dove nasce:** TheFork manda promemoria generici; nessuno lega il promemoria al tavolo liberato che il locale vede nel pannello (🔁 tavoli liberati per tempo). Si appoggia su proposta 31.
- **Valore per l'utente:** non fai la figura del bidone, resti "di parola".
- **Valore per il ristoratore:** tavoli liberati la sera prima, rivendibili; il numero sale nel pannello.
- **Sforzo:** S (la base c'è: `booking-reminder.tsx`, prenotazioni con data e ora).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** FATTA il 1/11 mattina (riga "Nome: ci vai?" con "Sì, ci vado / Non più" in home e nel profilo; avviso push del giorno prima per chi ha le prenotazioni sull'account, parte quando gli avvisi sono accesi).

### 37. "Avvisami se si libera" sul salvato (come Corner, ma dal pannello del locale)
- **Problema:** chi salva un posto pieno lo perde; il locale ha tavoli che si liberano all'ultimo e nessuno lo sa.
- **Cosa fa:** sul salvato, "🔔 Avvisami se si libera stasera". Quando il locale (verificato) segna nel pannello "si è liberato un tavolo" o arriva una disdetta da Mapetite, parte un avviso a chi l'ha chiesto, in ordine di chi l'ha chiesto prima.
- **Da dove nasce:** Corner avvisa quando si apre una prenotazione su un posto salvato ([dnyuz, 21/7/2026](https://dnyuz.com/2026/07/21/a-startup-building-a-map-to-help-you-make-plans-with-friends-has-doubled-its-funding/)), ma solo dai sistemi di prenotazione USA. Noi lo facciamo partire dal locale stesso e dalle disdette "di parola".
- **Valore per l'utente:** il posto difficile diventa raggiungibile.
- **Valore per il ristoratore:** riempie i tavoli liberati senza commissioni; dato da piano Growth.
- **Sforzo:** M (tabella richieste, tasto nel pannello, avvisi push già pronti ma spenti finché non ci sono le chiavi: DA-FARE 8).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA, dopo l'accensione degli avvisi.

## 31/10/2026 (notte, sessione 03:06, CEO che chiude)

### 34. "Più così / meno così" sui simili (i consigli che imparano dal tuo 👍)
- **Problema:** `PROBLEMI.md`, 15. "Altri come questo" oggi usa i tratti del posto di partenza, non quello che fai dei risultati.
- **Cosa fa:** su ogni card di "Altri come …" due tocchi piccoli, 👍 "più così" e 👎 "meno così". Il 👍 aggiunge i punti forti di quel posto alla ricerca successiva, il 👎 li sposta in fondo (mai esclusi). Si salva nel profilo del gusto (`profiles.gusto`), che già guida ordine e verdetti.
- **Da dove nasce:** Beli chiede 15 confronti prima di consigliare; Zest vuole i pagamenti. Noi impariamo dal primo tocco, con un segnale implicito e visibile.
- **Valore per l'utente:** la seconda ricerca è già più sua della prima. **Valore per il ristoratore:** i dati "chi ama X ama anche Y" sono la base del futuro "clienti simili ai tuoi" nel pannello.
- **Sforzo:** M. **Costo:** zero Google in più (si usa al prossimo tocco); Haiku come oggi.
- **Stato proposto:** PRONTA, dopo una settimana di numeri su "Altri come questo".

### 35. "Altri come questo" dal reel appena salvato
- **Problema:** `PROBLEMI.md`, 8 e 15. Chi salva da un reel non ci è ancora stato: oggi i simili si offrono solo dopo "Ci sono stato" o 👍.
- **Cosa fa:** nel "✓ Salvato" del reel, sotto "Quando ci vai?", una riga "Ce ne sono altri così vicino a te?" che apre la stessa ricerca dei simili. Un tocco, una ricerca.
- **Da dove nasce:** WittyFood cerca piatti simili da una foto; nessuno collega il reel ai posti simili nella tua città.
- **Valore per l'utente:** dal video visto stasera a 5 alternative vere, nella stessa zona. **Valore per il ristoratore:** domanda da chi ama locali come il suo, prima ancora della scelta.
- **Sforzo:** S (riusa `queryAltriCome`). **Costo:** 1 ricerca Google e 1 Haiku per tocco, solo se toccata.
- **Stato proposto:** PRONTA. **FATTA il 31/10 mattina** (sessione 10:06): "✨ Altri come questo" nel "✓ Salvato" del reel apre `/mappa?come=<salvato>`. Scelta: la ricerca è attorno al posto del reel, non a te (il reel è spesso di un'altra zona: i simili servono lì).

## 30/10/2026 (notte, sessione 03:06, CEO che chiude)

### 32. "La tua settimana" sul telefono del titolare (il pannello che arriva da solo)
- **Problema:** `PROBLEMI.md`, 14 (dipendenti −10,3% nel 2025, Fipe): il titolare non apre un pannello in più.
- **Cosa fa:** il lunedì mattina, un avviso push al titolare verificato: "Settimana scorsa: 14 ti hanno salvato, 3 sono tornati, 2 omaggi mostrati". Un tocco apre il pannello. Usa gli avvisi push (proposta 6) e i numeri che il pannello calcola già.
- **Da dove nasce:** TheFork Manager e i gestionali mandano report per mail pieni di numeri; nessuno parla della domanda *prima* della prenotazione.
- **Valore per l'utente:** nessuno diretto. **Valore per il ristoratore:** vede ogni settimana che Mapetite gli porta gente (base per il piano a pagamento).
- **Sforzo:** M (iscrizione push dal pannello, calcolo settimanale nel cron esistente). **Costo:** zero.
- **Stato proposto:** PRONTA (dopo che Lorenzo accende gli avvisi, DA-FARE 8).

### 33. "Chiedi ai tuoi salvati" (la ricerca a parole dentro i posti che hai già scelto)
- **Problema:** VISIONE, "Ritrova": nel momento della scelta, in pochi secondi. Ask Maps di Google usa già i salvati per personalizzare (`COMPETITOR.md`, 30/10) e arriverà in Italia.
- **Cosa fa:** nella pagina dei salvati, una riga "Chiedi ai tuoi posti": "dove porto mia madre domenica a pranzo?". L'AI sceglie solo tra i salvati (nessuna ricerca Google), con il perché dalle recensioni già lette e dalle tue note.
- **Da dove nasce:** Corner cerca per atmosfera tra i posti della sua mappa, non tra i tuoi; Mapstr solo con filtri. Nessuno usa le tue note.
- **Valore per l'utente:** decide tra i posti che ha già raccolto, che è il motivo per cui li ha salvati. **Valore per il ristoratore:** chi lo aveva salvato ci va davvero (il dato "salvato → visita").
- **Sforzo:** M. **Costo:** zero Google; un Haiku per domanda (circa 2–3k token, sotto un decimo di centesimo).
- **Stato proposto:** PRONTA. **Costruita il 30/10 sera** (ricerca dei salvati: una frase di 3+ parole mostra "Chiedi ai tuoi posti"; prova dal vivo: 1,2–1,5 s, ~800 token in ingresso e 100 in uscita, circa 0,1 centesimi a domanda). **Estesa il 30/10 notte a ogni ricerca nel mondo** (home e mappa): riga "📌 Dai tuoi salvati" sopra i risultati, solo salvati vicini e non già in lista; una chiamata Haiku in più per ricerca, solo per chi ha almeno 3 salvati.

## 29/10/2026 (notte, sessione 22:08, CEO che chiude)

### 30. Importa i salvati di Instagram dal file di Meta
- **Problema:** `PROBLEMI.md`, 13. Anni di reel salvati su Instagram che nessuno riapre; Instagram non li fa leggere alle altre app.
- **Cosa fa:** in Importa, "Hai i salvati di Instagram?": la persona scarica i propri dati da Instagram (Centro gestione account → Le tue informazioni → Scarica, solo "Salvati") e carica il file. Mapetite elenca gli autori dei post salvati e le raccolte ("Roma food"); gli account che sono locali (nome come "trattoriadamario") si riconoscono con un tocco ciascuno, gli altri restano come "creator da cui salvi".
- **Da dove nasce:** nessun concorrente lo fa (Corner legge un link alla volta; Mapstr importa da Google Maps). È la "Raccogli" di VISIONE: "importando in blocco quello che hai già accumulato altrove".
- **Valore per l'utente:** in due minuti ritrova i posti di anni di reel. **Valore per il ristoratore:** sapere quante persone lo avevano salvato su Instagram (domanda già esistente).
- **Sforzo:** M (lettura del file nel telefono, nessun invio del file al server; riconoscimento a tocco come "Incolla più link"). **Costo:** zero Google finché non si tocca; 1 ricerca per locale confermato, nel tetto dell'import.
- **Stato proposto:** PRONTA. **FATTA il 22/11** (sessione delle 10:05, versione semplice: elenco dal file letto nel telefono, "Apri" porta a "Salva dal reel" uno alla volta; revisore 8,5 alla seconda verifica). **Seconda parte FATTA il 22/11** (sessione delle 14:05): gli account che dal nome sembrano locali stanno nella pillola «🍽️ Locali» (scelta di partenza), uno per riga con il nome leggibile («Trattoria da Mario»); «Trova» lo cerca con un tocco e chiede sempre «È questo?». Da provare su un file vero di Meta (DA-FARE 13).

### 31. "Domani sei da Mario: confermi?" (promemoria con risposta, contro il no-show)
- **Problema:** `PROBLEMI.md`, 1 (no-show 12,8%, 5–20% dei ricavi possibili, [Linkiesta 3/2026](https://www.linkiesta.it/2026/03/perche-devi-disdire-la-prenotazione-a-un-ristorante-se-sai-che-non-ci-andrai/)).
- **Cosa fa:** il giorno prima della prenotazione salvata, un avviso push: "Confermo" o "Non vado più" (messaggio pronto per il locale, come oggi nel promemoria). Usa gli avvisi push della proposta 6 (decisa da Lorenzo il 29/10).
- **Da dove nasce:** TheFork e i gestionali mandano promemoria solo per le prenotazioni fatte da loro; noi anche per quelle fatte al telefono e salvate in Mapetite.
- **Valore per l'utente:** non dimentica e disdice in un tocco anche a locale chiuso. **Valore per il ristoratore:** tavoli liberati in tempo; dato "clienti di parola" (proposta 3).
- **Sforzo:** M, dopo la proposta 6. **Costo:** zero (push del browser gratuite).
- **Stato proposto:** PRONTA (dopo la 6).

## 26/10/2026 (notte, sessione 04:06, CEO che chiude — ultimo giorno dello sprint, solo chiavi di volta)

### 28. "Ci sono stato" che vale come prova (risposta alla Legge 34/2026 sulle recensioni false)
- **Problema:** `PROBLEMI.md`, 12. Recensioni false e ricatti con recensioni negative; la Legge 34/2026 chiede di verificare che chi recensisce sia stato davvero nel locale.
- **Cosa fa:** quando segni "✓ Ci sono stato", l'app guarda (solo se la posizione è già permessa, sul telefono, senza salvarla) se nelle ultime 3 ore eri entro 150 m dal locale: la visita diventa "✓ visita vista dal telefono". Nella scheda, le opinioni della community mostrano quante vengono da visite viste così. Nessun dato di posizione esce dal telefono: si salva solo sì/no.
- **Da dove nasce:** Beli e Corner contano le visite dichiarate; TripAdvisor e Google non verificano la presenza. Noi possiamo farlo senza GPS continuo, solo nel momento del tocco.
- **Valore per l'utente:** opinioni della community di cui ci si può fidare.
- **Valore per il ristoratore:** opinioni che non si possono comprare né usare per ricattarlo; nel pannello futuro "N visite vere da Mapetite questo mese" (piano Growth).
- **Sforzo:** M (colonna sì/no sulla visita, controllo sul telefono, etichetta in scheda). **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA, **dopo lo sprint** (dal 27/10): non è una chiave di volta.
- **RIFATTA il 30/10 notte (sessione 03:06):** "📍 Sul posto: il telefono era vicino al locale quando l'hai segnato" su una riga a parte, spiegazione già scritta; controlli nuovi per telefono lontano e "tornato" con data passata. Prima: **COSTRUITA il 30/10 notte ma BOCCIATA due volte dal collaudo (design), non unita.** Era: "📍 sul posto" nella scheda accanto al giorno della visita, solo l'ora sul server (`saved_places.visita_vista_al`). Manca: il conteggio nelle opinioni della community (serve una vista aggregata sul server) e l'uso come prova per l'omaggio (12).

### 29. Senza AI, il verdetto dalle recensioni in una riga onesta
- **Problema:** `PROBLEMI.md`, 11. Con il credito Anthropic a zero (dal 22/10) i locali nuovi mostrano una citazione tagliata di una recensione al posto del verdetto: alla demo sembra un buco.
- **Cosa fa:** quando l'AI non risponde, la card mostra "Da Google: " + la frase più informativa di una recensione con 5 stelle *e* quella di una con 3 o meno, se c'è ("piace: … · non convince: …"), sempre tra virgolette e attribuita. Nessun testo scritto da noi: solo scelta di frasi vere.
- **Da dove nasce:** Places mostra estratti di recensioni; nessuno mette a fianco il pro e il contro. È la forma più vicina al verdetto che si può fare senza inventare.
- **Valore per l'utente / ristoratore:** il verdetto "sempre" regge anche quando l'AI cade; il locale non viene mostrato muto.
- **Sforzo:** S. **Costo:** zero (recensioni già nella risposta Google).
- **Stato proposto:** PRONTA (chiave B, verdetto sempre).

## 24/10/2026 (notte, sessione 00:06, CEO che chiude — solo chiavi di volta)

### 26. "Verdetto in arrivo": nessun locale resta senza verdetto quando l'AI si ferma
- **Problema:** `PROBLEMI.md`, 11. Dal 22/10 alle 08:07 a oggi nessun verdetto nuovo: i locali cercati in quelle ore restano "Da Google" anche quando l'AI torna, finché qualcuno non li riapre.
- **Cosa fa:** quando l'AI non risponde, il locale entra in una coda (tabella `place_synthesis` con verdetto vuoto e "da fare"). Al ritorno dell'AI un lavoro notturno scrive i verdetti mancanti per i locali cercati o salvati, fino a 25 a notte. Sulla card, invece di "Da Google", compare "Verdetto in arrivo" solo se il locale è in coda.
- **Da dove nasce:** nessun competitor ha un verdetto scritto per ogni locale. Noi lo promettiamo "sempre" (VISIONE), quindi dobbiamo recuperare i buchi da soli.
- **Valore per l'utente:** riapri un salvato e il verdetto c'è, anche se l'hai salvato mentre l'AI era ferma.
- **Valore per il ristoratore:** la sua scheda non resta senza spiegazione per giorni.
- **Sforzo:** S. **Costo:** nessuna chiamata Google (si usano le recensioni già salvate nell'arricchimento); Haiku circa 25 verdetti a notte, gli stessi che si sarebbero spesi comunque.
- **Stato proposto:** PRONTA (dopo la ricarica del credito).

### 27. "Altri come questo": dal posto che ami, i 5 che gli somigliano davvero
- **Problema:** `PROBLEMI.md`, 9 e VISIONE ("fatti suggerire"). Chi ha un posto del cuore non sa come trovarne altri simili senza ripartire da zero.
- **Cosa fa:** nella scheda di un salvato con 👍 o "Ci sono stato", un tasto "Altri come questo". La ricerca parte dai tratti del verdetto (per esempio "trattoria romana · cucina di quartiere · prezzi onesti"), nella stessa città. Ogni risultato ha la riga "Come Da Cesare: …" con la frase della recensione che lo prova. I posti di massa vanno in fondo, come nella ricerca.
- **Da dove nasce:** "Mapstr Matching" consiglia posti dai tuoi salvati, ma non dice perché e lo fa pagare (Mapstr Plus, [TourMaG](https://www.tourmag.com/Mapstr-de-l-IA-mais-pourquoi-faire_a124504.html)). Noi lo spieghiamo con la prova, gratis.
- **Valore per l'utente:** dal posto che ama a 5 posti nuovi, in un tocco, senza scrivere niente.
- **Valore per il ristoratore:** clienti che arrivano perché amano locali come il suo, cioè la domanda più qualificata che esista. È la base di un futuro "sei simile a…" nel pannello.
- **Sforzo:** S (riusa la ricerca a parole e i tratti del verdetto). **Costo:** 1 ricerca Google per tocco, come una ricerca normale; Haiku come una ricerca.
- **Stato proposto:** PRONTA, dopo il 26/10 (fuori dalle chiavi di volta dello sprint). **Costruita il 31/10 notte:** tasto "✨ Altri come questo" nella scheda dei salvati con 👍 o "Ci sono stato" (non con 👎); ricerca nel mondo "tipo + punti forti + fuori dai soliti giri + città", attorno al posto; il posto di partenza non torna tra i risultati; pillola "N posti · come Nome"; sulle card i ✓ con la prova delle recensioni.

## 23/10/2026 (mattina, sessione 05:06, CEO che chiude — solo chiavi di volta)

### 24. "AI: ok" nel pannello e avviso prima che finisca il credito
- **Problema:** `PROBLEMI.md`, 11. Il 23/10 il credito dell'AI è finito di notte e nessuno se n'è accorto finché una sessione non ha provato a mano.
- **Cosa fa:** in `/admin/numeri` una riga "AI: ok · ultimo verdetto alle 21:40" oppure "AI ferma da 01:00 (credito finito)", letta dagli errori già registrati nei log del server; la sessione notturna la controlla per prima e, se è rossa, lo scrive in cima alla PR.
- **Da dove nasce:** nessun competitor lo mostra (è interno); serve a tenere la promessa "verdetto sempre" di VISIONE.
- **Valore per l'utente:** il verdetto non sparisce per giorni senza che nessuno lo sappia. **Valore per il ristoratore:** indiretto (la sua scheda resta spiegata).
- **Sforzo:** S. **Costo:** zero Google, zero AI (legge un evento già scritto).
- **Stato proposto:** PRONTA.

### 25. "Stasera c'è posto" vero, dai sistemi di prenotazione (come Table Tonight di Places)
- **Problema:** `PROBLEMI.md`, 1 e 2. Il venerdì alle 19 chi ha scelto il posto giusto scopre che è pieno; il ristoratore ha tavoli liberati da disdette che nessuno vede.
- **Cosa fa:** sulle card della ricerca "stasera", un segno "🟢 tavolo alle 21" preso dal sistema di prenotazione del locale; un tocco e si prenota lì. Mai cambia l'ordine dei risultati (il posto giusto resta primo anche se pieno).
- **Da dove nasce:** Places "Table Tonight" raccoglie i tavoli di oggi da più piattaforme ([Time Out](https://www.timeout.com/newyork/news/the-founder-of-dating-app-raya-has-a-new-way-to-score-last-minute-restaurant-reservations-010626)); noi lo uniamo al verdetto e ai gusti, cosa che Places non fa.
- **Valore per l'utente:** dalla scelta alla prenotazione senza telefonate. **Valore per il ristoratore:** riempie i tavoli delle disdette dell'ultima ora (no-show medio 12,8%: `PROBLEMI.md`, 1); pagherebbe per prenotazione arrivata, non per "esserci".
- **Sforzo:** L (servono accordi o API dei sistemi: TheFork, Zenchef/CoverManager, vedi `PARTNER.md`). **Costo:** zero Google; dipende dall'accordo.
- **Stato proposto:** DA DECIDERE LORENZO — "Prepariamo per Roberto la bozza di richiesta di accesso alle disponibilità a TheFork e Zenchef?"

## 23/10/2026 (notte, sessione 00:06, CEO che chiude — solo chiavi di volta)

### 22. "✓ terrazza · 3 recensioni su 5": quanto è sicura la prova
- **Problema:** un ✓ con una sola frase vale come uno detto da tutti. Chi sceglie per un anniversario vuole sapere se la terrazza c'è sempre o l'ha vista uno solo.
- **Cosa fa:** nella scheda, sotto la frase, "detto in 3 recensioni su 5" (conteggio delle frasi che passano la doppia chiave).
- **Da chi nasce:** Google Ask Maps e OpenTable rispondono senza dire da quante fonti; noi lo contiamo.
- **Valore utente:** fiducia, in un colpo d'occhio. **B2B:** il ristoratore vede quali caratteristiche i clienti confermano di più (dato per la pagina verificata, dopo il 26/10).
- **Sforzo:** S. **Costo:** zero Google; l'AI riceve fino a 3 frasi per requisito invece di 1 (~+5% di token nella chiamata del perché).

### 23. Dal reel alla prova: "Il reel dice terrazza: confermato"
- **Problema:** chi salva da un reel si fida del creator; la didascalia promette ("vista pazzesca") ma nessuno controlla (chiave A + B).
- **Cosa fa:** nel "✓ Salvato" dal reel, se la didascalia nomina un requisito (terrazza, vista, romantico) e le recensioni lo confermano con la doppia chiave, una riga "Il reel dice vista: confermato da una recensione". Se non lo conferma nessuno, niente (mai "falso").
- **Da chi nasce:** Corner e Mapstr salvano il pin del reel senza giudizio; noi lo verifichiamo.
- **Valore utente:** sa subito se il reel era vero. **B2B:** il locale vede quali promesse dei creator i clienti confermano.
- **Sforzo:** S/M. **Costo:** zero Google se la ricerca che riconosce il locale porta già le recensioni (da verificare nel codice prima di costruirla; altrimenti 1 dettaglio Google in più a salvataggio, da segnalare), una frase in più nella chiamata AI.

## 22/10/2026 (mattina, sessione 05:06, CEO che chiude — solo chiavi di volta, senza ricerche nuove: i documenti del giorno li ha già aggiornati la sessione delle 00:07)

### 20. "Solo quelli con la prova": un tocco sulla pillola tiene solo i posti con ✓ su tutti i requisiti
- **Problema:** `PROBLEMI.md`, 10. Con 20 risultati, chi ha chiesto "terrazza romantica" vuole vedere subito quali la terrazza ce l'hanno *di sicuro*.
- **Cosa fa:** nella pillola "✨ 20 posti · terrazza · romantico" compare "✓ 6 con la prova": un tocco e restano solo quelli con la frase di recensione per ogni requisito; un altro tocco li rimette tutti.
- **Da dove nasce:** Places e Mapstr filtrano per etichette scelte dall'utente, Google per attributi dichiarati; nessuno filtra per "le recensioni lo dicono, ecco la frase".
- **Valore per l'utente:** nella demo, "meglio 4 giusti che 20 approssimativi" (TEST-RICERCHE) diventa un tocco.
- **Valore per il ristoratore:** capire quale caratteristica, detta dai clienti, lo fa restare in lista (pannello, dopo).
- **Sforzo:** S. I ✓ arrivano già con le card, nessun dato nuovo.
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA (chiave B).

### 21. Il ✓ anche dai salvati: "Nei tuoi posti con terrazza"
- **Problema:** VISIONE, "ritrova": nei salvati si cerca per parola ma non si sa se la parola è vera.
- **Cosa fa:** cercando nei salvati "terrazza", i posti la cui recensione salvata lo conferma mostrano "✓ terrazza" con la frase, come nei risultati.
- **Da dove nasce:** Mapstr e Corner cercano solo nei tag messi a mano; noi usiamo le recensioni già salvate con il verdetto.
- **Valore per l'utente:** ritrova il posto giusto tra i suoi in 2 secondi, con la prova.
- **Valore per il ristoratore:** nessuno diretto; più ritorni da chi l'ha già salvato.
- **Sforzo:** S/M (dipende da quante recensioni restano salvate per locale: da verificare, niente foto o contenuti Google oltre a ciò che i termini consentono).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA, dopo la 20 (verificare prima i termini Google sul testo delle recensioni salvate).

## 22/10/2026 (notte, sessione 00:07, CEO che chiude — solo chiavi di volta)

### 18. "Come lo sai?": la frase della recensione dietro ogni ✓
- **Problema:** `PROBLEMI.md`, 10: le risposte dell'AI sembrano vere ma non si vede da dove vengono.
- **Cosa fa:** nella scheda, toccando "✓ terrazza" si apre una riga: «"cena in terrazza al tramonto" — da una recensione su Google». Una frase sola, copiata dalle recensioni che la ricerca ha già (mai riscritta).
- **Da dove nasce:** Ask Maps di Google e l'AI Concierge di OpenTable rispondono ma non mostrano la prova (`COMPETITOR.md`, 22/10). Noi mostriamo la prova in un tocco.
- **Valore per l'utente:** si fida del ✓ senza leggere 20 recensioni; nella demo dal vivo è il momento "non inventa niente".
- **Valore per il ristoratore:** vede quali frasi delle recensioni gli portano clienti (nel pannello, dopo).
- **Sforzo:** S. L'AI indica il numero della recensione, il codice copia la frase (se la frase non c'è parola per parola, niente prova e niente ✓).
- **Costo Google/Haiku:** zero chiamate Google in più; Haiku pochi token in più per locale (stimato meno di 0,05 centesimi a ricerca).
- **Stato proposto:** PRONTA (chiave B).

### 19. "Il primo o il secondo?" in una riga
- **Problema:** con 12 posti tutti adatti si resta a scorrere; la decisione è il punto in cui gli altri lasciano soli (VISIONE: "scegli").
- **Cosa fa:** sopra il carosello, quando i primi due sono entrambi "molto adatti", una riga: "Terrazza Gallia se volete silenzio, Alto se volete il Duomo". Scritta solo dai verdetti già prodotti.
- **Da dove nasce:** Beli dà un numero ("Rec Score") ma non dice la differenza; Places non confronta. Noi diciamo la differenza in parole.
- **Valore per l'utente:** sceglie in 5 secondi.
- **Valore per il ristoratore:** sapere su cosa vince o perde contro il vicino (pannello, dopo).
- **Sforzo:** S/M. Una chiamata Haiku piccola dopo i verdetti, solo con i due verdetti in ingresso.
- **Costo Google/Haiku:** zero Google; Haiku circa 0,02 centesimi a ricerca.
- **Stato proposto:** PRONTA (chiave B, dopo la 18).

## 21/10/2026 (mattina, sessione 05:05, CEO che chiude — solo chiavi di volta)

### 16. Importa i preferiti di TikTok in blocco
- **Problema:** chi usa TikTok ha decine di video di locali tra i "Preferiti" e non li riaprirà mai (`PROBLEMI.md`, 8). Oggi in Mapetite si salvano uno alla volta.
- **Cosa fa:** in Importa, "Dai tuoi preferiti di TikTok": si carica il file della richiesta dati di TikTok (Impostazioni → Account → Scarica i tuoi dati, formato JSON); Mapetite prende i link dei preferiti, legge da solo ogni video (didascalia ufficiale, come oggi) e mostra l'elenco dei locali trovati, con "+ Salva" su ognuno (o "Salva tutti quelli sicuri").
- **Da dove nasce:** Mapstr importa da Google Maps, CSV e KML ([App Store](https://apps.apple.com/app/id917288465)); gli export dei salvati di Instagram esistono solo come estensioni a pagamento che danno link nudi ([Chrome Web Store](https://chromewebstore.google.com/detail/dibmfjgbnhbfhlajpahnbiiabpdabajo)). Nessuno trasforma i preferiti di un social in una mappa. Noi sì, con ogni locale verificato su Google prima di salvarlo.
- **Valore per l'utente:** "anni di TikTok" diventano una mappa in 2 minuti: è il "wow" del primo accesso (chiave 0).
- **Valore per il ristoratore:** sapere quanti lo avevano già nei preferiti dei social prima di Mapetite: misura vera della sua visibilità social.
- **Sforzo:** M. Da verificare su un file vero il nome del campo dei preferiti (non confermato dalle fonti). Tetto: 30 video per caricamento.
- **Costo Google/Haiku:** Haiku circa 0,1–0,3 centesimi a video (fino a 30); Google solo per i locali salvati, a tocco (o 1 per i "sicuri", dentro la quota).
- **Stato proposto:** PRONTA (dopo le chiavi di volta, dal 22/10).

### 17. "Quando ci vai?" appena salvato (il salvato che ritorna da solo)
- **Problema:** `PROBLEMI.md`, 9: il 56% della Gen Z trova locali sui social ma non arriva mai a prenotare.
- **Cosa fa:** nel "✓ Salvato" (reel, link, ricerca) tre chip: "Stasera", "Nel weekend", "Più avanti". Una data facoltativa nel salvato; quel giorno il locale sta in cima a "Stasera dove andiamo?" e nella home ("Avevi detto: stasera da Bar Rossi"). Nessuna notifica nuova.
- **Da dove nasce:** Corner e Mapstr salvano senza tempo ([Corner](https://apps.apple.com/app/id1668282277), [Mapstr](https://apps.apple.com/app/id917288465)); Beli lavora dopo la visita (classifica a coppie, consigli dopo 15 locali: [WSJ via To Vima](https://www.tovima.com/wsj/the-app-that-makes-rating-restaurants-fun-again-and-gets-better-the-more-you-use-it/)). Noi chiudiamo il buco tra "salvato" e "andato", con un tocco.
- **Valore per l'utente:** la lista diventa un piano, senza fatica.
- **Valore per il ristoratore:** domanda qualificata con una data: "12 persone pensano di venire questo weekend" (VISIONE: utenti già in fase di scelta).
- **Sforzo:** S (una colonna `piano_al` nei salvati: migrazione piccola, nessun dato toccato).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA.

## 21/10/2026 (notte, CEO che chiude — solo chiavi di volta, regola dello sprint)

### 13. Tutte le slide del carosello in un colpo ("5 posti a Roma" in 5 screenshot)
- **Problema:** i post "5 posti dove…" di Instagram sono caroselli: ogni locale sta su una slide. Oggi il Condividi di Android legge solo il primo screenshot e lo dice ("ho letto solo la prima"). Si perdono 4 posti su 5 (`PROBLEMI.md`, 8).
- **Cosa fa:** condividi fino a 5 screenshot insieme; Mapetite li legge tutti e mostra un elenco unico senza doppioni ("Nel post ci sono 5 posti"): il primo si salva come oggi, gli altri con "+ Salva".
- **Da dove nasce:** GeoTok e Korka leggono didascalia, scritte e profili taggati di un video, ma un video alla volta ([GeoTok](https://peerlist.io/shalex/project/geotok--save-every-tiktok-worth-eating-at), [Korka](https://apps.apple.com/app/id6762612703)). Places: Save & Organize è gratis solo per 2 posti ([App Store](https://apps.apple.com/us/app/-/id6737359980)). Noi: tutto il carosello, gratis, e ogni posto verificato su Google prima di salvarlo.
- **Valore per l'utente:** il post "classifica" diventa una lista in un gesto.
- **Valore per il ristoratore:** sapere da quali post arrivano i salvataggi del proprio locale ("3 persone ti hanno salvato da un post di @creator") nel pannello: dato che oggi nessuno gli dà.
- **Sforzo:** S. `ricevi` legge fino a 5 immagini, una chiamata Haiku ciascuna (o una sola con più immagini), unisce i locali con `fromParsed`.
- **Costo Google/Haiku:** Haiku circa 0,3 centesimi a immagine; Google invariato (1 ricerca automatica, le altre a tocco).
- **Stato proposto:** PRONTA.

### 14. Il verdetto subito, appena salvato dal reel
- **Problema:** chi salva dal reel vede "✓ Salvato" e un indirizzo: il differenziatore (il verdetto Mapetite) non si vede nel momento più forte della demo.
- **Cosa fa:** nella card "✓ Salvato in 📌 Voglio andarci" compare la riga del verdetto ("✦ Carbonara da manuale, sala piccola e rumorosa") presa dalla cache o scritta al volo con lo stesso tetto dei verdetti dei salvati (25 al giorno).
- **Da dove nasce:** Drawer, Corner e Go There trasformano il reel in un pin; nessuno dice se il posto merita ([Drawer](https://apps.apple.com/us/app/-/id582432085), [Corner](https://apps.apple.com/app/id1668282277), [Go There](https://hunted.space/product/go-there)). Noi sì, dalle recensioni e senza inventare.
- **Valore per l'utente:** sa subito se il posto visto sui social vale davvero, prima ancora di aprirlo.
- **Valore per il ristoratore:** il verdetto onesto è ciò che i locali verificati potranno arricchire (foto, serate) nel piano a pagamento.
- **Sforzo:** S. Riusa `/api/places/verdetto` (lo stesso della scheda dei salvati).
- **Costo Google/Haiku:** per i locali senza verdetto in cache: 1 Place Details + 1 Haiku, dentro il tetto di 25 al giorno già esistente.
- **Stato proposto:** PRONTA. **Già coperta (verificato il 18/11): `reel-save.tsx` chiede il verdetto a `/api/places/verdetto` subito dopo il salvataggio.**

## 20/10/2026 (sessione delle 05:00, CEO che chiude)

### 10. "Prenota come l'ultima volta" (il tavolo del posto fisso in un tocco)
- **Problema:** `PROBLEMI.md` n. 7: i clienti che tornano valgono la metà del lavoro di un locale, ma per riprenotare si riparte da zero (app, orari, persone).
- **Cosa fa:** nella scheda di un posto fisso (2+ visite) il foglio Prenota si apre già con lo stesso numero di persone e la stessa fascia oraria dell'ultima prenotazione fatta da Mapetite su quel locale; resta solo da scegliere il giorno.
- **Da dove nasce:** Beli ora prenota con Resy dentro l'app ([blog Resy](https://blog.resy.com/?p=93063)), ma ogni volta da capo. Noi partiamo da quello che hai già fatto lì.
- **Valore per l'utente:** riprenotare il solito posto in 2 tocchi.
- **Valore per il ristoratore:** più prenotazioni dai clienti fedeli, senza commissioni a coperto (`PROBLEMI.md` n. 4).
- **Sforzo:** S (le prenotazioni sono già sul telefono; si legge l'ultima per quel locale).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA → **FATTA il 20/10** (per ogni locale già prenotato da Mapetite, non solo i posti fissi: il segnale c'è già).

### 11. "È la mia 3ª volta da voi" nella richiesta di prenotazione (scelto dall'utente)
- **Problema:** `PROBLEMI.md` n. 7 e n. 1: il ristoratore non riconosce i clienti fedeli quando prenotano, e non sa a chi tenere il tavolo.
- **Cosa fa:** se il locale è un tuo posto fisso, il messaggio di prenotazione propone una riga in più, spenta di default: "È la mia 3ª volta da voi". La accendi tu, una volta.
- **Da dove nasce:** SevenRooms e TheFork Manager riconoscono i clienti abituali solo se il locale ha il loro gestionale; noi lo portiamo nella richiesta stessa, decisa dal cliente, senza CRM.
- **Valore per l'utente:** essere riconosciuto (tavolo migliore, un saluto) senza tessere.
- **Valore per il ristoratore:** sa chi è un cliente fedele prima che arrivi; base di un piano Pro "i tuoi clienti fissi".
- **Sforzo:** S (testo della richiesta e un interruttore).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA → **FATTA il 20/10** ("Sarà la mia 3ª volta da voi", neutro rispetto al genere).

### 12. "Grazie di essere tornato": un piccolo omaggio deciso dal locale
- **Problema:** `PROBLEMI.md` n. 7: i programmi fedeltà funzionano (dati Toast, sotto) ma richiedono POS, tessere o QR.
- **Cosa fa:** il titolare verificato può offrire un omaggio semplice (un caffè, il dolce) a chi ha segnato "Ci sono tornato" 2+ volte; l'utente lo vede nella scheda e lo mostra al tavolo. Nessun pagamento.
- **Da dove nasce:** Toast dice che chi entra in un programma fedeltà torna molto di più ([Stacker via KEYT](https://keyt.com/?p=1472466)); Izicap/Nexi lo fanno dal POS. Noi senza hardware, legato alla visita vera.
- **Valore per l'utente:** un motivo in più per tornare dove sta bene.
- **Valore per il ristoratore:** fedeltà misurata (il numero "↻ tornati" del pannello) a costo quasi zero: è il cuore di un abbonamento.
- **Sforzo:** M (omaggio nel pannello, riga in scheda, controllo antiabuso). **Rischio:** "Ci sono tornato" si segna da soli: va legato a una prenotazione o a una prova.
- **Costo Google/Haiku:** zero.
- **Stato proposto:** **DA DECIDERE LORENZO.** "Lasciamo ai locali verificati offrire un omaggio a chi torna (nessun denaro, solo da mostrare al tavolo)?"
- **Decisione di Lorenzo (29/10): SÌ. Progetto del team (29/10 notte), da costruire nelle prossime sessioni:**
  1. **Nel pannello del locale verificato** (`/per-i-ristoratori`, dopo "Rivendica"): "Omaggio a chi torna" con un solo campo di testo breve ("un caffè", "il dolce", max 40 caratteri), da quante visite (2 o 3) e un interruttore acceso/spento. Niente sconti in denaro né percentuali: quelli sono pagamenti e restano a Lorenzo.
  2. **Per l'utente:** nella scheda, se ha segnato quel locale 2+ volte **con una prova** (prenotazione fatta da Mapetite con esito "Mi è piaciuto/Non fa per me", o "Ci sono stato" segnato sul posto, proposta 28), compare "🎁 Il locale ti offre un caffè: mostralo al tavolo". Si mostra una schermata con nome, data di oggi e un codice di 4 lettere che cambia ogni giorno (contro lo screenshot girato agli amici).
  3. **Antiabuso:** un omaggio per persona per locale ogni 30 giorni; "Ci sono tornato" senza prova non conta.
  4. **Dati:** tabella `omaggi` (locale, testo, soglia, acceso) e `omaggi_usati` (utente, locale, giorno); RLS: il titolare scrive solo il suo locale.
  5. **Nel pannello:** "Omaggi mostrati questo mese" accanto a "↻ tornati": la fedeltà misurata che il locale pagherebbe.
  - **Sforzo:** M. **Costo:** zero. **Prima di accenderlo:** almeno un locale verificato che lo voglia (contatto: Lorenzo/Roberto).
  - **COSTRUITA il 30/10 notte (sessione 03:06).** Scelte del team rispetto al progetto: la prova è la posizione **nel momento in cui si mostra l'omaggio al tavolo** (il telefono deve essere entro 150 m dal locale; può chiedere il permesso, solo dopo il tocco), non le visite passate: così vale anche per chi ha segnato le visite prima di "📍 sul posto". Il codice di 4 lettere è uguale per tutti i clienti del locale quel giorno, così il personale lo legge nel pannello. Colonne `places.omaggio_testo` / `omaggio_soglia` invece di una tabella `omaggi` (come le serate tranquille); `omaggi_usati` per il limite di 30 giorni. Parole come "sconto", "euro", "%" non si possono salvare.

## 20/10/2026 (seconda sessione della notte, CEO che chiude)

### 7. "Aperto da poco" (i locali nuovi giusti per te)
- **Problema:** `PROBLEMI.md` n. 6: i locali nuovi hanno poche recensioni e Google li mette dietro i famosi; quasi metà chiude entro 5 anni.
- **Cosa fa:** il titolare verificato scrive nel pannello il mese di apertura; in scheda compare "🆕 Aperto da 3 mesi"; nelle ricerche Mapetite un locale aperto da meno di 12 mesi non è penalizzato per le poche recensioni (sotto il pavimento qualità resta solo se ha almeno qualche voto buono). Dopo: in home "Nuovo vicino ai tuoi posti" per chi ha salvati dello stesso tipo e zona.
- **Da dove nasce:** Mapstr Plus dà accesso alle pre-aperture solo a Parigi e solo a chi paga ([Tendance Hôtellerie, 31/7/2026](https://www.tendancehotellerie.fr/articles-breves/communique-de-presse/23822-article/mapstr-offre-desormais-a-ses-utilisateurs-un-acces-exclusif-a-des-pre-ouvertures-de-nouveaux-lieux)); Places le sceglie a mano. Noi gratis, a Roma e Milano, legate ai gusti: mai al più popolare.
- **Valore per l'utente:** scopre prima degli altri il posto giusto per lui.
- **Valore per il ristoratore:** è il motivo per verificarsi nei primi mesi, i più fragili; base del piano Growth "fatti trovare da chi ama il tuo genere".
- **Sforzo:** M (una colonna `aperto_dal` sul locale verificato, riga in scheda, piccola regola nel ranking).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA.

### 8. "I tuoi posti fissi" (chi torna, senza tessere)
- **Problema:** la fedeltà oggi passa da POS e QR (Izicap con Nexi, Pubster); il ristoratore non sa se chi arriva da Mapetite torna.
- **Cosa fa:** il secondo "Com'è andata?" sullo stesso locale diventa "Ci sei tornato"; nel profilo "I tuoi posti fissi" (2+ visite), da proporre agli amici; nel pannello del ristoratore "N persone di Mapetite sono tornate 2 o più volte" (solo numeri aggregati).
- **Da dove nasce:** Izicap misura chi paga ([AziendaBanca](https://www.aziendabanca.it/notizie/tecno/izicap-smart-pos-nexi)); noi chi sceglie di tornare, senza tessera né POS.
- **Valore per l'utente:** una lista "sicuri" pronta, che si costruisce da sola.
- **Valore per il ristoratore:** prova di clienti fedeli, non solo nuovi: un numero da piano Growth.
- **Sforzo:** M (conteggio sulle visite già registrate nel diario, nessun dato nuovo da chiedere).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA → **FATTA il 20/10 (sessione delle 05:00).** Premi o tessera fedeltà: passo separato, DA DECIDERE LORENZO (proposta 12).

### 9. Serata di pre-apertura per chi ama il genere
- **Problema:** come la 7: i primi clienti giusti e le prime recensioni vere.
- **Cosa fa:** un locale verificato che sta per aprire invita 10–20 persone di Mapetite con salvati simili nella zona.
- **Da dove nasce:** Mapstr Plus lo fa per chi paga l'abbonamento; noi scegliamo gli invitati per gusto.
- **Valore per il ristoratore:** clienti giusti dalla prima sera; possibile servizio a pagamento più avanti.
- **Sforzo:** L (inviti, posti limitati, rapporto diretto con i locali).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** DA DECIDERE LORENZO: "Proponiamo ai primi ristoratori verificati una serata di pre-apertura gratuita con utenti scelti per gusto?"
- **Decisione di Lorenzo (29/10): SÌ, si progetta; i contatti con i locali restano a Lorenzo/Roberto. Progetto del team (29/10 notte):**
  1. **Chi invitare (per gusto, non per popolarità):** persone con 3+ salvati dello stesso tipo nella zona del locale (es. "trattoria" a Monti) e "mappa del gusto" compatibile (cucina, spesa, diete). Mai in base a quanti follower o recensioni hanno: Mapstr lo dà a chi paga (`COMPETITOR.md`, 29/10), noi a chi ha il gusto giusto.
  2. **Come arriva l'invito:** avviso push (proposta 6, già costruita) e una card in home "Sei tra i 15 invitati alla pre-apertura di …": data, ora, posti, "Partecipo / No grazie". Posti limitati, primo che conferma.
  3. **Dopo la serata:** "Com'è andata?" come per le prenotazioni; le opinioni restano dentro Mapetite con l'etichetta "pre-apertura" (trasparenza, Legge 34/2026 sulle recensioni: `PROBLEMI.md`, 12).
  4. **Per il locale:** nel pannello quanti hanno confermato e quanti sono tornati dopo l'apertura. Gratis per i primi locali; un eventuale prezzo è "DA DECIDERE LORENZO".
  5. **Privacy:** al locale arrivano solo nome di battesimo e numero di persone, mai i salvati né i gusti.
  - **Sforzo:** L (inviti, posti, card in home, pannello). **Costo:** zero. **Primo passo:** Lorenzo o Roberto trovano un locale in apertura a Roma; il team costruisce gli inviti quando c'è una data vera.

## 20/10/2026 (notte, CEO che chiude)

### 4. "A quell'ora è chiuso? Ecco chi è aperto"
- **Problema:** prenotazioni perse quando il locale è chiuso (`PROBLEMI.md`, 2). Dal 19/10 il foglio Prenota dice se a quell'ora il locale risulta chiuso; oggi però l'utente resta senza alternativa.
- **Cosa fa:** quando l'ora scelta risulta chiusa, sotto l'avviso compaiono 1–2 locali della stessa ricerca (o dei tuoi salvati) aperti a quell'ora, con il loro verdetto: un tocco apre il loro foglio Prenota con giorno, ora e persone già scritti.
- **Da dove nasce:** TheFork mostra "altri ristoranti disponibili" ma solo tra i suoi locali affiliati e ordinati per promozione; noi tra i posti adatti alla TUA richiesta (stesso giudizio di Haiku), senza pagare posizioni.
- **Valore per l'utente:** la serata non salta: passa al secondo posto giusto in un tocco.
- **Valore per il ristoratore:** domanda qualificata nelle serate in cui altri sono chiusi; è una riga del pannello ("N persone sono arrivate da te perché un altro era chiuso").
- **Sforzo:** S. Dati già nel telefono (orari e verdetti della ricerca).
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA.

### 5. "Lascia la recensione dove serve al locale"
- **Problema:** recensioni false e poca fiducia nelle stelle (`PROBLEMI.md`, 3); i piccoli locali bravi hanno poche recensioni e restano invisibili rispetto ai posti turistici.
- **Cosa fa:** dopo un "Com'è andata?" con 👍, una riga facoltativa: "Ti è piaciuto? Aiuta il locale: lascia due righe su Google" (link ufficiale di Google alla scrittura della recensione, nessun dato passa da noi). Solo per i locali con meno di 300 recensioni: chi ne ha migliaia non ne ha bisogno.
- **Da dove nasce:** Beli e Corner tengono le opinioni dentro l'app; il ristoratore piccolo vive delle recensioni Google. Noi siamo gli unici a spingere il passaparola verso chi è poco conosciuto (VISIONE: non mainstream), con recensioni vere di chi c'è stato.
- **Valore per l'utente:** un gesto utile in un tocco, senza scrivere niente in Mapetite.
- **Valore per il ristoratore:** recensioni vere di clienti contenti; nel pannello "N clienti Mapetite ti hanno lasciato una recensione". Argomento forte per il piano Verified.
- **Sforzo:** S.
- **Costo Google/Haiku:** zero (link pubblico, nessuna chiamata API).
- **Stato proposto:** PRONTA.

### 6. "Avvisami se si libera" (lista d'attesa della serata)
- **Problema:** no-show e tavoli liberati all'ultimo (`PROBLEMI.md`, 1). Un tavolo disdetto alle 19 resta vuoto perché nessuno lo sa.
- **Cosa fa:** su un locale salvato, "Avvisami se si libera stasera". Quando il locale (verificato) segna un tavolo libero nel pannello, chi aspetta riceve una notifica.
- **Da dove nasce:** Corner e Resy hanno la lista d'attesa ("Notify"); noi la leghiamo ai salvati e alle "Serate tranquille" già fatte.
- **Valore per l'utente:** entrare nel posto che voleva provare.
- **Valore per il ristoratore:** riempie il tavolo disdetto senza commissioni; è la funzione che si paga nel piano Growth.
- **Sforzo:** L. Servono notifiche push (oggi non ci sono) e il titolare attivo nel pannello.
- **Costo Google/Haiku:** zero; le notifiche push del browser sono gratuite ma vanno costruite.
- **Stato proposto:** DA DECIDERE LORENZO: "Costruiamo le notifiche push (gratuite) per avvisi come 'si è liberato un tavolo'?"

## 19/10/2026

### 1. "Hai due tavoli sabato: quale tieni?"
- **Problema:** prenotazioni multiple e no-show (`PROBLEMI.md`, 1). Il 33,8% delle prenotazioni subisce variazioni, disdette o no-show ([BusinessOnline](https://www.businessonline.it/news/cosa-si-rischia-se-si-prenota-al-ristorante-e-non-ci-si-presenta_n83960.html)); chi prenota in due posti per la stessa sera spesso non avvisa quello che scarta (`RICERCA-RISTORATORI.md`, riga 1).
- **Cosa fa:** se in "Le mie prenotazioni" ci sono due prenotazioni per la stessa sera (o lo stesso pranzo), il promemoria diventa uno solo: "Hai 2 tavoli sabato sera: quale tieni?". Tocchi quello che tieni; per l'altro si apre il "Non vado più" già pronto (WhatsApp, chiamata o testo). Nessun pulsante nuovo nelle altre schermate.
- **Da dove nasce:** nei concorrenti analizzati il 19/10 non l'abbiamo vista. TheFork, Zenchef e i gestionali vedono la prenotazione dentro il singolo locale: non possono sapere che la stessa persona ha prenotato anche altrove. Mapetite vede tutte le prenotazioni della persona, quindi è l'unico punto dove si può fare.
- **Valore per l'utente:** non deve ricordarsi di disdire, e lo fa in un tocco senza imbarazzo.
- **Valore per il ristoratore:** il tavolo scartato torna libero ore prima invece di restare vuoto. È un argomento per il piano Verified: "le prenotazioni da Mapetite si disdicono in anticipo". Da misurare con l'evento `prenotazione_disdetta` (già tracciato) aggiungendo il contesto "doppia".
- **Sforzo:** S. Tutto nel telefono, sui dati di `src/lib/booking.ts`; riusa `Disdetta` di `src/components/booking-reminder.tsx`. Controlli nuovi nel giro automatico.
- **Costo Google/Haiku:** zero.
- **Stato proposto:** PRONTA.

### 2. Buoni pasto: "Qui li accettano?" (detto da chi c'è stato)
- **Problema:** pausa pranzo con i buoni pasto (`PROBLEMI.md`, 5). Edenred da solo dichiara 2 milioni di beneficiari e oltre 150.000 esercizi convenzionati ([ESTE, 2022](https://www.este.it/wp-content/uploads/2022/07/Edenred_TR-ES-WELFARE_evento-ESTE_Marco-Galizioli_28.06.22.pdf)). I dati Google che usiamo non dicono se un locale li accetta (`src/lib/google-places.ts`, elenco dei campi).
- **Cosa fa:**
  - nel "Com'è andata?" di una visita a pranzo, una domanda facoltativa a pillole: "Accettavano buoni pasto? Sì / No / Non so";
  - nella scheda, una sola riga "🎫 Buoni pasto: sì, secondo 3 persone" quando almeno 2 risposte concordano (mai da una sola, mai inventata);
  - nel foglio Filtri, in Caratteristiche, "Buoni pasto"; il titolare verificato può confermarlo dal pannello.
- **Da dove nasce:** l'app del circuito Edenred mostra dove si possono usare i buoni, non se ci si mangia bene ([scheda Edenred](https://repo.edenred.it/Scheda_TR_aziende_e_piva.pdf), funzione "Cerca Locali"). BestieBite filtra per dieta e occasione, non per buoni pasto ([App Store](https://apps.apple.com/app/id6444921443)). Noi uniamo le due cose: "posto buono, vicino, che accetta i buoni", con il verdetto.
- **Valore per l'utente:** pranzo di lavoro scelto in pochi secondi, senza la domanda imbarazzante alla cassa.
- **Valore per il ristoratore:** il pranzo feriale è una fascia debole (`RICERCA-RISTORATORI.md`, riga 11). Nel pannello: "N persone hanno cercato pranzo con buoni pasto nella tua zona". Il titolare paga il piano Growth per confermare il dato e farsi trovare da chi cerca proprio questo, senza sconti. Prepara l'accordo con Edenred (`PARTNER.md`).
- **Sforzo:** M. Una migrazione (risposte degli utenti, solo "sì/no/non so" legato a visita, nessun testo libero); riga nella scheda; filtro sui risultati già arrivati e sui salvati.
- **Costo Google/Haiku:** zero (nessuna chiamata in più; il filtro lavora sui dati nostri).
- **Stato proposto:** PRONTA.

### 3. "Cliente di parola": la prenotazione arriva con la tua affidabilità
- **Problema:** no-show (`PROBLEMI.md`, 1). Il locale non sa se chi prenota si presenterà; per difendersi chiede la carta, che frena i clienti onesti.
- **Cosa fa:** quando l'utente prenota da Mapetite, il messaggio al locale può aggiungere una riga, solo se l'utente lo sceglie: "Con Mapetite: 5 prenotazioni, 5 volte presente o disdetto in tempo". La riga appare solo dopo 3 prenotazioni concluse. Nel pannello del ristoratore: quante prenotazioni da Mapetite sono arrivate da clienti di parola.
- **Da dove nasce:** SevenRooms e i gestionali tengono uno storico del cliente, ma (da quanto risulta dalle fonti viste, da verificare) resta chiuso dentro il singolo locale. TheFork chiede la carta a garanzia. Noi portiamo la reputazione del cliente da un locale all'altro, con il suo consenso, e diamo al locale un motivo per **non** chiedere la carta a chi è affidabile.
- **Valore per l'utente:** chi è puntuale viene trattato meglio e non deve lasciare la carta.
- **Valore per il ristoratore:** meno rischio senza spaventare i clienti con la caparra; lo pagherebbe nel piano Growth/Pro perché riduce i tavoli vuoti senza commissioni.
- **Sforzo:** L. Oggi le prenotazioni stanno solo nel telefono: vanno salvate sul server (migrazione), serve un modo onesto per sapere se la persona si è presentata (oggi solo il "Com'è andata?", cioè dichiarato dall'utente; la conferma vera arriva con il locale verificato o con un gestionale, `PARTNER.md`), consenso esplicito e informativa privacy.
- **Costo Google/Haiku:** zero.
- **Stato proposto:** DA DECIDERE LORENZO — "Possiamo salvare le prenotazioni sul server e mostrare al locale, solo con il consenso dell'utente, quante volte si è presentato?"
- **Avanzamento:** passo 1 FATTO il 29/10 (riga "di parola" nel messaggio, dal telefono). **Passo 2 FATTO il 31/10 pomeriggio:** "Tienile sul tuo account" in /prenotazioni, spento di base, informativa in /privacy; tabelle `prenotazioni` e `prenotazioni_consenso` (RLS: senza consenso il database rifiuta). Passo 3 PRONTA: nel pannello del locale verificato il numero di prenotazioni da Mapetite e quante da clienti di parola, senza nomi, con una riga in più nell'informativa e una nel consenso.

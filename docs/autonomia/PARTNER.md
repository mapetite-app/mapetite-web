# Partner possibili

Per ogni partner: chi è, quanti locali raggiunge (con fonte), cosa ci darebbe, cosa ci guadagna lui, se ha un'API o un programma partner pubblico, e una bozza di email pronta per Lorenzo o Roberto.
**Nessuno è stato contattato.** Le email sono bozze: le manda Lorenzo o Roberto, quando vogliono.
Regola: dove non c'è un dato con fonte, "dato non trovato". Ultimo aggiornamento: 10/12/2026 (TheFork verso American Express: annunciato il 15/6/2026, chiusura non verificata, [comunicato Amex](https://ir.americanexpress.com/news/investor-relations-news/investor-relations-news-details/2026/American-Express-Announces-Proposed-Acquisition-of-TheFork-a-Leading-European-Restaurant-Booking-Platform/default.aspx): condizioni per partner e affiliati potrebbero cambiare, la bozza resta ultima in ordine. Quandoo con FIPE contro il no-show dal 19/2/2026, [Teleborsa](https://www.teleborsa.it/News/2026/02/19/fipe-e-quandoo-uniscono-le-forze-per-le-prenotazioni-online-111.html): nessun contatto).

## Ordine consigliato
1. **Zenchef/CoverManager** e **Zucchetti**: risolvono il no-show vero (la prenotazione entra nell'agenda del locale) e non sono concorrenti sul cliente finale.
2. **Fipe**: credibilità e accesso ai ristoratori per le interviste.
3. **Edenred** e **Satispay**: pagamenti e pausa pranzo, utili dopo i primi ristoratori.
4. **Google**: è già la nostra fonte; le prenotazioni da Google sono un percorso tecnico lungo.
5. **TheFork**: il più grande, ma è anche un concorrente sul cliente finale. Ultimo.
6. **Deliveroo/Glovo**: non pertinenti (non facciamo consegne, `RICERCA-RISTORATORI.md` riga 5).

---

## Bozza per Roberto: "Stasera c'è posto" (proposta 25, decisa da Lorenzo il 29/10)
**Nessun contatto è stato fatto.** Sono due bozze pronte: le manda Roberto (o Lorenzo) quando vuole. Ordine consigliato: prima Zenchef/CoverManager (nessuna commissione, non è un concorrente sul cliente), TheFork solo dopo.
**Cosa chiediamo, in una riga:** leggere i tavoli liberi di stasera (fascia oraria e numero di persone) dei locali che lo vogliono, e mandare lì la prenotazione dall'app.
**Cosa vede l'utente, se dicono sì:** sulle card della ricerca "stasera" un segno "🟢 tavolo alle 21"; un tocco e prenota nel loro sistema. L'ordine dei risultati non cambia mai (il posto giusto resta primo anche se è pieno: regola di `VISIONE.md`).
**Cosa offriamo noi:** clienti che hanno già salvato il locale (domanda qualificata), tavoli delle disdette dell'ultima ora riempiti, nessuna commissione da parte nostra nella fase pilota.
**Domande da fare (servono per decidere):** 1) avete un'API o un programma partner per leggere le disponibilità? 2) a quali condizioni (costo, commissione al locale, contratto)? 3) serve il consenso del singolo locale? 4) un pilota con 5–10 locali a Roma è possibile?
**Aggiornato il 30/10 (domanda di Lorenzo: "l'AI può prenotare da sola sui siti che hanno un portale?").** Entrare nei siti con un robot e compilare il modulo al posto della persona non si fa: i termini di TheFork, Quandoo e OpenTable lo vietano, ci sono i captcha, servirebbe mandare a terzi nome, telefono e a volte la carta della persona, e un browser in cloud è un servizio a pagamento nuovo. La prenotazione **automatica in un tocco** arriva solo da queste API per partner. Da oggi nell'app c'è il passo intermedio: se il sito del locale usa il modulo di una piattaforma, "Prenota su TheFork" lo apre direttamente. **Quandoo** va aggiunto ai destinatari: è partner di Fipe per le prenotazioni (`COMPETITOR.md`, 24/10) e secondo una ricerca di un fornitore è sul 29,2% dei siti di ristoranti italiani che hanno una prenotazione online, contro il 30% di TheFork ([wmtips](https://www.wmtips.com/technologies/restaurant-booking/country/it/), dato indicativo). Stessa bozza di Zenchef, cambiando il nome.

- **Bozza a Zenchef/CoverManager:**
  > Oggetto: Tavoli liberi di stasera: un pilota a Roma con Mapetite
  >
  > Buongiorno,
  > sono Roberto, di Mapetite: un'app italiana (Roma e Milano) dove le persone salvano i locali visti sui social e li ritrovano quando devono scegliere. Ogni locale ha un verdetto scritto dalle recensioni vere.
  > Molti nostri utenti cercano "dove andiamo stasera" tra posti che hanno già salvato. Vorremmo mostrare, solo per i vostri locali che lo desiderano, i tavoli ancora liberi della serata e mandare la prenotazione direttamente nella loro agenda: è il modo più semplice per riempire i tavoli lasciati dalle disdette dell'ultima ora.
  > Avete un'API o un programma partner per leggere le disponibilità e ricevere prenotazioni? Ci piacerebbe partire con un pilota di 5–10 ristoranti a Roma. Bastano 20 minuti per mostrarvi l'app dal telefono.
  > Grazie,
  > Roberto, Mapetite

- **Bozza a TheFork (dopo Zenchef):**
  > Oggetto: Mapetite: clienti già decisi per i tavoli liberi di stasera
  >
  > Buongiorno,
  > sono Roberto, di Mapetite, app italiana per salvare e ritrovare bar e ristoranti a Roma e Milano. I nostri utenti arrivano al momento della prenotazione avendo già scelto il locale.
  > Vorremmo capire se è possibile mostrare nella nostra app le disponibilità della serata dei ristoranti TheFork e far partire la prenotazione verso di voi, e a quali condizioni per noi e per i locali.
  > Grazie,
  > Roberto, Mapetite

## Bozze per Lorenzo: "l'assistente che prenota per te" (8/11) — DA DECIDERE LORENZO
**Nessun contatto è stato fatto. Non inviare senza decisione di Lorenzo.** Richiesta del founder dell'8/11: un assistente che prenota al posto della persona e propone alternative se non c'è posto. Senza accordi non si automatizzano i siti delle piattaforme (termini d'uso, niente scraping): servono le loro API per partner. Nell'app oggi: "Prenota su TheFork/Quandoo" apre il modulo del locale con i dati della persona già copiati, poi "L'hai prenotato?" salva la prenotazione. Link con giorno/ora/persone già impostati: formato dei parametri non verificato (siti non raggiungibili dalla sessione), quindi oggi link semplice.
**Domanda per Lorenzo:** "Mandiamo (tu o Roberto) queste due richieste, prima Quandoo e poi TheFork?"
**16/11:** esempio da citare nella bozza: Resy ha portato le prenotazioni dentro Beli, un'app di consigli che non è una piattaforma di prenotazione ([Resy](https://blog.resy.com/newsroom/resy-launches-reservations-in-beli/)). È lo stesso accordo che chiederemmo noi (proposta 63).
**18/11 (CEO che chiude):** American Express ha annunciato il 15/6/2026 l'acquisto di TheFork (700 milioni di dollari, chiusura prevista entro fine 2026); possiede già Resy, cioè la piattaforma che ha portato le prenotazioni dentro Beli ([Teleborsa](https://www.teleborsa.it/AMP/News/2026/06/15/american-express-acquistera-thefork-da-tripadvisor-per-700-milioni-di-dollari-153.html), [Resy](https://blog.resy.com/newsroom/resy-launches-reservations-in-beli/)). La chiusura il 1/11 non è confermata da fonti ufficiali. Per la bozza a TheFork: citare il caso Resy–Beli come "lo stesso gruppo l'ha già fatto". Nessun contatto fatto; la domanda per Lorenzo resta quella sopra.

- **Bozza a Quandoo (programma partner / affiliate API):**
  > Oggetto: Mapetite × Quandoo: prenotazioni da clienti che hanno già scelto, Roma e Milano
  >
  > Buongiorno, sono Lorenzo, founder di Mapetite: app italiana dove le persone salvano i locali visti sui social e li ritrovano quando devono scegliere, concentrata su Roma e Milano.
  > Vorremmo diventare vostro partner di distribuzione: leggere le disponibilità in tempo reale dei ristoranti Quandoo e, con il consenso esplicito dell'utente, inviare la prenotazione a suo nome (nome, cellulare, persone, orario), proponendo un altro locale Quandoo se non c'è posto.
  > Offriamo domanda qualificata: persone che hanno già salvato quel locale e sono al momento della scelta, con dati anonimi su cosa cercano per zona. Siamo aperti a discutere una commissione per prenotazione onorata.
  > Avete un programma partner o un'API affiliate? Bastano 20 minuti per mostrarvi l'app dal telefono.
  > Grazie, Lorenzo, Mapetite

- **Bozza a TheFork (programma affiliati / partner):**
  > Oggetto: Mapetite: utenti già decisi, pronti a prenotare sui ristoranti TheFork
  >
  > Buongiorno, sono Lorenzo, founder di Mapetite, app italiana per salvare e ritrovare bar e ristoranti a Roma e Milano: i nostri utenti arrivano alla prenotazione avendo già scelto il locale.
  > Vorremmo capire se esiste un programma affiliati o un'API partner per mostrare le disponibilità in tempo reale dei vostri ristoranti e prenotare per conto dell'utente, con il suo consenso esplicito, anche proponendo un'alternativa TheFork quando il locale è pieno.
  > In cambio portiamo domanda qualificata nelle due città dove siamo concentrati; siamo disponibili a parlare di una commissione per prenotazione.
  > A chi possiamo rivolgerci? Grazie, Lorenzo, Mapetite

## Zenchef + CoverManager
- **Chi è:** gruppo europeo di gestionali per prenotazioni, proprietà del fondo PSG Equity; fusione del luglio 2025.
- **Quanti locali:** oltre 36.000 ristoranti in più di 20 paesi ([Maddyness](https://www.maddyness.com/2025/07/15/foodtech-zenchef-fusionne-avec-son-rival-espagnol-covermanager/)). In Italia: dato non trovato.
- **Cosa ci darebbe:** la prenotazione fatta da Mapetite entra nell'agenda del locale; la disdetta ("Non vado più") libera il tavolo da sola; conferma vera della visita.
- **Cosa ci guadagna:** prenotazioni da clienti nuovi senza commissioni (è il loro messaggio di vendita, [Hotel Tech Report](https://hoteltechreport.com/it/food-and-beverage/restaurant-reservation-software/zenchef)); un canale di scoperta che loro non hanno.
- **API o programma partner pubblico:** dato non trovato nelle ricerche del 19/10 (la scheda cita collegamenti con i software di cassa). Da chiedere.
- **Email (bozza):**
  > Oggetto: Mapetite: clienti nuovi per i ristoranti Zenchef, senza commissioni
  >
  > Buongiorno,
  > sono Lorenzo, founder di Mapetite, un'app italiana (Roma e Milano) che aiuta le persone a salvare i locali visti sui social e a ritrovarli quando devono scegliere dove andare. Ogni locale ha un verdetto scritto a partire dalle recensioni vere.
  > Molti nostri utenti salvano un ristorante settimane prima di prenotarlo. Oggi la prenotazione parte da Mapetite con un messaggio al locale; vorremmo che entrasse direttamente nell'agenda Zenchef, e che una disdetta liberasse subito il tavolo.
  > Avete un programma partner o un'API per chi porta prenotazioni? Mi bastano 20 minuti per mostrarvi l'app dal telefono.
  > Grazie,
  > Lorenzo, founder di Mapetite
- **Aggiunto il 23/10 (proposta 25):** chiedere anche la **lettura delle disponibilità di oggi** (tavoli liberi per fascia oraria) per mostrare "🟢 tavolo alle 21" sulle card della ricerca "stasera", come fa Places con "Table Tonight" ([Time Out](https://www.timeout.com/newyork/news/the-founder-of-dating-app-raya-has-a-new-way-to-score-last-minute-restaurant-reservations-010626)). Frase da aggiungere alla bozza: "Ci interessa anche leggere le disponibilità della serata, per mandare clienti sui tavoli liberati dalle disdette dell'ultima ora." Decisione: Lorenzo (proposta 25).

## Zucchetti (Zucchetti Horeca, Pienissimo Pro)
- **Chi è:** grande gruppo italiano di software; per la ristorazione fa cassa, sala e, con Pienissimo Pro, marketing e prenotazioni.
- **Quanti locali:** oltre 28.000 clienti nella divisione hotel e ristoranti (dato 2017, [01net](https://www.01net.it/tecnologia-italiana-per-hotel-e-ristoranti-nasce-zucchetti-horeca/)); Pienissimo Pro oltre 2.000 licenze in Italia e oltre 200 rivenditori ([Quality Travel](https://www.qualitytravel.it/?p=158305)).
- **Cosa ci darebbe:** accesso ai locali italiani che usano già un loro gestionale; prenotazioni e disdette nella loro agenda; in futuro la caparra.
- **Cosa ci guadagna:** un canale di clienti nuovi per i suoi locali, da offrire come servizio in più ai rivenditori.
- **API o programma partner pubblico:** dato non trovato. Da chiedere.
- **Email (bozza):**
  > Oggetto: Mapetite + Pienissimo Pro: dal locale salvato al tavolo prenotato
  >
  > Buongiorno,
  > sono Lorenzo, founder di Mapetite, app italiana per scoprire e salvare bar e ristoranti a Roma e Milano. I nostri utenti salvano i locali visti sui social e li ritrovano quando devono decidere; da lì prenotano.
  > Vorremmo che queste prenotazioni arrivassero direttamente nei gestionali Zucchetti, con promemoria e disdette che liberano il tavolo: meno tavoli vuoti per i vostri clienti, senza commissioni a coperto.
  > Esiste un programma per integrazioni di terze parti con Pienissimo Pro o con i gestionali di sala? Posso mostrarvi l'app in 20 minuti.
  > Grazie,
  > Lorenzo, founder di Mapetite

## Fipe — Federazione Italiana Pubblici Esercizi (Confcommercio)
- **Chi è:** la principale associazione di bar e ristoranti in Italia.
- **Quanti locali:** oltre 120.000 soci (audizione alla Camera, 2023: [documento](https://documenti.camera.it/leg19/documentiAcquisiti/COM05/Audizioni/leg19.com05.Audizioni.Memoria.PUBBLICO.ideGes.20146.10-10-2023-18-43-18.381.pdf)); il settore conta 328.000 imprese nel 2024 ([Italpress, Rapporto Ristorazione](https://www.italpress.com/?p=522105)).
- **Cosa ci darebbe:** contatti con ristoratori per interviste e pilota; credibilità verso investitori; dati di settore.
- **Cosa ci guadagna:** uno strumento senza commissioni da offrire ai soci (Fipe ha contestato gli aumenti di TheFork: [CorCom](https://www.corrierecomunicazioni.it/digital-economy/the-fork-le-commissioni-salgono-del-126-fipe-aumenti-ingiustificati/)); dati anonimi su cosa cercano i clienti.
- **API o programma partner:** non pertinente. Ci sono le sedi territoriali (Roma, Milano) e le convenzioni per i soci.
- **Novità (24/10):** dal 19/2/2026 Fipe ha un accordo con Quandoo (quasi 6.000 ristoranti in Italia) per la prenotazione online dei soci contro i no-show ([Teleborsa](https://www.teleborsa.it/News/2026/02/19/fipe-e-quandoo-uniscono-le-forze-per-le-prenotazioni-online-111.html)). **Quindi** non proponiamoci come sistema di prenotazione, ma come chi porta clienti che hanno già salvato il locale: la bozza sotto va letta così.
- **Email (bozza):**
  > Oggetto: Un'app italiana senza commissioni per riempire i tavoli: possiamo parlarne?
  >
  > Buongiorno,
  > sono Lorenzo, founder di Mapetite, startup italiana che aiuta le persone a scegliere dove mangiare e bere a Roma e Milano. Non prendiamo commissioni a coperto: mandiamo al locale clienti che lo avevano già salvato, con promemoria e disdette in anticipo contro i tavoli vuoti.
  > Vorremmo ascoltare 5–10 ristoratori associati per capire cosa serve davvero, e valutare una convenzione per i soci.
  > Possiamo fissare una chiamata con la sede di Roma o di Milano?
  > Grazie,
  > Lorenzo, founder di Mapetite

## Edenred (Ticket Restaurant)
- **Chi è:** uno dei principali circuiti di buoni pasto in Italia.
- **Quanti locali:** oltre 150.000 esercizi convenzionati, 80.000 aziende clienti, 2 milioni di beneficiari (presentazione Edenred 2022, [ESTE](https://www.este.it/wp-content/uploads/2022/07/Edenred_TR-ES-WELFARE_evento-ESTE_Marco-Galizioli_28.06.22.pdf); [scheda Edenred](https://repo.edenred.it/Scheda_TR_aziende_e_piva.pdf)). Edenred avverte che la rete cambia nel tempo.
- **Cosa ci darebbe:** sapere quali locali accettano i buoni (oggi non lo sappiamo: vedi `PROBLEMI.md`, 5); in futuro, pagare o lasciare la caparra con il buono.
- **Cosa ci guadagna:** i suoi utenti trovano posti buoni dove usare i buoni, non solo posti vicini; i locali convenzionati riempiono il pranzo.
- **API o programma partner pubblico:** dato non trovato nelle ricerche del 19/10.
- **Email (bozza):**
  > Oggetto: Dove usare i Ticket Restaurant, e mangiare bene
  >
  > Buongiorno,
  > sono Lorenzo, founder di Mapetite, app italiana che aiuta a scegliere dove mangiare a Roma e Milano con un giudizio onesto su ogni locale, scritto a partire dalle recensioni vere.
  > Per la pausa pranzo vorremmo mostrare quali locali accettano i Ticket Restaurant, così chi li usa sceglie un posto buono e non solo il più vicino, e i vostri esercizi convenzionati riempiono il pranzo.
  > È possibile accedere all'elenco dei locali convenzionati o a un programma partner?
  > Grazie,
  > Lorenzo, founder di Mapetite

## Satispay
- **Chi è:** app di pagamento italiana, usata nei negozi e online.
- **Quanti locali:** oltre 350.000 esercenti (settembre 2024, [Milano Finanza](https://www.milanofinanza.it/news/satispay-stringe-una-partnership-con-stripe-per-allargare-la-rete-di-commercianti-in-italia-202409051057243837)). Dal 7 aprile 2025 commissione unica dell'1% per l'esercente sui pagamenti in negozio ([PagamentiDigitali](https://www.pagamentidigitali.it/payment-innovation/satispay-aggiorna-le-commissioni-nuova-strategia-per-il-2025/)). Quanti sono ristoranti: dato non trovato.
- **Cosa ci darebbe:** un modo semplice e molto diffuso in Italia per pagare una caparra senza inserire la carta.
- **Cosa ci guadagna:** pagamenti in più nella ristorazione.
- **API o programma partner pubblico:** sì, portale per sviluppatori ([developers.satispay.com](https://developers.satispay.com)).
- **Email (bozza):**
  > Oggetto: Caparre con Satispay per i ristoranti: un caso d'uso nuovo
  >
  > Buongiorno,
  > sono Lorenzo, founder di Mapetite, app italiana per scegliere e prenotare bar e ristoranti a Roma e Milano. I tavoli prenotati e mai occupati sono uno dei problemi più costosi per i ristoratori; la caparra funziona, ma inserire la carta frena i clienti.
  > Vorremmo proporre la caparra con Satispay: un tocco per il cliente, restituita se si presenta. Ci date un contatto per valutare il caso d'uso e le condizioni per una startup?
  > Grazie,
  > Lorenzo, founder di Mapetite
- **Aggiunto il 28/11 (proposta 96, DA DECIDERE LORENZO):** un secondo caso d'uso per la stessa richiesta: la caparra di una tavolata divisa tra i partecipanti (ognuno paga la sua quota, chi disdice in tempo riceve indietro la sua). Se Lorenzo decide, aggiungere alla bozza sopra una riga: "Ci interessa anche la caparra di gruppo, divisa tra chi partecipa alla cena". Condizioni e costi per una startup: dato non trovato. Nessun contatto fatto.

## Google (Business Profile e prenotazioni da Maps)
- **Chi è:** la nostra fonte dei fatti sui locali (Places API). Il Business Profile è la scheda gestita dal titolare; le prenotazioni dentro Google passano da partner tecnici.
- **Quanti locali:** in Italia, dato non trovato.
- **Cosa ci darebbe:** con l'accesso del titolare al suo profilo, verifica del locale più rapida ("Rivendica"); in futuro, diventare partner di prenotazione.
- **Cosa ci guadagna:** prenotazioni in più dalle schede Maps.
- **API o programma pubblico:** sì: [Business Profile API](https://developers.google.com/my-business) e [Actions Center](https://developers.google.com/actions-center) per le prenotazioni. Percorso tecnico lungo e con requisiti: per noi, dopo i primi ristoratori.
- **Email:** non serve; si parte dalla documentazione pubblica. Prima di usarla, controllare i costi (tetto 20 €/mese) e i termini (nessun contenuto Google salvato).

## TheFork
- **Chi è:** la più grande piattaforma di prenotazione in Italia; ha anche il gestionale TheFork Manager.
- **Quanti locali:** oltre 20.000 ristoranti partner in Italia ([Quality Travel, indagine estate 2025](https://www.qualitytravel.it/estate-2025-survey-thefork-la-vacanza-perfetta-e-a-tavola-per-il-64/169612)).
- **Cosa ci darebbe:** prenotazione vera e garanzia con carta su migliaia di locali.
- **Cosa ci guadagna:** prenotazioni in più, ma pagate dal locale con la sua commissione: in conflitto con il nostro "zero commissioni".
- **API o programma partner pubblico:** dato non trovato.
- **Nota:** è anche un concorrente sul cliente finale. Contattarlo solo dopo aver chiuso con un gestionale senza commissioni, per non dipendere da lui.
- **Email (bozza):**
  > Oggetto: Mapetite: utenti che hanno già scelto, pronti a prenotare
  >
  > Buongiorno,
  > sono Lorenzo, founder di Mapetite, app italiana per salvare e ritrovare locali a Roma e Milano. I nostri utenti arrivano al momento della prenotazione avendo già scelto il locale.
  > Vorremmo capire se esiste un modo per prenotare sui ristoranti TheFork dall'interno della nostra app, e a quali condizioni.
  > Grazie,
  > Lorenzo, founder di Mapetite

## Deliveroo / Glovo
- **Pertinenza:** bassa. Non facciamo consegne (`RICERCA-RISTORATORI.md`, riga 5: commissioni 22–35% sull'ordine, fonti S7 e S8).
- **Al massimo:** un link "Ordina" nella scheda se il locale lo fornisce. Nessun contatto consigliato.

## Nexi (con Izicap) — priorità bassa, aggiunto il 20/10
- **Chi è:** il principale operatore italiano di pagamenti; ha già una convenzione con Fipe per bar e ristoranti ([comunicato Nexi–Fipe, 2022](https://www.fipe.it/wp-content/uploads/2022/02/Nexi_Fipe_ComunicatoStampa.pdf)).
- **Quanti locali:** circa 1 milione di esercenti in tutto, con le banche partner (stessa fonte, dato 2021). Quanti sono ristoranti: dato non trovato.
- **Cosa ci darebbe:** visite confermate da un pagamento vero; un canale per proporre Mapetite ai locali dal POS.
- **Cosa ci guadagna:** un servizio in più sullo SmartPOS: clienti nuovi, non solo fedeltà (Izicap).
- **API o programma partner pubblico:** dato non trovato.
- **Bozza di email (per Lorenzo):**
  > Oggetto: Clienti nuovi per i ristoranti Nexi, dal salvataggio alla visita
  > Buongiorno, sono Lorenzo, founder di Mapetite, app italiana per salvare e scegliere bar e ristoranti a Roma e Milano. Portiamo ai locali persone che li avevano già salvati, senza commissioni a coperto. Vorremmo capire se tra i servizi per lo SmartPOS c'è spazio per un'app che porta domanda nuova. Avete un programma per partner terzi? Bastano 20 minuti.
  > Grazie, Lorenzo

## TeamSystem (Cassa in Cloud) — priorità bassa, aggiunto il 20/10
- **Chi è:** gestionale di cassa cloud per bar e ristoranti del gruppo TeamSystem ([teamsystem.com/horeca](https://www.teamsystem.com/horeca/)).
- **Quanti ristoranti raggiunge:** dato non trovato.
- **Cosa ci darebbe:** in futuro la conferma che una visita è avvenuta (conto pagato), per rendere "Ci sono tornato" una prova e non una dichiarazione.
- **Cosa ci guadagna:** un canale di clienti nuovi e fedeli misurato per i suoi locali, senza costruire un'app per i clienti.
- **API o programma partner:** pagina integrazioni pubblica ([integrazioni e API](https://www.teamsystem.com/horeca/cassa-in-cloud/funzionalita/integrazioni-software-api/)); integra già Plateform per il marketing; API sui clienti non trovate.
- **Bozza email (per Lorenzo o Roberto, da NON inviare senza decisione):**
  > Oggetto: Mapetite × Cassa in Cloud — clienti che tornano
  > Buongiorno, sono Lorenzo di Mapetite, l'app che aiuta le persone a salvare e ritrovare i locali scoperti sui social, a Roma e Milano. Ai ristoratori mostriamo quante persone hanno salvato il locale e quante ci tornano. Vorremmo capire se esiste un modo, con il consenso del cliente, di confermare che una visita c'è stata, per dare ai vostri locali un dato affidabile sui clienti fedeli. Avete un programma partner o API per questo? Grazie, Lorenzo

## Slow Food Editore (guida Osterie d'Italia) — aggiunto il 14/11, DA DECIDERE LORENZO (proposta 57)
- **Chi è:** l'editore di Slow Food; la guida Osterie d'Italia 2027 (37ª edizione) è stata presentata il 19/10/2026 a Torino ([Dissapore](https://www.dissapore.com/ristoranti/le-migliori-osterie-ditalia-del-2027-secondo-slow-food-regione-per-regione/)).
- **Quanti locali:** 1.952 indirizzi recensiti, 335 con la Chiocciola (stessa fonte e [GreenMe](https://www.greenme.it/?p=1445458)). Quanti a Roma e Milano: dato non trovato.
- **Cosa ci darebbe:** un segnale di qualità scritto da persone e non legato alla popolarità, proprio quello della VISIONE; credibilità verso utenti e investitori.
- **Cosa ci guadagna:** lettori nuovi per la guida e la sua app ([App Store](https://apps.apple.com/app/id6752800992), gratuita con acquisti interni): ogni segno sulla scheda porta all'app loro.
- **API o programma partner pubblico:** dato non trovato. Niente lettura delle loro pagine senza accordo (stessa regola di Gambero Rosso).
- **Bozza di email (per Lorenzo, da NON inviare senza decisione):**
  > Oggetto: Mapetite × Osterie d'Italia — la Chiocciola dove le persone salvano i posti
  > Buongiorno, sono Lorenzo, founder di Mapetite, app italiana per salvare e ritrovare bar e ristoranti scoperti sui social, a Roma e Milano. Il nostro obiettivo è far emergere i locali buoni e non di massa, lo stesso spirito della vostra guida. Vorremmo mostrare la Chiocciola sulle schede dei locali premiati, con un link alla vostra app, così il premio arriva anche a chi non ha ancora la guida. Avreste 20 minuti per capire se e come è possibile?
  > Grazie, Lorenzo

## AIC — Associazione Italiana Celiachia (programma "Alimentazione Fuori Casa") — aggiunto il 27/11, DA DECIDERE LORENZO (proposta 93)
- **Chi è:** l'associazione dei celiaci in Italia; gestisce la rete AFC di locali formati sul senza glutine e l'app AIC Mobile.
- **Quanti locali:** oltre 4.500 nella rete AFC ([AIC, Linee guida AFC dell'8/4/2026](https://static.celiachia.it/assets/uploads/2026/04/Linee-Guida-Programma-AFC_08_04_2026.pdf.pdf)). Quanti a Roma e Milano: dato non trovato. L'app AIC Mobile è gratis per i soci, a pagamento per gli altri ([App Store](https://apps.apple.com/it/app/aic-mobile/id393650916)); un documento AIC del 2025 parla di oltre 100.000 utenti (letto solo dall'estratto, da verificare).
- **Cosa ci darebbe:** un segno di garanzia sul senza glutine dato da un ente, non dalle recensioni né dalla popolarità; credibilità verso i celiaci, un pubblico che sceglie con attenzione e torna.
- **Cosa ci guadagna:** la rete AFC davanti a chi salva e sceglie i posti; nuovi iscritti alla sua app; dati aggregati (solo conteggi) su cosa cercano i celiaci a Roma e Milano.
- **API o programma partner pubblico:** dato non trovato. L'elenco è pubblicato sul sito e nell'app, ma non lo leggiamo senza accordo.
- **Bozza di email (per Lorenzo o Roberto, da NON inviare senza decisione):**
  > Oggetto: Mapetite × AIC — i locali AFC dove le persone salvano i posti
  > Buongiorno, sono Lorenzo, founder di Mapetite, app italiana per salvare e ritrovare bar e ristoranti scoperti sui social, a Roma e Milano. Per chi è celiaco mostriamo sulla scheda di ogni locale cosa dicono le recensioni sul senza glutine, senza mai promettere sicurezze che non possiamo dare. Vorremmo mostrare il segno della rete AFC sui locali aderenti, con un link alla vostra app, così la vostra garanzia arriva anche a chi non vi conosce ancora. Avreste 20 minuti per capire se e come è possibile?
  > Grazie, Lorenzo

## Nota del 20/11 (CEO che chiude) — segnali da verificare, nessun contatto
- **TheFork:** un catalogo di API indica un'API per partner "disponibile a breve" ([apis.io](https://apis.io/providers/thefork/)); non è un annuncio di TheFork. Dal 6/11 TheFork è di American Express. La bozza sopra resta valida; prima di mandarla, controllare il sito sviluppatori ufficiale.
- **EveryBite** (dati verificati su menu e allergeni, [Verdict Foodservice](https://www.verdictfoodservice.com/newsletters/everybite-and-3owl-partner-to-offer-personalised-restaurant-menus/)): per ora solo USA, priorità bassa. Utile solo se un giorno serve "senza glutine confermato dal menu".

## Nota del 28/11 (CEO che chiude) — nessun partner nuovo, nessun contatto
- **Google "Chiedi a Maps"** è arrivato in Italia il 16/11 (prenotazioni ancora solo USA, [SmartWorld](https://smartworld.it/news/google-maps-ask-maps-itinerari-liste-salvate.html)): rende più urgente la richiesta a Quandoo/TheFork (bozze sopra, DA-FARE 10), perché la disponibilità dal vivo nei salvati è la prossima mossa di Google.
- **TheFork Feed** (social con amici e creator): TheFork resta un possibile partner per le prenotazioni, ma sul consiglio tra amici diventa concorrente diretto (`COMPETITOR.md`, 28/11).

## Nota del 30/11 (CEO che chiude) — nessun partner nuovo, nessun contatto
Le proposte 100–102 non richiedono partner. I locali milanesi citati per il Dry January 2026 (Linkiesta, Flawless) sono solo esempi da leggere, non da contattare.

## Nota del 1/12 (CEO che chiude) — nessun partner nuovo, nessun contatto
- La caparra delle feste (proposta 104, DA DECIDERE LORENZO) passerebbe dal partner di pagamento già in elenco (Satispay); nessun contatto preso.

## Nota del 2/12 (CEO che chiude) — nessun partner nuovo, nessun contatto
- I buoni regalo pagati (proposta 106, DA DECIDERE LORENZO) passerebbero dal partner di pagamento già in elenco (Satispay); siti di esperienze come Winedering vendono buoni simili, ma non sono partner da contattare ora.

## Nota del 3/12 (CEO che chiude) — nessun partner nuovo, nessun contatto
- Ricerche del giorno su Beli, Corner e no-show: nessun partner nuovo. Per il no-show (12,8% medio, fonte in `COMPETITOR.md` 3/12) i partner restano TheFork e Quandoo (`DA-FARE-LORENZO.md`, 10).


## Nota del 4/12 (CEO che chiude) — nessun partner nuovo, nessun contatto
Corner ora integra prenotazioni ed eventi nei piani con gli amici ([DNYUZ](https://dnyuz.com/?p=225468)): conferma che il passo dopo per noi è TheFork/Quandoo con disponibilità vera, già in `DA-FARE-LORENZO.md` (10). Nessuna bozza nuova.

## Nota dell'11/12 (CEO che chiude) — nessun partner nuovo, nessun contatto
Le proposte 134 e 135 usano solo dati nostri: nessun partner serve. Su TheFork un profilo non ufficiale dà per chiuso a novembre l'acquisto di American Express e condizioni d'uso aggiornate il 1/12 ([yespress](https://yespress.io/thefork.md)): non confermato, la bozza TheFork resta ultima in ordine.

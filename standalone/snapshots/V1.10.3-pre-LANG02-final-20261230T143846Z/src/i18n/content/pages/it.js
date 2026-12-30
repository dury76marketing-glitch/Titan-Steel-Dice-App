// LANG-02 phase 2, Italian wave. Page numbers, page ids, order, numbers and citations follow
// the English V1.24 source exactly. Official terms stay untranslated so players and the English
// rulebook share one vocabulary: Push, Ring-Out, Damage, Shield, Close Combat, Charge, AP, HP,
// Captain, Attack, Fire, Evasion, Energy Fields, Group Attack, Group Charge, and the named powers.
export default {
  pages: {
    1: {
      title: "Copertina",
      text: `MANUALE DEL GIOCATORE
REGOLE BASE E VARIANTI DEL CAMPO DI BATTAGLIA
Comanda i tuoi robot. Controlla i campi di energia.
Collega la tua squadra e vinci la battaglia.
DA 2 O 4 GIOCATORI / 5 ROBOT PER GIOCATORE
VERSIONE 1.24 / ITALIANO
PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24`,
    },
    2: {
      title: "La tua prima battaglia / indice",
      text: `INIZIA QUI
La tua prima battaglia
Comanda cinque robot ed elimina le squadre avversarie. Leggi i passi 1–3 prima della tua prima battaglia. Il passo 4 vale solo per le mappe con terreno segnato.

01  PREPARA IL GIOCO  pp. 3–8
    Per la tua prima battaglia usa due eserciti Standard su Pattern X. Stampa e costruisci i pezzi; prepara la mappa e i dadi.
02  SCHIERATI E IMPARA LE BASI  pp. 9–18
    Scegli una modalità di gioco, schiera, impara le condizioni di vittoria, gli Action Points, il movimento e il combattimento.
03  IMPARA LA TATTICA  pp. 19–35
    Impara gli Energy Fields, le formazioni collegate e le sei Special Powers prima di giocare.
04  ESPLORA ALTRI CAMPI DI BATTAGLIA  pp. 36–39
    Usa pericoli e ostacoli solo quando sono segnati sulla mappa scelta. Tutte le edizioni dell'esercito usano le stesse regole base.

TROVA UNA REGOLA
03–04  La tua squadra, l'equipaggiamento e la scelta dell'edizione dell'esercito
05–08  Costruire il gioco, la Dice App, il conteggio del damage e l'arena
09–10  Impostare la battaglia e vincere la battaglia
11–15  Action Points, movimento, attacchi e Charge
16–18  Dadi da combattimento, contrattacchi, Push individuale e Ring-Out
19–21  I quattro Energy Fields e la loro durata
22–28  Formazioni, Group Attacks, Group Charge e Group Push / Ring-Out
29–35  Energy Power Die e le sei Special Powers
36–39  Pericoli opzionali, interazioni con il terreno e ostacoli solidi
40–42  Profili illustrati degli eserciti Standard, Advanced ed Elite
43     Riferimento rapido / tienilo accanto al tabellone

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    02`,
    },
    3: {
      title: "La tua squadra e l'equipaggiamento",
      text: `INIZIA QUI
La tua squadra e l'equipaggiamento
Ogni giocatore comanda un Captain e quattro Combat Robots. HP significa Health Points. Scegli un'edizione completa dell'esercito (p. 4); tutte le edizioni usano lo stesso campo di battaglia e le stesse regole base.

I TUOI CINQUE ROBOT / ESEMPIO STANDARD
   C        R1        R2        R3        R4
Captain   Robot 1   Robot 2   Robot 3   Robot 4
 5 HP      4 HP      4 HP      4 HP      4 HP

IL CAPTAIN
Finché il tuo Captain sopravvive, la tua squadra può usare la guarigione ordinaria del Repair Field e dell'Energy Absorption, e gli Energy Links (pp. 17, 19–22). Il Captain Elite infligge 2 HP di damage base negli attacchi individuali e nel Group Close Combat o Shooting. Il Group Charge infligge sempre 1 HP per membro.

SE IL TUO CAPTAIN VIENE DISTRUTTO
La guarigione ordinaria e i link terminano. Gli altri poteri di campo attivi, gli attacchi individuali, i counter e le Special Powers funzionano ancora, tranne il Captain Upgrade. Nano guarisce i sopravvissuti; il Group Warp richiede un link legale.

COSA TI SERVE
PER GIOCATORE
Un Captain, quattro Combat Robots, i display piegati, i Damage Markers (pp. 5, 7) e una dashboard per gli Action Points (AP), gli attacchi usati, i campi e i link. Tieni pronti i modelli del Captain potenziato.
EQUIPAGGIAMENTO CONDIVISO
Un campo di battaglia, un contatore dei round e la TITAN STEEL Dice App (p. 6) per tutti i dadi e la conservazione dei token. Segna i campi attivi/spesi, i link e lo stato EMP. Il Captain Upgrade è spiegato a p. 35.

Rimuovi subito un robot quando i suoi HP arrivano a zero. Gli HP non possono superare il massimo attuale; i robot distrutti non tornano.

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    03`,
    },
    4: {
      title: "Scegli l'edizione del tuo esercito",
      text: `EDIZIONI DELL'ESERCITO
Scegli l'edizione del tuo esercito
Tre edizioni. Un solo campo di battaglia. Scegli un esercito completo di cinque robot prima che la battaglia inizi.

CONFRONTO DELLE EDIZIONI
 SPECIFICA                            STANDARD   ADVANCED   ELITE
 HP iniziali del Captain              5          5          6
 HP iniziali del Combat Robot         4          5          6
 Damage base del Captain*             1          1          2
 Damage base del Combat Robot*        1          1          1
 HP totali dell'esercito              21         25         30
 Slot per poteri ordinari             3          4          6
 AP base / proprio turno              3          3          3

*Close Combat individuale, Shooting e Charge. Il Group Close Combat / Shooting usa il damage di ogni membro; il Group Charge è sempre 1 HP per membro.

GIOCO BASE ED ESPANSIONI
Il gioco base include una mappa e due eserciti Standard completi. Advanced ed Elite sono espansioni complete separate. Le partite a quattro giocatori richiedono quattro eserciti completi. Tutte le edizioni condividono mappa, dadi, regole di movimento, Energy Fields e Special Powers. Un Captain vivo può evolvere durante la battaglia (p. 35); gli altri robot e l'edizione originale dell'esercito restano invariati.

SCELTA LIBERA / TUTTE LE MODALITÀ
I giocatori possono scegliere qualsiasi edizione completa che possiedono, comprese battaglie ed alleanze con edizioni miste. Le edizioni superiori sono più forti, quindi gli scontri misti sono sfide volutamente impari. Le forme dei robot sono indicative: tutti i Combat Robots di un'edizione hanno regole identiche.

Vedi i profili illustrati degli eserciti alle pp. 40–42.

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    04`,
    },
    5: {
      title: "Stampa, piega e colloca",
      text: `INIZIA QUI
Stampa, piega e colloca
Stampa i componenti del gioco al 100% della dimensione. Ritaglia il display completo del robot a quattro pannelli. Segui le tre linee di piega per ottenere un supporto triangolare chiuso. I disegni non sono in scala.

1 / COSTRUISCI IL DISPLAY DEL ROBOT
01 RITAGLIA LA STRISCIA — tieni insieme tutti e quattro i pannelli. Taglia solo lungo il contorno pieno.
02 PIEGA IL CENTRO — piega tra le immagini dei robot. Entrambi i robot stampati guardano verso l'esterno.
03 PIEGA ENTRAMBE LE ALETTE DELLA BASE — piega verso l'interno l'aletta GLUE. Piega verso l'interno anche l'aletta con il logo della squadra.
04 INCOLLA E CHIUDI LA BASE — metti la colla sull'aletta GLUE. Premila sul retro dell'aletta del logo. Il logo stampato resta rivolto verso l'esterno.
05 METTILO IN PIEDI — due facce robot; base chiusa. Capovolgilo per vedere il logo della squadra.
Misure del foglio: 50 mm di larghezza, 60 mm di altezza per pannello.
ESEMPIO DI SQUADRA: TEAM ORION.

2 / PIEGA E COLLOCA I DAMAGE MARKERS
Ritaglia una striscia di 7 × 14 mm (due facce da 7 × 7 mm). Piega al centro con la grafica verso l'esterno. Appoggia i marker sul colmo; non incollarli mai. Sei marker occupano 42 mm dei 50 mm del colmo, lasciando 8 mm di spazio.

DISPLAY DEL ROBOT: colmo da 50 mm / 6 marker

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    05`,
    },
    6: {
      title: "Costruisci il campo di battaglia e la Dice App",
      text: `INIZIA QUI / PRINT BUILD PLAY
Costruisci il campo di battaglia e prepara i dadi
Prepara la mappa e i dadi prima dello schieramento. Mantieni tutti i componenti stampati alla dimensione prevista.

01 / TIPOGRAFIA — CONSIGLIATO
Porta il file completo del campo di battaglia in una tipografia professionale. Chiedi una stampa a grandezza piena con le dimensioni della mappa fornite, senza adattamento automatico alla pagina né stiramento.
Consigliato: carta poster da 150–200 g/m², opaca o semilucida. Per una mappa più solida valuta la stampa diretta su foam board o su banner in PVC frontlit.
Controlla la griglia, le etichette e che i display dei robot entrino nei quadrati stampati.
UNA SOLA STAMPA COMPLETA

02 / STAMPA A CASA — ALTERNATIVA
1  Dividi la mappa in riquadri con uno strumento per la stampa di poster. Usa la stessa scala per ogni riquadro.
2  Stampa senza bordi quando possibile, oppure rifila i margini. Facoltativo: plastifica i riquadri prima dell'assemblaggio.
3  Disponili a faccia in su nell'ordine. Allinea ogni linea della griglia e fissa le giunture.
4  Rinforza le giunture sul retro con nastro adesivo in entrambe le direzioni. Appiattisci e controlla la mappa completa.
Solo schema / il numero di riquadri varia.

03 / DICE APP UFFICIALE
TRE DADI VIRTUALI / QUANDO DISPONIBILE
www.printbuildplay.com/free-aps
Trova la TITAN STEEL Dice App sul sito e segui le istruzioni quando sarà disponibile.
Attack (Close Combat), Fire (Shooting) e Special Powers sono i tre dadi virtuali. Salva le ricompense a destra. Il Captain Upgrade aggiunge 2 al suo contatore separato da sei token. La dashboard è un riferimento visivo. La Charge non richiede dado (pp. 15, 16, 29, 35).

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    06`,
    },
    7: {
      title: "Conteggio del damage",
      text: `INIZIA QUI
Conteggio del damage
Segna il damage direttamente sul display di ogni robot. Ogni Damage Marker rosso rappresenta un Health Point (HP) perso, non un HP rimasto.

UN MARKER = 1 HP PERSO
Inizia senza marker. Quando un robot perde HP, aggiungi un marker per ogni HP perso, dopo aver applicato la protezione dello Shield. Quando recupera 1 HP, togli un marker.

LEGGI LA SALUTE DEL TUO ROBOT / ESEMPI STANDARD
COMBAT ROBOT / 4 HP
 0 marker → 4/4 HP · 1 marker → 3/4 HP · 3 marker → 1/4 HP · 4 marker → RIMUOVI / 0 HP
CAPTAIN ROBOT / 5 HP
 0 marker → 5/5 HP · 2 marker → 3/5 HP · 4 marker → 1/5 HP · 5 marker → RIMUOVI / 0 HP

AGGIUNGI SOLO IL DAMAGE RICEVUTO
Aggiungi un marker per ogni HP effettivamente perso. Un Hit potenziato o la Charge di un Captain Elite possono infliggere 2 HP o più. Combina il damage del Group Attack per bersaglio e applica lo Shield una sola volta. Il damage da terreno ignora lo Shield. Rimuovi qualsiasi robot a zero HP, dopo una caduta in Black Hole (pp. 36–38) o un Ring-Out (p. 18). In caso di eliminazione, rimuovi il robot e tutti i suoi Damage Markers. Non guarire mai oltre il massimo attuale di HP.

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    07`,
    },
    8: {
      title: "L'arena — Pattern X",
      text: `INIZIA QUI
L'arena
Il campo di battaglia Pattern X ha 16 righe e 16 colonne. Le icone di energia circolari segnano i quadrati speciali; è la griglia, non la dimensione dell'icona, a determinare movimento e distanza.

PATTERN X
256 quadrati · 16 energy fields · 240 neutri
Colonne A–P, righe 1–16.
4 per tipo · simmetria a 90°

POSIZIONE DEI CAMPI
Damage: G7, J7, G10, J10
Shield: D4, M4, D13, M13
Repair: B2, O2, B15, O15
Targeting: F6, K6, F11, K11

Pattern X: nessun pericolo o solido (terreno: pp. 36–39). Push e Ring-Out valgono su ogni mappa (p. 18).

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    08`,
    },
    9: {
      title: "Imposta la battaglia",
      text: `INIZIA QUI
Imposta la battaglia
Scegli una modalità di gioco e un'edizione completa dell'esercito (p. 4). Ogni giocatore ha bisogno di cinque robot. Le partite a quattro giocatori richiedono quattro eserciti; il gioco base ne fornisce due.

1 VS 1 — due schieramenti opposti.
2 VS 2 — gli schieramenti opposti sono alleati.
FREE-FOR-ALL — quattro squadre indipendenti.

SCHIERA NELL'ORDINE DI GIOCO
1  Assegna gli schieramenti di comune accordo o per sorteggio.
2  Scegli a caso il giocatore che inizia. I turni procedono in senso orario.
3  Il giocatore che inizia colloca tutti e cinque i robot, poi ogni altro giocatore fa lo stesso in senso orario.
4  Colloca i robot su quadrati liberi e legali della linea di base, mai su un pericolo o un ostacolo. Inizia a HP pieni, senza Damage Markers; entrambe le riserve digitali di token partono vuote.

ANGOLI CONDIVISI
Un angolo appartiene a entrambe le linee di base confinanti. Il primo giocatore che lo occupa lo mantiene. Non collocare mai due robot sullo stesso quadrato. Gli alleati non condividono HP, AP, poteri del Captain, Energy Links o token delle Special Powers.

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    09`,
    },
    10: {
      title: "Vincere la battaglia",
      text: `INIZIA QUI / VITTORIA
Vincere la battaglia
Vinci eliminando ogni robot avversario. Perdere il Captain non termina la tua battaglia; i robot sopravvissuti mantengono AP, attacchi individuali e Special Powers ordinarie.

CONDIZIONI DI VITTORIA
1 VS 1 — sconfiggi la squadra avversaria.
2 VS 2 — sconfiggi entrambe le squadre avversarie. Un alleato sopravvissuto può vincere.
FREE-FOR-ALL — sii la squadra che sopravvive per ultima.

ELIMINAZIONE E RESA
Rimuovi i robot a zero HP, dopo una caduta in Black Hole o un Ring-Out. Perdere solo il Captain non elimina il giocatore. Un giocatore senza robot sopravvissuti, o che si arrende, è eliminato: rimuovi i suoi robot, svuota entrambe le riserve e salta i suoi turni futuri. Un alleato sopravvissuto mantiene i propri AP e le proprie abilità. Concludi tutti i risultati di gruppo annunciati, le repliche di combattimento e i bersagli dell'Orbital Laser prima di controllare la vittoria.

QUANDO È PAREGGIO?
10 ROUND — consecutivi senza alcuna perdita effettiva di HP
40 ROUND — completati in totale
Un round termina quando ogni giocatore sopravvissuto ha giocato un turno (i salti per EMP contano). Conta ogni perdita effettiva di HP, compresi terreno, cadute e Ring-Out (tutti gli HP rimanenti persi), anche se poi guariti. Se nessuno schieramento ha vinto, è pareggio a uno dei due limiti o per accordo unanime. Se nessuna squadra sopravvive allo scambio finale, è pareggio. Gli HP rimanenti non sono un criterio di spareggio.

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    10`,
    },
    11: {
      title: "Action Points",
      text: `IL TUO TURNO
Action Points
Normalmente inizi con 3 Action Points (AP). Una Special Power costa 1 AP. Turbo Drive aggiunge 2 AP: 5 in totale, compresa la sua attivazione. Spendi solo gli AP che ti servono. L'EMP può farti saltare il turno (p. 30).

IL TUO TURNO IN TRE PASSI
1. INIZIO — Controlla l'EMP (p. 30). Azzera attacchi e campi usati; guarisci se ne hai diritto e fai scadere i poteri dei tuoi campi.
2. AGISCI — Spendi AP; attiva fino a una Special Power per 1 AP.
3. FINE — Scarta gli AP non usati.

UN AP — COSA PUOI FARE
Solo movimento / solo attacco — un robot, o una formazione già collegata.
Movimento → Attacco — completa il movimento, poi risolvi un attacco.
Attacco → Movimento — risolvi i counter; muovi un robot sopravvissuto o un gruppo valido.
Energy Link → Group Attack — forma o amplia un link, poi attacca. Nessun movimento normale in questo AP.

SPECIAL POWER / 1 AP: spendi i token richiesti. Energy Warp e Captain Upgrade possono includere un attacco legale successivo nello stesso AP (pp. 34–35).

UN SOLO ATTACCO PIANIFICATO PER ROBOT PER PROPRIO TURNO
Segna ogni robot che attacca spendendo AP, compresi tutti i membri di un Group Attack, anche se l'attacco manca. Spendi un altro AP per muoverlo se vuoi, ma non attaccare di nuovo in quel turno. I contrattacchi individuali gratuiti non contano per questo limite.

ESEMPIO / SPENDI TUTTI E 3 GLI AP
AP 1 — R1 attacca, poi si muove.
AP 2 — R1 si muove soltanto.
AP 3 — R2 si muove, poi attacca.
Al massimo un blocco di movimento normale e un attacco per AP. Nessun movimento–attacco–movimento. La Charge usa due dei tre passi (pp. 15, 27). Per Fire, Pins e azioni interrotte vedi p. 37.

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    11`,
    },
    12: {
      title: "Movimento e linee libere",
      text: `IL TUO TURNO
Movimento e linee libere
Un'azione di movimento normale è fino a tre passi in una qualsiasi delle otto direzioni. Ogni nuovo quadrato conta come un passo; il quadrato di partenza non costa nulla.

MOVIMENTO / CAMBIO DI DIREZIONE
Muoviti un quadrato alla volta; la direzione può cambiare. Quadrati occupati, Black Holes e ostacoli solidi bloccano il movimento. Un passo in diagonale tra due quadrati laterali bloccati è legale se la destinazione è legale e libera (p. 38).

ATTACCHI / LINEE RETTE
Attacca in linea retta orizzontale, verticale o diagonale. I robot intermedi e gli ostacoli solidi bloccano tutti gli attacchi normali. Le Black Holes bloccano la Charge, non il Close Combat o lo Shooting.
ESEMPIO: linea LIBERA — il bersaglio è raggiungibile.
ESEMPIO: linea BLOCCATA — un robot o un ostacolo solido interrompe la linea.

RICORDA
I movimenti volontari restano dentro i limiti. Conta i quadrati della linea di attacco, escluso il quadrato di partenza dell'attaccante. Per il movimento di una formazione già collegata vedi pagina 23; per la Charge vedi pagina 15.
Push: p. 18. Terreno e ostacoli opzionali: pp. 36–39.

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    12`,
    },
    13: {
      title: "Scegli il tuo attacco",
      text: `COMBATTIMENTO
Scegli il tuo attacco
Ci sono tre attacchi standard. Scegli un nemico legale e controlla la linea di attacco e la distanza dalla posizione del tuo robot nel momento in cui attacca.

ATTACCO          DISTANZA            DAMAGE BASE*                RISOLUZIONE
Close Combat     1–2 quadrati        1 HP / 2 HP* oppure Push    Close Combat Die
Shooting         1–3 quadrati        1 HP / 2 HP*                Shooting Die
Charge           Esattamente 3      1 HP / 2 HP*                Hit diretto / senza dado

PORTATA / OTTO DIREZIONI
Close Combat — portata 1–2
Shooting — portata 1–3
Charge — esattamente portata 3
I quadrati blu mostrano i bersagli possibili prima di controllare i robot intermedi o gli ostacoli solidi.

DUE ATTACCHI CON DADO / UN ATTACCO GARANTITO
*Damage normale: 1 HP (Captain Elite 2 HP). Con un Hit in Close Combat scegli damage OPPURE Push: sposta il bersaglio di 1 quadrato direttamente in avanti, senza AP aggiuntivi (p. 18). Lo Shooting infligge solo damage. Close Combat e Shooting colpiscono su 3 facce su 6. La Charge colpisce direttamente e avanza di 2. Il Targeting estende lo Shooting a 5; i campi rossi raddoppiano il damage, non il Push né la Charge. Orbital Laser: p. 31.

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    13`,
    },
    14: {
      title: "Muoviti e attacca",
      text: `COMBATTIMENTO
Muoviti e attacca
Per un AP puoi muoverti prima e poi attaccare, oppure attaccare prima e poi muoverti. Scegli l'ordine che dà al tuo robot la posizione migliore.

MUOVI POI CLOSE COMBAT
Fai tre passi; fermati accanto al nemico. Tira il Close Combat. Con un Hit scegli damage normale o Push (p. 18). Se il Fire distrugge il tuo robot, l'attacco è annullato.

MUOVI POI SHOOTING
Fai tre passi, poi spara a un nemico a tre quadrati. Tira la Shooting Die.

SHOOTING POI MOVIMENTO
Spara prima da C8. Risolvi l'intero scambio. Se il tuo robot sopravvive, muoviti fino a tre passi dal quadrato attuale. Lo schema presume nessuno spostamento durante le reazioni.

Frecce blu = movimento. Frecce dorate tratteggiate = attacco. R = partenza; E = nemico.

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    14`,
    },
    15: {
      title: "Charge",
      text: `COMBATTIMENTO
Charge
Parti esattamente a tre quadrati dal nemico su una linea retta libera. Avanza di due quadrati vuoti (nessuna buca o ostacolo solido), fermati adiacente, poi colpisci senza dado. Il Fire può distruggere chi carica prima del colpo (p. 37).

MUOVI POI CHARGE
Muoviti di un quadrato normale per raggiungere la portata 3. Avanza di due quadrati verso il nemico, fermati adiacente, poi infliggi il damage. Tutti e tre i passi di questo AP sono stati usati.

CHARGE POI MOVIMENTO
Carica dalla portata 3. Infliggi il damage dal secondo quadrato. Puoi poi fare un ultimo passo normale. Il limite è tre passi per AP.

HIT GARANTITO / NESSUN DADO DA COMBATTIMENTO
ROBOT NORMALE / CAPTAIN STANDARD E ADVANCED
Hit diretto. Uno Shield attivo lo riduce a 0 HP. — 1 HP
CAPTAIN ELITE
Hit diretto. Uno Shield attivo lo riduce a 1 HP. — 2 HP
Non si attivano Counterattack, Energy Absorption o Evasion. Un campo rosso Damage non raddoppia mai la Charge. Resta sul quadrato di arrivo finché non ti muovi legalmente.

COUNTER CHARGE
Un contrattacco individuale legale può essere anche una Charge: esattamente a 3 quadrati, percorso libero, avanza di 2, poi infliggi il damage senza dado. Questa reazione gratuita non usa AP né il limite di movimento pianificato e non concede un movimento normale. Lo Shield si applica comunque. Vedi pagina 17.

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    15`,
    },
    16: {
      title: "I due dadi da combattimento",
      text: `COMBATTIMENTO
I due dadi da combattimento
Nella Dice App usa Attack per il Close Combat e Fire per lo Shooting. Entrambi i dadi hanno sei facce equiprobabili e quattro risultati. La Charge è un Hit garantito senza dado.

CLOSE COMBAT DIE / CLOSE COMBAT
HIT · HIT · HIT · COUNTER · ABSORB · EVADE
SHOOTING DIE / SHOOTING
HIT · HIT · HIT · COUNTER · ABSORB · EVADE

HIT · 3/6 = 50% — Close Combat: scegli damage o Push (p. 18). Shooting: infliggi damage. Nessuna ralla di difesa; lo scambio termina.
COUNTER · 1/6 — Nessun damage. Il difensore può fare un contrattacco legale gratuito.
ABSORPTION · 1/6 — Nessun damage. Il difensore sceglie: riparazione idonea, contrattacco legale, tiro gratuito della Power Die se idoneo (p. 29), oppure rinuncia.
EVASION · 1/6 — Nessun damage. Lo scambio termina; nessuno dei due robot si muove per l'Evasion.

UN TIRO, UN RISULTATO
Un Hit non attiva mai una ralla di difesa. Charge e movimento non richiedono dadi. Vedi pagina 17 per le risposte.

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    16`,
    },
    17: {
      title: "Contrattacchi",
      text: `COMBATTIMENTO
Contrattacchi
Un Counter è una possibilità gratuita di rispondere, non un Hit automatico. Solo il robot attaccato può replicare, e solo contro il suo attaccante attuale.

UNO SCAMBIO DI COMBATTIMENTO SEMPLICE
A attacca → Counter
B contrattacca → Counter
A contrattacca → Hit
Esempio: A sceglie damage sull'Hit finale (si applica lo Shield). Lo scambio termina.

CONTROLLA OGNI ATTACCO DI RITORNO
Scegli un Close Combat, uno Shooting o una Charge legali contro l'attaccante attuale. Controlla posizione, portata, linea e poteri di campo. Un Counter ottenuto con il dado inverte i ruoli. Una Charge legale colpisce direttamente (si applica lo Shield). Con un Hit in Close Combat chi contrattacca sceglie damage o Push (p. 18), per 0 AP. Fermati su Hit, Evasion, riparazione, raccolta della Power Die, risposta rifiutata o nessun attacco di ritorno legale.

ENERGY ABSORPTION / SCEGLI UNA
+1 HP — RIPARA 1 HP: se sei danneggiato e il tuo Captain vive, togli un Damage Marker. Lo scambio termina.
ATTACCA DI NUOVO: fai un contrattacco individuale legale per 0 AP. Tira per Close Combat o Shooting; la Charge colpisce direttamente.
RACCOGLI POWER: se idoneo, tira una volta la Energy Power Die (p. 29). Lo scambio termina.

PRINT BUILD PLAY © 2026 / TITAN STEEL / v1.24    17`,
    },
  },
};
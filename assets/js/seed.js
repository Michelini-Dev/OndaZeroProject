/*
 * Dati di partenza, identici a db/seed.sql.
 * Usati dalla modalità demo (localStorage) quando Supabase non è configurato.
 *
 * I nomi delle collezioni sono quelli delle tabelle del modello logico:
 *   gruppo, mappa, negozio, missione, giocatore, statistiche, inventario,
 *   partita, nemico, oggetto, acquisto, svolge, associa, offre
 */
export const SEED = {
  gruppo: [
    { id: 1, nome: "Gilda Onda Zero", codice_invito: "OND4-ZR9", membri_max: 8 }
  ],

  mappa: [
    { id: 1, nome: "Cortile del Bastione", descrizione: "Perimetro aperto, poche coperture e passaggi obbligati.", larghezza: 2600, lunghezza: 1600 },
    { id: 2, nome: "Corridoi del Livello 3", descrizione: "Stretti budelli industriali: non farti accerchiare.", larghezza: 2800, lunghezza: 1400 },
    { id: 3, nome: "Tetti di Neo-Roma", descrizione: "Tetti sospesi nel vuoto, movimento continuo.", larghezza: 2400, lunghezza: 1700 },
    { id: 4, nome: "Sala del Reattore", descrizione: "L'arena finale: spazio ridotto, nemici ovunque.", larghezza: 2100, lunghezza: 1300 }
  ],

  negozio: [
    { id: 1, nome: "Armeria Kessler", tipo: "armi" },
    { id: 2, nome: "Boutique Neon", tipo: "skin" },
    { id: 3, nome: "Emporio del Riciclo", tipo: "misto" }
  ],

  /* acquisti_max_giorno = quante volte al giorno si può comprare l'oggetto */
  oggetto: [
    /* Armeria Kessler: armi (restano equipaggiate per la partita) */
    { id: 1, negozio_id: 1, nome: "Lama al Plasma", descrizione: "Taglio ravvicinato, surriscaldamento rapido.", rarita: "raro", valore: 120, icona: "⚔️", acquisti_max_giorno: 1 },
    { id: 2, negozio_id: 1, nome: "Fucile a Impulsi", descrizione: "Cadenza alta, ottimo contro ondate fitte.", rarita: "epico", valore: 260, icona: "🔫", acquisti_max_giorno: 1 },
    { id: 3, negozio_id: 1, nome: "Scudo Cinetico", descrizione: "Assorbe i primi colpi di ogni ondata.", rarita: "non comune", valore: 90, icona: "🛡️", acquisti_max_giorno: 3 },
    { id: 11, negozio_id: 1, nome: "Rivoltella a Cog", descrizione: "Semplice, rumorosa, sempre pronta.", rarita: "comune", valore: 70, icona: "🔫", acquisti_max_giorno: 3 },
    { id: 12, negozio_id: 1, nome: "Martello Termico", descrizione: "Colpi pesanti che scaldano l'aria.", rarita: "raro", valore: 150, icona: "🔨", acquisti_max_giorno: 2 },
    { id: 13, negozio_id: 1, nome: "Pistola a Rotaia", descrizione: "Un colpo solo, ma attraversa tutto.", rarita: "epico", valore: 320, icona: "🎯", acquisti_max_giorno: 1 },
    { id: 14, negozio_id: 1, nome: "Mitragliatrice Veleno", descrizione: "Spara più veloce di quanto si scaldi.", rarita: "raro", valore: 240, icona: "💥", acquisti_max_giorno: 1 },
    { id: 15, negozio_id: 1, nome: "Lanciafiamme Corto", descrizione: "Devasta le ondate che si avvicinano.", rarita: "epico", valore: 300, icona: "🔥", acquisti_max_giorno: 1 },
    { id: 16, negozio_id: 1, nome: "Frullatore di Rottami", descrizione: "Armi di recupero, meglio di niente.", rarita: "comune", valore: 45, icona: "🪓", acquisti_max_giorno: 3 },
    { id: 17, negozio_id: 1, nome: "Sciabola Elettrica", descrizione: "Taglia e scarica energia nel colpo.", rarita: "raro", valore: 180, icona: "⚡", acquisti_max_giorno: 2 },
    { id: 18, negozio_id: 1, nome: "Cannone a Frammentazione", descrizione: "Spara schegge in ogni direzione.", rarita: "leggendario", valore: 480, icona: "💣", acquisti_max_giorno: 1 },
    { id: 19, negozio_id: 1, nome: "Torretta Automatica", descrizione: "Spara da sola: copre mentre ti muovi.", rarita: "epico", valore: 280, icona: "🤖", acquisti_max_giorno: 1 },

    /* Boutique Neon: armature (restano equipaggiate per la partita) */
    { id: 4, negozio_id: 2, nome: "Armatura Neon Rider", descrizione: "Tuta fosforescente, visibile anche di notte.", rarita: "comune", valore: 60, icona: "🧥", acquisti_max_giorno: 2 },
    { id: 5, negozio_id: 2, nome: "Armatura Ghost Protocol", descrizione: "Firma termica azzerata.", rarita: "epico", valore: 180, icona: "👻", acquisti_max_giorno: 1 },
    { id: 21, negozio_id: 2, nome: "Armatura Corazza di Ruggine", descrizione: "Piastre vecchie, ma tengono i colpi.", rarita: "comune", valore: 80, icona: "🛡️", acquisti_max_giorno: 2 },
    { id: 22, negozio_id: 2, nome: "Armatura Titano", descrizione: "Pesante: regge una carica intera.", rarita: "raro", valore: 220, icona: "🦾", acquisti_max_giorno: 1 },
    { id: 23, negozio_id: 2, nome: "Armatura Scorpion", descrizione: "Leggera, fatta per correre.", rarita: "raro", valore: 160, icona: "🦂", acquisti_max_giorno: 2 },
    { id: 24, negozio_id: 2, nome: "Armatura Vetro Liquido", descrizione: "Si deforma e rallenta chi ti attacca.", rarita: "epico", valore: 280, icona: "💠", acquisti_max_giorno: 1 },
    { id: 25, negozio_id: 2, nome: "Armatura Spettro", descrizione: "Non si sente, non si vede, non si prende.", rarita: "leggendario", valore: 520, icona: "🌫️", acquisti_max_giorno: 1 },
    { id: 26, negozio_id: 2, nome: "Armatura Nebbia", descrizione: "Cammina dentro una nuvola di vapore.", rarita: "raro", valore: 190, icona: "🌁", acquisti_max_giorno: 2 },
    { id: 27, negozio_id: 2, nome: "Armatura Cobalto", descrizione: "Lastre sottili, protezione discreta.", rarita: "non comune", valore: 110, icona: "🔷", acquisti_max_giorno: 2 },
    { id: 28, negozio_id: 2, nome: "Armatura Rinforzata MK2", descrizione: "La versione da campo, con doppio strato.", rarita: "epico", valore: 340, icona: "🦿", acquisti_max_giorno: 1 },

    /* Emporio del Riciclo: consumabili (spariscono quando li usi) */
    { id: 6, negozio_id: 3, nome: "Medikit", descrizione: "Ripristina 40 punti vita.", rarita: "comune", valore: 40, icona: "💉", acquisti_max_giorno: 5 },
    { id: 7, negozio_id: 3, nome: "Granata EMP", descrizione: "Stordisce i nemici nell'area.", rarita: "raro", valore: 75, icona: "💣", acquisti_max_giorno: 3 },
    { id: 8, negozio_id: 3, nome: "Overclock", descrizione: "Cadenza di fuoco raddoppiata per 10s.", rarita: "epico", valore: 150, icona: "⚡", acquisti_max_giorno: 2 },
    { id: 9, negozio_id: 3, nome: "Drone Ricognitore", descrizione: "Mostra i nemici fuori schermo.", rarita: "raro", valore: 200, icona: "🛰️", acquisti_max_giorno: 2 },
    { id: 10, negozio_id: 3, nome: "Nucleo Energetico", descrizione: "Frammento del reattore: energia pura.", rarita: "leggendario", valore: 400, icona: "🔮", acquisti_max_giorno: 1 },
    { id: 31, negozio_id: 3, nome: "Benda Rapida", descrizione: "Chiude i tagli in pochi secondi.", rarita: "comune", valore: 20, icona: "🩹", acquisti_max_giorno: 6 },
    { id: 32, negozio_id: 3, nome: "Siero Rigenerante", descrizione: "Rimette in piedi chi è quasi a terra.", rarita: "raro", valore: 110, icona: "🧪", acquisti_max_giorno: 3 },
    { id: 33, negozio_id: 3, nome: "Kit del Veterano", descrizione: "Cura completa per chi ha esperienza.", rarita: "epico", valore: 230, icona: "🧰", acquisti_max_giorno: 2 },
    { id: 34, negozio_id: 3, nome: "Granata a Frammentazione", descrizione: "Schegge su tutto il gruppo vicino.", rarita: "comune", valore: 55, icona: "🧨", acquisti_max_giorno: 4 },
    { id: 35, negozio_id: 3, nome: "Impulso EMP Minore", descrizione: "Spegne i nemici più vicini.", rarita: "non comune", valore: 45, icona: "📡", acquisti_max_giorno: 4 },
    { id: 36, negozio_id: 3, nome: "Radar Tascabile", descrizione: "Segna i nemici per pochi secondi.", rarita: "comune", valore: 65, icona: "📻", acquisti_max_giorno: 3 },
    { id: 37, negozio_id: 3, nome: "Stimolante Furia", descrizione: "Spara più veloce per 12 secondi.", rarita: "raro", valore: 120, icona: "💊", acquisti_max_giorno: 3 },
    { id: 38, negozio_id: 3, nome: "Surriscaldamento", descrizione: "Spinta breve alla cadenza di fuoco.", rarita: "non comune", valore: 95, icona: "♨️", acquisti_max_giorno: 3 },
    { id: 39, negozio_id: 3, nome: "Bomba Incendiaria", descrizione: "Brucia l'area intorno a te.", rarita: "raro", valore: 130, icona: "🧯", acquisti_max_giorno: 2 },
    { id: 40, negozio_id: 3, nome: "Pronto Soccorso da Campo", descrizione: "Cura abbondante, ingombro ridotto.", rarita: "non comune", valore: 85, icona: "⛑️", acquisti_max_giorno: 3 },
    { id: 41, negozio_id: 3, nome: "Maschera Antigas", descrizione: "Filtro e piastre per il viso.", rarita: "comune", valore: 50, icona: "😷", acquisti_max_giorno: 3 },
    { id: 42, negozio_id: 3, nome: "Nucleo Deteriorato", descrizione: "Instabile: dà molto e chiede molto.", rarita: "epico", valore: 300, icona: "🪫", acquisti_max_giorno: 2 }
  ],

  missione: [
    { id: 1, titolo: "Prima Ondata", descrizione: "Sopravvivi all'assalto iniziale nel cortile del bastione.", quantita_obiettivo: 10, premio_xp: 50, premio_monete: 40, mappa_id: 1 },
    { id: 2, titolo: "Pulizia del Cortile", descrizione: "Elimina i residui dell'ondata precedente.", quantita_obiettivo: 25, premio_xp: 120, premio_monete: 90, mappa_id: 1 },
    { id: 3, titolo: "Corridoi Infetti", descrizione: "Bonifica i corridoi del livello 3 senza farti accerchiare.", quantita_obiettivo: 30, premio_xp: 150, premio_monete: 110, mappa_id: 2 },
    { id: 4, titolo: "Caccia al Colosso", descrizione: "I tetti di Neo-Roma nascondono qualcosa di grosso.", quantita_obiettivo: 15, premio_xp: 200, premio_monete: 160, mappa_id: 3 },
    { id: 5, titolo: "Blackout al Reattore", descrizione: "Spegni il reattore prima che la struttura collassi.", quantita_obiettivo: 40, premio_xp: 280, premio_monete: 220, mappa_id: 4 },
    { id: 6, titolo: "Nessuno Esce Vivo", descrizione: "Sessanta bersagli, una sola vita. Buona fortuna.", quantita_obiettivo: 60, premio_xp: 500, premio_monete: 400, mappa_id: 4 },
    { id: 7, titolo: "Prima Linea", descrizione: "Un turno breve sulla linea esterna del bastione.", quantita_obiettivo: 12, premio_xp: 60, premio_monete: 50, mappa_id: 1 },
    { id: 8, titolo: "Ronda Notturna", descrizione: "Controlla il cortile quando le luci si spengono.", quantita_obiettivo: 15, premio_xp: 80, premio_monete: 60, mappa_id: 1 },
    { id: 9, titolo: "Pattuglia Perduta", descrizione: "Trova i segni della squadra che non è tornata.", quantita_obiettivo: 24, premio_xp: 115, premio_monete: 90, mappa_id: 2 },
    { id: 10, titolo: "Il Pozzo dei Rifiuti", descrizione: "Qualcosa si muove in fondo al pozzo dei detriti.", quantita_obiettivo: 20, premio_xp: 95, premio_monete: 75, mappa_id: 2 },
    { id: 11, titolo: "Segnale Perduto", descrizione: "Segui il segnale debole fino al trasmettitore.", quantita_obiettivo: 28, premio_xp: 130, premio_monete: 100, mappa_id: 2 },
    { id: 12, titolo: "Sale dei Serbatoi", descrizione: "Difendi le cisterne del livello 3.", quantita_obiettivo: 33, premio_xp: 165, premio_monete: 130, mappa_id: 2 },
    { id: 13, titolo: "Bonifica dei Magazzini", descrizione: "Svuota i magazzini prima del cambio turno.", quantita_obiettivo: 38, premio_xp: 200, premio_monete: 160, mappa_id: 2 },
    { id: 14, titolo: "Il Grande Sciame", descrizione: "Ondata fitta: non restare fermo un istante.", quantita_obiettivo: 85, premio_xp: 540, premio_monete: 430, mappa_id: 2 },
    { id: 15, titolo: "Vento sui Tetti", descrizione: "Corri sui tetti mentre l'ondata sale.", quantita_obiettivo: 22, premio_xp: 140, premio_monete: 110, mappa_id: 3 },
    { id: 16, titolo: "Tetti Infuocati", descrizione: "I tetti bruciano: il passaggio è uno solo.", quantita_obiettivo: 30, premio_xp: 175, premio_monete: 140, mappa_id: 3 },
    { id: 17, titolo: "Corsa sul Bordo", descrizione: "Restare sul bordo è l'unico modo per passare.", quantita_obiettivo: 35, premio_xp: 190, premio_monete: 150, mappa_id: 3 },
    { id: 18, titolo: "Nebbia Tossica", descrizione: "La nebbia copre i nemici ma anche te.", quantita_obiettivo: 48, premio_xp: 280, premio_monete: 220, mappa_id: 3 },
    { id: 19, titolo: "Il Branco", descrizione: "Arrivano in gruppo e non si fermano.", quantita_obiettivo: 65, premio_xp: 380, premio_monete: 300, mappa_id: 3 },
    { id: 20, titolo: "Corteo dei Bruti", descrizione: "I bruti scendono dai tetti in fila.", quantita_obiettivo: 75, premio_xp: 460, premio_monete: 360, mappa_id: 3 },
    { id: 21, titolo: "Assedio alla Torre", descrizione: "La torre del cortile non deve cadere.", quantita_obiettivo: 55, premio_xp: 320, premio_monete: 250, mappa_id: 1 },
    { id: 22, titolo: "Faro Spento", descrizione: "Tieni la posizione quando il faro si spegne.", quantita_obiettivo: 45, premio_xp: 260, premio_monete: 210, mappa_id: 1 },
    { id: 23, titolo: "Ultimo Turno di Guardia", descrizione: "L'ultimo turno è sempre il più lungo.", quantita_obiettivo: 40, premio_xp: 210, premio_monete: 170, mappa_id: 1 },
    { id: 24, titolo: "Fusione Imminente", descrizione: "Il reattore cede: pochi secondi per reagire.", quantita_obiettivo: 45, premio_xp: 300, premio_monete: 240, mappa_id: 4 },
    { id: 25, titolo: "Camera di Contenimento", descrizione: "Chiudi la camera prima che si apra del tutto.", quantita_obiettivo: 50, premio_xp: 340, premio_monete: 260, mappa_id: 4 },
    { id: 26, titolo: "Nucleo Instabile", descrizione: "Il nucleo pulsa: ogni colpo lo sveglia.", quantita_obiettivo: 70, premio_xp: 420, premio_monete: 330, mappa_id: 4 },
    { id: 27, titolo: "Sfida del Colosso", descrizione: "Solo tu, il colosso e la sala del reattore.", quantita_obiettivo: 25, premio_xp: 320, premio_monete: 260, mappa_id: 4 },
    { id: 28, titolo: "Onda Anomala", descrizione: "Le ondate non seguono più il ritmo solito.", quantita_obiettivo: 90, premio_xp: 600, premio_monete: 470, mappa_id: 4 },
    { id: 29, titolo: "Notte senza Fine", descrizione: "La notte non finisce: resisti il più possibile.", quantita_obiettivo: 80, premio_xp: 520, premio_monete: 420, mappa_id: 4 },
    { id: 30, titolo: "Prova Finale", descrizione: "Centoventi bersagli. Nessun aiuto. Solo tu.", quantita_obiettivo: 120, premio_xp: 900, premio_monete: 700, mappa_id: 4 }
  ],

  /* partita_id null = catalogo dei tipi di nemico */
  nemico: [
    { id: 1, partita_id: null, nome: "Melma", tipo: "base", salute: 30, danno: 6, velocita: 55, punti_uccisione: 10 },
    { id: 2, partita_id: null, nome: "Razziatore", tipo: "veloce", salute: 40, danno: 8, velocita: 105, punti_uccisione: 25 },
    { id: 3, partita_id: null, nome: "Bruto", tipo: "bruto", salute: 140, danno: 18, velocita: 40, punti_uccisione: 45 },
    { id: 4, partita_id: null, nome: "Vespa Corazzata", tipo: "tank", salute: 90, danno: 12, velocita: 70, punti_uccisione: 35 },
    { id: 5, partita_id: null, nome: "Colosso", tipo: "boss", salute: 420, danno: 30, velocita: 32, punti_uccisione: 150 },
    { id: 6, partita_id: null, nome: "Rospo Abissale", tipo: "base", salute: 30, danno: 7, velocita: 58, punti_uccisione: 14 },
    { id: 7, partita_id: null, nome: "Guscio Sporale", tipo: "base", salute: 55, danno: 9, velocita: 48, punti_uccisione: 18 },
    { id: 8, partita_id: null, nome: "Verme delle Condotte", tipo: "base", salute: 95, danno: 15, velocita: 68, punti_uccisione: 30 },
    { id: 9, partita_id: null, nome: "Scheggia Errante", tipo: "veloce", salute: 32, danno: 6, velocita: 128, punti_uccisione: 20 },
    { id: 10, partita_id: null, nome: "Lince da Cantiere", tipo: "veloce", salute: 52, danno: 10, velocita: 132, punti_uccisione: 34 },
    { id: 11, partita_id: null, nome: "Zanzara Corazzata", tipo: "veloce", salute: 44, danno: 9, velocita: 150, punti_uccisione: 40 },
    { id: 12, partita_id: null, nome: "Scudo Ruggine", tipo: "tank", salute: 110, danno: 13, velocita: 64, punti_uccisione: 46 },
    { id: 13, partita_id: null, nome: "Tritacarne", tipo: "tank", salute: 140, danno: 16, velocita: 58, punti_uccisione: 55 },
    { id: 14, partita_id: null, nome: "Sentinella del Reattore", tipo: "tank", salute: 210, danno: 21, velocita: 54, punti_uccisione: 78 },
    { id: 15, partita_id: null, nome: "Mietitore di Ferro", tipo: "bruto", salute: 170, danno: 20, velocita: 44, punti_uccisione: 62 },
    { id: 16, partita_id: null, nome: "Ciclope Corazzato", tipo: "bruto", salute: 230, danno: 24, velocita: 40, punti_uccisione: 80 },
    { id: 17, partita_id: null, nome: "Mietitore Supremo", tipo: "boss", salute: 520, danno: 34, velocita: 36, punti_uccisione: 190 },
    { id: 18, partita_id: null, nome: "Regina delle Onde", tipo: "boss", salute: 640, danno: 30, velocita: 30, punti_uccisione: 220 },
    { id: 19, partita_id: null, nome: "Signore del Faro", tipo: "boss", salute: 760, danno: 38, velocita: 34, punti_uccisione: 260 }
  ],

  /* oggetti offerti come premio dalle missioni */
  offre: [
    { missione_id: 1, oggetto_id: 6, quantita: 1 },
    { missione_id: 2, oggetto_id: 7, quantita: 1 },
    { missione_id: 3, oggetto_id: 3, quantita: 1 },
    { missione_id: 4, oggetto_id: 1, quantita: 1 },
    { missione_id: 5, oggetto_id: 8, quantita: 1 },
    { missione_id: 6, oggetto_id: 10, quantita: 1 },
    { missione_id: 6, oggetto_id: 9, quantita: 1 },
    { missione_id: 7, oggetto_id: 31, quantita: 1 },
    { missione_id: 11, oggetto_id: 36, quantita: 1 },
    { missione_id: 12, oggetto_id: 40, quantita: 1 },
    { missione_id: 16, oggetto_id: 19, quantita: 1 },
    { missione_id: 20, oggetto_id: 15, quantita: 1 },
    { missione_id: 22, oggetto_id: 23, quantita: 1 },
    { missione_id: 24, oggetto_id: 17, quantita: 1 },
    { missione_id: 26, oggetto_id: 42, quantita: 1 },
    { missione_id: 28, oggetto_id: 25, quantita: 1 },
    { missione_id: 30, oggetto_id: 28, quantita: 1 }
  ]
};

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
    { id: 1, negozio_id: 1, nome: "Lama al Plasma", descrizione: "Taglio ravvicinato, surriscaldamento rapido.", rarita: "raro", valore: 120, icona: "⚔️", acquisti_max_giorno: 1 },
    { id: 2, negozio_id: 1, nome: "Fucile a Impulsi", descrizione: "Cadenza alta, ottimo contro ondate fitte.", rarita: "epico", valore: 260, icona: "🔫", acquisti_max_giorno: 1 },
    { id: 3, negozio_id: 1, nome: "Scudo Cinetico", descrizione: "Assorbe i primi colpi di ogni ondata.", rarita: "non comune", valore: 90, icona: "🛡️", acquisti_max_giorno: 3 },
    { id: 4, negozio_id: 2, nome: "Skin Neon Rider", descrizione: "Tuta fosforescente, visibile anche di notte.", rarita: "comune", valore: 60, icona: "🧥", acquisti_max_giorno: 2 },
    { id: 5, negozio_id: 2, nome: "Skin Ghost Protocol", descrizione: "Firma termica azzerata.", rarita: "epico", valore: 180, icona: "👻", acquisti_max_giorno: 1 },
    { id: 6, negozio_id: 3, nome: "Medikit", descrizione: "Ripristina 40 punti vita.", rarita: "comune", valore: 40, icona: "💉", acquisti_max_giorno: 5 },
    { id: 7, negozio_id: 3, nome: "Granata EMP", descrizione: "Stordisce i nemici nell'area.", rarita: "raro", valore: 75, icona: "💣", acquisti_max_giorno: 3 },
    { id: 8, negozio_id: 3, nome: "Overclock", descrizione: "Cadenza di fuoco raddoppiata per 10s.", rarita: "epico", valore: 150, icona: "⚡", acquisti_max_giorno: 2 },
    { id: 9, negozio_id: 3, nome: "Drone Ricognitore", descrizione: "Mostra i nemici fuori schermo.", rarita: "raro", valore: 200, icona: "🛰️", acquisti_max_giorno: 2 },
    { id: 10, negozio_id: 3, nome: "Nucleo Energetico", descrizione: "Frammento del reattore: energia pura.", rarita: "leggendario", valore: 400, icona: "🔮", acquisti_max_giorno: 1 }
  ],

  missione: [
    { id: 1, titolo: "Prima Ondata", descrizione: "Sopravvivi all'assalto iniziale nel cortile del bastione.", quantita_obiettivo: 10, premio_xp: 50, premio_monete: 40, mappa_id: 1 },
    { id: 2, titolo: "Pulizia del Cortile", descrizione: "Elimina i residui dell'ondata precedente.", quantita_obiettivo: 25, premio_xp: 120, premio_monete: 90, mappa_id: 1 },
    { id: 3, titolo: "Corridoi Infetti", descrizione: "Bonifica i corridoi del livello 3 senza farti accerchiare.", quantita_obiettivo: 30, premio_xp: 150, premio_monete: 110, mappa_id: 2 },
    { id: 4, titolo: "Caccia al Colosso", descrizione: "I tetti di Neo-Roma nascondono qualcosa di grosso.", quantita_obiettivo: 15, premio_xp: 200, premio_monete: 160, mappa_id: 3 },
    { id: 5, titolo: "Blackout al Reattore", descrizione: "Spegni il reattore prima che la struttura collassi.", quantita_obiettivo: 40, premio_xp: 280, premio_monete: 220, mappa_id: 4 },
    { id: 6, titolo: "Nessuno Esce Vivo", descrizione: "Sessanta bersagli, una sola vita. Buona fortuna.", quantita_obiettivo: 60, premio_xp: 500, premio_monete: 400, mappa_id: 4 }
  ],

  /* partita_id null = catalogo dei tipi di nemico */
  nemico: [
    { id: 1, partita_id: null, nome: "Melma", tipo: "base", salute: 30, danno: 6, velocita: 55, punti_uccisione: 10 },
    { id: 2, partita_id: null, nome: "Razziatore", tipo: "veloce", salute: 40, danno: 8, velocita: 105, punti_uccisione: 25 },
    { id: 3, partita_id: null, nome: "Bruto", tipo: "bruto", salute: 140, danno: 18, velocita: 40, punti_uccisione: 45 },
    { id: 4, partita_id: null, nome: "Vespa Corazzata", tipo: "tank", salute: 90, danno: 12, velocita: 70, punti_uccisione: 35 },
    { id: 5, partita_id: null, nome: "Colosso", tipo: "boss", salute: 420, danno: 30, velocita: 32, punti_uccisione: 150 }
  ],

  /* oggetti offerti come premio dalle missioni */
  offre: [
    { missione_id: 1, oggetto_id: 6, quantita: 1 },
    { missione_id: 2, oggetto_id: 7, quantita: 1 },
    { missione_id: 3, oggetto_id: 3, quantita: 1 },
    { missione_id: 4, oggetto_id: 1, quantita: 1 },
    { missione_id: 5, oggetto_id: 8, quantita: 1 },
    { missione_id: 6, oggetto_id: 10, quantita: 1 },
    { missione_id: 6, oggetto_id: 9, quantita: 1 }
  ]
};

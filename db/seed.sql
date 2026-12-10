-- ============================================================================
-- Onda Zero — dati di esempio
-- Eseguilo dopo db/schema.sql. È ri-eseguibile (on conflict do nothing).
-- Sono gli stessi dati di assets/js/seed.js (modalità demo).
-- ============================================================================

insert into gruppo (id, nome, codice_invito, membri_max) overriding system value values
  (1, 'Gilda Onda Zero', 'OND4-ZR9', 8)
on conflict (id) do nothing;

insert into mappa (id, nome, descrizione, larghezza, lunghezza) overriding system value values
  (1, 'Cortile del Bastione', 'Perimetro aperto, poche coperture e passaggi obbligati.', 2600, 1600),
  (2, 'Corridoi del Livello 3', 'Stretti budelli industriali: non farti accerchiare.', 2800, 1400),
  (3, 'Tetti di Neo-Roma', 'Tetti sospesi nel vuoto, movimento continuo.', 2400, 1700),
  (4, 'Sala del Reattore', 'L''arena finale: spazio ridotto, nemici ovunque.', 2100, 1300)
on conflict (id) do nothing;

-- tipo 'skin' è un valore dell'enum tipo_negozio: in interfaccia si legge "armature"
insert into negozio (id, nome, tipo) overriding system value values
  (1, 'Armeria Kessler', 'armi'),
  (2, 'Boutique Neon', 'skin'),
  (3, 'Emporio del Riciclo', 'misto')
on conflict (id) do nothing;

insert into missione (id, titolo, descrizione, quantita_obiettivo, premio_xp, premio_monete, mappa_id) overriding system value values
  (1, 'Prima Ondata', 'Sopravvivi all''assalto iniziale nel cortile del bastione.', 10, 50, 40, 1),
  (2, 'Pulizia del Cortile', 'Elimina i residui dell''ondata precedente.', 25, 120, 90, 1),
  (3, 'Corridoi Infetti', 'Bonifica i corridoi del livello 3 senza farti accerchiare.', 30, 150, 110, 2),
  (4, 'Caccia al Colosso', 'I tetti di Neo-Roma nascondono qualcosa di grosso.', 15, 200, 160, 3),
  (5, 'Blackout al Reattore', 'Spegni il reattore prima che la struttura collassi.', 40, 280, 220, 4),
  (6, 'Nessuno Esce Vivo', 'Sessanta bersagli, una sola vita. Buona fortuna.', 60, 500, 400, 4),
  (7, 'Prima Linea', 'Un turno breve sulla linea esterna del bastione.', 12, 60, 50, 1),
  (8, 'Ronda Notturna', 'Controlla il cortile quando le luci si spengono.', 15, 80, 60, 1),
  (9, 'Pattuglia Perduta', 'Trova i segni della squadra che non è tornata.', 24, 115, 90, 2),
  (10, 'Il Pozzo dei Rifiuti', 'Qualcosa si muove in fondo al pozzo dei detriti.', 20, 95, 75, 2),
  (11, 'Segnale Perduto', 'Segui il segnale debole fino al trasmettitore.', 28, 130, 100, 2),
  (12, 'Sale dei Serbatoi', 'Difendi le cisterne del livello 3.', 33, 165, 130, 2),
  (13, 'Bonifica dei Magazzini', 'Svuota i magazzini prima del cambio turno.', 38, 200, 160, 2),
  (14, 'Il Grande Sciame', 'Ondata fitta: non restare fermo un istante.', 85, 540, 430, 2),
  (15, 'Vento sui Tetti', 'Corri sui tetti mentre l''ondata sale.', 22, 140, 110, 3),
  (16, 'Tetti Infuocati', 'I tetti bruciano: il passaggio è uno solo.', 30, 175, 140, 3),
  (17, 'Corsa sul Bordo', 'Restare sul bordo è l''unico modo per passare.', 35, 190, 150, 3),
  (18, 'Nebbia Tossica', 'La nebbia copre i nemici ma anche te.', 48, 280, 220, 3),
  (19, 'Il Branco', 'Arrivano in gruppo e non si fermano.', 65, 380, 300, 3),
  (20, 'Corteo dei Bruti', 'I bruti scendono dai tetti in fila.', 75, 460, 360, 3),
  (21, 'Assedio alla Torre', 'La torre del cortile non deve cadere.', 55, 320, 250, 1),
  (22, 'Faro Spento', 'Tieni la posizione quando il faro si spegne.', 45, 260, 210, 1),
  (23, 'Ultimo Turno di Guardia', 'L''ultimo turno è sempre il più lungo.', 40, 210, 170, 1),
  (24, 'Fusione Imminente', 'Il reattore cede: pochi secondi per reagire.', 45, 300, 240, 4),
  (25, 'Camera di Contenimento', 'Chiudi la camera prima che si apra del tutto.', 50, 340, 260, 4),
  (26, 'Nucleo Instabile', 'Il nucleo pulsa: ogni colpo lo sveglia.', 70, 420, 330, 4),
  (27, 'Sfida del Colosso', 'Solo tu, il colosso e la sala del reattore.', 25, 320, 260, 4),
  (28, 'Onda Anomala', 'Le ondate non seguono più il ritmo solito.', 90, 600, 470, 4),
  (29, 'Notte senza Fine', 'La notte non finisce: resisti il più possibile.', 80, 520, 420, 4),
  (30, 'Prova Finale', 'Centoventi bersagli. Nessun aiuto. Solo tu.', 120, 900, 700, 4)
on conflict (id) do nothing;

-- partita_id NULL = catalogo dei tipi di nemico (usato dal gioco)
insert into nemico (id, partita_id, nome, tipo, salute, danno, velocita, punti_uccisione) overriding system value values
  (1, null, 'Melma', 'base', 30, 6, 55, 10),
  (2, null, 'Razziatore', 'veloce', 40, 8, 105, 25),
  (3, null, 'Bruto', 'bruto', 140, 18, 40, 45),
  (4, null, 'Vespa Corazzata', 'tank', 90, 12, 70, 35),
  (5, null, 'Colosso', 'boss', 420, 30, 32, 150),
  (6, null, 'Rospo Abissale', 'base', 30, 7, 58, 14),
  (7, null, 'Guscio Sporale', 'base', 55, 9, 48, 18),
  (8, null, 'Verme delle Condotte', 'base', 95, 15, 68, 30),
  (9, null, 'Scheggia Errante', 'veloce', 32, 6, 128, 20),
  (10, null, 'Lince da Cantiere', 'veloce', 52, 10, 132, 34),
  (11, null, 'Zanzara Corazzata', 'veloce', 44, 9, 150, 40),
  (12, null, 'Scudo Ruggine', 'tank', 110, 13, 64, 46),
  (13, null, 'Tritacarne', 'tank', 140, 16, 58, 55),
  (14, null, 'Sentinella del Reattore', 'tank', 210, 21, 54, 78),
  (15, null, 'Mietitore di Ferro', 'bruto', 170, 20, 44, 62),
  (16, null, 'Ciclope Corazzato', 'bruto', 230, 24, 40, 80),
  (17, null, 'Mietitore Supremo', 'boss', 520, 34, 36, 190),
  (18, null, 'Regina delle Onde', 'boss', 640, 30, 30, 220),
  (19, null, 'Signore del Faro', 'boss', 760, 38, 34, 260)
on conflict (id) do nothing;

-- righe di catalogo: catalogo_id NULL, inventario_id NULL = merce in vendita
-- acquisti_max_giorno = quante volte al giorno si può comprare il prodotto
insert into oggetto (id, catalogo_id, inventario_id, negozio_id, nome, descrizione, rarita, valore, icona, acquisti_max_giorno) overriding system value values
  (1, null, null, 1, 'Lama al Plasma', 'Taglio ravvicinato, surriscaldamento rapido.', 'raro', 120, '⚔️', 1),
  (2, null, null, 1, 'Fucile a Impulsi', 'Cadenza alta, ottimo contro ondate fitte.', 'epico', 260, '🔫', 1),
  (3, null, null, 1, 'Scudo Cinetico', 'Assorbe i primi colpi di ogni ondata.', 'non comune', 90, '🛡️', 3),
  (11, null, null, 1, 'Rivoltella a Cog', 'Semplice, rumorosa, sempre pronta.', 'comune', 70, '🔫', 3),
  (12, null, null, 1, 'Martello Termico', 'Colpi pesanti che scaldano l''aria.', 'raro', 150, '🔨', 2),
  (13, null, null, 1, 'Pistola a Rotaia', 'Un colpo solo, ma attraversa tutto.', 'epico', 320, '🎯', 1),
  (14, null, null, 1, 'Mitragliatrice Veleno', 'Spara più veloce di quanto si scaldi.', 'raro', 240, '💥', 1),
  (15, null, null, 1, 'Lanciafiamme Corto', 'Devasta le ondate che si avvicinano.', 'epico', 300, '🔥', 1),
  (16, null, null, 1, 'Frullatore di Rottami', 'Armi di recupero, meglio di niente.', 'comune', 45, '🪓', 3),
  (17, null, null, 1, 'Sciabola Elettrica', 'Taglia e scarica energia nel colpo.', 'raro', 180, '⚡', 2),
  (18, null, null, 1, 'Cannone a Frammentazione', 'Spara schegge in ogni direzione.', 'leggendario', 480, '💣', 1),
  (19, null, null, 1, 'Torretta Automatica', 'Spara da sola: copre mentre ti muovi.', 'epico', 280, '🤖', 1),
  (4, null, null, 2, 'Armatura Neon Rider', 'Tuta fosforescente, visibile anche di notte.', 'comune', 60, '🧥', 2),
  (5, null, null, 2, 'Armatura Ghost Protocol', 'Firma termica azzerata.', 'epico', 180, '👻', 1),
  (21, null, null, 2, 'Armatura Corazza di Ruggine', 'Piastre vecchie, ma tengono i colpi.', 'comune', 80, '🛡️', 2),
  (22, null, null, 2, 'Armatura Titano', 'Pesante: regge una carica intera.', 'raro', 220, '🦾', 1),
  (23, null, null, 2, 'Armatura Scorpion', 'Leggera, fatta per correre.', 'raro', 160, '🦂', 2),
  (24, null, null, 2, 'Armatura Vetro Liquido', 'Si deforma e rallenta chi ti attacca.', 'epico', 280, '💠', 1),
  (25, null, null, 2, 'Armatura Spettro', 'Non si sente, non si vede, non si prende.', 'leggendario', 520, '🌫️', 1),
  (26, null, null, 2, 'Armatura Nebbia', 'Cammina dentro una nuvola di vapore.', 'raro', 190, '🌁', 2),
  (27, null, null, 2, 'Armatura Cobalto', 'Lastre sottili, protezione discreta.', 'non comune', 110, '🔷', 2),
  (28, null, null, 2, 'Armatura Rinforzata MK2', 'La versione da campo, con doppio strato.', 'epico', 340, '🦿', 1),
  (6, null, null, 3, 'Medikit', 'Ripristina 40 punti vita.', 'comune', 40, '💉', 5),
  (7, null, null, 3, 'Granata EMP', 'Stordisce i nemici nell''area.', 'raro', 75, '💣', 3),
  (8, null, null, 3, 'Overclock', 'Cadenza di fuoco raddoppiata per 10s.', 'epico', 150, '⚡', 2),
  (9, null, null, 3, 'Drone Ricognitore', 'Mostra i nemici fuori schermo.', 'raro', 200, '🛰️', 2),
  (10, null, null, 3, 'Nucleo Energetico', 'Frammento del reattore: energia pura.', 'leggendario', 400, '🔮', 1),
  (31, null, null, 3, 'Benda Rapida', 'Chiude i tagli in pochi secondi.', 'comune', 20, '🩹', 6),
  (32, null, null, 3, 'Siero Rigenerante', 'Rimette in piedi chi è quasi a terra.', 'raro', 110, '🧪', 3),
  (33, null, null, 3, 'Kit del Veterano', 'Cura completa per chi ha esperienza.', 'epico', 230, '🧰', 2),
  (34, null, null, 3, 'Granata a Frammentazione', 'Schegge su tutto il gruppo vicino.', 'comune', 55, '🧨', 4),
  (35, null, null, 3, 'Impulso EMP Minore', 'Spegne i nemici più vicini.', 'non comune', 45, '📡', 4),
  (36, null, null, 3, 'Radar Tascabile', 'Segna i nemici per pochi secondi.', 'comune', 65, '📻', 3),
  (37, null, null, 3, 'Stimolante Furia', 'Spara più veloce per 12 secondi.', 'raro', 120, '💊', 3),
  (38, null, null, 3, 'Surriscaldamento', 'Spinta breve alla cadenza di fuoco.', 'non comune', 95, '♨️', 3),
  (39, null, null, 3, 'Bomba Incendiaria', 'Brucia l''area intorno a te.', 'raro', 130, '🧯', 2),
  (40, null, null, 3, 'Pronto Soccorso da Campo', 'Cura abbondante, ingombro ridotto.', 'non comune', 85, '⛑️', 3),
  (41, null, null, 3, 'Maschera Antigas', 'Filtro e piastre per il viso.', 'comune', 50, '😷', 3),
  (42, null, null, 3, 'Nucleo Deteriorato', 'Instabile: dà molto e chiede molto.', 'epico', 300, '🪫', 2)
on conflict (id) do nothing;

insert into offre (missione_id, oggetto_id, quantita) values
  (1, 6, 1),
  (2, 7, 1),
  (3, 3, 1),
  (4, 1, 1),
  (5, 8, 1),
  (6, 10, 1),
  (6, 9, 1),
  (7, 31, 1),
  (11, 36, 1),
  (12, 40, 1),
  (16, 19, 1),
  (20, 15, 1),
  (22, 23, 1),
  (24, 17, 1),
  (26, 42, 1),
  (28, 25, 1),
  (30, 28, 1)
on conflict (missione_id, oggetto_id) do nothing;

-- allinea le sequenze delle colonne identity agli id appena inseriti
select setval(pg_get_serial_sequence('gruppo', 'id'),   coalesce((select max(id) from gruppo), 1));
select setval(pg_get_serial_sequence('mappa', 'id'),    coalesce((select max(id) from mappa), 1));
select setval(pg_get_serial_sequence('negozio', 'id'),  coalesce((select max(id) from negozio), 1));
select setval(pg_get_serial_sequence('missione', 'id'), coalesce((select max(id) from missione), 1));
select setval(pg_get_serial_sequence('nemico', 'id'),   coalesce((select max(id) from nemico), 1));
select setval(pg_get_serial_sequence('oggetto', 'id'),  coalesce((select max(id) from oggetto), 1));

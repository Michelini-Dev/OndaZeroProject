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
  (6, 'Nessuno Esce Vivo', 'Sessanta bersagli, una sola vita. Buona fortuna.', 60, 500, 400, 4)
on conflict (id) do nothing;

-- partita_id NULL = catalogo dei tipi di nemico (usato dal gioco)
insert into nemico (id, partita_id, nome, tipo, salute, danno, velocita, punti_uccisione) overriding system value values
  (1, null, 'Melma', 'base', 30, 6, 55, 10),
  (2, null, 'Razziatore', 'veloce', 40, 8, 105, 25),
  (3, null, 'Bruto', 'bruto', 140, 18, 40, 45),
  (4, null, 'Vespa Corazzata', 'tank', 90, 12, 70, 35),
  (5, null, 'Colosso', 'boss', 420, 30, 32, 150)
on conflict (id) do nothing;

-- righe di catalogo: catalogo_id NULL, inventario_id NULL = merce in vendita
-- acquisti_max_giorno = quante volte al giorno si può comprare il prodotto
insert into oggetto (id, catalogo_id, inventario_id, negozio_id, nome, descrizione, rarita, valore, icona, acquisti_max_giorno) overriding system value values
  (1, null, null, 1, 'Lama al Plasma', 'Taglio ravvicinato, surriscaldamento rapido.', 'raro', 120, '⚔️', 1),
  (2, null, null, 1, 'Fucile a Impulsi', 'Cadenza alta, ottimo contro ondate fitte.', 'epico', 260, '🔫', 1),
  (3, null, null, 1, 'Scudo Cinetico', 'Assorbe i primi colpi di ogni ondata.', 'non comune', 90, '🛡️', 3),
  (4, null, null, 2, 'Skin Neon Rider', 'Tuta fosforescente, visibile anche di notte.', 'comune', 60, '🧥', 2),
  (5, null, null, 2, 'Skin Ghost Protocol', 'Firma termica azzerata.', 'epico', 180, '👻', 1),
  (6, null, null, 3, 'Medikit', 'Ripristina 40 punti vita.', 'comune', 40, '💉', 5),
  (7, null, null, 3, 'Granata EMP', 'Stordisce i nemici nell''area.', 'raro', 75, '💣', 3),
  (8, null, null, 3, 'Overclock', 'Cadenza di fuoco raddoppiata per 10s.', 'epico', 150, '⚡', 2),
  (9, null, null, 3, 'Drone Ricognitore', 'Mostra i nemici fuori schermo.', 'raro', 200, '🛰️', 2),
  (10, null, null, 3, 'Nucleo Energetico', 'Frammento del reattore: energia pura.', 'leggendario', 400, '🔮', 1)
on conflict (id) do nothing;

insert into offre (missione_id, oggetto_id, quantita) values
  (1, 6, 1),
  (2, 7, 1),
  (3, 3, 1),
  (4, 1, 1),
  (5, 8, 1),
  (6, 10, 1),
  (6, 9, 1)
on conflict (missione_id, oggetto_id) do nothing;

-- allinea le sequenze delle colonne identity agli id appena inseriti
select setval(pg_get_serial_sequence('gruppo', 'id'),   coalesce((select max(id) from gruppo), 1));
select setval(pg_get_serial_sequence('mappa', 'id'),    coalesce((select max(id) from mappa), 1));
select setval(pg_get_serial_sequence('negozio', 'id'),  coalesce((select max(id) from negozio), 1));
select setval(pg_get_serial_sequence('missione', 'id'), coalesce((select max(id) from missione), 1));
select setval(pg_get_serial_sequence('nemico', 'id'),   coalesce((select max(id) from nemico), 1));
select setval(pg_get_serial_sequence('oggetto', 'id'),  coalesce((select max(id) from oggetto), 1));

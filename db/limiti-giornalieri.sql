-- ============================================================================
-- Onda Zero — acquisti giornalieri con scorte limitate
--
-- Da eseguire sui database già creati. Su un database nuovo basta
-- db/schema.sql + db/seed.sql (tutto è già incluso).
--
-- Cosa cambia:
--  · oggetto.catalogo_id     → NULL per le righe di catalogo (merce in vetrina),
--                              l'id del prodotto per le copie possedute.
--  · oggetto.acquisti_max_giorno → quante volte al giorno si può comprare quel
--                              prodotto (Medikit 5, Granata EMP 3, ...).
--  · ogni acquisto crea una COPIA posseduta: la riga di catalogo resta in
--    vendita, quindi lo stesso oggetto si può comprare più volte.
--  · il limite si conta sulle righe di ASSOCIA del giorno (data_acquisto =
--    current_date): a mezzanotte il conteggio riparte da zero, senza job.
--
-- Uso: Supabase Dashboard → SQL Editor → incolla tutto → Run.
-- È idempotente: puoi rieseguirlo senza duplicare nulla.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Colonne nuove
-- ---------------------------------------------------------------------------
alter table oggetto
  add column if not exists catalogo_id bigint references oggetto(id) on delete set null;

alter table oggetto
  add column if not exists acquisti_max_giorno int not null default 1
  check (acquisti_max_giorno >= 0);

-- ---------------------------------------------------------------------------
-- 2. Dati esistenti: le righe già possedute diventano copie e le righe di
--    catalogo tornano in vetrina (prima l'acquisto le faceva sparire).
-- ---------------------------------------------------------------------------
insert into oggetto (catalogo_id, inventario_id, negozio_id, nome, descrizione, rarita, valore, icona)
select o.id, o.inventario_id, o.negozio_id, o.nome, o.descrizione, o.rarita, o.valore, o.icona
  from oggetto o
 where o.inventario_id is not null
   and o.catalogo_id is null;

update oggetto o
   set inventario_id = null
 where o.catalogo_id is null
   and o.inventario_id is not null
   and exists (select 1 from oggetto c where c.catalogo_id = o.id);

-- ripristina il negozio delle righe di catalogo consumate con la vecchia
-- versione di usa_oggetto (che azzerava negozio_id)
update oggetto o
   set negozio_id = v.negozio
  from (values
    ('Lama al Plasma', 1), ('Fucile a Impulsi', 1), ('Scudo Cinetico', 1),
    ('Armatura Neon Rider', 2), ('Armatura Ghost Protocol', 2),
    ('Medikit', 3), ('Granata EMP', 3), ('Overclock', 3),
    ('Drone Ricognitore', 3), ('Nucleo Energetico', 3)
  ) as v(nome, negozio)
 where o.nome = v.nome
   and o.catalogo_id is null
   and o.inventario_id is null
   and o.negozio_id is null;

-- ---------------------------------------------------------------------------
-- 3. Limite giornaliero per prodotto
-- ---------------------------------------------------------------------------
update oggetto o
   set acquisti_max_giorno = v.max
  from (values
    ('Lama al Plasma', 1), ('Fucile a Impulsi', 1), ('Scudo Cinetico', 3),
    ('Armatura Neon Rider', 2), ('Armatura Ghost Protocol', 1),
    ('Medikit', 5), ('Granata EMP', 3), ('Overclock', 2),
    ('Drone Ricognitore', 2), ('Nucleo Energetico', 1)
  ) as v(nome, max)
 where o.nome = v.nome
   and o.catalogo_id is null;

-- ---------------------------------------------------------------------------
-- 4. Acquisto con limite giornaliero
-- ---------------------------------------------------------------------------
create or replace function public.compra_oggetto(p_oggetto bigint)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_prezzo  int;
  v_negozio bigint;
  v_owner   uuid;
  v_cap     int;
  v_occ     int;
  v_acq     bigint;
  v_max     int;
  v_oggi    int;
begin
  if v_uid is null then raise exception 'Non autenticato'; end if;

  select valore, negozio_id, inventario_id, acquisti_max_giorno
    into v_prezzo, v_negozio, v_owner, v_max
    from oggetto
   where id = p_oggetto and catalogo_id is null
   for update;

  if not found then raise exception 'Oggetto inesistente'; end if;
  if v_owner is not null then raise exception 'Oggetto non in vendita'; end if;
  if v_negozio is null then raise exception 'Oggetto senza negozio'; end if;

  -- acquisti di oggi per questo prodotto (si azzera a mezzanotte)
  select coalesce(sum(a.quantita), 0)
    into v_oggi
    from associa a
    join acquisto c on c.id = a.acquisto_id
   where c.giocatore_id = v_uid
     and c.data_acquisto = current_date
     and a.oggetto_id = p_oggetto;

  if v_oggi >= coalesce(v_max, 1) then
    raise exception 'Limite giornaliero raggiunto (% acquisti). Torna domani.', coalesce(v_max, 1);
  end if;

  select capacita into v_cap from inventario where giocatore_id = v_uid;
  if not found then
    insert into inventario (giocatore_id) values (v_uid) returning capacita into v_cap;
  end if;

  select count(*) into v_occ from oggetto where inventario_id = v_uid;
  if v_occ >= coalesce(v_cap, 12) then raise exception 'Inventario pieno'; end if;

  update giocatore
     set monete = monete - v_prezzo
   where id = v_uid and monete >= v_prezzo;

  if not found then raise exception 'Monete insufficienti'; end if;

  insert into acquisto (giocatore_id, negozio_id)
  values (v_uid, v_negozio)
  returning id into v_acq;

  insert into associa (acquisto_id, oggetto_id, quantita, prezzo_unitario)
  values (v_acq, p_oggetto, 1, v_prezzo);

  -- copia posseduta: la riga di catalogo resta in vendita
  insert into oggetto (catalogo_id, inventario_id, negozio_id, nome, descrizione, rarita, valore, icona)
  select o.id, v_uid, o.negozio_id, o.nome, o.descrizione, o.rarita, o.valore, o.icona
    from oggetto o
   where o.id = p_oggetto;

  return v_acq;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Consumo di un oggetto (già introdotta dalla versione precedente)
-- ---------------------------------------------------------------------------
create or replace function public.usa_oggetto(p_oggetto bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  r     record;
begin
  if v_uid is null then raise exception 'Non autenticato'; end if;

  select id, nome
    into r
    from oggetto
   where id = p_oggetto and inventario_id = v_uid
   for update;

  if not found then raise exception 'Oggetto non presente in inventario'; end if;

  update oggetto
     set inventario_id = null,
         negozio_id    = null
   where id = p_oggetto;

  return jsonb_build_object('id', r.id, 'nome', r.nome);
end $$;

-- ---------------------------------------------------------------------------
-- 6. Premi missione: una copia, non la riga di catalogo
--    (stessa funzione di db/schema.sql, aggiornata nel blocco dei premi)
-- ---------------------------------------------------------------------------
create or replace function public.chiudi_partita(
  p_partita  bigint,
  p_durata   int,
  p_ondata   int,
  p_uccisioni int,
  p_punti    int,
  p_monete   int,
  p_missione bigint default null,
  p_nemici   bigint[] default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_gruppo bigint;
  v_owner  bigint;
  v_target int;
  v_prog   int;
  v_gia    boolean;
  v_xp     int := 0;
  v_premio int := 0;
  v_ora    boolean := false;
  v_premi  jsonb := '[]'::jsonb;
  v_cap    int;
  v_occ    int;
  r        record;
begin
  if v_uid is null then raise exception 'Non autenticato'; end if;

  select gruppo_id into v_gruppo from giocatore where id = v_uid;
  if not found then raise exception 'Giocatore inesistente'; end if;

  select gruppo_id into v_owner from partita where id = p_partita;
  if not found then raise exception 'Partita inesistente'; end if;
  if v_owner is not null and v_owner is distinct from v_gruppo then
    raise exception 'Questa partita appartiene a un altro gruppo';
  end if;

  update partita
     set durata_sec = greatest(0, p_durata),
         ondata     = greatest(1, p_ondata)
   where id = p_partita;

  insert into statistiche (giocatore_id) values (v_uid)
  on conflict (giocatore_id) do nothing;

  update statistiche
     set partite_giocate  = partite_giocate + 1,
         uccisioni_totali = uccisioni_totali + greatest(0, p_uccisioni),
         ondata_record    = greatest(ondata_record, greatest(1, p_ondata)),
         punti_totali     = punti_totali + greatest(0, p_punti)
   where giocatore_id = v_uid;

  update giocatore
     set monete = monete + greatest(0, p_monete)
   where id = v_uid;

  if p_nemici is not null then
    for i in 1 .. coalesce(array_length(p_nemici, 1), 0) loop
      insert into nemico (partita_id, nome, tipo, salute, danno, velocita, punti_uccisione)
      select p_partita, nome, tipo, salute, danno, velocita, punti_uccisione
        from nemico
       where id = p_nemici[i] and partita_id is null;
    end loop;
  end if;

  if p_missione is not null then
    select quantita_obiettivo, premio_xp, premio_monete
      into v_target, v_xp, v_premio
      from missione
     where id = p_missione;

    if found then
      insert into svolge (giocatore_id, missione_id)
      values (v_uid, p_missione)
      on conflict (giocatore_id, missione_id) do nothing;

      select progresso, completata into v_prog, v_gia
        from svolge
       where giocatore_id = v_uid and missione_id = p_missione;

      update svolge
         set progresso = least(v_target, coalesce(v_prog, 0) + greatest(0, p_uccisioni))
       where giocatore_id = v_uid and missione_id = p_missione;

      if not coalesce(v_gia, false)
         and coalesce(v_prog, 0) + greatest(0, p_uccisioni) >= v_target then
        v_ora := true;

        update svolge
           set completata = true,
               data_svolgimento = now()
         where giocatore_id = v_uid and missione_id = p_missione;

        update giocatore
           set esperienza = esperienza + v_xp,
               monete     = monete + v_premio
         where id = v_uid;

        select capacita into v_cap from inventario where giocatore_id = v_uid;

        for r in
          select o.id, o.nome, o.icona
            from offre f
            join oggetto o on o.id = f.oggetto_id
           where f.missione_id = p_missione
        loop
          select count(*) into v_occ from oggetto where inventario_id = v_uid;
          if v_occ < coalesce(v_cap, 12) then
            insert into oggetto (catalogo_id, inventario_id, negozio_id, nome, descrizione, rarita, valore, icona)
            select o.id, v_uid, o.negozio_id, o.nome, o.descrizione, o.rarita, o.valore, o.icona
              from oggetto o
             where o.id = r.id;
            v_premi := v_premi || jsonb_build_array(
              jsonb_build_object('nome', r.nome, 'icona', r.icona, 'assegnato', true));
          else
            v_premi := v_premi || jsonb_build_array(
              jsonb_build_object('nome', r.nome, 'icona', r.icona, 'assegnato', false));
          end if;
        end loop;
      else
        v_xp := 0;
        v_premio := 0;
      end if;
    end if;
  end if;

  update giocatore
     set livello = greatest(1, (esperienza / 1000) + 1)
   where id = v_uid;

  return jsonb_build_object(
    'xp',           v_xp,
    'premioMonete', v_premio,
    'completata',   v_ora,
    'livello',      (select livello from giocatore where id = v_uid),
    'moneteTotali', (select monete from giocatore where id = v_uid),
    'premi',        v_premi,
    'statistiche',  (select to_jsonb(s) from statistiche s where s.giocatore_id = v_uid)
  );
end $$;

-- ---------------------------------------------------------------------------
-- 7. Vetrina con acquisti di oggi e limite
-- ---------------------------------------------------------------------------
create or replace function public.oggetti_negozio()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(riga order by (riga->>'valore')::int), '[]'::jsonb)
    from (
      select jsonb_build_object(
        'id', o.id,
        'nome', o.nome,
        'descrizione', o.descrizione,
        'rarita', o.rarita,
        'valore', o.valore,
        'icona', o.icona,
        'negozio_id', o.negozio_id,
        'acquisti_max_giorno', o.acquisti_max_giorno,
        'comprati_oggi', coalesce((
          select sum(a.quantita)
            from associa a
            join acquisto c on c.id = a.acquisto_id
           where c.giocatore_id = auth.uid()
             and c.data_acquisto = current_date
             and a.oggetto_id = o.id), 0),
        'negozio', jsonb_build_object('nome', n.nome, 'tipo', n.tipo)
      ) as riga
        from oggetto o
        left join negozio n on n.id = o.negozio_id
       where o.catalogo_id is null
         and o.inventario_id is null
         and o.negozio_id is not null
    ) t;
$$;

-- ---------------------------------------------------------------------------
-- 8. Permessi (le tabelle hanno già SELECT a livello tabella, le colonne nuove
--    lo ereditano; le funzioni vanno sempre concesse esplicitamente)
-- ---------------------------------------------------------------------------
grant execute on function public.compra_oggetto(bigint) to anon, authenticated, service_role;
grant execute on function public.usa_oggetto(bigint) to anon, authenticated, service_role;
grant execute on function public.chiudi_partita(bigint, int, int, int, int, int, bigint, bigint[]) to anon, authenticated, service_role;
grant execute on function public.oggetti_negozio() to anon, authenticated, service_role;

-- Verifica: prodotti in vetrina con il loro limite giornaliero.
select nome, valore, acquisti_max_giorno
  from oggetto
 where catalogo_id is null
   and inventario_id is null
   and negozio_id is not null
 order by valore;

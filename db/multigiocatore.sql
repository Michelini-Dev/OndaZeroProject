-- ============================================================================
-- Onda Zero — gilde e partita condivisa (arena sincronizzata)
--
-- Uso: Supabase Dashboard → SQL Editor → incolla TUTTO → Run.
-- Esegui questo file DOPO db/schema.sql e db/seed.sql.
-- È ri-eseguibile senza effetti collaterali.
--
-- Cosa aggiunge:
--   * gruppo: le gilde usate dai giocatori (tabella già in schema.sql);
--   * RPC crea_gilda, entra_in_gilda, esci_dalla_gilda, membri_gilda;
--   * partita.aperta: una partita di gilda resta aperta per 3 ore, così i
--     membri entrano nella stessa arena uno dopo l'altro;
--   * partecipa (giocatore ↔ partita): chi è dentro l'arena condivisa;
--   * RPC avvia_partita_gilda.
--
-- Le stesse definizioni sono riportate in db/schema.sql per le installazioni
-- nuove: eseguire entrambi i file non crea doppioni.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Partita aperta e partecipanti
-- ----------------------------------------------------------------------------

alter table partita add column if not exists aperta boolean not null default true;

create table if not exists partecipa (
  partita_id    bigint not null references partita(id) on delete cascade,
  giocatore_id  uuid   not null references giocatore(id) on delete cascade,
  data_ingresso timestamptz not null default now(),
  primary key (partita_id, giocatore_id)
);

create index if not exists idx_partecipa_giocatore on partecipa (giocatore_id);

-- ----------------------------------------------------------------------------
-- 2. RPC delle gilde
-- ----------------------------------------------------------------------------

-- Codice invito leggibile, per esempio "AB12-XY3".
create or replace function public.nuovo_codice_invito()
returns text
language sql
volatile
set search_path = public
as $$
  select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4))
      || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 3));
$$;

-- Crea una gilda e ci mette dentro il giocatore collegato.
create or replace function public.crea_gilda(p_nome text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_nome   text := trim(coalesce(p_nome, ''));
  v_codice text;
  v_id     bigint;
  r        record;
begin
  if v_uid is null then raise exception 'Non autenticato'; end if;
  if length(v_nome) < 3 then raise exception 'Nome della gilda troppo corto (minimo 3 caratteri)'; end if;
  if length(v_nome) > 40 then raise exception 'Nome della gilda troppo lungo (massimo 40 caratteri)'; end if;

  if exists (select 1 from giocatore where id = v_uid and gruppo_id is not null) then
    raise exception 'Sei già in una gilda: esci prima di crearne una nuova';
  end if;

  loop
    v_codice := nuovo_codice_invito();
    exit when not exists (select 1 from gruppo where codice_invito = v_codice);
  end loop;

  insert into gruppo (nome, codice_invito)
  values (v_nome, v_codice)
  returning id into v_id;

  update giocatore set gruppo_id = v_id where id = v_uid;

  select id, nome, codice_invito, membri_max into r from gruppo where id = v_id;
  return jsonb_build_object(
    'id', r.id,
    'nome', r.nome,
    'codice_invito', r.codice_invito,
    'membri_max', r.membri_max
  );
end $$;

-- Entra in una gilda con il codice invito.
create or replace function public.entra_in_gilda(p_codice text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_codice  text := upper(trim(coalesce(p_codice, '')));
  v_gruppo  bigint;
  v_occupati int;
  r         record;
begin
  if v_uid is null then raise exception 'Non autenticato'; end if;
  if v_codice = '' then raise exception 'Inserisci il codice invito'; end if;

  select id, nome, codice_invito, membri_max into r
    from gruppo where codice_invito = v_codice;
  if not found then raise exception 'Codice invito non valido'; end if;

  select gruppo_id into v_gruppo from giocatore where id = v_uid;
  if not found then raise exception 'Giocatore inesistente'; end if;
  if v_gruppo = r.id then raise exception 'Fai già parte di questa gilda'; end if;

  select count(*) into v_occupati from giocatore where gruppo_id = r.id;
  if v_occupati >= r.membri_max then
    raise exception 'Gilda piena (% membri)', r.membri_max;
  end if;

  update giocatore set gruppo_id = r.id where id = v_uid;

  return jsonb_build_object(
    'id', r.id,
    'nome', r.nome,
    'codice_invito', r.codice_invito,
    'membri_max', r.membri_max
  );
end $$;

-- Esce dalla gilda. Se resta vuota, la gilda viene cancellata e le sue
-- partite aperte vengono chiuse.
create or replace function public.esci_dalla_gilda()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_gruppo  bigint;
  v_restano int;
begin
  if v_uid is null then raise exception 'Non autenticato'; end if;

  select gruppo_id into v_gruppo from giocatore where id = v_uid;
  if not found then raise exception 'Giocatore inesistente'; end if;
  if v_gruppo is null then return false; end if;

  update giocatore set gruppo_id = null where id = v_uid;

  select count(*) into v_restano from giocatore where gruppo_id = v_gruppo;
  if v_restano = 0 then
    update partita set aperta = false where gruppo_id = v_gruppo;
    delete from gruppo where id = v_gruppo;
  end if;

  return true;
end $$;

-- Elenco dei membri della gilda del giocatore collegato.
create or replace function public.membri_gilda()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', g.id,
        'username', g.username,
        'colore', g.colore,
        'livello', g.livello,
        'esperienza', g.esperienza,
        'uccisioni_totali', coalesce(s.uccisioni_totali, 0),
        'ondata_record', coalesce(s.ondata_record, 0)
      )
      order by g.username
    ),
    '[]'::jsonb
  )
  from giocatore me
  join giocatore g on g.gruppo_id = me.gruppo_id
  left join statistiche s on s.giocatore_id = g.id
  where me.id = auth.uid()
    and me.gruppo_id is not null;
$$;

-- Classifica delle gilde: somma delle statistiche di tutti i membri.
-- Ordinata per punti, poi per uccisioni.
create or replace function public.classifica_gilde()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', t.id,
        'nome', t.nome,
        'membri', t.membri,
        'uccisioni', t.uccisioni,
        'ondata_record', t.ondata_record,
        'punti', t.punti
      )
      order by t.punti desc, t.uccisioni desc, t.nome
    ),
    '[]'::jsonb
  )
  from (
    select g.id,
           g.nome,
           count(distinct p.id)::int as membri,
           coalesce(sum(s.uccisioni_totali), 0)::bigint as uccisioni,
           coalesce(max(s.ondata_record), 0)::int as ondata_record,
           coalesce(sum(s.punti_totali), 0)::bigint as punti
      from gruppo g
      left join giocatore p on p.gruppo_id = g.id
      left join statistiche s on s.giocatore_id = p.id
     group by g.id, g.nome
     order by punti desc, uccisioni desc, g.nome
     limit 50
  ) t;
$$;

-- ----------------------------------------------------------------------------
-- 3. Partita condivisa di gilda
-- ----------------------------------------------------------------------------

-- Restituisce la partita aperta della gilda per quella mappa, oppure ne crea
-- una nuova, e aggiunge il giocatore ai partecipanti.
-- Il primo giocatore che entra crea la partita: è lui l'host dell'arena.
create or replace function public.avvia_partita_gilda(p_mappa bigint)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_gruppo bigint;
  v_id     bigint;
begin
  if v_uid is null then raise exception 'Non autenticato'; end if;

  select gruppo_id into v_gruppo from giocatore where id = v_uid;
  if not found then raise exception 'Giocatore inesistente'; end if;
  if v_gruppo is null then raise exception 'Entra in una gilda per giocare in gruppo'; end if;

  select id into v_id
    from partita
   where gruppo_id = v_gruppo
     and aperta
     and mappa_id = p_mappa
     and data_inizio > now() - interval '3 hours'
   order by id desc
   limit 1;

  if v_id is null then
    insert into partita (gruppo_id, mappa_id, data_inizio, durata_sec, ondata, aperta)
    values (v_gruppo, p_mappa, now(), 0, 1, true)
    returning id into v_id;
  end if;

  insert into partecipa (partita_id, giocatore_id)
  values (v_id, v_uid)
  on conflict (partita_id, giocatore_id) do nothing;

  return v_id;
end $$;

-- ----------------------------------------------------------------------------
-- 4. Sicurezza e permessi
-- ----------------------------------------------------------------------------

alter table partecipa enable row level security;

drop policy if exists "miei partecipanti" on partecipa;
create policy "miei partecipanti" on partecipa for select
using (
  partita_id in (
    select p.id
      from partita p
      join giocatore g on g.gruppo_id = p.gruppo_id
     where g.id = auth.uid()
  )
);

grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to anon, authenticated;
grant all privileges on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

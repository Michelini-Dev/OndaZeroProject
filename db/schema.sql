-- ============================================================================
-- Onda Zero — schema del database (Supabase / PostgreSQL)
--
-- Uso: Supabase Dashboard → SQL Editor → incolla TUTTO questo file → Run.
-- Poi esegui db/seed.sql (stessi dati della modalità demo).
--
-- Il modello logico tradotto qui è quello del diagramma E/R consegnato
-- (11 entità + 3 relazioni N:M):
--   gruppo, mappa, negozio, missione, giocatore, statistiche, inventario,
--   partita, nemico, oggetto, acquisto, svolge, associa, offre
--
-- Convenzioni: snake_case, FK chiamate <entità>_id (servono anche a
-- PostgREST per le query annidate), chiavi surrogate bigint identity per il
-- catalogo e uuid (auth.users) per il giocatore.
-- ============================================================================

-- Per ripartire da zero (ATTENZIONE: cancella tutti i dati del gioco):
-- drop table if exists associa, offre, svolge, acquisto, nemico, partita,
--   oggetto, inventario, statistiche, giocatore, missione, negozio, mappa,
--   gruppo cascade;
-- drop function if exists avvia_partita(bigint);
-- drop function if exists chiudi_partita(bigint, int, int, int, int, int, bigint, bigint[]);
-- drop function if exists compra_oggetto(bigint);
-- drop function if exists nuovo_giocatore();

create extension if not exists pgcrypto;

do $$ begin
  create type rarita_oggetto as enum ('comune', 'non comune', 'raro', 'epico', 'leggendario');
exception when duplicate_object then null; end $$;

do $$ begin
  create type tipo_negozio as enum ('armi', 'skin', 'consumabili', 'misto');
exception when duplicate_object then null; end $$;

-- ============================================================================
-- Tabelle "anagrafiche" (nessuna dipendenza da auth)
-- ============================================================================

create table if not exists gruppo (
  id             bigint generated always as identity primary key,
  nome           text not null,
  codice_invito  text not null unique,
  membri_max     int  not null default 10 check (membri_max between 1 and 100),
  data_creazione timestamptz not null default now()
);

create table if not exists mappa (
  id          bigint generated always as identity primary key,
  nome        text not null,
  descrizione text,
  larghezza   numeric(7,2) not null check (larghezza > 0),
  lunghezza   numeric(7,2) not null check (lunghezza > 0)
);

create table if not exists negozio (
  id   bigint generated always as identity primary key,
  nome text not null,
  tipo tipo_negozio not null default 'misto'
);

create table if not exists missione (
  id                 bigint generated always as identity primary key,
  titolo             text not null,
  descrizione        text,
  quantita_obiettivo int  not null check (quantita_obiettivo > 0),
  premio_xp          int  not null default 0 check (premio_xp >= 0),
  premio_monete      int  not null default 0 check (premio_monete >= 0),
  mappa_id           bigint references mappa(id) on delete set null
);

-- ============================================================================
-- Giocatore: 1:1 con auth.users (la password la gestisce Supabase Auth)
-- ============================================================================

create table if not exists giocatore (
  id                 uuid primary key references auth.users(id) on delete cascade,
  username           text not null unique,
  data_registrazione timestamptz not null default now(),
  esperienza         int  not null default 0 check (esperienza >= 0),
  livello            int  not null default 1 check (livello >= 1),
  monete             int  not null default 0 check (monete >= 0),
  gruppo_id          bigint references gruppo(id) on delete set null
);

-- HA (1:1)
create table if not exists statistiche (
  giocatore_id     uuid primary key references giocatore(id) on delete cascade,
  partite_giocate  int not null default 0 check (partite_giocate >= 0),
  uccisioni_totali int not null default 0 check (uccisioni_totali >= 0),
  morti_totali     int not null default 0 check (morti_totali >= 0),
  ondata_record    int not null default 0 check (ondata_record >= 0),
  punti_totali     int not null default 0 check (punti_totali >= 0)
);

-- POSSEDE (1:1)
create table if not exists inventario (
  giocatore_id uuid primary key references giocatore(id) on delete cascade,
  capacita     int not null default 12 check (capacita > 0)
);

-- ============================================================================
-- Partite e nemici (GIOCA / OSPITA / AFFRONTA)
-- ============================================================================

create table if not exists partita (
  id          bigint generated always as identity primary key,
  gruppo_id   bigint references gruppo(id) on delete set null,
  mappa_id    bigint not null references mappa(id),
  data_inizio timestamptz not null default now(),
  durata_sec  int not null default 0 check (durata_sec >= 0),
  ondata      int not null default 1 check (ondata >= 1)
);

-- Le righe con partita_id NULL sono il CATALOGO dei tipi di nemico usato dal
-- gioco; quelle con partita_id valorizzato sono il roster della partita.
create table if not exists nemico (
  id              bigint generated always as identity primary key,
  partita_id      bigint references partita(id) on delete cascade,
  nome            text not null,
  tipo            text not null,
  salute          int not null check (salute > 0),
  danno           int not null default 0 check (danno >= 0),
  velocita        numeric(5,2) not null default 1 check (velocita >= 0),
  punti_uccisione int not null default 0 check (punti_uccisione >= 0)
);

-- ============================================================================
-- Oggetti, negozi e acquisti (CONTIENE / VENDE / REGISTRA / ASSOCIA)
-- ============================================================================

-- inventario_id NULL  → l'oggetto è in vendita in un negozio
-- inventario_id valore → l'oggetto è posseduto da quel giocatore
create table if not exists oggetto (
  id            bigint generated always as identity primary key,
  inventario_id uuid   references inventario(giocatore_id) on delete cascade,
  negozio_id    bigint references negozio(id) on delete set null,
  nome          text not null,
  descrizione   text,
  rarita        rarita_oggetto not null default 'comune',
  valore        int not null default 0 check (valore >= 0),
  icona         text
);

create table if not exists acquisto (
  id            bigint generated always as identity primary key,
  giocatore_id  uuid   not null references giocatore(id) on delete cascade,
  negozio_id    bigint not null references negozio(id),
  data_acquisto date not null default current_date,
  ora_acquisto  time not null default current_time
);

-- ============================================================================
-- Relazioni N:M
-- ============================================================================

-- SVOLGE (giocatore ↔ missione)
create table if not exists svolge (
  giocatore_id     uuid   not null references giocatore(id) on delete cascade,
  missione_id      bigint not null references missione(id) on delete cascade,
  completata       boolean not null default false,
  progresso        int not null default 0 check (progresso >= 0),
  data_svolgimento timestamptz,
  primary key (giocatore_id, missione_id)
);

-- ASSOCIA (acquisto ↔ oggetto)
create table if not exists associa (
  acquisto_id     bigint not null references acquisto(id) on delete cascade,
  oggetto_id      bigint not null references oggetto(id) on delete restrict,
  quantita        int not null default 1 check (quantita > 0),
  prezzo_unitario int not null default 0 check (prezzo_unitario >= 0),
  primary key (acquisto_id, oggetto_id)
);

-- OFFRE (missione ↔ oggetto, premio)
create table if not exists offre (
  missione_id bigint not null references missione(id) on delete cascade,
  oggetto_id  bigint not null references oggetto(id) on delete cascade,
  quantita    int not null default 1 check (quantita > 0),
  primary key (missione_id, oggetto_id)
);

-- ============================================================================
-- Indici sulle FK (PostgreSQL non li crea da solo)
-- ============================================================================

create index if not exists idx_giocatore_gruppo on giocatore (gruppo_id);
create index if not exists idx_missione_mappa on missione (mappa_id);
create index if not exists idx_partita_gruppo on partita (gruppo_id);
create index if not exists idx_partita_mappa on partita (mappa_id);
create index if not exists idx_nemico_partita on nemico (partita_id);
create index if not exists idx_oggetto_inventario on oggetto (inventario_id);
create index if not exists idx_oggetto_negozio on oggetto (negozio_id);
create index if not exists idx_acquisto_giocatore on acquisto (giocatore_id);
create index if not exists idx_acquisto_negozio on acquisto (negozio_id);
create index if not exists idx_associa_oggetto on associa (oggetto_id);
create index if not exists idx_offre_oggetto on offre (oggetto_id);

-- ============================================================================
-- Profilo creato automaticamente alla registrazione
-- ============================================================================

create or replace function public.nuovo_giocatore()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.giocatore (id, username)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'username', ''), 'giocatore_' || left(new.id::text, 8))
  )
  on conflict (id) do nothing;

  insert into public.statistiche (giocatore_id) values (new.id)
  on conflict (giocatore_id) do nothing;

  insert into public.inventario (giocatore_id) values (new.id)
  on conflict (giocatore_id) do nothing;

  return new;
end $$;

drop trigger if exists crea_profilo on auth.users;
create trigger crea_profilo
after insert on auth.users
for each row execute function public.nuovo_giocatore();

-- Ripara/crea il profilo del giocatore collegato.
-- Un utente può esistere in auth.users senza riga in giocatore (account creato
-- prima di eseguire questo schema, oppure trigger non installato): questa
-- funzione, girando come owner, completa le righe mancanti di giocatore,
-- statistiche e inventario. È idempotente.
create or replace function public.assicura_profilo()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_email text;
  v_meta  jsonb;
  v_nome  text;
  r       record;
begin
  if v_uid is null then raise exception 'Non autenticato'; end if;

  select email, raw_user_meta_data
    into v_email, v_meta
    from auth.users
   where id = v_uid;
  if not found then raise exception 'Utente inesistente'; end if;

  select id, username, esperienza, livello, monete, gruppo_id, data_registrazione
    into r
    from giocatore
   where id = v_uid;

  if not found then
    v_nome := coalesce(
      nullif(v_meta->>'username', ''),
      nullif(split_part(coalesce(v_email, ''), '@', 1), ''),
      'giocatore'
    );

    begin
      insert into giocatore (id, username)
      values (v_uid, v_nome)
      returning id, username, esperienza, livello, monete, gruppo_id, data_registrazione into r;
    exception when unique_violation then
      insert into giocatore (id, username)
      values (v_uid, v_nome || '_' || left(v_uid::text, 4))
      returning id, username, esperienza, livello, monete, gruppo_id, data_registrazione into r;
    end;
  end if;

  insert into statistiche (giocatore_id) values (v_uid)
  on conflict (giocatore_id) do nothing;

  insert into inventario (giocatore_id) values (v_uid)
  on conflict (giocatore_id) do nothing;

  return jsonb_build_object(
    'id', r.id,
    'username', r.username,
    'esperienza', r.esperienza,
    'livello', r.livello,
    'monete', r.monete,
    'gruppo_id', r.gruppo_id,
    'data_registrazione', r.data_registrazione
  );
end $$;

-- ============================================================================
-- RPC di gioco
-- Tutte le scritture passano da qui: le policy RLS lasciano in sola lettura
-- il client, così monete e progressi non si possono manomettere dalla console.
-- ============================================================================

-- Apre una partita per il giocatore collegato e ne restituisce l'id.
create or replace function public.avvia_partita(p_mappa bigint)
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

  insert into partita (gruppo_id, mappa_id, data_inizio, durata_sec, ondata)
  values (v_gruppo, p_mappa, now(), 0, 1)
  returning id into v_id;

  return v_id;
end $$;

-- Chiude la partita: aggiorna durata/ondata, statistiche, monete, progresso
-- della missione ed eventuali premi. Restituisce il riepilogo per la UI.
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

  -- statistiche (HA 1:1)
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

  -- roster dei nemici affrontati (AFFRONTA: partita 1:N nemico)
  if p_nemici is not null then
    for i in 1 .. coalesce(array_length(p_nemici, 1), 0) loop
      insert into nemico (partita_id, nome, tipo, salute, danno, velocita, punti_uccisione)
      select p_partita, nome, tipo, salute, danno, velocita, punti_uccisione
        from nemico
       where id = p_nemici[i] and partita_id is null;
    end loop;
  end if;

  -- missione (SVOLGE) e premi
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
            update oggetto set inventario_id = v_uid where id = r.id;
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

  -- livello in base all'esperienza (1000 xp per livello)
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

-- Acquisto atomico: saldo, capacità, riga ACQUISTO + ASSOCIA e passaggio
-- dell'oggetto all'inventario.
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
begin
  if v_uid is null then raise exception 'Non autenticato'; end if;

  select valore, negozio_id, inventario_id
    into v_prezzo, v_negozio, v_owner
    from oggetto
   where id = p_oggetto
   for update;

  if not found then raise exception 'Oggetto inesistente'; end if;
  if v_owner is not null then raise exception 'Oggetto non in vendita'; end if;
  if v_negozio is null then raise exception 'Oggetto senza negozio'; end if;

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

  update oggetto set inventario_id = v_uid where id = p_oggetto;

  return v_acq;
end $$;

-- ============================================================================
-- Row Level Security
-- Lettura libera solo sul catalogo; il resto è visibile al proprietario.
-- Nessuna policy di INSERT/UPDATE: le scritture passano dalle RPC qui sopra.
-- ============================================================================

alter table gruppo      enable row level security;
alter table mappa       enable row level security;
alter table negozio     enable row level security;
alter table missione    enable row level security;
alter table giocatore   enable row level security;
alter table statistiche enable row level security;
alter table inventario  enable row level security;
alter table partita     enable row level security;
alter table nemico      enable row level security;
alter table oggetto     enable row level security;
alter table acquisto    enable row level security;
alter table svolge      enable row level security;
alter table associa     enable row level security;
alter table offre       enable row level security;

drop policy if exists "catalogo gruppi" on gruppo;
create policy "catalogo gruppi" on gruppo for select using (true);

drop policy if exists "catalogo mappe" on mappa;
create policy "catalogo mappe" on mappa for select using (true);

drop policy if exists "catalogo negozi" on negozio;
create policy "catalogo negozi" on negozio for select using (true);

drop policy if exists "catalogo missioni" on missione;
create policy "catalogo missioni" on missione for select using (true);

drop policy if exists "catalogo offerte" on offre;
create policy "catalogo offerte" on offre for select using (true);

drop policy if exists "catalogo nemici" on nemico;
create policy "catalogo nemici" on nemico for select
using (partita_id is null);

drop policy if exists "negozio oggetti" on oggetto;
create policy "negozio oggetti" on oggetto for select
using (inventario_id is null or inventario_id = auth.uid());

drop policy if exists "mio profilo" on giocatore;
create policy "mio profilo" on giocatore for select
using (id = auth.uid());

drop policy if exists "mie statistiche" on statistiche;
create policy "mie statistiche" on statistiche for select
using (giocatore_id = auth.uid());

drop policy if exists "mio inventario" on inventario;
create policy "mio inventario" on inventario for select
using (giocatore_id = auth.uid());

drop policy if exists "mie partite" on partita;
create policy "mie partite" on partita for select
using (
  gruppo_id is null
  or gruppo_id in (select gruppo_id from giocatore where id = auth.uid())
);

drop policy if exists "miei acquisti" on acquisto;
create policy "miei acquisti" on acquisto for select
using (giocatore_id = auth.uid());

drop policy if exists "mie righe associa" on associa;
create policy "mie righe associa" on associa for select
using (
  acquisto_id in (select id from acquisto where giocatore_id = auth.uid())
);

drop policy if exists "mie missioni svolte" on svolge;
create policy "mie missioni svolte" on svolge for select
using (giocatore_id = auth.uid());

-- ============================================================================
-- GRANT per i ruoli di Supabase
-- Senza questi la RLS non basta: PostgREST risponde "permission denied for
-- table ..." (42501) e il client non riesce a leggere nemmeno il catalogo.
-- Le scritture restano possibili solo tramite le RPC security definer.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to anon, authenticated;
grant all privileges on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

alter default privileges in schema public grant select on tables to anon, authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

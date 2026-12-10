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
-- drop function if exists usa_oggetto(bigint);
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
  colore             text not null default '#38bdf8'
                     check (colore ~ '^#[0-9a-fA-F]{6}$'),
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
  ondata      int not null default 1 check (ondata >= 1),
  -- una partita di gilda resta aperta 3 ore: i membri entrano nella stessa arena
  aperta      boolean not null default true
);

-- PARTECIPA (giocatore ↔ partita): chi è dentro l'arena condivisa.
create table if not exists partecipa (
  partita_id    bigint not null references partita(id) on delete cascade,
  giocatore_id  uuid   not null references giocatore(id) on delete cascade,
  data_ingresso timestamptz not null default now(),
  primary key (partita_id, giocatore_id)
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

-- Riga di catalogo: catalogo_id NULL, inventario_id NULL, negozio_id NOT NULL.
-- Riga posseduta (copia): catalogo_id = oggetto di catalogo, inventario_id =
-- proprietario. Ogni acquisto crea una copia, così lo stesso oggetto può
-- essere comprato più volte senza sparire dal negozio per gli altri.
-- acquisti_max_giorno: quante volte al giorno si può comprare quel prodotto;
-- il conteggio usa le righe di ASSOCIA del giorno, quindi si azzera a
-- mezzanotte senza bisogno di job programmati.
create table if not exists oggetto (
  id                  bigint generated always as identity primary key,
  catalogo_id         bigint references oggetto(id) on delete set null,
  inventario_id       uuid   references inventario(giocatore_id) on delete cascade,
  negozio_id          bigint references negozio(id) on delete set null,
  nome                text not null,
  descrizione         text,
  rarita              rarita_oggetto not null default 'comune',
  valore              int not null default 0 check (valore >= 0),
  icona               text,
  acquisti_max_giorno int not null default 1 check (acquisti_max_giorno >= 0)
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
create index if not exists idx_partecipa_giocatore on partecipa (giocatore_id);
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

  select id, username, esperienza, livello, monete, colore, gruppo_id, data_registrazione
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
      returning id, username, esperienza, livello, monete, colore, gruppo_id, data_registrazione into r;
    exception when unique_violation then
      insert into giocatore (id, username)
      values (v_uid, v_nome || '_' || left(v_uid::text, 4))
      returning id, username, esperienza, livello, monete, colore, gruppo_id, data_registrazione into r;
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
    'colore', r.colore,
    'gruppo_id', r.gruppo_id,
    'data_registrazione', r.data_registrazione
  );
end $$;

-- Cambia il colore del personaggio del giocatore collegato.
create or replace function public.imposta_colore(p_colore text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_colore text := lower(trim(coalesce(p_colore, '')));
begin
  if v_uid is null then raise exception 'Non autenticato'; end if;
  if v_colore !~ '^#[0-9a-f]{6}$' then
    raise exception 'Colore non valido: usa il formato #rrggbb';
  end if;

  update giocatore set colore = v_colore where id = v_uid;
  if not found then raise exception 'Giocatore inesistente'; end if;

  return v_colore;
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
            -- premio: una copia dell'oggetto, la riga di catalogo resta in vendita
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

-- ============================================================================
-- RPC delle gilde e della partita condivisa
-- (le stesse definizioni sono in db/multigiocatore.sql)
-- ============================================================================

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

  insert into gruppo (nome, codice_invito) values (v_nome, v_codice)
  returning id into v_id;

  update giocatore set gruppo_id = v_id where id = v_uid;

  select id, nome, codice_invito, membri_max into r from gruppo where id = v_id;
  return jsonb_build_object('id', r.id, 'nome', r.nome, 'codice_invito', r.codice_invito, 'membri_max', r.membri_max);
end $$;

-- Entra in una gilda con il codice invito.
create or replace function public.entra_in_gilda(p_codice text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_codice   text := upper(trim(coalesce(p_codice, '')));
  v_gruppo   bigint;
  v_occupati int;
  r          record;
begin
  if v_uid is null then raise exception 'Non autenticato'; end if;
  if v_codice = '' then raise exception 'Inserisci il codice invito'; end if;

  select id, nome, codice_invito, membri_max into r from gruppo where codice_invito = v_codice;
  if not found then raise exception 'Codice invito non valido'; end if;

  select gruppo_id into v_gruppo from giocatore where id = v_uid;
  if not found then raise exception 'Giocatore inesistente'; end if;
  if v_gruppo = r.id then raise exception 'Fai già parte di questa gilda'; end if;

  select count(*) into v_occupati from giocatore where gruppo_id = r.id;
  if v_occupati >= r.membri_max then raise exception 'Gilda piena (% membri)', r.membri_max; end if;

  update giocatore set gruppo_id = r.id where id = v_uid;

  return jsonb_build_object('id', r.id, 'nome', r.nome, 'codice_invito', r.codice_invito, 'membri_max', r.membri_max);
end $$;

-- Esce dalla gilda; se resta vuota viene cancellata.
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
        'id', g.id, 'username', g.username, 'colore', g.colore,
        'livello', g.livello, 'esperienza', g.esperienza,
        'uccisioni_totali', coalesce(s.uccisioni_totali, 0),
        'ondata_record', coalesce(s.ondata_record, 0)
      ) order by g.username
    ), '[]'::jsonb)
  from giocatore me
  join giocatore g on g.gruppo_id = me.gruppo_id
  left join statistiche s on s.giocatore_id = g.id
  where me.id = auth.uid() and me.gruppo_id is not null;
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
        'id', t.id, 'nome', t.nome, 'membri', t.membri,
        'uccisioni', t.uccisioni, 'ondata_record', t.ondata_record,
        'punti', t.punti
      )
      order by t.punti desc, t.uccisioni desc, t.nome
    ), '[]'::jsonb)
  from (
    select g.id, g.nome,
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

-- Restituisce la partita aperta della gilda per quella mappa (o ne crea una)
-- e aggiunge il giocatore ai partecipanti.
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

-- Acquisto atomico: saldo, capacità, limite giornaliero, riga ACQUISTO +
-- ASSOCIA e creazione della copia posseduta dall'acquirente.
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

-- Consuma un oggetto dell'inventario durante la partita.
-- L'oggetto esce dall'inventario e non torna in vendita (inventario_id e
-- negozio_id tornano NULL): gli oggetti equipaggiabili (armi, armature) non
-- passano da qui e restano nell'inventario.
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

-- Vende un oggetto dell'inventario: l'oggetto esce dall'inventario e non
-- torna in vendita (inventario_id e negozio_id tornano NULL); il suo valore si
-- aggiunge alle monete del giocatore.
create or replace function public.vendi_oggetto(p_oggetto bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_prezzo int;
  v_nome   text;
  v_monete int;
begin
  if v_uid is null then raise exception 'Non autenticato'; end if;

  select nome, valore
    into v_nome, v_prezzo
    from oggetto
   where id = p_oggetto and inventario_id = v_uid
   for update;

  if not found then raise exception 'Oggetto non presente in inventario'; end if;

  update oggetto
     set inventario_id = null,
         negozio_id    = null
   where id = p_oggetto;

  update giocatore
     set monete = monete + coalesce(v_prezzo, 0)
   where id = v_uid
  returning monete into v_monete;

  return jsonb_build_object(
    'id', p_oggetto,
    'nome', v_nome,
    'valore', coalesce(v_prezzo, 0),
    'monete', v_monete
  );
end $$;

-- Vetrina del negozio per il giocatore collegato: catalogo in vendita con
-- quanti acquisti ha già fatto oggi e il limite giornaliero.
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
alter table partecipa   enable row level security;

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

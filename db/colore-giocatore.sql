-- ============================================================================
-- Onda Zero — colore del personaggio
--
-- Aggiunge la colonna GIOCATORE.colore (esadecimale #rrggbb) e la RPC
-- imposta_colore, che è l'unico modo per cambiarla dal client.
--
-- Uso: Supabase Dashboard → SQL Editor → incolla tutto questo file → Run.
-- Va eseguito una sola volta sui database creati con lo schema precedente.
-- ============================================================================

alter table public.giocatore
  add column if not exists colore text not null default '#38bdf8';

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conname = 'giocatore_colore_check'
       and conrelid = 'public.giocatore'::regclass
  ) then
    alter table public.giocatore
      add constraint giocatore_colore_check
      check (colore ~ '^#[0-9a-fA-F]{6}$');
  end if;
end $$;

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

  update public.giocatore set colore = v_colore where id = v_uid;
  if not found then raise exception 'Giocatore inesistente'; end if;

  return v_colore;
end $$;

grant execute on function public.imposta_colore(text) to anon, authenticated, service_role;

-- Verifica: mostra i colori dei profili (dopo il login deve comparire il tuo).
select username, colore from public.giocatore order by data_registrazione;

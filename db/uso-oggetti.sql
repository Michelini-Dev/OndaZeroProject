-- ============================================================================
-- Onda Zero — uso degli oggetti in partita
--
-- Da eseguire sui database già creati prima di questa funzione; su un
-- database nuovo basta db/schema.sql (la funzione è già inclusa).
--
-- Cosa fa: consuma un oggetto dell'inventario del giocatore collegato.
-- L'oggetto esce dall'inventario e non torna in vendita (inventario_id e
-- negozio_id tornano NULL), quindi non è più riutilizzabile né riacquistabile.
-- Armi e armature non passano da qui: restano nell'inventario e valgono solo per
-- la partita in corso.
--
-- Uso: Supabase Dashboard → SQL Editor → incolla tutto → Run.
-- ============================================================================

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

grant execute on function public.usa_oggetto(bigint) to anon, authenticated, service_role;

-- Verifica: deve elencare la funzione appena creata.
select proname, pg_get_function_identity_arguments(oid) as argomenti
  from pg_proc
 where pronamespace = 'public'::regnamespace
   and proname = 'usa_oggetto';

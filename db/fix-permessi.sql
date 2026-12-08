-- ============================================================================
-- Onda Zero — riparazione dei permessi (GRANT)
--
-- Sintomo che risolve: dopo il login l'app torna alla pagina di accesso e in
-- console si legge "permission denied for table giocatore" / "missione" /
-- "statistiche" (codice 42501). Significa che i ruoli di Supabase
-- (anon, authenticated) non hanno il permesso di leggere le tabelle create
-- dallo SQL Editor.
--
-- Uso: Supabase Dashboard → SQL Editor → incolla tutto → Run.
-- È ri-eseguibile senza effetti collaterali. Le RLS restano attive: questi
-- permessi abilitano solo la lettura consentita dalle policy, non scritture.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Lettura del catalogo e dei propri dati (le righe le filtra la RLS)
grant select on all tables in schema public to anon, authenticated;

-- Il service_role è usato solo lato server/dashboard
grant all privileges on all tables in schema public to service_role;

grant usage, select on all sequences in schema public to anon, authenticated, service_role;

-- Le funzioni di gioco (avvia_partita, chiudi_partita, compra_oggetto,
-- assicura_profilo) sono security definer: validano auth.uid() al loro interno.
grant execute on all functions in schema public to anon, authenticated, service_role;

-- Tabelle/sequenze/funzioni che verranno create in futuro
alter default privileges in schema public grant select on tables to anon, authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

-- Verifica rapida: deve restituire le righe del catalogo (non un errore 42501)
select count(*) as mappe from public.mappa;
select count(*) as missioni from public.missione;

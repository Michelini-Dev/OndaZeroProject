/*
 * Livello dati — Modalità LIVE (Supabase)
 * Stessa interfaccia di store-demo.js, ma parla con PostgREST e con le
 * funzioni RPC definite in db/schema.sql.
 */
import { CONFIG } from "./config.js";

let _client = null;

async function sb() {
  if (!_client) {
    const mod = await import("https://esm.sh/@supabase/supabase-js@2");
    _client = mod.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  }
  return _client;
}

async function uid() {
  const c = await sb();
  const { data, error } = await c.auth.getSession();
  if (error) throw error;
  return data.session ? data.session.user.id : null;
}

const uno = (v) => (Array.isArray(v) ? v[0] : v) || null;

/* ---------------- sessioni ---------------- */
export async function sessione() {
  const c = await sb();
  const id = await uid();
  if (!id) return null;
  const { data } = await c.from("giocatore").select("id, username").eq("id", id).maybeSingle();
  return data ? { demo: false, id: data.id, username: data.username } : null;
}

export async function accedi(email, password) {
  const c = await sb();
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return sessione();
}

export async function registra(email, password, username) {
  const c = await sb();
  const { error } = await c.auth.signUp({
    email,
    password,
    options: { data: { username } }
  });
  if (error) throw new Error(error.message);
  return sessione();
}

export async function esci() {
  const c = await sb();
  await c.auth.signOut();
  return true;
}

/* ---------------- letture ---------------- */
export async function profilo() {
  const c = await sb();
  const id = await uid();
  const { data, error } = await c
    .from("giocatore")
    .select("*, statistiche(partite_giocate, uccisioni_totali, morti_totali, ondata_record, punti_totali), inventario(capacita), gruppo(nome, codice_invito, membri_max)")
    .eq("id", id)
    .single();
  if (error) throw new Error(error.message);
  const { count } = await c
    .from("oggetto")
    .select("id", { count: "exact", head: true })
    .eq("inventario_id", id);
  return {
    ...data,
    statistiche: uno(data.statistiche) || {},
    capacita: (uno(data.inventario) || {}).capacita ?? 12,
    gruppo: uno(data.gruppo),
    occupati: count ?? 0
  };
}

export async function mappe() {
  const c = await sb();
  const { data, error } = await c.from("mappa").select("*").order("id");
  if (error) throw new Error(error.message);
  return data;
}

export async function negozi() {
  const c = await sb();
  const { data, error } = await c.from("negozio").select("*").order("id");
  if (error) throw new Error(error.message);
  return data;
}

export async function missioni() {
  const c = await sb();
  const id = await uid();
  const [{ data: ms, error }, { data: sv }] = await Promise.all([
    c.from("missione").select("*, mappa(nome)").order("id"),
    c.from("svolge").select("missione_id, completata, progresso").eq("giocatore_id", id)
  ]);
  if (error) throw new Error(error.message);
  return (ms || []).map((m) => {
    const s = (sv || []).find((x) => x.missione_id === m.id);
    return { ...m, mappa: uno(m.mappa), completata: Boolean(s && s.completata), progresso: s ? s.progresso : 0 };
  });
}

export async function missione(id) {
  const c = await sb();
  const uidc = await uid();
  const { data, error } = await c
    .from("missione")
    .select("*, mappa(*), offre(quantita, oggetto(*))")
    .eq("id", id)
    .single();
  if (error) return null;
  const { data: s } = await c
    .from("svolge")
    .select("completata, progresso")
    .eq("giocatore_id", uidc)
    .eq("missione_id", id)
    .maybeSingle();
  return {
    ...data,
    mappa: uno(data.mappa),
    offerte: (data.offre || []).map((o) => ({ quantita: o.quantita, oggetto: uno(o.oggetto) })).filter((o) => o.oggetto),
    completata: Boolean(s && s.completata),
    progresso: s ? s.progresso : 0
  };
}

export async function oggettiNegozio() {
  const c = await sb();
  const { data, error } = await c
    .from("oggetto")
    .select("*, negozio(nome, tipo)")
    .is("inventario_id", null)
    .not("negozio_id", "is", null)
    .order("valore");
  if (error) throw new Error(error.message);
  return (data || []).map((o) => ({ ...o, negozio: uno(o.negozio) }));
}

export async function inventarioOggetti() {
  const c = await sb();
  const id = await uid();
  const { data, error } = await c.from("oggetto").select("*, negozio(nome, tipo)").eq("inventario_id", id).order("id", { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map((o) => ({ ...o, negozio: uno(o.negozio) }));
}

export async function nemici() {
  const c = await sb();
  const { data, error } = await c.from("nemico").select("*").is("partita_id", null).order("id");
  if (error) throw new Error(error.message);
  return data;
}

/* ---------------- scritture ---------------- */
export async function avviaPartita(mappaId) {
  const c = await sb();
  const { data, error } = await c.rpc("avvia_partita", { p_mappa: mappaId });
  if (error) throw new Error(error.message);
  return data;
}

export async function chiudiPartita({ partitaId, durata, ondata, uccisioni, punti, monete, nemiciIds = [], missioneId = null }) {
  const c = await sb();
  const { data, error } = await c.rpc("chiudi_partita", {
    p_partita: partitaId,
    p_durata: Math.round(durata),
    p_ondata: ondata,
    p_uccisioni: uccisioni,
    p_punti: punti,
    p_monete: monete,
    p_missione: missioneId,
    p_nemici: nemiciIds
  });
  if (error) throw new Error(error.message);
  return {
    monete,
    premioMonete: data.premioMonete ?? 0,
    xp: data.xp ?? 0,
    completata: Boolean(data.completata),
    livello: data.livello ?? 1,
    moneteTotali: data.moneteTotali ?? 0,
    premi: data.premi ?? [],
    statistiche: data.statistiche ?? {}
  };
}

export async function compraOggetto(oggettoId) {
  const c = await sb();
  const { data, error } = await c.rpc("compra_oggetto", { p_oggetto: oggettoId });
  if (error) throw new Error(error.message);
  const p = await profilo();
  return { acquistoId: data, monete: p.monete };
}

export async function reset() {
  throw new Error("Il reset dei dati è disponibile solo in modalità demo.");
}

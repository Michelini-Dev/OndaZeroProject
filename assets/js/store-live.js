/*
 * Livello dati — Modalità LIVE (Supabase)
 * Stessa interfaccia di store-demo.js, ma parla con PostgREST e con le
 * funzioni RPC definite in db/schema.sql.
 *
 * Regola importante: la sessione di autenticazione decide se l'utente è
 * collegato; il profilo serve solo per i dati. Un errore di lettura del
 * profilo non deve mai rimandare al login (era la causa del rimbalzo).
 */
import { CONFIG } from "./config.js";

let _client = null;

/** Client Supabase condiviso (lo usa anche assets/js/rete.js per il realtime). */
export async function client() {
  return sb();
}

async function sb() {
  if (!_client) {
    const mod = await import("https://esm.sh/@supabase/supabase-js@2");
    _client = mod.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  }
  return _client;
}

const uno = (v) => (Array.isArray(v) ? v[0] : v) || null;

/** Traduce gli errori tecnici in messaggi semplici per il giocatore. */
function traduci(error) {
  const msg = (error && (error.message || error.error_description)) || String(error || "errore sconosciuto");
  const codice = error && error.code;

  if (codice === "42501" || /permission denied/i.test(msg)) {
    return "Operazione non consentita. Riprova tra poco.";
  }
  if (codice === "PGRST202" || /could not find the function/i.test(msg)) {
    return "Servizio non disponibile in questo momento. Riprova tra poco.";
  }
  if (codice === "42P01" || /relation .* does not exist/i.test(msg)) {
    return "Servizio non disponibile in questo momento. Riprova tra poco.";
  }
  return msg;
}

async function uid() {
  const c = await sb();
  const { data, error } = await c.auth.getSession();
  if (error) throw new Error(traduci(error));
  return data.session ? data.session.user.id : null;
}

/**
 * Esegue una lettura e, se il server risponde 401 (token scaduto o revocato),
 * rinnova la sessione e riprova una volta. Senza questo, una sessione vecchia
 * faceva fallire le letture e le pagine restavano vuote.
 */
async function leggi(esegui) {
  const c = await sb();
  let res = await esegui(c);
  const stato = res && res.error && res.error.status;
  const codice = res && res.error && res.error.code;
  if (stato === 401 || codice === "PGRST301") {
    const { error } = await c.auth.refreshSession();
    if (!error) res = await esegui(c);
  }
  return res;
}

/** Legge il profilo completo; non lancia: restituisce { data, error }. */
async function leggiProfilo(id) {
  const c = await sb();
  return c
    .from("giocatore")
    .select("*, statistiche(partite_giocate, uccisioni_totali, morti_totali, ondata_record, punti_totali), inventario(capacita), gruppo(nome, codice_invito, membri_max)")
    .eq("id", id)
    .maybeSingle();
}

/**
 * Lettura di riserva, senza embedding: se PostgREST non riesce a risolvere le
 * relazioni, il profilo si compone con tre query separate.
 */
async function profiloSemplice(id) {
  const c = await sb();
  const { data, error } = await c.from("giocatore").select("*").eq("id", id).maybeSingle();
  if (error || !data) return { data: null, error };

  const [st, inv, gr] = await Promise.all([
    c.from("statistiche").select("*").eq("giocatore_id", id).maybeSingle(),
    c.from("inventario").select("*").eq("giocatore_id", id).maybeSingle(),
    data.gruppo_id
      ? c.from("gruppo").select("nome, codice_invito, membri_max").eq("id", data.gruppo_id).maybeSingle()
      : Promise.resolve({ data: null })
  ]);

  return {
    data: {
      ...data,
      statistiche: st.data ? [st.data] : [],
      inventario: inv.data ? [inv.data] : [],
      gruppo: gr.data || null
    },
    error: st.error || inv.error || null
  };
}

/** Legge il profilo, con la variante semplificata come riserva. */
async function leggiProfiloRobusto(id) {
  const lettura = await leggiProfilo(id);
  if (!lettura.error) return lettura;
  const semplice = await profiloSemplice(id);
  return semplice.error ? lettura : semplice;
}

/** Crea sul server le righe mancanti (giocatore, statistiche, inventario). */
async function assicuraProfilo() {
  const c = await sb();
  const { data, error } = await c.rpc("assicura_profilo");
  if (error) throw new Error(traduci(error));
  return data;
}

/* ---------------- sessioni ---------------- */
export async function sessione() {
  const c = await sb();
  const { data, error } = await c.auth.getSession();
  if (error) throw new Error(traduci(error));
  if (!data.session) return null;

  const utente = data.session.user;
  let username =
    utente.user_metadata?.username ||
    String(utente.email || "").split("@")[0] ||
    "giocatore";

  try {
    const { data: riga } = await leggiProfiloRobusto(utente.id);
    if (riga?.username) {
      username = riga.username;
    } else {
      const creato = await assicuraProfilo();
      if (creato?.username) username = creato.username;
    }
  } catch (err) {
    /* non bloccare l'accesso: il profilo verrà segnalato da profilo() */
    console.warn("[store-live] profilo non leggibile:", err.message || err);
  }

  return { demo: false, id: utente.id, username };
}

export async function accedi(email, password) {
  const c = await sb();
  const { data, error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(traduci(error));
  if (!data.session) throw new Error("Accesso non completato: credenziali non valide o email non confermata.");
  return sessione();
}

export async function registra(email, password, username) {
  const c = await sb();
  const { error } = await c.auth.signUp({
    email,
    password,
    options: { data: { username } }
  });
  if (error) throw new Error(traduci(error));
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
  if (!id) throw new Error("Sessione non valida: accedi di nuovo.");

  let lettura = await leggiProfiloRobusto(id);

  /* profilo assente o non leggibile: prova a crearlo/ripararlo, poi rileggi */
  if (lettura.error || !lettura.data) {
    try {
      await assicuraProfilo();
    } catch (err) {
      if (!lettura.error) lettura = { data: null, error: err };
    }
    lettura = await leggiProfiloRobusto(id);
  }

  if (lettura.error) throw new Error(traduci(lettura.error));
  if (!lettura.data) {
    throw new Error(
      "Profilo giocatore non disponibile. Riprova tra poco."
    );
  }

  const data = lettura.data;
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
  const { data, error } = await leggi((cl) => cl.from("mappa").select("*").order("id"));
  if (error) throw new Error(traduci(error));
  return data || [];
}

export async function negozi() {
  const c = await sb();
  const { data, error } = await c.from("negozio").select("*").order("id");
  if (error) throw new Error(traduci(error));
  return data;
}

export async function missioni() {
  const c = await sb();
  const id = await uid();
  const [{ data: ms, error }, { data: sv }] = await Promise.all([
    c.from("missione").select("*, mappa(nome)").order("id"),
    c.from("svolge").select("missione_id, completata, progresso").eq("giocatore_id", id)
  ]);
  if (error) throw new Error(traduci(error));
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
    .maybeSingle();
  if (error) throw new Error(traduci(error));
  if (!data) return null;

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

  /* La RPC calcola anche gli acquisti di oggi e il limite giornaliero. */
  const { data, error } = await c.rpc("oggetti_negozio");
  if (!error) return data || [];

  /* database non ancora aggiornato: mostra almeno il catalogo */
  if (error.code !== "PGRST202" && !/could not find the function/i.test(error.message || "")) {
    throw new Error(traduci(error));
  }
  const { data: os, error: e2 } = await c
    .from("oggetto")
    .select("*, negozio(nome, tipo)")
    .is("inventario_id", null)
    .not("negozio_id", "is", null)
    .order("valore");
  if (e2) throw new Error(traduci(e2));
  return (os || []).map((o) => ({ ...o, negozio: uno(o.negozio) }));
}

export async function inventarioOggetti() {
  const c = await sb();
  const id = await uid();
  const { data, error } = await c.from("oggetto").select("*, negozio(nome, tipo)").eq("inventario_id", id).order("id", { ascending: false });
  if (error) throw new Error(traduci(error));
  return (data || []).map((o) => ({ ...o, negozio: uno(o.negozio) }));
}

export async function nemici() {
  const c = await sb();
  const { data, error } = await leggi((cl) => cl.from("nemico").select("*").is("partita_id", null).order("id"));
  if (error) throw new Error(traduci(error));
  return data || [];
}

/* ---------------- scritture ---------------- */
export async function avviaPartita(mappaId) {
  const c = await sb();
  const { data, error } = await c.rpc("avvia_partita", { p_mappa: mappaId });
  if (error) throw new Error(traduci(error));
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
  if (error) throw new Error(traduci(error));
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
  if (error) throw new Error(traduci(error));
  const p = await profilo();
  return { acquistoId: data, monete: p.monete };
}

/* Consuma un oggetto dell'inventario (RPC usa_oggetto). */
export async function usaOggetto(oggettoId) {
  const c = await sb();
  const { data, error } = await c.rpc("usa_oggetto", { p_oggetto: Number(oggettoId) });
  if (error) throw new Error(traduci(error));
  return data;
}

/* Vende un oggetto dell'inventario (RPC vendi_oggetto). */
export async function vendiOggetto(oggettoId) {
  const c = await sb();
  const { data, error } = await c.rpc("vendi_oggetto", { p_oggetto: Number(oggettoId) });
  if (error) throw new Error(traduci(error));
  return data;
}

/* Cambia il colore del personaggio (RPC imposta_colore). */
/* ---------------- gilde ---------------- */

function gildaDati(riga) {
  const g = uno(riga);
  return g ? { id: g.id, nome: g.nome, codice_invito: g.codice_invito, membri_max: g.membri_max } : null;
}

export async function creaGilda(nome) {
  const c = await sb();
  const { data, error } = await c.rpc("crea_gilda", { p_nome: String(nome || "").trim() });
  if (error) throw new Error(traduci(error));
  return gildaDati(data);
}

export async function entraInGilda(codice) {
  const c = await sb();
  const { data, error } = await c.rpc("entra_in_gilda", { p_codice: String(codice || "").trim() });
  if (error) throw new Error(traduci(error));
  return gildaDati(data);
}

export async function esciDaGilda() {
  const c = await sb();
  const { data, error } = await c.rpc("esci_dalla_gilda");
  if (error) throw new Error(traduci(error));
  return Boolean(data);
}

export async function membriGilda() {
  const c = await sb();
  const { data, error } = await c.rpc("membri_gilda");
  if (error) throw new Error(traduci(error));
  return Array.isArray(data) ? data : [];
}

/* Classifica delle gilde (RPC classifica_gilde). */
export async function classificaGilde() {
  const c = await sb();
  const { data, error } = await c.rpc("classifica_gilde");
  if (error) throw new Error(traduci(error));
  return Array.isArray(data) ? data : [];
}

/* Apre (o riusa) la partita condivisa della gilda e restituisce il suo id. */
export async function avviaPartitaGilda(mappaId) {
  const c = await sb();
  const { data, error } = await c.rpc("avvia_partita_gilda", { p_mappa: mappaId });
  if (error) throw new Error(traduci(error));
  return data;
}

export async function impostaColore(colore) {
  const c = await sb();
  const { data, error } = await c.rpc("imposta_colore", {
    p_colore: String(colore || "").toLowerCase()
  });
  if (error) throw new Error(traduci(error));
  return data;
}

export async function reset() {
  throw new Error("Il reset dei dati è disponibile solo in modalità demo.");
}

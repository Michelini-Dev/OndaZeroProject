/*
 * Livello dati — Modalità DEMO
 * Implementa la stessa interfaccia di store-live.js ma su localStorage,
 * con le stesse tabelle e le stesse regole (prezzi, capacità inventario,
 * aggiornamento statistiche) del database Supabase.
 */
import { SEED } from "./seed.js";
import { CONFIG } from "./config.js";

const KEY = "ondazero_db_v1";
const UTENTE = "demo-0001";
let db = null;

const clone = (x) => JSON.parse(JSON.stringify(x));
const nextId = (rows) => rows.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1;
const now = () => new Date().toISOString();

function salva() {
  localStorage.setItem(KEY, JSON.stringify(db));
}

function bootstrap() {
  const d = clone(SEED);
  d.giocatore = [];
  d.statistiche = [];
  d.inventario = [{ giocatore_id: UTENTE, capacita: 12 }];
  d.partita = [];
  d.acquisto = [];
  d.svolge = [];
  d.associa = [];
  d.gruppo = d.gruppo.map((g) => ({ ...g, data_creazione: now() }));
  d.oggetto = d.oggetto.map((o) => ({ ...o, inventario_id: null }));
  d.nemico = d.nemico.map((n) => ({ ...n }));
  return d;
}

function carica() {
  if (db) return db;
  const raw = localStorage.getItem(KEY);
  if (raw) {
    try {
      db = JSON.parse(raw);
    } catch {
      db = null;
    }
  }
  if (!db || !db.giocatore) {
    db = bootstrap();
    salva();
  }
  return db;
}

function giocatore() {
  const d = carica();
  let g = d.giocatore.find((x) => x.id === UTENTE);
  if (!g) {
    g = {
      id: UTENTE,
      username: CONFIG.DEMO_USERNAME,
      data_registrazione: now(),
      esperienza: 0,
      livello: 1,
      monete: CONFIG.DEMO_MONETE,
      gruppo_id: 1
    };
    d.giocatore.push(g);
    d.statistiche.push({
      giocatore_id: UTENTE,
      partite_giocate: 0,
      uccisioni_totali: 0,
      morti_totali: 0,
      ondata_record: 0,
      punti_totali: 0
    });
    salva();
  }
  return g;
}

function statistiche() {
  const d = carica();
  giocatore();
  let s = d.statistiche.find((x) => x.giocatore_id === UTENTE);
  if (!s) {
    s = { giocatore_id: UTENTE, partite_giocate: 0, uccisioni_totali: 0, morti_totali: 0, ondata_record: 0, punti_totali: 0 };
    d.statistiche.push(s);
  }
  return s;
}

function inventario() {
  const d = carica();
  giocatore();
  let i = d.inventario.find((x) => x.giocatore_id === UTENTE);
  if (!i) {
    i = { giocatore_id: UTENTE, capacita: 12 };
    d.inventario.push(i);
  }
  return i;
}

const livelloDa = (esperienza) => Math.max(1, Math.floor(esperienza / 1000) + 1);

/* ---------------- sessioni ---------------- */
export async function sessione() {
  const g = giocatore();
  return { demo: true, id: g.id, username: g.username };
}

export async function accedi(username) {
  const g = giocatore();
  if (username && username.trim()) {
    g.username = username.trim().slice(0, 24);
    salva();
  }
  return sessione();
}

export async function esci() {
  return true;
}

/* ---------------- letture ---------------- */
export async function profilo() {
  const g = giocatore();
  const s = statistiche();
  const inv = inventario();
  const d = carica();
  const gruppo = d.gruppo.find((x) => x.id === g.gruppo_id) || null;
  const occupati = d.oggetto.filter((o) => o.inventario_id === g.id).length;
  return { ...g, statistiche: { ...s }, capacita: inv.capacita, occupati, gruppo };
}

export async function mappe() {
  return carica().mappa.slice().sort((a, b) => a.id - b.id);
}

export async function negozi() {
  return carica().negozio.slice().sort((a, b) => a.id - b.id);
}

export async function missioni() {
  const d = carica();
  const svolte = d.svolge.filter((s) => s.giocatore_id === UTENTE);
  return d.missione
    .slice()
    .sort((a, b) => a.id - b.id)
    .map((m) => {
      const s = svolte.find((x) => x.missione_id === m.id);
      return {
        ...m,
        mappa: d.mappa.find((x) => x.id === m.mappa_id) || null,
        completata: Boolean(s && s.completata),
        progresso: s ? s.progresso : 0
      };
    });
}

export async function missione(id) {
  const d = carica();
  const m = d.missione.find((x) => Number(x.id) === Number(id));
  if (!m) return null;
  const mappa = d.mappa.find((x) => x.id === m.mappa_id) || null;
  const offerte = d.offre
    .filter((o) => o.missione_id === m.id)
    .map((o) => ({ quantita: o.quantita, oggetto: d.oggetto.find((g) => g.id === o.oggetto_id) || null }))
    .filter((o) => o.oggetto);
  const s = d.svolge.find((x) => x.giocatore_id === UTENTE && x.missione_id === m.id);
  return { ...m, mappa, offerte, completata: Boolean(s && s.completata), progresso: s ? s.progresso : 0 };
}

export async function oggettiNegozio() {
  const d = carica();
  return d.oggetto
    .filter((o) => o.negozio_id != null && o.inventario_id == null)
    .map((o) => ({ ...o, negozio: d.negozio.find((n) => n.id === o.negozio_id) || null }))
    .sort((a, b) => a.valore - b.valore);
}

export async function inventarioOggetti() {
  const d = carica();
  return d.oggetto
    .filter((o) => o.inventario_id === UTENTE)
    .map((o) => ({ ...o, negozio: d.negozio.find((n) => n.id === o.negozio_id) || null }));
}

export async function nemici() {
  return carica().nemico.filter((n) => n.partita_id == null);
}

/* ---------------- scritture ---------------- */
export async function avviaPartita(mappaId) {
  const d = carica();
  const g = giocatore();
  const p = {
    id: nextId(d.partita),
    gruppo_id: g.gruppo_id,
    mappa_id: Number(mappaId),
    data_inizio: now(),
    durata_sec: 0,
    ondata: 1,
    giocatore_id: g.id
  };
  d.partita.push(p);
  salva();
  return p.id;
}

export async function chiudiPartita({ partitaId, durata, ondata, uccisioni, punti, monete, nemiciIds = [], missioneId = null }) {
  const d = carica();
  const g = giocatore();
  const s = statistiche();
  inventario();

  const p = d.partita.find((x) => x.id === partitaId);
  if (p) {
    p.durata_sec = Math.round(durata);
    p.ondata = ondata;
  }

  s.partite_giocate += 1;
  s.uccisioni_totali += uccisioni;
  s.morti_totali += 0;
  s.ondata_record = Math.max(s.ondata_record, ondata);
  s.punti_totali += punti;

  g.monete += monete;
  let xp = 0;
  let completata = false;
  let premioMonete = 0;
  let premioOggetti = [];

  if (missioneId != null) {
    const m = d.missione.find((x) => x.id === Number(missioneId));
    if (m) {
      let sv = d.svolge.find((x) => x.giocatore_id === UTENTE && x.missione_id === m.id);
      if (!sv) {
        sv = { giocatore_id: UTENTE, missione_id: m.id, completata: false, progresso: 0, data_svolgimento: null };
        d.svolge.push(sv);
      }
      sv.progresso = Math.min(m.quantita_obiettivo, sv.progresso + uccisioni);
      if (sv.progresso >= m.quantita_obiettivo && !sv.completata) {
        sv.completata = true;
        sv.data_svolgimento = now();
        completata = true;
        xp = m.premio_xp;
        premioMonete = m.premio_monete;
        g.monete += premioMonete;
        premioOggetti = d.offre.filter((o) => o.missione_id === m.id).map((o) => o.oggetto_id);
      }
    }
  }

  g.esperienza += xp;
  g.livello = livelloDa(g.esperienza);

  /* roster dei nemici affrontati: AFFRONTA (partita 1:N nemico) */
  const cap = inventario().capacita;
  for (const nid of new Set(nemiciIds)) {
    const tipo = d.nemico.find((n) => n.id === Number(nid));
    if (!tipo) continue;
    d.nemico.push({ ...tipo, id: nextId(d.nemico), partita_id: partitaId });
  }

  /* premio in oggetti: entrano nell'inventario se c'è spazio */
  const premi = [];
  for (const oid of premioOggetti) {
    const liberi = d.oggetto.filter((o) => o.inventario_id === UTENTE).length;
    const o = d.oggetto.find((x) => x.id === oid);
    if (!o) continue;
    if (liberi < cap) {
      o.inventario_id = UTENTE;
      premi.push({ ...o, assegnato: true });
    } else {
      premi.push({ ...o, assegnato: false });
    }
  }

  salva();
  return {
    monete,
    premioMonete,
    xp,
    completata,
    livello: g.livello,
    moneteTotali: g.monete,
    premi,
    statistiche: { ...s }
  };
}

export async function compraOggetto(oggettoId) {
  const d = carica();
  const g = giocatore();
  const inv = inventario();
  const o = d.oggetto.find((x) => x.id === Number(oggettoId));
  if (!o) throw new Error("Oggetto inesistente.");
  if (o.inventario_id) throw new Error("Oggetto già venduto.");
  if (g.monete < o.valore) throw new Error("Monete insufficienti.");
  const occupati = d.oggetto.filter((x) => x.inventario_id === UTENTE).length;
  if (occupati >= inv.capacita) throw new Error(`Inventario pieno (${inv.capacita} slot).`);

  g.monete -= o.valore;
  const acq = { id: nextId(d.acquisto), giocatore_id: UTENTE, negozio_id: o.negozio_id, data_acquisto: now().slice(0, 10), ora_acquisto: now().slice(11, 19) };
  d.acquisto.push(acq);
  d.associa.push({ acquisto_id: acq.id, oggetto_id: o.id, quantita: 1, prezzo_unitario: o.valore });
  o.inventario_id = UTENTE;
  salva();
  return { acquistoId: acq.id, monete: g.monete };
}

export async function reset() {
  localStorage.removeItem(KEY);
  db = null;
  carica();
  return true;
}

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
  d.oggetto = d.oggetto.map((o) => ({ ...o, catalogo_id: null, inventario_id: null }));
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
  aggiornaCatalogo(db);
  for (const g of db.giocatore) if (!g.colore) g.colore = "#38bdf8";
  return db;
}

/** Completa i dati di un vecchio salvataggio locale (limiti giornalieri). */
function aggiornaCatalogo(d) {
  for (const o of d.oggetto || []) {
    if (o.catalogo_id === undefined) o.catalogo_id = null;
    if (o.catalogo_id === null && o.acquisti_max_giorno == null) {
      const base = SEED.oggetto.find((s) => s.nome === o.nome);
      o.acquisti_max_giorno = base?.acquisti_max_giorno ?? 1;
    }
  }
}

const oggi = () => new Date().toISOString().slice(0, 10);

/** Acquisti già fatti oggi per un prodotto di catalogo. */
function compratiOggi(d, catalogoId) {
  const acquistiOggi = new Set(
    d.acquisto
      .filter((a) => a.giocatore_id === UTENTE && String(a.data_acquisto).slice(0, 10) === oggi())
      .map((a) => a.id)
  );
  return d.associa
    .filter((a) => acquistiOggi.has(a.acquisto_id) && Number(a.oggetto_id) === Number(catalogoId))
    .reduce((s, a) => s + (Number(a.quantita) || 1), 0);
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
      colore: "#38bdf8",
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
    .filter((o) => o.catalogo_id == null && o.negozio_id != null && o.inventario_id == null)
    .map((o) => {
      const max = Math.max(1, Number(o.acquisti_max_giorno ?? 1));
      const comprati = compratiOggi(d, o.id);
      return {
        ...o,
        negozio: d.negozio.find((n) => n.id === o.negozio_id) || null,
        acquisti_max_giorno: max,
        comprati_oggi: comprati,
        rimasti: Math.max(0, max - comprati)
      };
    })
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

  /* premio in oggetti: una copia entra nell'inventario se c'è spazio */
  const premi = [];
  for (const oid of premioOggetti) {
    const liberi = d.oggetto.filter((o) => o.inventario_id === UTENTE).length;
    const o = d.oggetto.find((x) => x.id === oid);
    if (!o) continue;
    if (liberi < cap) {
      const copia = {
        id: nextId(d.oggetto),
        catalogo_id: o.catalogo_id ?? o.id,
        inventario_id: UTENTE,
        negozio_id: o.negozio_id,
        nome: o.nome,
        descrizione: o.descrizione,
        rarita: o.rarita,
        valore: o.valore,
        icona: o.icona,
        acquisti_max_giorno: 1
      };
      d.oggetto.push(copia);
      premi.push({ ...copia, assegnato: true });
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
  if (!o || o.catalogo_id != null) throw new Error("Oggetto inesistente.");
  if (o.inventario_id) throw new Error("Oggetto già venduto.");

  const max = Math.max(1, Number(o.acquisti_max_giorno ?? 1));
  const comprati = compratiOggi(d, o.id);
  if (comprati >= max) throw new Error(`Limite giornaliero raggiunto (${max}). Torna domani.`);

  if (g.monete < o.valore) throw new Error("Monete insufficienti.");
  const occupati = d.oggetto.filter((x) => x.inventario_id === UTENTE).length;
  if (occupati >= inv.capacita) throw new Error(`Inventario pieno (${inv.capacita} slot).`);

  g.monete -= o.valore;
  const acq = { id: nextId(d.acquisto), giocatore_id: UTENTE, negozio_id: o.negozio_id, data_acquisto: now().slice(0, 10), ora_acquisto: now().slice(11, 19) };
  d.acquisto.push(acq);
  d.associa.push({ acquisto_id: acq.id, oggetto_id: o.id, quantita: 1, prezzo_unitario: o.valore });

  /* copia posseduta: la riga di catalogo resta in vendita */
  const copia = {
    id: nextId(d.oggetto),
    catalogo_id: o.id,
    inventario_id: UTENTE,
    negozio_id: o.negozio_id,
    nome: o.nome,
    descrizione: o.descrizione,
    rarita: o.rarita,
    valore: o.valore,
    icona: o.icona,
    acquisti_max_giorno: 1
  };
  d.oggetto.push(copia);
  salva();
  return { acquistoId: acq.id, monete: g.monete };
}

/* Consuma un oggetto dell'inventario: esce dall'inventario e non torna in vendita. */
export async function usaOggetto(oggettoId) {
  const d = carica();
  const o = d.oggetto.find((x) => x.id === Number(oggettoId));
  if (!o) throw new Error("Oggetto inesistente.");
  if (o.inventario_id !== UTENTE) throw new Error("Oggetto non presente in inventario.");
  o.inventario_id = null;
  o.negozio_id = null;
  salva();
  return { id: o.id, nome: o.nome };
}

/* Vende un oggetto dell'inventario: esce dall'inventario e il valore torna in monete. */
export async function vendiOggetto(oggettoId) {
  const d = carica();
  const g = giocatore();
  const o = d.oggetto.find((x) => x.id === Number(oggettoId));
  if (!o) throw new Error("Oggetto inesistente.");
  if (o.inventario_id !== UTENTE) throw new Error("Oggetto non presente in inventario.");
  const prezzo = Number(o.valore) || 0;
  o.inventario_id = null;
  o.negozio_id = null;
  g.monete += prezzo;
  salva();
  return { id: o.id, nome: o.nome, valore: prezzo, monete: g.monete };
}

/* ---------------- gilde ---------------- */

const CODICI = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function codiceInvito() {
  const p = (n) => Array.from({ length: n }, () => CODICI[Math.floor(Math.random() * CODICI.length)]).join("");
  return `${p(4)}-${p(3)}`;
}

export async function creaGilda(nome) {
  const d = carica();
  const g = giocatore();
  const n = String(nome || "").trim();
  if (n.length < 3) throw new Error("Nome della gilda troppo corto (minimo 3 caratteri)");
  if (n.length > 40) throw new Error("Nome della gilda troppo lungo (massimo 40 caratteri)");
  if (g.gruppo_id) throw new Error("Sei già in una gilda: esci prima di crearne una nuova");

  let codice = codiceInvito();
  while (d.gruppo.some((x) => x.codice_invito === codice)) codice = codiceInvito();

  const nuova = { id: nextId(d.gruppo), nome: n, codice_invito: codice, membri_max: 8, data_creazione: now() };
  d.gruppo.push(nuova);
  g.gruppo_id = nuova.id;
  salva();
  return { id: nuova.id, nome: nuova.nome, codice_invito: nuova.codice_invito, membri_max: nuova.membri_max };
}

export async function entraInGilda(codice) {
  const d = carica();
  const g = giocatore();
  const c = String(codice || "").trim().toUpperCase();
  if (!c) throw new Error("Inserisci il codice invito");
  const gruppo = d.gruppo.find((x) => x.codice_invito === c);
  if (!gruppo) throw new Error("Codice invito non valido");
  if (g.gruppo_id === gruppo.id) throw new Error("Fai già parte di questa gilda");
  g.gruppo_id = gruppo.id;
  salva();
  return { id: gruppo.id, nome: gruppo.nome, codice_invito: gruppo.codice_invito, membri_max: gruppo.membri_max };
}

export async function esciDaGilda() {
  const d = carica();
  const g = giocatore();
  if (!g.gruppo_id) return false;
  const vecchio = g.gruppo_id;
  g.gruppo_id = null;
  /* nella demo l'utente è l'unico membro possibile: la gilda si cancella */
  if (vecchio !== 1) d.gruppo = d.gruppo.filter((x) => x.id !== vecchio);
  salva();
  return true;
}

export async function membriGilda() {
  const d = carica();
  const g = giocatore();
  if (!g.gruppo_id) return [];
  const s = statistiche();
  return [{
    id: g.id,
    username: g.username,
    colore: g.colore,
    livello: g.livello,
    esperienza: g.esperienza,
    uccisioni_totali: s.uccisioni_totali,
    ondata_record: s.ondata_record
  }];
}

export async function classificaGilde() {
  const d = carica();
  const g = giocatore();
  const s = statistiche();
  const lista = d.gruppo.map((gr) => {
    const mia = gr.id === g.gruppo_id;
    return {
      id: gr.id,
      nome: gr.nome,
      membri: mia ? 1 : 0,
      uccisioni: mia ? s.uccisioni_totali : 0,
      ondata_record: mia ? s.ondata_record : 0,
      punti: mia ? s.punti_totali : 0
    };
  });
  return lista.sort((a, b) => b.punti - a.punti || b.uccisioni - a.uccisioni || a.nome.localeCompare(b.nome));
}

/* Nella demo la partita di gilda è la partita locale: il realtime passa da
   BroadcastChannel tra due schede dello stesso browser. */
export async function avviaPartitaGilda(mappaId) {
  const d = carica();
  const g = giocatore();
  if (!g.gruppo_id) throw new Error("Entra in una gilda per giocare in gruppo");

  const aperta = d.partita
    .filter((p) => p.gruppo_id === g.gruppo_id && p.mappa_id === Number(mappaId) && p.aperta !== false)
    .sort((a, b) => b.id - a.id)[0];
  if (aperta) return aperta.id;

  const id = await avviaPartita(mappaId);
  const p = d.partita.find((x) => x.id === id);
  if (p) p.aperta = true;
  salva();
  return id;
}

/* ---------------- personalizzazione ---------------- */
export async function impostaColore(colore) {
  const c = String(colore || "").toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(c)) throw new Error("Colore non valido: usa il formato #rrggbb");
  const g = giocatore();
  g.colore = c;
  salva();
  return c;
}

export async function reset() {
  localStorage.removeItem(KEY);
  db = null;
  carica();
  return true;
}

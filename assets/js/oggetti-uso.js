/*
 * Effetti degli oggetti usabili durante la partita.
 *
 * La chiave è il nome dell'oggetto nel catalogo (tabella OGGETTO, uguale in
 * db/seed.sql e assets/js/seed.js).
 *   consumabile: true  → sta nella barra in partita; quando lo usi esce
 *                        dall'inventario (RPC usa_oggetto)
 *   consumabile: false → arma o armatura: si equipaggia nel pannello di avvio
 *                        della partita, non compare nella barra
 *
 * Un oggetto non elencato qui (aggiunto in futuro al catalogo) cura 15 vita
 * ed è consumabile: meglio un effetto generico che un oggetto inutilizzabile.
 */
export const EFFETTI = {
  /* ---------- armi: restano equipaggiate ---------- */
  "Lama al Plasma": {
    tipo: "danno",
    valore: 8,
    consumabile: false,
    usa: "Danno +8 per tutta la partita"
  },
  "Fucile a Impulsi": {
    tipo: "cadenza",
    valore: 0.35,
    consumabile: false,
    usa: "Cadenza di fuoco +35% per tutta la partita"
  },
  "Scudo Cinetico": {
    tipo: "scudo",
    valore: 60,
    consumabile: true,
    usa: "Scudo di 60 punti che assorbe i colpi"
  },
  "Rivoltella a Cog": {
    tipo: "cadenza",
    valore: 0.2,
    consumabile: false,
    usa: "Cadenza di fuoco +20% per tutta la partita"
  },
  "Martello Termico": {
    tipo: "danno",
    valore: 12,
    consumabile: false,
    usa: "Danno +12 per tutta la partita"
  },
  "Pistola a Rotaia": {
    tipo: "danno",
    valore: 16,
    consumabile: false,
    usa: "Danno +16 per tutta la partita"
  },
  "Mitragliatrice Veleno": {
    tipo: "cadenza",
    valore: 0.5,
    consumabile: false,
    usa: "Cadenza di fuoco +50% per tutta la partita"
  },
  "Lanciafiamme Corto": {
    tipo: "danno",
    valore: 14,
    consumabile: false,
    usa: "Danno +14 per tutta la partita"
  },
  "Frullatore di Rottami": {
    tipo: "danno",
    valore: 4,
    consumabile: false,
    usa: "Danno +4 per tutta la partita"
  },
  "Sciabola Elettrica": {
    tipo: "danno",
    valore: 10,
    consumabile: false,
    usa: "Danno +10 per tutta la partita"
  },
  "Cannone a Frammentazione": {
    tipo: "danno",
    valore: 22,
    consumabile: false,
    usa: "Danno +22 per tutta la partita"
  },
  "Torretta Automatica": {
    tipo: "cadenza",
    valore: 0.6,
    consumabile: false,
    usa: "Cadenza di fuoco +60% per tutta la partita"
  },

  /* ---------- armature: restano equipaggiate ---------- */
  "Armatura Neon Rider": {
    tipo: "velocita",
    valore: 0.15,
    consumabile: false,
    usa: "Velocità +15% per tutta la partita"
  },
  "Armatura Ghost Protocol": {
    tipo: "rallenta",
    valore: 0.2,
    consumabile: false,
    usa: "Nemici rallentati del 20% per tutta la partita"
  },
  "Armatura Corazza di Ruggine": {
    tipo: "scudo",
    valore: 50,
    consumabile: false,
    usa: "Scudo di 50 punti, una volta per partita"
  },
  "Armatura Titano": {
    tipo: "scudo",
    valore: 90,
    consumabile: false,
    usa: "Scudo di 90 punti, una volta per partita"
  },
  "Armatura Scorpion": {
    tipo: "velocita",
    valore: 0.25,
    consumabile: false,
    usa: "Velocità +25% per tutta la partita"
  },
  "Armatura Vetro Liquido": {
    tipo: "rallenta",
    valore: 0.25,
    consumabile: false,
    usa: "Nemici rallentati del 25% per tutta la partita"
  },
  "Armatura Spettro": {
    tipo: "velocita",
    valore: 0.3,
    consumabile: false,
    usa: "Velocità +30% per tutta la partita"
  },
  "Armatura Nebbia": {
    tipo: "rallenta",
    valore: 0.3,
    consumabile: false,
    usa: "Nemici rallentati del 30% per tutta la partita"
  },
  "Armatura Cobalto": {
    tipo: "scudo",
    valore: 45,
    consumabile: false,
    usa: "Scudo di 45 punti, una volta per partita"
  },
  "Armatura Rinforzata MK2": {
    tipo: "scudo",
    valore: 120,
    consumabile: false,
    usa: "Scudo di 120 punti, una volta per partita"
  },

  /* ---------- consumabili ---------- */
  Medikit: {
    tipo: "cura",
    valore: 40,
    consumabile: true,
    usa: "Recupera 40 punti vita"
  },
  "Granata EMP": {
    tipo: "emp",
    valore: 45,
    consumabile: true,
    usa: "45 danni e stordisce i nemici vicini"
  },
  Overclock: {
    tipo: "cadenza_temp",
    valore: 10,
    consumabile: true,
    usa: "Cadenza raddoppiata per 10 secondi"
  },
  "Drone Ricognitore": {
    tipo: "drone",
    valore: 12,
    consumabile: true,
    usa: "Evidenzia tutti i nemici per 12 secondi"
  },
  "Nucleo Energetico": {
    tipo: "nucleo",
    valore: 0,
    consumabile: true,
    usa: "Vita al massimo, scudo di 60 e +25% danno"
  },
  "Benda Rapida": {
    tipo: "cura",
    valore: 25,
    consumabile: true,
    usa: "Recupera 25 punti vita"
  },
  "Siero Rigenerante": {
    tipo: "cura",
    valore: 75,
    consumabile: true,
    usa: "Recupera 75 punti vita"
  },
  "Kit del Veterano": {
    tipo: "cura",
    valore: 100,
    consumabile: true,
    usa: "Recupera 100 punti vita"
  },
  "Granata a Frammentazione": {
    tipo: "emp",
    valore: 45,
    consumabile: true,
    usa: "45 danni e stordisce i nemici vicini"
  },
  "Impulso EMP Minore": {
    tipo: "emp",
    valore: 45,
    consumabile: true,
    usa: "45 danni e stordisce i nemici vicini"
  },
  "Radar Tascabile": {
    tipo: "drone",
    valore: 8,
    consumabile: true,
    usa: "Evidenzia tutti i nemici per 8 secondi"
  },
  "Stimolante Furia": {
    tipo: "cadenza_temp",
    valore: 12,
    consumabile: true,
    usa: "Cadenza raddoppiata per 12 secondi"
  },
  Surriscaldamento: {
    tipo: "cadenza_temp",
    valore: 8,
    consumabile: true,
    usa: "Cadenza raddoppiata per 8 secondi"
  },
  "Bomba Incendiaria": {
    tipo: "emp",
    valore: 45,
    consumabile: true,
    usa: "45 danni e stordisce i nemici vicini"
  },
  "Pronto Soccorso da Campo": {
    tipo: "cura",
    valore: 60,
    consumabile: true,
    usa: "Recupera 60 punti vita"
  },
  "Maschera Antigas": {
    tipo: "scudo",
    valore: 30,
    consumabile: true,
    usa: "Scudo di 30 punti che assorbe i colpi"
  },
  "Nucleo Deteriorato": {
    tipo: "nucleo",
    valore: 0,
    consumabile: true,
    usa: "Vita al massimo, scudo di 60 e +25% danno"
  }
};

const GENERICO = {
  tipo: "cura",
  valore: 15,
  consumabile: true,
  usa: "Recupera 15 punti vita"
};

/** Effetto dell'oggetto, cercato per nome; generico se non è in elenco. */
export function effetto(oggetto) {
  const nome = String(oggetto?.nome || "").trim().toLowerCase();
  for (const [chiave, eff] of Object.entries(EFFETTI)) {
    if (chiave.toLowerCase() === nome) return eff;
  }
  return GENERICO;
}

/**
 * Categoria dell'oggetto:
 *   "consumabile" → va nella barra in partita
 *   "arma"        → si equipaggia prima della partita
 *   "armatura"    → si equipaggia prima della partita
 */
export function categoria(oggetto) {
  const eff = effetto(oggetto);
  if (eff.consumabile) return "consumabile";
  return eff.tipo === "danno" || eff.tipo === "cadenza" ? "arma" : "armatura";
}

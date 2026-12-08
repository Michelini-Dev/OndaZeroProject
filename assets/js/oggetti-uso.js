/*
 * Effetti degli oggetti usabili durante la partita.
 *
 * La chiave è il nome dell'oggetto nel catalogo (tabella OGGETTO, uguale in
 * db/seed.sql e assets/js/seed.js).
 *   consumabile: true  → l'oggetto esce dall'inventario quando lo usi (RPC
 *                        usa_oggetto: non torna né in inventario né in vendita)
 *   consumabile: false → si equipaggia per la partita e resta nell'inventario
 *
 * Un oggetto non elencato qui (aggiunto in futuro al catalogo) cura 15 vita
 * ed è consumabile: meglio un effetto generico che un oggetto inutilizzabile.
 */
export const EFFETTI = {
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
  "Skin Neon Rider": {
    tipo: "velocita",
    valore: 0.15,
    consumabile: false,
    usa: "Velocità +15% per tutta la partita"
  },
  "Skin Ghost Protocol": {
    tipo: "rallenta",
    valore: 0.2,
    consumabile: false,
    usa: "Nemici rallentati del 20% per tutta la partita"
  },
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

/*
 * Arena condivisa di gilda — sincronizzazione tra giocatori.
 *
 * Come funziona:
 *  - ogni giocatore apre un canale condiviso (Supabase Realtime in modalità
 *    live, BroadcastChannel in modalità demo) e invia la propria posizione;
 *  - il client con l'id più "basso" tra quelli presenti è l'HOST: simula le
 *    ondate e manda la lista dei nemici agli altri;
 *  - i client ospiti mostrano i nemici ricevuti, mandano all'host i danni dei
 *    propri colpi e ricevono l'attribuzione delle uccisioni;
 *  - ogni colpo sparato viene annunciato agli altri: così vedono i proiettili
 *    dei compagni (solo disegno, il danno lo calcola chi lo applica);
 *  - il bonus di fine ondata lo manda l'host, così è uguale per tutti;
 *  - se l'host sparisce per più di qualche secondo, il client successivo
 *    prende il ruolo in modo automatico.
 *
 * Non ci sono scritture sul database: il traffico è effimero (broadcast).
 */
const STATO_MS = 120; // intervallo del giro di posizioni
const ASSENTE_MS = 6000; // dopo quanto un giocatore è considerato uscito
const HOST_TIMEOUT_MS = 3000; // senza nemici dall'host, si può prendere il ruolo
const AVVIO_MS = 1200; // attesa prima di dichiararsi host a inizio partita

const ora = () => performance.now();

export async function connetti({ partitaId, io, live }) {
  /* In modalità demo più schede condividono lo stesso utente: serve un id per
     scheda, così due finestre dello stesso browser si vedono tra loro. */
  const mioId = live ? String(io.id) : `${io.id}-${Math.random().toString(36).slice(2, 7)}`;
  const canale = `ondazero-partita-${partitaId}`;

  const altri = new Map(); // id -> { id, nome, colore, ..., visto }
  const ascoltatori = new Map(); // evento -> Set(callback)
  let ultimiNemici = 0; // quando ho ricevuto nemici da un altro host
  let inizio = ora();
  let chiuso = false;
  let invia = () => {};

  const emetti = (evento, dato) => {
    const set = ascoltatori.get(evento);
    if (set) for (const cb of set) cb(dato);
  };

  function ricevi(m) {
    if (!m || !m.t || m.da === mioId) return;
    const adesso = ora();

    if (m.t === "stato") {
      const nuovo = !altri.has(m.da);
      altri.set(m.da, {
        id: m.da,
        nome: m.nome || "Compagno",
        colore: m.colore || "#38bdf8",
        x: Number(m.x) || 0,
        y: Number(m.y) || 0,
        aim: Number(m.aim) || 0,
        hp: Number(m.hp) || 0,
        maxHp: Number(m.maxHp) || 100,
        uccisioni: Number(m.uccisioni) || 0,
        visto: adesso
      });
      emetti("stato", altri.get(m.da));
      if (nuovo) emetti("entra", altri.get(m.da));
      /* un nuovo arrivato ha bisogno di sapere dov'è l'host: rispondo subito */
      if (nuovo) invia({ t: "ciao-ack", da: mioId });
      return;
    }

    if (m.t === "ciao-ack") {
      if (altri.has(m.da) && statoPerAck && statoPerAck.x != null) {
        invia({ t: "stato", da: mioId, ...statoPerAck });
      }
      return;
    }

    if (m.t === "nemici") {
      ultimiNemici = adesso;
      emetti("nemici", m);
      return;
    }

    if (m.t === "sparo") {
      emetti("sparo", m);
      return;
    }

    if (m.t === "colpo") {
      emetti("colpo", m);
      return;
    }

    if (m.t === "uccisione") {
      emetti("uccisione", m);
      return;
    }

    /* bonus di fine ondata deciso dall'host */
    if (m.t === "bonus") {
      emetti("bonus", m);
      return;
    }

    if (m.t === "ciao") {
      if (altri.delete(m.da)) emetti("esce", m);
    }
  }

  let statoPerAck = null;
  let chiudiCanale = () => {};

  if (live) {
    const { client } = await import("./store-live.js");
    const c = await client();
    const ch = c.channel(canale, { config: { broadcast: { self: false } } });
    ch.on("broadcast", { event: "msg" }, ({ payload }) => ricevi(payload));
    await ch.subscribe();
    invia = (m) => {
      ch.send({ type: "broadcast", event: "msg", payload: m }).catch(() => {});
    };
    chiudiCanale = () => c.removeChannel(ch);
  } else {
    const bc = new BroadcastChannel(canale);
    bc.onmessage = (e) => ricevi(e.data);
    invia = (m) => bc.postMessage(m);
    chiudiCanale = () => bc.close();
  }

  const pulizia = setInterval(() => {
    const adesso = ora();
    for (const [id, a] of altri) {
      if (adesso - a.visto > ASSENTE_MS) {
        altri.delete(id);
        emetti("esce", a);
      }
    }
  }, 1000);

  function sonoHost() {
    const adesso = ora();
    if (adesso - inizio < AVVIO_MS) return false;
    if (ultimiNemici && adesso - ultimiNemici < HOST_TIMEOUT_MS) return false;
    for (const [id, a] of altri) {
      if (adesso - a.visto < ASSENTE_MS && id < mioId) return false;
    }
    return true;
  }

  return {
    mioId,
    sonoHost,
    get altri() {
      const adesso = ora();
      return [...altri.values()].filter((a) => adesso - a.visto < ASSENTE_MS);
    },
    su(evento, cb) {
      if (!ascoltatori.has(evento)) ascoltatori.set(evento, new Set());
      ascoltatori.get(evento).add(cb);
      return () => ascoltatori.get(evento)?.delete(cb);
    },
    mandaStato(stato) {
      statoPerAck = stato;
      invia({ t: "stato", da: mioId, ...stato });
    },
    mandaNemici(lista, ondata, uccisioni) {
      invia({ t: "nemici", da: mioId, ondata, uccisioni, lista });
    },
    mandaSparo(dati) {
      invia({ t: "sparo", da: mioId, ...dati });
    },
    mandaColpo(chiave, danno) {
      invia({ t: "colpo", da: mioId, chiave, danno });
    },
    mandaUccisione(chiave, uid, punti) {
      invia({ t: "uccisione", da: mioId, chiave, uid, punti });
    },
    mandaBonus(monete, ondata) {
      invia({ t: "bonus", da: mioId, monete, ondata });
    },
    esci() {
      if (chiuso) return;
      chiuso = true;
      invia({ t: "ciao", da: mioId });
      clearInterval(pulizia);
      setTimeout(() => chiudiCanale(), 120);
    }
  };
}

export { STATO_MS };

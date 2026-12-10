/*
 * Onda Zero — arena survival.
 * I parametri dei nemici (vita, danno, velocità, punti) arrivano dalla tabella
 * NEMICO; mappa, missione e statistiche dagli altri dati del database.
 */
import { db, live } from "./store.js";
import { toast, num, durata, esc } from "./ui.js";
import { effetto, categoria } from "./oggetti-uso.js";
import { stileMappa, disegnaSfondo } from "./mappe-stile.js";

const canvas = document.getElementById("arena");
const ctx = canvas.getContext("2d", { alpha: false });

const V = { w: 0, h: 0 };

const UI = {
  ondata: document.getElementById("h-ondata"),
  uccisi: document.getElementById("h-uccisi"),
  monete: document.getElementById("h-monete"),
  tempo: document.getElementById("h-tempo"),
  hpNum: document.getElementById("hp-num"),
  hpBar: document.getElementById("hp-bar"),
  objective: document.getElementById("objective"),
  objTitle: document.getElementById("obj-title"),
  objBar: document.getElementById("obj-bar"),
  ovStart: document.getElementById("ovvio-start"),
  ovPausa: document.getElementById("ovvio-pausa"),
  ovFine: document.getElementById("ovvio-fine"),
  selMappa: document.getElementById("sel-mappa"),
  selArma: document.getElementById("sel-arma"),
  selArmatura: document.getElementById("sel-armatura"),
  startSub: document.getElementById("start-sub"),
  fineTitolo: document.getElementById("fine-titolo"),
  fineSub: document.getElementById("fine-sub"),
  fineEyebrow: document.getElementById("fine-eyebrow"),
  recap: document.getElementById("recap"),
  finePremi: document.getElementById("fine-premi"),
  buffs: document.getElementById("buffs"),
  oggettiBarra: document.getElementById("oggetti-barra"),
  oggettiLista: document.getElementById("oggetti-lista"),
  mapTag: document.getElementById("map-tag"),
  mapNome: document.getElementById("map-nome"),
  mapInfo: document.getElementById("map-info"),
  gildaBox: document.getElementById("gilda-box"),
  chkGilda: document.getElementById("chk-gilda"),
  gildaSub: document.getElementById("gilda-sub")
};

const COLORI = {
  base: "#4ade80",
  veloce: "#facc15",
  tank: "#38bdf8",
  bruto: "#a78bfa",
  boss: "#ff5d5d"
};
const RAGGI = { base: 15, veloce: 12, tank: 20, bruto: 22, boss: 34 };

/* Difficoltà: le statistiche del catalogo valgono il 50% in più e ogni
   compagno collegato aggiunge nemici e vita (non danno: gli ospiti devono
   prendere gli stessi danni dell'host). */
const DIFFICOLTA = 1.5;
const BONUS_ONDATA = 5;
const CURA_ONDATA = 10;
/* Tetto ai nemici VIVI nell'arena: l'ondata può chiederne molti di più, che
   entrano uno alla volta quando gli altri muoiono. */
const MAX_VIVI = 38;
const fattoreGiocatori = (n) => 1 + Math.max(0, n - 1) * 0.5;
const vitaConGiocatori = (n) => 1 + Math.max(0, n - 1) * 0.4;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;

/* ------------------------------------------------------------------ */
/* dati                                                                */
/* ------------------------------------------------------------------ */
let sessione = null;
try {
  sessione = await db.sessione();
} catch (err) {
  console.error("[arena] sessione non leggibile:", err);
}

if (!sessione) {
  location.replace("./accedi.html");
} else {
  const parametri = new URLSearchParams(location.search);
  const missioneId = parametri.get("missione") ? Number(parametri.get("missione")) : null;

  /* Le mappe sono indispensabili per partire: se la lettura fallisce una
     volta (rete instabile) si riprova, e l'errore resta visibile nel pannello. */
  let mappe = [];
  let catalogo = [];
  let missione = null;
  let erroreMappe = null;
  let infoMappe = "";

  for (let tentativo = 0; tentativo < 2 && !mappe.length; tentativo++) {
    try {
      mappe = (await db.mappe()) || [];
      erroreMappe = null;
    } catch (err) {
      erroreMappe = err;
      if (tentativo === 0) await new Promise((r) => setTimeout(r, 700));
    }
  }

  try {
    catalogo = (await db.nemici()) || [];
  } catch (err) {
    toast(err.message || "Nemici non disponibili", "error");
  }

  if (missioneId) {
    try {
      missione = await db.missione(missioneId);
    } catch (err) {
      toast(err.message || "Missione non disponibile", "error");
    }
  }

  /* profilo e gilda: la partita di gruppo si attiva solo per chi ha una gilda */
  let profilo = null;
  try {
    profilo = await db.profilo();
  } catch (err) {
    console.warn("[arena] profilo non leggibile:", err.message || err);
  }

  if (profilo?.gruppo) {
    if (UI.gildaBox) UI.gildaBox.hidden = false;
    if (UI.chkGilda) UI.chkGilda.checked = true;
    if (UI.gildaSub) UI.gildaSub.textContent = `Gilda ${profilo.gruppo.nome} · stessa arena per tutti i membri.`;
    db.membriGilda?.()
      .then((membri) => {
        if (UI.gildaSub && membri?.length > 1) {
          UI.gildaSub.textContent = `Gilda ${profilo.gruppo.nome} · ${membri.length} membri`;
        }
      })
      .catch(() => {});
  }

  if (!mappe.length) {
    UI.startSub.textContent = "Le mappe non sono disponibili in questo momento.";
    infoMappe = erroreMappe
      ? "Errore di caricamento: " + (erroreMappe.message || "connessione non riuscita")
      : "Nessuna mappa trovata.";
    if (UI.mapInfo) UI.mapInfo.textContent = infoMappe;
    const btn = document.getElementById("btn-inizia");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Mappe non disponibili";
    }
  }

  const mappaIniziale = Number(missione?.mappa_id ?? parametri.get("mappa") ?? mappe[0]?.id ?? 0);
  UI.selMappa.innerHTML = mappe
    .map((m) => `<option value="${m.id}" ${m.id === mappaIniziale ? "selected" : ""}>${esc(m.nome || "Mappa " + m.id)}</option>`)
    .join("");
  UI.selMappa.disabled = !mappe.length;

  if (missione) {
    UI.startSub.innerHTML = `Missione <b>${missione.titolo}</b> · obiettivo ${num(missione.quantita_obiettivo)} uccisioni su <b>${missione.mappa?.nome || "mappa libera"}</b>.`;
  }

  /* ---------------------------------------------------------------- */
  /* stato                                                            */
  /* ---------------------------------------------------------------- */
  const S = {
    running: false,
    paused: false,
    over: false,
    salvato: false,
    t: 0,
    last: 0,
    hudT: 0,
    partitaId: null,
    mappaId: mappaIniziale,
    stile: null,
    world: { w: 2600, h: 1600 },
    cam: { x: 0, y: 0 },
    shake: 0,
    player: {
      x: 0, y: 0, r: 16, hp: 100, maxHp: 100,
      speed: 255, fireCd: 0, fireRate: 0.16, damage: 12,
      range: 660, aim: 0, flash: 0, invuln: 0
    },
    bullets: [],
    enemies: [],
    particles: [],
    wave: 0,
    riposo: 1.8,
    queue: [],
    spawnCd: 0,
    kills: 0,
    points: 0,
    coins: 0,
    nemiciAffrontati: new Set(),
    oggetti: [],
    colore: "#38bdf8",
    /* arma e armatura scelte nel pannello di avvio */
    equipaggiati: [],
    inUso: new Set(),
    netT: 0,
    ondataRemota: 1,
    eroHost: false,
    buffs: { danno: 0, dannoMul: 1, cadenzaMul: 1, cadenzaT: 0, velMul: 1, scudo: 0, droneT: 0, slowMul: 1 }
  };

  /* Arena di gilda: `rete` è null in partita singola. */
  let rete = null;
  let prossimaChiave = 1;
  /* giocatori collegati all'arena: più sono, più la partita è difficile */
  const contaGiocatori = () => (rete ? 1 + rete.altri.length : 1);
  const coppia = () => Boolean(rete);
  const sonoHost = () => !rete || rete.sonoHost();
  const ondataAttuale = () => Math.max(1, coppia() && !sonoHost() ? S.ondataRemota : S.wave);

  const keys = new Set();
  const stick = { active: false, ox: 0, oy: 0, dx: 0, dy: 0 };

  /* ---------------------------------------------------------------- */
  /* setup canvas                                                     */
  /* ---------------------------------------------------------------- */
  function ridimensiona() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    V.w = canvas.clientWidth || window.innerWidth;
    V.h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(V.w * dpr);
    canvas.height = Math.round(V.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", ridimensiona);
  ridimensiona();

  /* ---------------------------------------------------------------- */
  /* ciclo di gioco                                                   */
  /* ---------------------------------------------------------------- */
  /* nome e colore della mappa nell'HUD e nel pannello di avvio */
  function aggiornaTagMappa() {
    const mappa = mappe.find((m) => Number(m.id) === Number(S.mappaId)) || mappe[0];
    S.stile = stileMappa(mappa);
    if (UI.mapTag) {
      UI.mapTag.hidden = false;
      UI.mapTag.style.setProperty("--mappa", S.stile.accento);
    }
    if (UI.mapNome) UI.mapNome.textContent = mappa?.nome || "";
    if (UI.mapInfo) UI.mapInfo.textContent = mappe.length ? (mappa?.descrizione || "") : infoMappe;
    document.documentElement.style.setProperty("--mappa", S.stile.accento);
  }

  function nuovoStato() {
    const mappa = mappe.find((m) => Number(m.id) === Number(S.mappaId)) || mappe[0];
    S.world = { w: Number(mappa?.larghezza) || 2600, h: Number(mappa?.lunghezza) || 1600 };
    S.player.x = S.world.w / 2;
    S.player.y = S.world.h / 2;
    S.player.hp = S.player.maxHp;
    S.player.fireCd = 0;
    S.player.flash = 0;
    S.bullets = [];
    S.enemies = [];
    S.particles = [];
    S.wave = 0;
    S.riposo = 1.8;
    S.queue = [];
    S.spawnCd = 0;
    S.kills = 0;
    S.points = 0;
    S.coins = 0;
    S.t = 0;
    S.shake = 0;
    S.paused = false;
    S.over = false;
    S.salvato = false;
    S.nemiciAffrontati = new Set();
    S.equipaggiati = [];
    S.inUso = new Set();
    S.buffs = { danno: 0, dannoMul: 1, cadenzaMul: 1, cadenzaT: 0, velMul: 1, scudo: 0, droneT: 0, slowMul: 1 };
    S.netT = 0;
    S.ondataRemota = 1;
    S.eroHost = false;
    S.cam.x = clamp(S.player.x - V.w / 2, 0, Math.max(0, S.world.w - V.w));
    S.cam.y = clamp(S.player.y - V.h / 2, 0, Math.max(0, S.world.h - V.h));
    aggiornaTagMappa();
    aggiornaHUD(true);
  }

  /* ---------------------------------------------------------------- */
  /* arena condivisa                                                  */
  /* ---------------------------------------------------------------- */
  /** Bonus di fine ondata: uguale per host e ospiti. */
  function bonusOndata(monete, ondata) {
    S.player.hp = Math.min(S.player.maxHp, S.player.hp + CURA_ONDATA);
    S.coins += monete;
    toast(`Ondata ${ondata} completata · +${monete} monete`, "ok");
  }

  function guadagna(punti) {
    S.kills += 1;
    S.points += punti;
    S.coins += Math.max(1, Math.round(punti / 3));
  }

  /** Aggancia gli eventi del canale di gilda alla partita locale. */
  function collegaRete(conn) {
    conn.su("nemici", (m) => {
      if (conn.sonoHost()) return;
      S.ondataRemota = Number(m.ondata) || 1;
      const visti = new Set();
      const nuovi = [];
      for (const riga of m.lista || []) {
        const [chiave, x, y, hp, maxHp, tipo, raggio] = riga;
        /* id nel catalogo: serve per la missione (nemici affrontati) */
        const idCatalogo = Number(riga[7]) || 0;
        visti.add(chiave);
        /* se un giorno prendo io il ruolo di host, non devo riusare queste chiavi */
        if (chiave >= prossimaChiave) prossimaChiave = chiave + 1;
        const noto = S.enemies.find((e) => e.k === chiave);
        if (noto) {
          noto.tx = x;
          noto.ty = y;
          noto.hp = hp;
          noto.maxHp = maxHp;
          continue;
        }
        const tipoNemico = catalogo.find((n) => n.tipo === tipo);
        nuovi.push({
          k: chiave,
          nome: tipoNemico?.nome || tipo,
          tipo,
          x,
          y,
          tx: x,
          ty: y,
          r: raggio || RAGGI[tipo] || 15,
          hp,
          maxHp,
          dmg: Math.round((Number(tipoNemico?.danno) || 5) * DIFFICOLTA),
          /* la velocità serve se questo client prende il ruolo di host */
          speed: Math.round((Number(tipoNemico?.velocita) || 55) * DIFFICOLTA),
          points: Number(tipoNemico?.punti_uccisione) || 10,
          colore: COLORI[tipo] || "#4ade80",
          hitCd: 0,
          wob: Math.random() * 6.28,
          dead: false
        });
        /* la missione conta gli stessi nemici per tutti i giocatori */
        if (idCatalogo) S.nemiciAffrontati.add(idCatalogo);
        else if (tipoNemico?.id) S.nemiciAffrontati.add(Number(tipoNemico.id));
      }
      S.enemies = S.enemies.filter((e) => e.k == null || visti.has(e.k)).concat(nuovi);
    });

    /* L'host applica i danni dei colpi degli altri giocatori. */
    conn.su("colpo", (m) => {
      if (!conn.sonoHost()) return;
      const e = S.enemies.find((x) => x.k === m.chiave);
      if (!e || e.dead) return;
      e.hp -= Number(m.danno) || 0;
      /* chi ha sparato il colpo: serve per attribuire l'uccisione */
      e.tiratore = m.da;
      particelle(e.x, e.y, e.colore, 3, 90);
      if (e.hp <= 0) assegnaUccisione(e, m.da);
    });

    /* Proiettili dei compagni: solo disegno, il danno lo applica chi spara
       in locale oppure l'host per gli ospiti. */
    conn.su("sparo", (m) => {
      const ang = Number(m.ang) || 0;
      S.bullets.push({
        x: Number(m.x) || 0,
        y: Number(m.y) || 0,
        vx: Math.cos(ang) * 880,
        vy: Math.sin(ang) * 880,
        dmg: 0,
        life: 0.85,
        remoto: true,
        colore: m.colore || "#38bdf8"
      });
      if (S.bullets.length > 160) S.bullets.splice(0, S.bullets.length - 160);
    });

    /* L'host attribuisce l'uccisione a chi ha sparato il colpo finale. */
    conn.su("uccisione", (m) => {
      if (m.uid !== conn.mioId) return;
      guadagna(Number(m.punti) || 10);
      particelle(S.player.x, S.player.y, "#22e6a1", 8, 150);
    });

    /* L'host decide la fine dell'ondata: il bonus arriva a tutti. */
    conn.su("bonus", (m) => bonusOndata(Number(m.monete) || BONUS_ONDATA, Number(m.ondata) || S.ondataRemota));

    conn.su("entra", (a) => toast(`${a.nome} è entrato nell'arena`, "ok"));
    conn.su("esce", (a) => toast(`${a.nome} ha lasciato l'arena`));
  }

  function sincronizzaRete(dt) {
    if (!rete) return;

    /* Sono appena diventato host (l'host precedente è uscito): continuo
       l'ondata in corso invece di ripartire dalla prima. */
    const hostOra = rete.sonoHost();
    if (hostOra && !S.eroHost) S.wave = Math.max(S.wave, Number(S.ondataRemota) || 0);
    S.eroHost = hostOra;

    S.netT -= dt;
    if (S.netT > 0) return;
    S.netT = 0.12;

    rete.mandaStato({
      nome: profilo?.username || "Pilota",
      colore: S.colore,
      x: Math.round(S.player.x),
      y: Math.round(S.player.y),
      aim: S.player.aim,
      hp: Math.round(S.player.hp),
      maxHp: S.player.maxHp,
      uccisioni: S.kills
    });

    if (rete.sonoHost()) {
      rete.mandaNemici(
        S.enemies
          .filter((e) => !e.dead)
          .map((e) => [e.k, Math.round(e.x), Math.round(e.y), Math.round(e.hp), e.maxHp, e.tipo, e.r, e.id ?? null]),
        S.wave,
        {}
      );
    }
  }

  async function avvia() {
    if (!mappe.length) return;
    S.mappaId = Number(UI.selMappa.value) || S.mappaId;
    try {
      profilo = (await db.profilo()) || profilo;
      S.colore = profilo?.colore || "#38bdf8";
    } catch {
      S.colore = "#38bdf8";
    }
    try {
      S.oggetti = await db.inventarioOggetti();
    } catch (err) {
      S.oggetti = [];
      toast("Inventario non leggibile: " + (err.message || "errore di rete"), "error");
    }
    riempiEquipaggiamento();

    rete?.esci();
    rete = null;
    const conGilda = Boolean(UI.chkGilda?.checked && profilo?.gruppo);

    nuovoStato();
    applicaEquipaggiamento();
    aggiornaHUD(true);
    try {
      S.partitaId = conGilda ? await db.avviaPartitaGilda(S.mappaId) : await db.avviaPartita(S.mappaId);
    } catch (err) {
      S.partitaId = null;
      if (conGilda) toast("Gilda non disponibile: partita in singolo. " + (err.message || ""), "error");
      else toast("Partita non registrata: " + (err.message || "errore di rete"), "error");
    }

    /* partita di gilda: apre il canale condiviso dell'arena */
    if (conGilda && S.partitaId != null) {
      try {
        const { connetti } = await import("./rete.js");
        rete = await connetti({
          partitaId: S.partitaId,
          io: { id: sessione.id, nome: profilo.username, colore: S.colore },
          live
        });
        collegaRete(rete);
        toast(`Arena di gilda · ${profilo.gruppo.nome}`, "ok");
      } catch (err) {
        rete = null;
        toast("Arena condivisa non disponibile: giochi in singolo.", "error");
        console.warn("[arena] rete non disponibile:", err);
      }
    }

    UI.ovStart.classList.add("hidden");
    UI.ovFine.classList.add("hidden");
    UI.ovPausa.classList.add("hidden");
    S.running = true;
    S.last = performance.now();
    UI.oggettiBarra.hidden = false;
    renderOggetti();
    if (missione) {
      UI.objective.hidden = false;
      UI.objTitle.innerHTML = `🎯 ${missione.titolo} · <b>${num(missione.quantita_obiettivo)}</b> uccisioni`;
    }
  }

  function composizione(ondata) {
    /* Ogni creatura del catalogo entra piano piano: più l'ondata sale, più
       nemici costosi (in punti uccisione) possono comparire. */
    const soglia = 12 + ondata * 9;
    const normali = catalogo.filter((n) => n.tipo !== "boss" && Number(n.punti_uccisione) <= soglia);
    const base = catalogo.find((n) => n.tipo === "base") || catalogo[0];
    const pool = normali.length ? normali : [base].filter(Boolean);
    const boss = catalogo.filter((n) => n.tipo === "boss");

    /* Nessun tetto: +3 nemici a ogni ondata (per giocatore collegato). */
    const quanti = Math.round((6 + ondata * 3) * fattoreGiocatori(contaGiocatori()));
    const lista = [];
    for (let i = 0; i < quanti; i++) {
      lista.push(pool[Math.floor(Math.random() * pool.length)]);
    }

    /* Boss ogni 5 ondate: i più forti arrivano solo nelle ondate alte. */
    if (ondata % 5 === 0 && boss.length) {
      const ammessi = boss.filter((n) => Number(n.punti_uccisione) <= soglia * 2);
      const scelta = ammessi.length ? ammessi : [boss[0]];
      lista.push(scelta[Math.floor(Math.random() * scelta.length)]);
    }
    return lista.filter(Boolean);
  }

  function iniziaOndata() {
    S.wave += 1;
    S.queue = composizione(S.wave).slice();
    S.spawnCd = 0;
    aggiornaHUD(true);
  }

  function spawnaNemico(tipo) {
    const scala = DIFFICOLTA * (1 + (S.wave - 1) * 0.14) * vitaConGiocatori(contaGiocatori());
    const hp = Math.max(1, Math.round(Number(tipo.salute) * scala));
    const ang = Math.random() * Math.PI * 2;
    const raggio = 620 + Math.random() * 200;
    const x = clamp(S.player.x + Math.cos(ang) * raggio, 40, S.world.w - 40);
    const y = clamp(S.player.y + Math.sin(ang) * raggio, 40, S.world.h - 40);

    S.enemies.push({
      k: rete ? prossimaChiave++ : null,
      id: tipo.id,
      nome: tipo.nome,
      tipo: tipo.tipo,
      x, y,
      r: RAGGI[tipo.tipo] || 15,
      hp, maxHp: hp,
      dmg: Math.round((Number(tipo.danno) || 5) * DIFFICOLTA),
      speed: Math.round((Number(tipo.velocita) || 55) * DIFFICOLTA),
      points: Number(tipo.punti_uccisione) || 10,
      colore: COLORI[tipo.tipo] || "#4ade80",
      hitCd: 0,
      wob: Math.random() * 6.28,
      dead: false
    });
    S.nemiciAffrontati.add(tipo.id);
  }

  /* I nemici non si sovrappongono: si spingono a vicenda, così l'orda arriva
     compatta invece di sembrare un solo nemico. */
  function separaNemici() {
    /* più giri: le catene di nemici vicini si assestano subito */
    for (let giro = 0; giro < 3; giro++) {
      for (let i = 0; i < S.enemies.length; i++) {
        const a = S.enemies[i];
        for (let j = i + 1; j < S.enemies.length; j++) {
          const b = S.enemies[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          const d2 = dx * dx + dy * dy;
          const dmin = a.r + b.r;
          if (d2 >= dmin * dmin) continue;
          if (d2 < 0.01) {
            /* stessa posizione: li separo a caso */
            a.x -= 1;
            b.x += 1;
            continue;
          }
          const d = Math.sqrt(d2);
          const spinta = (dmin - d) / 2;
          dx /= d;
          dy /= d;
          a.x -= dx * spinta;
          a.y -= dy * spinta;
          b.x += dx * spinta;
          b.y += dy * spinta;
        }
      }
    }
    for (const e of S.enemies) {
      e.x = clamp(e.x, e.r, S.world.w - e.r);
      e.y = clamp(e.y, e.r, S.world.h - e.r);
    }
  }

  function particelle(x, y, colore, quanti, forza = 180) {
    for (let i = 0; i < quanti; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = forza * (0.35 + Math.random());
      S.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.45 + Math.random() * 0.35,
        max: 0.8,
        size: 2 + Math.random() * 3,
        colore
      });
    }
    if (S.particles.length > 420) S.particles.splice(0, S.particles.length - 420);
  }

  function nemicoPiuVicino(raggio) {
    let best = null;
    let bestD = raggio * raggio;
    for (const e of S.enemies) {
      const d = dist2(S.player.x, S.player.y, e.x, e.y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  function spara() {
    const target = nemicoPiuVicino(S.player.range);
    if (!target) return;
    const ang = Math.atan2(target.y - S.player.y, target.x - S.player.x);
    S.player.aim = ang;
    S.player.fireCd = cadenzaAttuale();
    S.player.flash = 0.07;
    const colpo = {
      x: S.player.x + Math.cos(ang) * (S.player.r + 6),
      y: S.player.y + Math.sin(ang) * (S.player.r + 6),
      vx: Math.cos(ang) * 880,
      vy: Math.sin(ang) * 880,
      dmg: dannoAttuale(),
      life: 0.85
    };
    S.bullets.push(colpo);
    /* gli altri giocatori devono vedere il proiettile, non solo il danno */
    rete?.mandaSparo({
      x: Math.round(colpo.x),
      y: Math.round(colpo.y),
      ang,
      colore: S.colore
    });
  }

  function aggiornaHUD(force = false) {
    UI.ondata.textContent = ondataAttuale();
    UI.uccisi.textContent = S.kills;
    UI.monete.textContent = S.coins;
    UI.tempo.textContent = durata(S.t);
    const pc = Math.max(0, (S.player.hp / S.player.maxHp) * 100);
    UI.hpBar.style.width = `${pc}%`;
    UI.hpNum.textContent = Math.max(0, Math.round(S.player.hp));
    if (missione) {
      const obiettivo = Number(missione.quantita_obiettivo) || 1;
      const fatto = Math.min(S.kills, obiettivo);
      UI.objTitle.innerHTML = `🎯 ${missione.titolo} · ${fatto}/${obiettivo}${fatto >= obiettivo ? " ✓" : ""}`;
      UI.objBar.style.width = `${Math.round((fatto / obiettivo) * 100)}%`;
    }
    if (UI.buffs) {
      const attivi = [];
      for (const e of S.equipaggiati || []) attivi.push(`${e.icona || "🎒"} ${esc(e.nome)}`);
      if (S.buffs.scudo > 0) attivi.push(`🛡️ ${Math.round(S.buffs.scudo)}`);
      if (S.buffs.cadenzaT > 0) attivi.push(`⚡ ${Math.ceil(S.buffs.cadenzaT)}s`);
      if (S.buffs.droneT > 0) attivi.push(`🛰️ ${Math.ceil(S.buffs.droneT)}s`);
      UI.buffs.innerHTML = attivi.map((t) => `<span class="buff">${t}</span>`).join("");
    }
    if (force) S.hudT = S.t;
  }

  /* ---------------------------------------------------------------- */
  /* oggetti dell'inventario                                          */
  /* ---------------------------------------------------------------- */
  const cadenzaAttuale = () =>
    S.player.fireRate / (S.buffs.cadenzaMul * (S.buffs.cadenzaT > 0 ? 2 : 1));
  const dannoAttuale = () => (S.player.damage + S.buffs.danno) * S.buffs.dannoMul;

  /* Un solo elemento per tipo di oggetto: le copie sono identiche. */
  function oggettiUnici(lista) {
    const mappa = new Map();
    for (const o of lista) {
      const chiave = o.catalogo_id ?? o.id;
      if (!mappa.has(chiave)) mappa.set(chiave, o);
    }
    return [...mappa.values()];
  }

  /* Riempe i menù "Arma" e "Armatura" del pannello di avvio. */
  function riempiEquipaggiamento() {
    const opzioni = (lista) =>
      `<option value="">Nessuno</option>` +
      lista
        .map((o) => `<option value="${o.id}">${esc(o.icona ? o.icona + " " : "")}${esc(o.nome)}</option>`)
        .join("");

    const armi = oggettiUnici(S.oggetti.filter((o) => categoria(o) === "arma"));
    const armature = oggettiUnici(S.oggetti.filter((o) => categoria(o) === "armatura"));

    for (const [sel, lista] of [[UI.selArma, armi], [UI.selArmatura, armature]]) {
      if (!sel) continue;
      const scelta = sel.value;
      sel.innerHTML = opzioni(lista);
      if ([...sel.options].some((op) => op.value === scelta)) sel.value = scelta;
      sel.disabled = !lista.length;
    }
  }

  /* Applica arma e armatura scelte nel pannello: valgono per tutta la partita. */
  function applicaEquipaggiamento() {
    for (const sel of [UI.selArma, UI.selArmatura]) {
      const id = Number(sel?.value);
      if (!id) continue;
      const o = S.oggetti.find((x) => Number(x.id) === id);
      if (!o) continue;
      applicaEffetto(o, effetto(o));
      S.equipaggiati.push({ nome: o.nome, icona: o.icona });
    }
  }

  /** Consumabili raggruppati: { chiave, nome, icona, ids[], oggetto }. */
  function gruppiOggetti() {
    const mappa = new Map();
    for (const o of S.oggetti) {
      /* armi e armature non stanno nella barra: si scelgono prima della partita */
      if (categoria(o) !== "consumabile") continue;
      const chiave = o.catalogo_id ?? o.id;
      let g = mappa.get(chiave);
      if (!g) {
        g = { chiave, nome: o.nome, icona: o.icona, ids: [], oggetto: o };
        mappa.set(chiave, g);
      }
      g.ids.push(Number(o.id));
    }
    return [...mappa.values()];
  }

  function renderOggetti() {
    if (!UI.oggettiLista) return;
    const gruppi = gruppiOggetti();
    UI.oggettiLista.innerHTML = gruppi.length
      ? gruppi.map((g, i) => {
          const eff = effetto(g.oggetto);
          const qta = g.ids.length > 1 ? `<span class="qta">×${g.ids.length}</span>` : "";
          return `<button class="slot" data-oggetto="${g.ids[0]}" title="${esc(eff.usa)}">
            <span class="k">${i + 1}</span>
            <span class="ico">${esc(g.icona || "🎁")}${qta}</span>
            <span class="nome">${esc(g.nome)}</span>
            <span class="stato">usa</span>
          </button>`;
        }).join("")
      : `<span class="hint">Nessun consumabile. Arma e armatura si scelgono nel pannello di avvio.</span>`;
  }

  function assegnaUccisione(e, tiratore = null) {
    e.dead = true;
    const chi = tiratore || e.tiratore || (rete ? rete.mioId : null);
    /* le statistiche le guadagna chi ha sparato il colpo finale */
    if (!rete || chi === rete.mioId) guadagna(e.points);
    particelle(e.x, e.y, e.colore, 12, 200);
    S.shake = Math.min(1, S.shake + 0.12);
    if (rete && e.k != null) rete.mandaUccisione(e.k, chi, e.points);
  }

  /** Granata EMP: colpisce i nemici intorno al giocatore e li stordisce. */
  function emp() {
    const host = sonoHost();
    for (const e of S.enemies) {
      if (dist2(S.player.x, S.player.y, e.x, e.y) > 620 ** 2) continue;
      particelle(e.x, e.y, "#38bdf8", 6, 170);
      if (!host) {
        /* come i proiettili: il danno lo applica l'host */
        if (e.k != null) rete?.mandaColpo(e.k, 45);
        continue;
      }
      e.hp -= 45;
      e.stun = Math.max(e.stun || 0, 2.2);
      e.tiratore = rete ? rete.mioId : null;
      if (e.hp <= 0 && !e.dead) assegnaUccisione(e, rete ? rete.mioId : null);
    }
    if (host) S.enemies = S.enemies.filter((e) => !e.dead);
    S.shake = Math.min(1, S.shake + 0.35);
  }

  function applicaEffetto(o, eff) {
    const b = S.buffs;
    switch (eff.tipo) {
      case "cura":
        S.player.hp = Math.min(S.player.maxHp, S.player.hp + eff.valore);
        break;
      case "scudo":
        b.scudo += eff.valore;
        break;
      case "danno":
        b.danno += eff.valore;
        break;
      case "cadenza":
        b.cadenzaMul *= 1 + eff.valore;
        break;
      case "cadenza_temp":
        b.cadenzaT = Math.max(b.cadenzaT, eff.valore);
        break;
      case "velocita":
        b.velMul *= 1 + eff.valore;
        break;
      case "rallenta":
        b.slowMul *= 1 - eff.valore;
        break;
      case "emp":
        emp();
        break;
      case "drone":
        b.droneT = Math.max(b.droneT, eff.valore);
        break;
      case "nucleo":
        S.player.hp = S.player.maxHp;
        b.scudo += 60;
        b.dannoMul *= 1.25;
        break;
    }
    aggiornaHUD(true);
  }

  async function usaOggetto(id) {
    if (!S.running || S.paused || S.over) return;
    const o = S.oggetti.find((x) => Number(x.id) === Number(id));
    if (!o || S.inUso.has(Number(id))) return;

    const eff = effetto(o);
    if (!eff.consumabile) {
      toast(`${o.nome}: si equipaggia prima della partita`, "");
      return;
    }
    if (eff.tipo === "cura" && S.player.hp >= S.player.maxHp) {
      toast(`${o.nome}: vita già al massimo`, "");
      return;
    }

    S.inUso.add(Number(id));
    try {
      /* il consumabile esce dall'inventario: non torna più, nemmeno in negozio */
      await db.usaOggetto(o.id);
      S.oggetti = S.oggetti.filter((x) => Number(x.id) !== Number(id));
      applicaEffetto(o, eff);
      toast(`${o.icona || "🎁"} ${o.nome} · ${eff.usa}`, "ok");
    } catch (err) {
      toast(err.message || "Oggetto non utilizzabile", "error");
    } finally {
      S.inUso.delete(Number(id));
      renderOggetti();
    }
  }

  /* ---------------------------------------------------------------- */
  /* update                                                           */
  /* ---------------------------------------------------------------- */
  function update(dt) {
    S.t += dt;
    S.player.fireCd -= dt;
    S.player.flash = Math.max(0, S.player.flash - dt);
    S.player.invuln = Math.max(0, S.player.invuln - dt);
    S.buffs.cadenzaT = Math.max(0, S.buffs.cadenzaT - dt);
    S.buffs.droneT = Math.max(0, S.buffs.droneT - dt);

    /* input */
    let dx = 0;
    let dy = 0;
    if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
    if (keys.has("d") || keys.has("arrowright")) dx += 1;
    if (keys.has("w") || keys.has("arrowup")) dy -= 1;
    if (keys.has("s") || keys.has("arrowdown")) dy += 1;
    if (stick.active) {
      dx = stick.dx;
      dy = stick.dy;
    }
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    S.player.x = clamp(S.player.x + dx * S.player.speed * S.buffs.velMul * dt, S.player.r, S.world.w - S.player.r);
    S.player.y = clamp(S.player.y + dy * S.player.speed * S.buffs.velMul * dt, S.player.r, S.world.h - S.player.r);

    if (S.player.fireCd <= 0) spara();

    /* ondate: in arena di gilda le decide solo l'host */
    if (sonoHost()) {
      if (S.queue.length > 0) {
        S.spawnCd -= dt;
        /* rispettiamo il tetto dei nemici vivi: i prossimi entrano quando uno muore */
        if (S.spawnCd <= 0 && S.enemies.length < MAX_VIVI) {
          spawnaNemico(S.queue.shift());
          S.spawnCd = 0.32;
        }
      } else if (S.enemies.length === 0) {
        if (S.riposo === 0) {
          S.riposo = 3.2;
          if (S.wave > 0) {
            bonusOndata(BONUS_ONDATA, S.wave);
            rete?.mandaBonus(BONUS_ONDATA, S.wave);
          }
        }
        S.riposo -= dt;
        if (S.riposo <= 0) {
          S.riposo = 0;
          iniziaOndata();
        }
      }
    }

    /* proiettili */
    for (const b of S.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
    }
    S.bullets = S.bullets.filter((b) => b.life > 0 && b.x > -40 && b.y > -40 && b.x < S.world.w + 40 && b.y < S.world.h + 40);

    /* nemici */
    const host = sonoHost();
    for (const e of S.enemies) {
      e.hitCd = Math.max(0, e.hitCd - dt);
      e.stun = Math.max(0, (e.stun || 0) - dt);
      if (e.stun > 0) continue;

      if (host) {
        const ex = S.player.x - e.x;
        const ey = S.player.y - e.y;
        const d = Math.hypot(ex, ey) || 1;
        e.wob += dt * 3;
        const wobble = Math.sin(e.wob) * 0.25;
        e.x += ((ex / d) - (ey / d) * wobble) * e.speed * S.buffs.slowMul * dt;
        e.y += ((ey / d) + (ex / d) * wobble) * e.speed * S.buffs.slowMul * dt;
        e.x = clamp(e.x, e.r, S.world.w - e.r);
        e.y = clamp(e.y, e.r, S.world.h - e.r);
      } else if (e.tx != null) {
        /* ospite: il nemico si muove dove dice l'host */
        const k = Math.min(1, dt * 12);
        e.x += (e.tx - e.x) * k;
        e.y += (e.ty - e.y) * k;
        e.wob += dt * 3;
      }

      const d = Math.hypot(S.player.x - e.x, S.player.y - e.y) || 1;

      if (d < e.r + S.player.r && e.hitCd === 0) {
        e.hitCd = 0.65;
        let danno = e.dmg;
        if (S.buffs.scudo > 0) {
          const assorbito = Math.min(S.buffs.scudo, danno);
          S.buffs.scudo -= assorbito;
          danno -= assorbito;
          particelle(S.player.x, S.player.y, "#38bdf8", 10, 170);
        }
        if (danno > 0) {
          S.player.hp -= danno;
          particelle(S.player.x, S.player.y, "#ff5d5d", 8, 150);
        }
        S.shake = Math.min(1, S.shake + 0.45);
        if (S.player.hp <= 0) {
          S.player.hp = 0;
          aggiornaHUD(true);
          fine("distrutto");
          return;
        }
      }
    }

    /* l'host separa i nemici dopo il movimento */
    if (host) separaNemici();

    /* collisioni proiettili/nemici (i proiettili dei compagni sono solo visivi) */
    for (const b of S.bullets) {
      if (b.remoto) continue;
      for (const e of S.enemies) {
        if (e.dead) continue;
        if (dist2(b.x, b.y, e.x, e.y) < (e.r + 4) ** 2) {
          b.life = 0;
          particelle(b.x, b.y, e.colore, 3, 90);
          if (!host) {
            /* il danno lo applica l'host, che possiede la simulazione */
            if (e.k != null) rete.mandaColpo(e.k, b.dmg);
            break;
          }
          e.hp -= b.dmg;
          e.tiratore = rete ? rete.mioId : null;
          if (e.hp <= 0) assegnaUccisione(e, rete ? rete.mioId : null);
          break;
        }
      }
    }
    S.bullets = S.bullets.filter((b) => b.life > 0);

    const rimasti = [];
    for (const e of S.enemies) if (!e.dead) rimasti.push(e);
    S.enemies = rimasti;

    /* particelle */
    for (const p of S.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
    }
    S.particles = S.particles.filter((p) => p.life > 0);

    /* camera */
    const targetX = clamp(S.player.x - V.w / 2, 0, Math.max(0, S.world.w - V.w));
    const targetY = clamp(S.player.y - V.h / 2, 0, Math.max(0, S.world.h - V.h));
    S.cam.x = lerp(S.cam.x, targetX, Math.min(1, dt * 8));
    S.cam.y = lerp(S.cam.y, targetY, Math.min(1, dt * 8));

    if (S.t - S.hudT > 0.1) aggiornaHUD();
  }

  /* ---------------------------------------------------------------- */
  /* disegno                                                          */
  /* ---------------------------------------------------------------- */
  function poligono(x, y, r, lati, rot, colore) {
    ctx.beginPath();
    for (let i = 0; i < lati; i++) {
      const a = rot + (i / lati) * Math.PI * 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = colore;
    ctx.fill();
  }

  function draw() {
    ctx.fillStyle = "#05080d";
    ctx.fillRect(0, 0, V.w, V.h);

    let shx = 0;
    let shy = 0;
    if (S.shake > 0) {
      shx = (Math.random() - 0.5) * S.shake * 16;
      shy = (Math.random() - 0.5) * S.shake * 16;
      S.shake = Math.max(0, S.shake - 0.05);
    }

    ctx.save();
    ctx.translate(-S.cam.x + shx, -S.cam.y + shy);

    /* arena: fondo, luci e decorazioni della mappa scelta */
    disegnaSfondo(ctx, S.stile, S.world, S.t, S.cam, V);

    /* particelle */
    for (const p of S.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.colore;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    /* nemici */
    for (const e of S.enemies) {
      ctx.shadowColor = e.colore;
      ctx.shadowBlur = 16;
      if (e.tipo === "veloce") {
        const a = Math.atan2(S.player.y - e.y, S.player.x - e.x);
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(a);
        poligono(0, 0, e.r + 3, 3, 0, e.colore);
        ctx.restore();
      } else if (e.tipo === "bruto") {
        poligono(e.x, e.y, e.r, 4, Math.PI / 4 + e.wob * 0.15, e.colore);
      } else if (e.tipo === "tank") {
        poligono(e.x, e.y, e.r, 6, e.wob * 0.1, e.colore);
      } else if (e.tipo === "boss") {
        poligono(e.x, e.y, e.r, 8, e.wob * 0.1, e.colore);
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r + 10, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,93,93,.55)";
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fillStyle = e.colore;
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      if (e.hp < e.maxHp) {
        const w = e.r * 2;
        ctx.fillStyle = "rgba(0,0,0,.55)";
        ctx.fillRect(e.x - w / 2, e.y - e.r - 12, w, 4);
        ctx.fillStyle = e.colore;
        ctx.fillRect(e.x - w / 2, e.y - e.r - 12, w * (e.hp / e.maxHp), 4);
      }

      if (S.buffs.droneT > 0) {
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r + 9, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(56,189,248,.9)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    /* proiettili: prima i miei, poi quelli dei compagni (colore del tiratore) */
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#22e6a1";
    ctx.shadowColor = "#22e6a1";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    for (const b of S.bullets) {
      if (b.remoto) continue;
      const n = Math.hypot(b.vx, b.vy) || 1;
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - (b.vx / n) * 14, b.y - (b.vy / n) * 14);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    for (const b of S.bullets) {
      if (!b.remoto) continue;
      const n = Math.hypot(b.vx, b.vy) || 1;
      ctx.strokeStyle = b.colore;
      ctx.shadowColor = b.colore;
      ctx.shadowBlur = 10;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - (b.vx / n) * 14, b.y - (b.vy / n) * 14);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    /* giocatore */
    const p = S.player;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.aim);
    if (p.flash > 0) {
      ctx.fillStyle = "rgba(34,230,161,.55)";
      ctx.beginPath();
      ctx.arc(p.r + 10, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowColor = S.colore;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fillStyle = "#0f2233";
    ctx.fill();
    ctx.strokeStyle = S.colore;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, p.r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = S.colore;
    ctx.globalAlpha = 0.5;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(p.r + 6, 0);
    ctx.lineTo(p.r - 6, -6);
    ctx.lineTo(p.r - 6, 6);
    ctx.closePath();
    ctx.fillStyle = "#22e6a1";
    ctx.fill();
    ctx.restore();

    /* compagni di gilda collegati */
    for (const a of rete ? rete.altri : []) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.aim || 0);
      ctx.shadowColor = a.colore;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fillStyle = "#0f2233";
      ctx.fill();
      ctx.strokeStyle = a.colore;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = a.colore;
      ctx.globalAlpha = 0.5;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      ctx.restore();

      const w = 44;
      ctx.fillStyle = "rgba(0,0,0,.55)";
      ctx.fillRect(a.x - w / 2, a.y - 40, w, 4);
      ctx.fillStyle = a.colore;
      ctx.fillRect(a.x - w / 2, a.y - 40, w * clamp(a.hp / (a.maxHp || 100), 0, 1), 4);
      ctx.fillStyle = "rgba(230,240,255,.92)";
      ctx.font = "600 11px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(a.nome, a.x, a.y - 46);
      ctx.textAlign = "left";
    }

    ctx.restore();

    /* indicatore nemici fuori schermo */
    ctx.fillStyle = "rgba(255,93,93,.75)";
    for (const e of S.enemies) {
      const sx = e.x - S.cam.x;
      const sy = e.y - S.cam.y;
      if (sx < 0 || sy < 0 || sx > V.w || sy > V.h) {
        const cx = clamp(sx, 14, V.w - 14);
        const cy = clamp(sy, 14, V.h - 14);
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  let raf = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - S.last) / 1000 || 0);
    S.last = now;
    if (!S.running || S.paused || S.over) {
      if (!S.running) draw();
      return;
    }
    update(dt);
    sincronizzaRete(dt);
    draw();
  }
  requestAnimationFrame(loop);

  /* ---------------------------------------------------------------- */
  /* fine partita                                                     */
  /* ---------------------------------------------------------------- */
  async function fine(motivo) {
    if (S.over) return;
    S.over = true;
    S.running = false;
    UI.oggettiBarra.hidden = true;
    rete?.esci();
    rete = null;

    const secondi = Math.round(S.t);
    let esito = null;

    if (S.partitaId != null) {
      try {
        esito = await db.chiudiPartita({
          partitaId: S.partitaId,
          durata: secondi,
          ondata: ondataAttuale(),
          uccisioni: S.kills,
          punti: S.points,
          monete: S.coins,
          nemiciIds: [...S.nemiciAffrontati],
          missioneId: missione ? missione.id : null
        });
        S.salvato = true;
      } catch (err) {
        toast(err.message || "Salvataggio non riuscito", "error");
      }
    }

    UI.ovPausa.classList.add("hidden");
    UI.ovFine.classList.remove("hidden");
    UI.fineEyebrow.textContent = motivo === "distrutto" ? "Sei stato distrutto" : "Partita conclusa";
    UI.fineTitolo.textContent = esito?.completata ? "Missione completata!" : `Ondata ${ondataAttuale()}`;
    UI.fineSub.innerHTML = esito
      ? `Hai guadagnato <b>${num(S.coins)}</b> monete${esito.premioMonete ? ` + <b>${num(esito.premioMonete)}</b> di premio` : ""}${esito.xp ? ` e <b>${num(esito.xp)}</b> xp` : ""}.`
      : "Partita non registrata sul database.";

    UI.recap.innerHTML = `
      <div><div class="lab">Uccisi</div><div class="num">${num(S.kills)}</div></div>
      <div><div class="lab">Punti</div><div class="num">${num(S.points)}</div></div>
      <div><div class="lab">Monete</div><div class="num">${num(S.coins)}</div></div>
      <div><div class="lab">Tempo</div><div class="num">${durata(secondi)}</div></div>
      ${esito ? `<div><div class="lab">Livello</div><div class="num">${num(esito.livello)}</div></div>` : ""}
      ${esito ? `<div><div class="lab">Monete tot.</div><div class="num">${num(esito.moneteTotali)}</div></div>` : ""}`;

    const premi = esito?.premi || [];
    UI.finePremi.innerHTML = premi.length
      ? `<div class="divider"></div><p class="hint">Premi oggetto</p>` +
        premi.map((o) => `<div class="list-row"><div class="card-icon">${o.icona || "🎁"}</div>
          <div class="grow"><div class="title">${o.nome}</div>
          <div class="sub">${o.assegnato === false ? "inventario pieno: non assegnato" : "aggiunto all'inventario"}</div></div></div>`).join("")
      : "";
  }

  /* ---------------------------------------------------------------- */
  /* eventi                                                           */
  /* ---------------------------------------------------------------- */
  document.getElementById("btn-inizia").addEventListener("click", avvia);

  UI.oggettiLista?.addEventListener("click", (e) => {
    const slot = e.target.closest("button[data-oggetto]");
    if (slot) usaOggetto(Number(slot.dataset.oggetto));
  });

  document.getElementById("btn-rigioca").addEventListener("click", () => {
    UI.ovFine.classList.add("hidden");
    avvia();
  });

  const pausa = (forza) => {
    if (!S.running || S.over) return;
    S.paused = forza === undefined ? !S.paused : forza;
    UI.ovPausa.classList.toggle("hidden", !S.paused);
    S.last = performance.now();
  };

  document.getElementById("btn-pausa").addEventListener("click", () => pausa());
  document.getElementById("btn-riprendi").addEventListener("click", () => pausa(false));
  document.getElementById("btn-termina").addEventListener("click", () => fine("uscita"));
  document.getElementById("btn-esci").addEventListener("click", () => {
    if (S.running) fine("uscita");
    else location.href = "./index.html";
  });

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (k === "escape") {
      pausa();
      return;
    }
    if (/^[1-9]$/.test(k)) {
      const gruppo = gruppiOggetti()[Number(k) - 1];
      if (!e.repeat && gruppo) usaOggetto(gruppo.ids[0]);
      return;
    }
    keys.add(k);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pausa(true);
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch") return;
    stick.active = true;
    stick.ox = e.clientX;
    stick.oy = e.clientY;
    stick.dx = 0;
    stick.dy = 0;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!stick.active) return;
    stick.dx = clamp((e.clientX - stick.ox) / 60, -1, 1);
    stick.dy = clamp((e.clientY - stick.oy) / 60, -1, 1);
  });
  const stop = () => {
    stick.active = false;
    stick.dx = 0;
    stick.dy = 0;
  };
  canvas.addEventListener("pointerup", stop);
  canvas.addEventListener("pointercancel", stop);
  canvas.addEventListener("pointerleave", stop);

  /* stato iniziale */
  UI.selMappa.addEventListener("change", () => {
    S.mappaId = Number(UI.selMappa.value);
    const m = mappe.find((x) => Number(x.id) === S.mappaId);
    if (m) S.world = { w: Number(m.larghezza), h: Number(m.lunghezza) };
    aggiornaTagMappa();
    draw();
  });

  /* inventario: serve per scegliere arma e armatura nel pannello di avvio */
  try {
    S.oggetti = (await db.inventarioOggetti()) || [];
  } catch (err) {
    console.warn("[arena] inventario non leggibile:", err.message || err);
  }
  riempiEquipaggiamento();

  nuovoStato();
  draw();
}

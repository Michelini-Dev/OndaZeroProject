/*
 * Onda Zero — aspetto delle mappe.
 *
 * Ogni mappa ha un fondo diverso (texture ripetuta, luci ambientali, colore
 * del bordo) e oggetti decorativi propri. Le decorazioni sono solo scenografia:
 * non bloccano il movimento e non cambiano il gioco.
 */

const TAU = Math.PI * 2;

/* generatore pseudo-casuale con seme: le decorazioni non si spostano */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function tileCanvas(colore, disegna, size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  g.fillStyle = colore;
  g.fillRect(0, 0, size, size);
  disegna(g, size);
  return c;
}

/* ------------------------------------------------------------------ */
/* texture del pavimento                                              */
/* ------------------------------------------------------------------ */
function tileBastione() {
  return tileCanvas("#141b12", (g, s) => {
    const r = rng(7);
    g.strokeStyle = "rgba(170,200,140,.16)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(s / 2, 0);
    g.lineTo(s / 2, s);
    g.moveTo(0, s / 2);
    g.lineTo(s, s / 2);
    g.stroke();
    g.fillStyle = "rgba(190,210,160,.08)";
    for (let i = 0; i < 140; i++) {
      const q = 1 + r() * 2;
      g.fillRect(r() * s, r() * s, q, q);
    }
    g.strokeStyle = "rgba(120,150,100,.10)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, s * 0.72);
    g.lineTo(s * 0.28, s * 0.8);
    g.lineTo(s * 0.52, s * 0.6);
    g.stroke();
  });
}

function tileCorridoi() {
  return tileCanvas("#1a1613", (g, s) => {
    g.strokeStyle = "rgba(255,170,80,.10)";
    g.lineWidth = 1;
    for (let y = 0; y < s; y += 16) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(s, y);
      g.stroke();
    }
    g.strokeStyle = "rgba(150,170,190,.10)";
    g.lineWidth = 2;
    g.strokeRect(0, 0, s, s);
    g.beginPath();
    g.moveTo(s / 2, 0);
    g.lineTo(s / 2, s);
    g.stroke();
    g.fillStyle = "rgba(190,200,215,.12)";
    const punti = [10, s / 2 - 12, s - 12];
    for (const x of punti) for (const y of punti) g.fillRect(x, y, 3, 3);
  });
}

function tileTetti() {
  return tileCanvas("#0b1222", (g, s) => {
    const r = rng(21);
    g.fillStyle = "rgba(150,180,240,.06)";
    for (let i = 0; i < 260; i++) g.fillRect(r() * s, r() * s, 1.5, 1.5);
    g.strokeStyle = "rgba(124,196,255,.09)";
    g.lineWidth = 2;
    g.beginPath();
    const passo = s / 4;
    for (let y = 0; y <= s; y += passo) {
      g.moveTo(0, y);
      g.lineTo(s, y);
    }
    for (let y = 0; y < s; y += passo) {
      const off = (y / passo) % 2 ? passo / 2 : 0;
      for (let x = off; x <= s; x += passo) {
        g.moveTo(x, y);
        g.lineTo(x, y + passo);
      }
    }
    g.stroke();
  });
}

function tileReattore() {
  return tileCanvas("#06100c", (g, s) => {
    g.strokeStyle = "rgba(34,230,161,.10)";
    g.lineWidth = 1.5;
    g.beginPath();
    for (let x = -s; x <= s * 2; x += 32) {
      g.moveTo(x, 0);
      g.lineTo(x + s, s);
      g.moveTo(x, s);
      g.lineTo(x + s, 0);
    }
    g.stroke();
    g.fillStyle = "rgba(34,230,161,.12)";
    for (let y = 0; y < s; y += 64) {
      for (let x = 0; x < s; x += 64) g.fillRect(x + (y / 64) % 2 * 32, y, 2, 2);
    }
  });
}

/* ------------------------------------------------------------------ */
/* decorazioni                                                        */
/* ------------------------------------------------------------------ */
const DISEGNI = {
  /* ---- Cortile del Bastione ---- */
  cassa(g, p) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = "rgba(0,0,0,.45)";
    g.fillRect(-s + 5, -s + 6, s * 2, s * 2);
    g.fillStyle = "#3d3a22";
    g.fillRect(-s, -s, s * 2, s * 2);
    g.strokeStyle = "rgba(226,232,170,.46)";
    g.lineWidth = 2;
    g.strokeRect(-s + 1, -s + 1, s * 2 - 2, s * 2 - 2);
    g.beginPath();
    g.moveTo(-s + 4, -s + 4);
    g.lineTo(s - 4, s - 4);
    g.moveTo(s - 4, -s + 4);
    g.lineTo(-s + 4, s - 4);
    g.stroke();
    g.restore();
  },

  sacchi(g, p) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.ellipse((i - 1) * s * 0.8, i % 2 ? 3 : -3, s * 0.58, s * 0.42, 0, 0, TAU);
      g.fillStyle = "#4a4c2c";
      g.fill();
      g.strokeStyle = "rgba(200,212,150,.34)";
      g.lineWidth = 1.5;
      g.stroke();
    }
    g.restore();
  },

  barricata(g, p) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = "#2f353c";
    g.fillRect(-s, -s * 0.34, s * 2, s * 0.68);
    g.strokeStyle = "rgba(226,214,150,.5)";
    g.lineWidth = 2;
    g.strokeRect(-s, -s * 0.34, s * 2, s * 0.68);
    g.save();
    g.beginPath();
    g.rect(-s, -s * 0.34, s * 2, s * 0.68);
    g.clip();
    g.strokeStyle = "rgba(255,196,110,.42)";
    g.lineWidth = 6;
    g.beginPath();
    for (let x = -s * 2; x < s * 2; x += 26) {
      g.moveTo(x, s * 0.4);
      g.lineTo(x + 26, -s * 0.4);
    }
    g.stroke();
    g.restore();
    g.restore();
  },

  fanale(g, p, t) {
    const s = p.r;
    const f = 0.82 + 0.18 * Math.sin(t * 2.6 + p.fase);
    g.save();
    g.translate(p.x, p.y);
    const grad = g.createRadialGradient(0, -s * 1.1, 6, 0, -s * 1.1, s * 7);
    grad.addColorStop(0, `rgba(255,206,132,${0.16 * f})`);
    grad.addColorStop(1, "rgba(255,206,132,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, -s * 1.1, s * 7, 0, TAU);
    g.fill();
    g.fillStyle = "#2b2f26";
    g.fillRect(-3, -s * 1.1, 6, s * 1.1);
    g.fillStyle = "#3a3f33";
    g.fillRect(-s * 0.6, -s * 1.35, s * 1.2, s * 0.38);
    g.fillStyle = `rgba(255,216,158,${0.55 + f * 0.4})`;
    g.fillRect(-s * 0.42, -s * 1.28, s * 0.84, s * 0.2);
    g.restore();
  },

  cratere(g, p) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.fillStyle = "rgba(5,8,6,.55)";
    g.beginPath();
    g.ellipse(0, 0, s, s * 0.68, p.rot, 0, TAU);
    g.fill();
    g.strokeStyle = "rgba(150,160,120,.22)";
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = "rgba(120,130,100,.18)";
    for (let i = 0; i < 5; i++) {
      const a = p.fase + i * 1.7;
      g.fillRect(Math.cos(a) * s * 0.9, Math.sin(a) * s * 0.6, 4, 4);
    }
    g.restore();
  },

  barile(g, p) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = "rgba(0,0,0,.35)";
    g.beginPath();
    g.arc(4, 5, s, 0, TAU);
    g.fill();
    g.fillStyle = "#3b442f";
    g.beginPath();
    g.arc(0, 0, s, 0, TAU);
    g.fill();
    g.strokeStyle = "rgba(190,212,155,.45)";
    g.lineWidth = 2;
    g.stroke();
    g.beginPath();
    g.arc(0, 0, s * 0.62, 0, TAU);
    g.stroke();
    g.fillStyle = "rgba(255,190,90,.35)";
    g.fillRect(-s * 0.5, -2, s, 4);
    g.restore();
  },

  erba(g, p) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.strokeStyle = "rgba(160,195,115,.5)";
    g.lineWidth = 1.6;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.24;
      const x = i * 2 - 5;
      g.moveTo(x, 4);
      g.lineTo(x + Math.cos(a) * s, 4 + Math.sin(a) * s);
    }
    g.stroke();
    g.restore();
  },

  muro(g, p) {
    const L = p.r * 2.4;
    const h = p.r * 0.62;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = "rgba(0,0,0,.5)";
    g.fillRect(-L / 2 + 6, -h + 9, L, h * 2);
    g.fillStyle = "#3b4136";
    g.fillRect(-L / 2, -h, L, h * 2);
    g.fillStyle = "rgba(214,224,180,.14)";
    g.fillRect(-L / 2, -h, L, h * 0.5);
    g.strokeStyle = "rgba(206,216,170,.45)";
    g.lineWidth = 2;
    g.strokeRect(-L / 2, -h, L, h * 2);
    g.strokeStyle = "rgba(28,34,24,.5)";
    g.lineWidth = 1.5;
    g.beginPath();
    for (let x = -L / 2 + 26; x < L / 2 - 8; x += 26) {
      g.moveTo(x, -h * 0.5);
      g.lineTo(x, h);
    }
    g.stroke();
    g.restore();
  },

  /* ---- Corridoi del Livello 3 ---- */
  tubo(g, p) {
    const L = p.r * 3;
    const s = p.r * 0.42;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = "rgba(0,0,0,.35)";
    g.fillRect(-L / 2, -s + 4, L, s * 2);
    g.fillStyle = "#2c323a";
    g.fillRect(-L / 2, -s, L, s * 2);
    g.fillStyle = "rgba(255,180,92,.34)";
    g.fillRect(-L / 2, -s * 0.25, L, s * 0.5);
    g.strokeStyle = "rgba(160,182,205,.36)";
    g.lineWidth = 1.5;
    g.strokeRect(-L / 2, -s, L, s * 2);
    for (let x = -L / 2 + p.r; x < L / 2; x += p.r) {
      g.beginPath();
      g.moveTo(x, -s);
      g.lineTo(x, s);
      g.stroke();
    }
    g.restore();
  },

  vapore(g, p, t) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.fillStyle = "#262b31";
    g.fillRect(-s, -s, s * 2, s * 2);
    g.strokeStyle = "rgba(170,188,205,.38)";
    g.lineWidth = 1.5;
    g.beginPath();
    for (let i = -s + 5; i < s; i += 7) {
      g.moveTo(-s + 3, i);
      g.lineTo(s - 3, i);
    }
    g.stroke();
    g.strokeRect(-s, -s, s * 2, s * 2);
    const f = (t * 0.35 + p.fase) % 1;
    g.globalAlpha = (1 - f) * 0.26;
    g.fillStyle = "#cfe6ff";
    for (let i = 0; i < 3; i++) {
      const off = Math.sin((f + i * 0.3) * 6) * 10;
      g.beginPath();
      g.arc(off, -s - f * 60 - i * 12, 10 + f * 16, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    g.restore();
  },

  armadietto(g, p) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = "rgba(0,0,0,.35)";
    g.fillRect(-s + 4, -s * 1.5 + 5, s * 2, s * 3);
    g.fillStyle = "#2b353e";
    g.fillRect(-s, -s * 1.5, s * 2, s * 3);
    g.strokeStyle = "rgba(160,190,215,.4)";
    g.lineWidth = 2;
    g.strokeRect(-s, -s * 1.5, s * 2, s * 3);
    g.beginPath();
    g.moveTo(0, -s * 1.5);
    g.lineTo(0, s * 1.5);
    g.stroke();
    g.fillStyle = "rgba(255,170,80,.20)";
    for (let i = 0; i < 4; i++) {
      g.fillRect(-s * 0.8, -s * 1.2 + i * 7, s * 0.55, 2);
      g.fillRect(s * 0.25, -s * 1.2 + i * 7, s * 0.55, 2);
    }
    g.restore();
  },

  strisce(g, p) {
    const w = p.r * 2.6;
    const h = p.r * 0.7;
    g.save();
    g.globalAlpha = 0.68;
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.beginPath();
    g.rect(-w / 2, -h / 2, w, h);
    g.clip();
    g.fillStyle = "rgba(255,186,86,.10)";
    g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = "rgba(255,186,86,.55)";
    g.lineWidth = h * 0.5;
    g.beginPath();
    for (let x = -w; x < w; x += h * 1.6) {
      g.moveTo(x, h / 2);
      g.lineTo(x + h, -h / 2);
    }
    g.stroke();
    g.restore();
  },

  cavo(g, p) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.strokeStyle = "rgba(140,162,184,.5)";
    g.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(0, 0, s - i * 6, 0, TAU);
      g.stroke();
    }
    g.strokeStyle = "rgba(255,170,80,.25)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(0, 0, s - 2, 0.3, 2.2);
    g.stroke();
    g.restore();
  },

  segnale(g, p) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.fillStyle = "rgba(0,0,0,.4)";
    g.beginPath();
    g.arc(3, 4, s, 0, TAU);
    g.fill();
    g.fillStyle = "#1d2124";
    g.beginPath();
    g.arc(0, 0, s, 0, TAU);
    g.fill();
    g.strokeStyle = "rgba(255,186,86,.55)";
    g.lineWidth = 2.5;
    g.stroke();
    g.fillStyle = "rgba(255,186,86,.75)";
    g.font = `bold ${Math.round(s)}px system-ui, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("!", 0, 1);
    g.restore();
  },

  portellone(g, p) {
    const w = p.r * 1.6;
    const h = p.r * 2.2;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = "rgba(0,0,0,.45)";
    g.fillRect(-w / 2 + 5, -h / 2 + 6, w, h);
    g.fillStyle = "#242a31";
    g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = "rgba(255,180,92,.55)";
    g.lineWidth = 3;
    g.strokeRect(-w / 2, -h / 2, w, h);
    g.fillStyle = "#161b21";
    g.fillRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16);
    g.strokeStyle = "rgba(170,190,210,.35)";
    g.lineWidth = 2;
    g.strokeRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16);
    g.beginPath();
    g.moveTo(0, -h / 2 + 12);
    g.lineTo(0, h / 2 - 12);
    g.stroke();
    g.fillStyle = "rgba(255,180,92,.65)";
    g.fillRect(-w / 2 + 12, h / 2 - 20, 10, 4);
    g.fillRect(w / 2 - 22, h / 2 - 20, 10, 4);
    g.restore();
  },

  /* ---- Tetti di Neo-Roma ---- */
  condizionatore(g, p, t) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = "rgba(0,0,0,.4)";
    g.fillRect(-s + 5, -s + 6, s * 2, s * 2);
    g.fillStyle = "#1f2b40";
    g.fillRect(-s, -s, s * 2, s * 2);
    g.strokeStyle = "rgba(140,205,255,.46)";
    g.lineWidth = 2;
    g.strokeRect(-s, -s, s * 2, s * 2);
    g.beginPath();
    g.arc(0, 0, s * 0.6, 0, TAU);
    g.stroke();
    g.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = t * 2 + i * 2.1 + p.fase;
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55);
    }
    g.stroke();
    g.restore();
  },

  antenna(g, p) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.strokeStyle = "rgba(150,180,220,.40)";
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -s * 3);
    g.stroke();
    g.lineWidth = 2;
    for (let i = 1; i <= 3; i++) {
      const y = -s * (0.9 + i * 0.6);
      const w = s * (1.1 - i * 0.22);
      g.beginPath();
      g.moveTo(-w, y);
      g.lineTo(w, y);
      g.stroke();
    }
    g.fillStyle = "rgba(255,93,120,.8)";
    g.beginPath();
    g.arc(0, -s * 3, 3, 0, TAU);
    g.fill();
    g.restore();
  },

  insegna(g, p, t) {
    const w = p.r * 2.4;
    const h = p.r * 0.9;
    const f = 0.55 + 0.45 * Math.abs(Math.sin(t * 1.6 + p.fase));
    const col = p.colore || "255,93,160";
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.shadowColor = `rgba(${col},.9)`;
    g.shadowBlur = 18 * f;
    g.strokeStyle = `rgba(${col},${0.55 + 0.35 * f})`;
    g.lineWidth = 3;
    g.strokeRect(-w / 2, -h / 2, w, h);
    g.shadowBlur = 0;
    g.fillStyle = `rgba(${col},.12)`;
    g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = `rgba(${col},${0.5 * f})`;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-w * 0.3, 0);
    g.lineTo(w * 0.3, 0);
    g.stroke();
    g.restore();
  },

  serbatoio(g, p) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.fillStyle = "rgba(0,0,0,.4)";
    g.beginPath();
    g.arc(5, 6, s, 0, TAU);
    g.fill();
    g.fillStyle = "#1c2740";
    g.beginPath();
    g.arc(0, 0, s, 0, TAU);
    g.fill();
    g.strokeStyle = "rgba(160,192,235,.46)";
    g.lineWidth = 2.5;
    g.stroke();
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(0, 0, s * 0.7, 0, TAU);
    g.stroke();
    g.fillStyle = "rgba(124,196,255,.25)";
    g.fillRect(-s * 0.12, -s * 0.12, s * 0.24, s * 0.24);
    g.restore();
  },

  lucernario(g, p) {
    const w = p.r * 2.2;
    const h = p.r * 1.4;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    const grad = g.createLinearGradient(0, -h / 2, 0, h / 2);
    grad.addColorStop(0, "rgba(124,196,255,.16)");
    grad.addColorStop(1, "rgba(192,132,252,.10)");
    g.fillStyle = grad;
    g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = "rgba(160,200,255,.35)";
    g.lineWidth = 2;
    g.strokeRect(-w / 2, -h / 2, w, h);
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, -h / 2);
    g.lineTo(0, h / 2);
    g.moveTo(-w / 2, 0);
    g.lineTo(w / 2, 0);
    g.stroke();
    g.restore();
  },

  pozzanghera(g, p, t) {
    const s = p.r;
    const a = 0.08 + 0.05 * Math.abs(Math.sin(t * 0.8 + p.fase));
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = `rgba(124,196,255,${a})`;
    g.beginPath();
    g.ellipse(0, 0, s, s * 0.55, 0, 0, TAU);
    g.fill();
    g.strokeStyle = `rgba(255,93,160,${a * 1.2})`;
    g.lineWidth = 1.5;
    g.stroke();
    g.restore();
  },

  condotto(g, p) {
    const L = p.r * 3.2;
    const s = p.r * 0.5;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = "rgba(0,0,0,.3)";
    g.fillRect(-L / 2, -s + 4, L, s * 2);
    g.fillStyle = "#202c44";
    g.fillRect(-L / 2, -s, L, s * 2);
    g.strokeStyle = "rgba(130,195,255,.34)";
    g.lineWidth = 1.5;
    g.strokeRect(-L / 2, -s, L, s * 2);
    g.beginPath();
    for (let x = -L / 2 + 26; x < L / 2; x += 26) {
      g.moveTo(x, -s);
      g.lineTo(x, s);
    }
    g.stroke();
    g.restore();
  },

  cartellone(g, p, t) {
    const w = p.r * 2.6;
    const h = p.r * 1.3;
    const f = 0.6 + 0.4 * Math.abs(Math.sin(t * 1.1 + p.fase));
    const col = p.colore || "255,93,160";
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.shadowColor = `rgba(${col},.8)`;
    g.shadowBlur = 26 * f;
    g.fillStyle = `rgba(${col},.10)`;
    g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = `rgba(${col},${0.5 + 0.4 * f})`;
    g.lineWidth = 4;
    g.strokeRect(-w / 2, -h / 2, w, h);
    g.shadowBlur = 0;
    g.strokeStyle = `rgba(255,255,255,${0.35 * f})`;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-w * 0.32, h * 0.18);
    g.lineTo(-w * 0.1, -h * 0.2);
    g.lineTo(w * 0.1, h * 0.18);
    g.lineTo(w * 0.32, -h * 0.2);
    g.stroke();
    g.restore();
  },

  /* ---- Sala del Reattore ---- */
  nucleo(g, p, t) {
    const s = p.r;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2);
    g.save();
    g.translate(p.x, p.y);
    const grad = g.createRadialGradient(0, 0, s * 0.2, 0, 0, s);
    grad.addColorStop(0, `rgba(34,230,161,${0.10 + 0.06 * pulse})`);
    grad.addColorStop(1, "rgba(34,230,161,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, s, 0, TAU);
    g.fill();
    g.strokeStyle = `rgba(34,230,161,${0.26 + 0.18 * pulse})`;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, s * 0.55, 0, TAU);
    g.stroke();
    g.strokeStyle = "rgba(255,93,93,.25)";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, s * 0.78, 0, TAU);
    g.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + t * 0.25;
      g.fillStyle = "rgba(34,230,161,.5)";
      g.beginPath();
      g.arc(Math.cos(a) * s * 0.66, Math.sin(a) * s * 0.66, 5, 0, TAU);
      g.fill();
    }
    g.restore();
  },

  tanica(g, p, t) {
    const s = p.r;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3 + p.fase);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = "rgba(0,0,0,.4)";
    g.fillRect(-s + 4, -s * 1.4 + 5, s * 2, s * 2.8);
    g.fillStyle = "#16241f";
    g.fillRect(-s, -s * 1.4, s * 2, s * 2.8);
    g.strokeStyle = "rgba(34,230,161,.5)";
    g.lineWidth = 2;
    g.strokeRect(-s, -s * 1.4, s * 2, s * 2.8);
    g.fillStyle = `rgba(34,230,161,${0.22 + 0.34 * pulse})`;
    g.fillRect(-s * 0.7, -s * 0.2, s * 1.4, s * 0.4);
    g.fillStyle = "#1a2a26";
    g.fillRect(-s * 0.3, -s * 1.7, s * 0.6, s * 0.3);
    g.restore();
  },

  cavoSpesso(g, p) {
    const s = p.r * 2.2;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.strokeStyle = "rgba(20,28,26,.85)";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(-s, 0);
    g.quadraticCurveTo(0, s * 0.7, s, -s * 0.1);
    g.stroke();
    g.strokeStyle = "rgba(34,230,161,.18)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-s, 0);
    g.quadraticCurveTo(0, s * 0.7, s, -s * 0.1);
    g.stroke();
    g.restore();
  },

  grata(g, p) {
    const w = p.r * 2.4;
    const h = p.r * 1.6;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = "rgba(4,10,8,.55)";
    g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = "rgba(130,175,160,.34)";
    g.lineWidth = 1.5;
    g.beginPath();
    for (let x = -w / 2 + 8; x < w / 2; x += 10) {
      g.moveTo(x, -h / 2);
      g.lineTo(x, h / 2);
    }
    g.stroke();
    g.strokeRect(-w / 2, -h / 2, w, h);
    g.restore();
  },

  valvola(g, p, t) {
    const s = p.r;
    g.save();
    g.translate(p.x, p.y);
    g.strokeStyle = "rgba(160,190,180,.35)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, s, 0, TAU);
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = t * 0.15 + p.fase + (i * TAU) / 3;
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * s, Math.sin(a) * s);
    }
    g.stroke();
    g.fillStyle = "rgba(34,230,161,.5)";
    g.beginPath();
    g.arc(0, 0, 4, 0, TAU);
    g.fill();
    g.restore();
  },

  scintille(g, p, t) {
    const s = p.r;
    const f = (t * 0.9 + p.fase) % 1;
    g.save();
    g.translate(p.x, p.y);
    g.fillStyle = "rgba(255,150,70,.55)";
    g.beginPath();
    g.arc(0, 0, 5, 0, TAU);
    g.fill();
    g.globalAlpha = 1 - f;
    g.fillStyle = "rgba(255,196,120,.85)";
    for (let i = 0; i < 6; i++) {
      const a = p.fase + i * 1.1;
      g.fillRect(Math.cos(a) * f * s * 2, Math.sin(a) * f * s * 2, 3, 3);
    }
    g.globalAlpha = 1;
    g.restore();
  },

  colonna(g, p) {
    const s = p.r;
    const w = s * 0.9;
    const h = s * 2.4;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.fillStyle = "rgba(0,0,0,.45)";
    g.fillRect(-w / 2 + 6, -h / 2 + 7, w, h);
    g.fillStyle = "#1a2622";
    g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = "rgba(34,230,161,.45)";
    g.lineWidth = 2;
    g.strokeRect(-w / 2, -h / 2, w, h);
    g.fillStyle = "rgba(34,230,161,.28)";
    for (let y = -h / 2 + 10; y < h / 2 - 6; y += 18) g.fillRect(-w / 2 + 5, y, w - 10, 3);
    g.restore();
  },

  decal(g, p) {
    const w = p.r * 2.2;
    const h = p.r * 1.1;
    g.save();
    g.globalAlpha = 0.42;
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.strokeStyle = "rgba(255,186,86,.7)";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-w / 2, h / 2);
    g.lineTo(-w / 6, -h / 2);
    g.lineTo(w / 6, h / 2);
    g.moveTo(w / 6, h / 2);
    g.lineTo(w / 2, -h / 2);
    g.stroke();
    g.restore();
  }
};

/* ------------------------------------------------------------------ */
/* profili delle mappe                                                */
/* ------------------------------------------------------------------ */
const STILI = {
  bastione: {
    seme: 1101,
    accento: "#c8e36a",
    bordo: "rgba(150,190,110,.32)",
    tile: tileBastione,
    luci: [
      { x: 0.18, y: 0.22, r: 520, colore: "255,206,132", a: 0.1 },
      { x: 0.78, y: 0.3, r: 460, colore: "255,206,132", a: 0.08 },
      { x: 0.45, y: 0.82, r: 560, colore: "200,227,106", a: 0.05 }
    ],
    props: [
      { tipo: "cassa", n: 30, min: 14, max: 26 },
      { tipo: "sacchi", n: 24, min: 18, max: 28 },
      { tipo: "barricata", n: 16, min: 26, max: 40 },
      { tipo: "barile", n: 18, min: 11, max: 17 },
      { tipo: "cratere", n: 18, min: 22, max: 44 },
      { tipo: "erba", n: 80, min: 8, max: 15 },
      { tipo: "muro", n: 12, min: 30, max: 46 },
      { tipo: "fanale", n: 8, min: 22, max: 28, dove: "bordo" }
    ]
  },

  corridoi: {
    seme: 2202,
    accento: "#ffb45c",
    bordo: "rgba(255,170,80,.30)",
    tile: tileCorridoi,
    luci: [
      { x: 0.1, y: 0.5, r: 520, colore: "255,170,80", a: 0.09 },
      { x: 0.55, y: 0.18, r: 460, colore: "255,140,60", a: 0.07 },
      { x: 0.9, y: 0.72, r: 520, colore: "255,170,80", a: 0.08 }
    ],
    props: [
      { tipo: "tubo", n: 24, min: 26, max: 44 },
      { tipo: "vapore", n: 16, min: 12, max: 18 },
      { tipo: "armadietto", n: 18, min: 12, max: 18 },
      { tipo: "strisce", n: 22, min: 20, max: 36 },
      { tipo: "cavo", n: 18, min: 12, max: 18 },
      { tipo: "segnale", n: 12, min: 9, max: 14 },
      { tipo: "portellone", n: 10, min: 26, max: 38, dove: "bordo" },
      { tipo: "tubo", n: 18, min: 26, max: 44, dove: "bordo" }
    ]
  },

  tetti: {
    seme: 3303,
    accento: "#8fd0ff",
    bordo: "rgba(124,196,255,.30)",
    tile: tileTetti,
    luci: [
      { x: 0.22, y: 0.28, r: 480, colore: "255,93,160", a: 0.08 },
      { x: 0.7, y: 0.22, r: 460, colore: "56,189,248", a: 0.08 },
      { x: 0.5, y: 0.8, r: 540, colore: "192,132,252", a: 0.07 }
    ],
    props: [
      { tipo: "condizionatore", n: 20, min: 16, max: 26 },
      { tipo: "antenna", n: 16, min: 14, max: 20 },
      { tipo: "insegna", n: 20, min: 16, max: 26 },
      { tipo: "serbatoio", n: 14, min: 18, max: 26 },
      { tipo: "lucernario", n: 10, min: 20, max: 30 },
      { tipo: "pozzanghera", n: 36, min: 20, max: 42 },
      { tipo: "condotto", n: 14, min: 22, max: 34 },
      { tipo: "cartellone", n: 8, min: 28, max: 44 }
    ]
  },

  reattore: {
    seme: 4404,
    accento: "#2ee6a1",
    bordo: "rgba(34,230,161,.32)",
    tile: tileReattore,
    luci: [
      { x: 0.5, y: 0.5, r: 620, colore: "34,230,161", a: 0.1 },
      { x: 0.14, y: 0.2, r: 420, colore: "255,93,93", a: 0.05 },
      { x: 0.86, y: 0.78, r: 460, colore: "34,230,161", a: 0.06 }
    ],
    props: [
      { tipo: "nucleo", n: 1, min: 200, max: 200, dove: "centro" },
      { tipo: "tanica", n: 18, min: 14, max: 20 },
      { tipo: "cavoSpesso", n: 20, min: 20, max: 34 },
      { tipo: "grata", n: 16, min: 18, max: 28 },
      { tipo: "valvola", n: 14, min: 12, max: 18 },
      { tipo: "scintille", n: 16, min: 10, max: 16 },
      { tipo: "colonna", n: 12, min: 20, max: 30 },
      { tipo: "decal", n: 14, min: 16, max: 26 }
    ]
  }
};

/* id della mappa -> profilo; se l'id non è 1..4 si guarda il nome */
function chiaveDi(mappa, id) {
  if (STILI[["bastione", "corridoi", "tetti", "reattore"][id - 1]]) {
    return ["bastione", "corridoi", "tetti", "reattore"][id - 1];
  }
  const nome = String(mappa?.nome || "").toLowerCase();
  if (nome.includes("corrido") || nome.includes("livello")) return "corridoi";
  if (nome.includes("tett") || nome.includes("roma")) return "tetti";
  if (nome.includes("reattor") || nome.includes("sala")) return "reattore";
  return "bastione";
}

function posiziona(spec, w, h, rnd) {
  const margine = 90;
  let x;
  let y;

  if (spec.dove === "centro") {
    x = w / 2;
    y = h / 2;
  } else if (spec.dove === "bordo") {
    const lato = Math.floor(rnd() * 4);
    const t = 0.15 + rnd() * 0.7;
    if (lato === 0) {
      x = t * w;
      y = margine;
    } else if (lato === 1) {
      x = w - margine;
      y = t * h;
    } else if (lato === 2) {
      x = t * w;
      y = h - margine;
    } else {
      x = margine;
      y = t * h;
    }
  } else {
    let tentativi = 0;
    do {
      x = margine + rnd() * (w - margine * 2);
      y = margine + rnd() * (h - margine * 2);
      tentativi++;
    } while (Math.hypot(x - w / 2, y - h / 2) < 230 && tentativi < 12);
  }

  const r = spec.min + rnd() * (spec.max - spec.min);
  const lineare = ["tubo", "condotto", "grata", "strisce", "muro"].includes(spec.tipo);
  const rot = lineare ? (rnd() < 0.5 ? 0 : Math.PI / 2) : (rnd() - 0.5) * 0.9;
  const colore = spec.tipo === "insegna" ? (rnd() < 0.5 ? "255,93,160" : "56,189,248") : undefined;

  return {
    tipo: spec.tipo,
    x,
    y,
    r,
    rot: spec.tipo === "insegna" ? (rnd() - 0.5) * 0.3 : rot,
    fase: rnd() * TAU,
    colore
  };
}

function creaProps(profilo, w, h) {
  const rnd = rng(profilo.seme);
  const out = [];
  for (const spec of profilo.props) {
    for (let i = 0; i < spec.n; i++) out.push(posiziona(spec, w, h, rnd));
  }
  out.sort((a, b) => a.y - b.y);
  return out;
}

const cache = new Map();

/** Profilo visivo completo della mappa (fondo, luci, decorazioni). */
export function stileMappa(mappa) {
  const id = Number(mappa?.id) || 0;
  const w = Number(mappa?.larghezza) || 2600;
  const h = Number(mappa?.lunghezza) || 1600;
  const chiave = `${id}:${w}x${h}`;
  if (cache.has(chiave)) return cache.get(chiave);

  const profilo = STILI[chiaveDi(mappa, id)];
  const stile = {
    chiave: chiaveDi(mappa, id),
    accento: profilo.accento,
    bordo: profilo.bordo,
    tile: profilo.tile(),
    luci: profilo.luci,
    props: creaProps(profilo, w, h),
    _pat: null
  };
  cache.set(chiave, stile);
  return stile;
}

/** Disegna pavimento, luci ambientali, decorazioni e bordo dell'arena. */
export function disegnaSfondo(ctx, stile, world, t, cam, view) {
  if (!stile) return;

  if (!stile._pat) stile._pat = ctx.createPattern(stile.tile, "repeat");
  ctx.fillStyle = stile._pat || "#0a121c";
  ctx.fillRect(0, 0, world.w, world.h);

  /* macchie di luce: danno il colore della mappa */
  stile.luci.forEach((l, i) => {
    const cx = l.x * world.w;
    const cy = l.y * world.h;
    const f = 0.85 + 0.15 * Math.sin(t * 1.2 + i * 2.1);
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, l.r);
    grad.addColorStop(0, `rgba(${l.colore},${l.a * f})`);
    grad.addColorStop(1, `rgba(${l.colore},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, l.r, 0, TAU);
    ctx.fill();
  });

  /* decorazioni, solo quelle dentro la vista */
  const x0 = cam.x - 140;
  const y0 = cam.y - 140;
  const x1 = cam.x + view.w + 140;
  const y1 = cam.y + view.h + 140;
  for (const p of stile.props) {
    if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue;
    const disegna = DISEGNI[p.tipo];
    if (disegna) disegna(ctx, p, t);
  }

  /* bordo dell'arena */
  ctx.strokeStyle = stile.bordo;
  ctx.lineWidth = 5;
  ctx.strokeRect(2.5, 2.5, world.w - 5, world.h - 5);
  ctx.strokeStyle = `${stile.accento}55`;
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, world.w - 28, world.h - 28);
}

/*
 * Utility UI condivise: topbar, navigazione, toast, formattazione.
 */
import { db, live } from "./store.js";

const euro = new Intl.NumberFormat("it-IT");

export const num = (n) => euro.format(Number(n) || 0);

export function durata(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export function data(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("it-IT", { day: "2-digit", month: "short", year: "numeric" });
}

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

let toastTimer = null;
export function toast(msg, tipo = "") {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.className = `show ${tipo}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.className = tipo;
  }, 2600);
}

const VOCI = [
  { key: "home", label: "Home", href: "./index.html", ico: "◎" },
  { key: "gioca", label: "Gioca", href: "./gioca.html", ico: "▶" },
  { key: "missioni", label: "Missioni", href: "./missioni.html", ico: "✦" },
  { key: "negozio", label: "Negozio", href: "./negozio.html", ico: "◈" },
  { key: "inventario", label: "Inventario", href: "./inventario.html", ico: "▣" }
];

function topbarHTML(active, p) {
  const nav = VOCI.map(
    (v) => `<a href="${v.href}" class="${v.key === active ? "active" : ""}">${v.label}</a>`
  ).join("");
  const demo = live ? "" : `<span class="pill demo" title="I dati sono salvati solo in questo browser">DEMO</span>`;
  return `
    <a class="brand" href="./index.html"><span class="dot"></span>ONDA ZERO</a>
    <nav class="nav">${nav}</nav>
    <span class="spacer"></span>
    ${demo}
    <span class="pill gold">🪙 <strong>${num(p.monete)}</strong></span>
    <span class="pill">LV <strong>${p.livello}</strong></span>
    <span class="pill">👤 <strong>${esc(p.username)}</strong></span>
    <button class="btn ghost" id="btn-installa" style="display:none">Installa</button>
  `;
}

function navHTML(active) {
  return VOCI.map(
    (v) => `<a href="${v.href}" class="${v.key === active ? "active" : ""}">${v.ico ? `<span class="ico">${v.ico}</span>` : ""}${v.label}</a>`
  ).join("");
}

/**
 * Monta header e navigazione mobile, verifica la sessione e restituisce il profilo.
 * Se non c'è sessione reindirizza al login e restituisce null.
 */
export async function shell(active) {
  const s = await db.sessione();
  if (!s) {
    location.replace("./accedi.html");
    return null;
  }

  let p;
  try {
    p = await db.profilo();
  } catch (err) {
    toast(err.message || "Errore nel caricamento del profilo", "error");
    return null;
  }

  const top = document.getElementById("app-topbar");
  if (top) top.innerHTML = topbarHTML(active, p);
  const nav = document.getElementById("app-nav");
  if (nav) nav.innerHTML = navHTML(active);

  const btn = document.getElementById("btn-installa");
  if (btn) {
    document.addEventListener("pwa-installabile", () => {
      btn.style.display = "";
    });
    btn.addEventListener("click", async () => {
      const ok = await window.installaPWA?.();
      if (!ok) toast("Su iPhone: Condividi → Aggiungi alla schermata Home");
    });
  }

  return p;
}

export function barra(valore, massimo, label) {
  const v = Math.max(0, Math.min(Number(valore) || 0, Number(massimo) || 0));
  const pc = massimo ? Math.round((v / massimo) * 100) : 0;
  return `
    <div class="progress-label"><span>${esc(label || "Progresso")}</span><span>${num(v)} / ${num(massimo)}</span></div>
    <div class="progress"><i style="width:${pc}%"></i></div>`;
}

export function badge(rarita) {
  const r = String(rarita || "comune").toLowerCase();
  return `<span class="badge ${r}">${esc(r)}</span>`;
}

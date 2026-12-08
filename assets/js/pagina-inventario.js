import { db } from "./store.js";
import { shell, num, barra, esc, badge } from "./ui.js";

const p = await shell("inventario");

if (p) {
  const lista = document.getElementById("lista");
  const sommario = document.getElementById("sommario");
  const occupazione = document.getElementById("occupazione");

  let oggetti = [];
  try {
    oggetti = await db.inventarioOggetti();
  } catch (err) {
    lista.innerHTML = `<div class="empty">${esc(err.message)}</div>`;
  }

  const valoreTot = oggetti.reduce((s, o) => s + Number(o.valore || 0), 0);
  sommario.innerHTML = `${oggetti.length} oggetti · valore stimato <b>${num(valoreTot)}</b> monete · capienza <b>${num(p.capacita)}</b>`;
  occupazione.innerHTML = barra(oggetti.length, p.capacita, "Slot occupati");

  lista.innerHTML = oggetti.length
    ? oggetti.map((o) => `
      <div class="list-row">
        <div class="card-icon">${esc(o.icona)}</div>
        <div class="grow">
          <div class="title">${esc(o.nome)} ${badge(o.rarita)}</div>
          <div class="sub">${esc(o.descrizione || "")}</div>
        </div>
        <div style="text-align:right;white-space:nowrap">
          <div class="title">🪙 ${num(o.valore)}</div>
          <div class="sub">${esc(o.negozio?.nome || "premio missione")}</div>
        </div>
      </div>`).join("")
    : `<div class="empty">Inventario vuoto. Compra qualcosa nel <a href="./negozio.html">negozio</a> o completa una missione.</div>`;
}

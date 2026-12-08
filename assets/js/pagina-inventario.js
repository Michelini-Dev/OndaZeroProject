import { db } from "./store.js";
import { shell, num, barra, esc, badge } from "./ui.js";
import { effetto } from "./oggetti-uso.js";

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

  /* più copie dello stesso oggetto in una sola riga con ×N */
  const gruppi = [];
  for (const o of oggetti) {
    const chiave = o.catalogo_id ?? o.id;
    const g = gruppi.find((x) => x.chiave === chiave);
    if (g) g.quantita += 1;
    else gruppi.push({ chiave, oggetto: o, quantita: 1 });
  }

  lista.innerHTML = gruppi.length
    ? gruppi.map(({ oggetto: o, quantita }) => {
        const eff = effetto(o);
        return `
      <div class="list-row">
        <div class="card-icon">${esc(o.icona)}</div>
        <div class="grow">
          <div class="title">${esc(o.nome)} ${quantita > 1 ? `<span class="pill">×${num(quantita)}</span>` : ""} ${badge(o.rarita)}</div>
          <div class="sub">${esc(o.descrizione || "")}</div>
          <div class="sub">In partita: ${esc(eff.usa)} · ${eff.consumabile ? "consumabile" : "equipaggiabile"}</div>
        </div>
        <div style="text-align:right;white-space:nowrap">
          <div class="title">🪙 ${num(o.valore)}</div>
          <div class="sub">${esc(o.negozio?.nome || "premio missione")}</div>
        </div>
      </div>`;
      }).join("")
    : `<div class="empty">Inventario vuoto. Compra qualcosa nel <a href="./negozio.html">negozio</a> o completa una missione.</div>`;
}

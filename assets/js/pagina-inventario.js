import { db } from "./store.js";
import { shell, num, barra, esc, badge, toast } from "./ui.js";
import { effetto } from "./oggetti-uso.js";

const p = await shell("inventario");

if (p) {
  const lista = document.getElementById("lista");
  const sommario = document.getElementById("sommario");
  const occupazione = document.getElementById("occupazione");

  let oggetti = [];
  let monete = Number(p.monete) || 0;

  function mostraMonete() {
    const pill = document.querySelector(".topbar .pill.gold strong");
    if (pill) pill.textContent = num(monete);
  }

  /* più copie dello stesso oggetto in una sola riga con ×N */
  function gruppi() {
    const g = [];
    for (const o of oggetti) {
      const chiave = o.catalogo_id ?? o.id;
      const riga = g.find((x) => x.chiave === chiave);
      if (riga) riga.quantita += 1;
      else g.push({ chiave, oggetto: o, quantita: 1 });
    }
    return g;
  }

  function render() {
    const valoreTot = oggetti.reduce((s, o) => s + Number(o.valore || 0), 0);
    sommario.innerHTML = `${oggetti.length} oggetti · valore stimato <b>${num(valoreTot)}</b> monete · hai <b>${num(monete)}</b> monete · capienza <b>${num(p.capacita)}</b>`;
    occupazione.innerHTML = barra(oggetti.length, p.capacita, "Slot occupati");
    mostraMonete();

    lista.innerHTML = oggetti.length
      ? gruppi()
          .map(({ oggetto: o, quantita }) => {
            const eff = effetto(o);
            return `
      <div class="list-row">
        <div class="card-icon">${esc(o.icona)}</div>
        <div class="grow">
          <div class="title">${esc(o.nome)} ${quantita > 1 ? `<span class="pill">×${num(quantita)}</span>` : ""} ${badge(o.rarita)}</div>
          <div class="sub">${esc(o.descrizione || "")}</div>
          <div class="sub">In partita: ${esc(eff.usa)} · ${eff.consumabile ? "consumabile" : "equipaggiabile"}</div>
        </div>
        <div class="vendi">
          <div class="title">🪙 ${num(o.valore)}</div>
          <div class="sub">${esc(o.negozio?.nome || "premio missione")}</div>
          <button class="btn" data-vendi="${o.id}">Vendi</button>
        </div>
      </div>`;
          })
          .join("")
      : `<div class="empty">Inventario vuoto. Compra qualcosa nel <a href="./negozio.html">negozio</a> o completa una missione.</div>`;
  }

  lista.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-vendi]");
    if (!btn) return;
    const id = Number(btn.dataset.vendi);
    const o = oggetti.find((x) => x.id === id);
    if (!o) return;
    if (!confirm(`Vendere ${o.nome} per ${num(o.valore)} monete?`)) return;

    btn.disabled = true;
    try {
      const r = await db.vendiOggetto(id);
      monete = Number(r?.monete ?? monete + Number(o.valore || 0));
      oggetti = oggetti.filter((x) => x.id !== id);
      toast(`${o.nome} venduto · +${num(o.valore)} monete`, "ok");
      render();
    } catch (err) {
      toast(err.message, "error");
      btn.disabled = false;
    }
  });

  try {
    oggetti = await db.inventarioOggetti();
  } catch (err) {
    lista.innerHTML = `<div class="empty">${esc(err.message)}</div>`;
  }
  render();
}

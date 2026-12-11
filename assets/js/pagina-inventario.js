import { db } from "./store.js";
import { shell, num, barra, esc, badge, toast } from "./ui.js";
import { effetto } from "./oggetti-uso.js";

const p = await shell("inventario");

if (p) {
  const lista = document.getElementById("lista");
  const sommario = document.getElementById("sommario");
  const occupazione = document.getElementById("occupazione");
  const saldoInv = document.getElementById("saldo-inv");
  const asideSlot = document.getElementById("aside-slot");
  const asideValore = document.getElementById("aside-valore");
  const asideMonete = document.getElementById("aside-monete");

  let oggetti = [];
  let monete = Number(p.monete) || 0;

  function mostraMonete() {
    const pill = document.querySelector(".topbar .pill.gold strong");
    if (pill) pill.textContent = num(monete);
    if (saldoInv) saldoInv.textContent = num(monete);
    if (asideMonete) asideMonete.textContent = num(monete);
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
    sommario.innerHTML = `${oggetti.length} oggetti · valore <b>${num(valoreTot)}</b> monete · capienza <b>${num(p.capacita)}</b> slot`;
    occupazione.innerHTML = barra(oggetti.length, p.capacita, "Slot occupati");
    if (asideSlot) asideSlot.textContent = `${num(oggetti.length)} / ${num(p.capacita)}`;
    if (asideValore) asideValore.textContent = num(valoreTot);
    mostraMonete();

    lista.innerHTML = oggetti.length
      ? gruppi()
          .map(({ oggetto: o, quantita }) => {
            const eff = effetto(o);
            return `
      <tr>
        <td>
          <div class="nm">
            <span class="card-icon" style="font-size:18px">${esc(o.icona)}</span>
            <span>${esc(o.nome)}${quantita > 1 ? ` <span class="pill">×${num(quantita)}</span>` : ""} ${badge(o.rarita)}</span>
          </div>
        </td>
        <td>${eff.consumabile ? "Consumabile" : "Equipaggiabile"}</td>
        <td>
          <div>${esc(o.descrizione || "—")}</div>
          <div class="hint">In partita: ${esc(eff.usa)}</div>
        </td>
        <td class="num">🪙 ${num(o.valore)}</td>
        <td class="act"><button class="btn" data-vendi="${o.id}">Vendi</button></td>
      </tr>`;
          })
          .join("")
      : `<tr><td colspan="5">
          <div class="empty">Inventario vuoto. Compra qualcosa nel <a href="./negozio.html">negozio</a> o completa una missione.</div>
        </td></tr>`;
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
    lista.innerHTML = `<tr><td colspan="5"><div class="empty">${esc(err.message)}</div></td></tr>`;
  }
  render();
}

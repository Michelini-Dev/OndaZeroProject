import { db } from "./store.js";
import { shell, num, esc, badge, toast } from "./ui.js";

/* Il tipo nel database resta quello dell'enum (armi, skin, consumabili, misto):
   qui si sceglie come si legge in pagina. */
const TIPI = { armi: "armi", skin: "armature", consumabili: "consumabili", misto: "misto" };
const nomeTipo = (tipo) => TIPI[tipo] || tipo || "";

const p = await shell("negozio");

if (p) {
  const vetrina = document.getElementById("vetrina");
  const saldo = document.getElementById("saldo");
  const saldoNum = document.getElementById("saldo-num");
  const q = document.getElementById("q");
  const tabs = document.getElementById("tabs-negozi");
  const asideNegozi = document.getElementById("aside-negozi");

  let oggetti = [];
  let scelto = "";

  try {
    oggetti = await db.oggettiNegozio();
  } catch (err) {
    vetrina.innerHTML = `<div class="empty">${esc(err.message)}</div>`;
  }

  const monete = Number(p.monete) || 0;
  saldo.innerHTML = `Hai <b>${num(monete)}</b> monete · inventario ${num(p.occupati)}/${num(p.capacita)} slot occupati`;
  if (saldoNum) saldoNum.textContent = num(monete);

  /* punti vendita, nell'ordine in cui arrivano dal database */
  const punti = [];
  oggetti.forEach((o) => {
    const nome = o.negozio?.nome || "Altri oggetti";
    if (!punti.some((x) => x.nome === nome)) punti.push({ nome, tipo: o.negozio?.tipo || "", numero: 0 });
    punti.find((x) => x.nome === nome).numero += 1;
  });

  function renderTabs() {
    if (!tabs) return;
    const voci = [{ nome: "", testo: "Tutti" }, ...punti.map((x) => ({ nome: x.nome, testo: x.nome }))];
    tabs.innerHTML = voci
      .map((v) => `<button type="button" role="tab" data-negozio="${esc(v.nome)}" class="${v.nome === scelto ? "on" : ""}">${esc(v.testo)}</button>`)
      .join("");
  }

  if (asideNegozi) {
    asideNegozi.innerHTML = punti.length
      ? punti.map((x) => `<div>${esc(x.nome)} <b>${num(x.numero)}</b> ${x.numero === 1 ? "oggetto" : "oggetti"}</div>`).join("")
      : `<div>Nessun punto vendita.</div>`;
  }

  /* Riga di un oggetto in vendita. */
  function riga(o, pieno) {
    const max = Math.max(1, Number(o.acquisti_max_giorno ?? 1));
    const rimasti = Math.max(0, max - Number(o.comprati_oggi ?? 0));
    const esaurito = rimasti === 0;
    const puoi = monete >= o.valore && !pieno && !esaurito;
    const motivo = esaurito
      ? "Esaurito per oggi"
      : pieno
        ? "Inventario pieno"
        : monete < o.valore
          ? "Monete insufficienti"
          : "Acquista";
    return `
      <div class="row-item">
        <span class="card-icon" style="font-size:18px">${esc(o.icona)}</span>
        <div class="grow">
          <div class="nm">${esc(o.nome)}</div>
          <div class="mt">${esc(o.descrizione || nomeTipo(o.negozio?.tipo))}</div>
        </div>
        <div class="end">
          ${badge(o.rarita)}
          <span class="mt" title="Acquisti possibili oggi">${num(rimasti)}/${num(max)} oggi</span>
          <span class="price">🪙 ${num(o.valore)}</span>
          <button class="btn ${puoi ? "primary" : ""}" data-acquista="${o.id}" ${puoi ? "" : "disabled"}>${esc(motivo)}</button>
        </div>
      </div>`;
  }

  function render() {
    const testo = q.value.trim().toLowerCase();
    const lista = oggetti.filter((o) => {
      const matchTesto = !testo || String(o.nome).toLowerCase().includes(testo) || String(o.descrizione || "").toLowerCase().includes(testo);
      const matchNegozio = !scelto || (o.negozio?.nome || "Altri oggetti") === scelto;
      return matchTesto && matchNegozio;
    });

    const pieno = p.occupati >= p.capacita;

    if (!lista.length) {
      vetrina.innerHTML = `<div class="empty">Nessun oggetto con questi filtri.</div>`;
      return;
    }

    /* Una sezione per ogni negozio: gli oggetti restano divisi per punto vendita. */
    const gruppi = new Map();
    lista.forEach((o) => {
      const nome = o.negozio?.nome || "Altri oggetti";
      if (!gruppi.has(nome)) gruppi.set(nome, { tipo: o.negozio?.tipo || "", oggetti: [] });
      gruppi.get(nome).oggetti.push(o);
    });

    vetrina.innerHTML = Array.from(gruppi, ([nome, g]) => `
      <section class="negozio-gruppo">
        <div class="section-title">
          <h2>${esc(nome)}</h2>
          <span>${g.oggetti.length} ${g.oggetti.length === 1 ? "oggetto" : "oggetti"}${g.tipo ? ` · ${esc(nomeTipo(g.tipo))}` : ""}</span>
        </div>
        <div class="rows">
          ${g.oggetti.map((o) => riga(o, pieno)).join("")}
        </div>
      </section>`).join("");

    vetrina.querySelectorAll("[data-acquista]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        try {
          const r = await db.compraOggetto(Number(btn.dataset.acquista));
          toast(`Acquisto registrato · ${num(r.monete)} monete rimaste`, "ok");
          setTimeout(() => location.reload(), 700);
        } catch (err) {
          toast(err.message, "error");
          btn.disabled = false;
        }
      });
    });
  }

  tabs?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-negozio]");
    if (!btn) return;
    scelto = btn.dataset.negozio;
    renderTabs();
    render();
  });

  q.addEventListener("input", render);
  renderTabs();
  render();
}

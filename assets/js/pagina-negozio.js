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
  const q = document.getElementById("q");
  const fNegozio = document.getElementById("f-negozio");

  let oggetti = [];
  try {
    oggetti = await db.oggettiNegozio();
  } catch (err) {
    vetrina.innerHTML = `<div class="empty">${esc(err.message)}</div>`;
  }

  saldo.innerHTML = `Hai <b>${num(p.monete)}</b> monete · inventario ${num(p.occupati)}/${num(p.capacita)} slot`;

  const negozi = new Map();
  oggetti.forEach((o) => {
    if (o.negozio) negozi.set(o.negozio.nome, o.negozio.nome);
  });
  negozi.forEach((nome) => {
    const opt = document.createElement("option");
    opt.value = nome;
    opt.textContent = nome;
    fNegozio.appendChild(opt);
  });

  /* Scheda di un singolo oggetto. Il negozio è scritto nel titolo della sezione. */
  function scheda(o, pieno) {
    const max = Math.max(1, Number(o.acquisti_max_giorno ?? 1));
    const rimasti = Math.max(0, max - Number(o.comprati_oggi ?? 0));
    const esaurito = rimasti === 0;
    const puoi = p.monete >= o.valore && !pieno && !esaurito;
    const motivo = esaurito
      ? "Esaurito per oggi"
      : pieno
        ? "Inventario pieno"
        : p.monete < o.valore
          ? "Monete insufficienti"
          : "";
    return `
      <div class="card">
        <div class="card-top">
          <div><h3>${esc(o.nome)}</h3><p>${esc(o.descrizione || "")}</p></div>
          <div class="card-icon">${esc(o.icona)}</div>
        </div>
        <div class="meta">
          <span title="Acquisti possibili oggi">📦 <b>${rimasti}</b>/${max} oggi</span>
          ${badge(o.rarita)}
        </div>
        <div class="spread" style="margin-top:14px">
          <span class="pill gold">🪙 <strong>${num(o.valore)}</strong></span>
          <button class="btn ${puoi ? "primary" : ""}" data-acquista="${o.id}" ${puoi ? "" : "disabled"}>
            ${puoi ? "Acquista" : esc(motivo)}
          </button>
        </div>
      </div>`;
  }

  function render() {
    const testo = q.value.trim().toLowerCase();
    const negozio = fNegozio.value;
    const lista = oggetti.filter((o) => {
      const matchTesto = !testo || String(o.nome).toLowerCase().includes(testo) || String(o.descrizione || "").toLowerCase().includes(testo);
      const matchNegozio = !negozio || o.negozio?.nome === negozio;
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
        <div class="grid">
          ${g.oggetti.map((o) => scheda(o, pieno)).join("")}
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

  q.addEventListener("input", render);
  fNegozio.addEventListener("input", render);
  render();
}

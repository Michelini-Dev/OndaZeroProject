import { db } from "./store.js";
import { shell, num, barra, esc, badge, toast } from "./ui.js";

const p = await shell("missioni");

if (p) {
  const q = document.getElementById("q");
  const fMappa = document.getElementById("f-mappa");
  const fStato = document.getElementById("f-stato");
  const risultati = document.getElementById("risultati");
  const conteggio = document.getElementById("conteggio");

  let missioni = [];
  try {
    missioni = await db.missioni();
  } catch (err) {
    risultati.innerHTML = `<div class="empty">${esc(err.message)}</div>`;
    conteggio.textContent = "";
  }

  /* filtro per mappa costruito dai dati (entità MAPPA) */
  const mappe = new Map();
  missioni.forEach((m) => {
    if (m.mappa) mappe.set(m.mappa.id ?? m.mappa_id, m.mappa.nome);
  });
  mappe.forEach((nome, id) => {
    const opt = document.createElement("option");
    opt.value = String(id);
    opt.textContent = nome;
    fMappa.appendChild(opt);
  });

  function card(m) {
    const fatto = m.progresso || 0;
    const obiettivo = Number(m.quantita_obiettivo) || 0;
    return `
      <a class="card link" href="./missione.html?id=${m.id}">
        <div class="card-top">
          <div>
            <h3>${esc(m.titolo)}</h3>
            <p>${esc(m.descrizione)}</p>
          </div>
          <div class="card-icon">${m.completata ? "✅" : "✦"}</div>
        </div>
        <div class="meta">
          <span>🗺️ <b>${esc(m.mappa?.nome || "—")}</b></span>
          <span>🪙 <b>${num(m.premio_monete)}</b></span>
          <span>⚡ <b>${num(m.premio_xp)}</b> xp</span>
          ${m.completata ? `<span class="badge done">completata</span>` : ""}
        </div>
        <div style="margin-top:12px">${barra(fatto, obiettivo, "Avanzamento")}</div>
      </a>`;
  }

  function render() {
    const testo = q.value.trim().toLowerCase();
    const mappa = fMappa.value;
    const stato = fStato.value;

    const filtrate = missioni.filter((m) => {
      const matchTesto =
        !testo ||
        String(m.titolo).toLowerCase().includes(testo) ||
        String(m.descrizione || "").toLowerCase().includes(testo);
      const matchMappa = !mappa || String(m.mappa?.id ?? m.mappa_id) === mappa;
      const matchStato =
        !stato || (stato === "chiuse" ? m.completata : !m.completata);
      return matchTesto && matchMappa && matchStato;
    });

    conteggio.textContent = `${filtrate.length} missioni trovate su ${missioni.length}`;
    risultati.innerHTML = filtrate.length
      ? filtrate.map(card).join("")
      : `<div class="empty">Nessun risultato. Prova a cambiare i filtri.</div>`;
  }

  [q, fMappa, fStato].forEach((el) => el.addEventListener("input", render));
  render();
}

if (p === null) toast("Sessione scaduta");

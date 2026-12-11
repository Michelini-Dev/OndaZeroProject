import { db } from "./store.js";
import { shell, num, esc, toast } from "./ui.js";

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
    risultati.innerHTML = `<div class="row-item"><div class="grow"><div class="mt">${esc(err.message)}</div></div></div>`;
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

  function riga(m) {
    const fatto = Number(m.progresso) || 0;
    const obiettivo = Number(m.quantita_obiettivo) || 0;
    const pc = obiettivo ? Math.min(100, Math.round((fatto / obiettivo) * 100)) : 0;
    return `
      <a class="row-item" href="./missione.html?id=${m.id}">
        <div class="grow">
          <div class="nm">${esc(m.titolo)} ${m.completata ? `<span class="badge done">completata</span>` : ""}</div>
          <div class="mt">${esc(m.descrizione)}</div>
          <div class="mt">${esc(m.mappa?.nome || "—")} · ${num(fatto)}/${num(obiettivo)} uccisioni · ${pc}%</div>
          <div class="progress" style="margin-top:8px;max-width:320px"><i style="width:${pc}%"></i></div>
        </div>
        <div class="end">
          <span class="price">🪙 ${num(m.premio_monete)}</span>
          <span class="mt">${num(m.premio_xp)} xp</span>
          <span class="chev">›</span>
        </div>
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

    conteggio.textContent = `${filtrate.length} su ${missioni.length}`;
    risultati.innerHTML = filtrate.length
      ? filtrate.map(riga).join("")
      : `<div class="row-item"><div class="grow"><div class="mt">Nessun risultato. Prova a cambiare i filtri.</div></div></div>`;
  }

  [q, fMappa, fStato].forEach((el) => el.addEventListener("input", render));
  render();
}

if (p === null) toast("Sessione scaduta");

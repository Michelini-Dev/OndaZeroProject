import { db } from "./store.js";
import { shell, num, barra, esc, badge } from "./ui.js";

const p = await shell("missioni");

if (p) {
  const id = new URLSearchParams(location.search).get("id");
  const contenuto = document.getElementById("contenuto");
  const azioni = document.getElementById("azioni");

  if (!id) {
    document.getElementById("titolo").textContent = "Missione non indicata";
    contenuto.innerHTML = `<div class="empty">Apri una missione dall'elenco. <a href="./missioni.html">Vai all'elenco</a></div>`;
  } else {
    let m = null;
    try {
      m = await db.missione(id);
    } catch (err) {
      contenuto.innerHTML = `<div class="empty">${esc(err.message)}</div>`;
    }

    if (!m) {
      document.getElementById("titolo").textContent = "Missione inesistente";
      contenuto.innerHTML = `<div class="empty">Nessuna missione con id ${esc(id)}. <a href="./missioni.html">Torna all'elenco</a></div>`;
    } else {
      const obiettivo = Number(m.quantita_obiettivo) || 0;
      const fatto = Number(m.progresso) || 0;

      document.title = `Onda Zero · ${m.titolo}`;
      document.getElementById("titolo").textContent = m.titolo;
      document.getElementById("descrizione").textContent = m.descrizione || "";
      azioni.innerHTML = `
        <a class="btn primary" href="./gioca.html?missione=${m.id}&mappa=${m.mappa?.id ?? m.mappa_id}">▶ Gioca questa missione</a>
        <a class="btn ghost" href="./missioni.html">Elenco missioni</a>
        ${m.completata ? `<span class="badge done">completata</span>` : ""}`;

      const premi = (m.offerte || []).map((o) => `
        <div class="list-row">
          <div class="card-icon">${esc(o.oggetto.icona)}</div>
          <div class="grow">
            <div class="title">${esc(o.oggetto.nome)} <span class="hint">×${num(o.quantita)}</span></div>
            <div class="sub">${esc(o.oggetto.descrizione || "")}</div>
          </div>
          ${badge(o.oggetto.rarita)}
        </div>`).join("");

      contenuto.innerHTML = `
        <div class="card">
          <div class="card-top">
            <div><h3>Obiettivo</h3><p>Elimina ${num(obiettivo)} nemici in una sola partita cumulativa.</p></div>
            <div class="card-icon">🎯</div>
          </div>
          <div style="margin-top:14px">${barra(fatto, obiettivo, "Avanzamento")}</div>
          <div class="meta">
            <span>ricompensa <b>${num(m.premio_monete)}</b> monete</span>
            <span><b>${num(m.premio_xp)}</b> xp</span>
          </div>
        </div>

        <div class="card">
          <div class="card-top">
            <div><h3>Mappa</h3><p>${esc(m.mappa?.descrizione || "Nessuna mappa associata")}</p></div>
            <div class="card-icon">🗺️</div>
          </div>
          <div class="meta">
            <span><b>${esc(m.mappa?.nome || "—")}</b></span>
            ${m.mappa ? `<span>${num(m.mappa.larghezza)} × ${num(m.mappa.lunghezza)} unità</span>` : ""}
          </div>
        </div>

        <div class="card">
          <div class="card-top">
            <div><h3>Premi oggetto</h3><p>${premi ? "Assegnati al primo completamento, se c'è spazio in inventario." : "Nessun oggetto in palio."}</p></div>
            <div class="card-icon">🎁</div>
          </div>
          <div class="list" style="margin-top:12px">${premi || `<div class="empty">Solo monete ed esperienza.</div>`}</div>
        </div>`;
    }
  }
}

import { db } from "./store.js";
import { shell, num, esc, badge } from "./ui.js";

const p = await shell("missioni");

if (p) {
  const id = new URLSearchParams(location.search).get("id");
  const contenuto = document.getElementById("contenuto");
  const azioni = document.getElementById("azioni");
  const payout = document.getElementById("payout");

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
      const pc = obiettivo ? Math.min(100, Math.round((fatto / obiettivo) * 100)) : 0;

      document.title = `Onda Zero · ${m.titolo}`;
      document.getElementById("briciola").textContent = m.titolo;
      document.getElementById("occhiello").textContent = `${m.mappa?.nome || "Mappa"} · contratto`;
      document.getElementById("titolo").textContent = m.titolo;
      document.getElementById("descrizione").textContent = m.descrizione || "";

      /* premi in palio: oggetti assegnati al primo completamento */
      const premi = (m.offerte || []).map((o) => `
        <div class="row-item">
          <span class="card-icon" style="font-size:18px">${esc(o.oggetto.icona)}</span>
          <div class="grow">
            <div class="nm">${esc(o.oggetto.nome)} <span class="hint">×${num(o.quantita)}</span></div>
            <div class="mt">${esc(o.oggetto.descrizione || "")}</div>
          </div>
          ${badge(o.oggetto.rarita)}
        </div>`).join("");

      payout.innerHTML = `
        <div class="payout-num">🪙 ${num(m.premio_monete)}</div>
        <div class="hint">monete · ${num(m.premio_xp)} xp</div>
        ${premi ? `<div class="aside-list" style="margin-top:12px">${(m.offerte || []).map((o) => `<div><b>${esc(o.oggetto.nome)}</b> ×${num(o.quantita)}</div>`).join("")}</div>` : ""}`;

      azioni.innerHTML = `
        <a class="btn primary block" href="./gioca.html?missione=${m.id}&mappa=${m.mappa?.id ?? m.mappa_id}">▶ Prepara la partita</a>
        <a class="btn block" href="./missioni.html">Torna alle missioni</a>
        ${m.completata ? `<span class="badge done">completata</span>` : ""}`;

      /* dodici segmenti come nel riferimento: uno per ogni decimo circa */
      const passi = 12;
      const accesi = Math.round((Math.min(fatto, obiettivo) / (obiettivo || 1)) * passi);

      contenuto.innerHTML = `
        <div class="card">
          <div class="card-top">
            <div><h3>Obiettivo</h3><p>Elimina ${num(obiettivo)} nemici in una sola partita cumulativa.</p></div>
            <div class="card-icon">🎯</div>
          </div>
          <div class="segs">
            ${Array.from({ length: passi }, (_, i) => `<i class="${i < accesi ? "on" : ""}"></i>`).join("")}
          </div>
          <div class="meta">
            <span><b>${num(fatto)}</b> / ${num(obiettivo)} uccisioni</span>
            <span><b>${pc}%</b></span>
          </div>
        </div>

        <div class="card" style="margin-top:14px">
          <div class="card-top">
            <div><h3>Mappa</h3><p>${esc(m.mappa?.descrizione || "Nessuna mappa associata")}</p></div>
            <div class="card-icon">🗺️</div>
          </div>
          <div class="meta">
            <span><b>${esc(m.mappa?.nome || "—")}</b></span>
            ${m.mappa ? `<span>${num(m.mappa.larghezza)} × ${num(m.mappa.lunghezza)} unità</span>` : ""}
          </div>
        </div>

        <div class="card" style="margin-top:14px">
          <div class="card-top">
            <div><h3>Premi oggetto</h3><p>${premi ? "Assegnati al primo completamento, se c'è spazio in inventario." : "Nessun oggetto in palio."}</p></div>
            <div class="card-icon">🎁</div>
          </div>
          ${premi
            ? `<div class="rows" style="margin-top:14px">${premi}</div>`
            : `<div class="empty" style="margin-top:14px">Solo monete ed esperienza.</div>`}
        </div>`;
    }
  }
}

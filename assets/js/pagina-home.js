import { db } from "./store.js";
import { shell, num, barra, esc, badge, data, toast } from "./ui.js";

/* Colori proposti per il personaggio (il server accetta #rrggbb). */
const COLORI = ["#38bdf8", "#22e6a1", "#c8e36a", "#ffc857", "#ff9f43", "#ff5d9e", "#a78bfa", "#ff5d5d"];

const p = await shell("home");
if (p) {
  const st = p.statistiche || {};
  const xp = p.esperienza % 1000;
  const coloreAttuale = String(p.colore || "#38bdf8").toLowerCase();

  document.getElementById("hero-nome").textContent = p.username;
  document.getElementById("hero-sub").innerHTML =
    `Livello <b>${num(p.livello)}</b> · ${num(p.monete)} monete · ` +
    (p.gruppo ? `gilda <b>${esc(p.gruppo.nome)}</b>` : "nessuna gilda");

  document.getElementById("kpis").innerHTML = `
    <div class="kpi"><div class="label">Partite giocate</div><div class="value">${num(st.partite_giocate)}</div></div>
    <div class="kpi"><div class="label">Uccisioni totali</div><div class="value">${num(st.uccisioni_totali)}</div></div>
    <div class="kpi"><div class="label">Record ondata</div><div class="value">${num(st.ondata_record)}</div></div>
    <div class="kpi"><div class="label">Punti totali</div><div class="value">${num(st.punti_totali)}</div></div>
    <div class="kpi">
      <div class="label">Esperienza</div>
      <div class="value">${num(p.esperienza)} <small>xp</small></div>
      ${barra(xp, 1000, `Livello ${p.livello} → ${Number(p.livello) + 1}`)}
    </div>`;

  /* Missioni attive */
  try {
    const tutte = await db.missioni();
    const aperte = tutte.filter((m) => !m.completata).slice(0, 3);
    document.getElementById("missioni-hint").textContent =
      `${aperte.length} da completare su ${tutte.length}`;
    document.getElementById("missioni-attive").innerHTML = aperte.length
      ? aperte.map((m) => `
        <a class="card link" href="./missione.html?id=${m.id}">
          <div class="card-top">
            <div><h3>${esc(m.titolo)}</h3><p>${esc(m.descrizione)}</p></div>
            <div class="card-icon">✦</div>
          </div>
          <div class="meta">
            <span>🗺️ <b>${esc(m.mappa?.nome || "—")}</b></span>
            <span>🎯 <b>${num(m.quantita_obiettivo)}</b> uccisioni</span>
            <span>🪙 <b>${num(m.premio_monete)}</b></span>
          </div>
        </a>`).join("")
      : `<div class="empty">Nessuna missione da completare: hai chiuso tutte. <a href="./gioca.html">Vai in arena</a>.</div>`;
  } catch (err) {
    document.getElementById("missioni-attive").innerHTML = `<div class="empty">${esc(err.message)}</div>`;
  }

  /* Vetrina negozio */
  try {
    const oggetti = await db.oggettiNegozio();
    document.getElementById("vetrina").innerHTML = oggetti.slice(0, 3).map((o) => `
      <a class="card link" href="./negozio.html">
        <div class="card-top">
          <div><h3>${esc(o.nome)}</h3><p>${esc(o.negozio?.nome || "")}</p></div>
          <div class="card-icon">${esc(o.icona)}</div>
        </div>
        <div class="meta"><span>🪙 <b>${num(o.valore)}</b></span>${badge(o.rarita)}</div>
      </a>`).join("") || `<div class="empty">Negozio vuoto.</div>`;
  } catch (err) {
    document.getElementById("vetrina").innerHTML = `<div class="empty">${esc(err.message)}</div>`;
  }

  /* Profilo */
  document.getElementById("profilo").innerHTML = `
    <div class="card">
      <div class="card-top">
        <div><h3>Gilda</h3><p>${p.gruppo ? esc(p.gruppo.nome) : "Nessuna gilda"}</p></div>
        <div class="card-icon">🛰️</div>
      </div>
      <div class="meta">
        ${p.gruppo ? `<span>codice invito <b>${esc(p.gruppo.codice_invito)}</b></span>
        <span><b>${num(p.gruppo.membri_max)}</b> membri max</span>` : ""}
      </div>
      <div class="row" style="margin-top:12px">
        <a class="btn ghost" href="./gilda.html">${p.gruppo ? "Gestisci gilda" : "Crea o entra in una gilda"}</a>
      </div>
    </div>
    <div class="card">
      <div class="card-top">
        <div><h3>Inventario</h3><p>${num(p.occupati)} oggetti su ${num(p.capacita)} slot</p></div>
        <div class="card-icon">🎒</div>
      </div>
      ${barra(p.occupati, p.capacita, "Occupazione")}
      <div class="row" style="margin-top:12px"><a class="btn ghost" href="./inventario.html">Apri inventario</a></div>
    </div>
    <div class="card">
      <div class="card-top">
        <div><h3>Account</h3><p>registrato il ${data(p.data_registrazione)}</p></div>
        <div class="card-icon">👤</div>
      </div>
      <div class="meta"><span>Colore del personaggio</span></div>
      <div class="colori" id="colori">
        ${COLORI.map((c) => `<button type="button" class="swatch${c === coloreAttuale ? " on" : ""}" data-colore="${c}" style="--c:${c}" aria-label="Colore ${c}"></button>`).join("")}
      </div>
      <div class="row" style="margin-top:12px"><a class="btn ghost" href="./accedi.html">Cambia utente</a></div>
    </div>`;

  const colori = document.getElementById("colori");
  colori?.addEventListener("click", async (e) => {
    const scelta = e.target.closest("button[data-colore]");
    if (!scelta) return;
    const c = scelta.dataset.colore;
    try {
      await db.impostaColore(c);
      p.colore = c;
      colori.querySelectorAll(".swatch").forEach((s) => s.classList.toggle("on", s.dataset.colore === c));
      toast(`Colore salvato: ${c}`, "ok");
    } catch (err) {
      toast(err.message || "Colore non salvato", "error");
    }
  });
}

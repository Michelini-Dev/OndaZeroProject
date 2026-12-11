import { db } from "./store.js";
import { shell, num, barra, esc, badge, data, toast } from "./ui.js";

/* Colori proposti per il personaggio (il server accetta #rrggbb). */
const COLORI = ["#38bdf8", "#22e6a1", "#c8e36a", "#ffc857", "#ff9f43", "#ff5d9e", "#a78bfa", "#ff5d5d"];

const p = await shell("home");
if (p) {
  const st = p.statistiche || {};
  const xp = p.esperienza % 1000;
  const livello = Number(p.livello) || 1;
  const coloreAttuale = String(p.colore || "#38bdf8").toLowerCase();

  document.getElementById("hero-nome").textContent = p.username;
  document.getElementById("hero-eyebrow").textContent =
    `Record ondata · ${num(st.ondata_record)} · livello ${num(livello)}`;
  document.getElementById("hero-sub").innerHTML =
    `${num(p.monete)} monete · ${num(p.occupati)}/${num(p.capacita)} slot usati · ` +
    (p.gruppo ? `gilda <b>${esc(p.gruppo.nome)}</b>` : "nessuna gilda");

  /* riga di statistiche sotto il titolo */
  document.getElementById("kpis").innerHTML = `
    <div class="stat"><div class="k">Partite giocate</div><div class="v">${num(st.partite_giocate)}</div></div>
    <div class="stat"><div class="k">Uccisioni totali</div><div class="v">${num(st.uccisioni_totali)}</div></div>
    <div class="stat"><div class="k">Record ondata</div><div class="v">${num(st.ondata_record)}</div></div>
    <div class="stat"><div class="k">Punti totali</div><div class="v">${num(st.punti_totali)}</div></div>
    <div class="stat"><div class="k">Esperienza</div><div class="v">${num(p.esperienza)} <small>xp</small></div></div>`;

  document.getElementById("stato").innerHTML = `
    <div>Livello <b>${num(livello)}</b> · esperienza <b>${num(xp)}</b>/1000</div>
    <div>Monete <b>${num(p.monete)}</b></div>
    <div>Inventario <b>${num(p.occupati)} / ${num(p.capacita)}</b></div>
    <div style="padding-bottom:0">${barra(xp, 1000, `Verso il livello ${livello + 1}`)}</div>`;

  /* Missioni attive */
  try {
    const tutte = await db.missioni();
    const aperte = tutte.filter((m) => !m.completata).slice(0, 3);
    document.getElementById("missioni-hint").textContent =
      `${aperte.length} da completare su ${tutte.length}`;
    document.getElementById("missioni-attive").innerHTML = aperte.length
      ? aperte.map((m) => `
        <a class="row-item" href="./missione.html?id=${m.id}">
          <div class="grow">
            <div class="nm">${esc(m.titolo)}</div>
            <div class="mt">${esc(m.mappa?.nome || "—")} · ${num(m.progresso || 0)}/${num(m.quantita_obiettivo)} uccisioni</div>
          </div>
          <div class="end">
            <span class="price">🪙 ${num(m.premio_monete)}</span>
            <span class="chev">›</span>
          </div>
        </a>`).join("")
      : `<div class="row-item"><div class="grow"><div class="mt">Nessuna missione da completare: hai chiuso tutte. <a href="./gioca.html">Vai in arena</a>.</div></div></div>`;
  } catch (err) {
    document.getElementById("missioni-attive").innerHTML =
      `<div class="row-item"><div class="grow"><div class="mt">${esc(err.message)}</div></div></div>`;
  }

  /* Vetrina negozio */
  try {
    const oggetti = await db.oggettiNegozio();
    document.getElementById("vetrina").innerHTML = oggetti.slice(0, 3).map((o) => `
      <a class="row-item" href="./negozio.html">
        <div class="grow">
          <div class="nm">${esc(o.nome)}</div>
          <div class="mt">${esc(o.negozio?.nome || "")} · ${esc(o.descrizione || "")}</div>
        </div>
        <div class="end">
          <span class="price">🪙 ${num(o.valore)}</span>
          <span class="chev">›</span>
        </div>
      </a>`).join("") ||
      `<div class="row-item"><div class="grow"><div class="mt">Negozio vuoto.</div></div></div>`;
  } catch (err) {
    document.getElementById("vetrina").innerHTML =
      `<div class="row-item"><div class="grow"><div class="mt">${esc(err.message)}</div></div></div>`;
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

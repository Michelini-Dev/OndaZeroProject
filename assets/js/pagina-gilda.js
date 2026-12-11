import { db } from "./store.js";
import { shell, num, esc, toast } from "./ui.js";

/*
 * Se la pagina non si avvia entro 15 s (script mancante, rete lenta, sessione
 * che non risponde), mostra un errore con "Riprova" invece di restare ferma
 * sul testo "Recupero della gilda…".
 */
const attesa = setTimeout(() => {
  const stato = document.getElementById("gilda-stato");
  if (!stato || stato.dataset.pronto) return;
  stato.innerHTML =
    'La gilda non risponde. Controlla la connessione e ricarica la pagina. <button class="btn ghost" id="btn-ricarica">Riprova</button>';
  document.getElementById("btn-ricarica")?.addEventListener("click", () => location.reload());
}, 15000);

let p = null;
try {
  p = await shell("gilda");
} catch (err) {
  const stato = document.getElementById("gilda-stato");
  if (stato) stato.textContent = err.message || String(err);
}
clearTimeout(attesa);

if (p) {
  const stato = document.getElementById("gilda-stato");
  const contenuto = document.getElementById("gilda-contenuto");
  const membriBox = document.getElementById("membri");
  const membriHint = document.getElementById("membri-hint");
  const classificaBox = document.getElementById("classifica-gilde");

  let gruppo = p.gruppo;

  /* dati della gilda: affiancati in orizzontale, con le azioni a destra */
  function riepilogoHTML() {
    return `
      <div class="gilda-info">
        <div class="stat">
          <div class="k">Codice invito</div>
          <div class="v codice">${esc(gruppo.codice_invito)}</div>
        </div>
        <div class="stat">
          <div class="k">Membri</div>
          <div class="v">${num(gruppo.membri_max)} max</div>
        </div>
      </div>
      <div class="row">
        <button class="btn ghost" id="btn-copia">Copia codice</button>
        <a class="btn primary" href="./gioca.html">▶ Arena di gilda</a>
      </div>`;
  }

  function azioniHTML() {
    return `
      <div class="card" style="grid-column:1/-1">
        <div class="card-top">
          <div><h3>Uscire dalla gilda</h3><p>Se resti l'unico membro, la gilda viene cancellata.</p></div>
          <div class="card-icon">🚪</div>
        </div>
        <div class="row" style="margin-top:14px">
          <button class="btn danger" id="btn-esci">Esci dalla gilda</button>
        </div>
      </div>`;
  }

  function senzaHTML() {
    return `
      <div class="card">
        <div class="card-top">
          <div><h3>Crea una gilda</h3><p>Diventi capogilda e ricevi un codice invito da condividere.</p></div>
          <div class="card-icon">✦</div>
        </div>
        <label class="field">
          <span>Nome della gilda</span>
          <input type="text" id="nome-gilda" maxlength="40" placeholder="Es. Sentinelle del Bastione" autocomplete="off">
        </label>
        <button class="btn primary block" id="btn-crea">Crea gilda</button>
      </div>
      <div class="card">
        <div class="card-top">
          <div><h3>Entra con un codice</h3><p>Chiedi il codice invito a chi ha già creato la gilda.</p></div>
          <div class="card-icon">🔑</div>
        </div>
        <label class="field">
          <span>Codice invito</span>
          <input type="text" id="codice-gilda" maxlength="12" placeholder="ABCD-123" autocomplete="off">
        </label>
        <button class="btn primary block" id="btn-entra">Entra nella gilda</button>
      </div>`;
  }

  async function caricaMembri() {
    if (!gruppo) {
      membriBox.innerHTML = "";
      membriHint.textContent = "";
      return;
    }
    try {
      const membri = await db.membriGilda();
      membriHint.textContent = `${membri.length} su ${gruppo.membri_max}`;
      membriBox.innerHTML = membri.length
        ? membri.map((m) => `
          <div class="list-row">
            <div class="card-icon" style="color:${esc(m.colore || "#38bdf8")}">●</div>
            <div class="grow">
              <div class="title">${esc(m.username)}</div>
              <div class="sub">Livello ${num(m.livello)} · ${num(m.uccisioni_totali)} uccisioni</div>
            </div>
            <div class="membro-record">
              <b>${num(m.ondata_record)}</b>
              <span>record ondata</span>
            </div>
          </div>`).join("")
        : `<div class="empty">Nessun membro.</div>`;
    } catch (err) {
      membriHint.textContent = "";
      membriBox.innerHTML = `<div class="empty">${esc(err.message)}</div>`;
    }
  }

  /* Classifica di tutte le gilde, a lato delle informazioni della mia. */
  async function caricaClassifica() {
    if (!classificaBox) return;
    const intestazione = `
      <div class="card-top">
        <div><h3>Classifica gilde</h3><p>Punti e uccisioni di tutti i membri, sommati.</p></div>
        <div class="card-icon">🏆</div>
      </div>`;
    classificaBox.innerHTML = `<div class="card">${intestazione}<div class="empty">Caricamento…</div></div>`;
    try {
      const lista = await db.classificaGilde();
      const righe = lista.length
        ? lista.map((g, i) => `
          <div class="list-row${gruppo && g.id === gruppo.id ? " mine" : ""}">
            <span class="rank">#${i + 1}</span>
            <div class="grow">
              <div class="title">${esc(g.nome)}</div>
              <div class="sub">${num(g.membri)} ${Number(g.membri) === 1 ? "membro" : "membri"} · ${num(g.uccisioni)} uccisioni · record ondata ${num(g.ondata_record)}</div>
            </div>
            <div class="score"><b>${num(g.punti)}</b><span>punti</span></div>
          </div>`).join("")
        : `<div class="empty">Nessuna gilda in classifica.</div>`;
      classificaBox.innerHTML = `<div class="card">${intestazione}<div class="list classifica" style="margin-top:14px">${righe}</div></div>`;
    } catch (err) {
      classificaBox.innerHTML = `<div class="card">${intestazione}<div class="empty">${esc(err.message || "Classifica non disponibile.")}</div></div>`;
    }
  }

  function collegaGilda() {
    document.getElementById("btn-copia")?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(gruppo.codice_invito);
        toast("Codice copiato", "ok");
      } catch {
        toast(`Codice: ${gruppo.codice_invito}`);
      }
    });

    document.getElementById("btn-esci")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        await db.esciDaGilda();
        toast("Hai lasciato la gilda", "ok");
        setTimeout(() => location.reload(), 600);
      } catch (err) {
        toast(err.message, "error");
        btn.disabled = false;
      }
    });

    document.getElementById("btn-crea")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      const nome = document.getElementById("nome-gilda").value;
      btn.disabled = true;
      try {
        gruppo = await db.creaGilda(nome);
        toast(`Gilda creata: ${gruppo.nome}`, "ok");
        setTimeout(() => location.reload(), 600);
      } catch (err) {
        toast(err.message, "error");
        btn.disabled = false;
      }
    });

    document.getElementById("btn-entra")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      const codice = document.getElementById("codice-gilda").value;
      btn.disabled = true;
      try {
        gruppo = await db.entraInGilda(codice);
        toast(`Sei nella gilda ${gruppo.nome}`, "ok");
        setTimeout(() => location.reload(), 600);
      } catch (err) {
        toast(err.message, "error");
        btn.disabled = false;
      }
    });
  }

  function render() {
    stato.innerHTML = gruppo
      ? `Sei nella gilda <b>${esc(gruppo.nome)}</b>. In arena vedi e colpisci gli stessi nemici dei tuoi compagni.`
      : "Non sei in una gilda. Creane una o entra con un codice invito.";
    const badge = document.getElementById("gilda-badge");
    if (badge) badge.hidden = !gruppo;

    /* il nome della gilda è il titolo della pagina */
    const titolo = document.getElementById("titolo-gilda");
    if (titolo) titolo.textContent = gruppo ? gruppo.nome : "Gilda";
    if (gruppo) document.title = `Onda Zero · ${gruppo.nome}`;

    const riepilogo = document.getElementById("gilda-riepilogo");
    if (riepilogo) {
      riepilogo.hidden = !gruppo;
      riepilogo.innerHTML = gruppo ? riepilogoHTML() : "";
    }

    contenuto.innerHTML = gruppo ? azioniHTML() : senzaHTML();
    collegaGilda();
    caricaMembri();
    caricaClassifica();
  }

  render();
  document.getElementById("gilda-stato").dataset.pronto = "1";
}

import { db, live } from "./store.js";
import { toast, esc } from "./ui.js";
import { CONFIG } from "./config.js";

const form = document.getElementById("form");
const giaDentro = document.getElementById("gia-dentro");
const nota = document.getElementById("nota");
const sottotitolo = document.getElementById("sottotitolo");
const email = document.getElementById("email");
const password = document.getElementById("password");
const nickname = document.getElementById("nickname");
const registrati = document.getElementById("registrati");
const submit = document.getElementById("submit");

document.querySelectorAll("[data-live]").forEach((el) => {
  el.hidden = !live;
});

if (live) {
  document.getElementById("eyebrow").textContent = "Accesso · Supabase";
  sottotitolo.textContent = "Accedi con l'account Supabase del progetto: i dati vengono salvati sul database.";
  nota.innerHTML = `Il database deve contenere lo schema di <code>db/schema.sql</code> e i dati di <code>db/seed.sql</code>. La chiave usata è solo quella <b>anon</b>: i permessi sono gestiti dalle policy RLS.`;
  nickname.setAttribute("autocomplete", "username");
} else {
  document.getElementById("eyebrow").textContent = "Accesso · modalità demo";
  sottotitolo.textContent = "Nessun account: il profilo usa gli stessi dati del database ma vive nel browser.";
  nota.innerHTML = `Stai giocando in <b>modalità demo</b>: partite, monete e acquisti restano in questo dispositivo (localStorage). Per passare a Supabase compila <code>SUPABASE_URL</code> e <code>SUPABASE_ANON_KEY</code> in <code>assets/js/config.js</code>.`;
  document.getElementById("campo-nickname").hidden = false;
  nickname.value = nickname.value || CONFIG.DEMO_USERNAME;
}

/* sessione già attiva? */
try {
  const sessione = await db.sessione?.();
  if (sessione) {
    form.hidden = true;
    giaDentro.hidden = false;
    sottotitolo.textContent = `Ciao ${sessione.username}, la tua sessione è attiva.`;
  }
} catch (err) {
  nota.innerHTML = `<b>Database non raggiungibile:</b> ${esc(err.message || err)}`;
}

/**
 * Dopo l'accesso controlla che il profilo sia leggibile sul database.
 * Se non lo è, lo dice qui (con lo script da eseguire) invece di rimandare
 * l'utente alla home, che lo riporterebbe su questa pagina.
 */
async function verificaProfilo() {
  try {
    await db.profilo();
  } catch (err) {
    const msg = err.message || String(err);
    nota.innerHTML = `<b>Accesso riuscito, ma il profilo non è leggibile.</b><br>${esc(msg)}`;
    throw new Error(msg);
  }
}

document.getElementById("btn-esci")?.addEventListener("click", async () => {
  await db.esci();
  location.reload();
});

registrati?.addEventListener("change", () => {
  document.getElementById("campo-nickname").hidden = !registrati.checked && live;
  submit.textContent = registrati.checked ? "Crea account" : "Entra";
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  submit.disabled = true;
  try {
    if (!live) {
      await db.accedi(nickname.value);
      location.href = "./index.html";
      return;
    }

    if (registrati.checked) {
      if (!nickname.value.trim()) throw new Error("Inserisci un nickname.");
      if (String(password.value).length < 6) throw new Error("La password deve avere almeno 6 caratteri.");
      const s = await db.registra(email.value.trim(), password.value, nickname.value.trim());
      if (!s) {
        toast("Account creato: conferma l'email e poi accedi.", "ok");
        registrati.checked = false;
        return;
      }
      await verificaProfilo();
      location.href = "./index.html";
      return;
    }

    await db.accedi(email.value.trim(), password.value);
    await verificaProfilo();
    location.href = "./index.html";
  } catch (err) {
    toast(err.message || "Accesso non riuscito", "error");
  } finally {
    submit.disabled = false;
  }
});

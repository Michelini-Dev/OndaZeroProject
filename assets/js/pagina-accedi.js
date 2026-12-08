import { db, live } from "./store.js";
import { toast } from "./ui.js";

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

document.getElementById("eyebrow").textContent = "Accesso";
if (live) {
  sottotitolo.textContent = "Entra con il tuo account per salvare progressi, monete e oggetti.";
  nickname.setAttribute("autocomplete", "username");
  document.getElementById("campo-nickname").hidden = true;
} else {
  sottotitolo.textContent = "Scegli un nickname e inizia a giocare.";
  document.getElementById("campo-nickname").hidden = false;
}

/* sessione già attiva? */
try {
  const sessione = await db.sessione?.();
  if (sessione) {
    form.hidden = true;
    giaDentro.hidden = false;
    sottotitolo.textContent = `Ciao ${sessione.username}, la tua sessione è attiva.`;
  }
} catch {
  nota.hidden = false;
  nota.textContent = "Servizio non disponibile: riprova tra poco.";
}

/**
 * Dopo l'accesso controlla che il profilo sia leggibile sul database.
 * Se non lo è, lo dice qui (con lo script da eseguire) invece di rimandare
 * l'utente alla home, che lo riporterebbe su questa pagina.
 */
async function verificaProfilo() {
  try {
    await db.profilo();
  } catch {
    nota.hidden = false;
    nota.textContent = "Accesso riuscito, ma il profilo non è leggibile. Riprova tra poco.";
    throw new Error("Profilo non leggibile. Riprova tra poco.");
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

/*
 * PWA: registra il service worker e gestisce il prompt di installazione.
 */
let promptDifferito = null;

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      /* niente SW (es. file://): l'app funziona comunque */
    });
  });
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  promptDifferito = e;
  document.dispatchEvent(new CustomEvent("pwa-installabile"));
});

window.addEventListener("appinstalled", () => {
  promptDifferito = null;
});

window.installaPWA = async () => {
  if (!promptDifferito) return false;
  promptDifferito.prompt();
  const { outcome } = await promptDifferito.userChoice;
  promptDifferito = null;
  return outcome === "accepted";
};

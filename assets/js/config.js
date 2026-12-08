/*
 * Configurazione dell'app.
 *
 * 1. Crea un progetto su https://supabase.com
 * 2. Incolla qui sotto Project URL e anon public key
 *    (Dashboard → Project Settings → API)
 * 3. Esegui db/schema.sql e db/seed.sql nello SQL Editor
 *
 * Se lasci le due stringhe vuote l'app parte in MODALITÀ DEMO:
 * usa gli stessi dati del database ma li salva nel browser (localStorage).
 * Nessuna password, nessuna chiave: perfetto per GitHub Pages.
 */
export const CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",

  /* Usato solo in modalità demo */
  DEMO_USERNAME: "PilotaDemo",
  DEMO_MONETE: 350,

  /* Nome mostrato nel manifest e nella UI */
  APP_NAME: "Onda Zero"
};

export function isLive() {
  return Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
}

export function modalita() {
  return isLive() ? "live" : "demo";
}

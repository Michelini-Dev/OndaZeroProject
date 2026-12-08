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
  SUPABASE_URL: "https://toointkpcgqknmiaeiju.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRvb2ludGtwY2dxa25taWFlaWp1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2NTQwMzYsImV4cCI6MjExMTIzMDAzNn0.4bLs2nm0y8vTYNqC-WY72PkLRtdD1YPy3gcxwUk0u98",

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

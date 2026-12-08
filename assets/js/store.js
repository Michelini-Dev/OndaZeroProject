/*
 * Selettore del livello dati.
 * Tutte le pagine importano `db` da qui e non sanno se sotto c'è
 * Supabase o il localStorage: l'interfaccia è identica.
 */
import { isLive } from "./config.js";

const mod = isLive() ? await import("./store-live.js") : await import("./store-demo.js");

export const db = mod;
export const live = isLive();

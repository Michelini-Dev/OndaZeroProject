# Onda Zero — arena survival PWA

Gioco web installabile (PWA) che usa un database Supabase. Progetto individuale
di Informatica, classe 5G — tema **A. Videogioco online**: giocatori, oggetti,
missioni, partite, negozio, gilde.

Il gioco è un arena survival a ondate: muovi il pilota, il colpo parte da solo
verso il nemico più vicino, sopravvivi alle ondate, accumula monete, compra
oggetti e completa le missioni. Tutti i dati (nemici, mappe, missioni, negozio,
acquisti, partite, statistiche) vivono nelle tabelle del database.

Demo: apri `index.html` con un qualsiasi server statico. Se Supabase non è
configurato, l'app parte in **modalità demo** con gli stessi dati salvati nel
browser (`localStorage`), così funziona anche offline e su GitHub Pages senza
backend.

---

## 1. Pagine dell'app

| Pagina | Cosa mostra | Entità usate |
|---|---|---|
| `index.html` | dashboard: profilo, statistiche, XP, gilda, missioni attive, vetrina | GIOCATORE, STATISTICHE, GRUPPO, MISSIONE, OGGETTO |
| `missioni.html` | **elenco + ricerca** missioni (testo, mappa, stato) con avanzamento | MISSIONE, MAPPA, SVOLGE |
| `missione.html?id=` | **dettaglio** missione: mappa, obiettivo, premi, CTA "gioca" | MISSIONE, MAPPA, OFFRE, OGGETTO |
| `gioca.html` | il gioco: ondate, nemici, punteggio, salvataggio partita | PARTITA, NEMICO, MAPPA, STATISTICHE, SVOLGE |
| `negozio.html` | oggetti in vendita con filtro e acquisto | OGGETTO, NEGOZIO, ACQUISTO, ASSOCIA |
| `inventario.html` | oggetti posseduti e capienza | OGGETTO, INVENTARIO |
| `accedi.html` | accesso (Supabase) o nickname (demo) | GIOCATORE |

Deep link utile: `gioca.html?missione=3` fa partire la partita con l'obiettivo
della missione 3 già attivo.

## 2. Struttura del progetto

```
repo/
├── index.html, gioca.html, missioni.html, missione.html,
│   negozio.html, inventario.html, accedi.html, 404.html
├── manifest.webmanifest        # manifest PWA (icone, standalone)
├── sw.js                       # service worker: cache dell'app shell
├── assets/
│   ├── css/style.css
│   ├── icons/icon-192.png, icon-512.png, favicon.png
│   └── js/
│       ├── config.js           # ← URL e anon key di Supabase
│       ├── store.js            # sceglie demo o live
│       ├── store-demo.js       # livello dati locale (localStorage)
│       ├── store-live.js       # livello dati Supabase (PostgREST + RPC)
│       ├── seed.js             # dati demo (uguali a db/seed.sql)
│       ├── ui.js, pwa.js       # shell UI, toast, service worker
│       ├── oggetti-uso.js      # effetti degli oggetti usabili in partita
│       ├── mappe-stile.js      # fondo, luci e decorazioni di ogni mappa
│       ├── pagina-*.js         # logica di ogni pagina
│       └── game.js             # motore del gioco (canvas 2D)
└── db/
    ├── schema.sql              # tabelle, indici, RPC, RLS, GRANT
    ├── seed.sql                # dati di esempio
    ├── fix-permessi.sql        # riparazione dei GRANT (vedi §9)
    ├── uso-oggetti.sql         # RPC usa_oggetto per i database già creati
    ├── limiti-giornalieri.sql  # scorte giornaliere e copie possedute
    ├── colore-giocatore.sql    # colore del personaggio (colonna + RPC)
    ├── multigiocatore.sql      # gilde e partita condivisa
    └── schemaER.png            # diagramma E/R del progetto
```

Non ci sono dipendenze né build: sono file statici, quindi si pubblicano così
come sono.

## 3. Provarlo in locale

Serve solo un server statico (i moduli ES non funzionano da `file://`):

```bash
cd repo
python -m http.server 8000
# poi apri http://localhost:8000
```

Con VS Code va benissimo anche l'estensione *Live Server*.

## 4. Collegare Supabase

1. Crea un progetto su <https://supabase.com> (piano free).
2. **SQL Editor → New query**: incolla tutto `db/schema.sql` → *Run*.
3. Crea una seconda query con `db/seed.sql` → *Run*.

   Se il database esisteva già da una versione precedente, esegui anche
   `db/limiti-giornalieri.sql` (scorte giornaliere e copie degli oggetti),
   `db/colore-giocatore.sql` (colore del personaggio) e
   `db/multigiocatore.sql` (gilde e arena condivisa).

4. **Project Settings → API**: copia *Project URL* e *anon public key* e
   incollali in `assets/js/config.js`:

```js
export const CONFIG = {
  SUPABASE_URL: "https://xxxxxxxxxxxx.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOi...",
  ...
};
```

5. **Authentication → Providers → Email**: per le prove puoi disattivare
   *Confirm email* così la registrazione fa subito il login.
6. Ricarica l'app: i dati arrivano dal database.

La chiave **anon** è pubblica per definizione: i permessi sono gestiti dalle
policy RLS. Non usare mai la chiave `service_role` nel frontend.

### Come sono protetti i dati

- RLS attiva su tutte le tabelle: il client può solo **leggere** il catalogo
  (mappe, missioni, negozi, oggetti) e i propri dati.
- Ogni scrittura passa da una funzione `security definer` che verifica
  `auth.uid()`: `avvia_partita`, `chiudi_partita`, `compra_oggetto`,
  `usa_oggetto`. Così le monete e l'inventario non si possono modificare dalla
  console del browser. `oggetti_negozio()` è la RPC di sola lettura che
  restituisce la vetrina con gli acquisti già fatti oggi.
- Il profilo viene creato da un trigger su `auth.users` (giocatore +
  statistiche + inventario), quindi la password non viene mai salvata in una
  tabella del gioco.
- Oltre alla RLS servono i **GRANT** ai ruoli `anon` e `authenticated`: senza
  di loro PostgREST risponde `permission denied for table ...` (codice 42501)
  anche se le policy sono corrette. `db/schema.sql` li include in fondo; se hai
  eseguito una versione precedente dello schema, lancia `db/fix-permessi.sql`.
- `assicura_profilo()` è una RPC `security definer` che crea al volo le righe
  mancanti di `GIOCATORE`/`STATISTICHE`/`INVENTARIO` per l'utente collegato:
  serve se un account esiste in `auth.users` ma non ha il profilo (per esempio
  perché è stato creato prima di eseguire lo schema).

## 5. Pubblicare online

### GitHub Pages

```bash
cd repo
git init
git add .
git commit -m "Onda Zero: PWA arena survival con database Supabase"
git branch -M main
git remote add origin https://github.com/<utente>/<repo>.git
git push -u origin main
```

Poi **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**.
Dopo un minuto l'app è su `https://<utente>.github.io/<repo>/`.
Il file `.nojekyll` evita che GitHub ignori alcune cartelle.

### Vercel

1. *Add New → Project* → importa il repository GitHub.
2. Framework preset: **Other**, root directory: `repo` (se il repo contiene
   anche la cartella del progetto scolastico) o `/` se pubblichi solo `repo`.
3. Build command: *(vuoto)*, Output directory: *(vuoto)* o `.`.
4. Deploy.

Il service worker e il manifest usano percorsi relativi (`./`), quindi
funzionano sia nella radice di Vercel sia nella sottocartella di GitHub Pages.

## 6. Il gioco in breve

- **Mosse**: `WASD` / frecce, su telefono trascina il dito.
- **Fuoco**: automatico verso il nemico più vicino nel raggio.
- **Ondate**: ogni ondata aggiunge nemici; ogni 5 compare il boss *Colosso*.
  Tra un'ondata e l'altra recuperi 10 punti vita e 5 monete.
- **Fine partita**: la partita viene salvata (`durata_sec`, `ondata`), le
  statistiche aggiornate (`partite_giocate`, `uccisioni_totali`,
  `ondata_record`, `punti_totali`) e le monete accreditate.
- **Missione**: se giochi da `gioca.html?missione=ID` le uccisioni contano per
  l'obiettivo; al completamento arrivano `premio_xp`, `premio_monete` e gli
  oggetti di `OFFRE` (se c'è spazio in inventario).
- **Punteggio**: monete = `punti_uccisione / 3` per nemico; livello =
  `esperienza / 1000 + 1`.
- **Parametri dei nemici**: vita, danno, velocità e punti arrivano dalla tabella
  `NEMICO` (le righe con `partita_id NULL` sono il catalogo): cambiare il
  database cambia il gioco, senza toccare il codice.
- **Negozio con scorte giornaliere**: ogni prodotto ha un limite di acquisti al
  giorno (`OGGETTO.acquisti_max_giorno`: Medikit 5, Granata EMP e Scudo 3,
  Overclock/Drone/Skin Neon 2, armi e oggetti leggendari 1). Ogni acquisto crea
  una copia posseduta, quindi il prodotto resta in vetrina e si può ricomprare
  fino al limite; il conteggio usa le righe di `ASSOCIA` di oggi, quindi a
  mezzanotte riparte da solo senza job programmati.
- **Mappe**: ogni mappa ha un aspetto suo (pavimento, luci ambientali, bordo) e
  decorazioni fisse: casse e sacchi nel Cortile, tubi e vapori nei Corridoi,
  condizionatori e insegne neon sui Tetti, nucleo e taniche nella Sala del
  Reattore. Le decorazioni sono solo scenografia: non bloccano il movimento.
  I profili sono in `assets/js/mappe-stile.js`.
- **Gilda e arena condivisa**: nella pagina *Gilda* si crea un gruppo (nome e
  codice invito) o si entra con un codice. In `gioca.html` la casella *Gioca con
  la gilda* apre la stessa partita per tutti i membri: ogni giocatore vede gli
  altri, colpisce gli stessi nemici e la sua uccisione gli viene accreditata.
  Un client è l'host (simula le ondate e manda la lista dei nemici); gli altri
  mandano solo i propri colpi. Se l'host esce, il client successivo prende il
  ruolo. Il traffico è effimero (Supabase Realtime in live, BroadcastChannel in
  demo): nessuna scrittura per frame sul database.
- **Colore del personaggio**: nella card *Account* della home ci sono otto
  pastiglie di colore. Un clic salva la scelta con la RPC `imposta_colore`
  (colonna `GIOCATORE.colore`, formato `#rrggbb`) e l'arena disegna il giocatore
  con quel colore.
- **Oggetti in partita**: la barra in basso mostra l'inventario; si usano con i
  tasti `1`–`9` o toccandoli. I consumabili (Medikit, Scudo Cinetico, Granata
  EMP, Overclock, Drone, Nucleo) vengono consumati nel database con la RPC
  `usa_oggetto` ed escono dall'inventario; armi e skin si equipaggiano per la
  partita e restano nell'inventario. Gli effetti sono definiti in
  `assets/js/oggetti-uso.js`, quindi il resto del gioco non cambia se aggiungi
  un oggetto al catalogo (senza effetto specifico cura 15 vita).

## 7. Modello dati (riepilogo)

11 entità + 3 associative:

```
gruppo(id, nome, codice_invito, membri_max, data_creazione)
mappa(id, nome, descrizione, larghezza, lunghezza)
negozio(id, nome, tipo)
missione(id, titolo, descrizione, quantita_obiettivo, premio_xp, premio_monete, mappa_id→mappa)
giocatore(id→auth.users, username, data_registrazione, esperienza, livello, monete, colore, gruppo_id→gruppo)
statistiche(giocatore_id→giocatore, partite_giocate, uccisioni_totali, morti_totali, ondata_record, punti_totali)
inventario(giocatore_id→giocatore, capacita)
partita(id, gruppo_id→gruppo, mappa_id→mappa, data_inizio, durata_sec, ondata, aperta)
partecipa(partita_id, giocatore_id, data_ingresso)                              -- N:M
nemico(id, partita_id→partita, nome, tipo, salute, danno, velocita, punti_uccisione)
oggetto(id, catalogo_id→oggetto, inventario_id→inventario, negozio_id→negozio, nome, descrizione, rarita, valore, icona, acquisti_max_giorno)
acquisto(id, giocatore_id→giocatore, negozio_id→negozio, data_acquisto, ora_acquisto)
svolge(giocatore_id, missione_id, completata, progresso, data_svolgimento)      -- N:M
associa(acquisto_id, oggetto_id, quantita, prezzo_unitario)                     -- N:M
offre(missione_id, oggetto_id, quantita)                                        -- N:M
```

I 1:1 (`HA`, `POSSEDE`) sono realizzati con la chiave primaria condivisa
(`statistiche.giocatore_id`, `inventario.giocatore_id`); i 1:N con una FK sul
lato "molti". In `OGGETTO` le righe di catalogo hanno `catalogo_id NULL`,
`inventario_id NULL` e `negozio_id` valorizzato; ogni esemplare posseduto è una
riga con `catalogo_id` = prodotto e `inventario_id` = proprietario, così lo
stesso oggetto può essere comprato più volte senza uscire dalla vetrina.

## 8. Cosa manca / prossimi passi

- Nel PDF il prof. Buccino chiede anche **una generalizzazione** e **una entità
  debole**: nel diagramma attuale non ci sono. Proposta: generalizzazione
  `OGGETTO → ARMA / CONSUMABILE / SKIN` e entità debole `ONDATA` (debole di
  `PARTITA`, chiave parziale `numero`).
- `AFFRONTA` è 1:N come nel diagramma (un nemico appartiene a una partita).
  Se vuoi che un tipo di nemico compaia in più partite, va trasformata in N:M
  (`partita_nemico`).
- Idee pronte ma non implementate: classifica tra gilde (`PARTITA` e
  `STATISTICHE` ci sono già) e chat vocale/testuale dell'arena.
- L'arena condivisa sincronizza posizioni, nemici e uccisioni. La vita di ogni
  giocatore è calcolata sul suo client: non c'è ancora un server autoritativo
  che impedisca trucchi sul proprio punteggio.

## 9. Se qualcosa non funziona

| Sintomo | Causa | Rimedio |
|---|---|---|
| Dopo il login si torna subito alla pagina di accesso | mancano i GRANT per `anon`/`authenticated`: PostgREST risponde `42501 permission denied` e il profilo risulta illeggibile | esegui `db/fix-permessi.sql` nello SQL Editor (oppure rifai `db/schema.sql`) |
| “Profilo giocatore non disponibile” | l'account esiste in `auth.users` ma non ha la riga in `giocatore` (creato prima dello schema, o trigger assente) | riesegui `db/schema.sql`: `assicura_profilo()` la crea al primo accesso |
| “Funzione mancante sul database” | schema non aggiornato | riesegui `db/schema.sql` |
| Usare un oggetto consumabile dà “Funzione mancante sul database” | il database è stato creato prima della funzione `usa_oggetto` | esegui `db/uso-oggetti.sql` nello SQL Editor (oppure rifai `db/schema.sql`) |
| Il negozio non mostra “x/y oggi” o l'acquisto parla di `acquisti_max_giorno` | database creato prima dei limiti giornalieri | esegui `db/limiti-giornalieri.sql` nello SQL Editor |
| “Tabelle mancanti” | schema mai eseguito | esegui `db/schema.sql` e poi `db/seed.sql` |
| La pagina *Gilda* risponde “Servizio non disponibile” | il database non ha ancora le RPC delle gilde | esegui `db/multigiocatore.sql` nello SQL Editor |
| In arena di gilda non vedo nessuno | i compagni devono premere *Inizia partita* con la stessa mappa e la casella della gilda attiva | verifica che siano nella stessa gilda e nella stessa mappa |
| “Email not confirmed” al login | conferma email attiva | Authentication → Providers → Email → disattiva *Confirm email* (solo per le prove) |
| Il sito sembra usare codice vecchio | il browser tiene un service worker precedente | ricarica due volte, oppure DevTools → Application → Service Workers → *Unregister* |

Verifica rapida dei permessi dal terminale (deve restituire le righe, non un errore 42501):

```bash
curl -s "https://<progetto>.supabase.co/rest/v1/missione?select=id&limit=1" \
  -H "apikey: <anon key>" -H "Authorization: Bearer <anon key>"
```

Da questa versione il client non rimanda più al login quando la sessione è
valida: se il profilo non è leggibile mostra un riquadro con il messaggio
esatto del database e lo script da eseguire.

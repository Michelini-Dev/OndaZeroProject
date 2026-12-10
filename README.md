# Onda Zero

**Arena survival a ondate, giocabile nel browser e installabile come app.**

[▶ Gioca ora](https://pierpallescrotini.github.io/BucciProject/)

![L'arena di Onda Zero](assets/screenshots/arena.png)

Onda Zero è un arena survival 2D. Muovi il pilota, l'arma spara da sola verso
il nemico più vicino e ogni ondata è più dura della precedente. Le monete
guadagnate si spendono nel negozio, le missioni danno premi e la gilda permette
di giocare nella stessa arena con i compagni.

## Caratteristiche

- **Ondate infinite** con cinque tipi di nemico e un boss ogni cinque ondate.
- **Difficoltà crescente**: più nemici e più vita a ogni ondata; con altri
  giocatori collegati la partita diventa più dura.
- **Quattro mappe** con un aspetto diverso: cortile, corridoi industriali,
  tetti sospesi e sala del reattore.
- **Trenta missioni** con obiettivo in uccisioni, premio in monete, esperienza e
  oggetti.
- **Negozio con scorte giornaliere**: armi, armature e consumabili con un limite di
  acquisti al giorno.
- **Inventario e oggetti in partita**: si usano con i tasti `1`–`9`.
- **Gilde e arena condivisa**: più membri nella stessa partita, con proiettili
  e nemici sincronizzati in tempo reale.
- **Classifica delle gilde** nella pagina della gilda.
- **PWA installabile**: funziona su telefono e PC, anche offline.
- **Modalità demo**: senza configurazione l'app salva i dati nel browser.

## Come si gioca

| Azione | Comando |
|---|---|
| Muoversi | `WASD` o frecce |
| Spara | automatico verso il nemico più vicino |
| Usa un oggetto | tasti `1`–`9` o tocco sulla barra in basso |
| Pausa | `Esc` |
| Telefono | trascina il dito per muoverti |

Sopravvivi alle ondate, elimina i nemici e accumula monete. Tra un'ondata e
l'altra recuperi 10 punti vita e ricevi il bonus di fine ondata; il bonus è
uguale per tutti i giocatori della gilda.

## Schermate

| Home | Missioni |
|---|---|
| ![Home](assets/screenshots/home.png) | ![Missioni](assets/screenshots/missioni.png) |

| Negozio | Gilda e classifica |
|---|---|
| ![Negozio](assets/screenshots/negozio.png) | ![Gilda](assets/screenshots/gilda.png) |

| Dettaglio missione | Inventario |
|---|---|
| ![Missione](assets/screenshots/missione.png) | ![Inventario](assets/screenshots/inventario.png) |

## Contenuti del gioco

### Nemici

| Nemico | Tipo | Come si comporta |
|---|---|---|
| Melma | base | lenta, poca vita, danno basso |
| Razziatore | veloce | molto rapido, attacca in gruppo |
| Vespa Corazzata | tank | resistente, velocità media |
| Bruto | bruto | lento, molto danno |
| Colosso | boss | appare ogni cinque ondate, molta vita |

Vita, danno, velocità e punti di ogni nemico arrivano dalla tabella `NEMICO`:
cambiare il database cambia il gioco senza toccare il codice.

### Difficoltà

- Il numero di nemici per ondata parte da 6 e cresce di 3 a ogni ondata.
- Le statistiche dei nemici sono 1,5 volte quelle del catalogo.
- La vita dei nemici cresce del 14% a ogni ondata.
- Ogni compagno collegato aggiunge il 50% di nemici e il 40% di vita ai
  nemici.

### Missioni

Ogni missione ha una mappa, un obiettivo in uccisioni e un premio. La pagina
*Missioni* ha ricerca per testo e filtri per mappa e stato; la pagina di
dettaglio mostra obiettivo, premi e il pulsante per giocare. Alla fine della
partita il progresso viene salvato e, se l'obiettivo è raggiunto, arrivano
monete, esperienza e oggetti.

### Negozio e inventario

Ogni prodotto ha un limite di acquisti al giorno. Un acquisto crea una copia
posseduta: il prodotto resta in vetrina e si può ricomprare fino al limite. Il
conteggio usa gli acquisti del giorno, quindi a mezzanotte riparte da solo.
In partita i consumabili si usano dalla barra e spariscono quando li usi; arma e armatura
si scelgono nel pannello di avvio della partita. Dall'inventario ogni oggetto si può
vendere: esce dall'inventario e le monete tornano pari al suo valore.

### Arena di gilda

Nella pagina *Gilda* si crea un gruppo o si entra con un codice invito. In
*Gioca* la casella **Gioca con la gilda** apre la stessa partita per tutti i
membri: ognuno vede gli altri giocatori e i loro proiettili, colpisce gli stessi
nemici e riceve le proprie uccisioni. Un client fa da host (simula le ondate e
manda la lista dei nemici), gli altri mandano i danni dei propri colpi. Se
l'host esce, il client successivo prende il ruolo e continua l'ondata.

Il traffico di gioco è effimero: Supabase Realtime in modalità live,
`BroadcastChannel` in modalità demo. Nessuna scrittura per frame sul database.

## Installare l'app

- **Android / Chrome**: menu del browser → *Installa app*.
- **iPhone / Safari**: *Condividi* → *Aggiungi alla schermata Home*.
- **PC**: icona di installazione nella barra degli indirizzi.

## Sviluppo in locale

I moduli ES non funzionano da `file://`: serve un server statico.

```bash
cd repo
python -m http.server 8000
# poi apri http://localhost:8000
```

Con VS Code va bene anche l'estensione *Live Server*. Non ci sono dipendenze
né passaggi di build.

## Collegare un database Supabase

Senza configurazione l'app parte in **modalità demo** e salva tutto in
`localStorage`. Per usare il database:

1. Crea un progetto su <https://supabase.com> (piano free).
2. **SQL Editor**: esegui `db/schema.sql`, poi `db/seed.sql`, poi
   `db/multigiocatore.sql`.
3. **Project Settings → API**: copia *Project URL* e *anon public key* in
   `assets/js/config.js`.
4. **Authentication → Providers → Email**: per le prove disattiva
   *Confirm email*.

Gli script in `db/` aggiornano un database già esistente:

| File | Cosa aggiunge |
|---|---|
| `fix-permessi.sql` | GRANT per i ruoli `anon` e `authenticated` |
| `uso-oggetti.sql` | RPC `usa_oggetto` |
| `vendi-oggetti.sql` | RPC `vendi_oggetto` |
| `limiti-giornalieri.sql` | scorte giornaliere e copie possedute |
| `colore-giocatore.sql` | colore del personaggio |
| `multigiocatore.sql` | gilde, partita condivisa, classifica |

La chiave **anon** è pubblica: i permessi sono gestiti dalle policy RLS. Ogni
scrittura passa da una funzione `security definer` che controlla `auth.uid()`,
quindi monete e inventario non si possono modificare dalla console del browser.
Non usare mai la chiave `service_role` nel frontend.

## Struttura del progetto

```
repo/
├── index.html, gioca.html, missioni.html, missione.html,
│   negozio.html, inventario.html, gilda.html, accedi.html
├── manifest.webmanifest      # manifest PWA
├── sw.js                     # service worker (cache dell'app shell)
├── assets/
│   ├── css/style.css
│   ├── icons/                # icone PWA
│   ├── screenshots/          # immagini per README e documento
│   └── js/
│       ├── config.js         # URL e anon key di Supabase
│       ├── store.js          # sceglie demo o live
│       ├── store-demo.js     # dati locali (localStorage)
│       ├── store-live.js     # dati Supabase (PostgREST + RPC)
│       ├── rete.js           # arena condivisa (realtime, host)
│       ├── game.js           # motore del gioco (canvas 2D)
│       ├── mappe-stile.js    # sfondo e decorazioni delle mappe
│       ├── oggetti-uso.js    # effetti degli oggetti
│       ├── seed.js           # dati demo
│       ├── ui.js, pwa.js     # shell, toast, service worker
│       └── pagina-*.js       # logica di ogni pagina
└── db/
    ├── schema.sql            # tabelle, indici, RPC, RLS, GRANT
    ├── seed.sql              # dati di esempio
    ├── multigiocatore.sql    # gilde e arena condivisa
    └── ...                   # script di aggiornamento
```

## Tecnologie

- HTML, CSS e JavaScript senza framework, moduli ES nativi.
- Canvas 2D per il gioco.
- Supabase (PostgreSQL, Auth, Realtime) come backend.
- Service worker e Web App Manifest per la PWA.
- GitHub Pages per la pubblicazione.

## Documentazione

Il documento **`documento-onda-zero.pdf`** descrive il progetto: diagramma E/R,
entità e attributi, relazioni con le cardinalità e schermate dell'app.

## Problemi comuni

| Sintomo | Rimedio |
|---|---|
| Dopo il login si torna alla pagina di accesso | esegui `db/fix-permessi.sql` |
| "Funzione mancante sul database" | riesegui `db/schema.sql` |
| La pagina Gilda dice "Servizio non disponibile" | esegui `db/multigiocatore.sql` |
| Il sito usa codice vecchio | ricarica due volte o svuota i service worker |
| "Email not confirmed" al login | disattiva *Confirm email* su Supabase |

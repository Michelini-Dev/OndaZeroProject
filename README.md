# Onda Zero

**Arena survival a ondate, giocabile nel browser e installabile come app.**

[▶ Gioca ora](https://pierpallescrotini.github.io/BucciProject/)

![L'arena di Onda Zero](assets/screenshots/arena.png)

Onda Zero è un arena survival 2D. Muovi il pilota, l'arma spara da sola verso
il nemico più vicino e ogni ondata è più dura della precedente. Le monete
guadagnate si spendono nel negozio, le missioni danno premi e la gilda permette
di giocare nella stessa arena con i compagni.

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

## Caratteristiche

- **Ondate infinite** con cinque tipi di nemico e un boss ogni cinque ondate.
- **Difficoltà crescente**: più nemici e più vita a ogni ondata; con altri
  giocatori collegati la partita diventa più dura.
- **Quattro mappe** con un aspetto diverso: cortile, corridoi industriali,
  tetti sospesi e sala del reattore.
- **Trenta missioni** con obiettivo in uccisioni, premio in monete, esperienza e
  oggetti.
- **Negozio con scorte giornaliere**: armi, armature e consumabili con un limite
  di acquisti al giorno.
- **Inventario e oggetti in partita**: si usano con i tasti `1`–`9` e si possono
  vendere quando non servono più.
- **Gilde e arena condivisa**: più membri nella stessa partita, con proiettili
  e nemici sincronizzati in tempo reale.
- **Classifica delle gilde** nella pagina della gilda.
- **PWA installabile**: funziona su telefono e PC, anche offline.

## Il gioco

### Nemici

Il catalogo ha 19 nemici divisi in cinque tipi. Questi sono i rappresentanti di
ogni tipo:

| Nemico | Tipo | Come si comporta |
|---|---|---|
| Melma | base | lenta, poca vita, danno basso |
| Razziatore | veloce | molto rapido, attacca in gruppo |
| Vespa Corazzata | tank | resistente, velocità media |
| Bruto | bruto | lento, molto danno |
| Colosso | boss | appare ogni cinque ondate, molta vita |

Col passare delle ondate arrivano i nemici più forti: Rospo Abissale, Mietitore
di Ferro, Sentinella del Reattore, fino ai boss Regina delle Onde e Signore del
Faro. Vita, danno, velocità e punti sono quelli del catalogo, aumentati dal
moltiplicatore di difficoltà.

### Le quattro mappe

| Mappa | Com'è |
|---|---|
| Cortile del Bastione | perimetro aperto, poche coperture e passaggi obbligati |
| Corridoi del Livello 3 | stretti budelli industriali: non farti accerchiare |
| Tetti di Neo-Roma | tetti sospesi nel vuoto, movimento continuo |
| Sala del Reattore | spazio ridotto, nemici ovunque |

### Missioni

Ogni missione fissa una mappa, un obiettivo in uccisioni e un premio. La pagina
*Missioni* ha la ricerca per testo e i filtri per mappa e stato; la pagina di
dettaglio mostra obiettivo, premi e il pulsante per giocare con l'obiettivo già
attivo. Alla fine della partita il progresso si somma alle uccisioni fatte: se
l'obiettivo è raggiunto arrivano monete, esperienza e gli oggetti del premio.

### Negozio e inventario

Tre punti vendita: **Armeria Kessler** (armi), **Boutique Neon** (armature) ed
**Emporio del Riciclo** (consumabili). Ogni prodotto ha un limite di acquisti al
giorno e il conteggio riparte a mezzanotte. Un acquisto crea una copia
posseduta: il prodotto resta in vetrina e si può ricomprare fino al limite.

In partita i consumabili si usano dalla barra e spariscono quando li usi; arma e
armatura si scelgono nel pannello di avvio della partita. Dall'inventario ogni
oggetto si può vendere: esce dall'inventario e le monete tornano pari al suo
valore.

### Gilde

Nella pagina *Gilda* si crea un gruppo o si entra con un codice invito, fino a
dieci membri. In *Gioca* la casella **Gioca con la gilda** apre la
stessa partita per tutti i membri: ognuno vede gli altri giocatori e i loro
proiettili, colpisce gli stessi nemici e riceve le proprie uccisioni. La
classifica somma punti, uccisioni e record di tutti i membri.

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

## Installare l'app

- **Android / Chrome**: menu del browser → *Installa app*.
- **iPhone / Safari**: *Condividi* → *Aggiungi alla schermata Home*.
- **PC**: icona di installazione nella barra degli indirizzi.

## Documentazione

Il documento **`documento-onda-zero.pdf`** analizza il gioco dal punto di vista
del progetto: modello E/R, tabelle, vincoli, funzioni e scelte tecniche.

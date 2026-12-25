# Mappa dei piatti tipici

Web app con la mappa del mondo dei piatti tipici: 207 paesi e territori, 1.651 piatti, regioni per l'Europa. Si aggiungono foto, voto e recensione; il diario mostra le percentuali e le medaglie.

Si usa da https://france654.github.io/piatti-tipici/ : in Safari, Condividi, poi "Aggiungi alla schermata Home".

- Nessun passaggio di compilazione: `index.html`, `app.js`, `mappa.js`, `archivio.js` e i dati in JSON.
- Foto, voti e recensioni restano nel dispositivo (IndexedDB). Dal diario si salva e si ricarica una copia.
- A ogni aggiornamento va cambiato il numero di versione `V` in `sw.js`.
- Confini: Natural Earth 1:10m, pubblico dominio.

# Esportare eventi da uno stream CloudWatch Logs

## Descrizione

Estrae gli eventi di un singolo log stream nell'intervallo indicato. È un'alternativa alla ricerca Athena quando sono già noti log group e stream.

## Installazione

Dalla cartella dello script eseguire `npm install`. Serve un profilo autorizzato a leggere lo stream; `pn-common` lo seleziona a partire da `--account` e `--envName`.

## Utilizzo

```bash
node index.js --envName dev --account core --logGroup demo-group \
  --logStream demo-stream --startDate 2026-01-15T10:00:00Z --amountTime 30
```

Tutti i parametri sopra sono obbligatori. `--startDate` indica l'inizio dell'intervallo; `--amountTime` è la durata in minuti.

## Input e output

Non richiede file di input. Se ci sono eventi, scrive `results/<timestamp>-<ambiente>/results.json`: una riga per pagina, con un **array** di eventi in ogni riga. Non è un unico array né un evento per riga.

## Effetti e limiti

Legge CloudWatch Logs e scrive i dati in locale. Il ciclo termina alla prima pagina vuota, anche se la risposta include un token successivo; il report non garantisce quindi che tutti gli eventi nell'intervallo siano stati estratti.

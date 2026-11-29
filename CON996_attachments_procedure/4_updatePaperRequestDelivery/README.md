# Aggiornare i riferimenti agli allegati CON996

## Descrizione

Sostituisce i riferimenti degli allegati in `pn-PaperRequestDelivery` usando una mappa da `fileKey` corrente a nuovi metadati. Fa parte della [procedura CON996](../README.md).

## Installazione

Dalla cartella dello script eseguire `npm install`. Verificare l'accesso all'ambiente corretto.

## Utilizzo

Partire dalla simulazione, che legge da DynamoDB ma non aggiorna la tabella:

```bash
node index.js --envName <ambiente> --attachmentsFile <atti.jsonl> \
  --dataFile <report-safestorage.json> --dryrun
```

Senza `--dryrun` lo script aggiorna realmente gli allegati. Con `--cacheFile <file>` inizializza la mappa di output con il contenuto della cache; non usa la cache per saltare le richieste già elaborate.

## Input e output

- `--attachmentsFile`: JSON Lines con `requestId` e `attachments`.
- `--dataFile`: oggetto JSON indicizzato per `fileKey` corrente, con `fileKey`, `date`, `checksum` e `url` di sostituzione.
- `output.json`: riferimenti precedenti indicizzati per chiave di sostituzione; viene scritto per le corrispondenze trovate, anche in dry-run.

## Effetti e limiti

Il file di output viene riscritto durante l'elaborazione. Conservare copie separate tra simulazione, aggiornamento e ripristino. Le richieste senza `fileKey` corrispondenti non vengono aggiornate.

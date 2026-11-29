# Ripopolare lo stream di conservazione

## Descrizione

Scansiona i record selezionati in `pn-SsDocumenti`, legge metadati degli oggetti S3 e costruisce eventi da pubblicare su Kinesis usando il template locale.

## Installazione

Dalla cartella dello script eseguire `npm install`. Servono permessi coerenti con accesso a DynamoDB, S3 e pubblicazione su Kinesis.

## Utilizzo

> Non è un'esportazione: pubblica eventi e non dispone di dry-run. Verificare stream, bucket, account e autorizzazione al replay.

`index.js` accetta `--streamArn`, `--bucket`, `--envName` facoltativo e `--lastKey` per la ripresa. Eseguire dalla cartella che contiene `event-tpl.json`.

## Input e output

Input: risorse AWS, template ed eventuale chiave di ripresa. Output: record Kinesis e avanzamento a console, inclusa la chiave della scansione quando disponibile.

## Effetti e limiti

La ripresa della scansione non è garanzia di deduplicazione a valle. Un'interruzione può avvenire dopo una pubblicazione parziale.

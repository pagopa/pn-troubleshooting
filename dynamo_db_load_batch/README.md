# Caricare elementi DynamoDB tipizzati in batch

## Descrizione

Legge un file JSON Lines già tipizzato DynamoDB e invia gli elementi alla tabella con `BatchWriteItem`.

## Installazione

Dalla cartella dello script eseguire `npm install`. Serve un profilo AWS autorizzato a scrivere sulla tabella.

## Utilizzo

> **Lo script scrive davvero e non ha un dry-run.** Per una chiave primaria già presente sostituisce l'intero elemento, non solo i campi del file. Verificare profilo, tabella e dati prima di avviarlo.

```bash
node index.js --profile sso_pn-core-dev --tableName DemoTable \
  --fileName demo-tipizzato.jsonl --batchDimension 25
```

`--profile`, `--tableName` e `--fileName` sono obbligatori. La regione è `eu-south-1`. `--batchDimension` assume `25` come default; usare un intero da 1 a 25. Lo script non verifica l'intervallo.

## Input e output

Una riga per elemento, con tutti gli attributi della chiave primaria e tipi DynamoDB; ad esempio `{"pk":{"S":"DEMO#1"},"count":{"N":"3"}}`. Non usare righe vuote intermedie né un array JSON. Il formato predefinito di [dump_dynamodb](../dump_dynamodb/README.md) è compatibile.

Stampa l'avanzamento a console; non produce un file di esito.

## Effetti e limiti

Batch precedenti possono essere già applicati se un batch successivo fallisce. Lo script non controlla né ritenta `UnprocessedItems`. Il messaggio di completamento non conferma che tutti gli elementi siano stati scritti.

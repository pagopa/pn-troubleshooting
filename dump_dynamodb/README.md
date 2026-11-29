# Esportare una tabella DynamoDB in JSON Lines

## Descrizione

`index.js` scansiona tutte le pagine di una tabella e scrive un elemento per riga. L'output può conservare i tipi DynamoDB oppure usare JSON semplice.

## Installazione

Dalla cartella dello script eseguire `npm install`. Serve un profilo AWS autorizzato a eseguire la scansione.

## Utilizzo

```bash
node index.js --awsProfile sso_pn-core-dev --tableName DemoTable
```

`--awsProfile` e `--tableName` sono obbligatori; il client usa `eu-south-1`. Aggiungere `--json` per esportare JSON semplice. `--filter` è accettato dal parser ma non viene applicato: anche passando il flag, lo script legge l'intera tabella.

## Input e output

Non richiede file di input. Scrive `result/<numero-elementi>_<tabella>_<profilo>.json` nella directory corrente. Nonostante l'estensione, il file è **JSON Lines**, non un array.

| Modalità | Esempio di riga | Importatore compatibile |
| --- | --- | --- |
| Default: tipizzata | `{"pk":{"S":"DEMO#1"}}` | [dynamo_db_load_batch](../dynamo_db_load_batch/README.md) |
| `--json`: semplice | `{"pk":"DEMO#1"}` | [upsert_dynamodb](../upsert_dynamodb/README.md) |

## Effetti e limiti

Non modifica la tabella, ma usa capacità di lettura e accumula tutti gli elementi in memoria prima di scriverli. Un nuovo dump con lo stesso numero di elementi, tabella e profilo sovrascrive il file precedente.

# Scansionare una tabella DynamoDB ed esportarla come array

## Descrizione

`scan_dynamo.js` legge tutte le pagine di una tabella e salva gli elementi in un unico array JSON tipizzato DynamoDB.

## Installazione

Dalla cartella dello script eseguire `npm install`. Serve un profilo AWS autorizzato a eseguire la scansione.

## Utilizzo

```bash
node scan_dynamo.js --awsProfile sso_pn-core-dev --tableName DemoTable
```

Entrambe le opzioni sono obbligatorie. La regione è `eu-south-1`, impostata nel codice. Non c'è un'opzione CLI per filtrare la scansione.

## Input e output

Non richiede file di input. Scrive `<tabella>_<timestamp-ISO>.json` nella directory corrente. Ogni elemento conserva i tipi DynamoDB, ad esempio `{"pk":{"S":"DEMO#1"}}`.

Per ottenere JSON Lines tipizzato a partire dall'array: `jq -c '.[]' dump.json`. Se serve direttamente un file JSON Lines, vedere [dump_dynamodb](../dump_dynamodb/README.md).

## Effetti e limiti

Legge l'intera tabella senza modificarla. Il limite di 100 riguarda la singola chiamata, non il totale. Tutti gli elementi restano in memoria prima della scrittura: valutare dimensione della tabella e capacità di lettura.

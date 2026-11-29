# Caricare elementi DynamoDB da JSON semplice

## Descrizione

Legge elementi completi in JSON Lines, li converte nel formato tipizzato DynamoDB e li scrive con `BatchWriteItem`, in gruppi di 25.

## Installazione

Dalla cartella dello script eseguire `npm install`. Serve un profilo autorizzato a scrivere sulla tabella; `pn-common` ricava il profilo da `--account` e `--envName`.

## Utilizzo

> **Lo script scrive davvero e non ha un dry-run.** Un elemento con chiave primaria già presente viene sostituito per intero. Gli attributi assenti dall'input non vengono conservati.

```bash
node index.js --envName dev --account core --tableName DemoTable \
  --fileName demo.jsonl
```

Tutte le opzioni nell'esempio sono obbligatorie. Verificare profilo, ambiente e tabella prima di procedere.

## Input e output

Un oggetto JSON completo per riga, con tutti gli attributi della chiave primaria; ad esempio `{"pk":"DEMO#1","count":3}`. Le righe vuote vengono ignorate. Non passare una lista di ID né elementi già tipizzati: lo script converte ogni oggetto, senza riconoscere campi già tipizzati. Usare [dump_dynamodb](../dump_dynamodb/README.md) con `--json` per esportare nel formato compatibile.

Stampa l'avanzamento a console; non produce un file di esito.

## Effetti e limiti

Lo script non controlla né ritenta `UnprocessedItems`; i messaggi a console non certificano la scrittura di tutti gli elementi. Un errore dopo il primo batch può lasciare la tabella parzialmente aggiornata.

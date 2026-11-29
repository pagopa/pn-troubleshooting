# Controllare le scadenze TTL degli indirizzi cartacei

## Descrizione

Cerca i `requestId` in `pn-PaperAddress` e classifica le richieste in base alla distanza dalla scadenza TTL.

## Installazione

Dalla cartella dello script eseguire `npm install`. Serve accesso in lettura alla tabella con il profilo `sso_pn-core-<ambiente>`.

## Utilizzo

```bash
node index.js --envName dev --fileName richieste.txt --expires 7
```

`--expires` è facoltativo. Se il valore numerico è diverso da zero, lo script confronta il calcolo dei giorni con la soglia; senza soglia (o con `0`) ogni ID trovato viene inserito tra i candidati.

## Input e output

Un `requestId` per riga. Evitare righe vuote o spazi aggiuntivi, che non vengono normalizzati. Lo script stampa data e giorni a console e aggiunge gli ID a `results/to_extend.txt`, `results/not_extend.txt` o `results/not_found.txt`. Le esecuzioni successive accodano record ai file esistenti.

## Effetti e limiti

Non modifica DynamoDB. Il calcolo usa il valore assoluto della differenza, quindi non distingue in modo affidabile scadenze passate e future. Con più righe per richiesta il confronto non usa sempre il valore TTL convertito e non garantisce di individuare la scadenza minima. Verificare i candidati prima di passarli a [extend_ttl_expiration](../extend_ttl_expiration/README.md).

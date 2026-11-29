# Misurare le violazioni dello SLA di validazione

## Descrizione

Cerca nel sensore di progressione le scadenze di tipo `VALIDATION` e conta gli IUN che non hanno ancora un evento `REQUEST_ACCEPTED` o `REQUEST_REFUSED` nella timeline. Elabora cinque minuti consecutivi.

## Installazione

Dalla cartella dello script eseguire `npm install`. Sono necessari permessi di lettura su DynamoDB e di pubblicazione delle metriche su CloudWatch.

## Utilizzo

> **Lo script pubblica metriche su CloudWatch.** Non ha una modalità dry-run.

```bash
node index.js --envName dev --fileName checkpoint.txt
```

`--envName` seleziona il profilo CORE. Se viene omesso, lo script usa la configurazione predefinita dell'SDK. Senza `--fileName` parte dal minuto corrente meno cinque minuti, incluso.

## Input e output

Il checkpoint contiene un singolo timestamp. Per l'input usare una data ISO con fuso esplicito, ad esempio `2026-01-15T10:00:00Z`; il primo minuto elaborato è quello successivo. Lo script stampa il conteggio e gli IUN, pubblica la metrica `validation` nel namespace `OER/Violation` e riscrive `results/latestTimestamp.txt` dopo ogni minuto elaborato. Il checkpoint generato è UTC ma non include il suffisso `Z`: prima di riutilizzarlo, aggiungere il suffisso per evitare che Node lo interpreti nel fuso locale.

## Effetti e limiti

Le tabelle non vengono modificate. Se la query sul sensore restituisce `LastEvaluatedKey`, il ramo di paginazione fa riferimento a `res`, non definito: l'esecuzione può interrompersi. Fare riferimento al checkpoint per l'ultimo minuto completato, non alla sola stampa a console.

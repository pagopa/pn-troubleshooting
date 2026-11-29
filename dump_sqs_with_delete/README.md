# Esportare e cancellare messaggi da SQS

## Descrizione

> **Intervento distruttivo, senza dry-run.** Lo script tenta di cancellare i messaggi durante l'estrazione. Per acquisire un campione senza richiedere cancellazioni, usare [dump_sqs](../dump_sqs/README.md) senza `--remove`.

## Installazione

Dalla cartella dello script eseguire `npm install`. Servono permessi di ricezione e cancellazione sulla coda scelta.

## Utilizzo

Solo dopo aver verificato ambiente, profilo, regione e coda:

```bash
node dump_sqs_with_delete.js --awsProfile <profilo> --queueName <coda> \
  --region <regione> --visibilityTimeout 60 --limit <soglia> --deleteMode batch
```

- `--awsProfile` e `--queueName` sono obbligatori; la regione di default è `eu-south-1`.
- `--visibilityTimeout` è espresso in secondi, default `60`.
- `--deleteMode` è `batch` per default. `single` usa la cancellazione singola solo per una ricezione con un solo messaggio; altrimenti usa comunque il batch.
- `--limit` viene valutato dopo la cancellazione del batch e può essere superato. `--format` è accettato, ma non trasforma l'output.

## Input e output

Non richiede file di input. Accoda un oggetto messaggio per riga a `result/dump_<coda>_<timestamp>.txt` (JSON Lines).

## Effetti e limiti

La scrittura usa callback asincrone che il codice non attende prima di chiamare SQS. **Il file non è un backup garantito**: non usare questo comando se è indispensabile confermare la persistenza prima di ogni cancellazione. Controllare separatamente il dump, gli errori riportati e il risultato sulla coda; il numero stampato dallo script conta i messaggi ricevuti, non quelli effettivamente cancellati.

# Esportare messaggi da SQS

## Descrizione

`dump_sqs.js` legge messaggi da una coda SQS o DLQ e salva un array JSON. Senza `--remove` non invia richieste di cancellazione, ma la ricezione rende temporaneamente invisibili i messaggi ai consumer concorrenti.

## Installazione

Dalla cartella dello script eseguire `npm install`. Usare un profilo AWS autorizzato per la coda interessata e verificare account e regione prima dell'esecuzione.

## Utilizzo

```bash
node dump_sqs.js --awsProfile <profilo> --queueName <coda> \
  --region <regione> --visibilityTimeout 20 --limit 100
```

| Opzione | Comportamento |
| --- | --- |
| `--awsProfile`, `--queueName` | Obbligatorie |
| `--region` | Default `eu-south-1` |
| `--visibilityTimeout` | Secondi di invisibilità per ricezione, intero da `0` a `43200`; default `20` |
| `--format` | `raw` (default) conserva i messaggi; `ss` estrae i record evento S3 dal `Body` |
| `--limit` | Soglia controllata dopo ogni batch e superabile; non è un tetto esatto |
| `--remove` | Richiede la cancellazione dopo aver scritto il dump; disattivata per default |

## Input e output

Non richiede file di input. Scrive un array JSON in `result/dump_<coda>_<timestamp>.json`. Per convertirlo in JSON Lines: `jq -c '.[]' <file-dump>`.

## Effetti e limiti

**Non usare `--remove` per una semplice diagnosi.** Il codice rifiuta la combinazione con `--format ss`: i record trasformati non conservano il `ReceiptHandle` richiesto per la cancellazione. Le richieste di cancellazione non vengono attese come gruppo; il dump non conferma che la coda sia stata svuotata. Alla scadenza del visibility timeout i messaggi non cancellati possono essere ricevuti di nuovo.

Per un confronto, [dump_sqs_with_delete](../dump_sqs_with_delete/README.md) tenta la cancellazione durante l'estrazione, non alla fine.

# Recuperare dai log Athena una chiamata ai registri nazionali

## Descrizione

`index.js` cerca nella vista `log_analytics_database.ecs_microservices_view` i log di National Registries associati a un elemento di timeline. `exec` avvia una query per riga e ne recupera il risultato; `retrieve` interroga esecuzioni Athena già avviate.

## Installazione

Dalla cartella dello script eseguire `npm ci`. Il progetto dipende dalla libreria locale `../pn-common`. Per generare l'input a partire dagli IUN, consultare anche [timelines_from_iuns](../timelines_from_iuns/README.md).

## Utilizzo

Preparare un file JSON Lines con `iun`, `timestamp` ISO 8601 e `timelineElementId` dell'ultimo `PUBLIC_REGISTRY_CALL` per notifica. Scartare le righe senza timestamp o identificativo. Il wrapper Shell [retrieve_logs_from_athena.sh](./retrieve_logs_from_athena.sh) contiene la trasformazione `jq`, ma usa ancora percorsi hardcoded alla cartella `retrieve_logs_from_athena`: non è utilizzabile direttamente dal checkout.

```bash
node index.js --env <ambiente> --accountType core --action exec \
  --okIunFile <public_registry_call.jsonl>
```

Il wrapper `pn-common` ricava il profilo da `--accountType` e `--env`; verificare che corrisponda all'account in cui si trova il workgroup. Con `--startIun` lo script riparte dalla prima riga che contiene l'IUN indicato, inclusa.

Per leggere query già avviate, passare `--action retrieve --reqIdFile <reqId.json>`; `--startReqId` riparte dal primo ID corrispondente, incluso. **Limitazione attuale:** serve passare anche `--okIunFile <file-esistente>` in questa modalità: il file viene aperto prima della scelta dell'azione, anche se `retrieve` non ne legge le righe.

## Input e output

| File | Contenuto |
| --- | --- |
| Input `--okIunFile` | Una riga come `{"iun":"IUN-DEMO","timestamp":"2026-01-15T10:00:00Z","timelineElementId":"PUBLIC_REGISTRY_CALL.DEMO"}` |
| `reqId.json` | In `exec`, una riga per query avviata con `QueryExecutionId`, `timestamp` e `timelineElementId`; riutilizzabile come `--reqIdFile` |
| `log.json` | Una riga con `Body` e `MessageAttributes` per il risultato letto, oppure il testo `<Empty result>`; non è un array JSON |
| `failed.json` | Errori rilevati dallo script; non fare affidamento su un formato JSON uniforme |

Gli output sono sotto `results/<azione>_<timestamp>/`.

## Effetti e limiti

- `exec` avvia query su `LogAnalyticsWorkGroup`; il workgroup può scrivere i risultati in S3 e la scansione può avere un costo. Lo script non invia messaggi SQS. Trattare i log estratti come dati operativi.
- Il flag `--region` viene accettato ma non applicato al client Athena.
- La query usa la partizione del timestamp e l'ora successiva nello stesso giorno; non gestisce il passaggio a mezzanotte. Il parser legge solo la prima riga dati e dipende dal formato del log.
- Il polling termina per `SUCCEEDED` o `FAILED`, non ha un timeout esplicito e non gestisce `CANCELLED`. Non interpretare `<Empty result>` come prova che la chiamata non sia avvenuta.

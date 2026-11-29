# Estendere la TTL degli indirizzi cartacei

## Descrizione

Per ogni `requestId` cerca le righe in `pn-PaperAddress` e calcola la nuova TTL aggiungendo giorni al valore corrente.

## Installazione

Dalla cartella dello script eseguire `npm install`. Serve accesso a DynamoDB con il profilo `sso_pn-core-<ambiente>`.

## Utilizzo

> **Senza `--dryrun` scrive su DynamoDB.** Partire dalla simulazione e verificare ambiente, ID e nuove scadenze.

```bash
node index.js --envName dev --fileName richieste.txt --days 7 --dryrun
```

`--days` è obbligatorio. Usare un numero intero positivo per estendere la scadenza; il codice lo converte in numero ma non ne convalida l'intervallo.

## Input e output

Un `requestId` per riga, senza duplicati, righe vuote o spazi aggiuntivi. I record originali vengono accodati come JSON Lines in `results/backup.json`, anche con `--dryrun`. La console mostra la TTL precedente e quella calcolata oppure il mancato reperimento della richiesta.

## Effetti e limiti

La modalità simulata legge DynamoDB e scrive il backup locale, ma non aggiorna la tabella. L'operazione non è idempotente: rilanciare gli stessi ID aggiunge nuovamente i giorni alla TTL corrente. Le query non paginano; un errore può lasciare parte degli aggiornamenti già applicata.

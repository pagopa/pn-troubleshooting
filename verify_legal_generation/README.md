# Individuare i riferimenti agli atti generati

## Descrizione

Confronta contatori di generazione e risposta (ACK, workflow, irreperibilità, presa visione e AAR). Per gli scostamenti cerca nella timeline un evento di generazione e ne estrae il riferimento al file. In modalità `--validation` cerca solo l'ACK mittente per ogni IUN.

## Installazione

Dalla cartella dello script eseguire `npm install`. Serve accesso in lettura a `pn-Timelines` tramite il profilo CORE dell'ambiente indicato.

## Utilizzo

```bash
node index.js --envName dev --fileName contatori.csv
node index.js --envName dev --fileName iun.txt --validation
```

## Input e output

- **Default:** CSV separato da virgole con intestazioni `iun,ack_gen,ack_res,work_gen,work_fail_res,work_succ_res,unr_gen,unr_resp,not_view_gen,not_view_resp,aar_gen,aar_resp`.
- **`--validation`:** file di testo con un IUN per riga; rimuovere le righe vuote.
- **Output:** aggiunge a `results/result.json` una riga contenente un array di oggetti con `iun` e `legalFact`, senza il prefisso `safestorage://`. Esecuzioni successive aggiungono altri array.

## Effetti e limiti

Non genera, scarica o modifica gli atti. Legge una sola pagina della timeline per query e usa il primo evento corrispondente; se non lo trova, lo script può interrompersi. Il report non prova che il file esista in SafeStorage.

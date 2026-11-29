# Cercare elementi DynamoDB per chiave di partizione

## Descrizione

Esegue una query per ogni chiave nel file di input. Non esegue una scansione della tabella.

## Installazione

Dalla cartella dello script eseguire `npm install`. Serve un profilo autorizzato a leggere la tabella; `pn-common` ricava il profilo da `--account` e `--envName` (ad esempio `sso_pn-core-dev` per `core` e `dev`).

## Utilizzo

```bash
node index.js --envName dev --account core --fileName chiavi.txt \
  --tableName DemoTable --keyName pk
```

Le opzioni nell'esempio sono obbligatorie. `--prefix` e `--suffix` aggiungono testo a ogni chiave. `--outputFormat` vale `json` per default; `marshall` mantiene i tipi nativi di DynamoDB. Ogni altro valore produce JSON semplice.

## Input e output

File di testo con una chiave per riga; spazi ai bordi e righe vuote vengono ignorati. Se trova risultati, scrive un elemento per riga (JSON Lines) in `result/<ambiente>-<timestamp>/<tabella>`, senza estensione aggiunta. Le chiavi senza risultati vengono segnalate a console.

## Effetti e limiti

Non modifica la tabella, ma scrive i dati estratti in locale. Accetta solo chiavi di partizione di tipo stringa; non filtra per chiave di ordinamento e non pagina i risultati. Una query può quindi restituire solo una parte degli elementi associati alla chiave.

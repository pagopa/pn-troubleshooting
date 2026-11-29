# Consultare versione e stato di una richiesta External Channel

## Descrizione

Legge `pn-EcRichiesteMetadati` in CONFINFO per ogni `requestId`, aggiungendo il prefisso `pn-cons-000~` alla chiave di ricerca.

## Installazione

Dalla cartella dello script eseguire `npm install`. Serve accesso in lettura alla tabella con il profilo `sso_pn-confinfo-<ambiente>`.

## Utilizzo

```bash
node index.js --envName dev --fileName richieste.txt
```

## Input e output

Un ID senza il prefisso per riga. L'output dei record viene stampato a console con colonne `requestId,version,statusRequest,lastUpdateTimestamp`; lo script non crea un file.

## Effetti e limiti

Non modifica la tabella. Legge il primo risultato senza verificare che esista: una riga vuota, un ID assente o un record privo dei campi attesi possono interrompere l'elaborazione. `--dryrun` è accettato ma non cambia il comportamento.

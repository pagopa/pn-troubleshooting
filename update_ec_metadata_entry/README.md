# Aggiornare metadati delle richieste External Channel

## Descrizione

Legge le richieste in `pn-EcRichiesteMetadati`, aggiungendo `pn-cons-000~` alla chiave di ricerca, e prepara l'aggiornamento in base agli stati cartacei.

## Installazione

Servono Node.js, `npm install` e accesso autorizzato a DynamoDB nell'ambiente indicato.

## Utilizzo

> Senza `--dryrun` aggiorna la tabella. Verificare gli ID e iniziare con la simulazione.

`node index.js --envName <ambiente> --fileName <file> --dryrun`

## Input e output

Un `requestId` per riga, senza il prefisso. Lo script accoda i metadati come JSON Lines in `result.json` nella directory corrente e in simulazione stampa l'aggiornamento a console.

## Effetti e limiti

Il dry-run evita la scrittura DynamoDB ma non le letture o l'output locale. Usare [check_version_requestId](../check_version_requestId/README.md) per una semplice consultazione di stato e versione.

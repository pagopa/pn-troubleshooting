# PN-10223: ripresa di richieste cartacee

## Descrizione

Procedura specifica del ticket. A partire da un `requestId`, consulta la timeline e i dati di consegna, ricostruisce la richiesta e, quando applicabile, la ripubblica su `pn-paper_channel_requests`.

## Installazione

Installare le dipendenze Node con `npm install`. Il flusso richiede accesso a DynamoDB, SQS e ai servizi autorizzati di decodifica degli identificativi.

## Utilizzo

Non riutilizzare come redrive generico: lo script pubblica messaggi senza dry-run. L'entry point `index.js` richiede `--envName` e `--fileName`.

## Input e output

Elenco dei `requestId` coinvolti. La console riporta le richieste elaborate e un riepilogo di quelle fallite.

## Effetti e limiti

Verificare il perimetro del ticket e la timeline prima del riuso. I log possono contenere payload e dati personali; non committarli o condividerli.

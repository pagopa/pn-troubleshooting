# Riparazione CLP da elenco di deduplica

## Descrizione

Procedura una tantum che ricava richieste cartacee da correlazioni di un elenco storico e prepara eventi External Channel.

## Installazione

Servono Node.js e `npm install`. L'input storico non va sostituito con un dump generico.

## Utilizzo

`index.js` richiede `--awsCoreProfile`. Senza `--publish` costruisce e stampa gli eventi senza pubblicarli.

## Input e output

Il nome del file di input è fissato nel codice (`20231027_listadeduplica_out.json`). Il riepilogo è a console.

## Effetti e limiti

`--publish` invia su SQS **e** tenta di cancellare le corrispondenti voci Paper Request Error. Le due operazioni non sono atomiche; non trattare un rilancio come sicuro.

# Riparare la disponibilità e la retention di allegati SafeStorage

## Descrizione

Legge le notifiche indicate nel CSV, controlla i relativi allegati e calcola la nuova retention. A seconda dello stato può intervenire su S3, DynamoDB e sull'API SafeStorage.

## Installazione

Servono Node.js, `npm install` e accesso autorizzato a CORE, CONFINFO e SafeStorage.

## Utilizzo

> Senza `--dryrun` può rimuovere marker di cancellazione S3, riportare record documentali allo stato `attached` e aggiornare la retention.

`node index.js --envName <ambiente> --fileName <file.csv> --dryrun`

## Input e output

CSV con intestazioni, separato da `;`. Il codice usa l'IUN e, per il calcolo della retention, `refinement_or_viewed_ts` dove disponibile. L'esito è a console e, per alcune operazioni, in report `logs.json`.

## Effetti e limiti

L'aggiornamento non è atomico tra servizi. La simulazione non sostituisce una verifica di versione e retention dell'oggetto prima dell'intervento.

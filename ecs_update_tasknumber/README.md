# Aggiornare capacità e autoscaling dei servizi ECS

## Descrizione

Applica configurazioni di numero desiderato di task e limiti di autoscaling ai servizi ECS selezionati.

## Installazione

Servono Node.js, `npm install` e accesso autorizzato all'ambiente. Il codice in alcuni percorsi legge anche configurazione da `pn-configuration`.

## Utilizzo

> **Intervento sull'infrastruttura, senza dry-run.** Verificare configurazioni e capacità attesa prima di usare `index.js` con `--envName` e, per la variante di carico, `--loadtest`.

## Input e output

Usa le configurazioni sotto [`conf`](./conf/) e, a seconda della modalità, parametri da `pn-configuration`. Riporta a console i servizi elaborati o saltati.

## Effetti e limiti

Può avviare o fermare task e cambiare la capacità minima e massima; un errore può lasciare solo parte degli aggiornamenti applicata. Il riepilogo non è una verifica dello stato finale di ECS.

# Controllare scheduler ed esecuzioni del Delayer

## Descrizione

Consulta l'ultima esecuzione Step Functions e lo stato degli scheduler del Delayer e stima eventuali esecuzioni perse.

## Installazione

Servono Bash, AWS CLI e un profilo autorizzato alle letture di Step Functions e Scheduler.

## Utilizzo

`bash check_delayer_info.sh <profilo-aws> [regione]`

## Input e output

Non richiede file di input. Mostra a console gli stati e la stima delle esecuzioni perse.

## Effetti e limiti

Non avvia esecuzioni né modifica scheduler. La stima dedotta dall'orario pianificato non sostituisce un controllo della cronologia effettiva.

# Generare e distribuire il report del tracker cartaceo

## Descrizione

Esegue una query Athena, avvia il controllo del tracker e pubblica il report in S3, notificando tramite SNS un URL prefirmato.

## Installazione

Servono Bash, AWS CLI, Node.js e le dipendenze dello script di controllo richiamato.

## Utilizzo

> Scrive in S3 e pubblica su SNS: verificare account, bucket e destinatari prima dell'esecuzione.

`bash paper_tracker_agent.sh -b <bucket> -f <file-output> -t <topic-sns>`

## Input e output

I parametri identificano il bucket, il file di output e il topic. Il risultato è un report con un collegamento a scadenza.

## Effetti e limiti

Chi dispone dell'URL può accedere al report finché è valido. Non pubblicare il collegamento o il report in canali non autorizzati.

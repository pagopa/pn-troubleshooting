# Analizzare la dimensione delle DLQ nel tempo

## Descrizione

`checkDLQMaxMediumValue.sh` consulta `ApproximateNumberOfMessagesVisible` su CloudWatch e calcola massimo assoluto e media dei massimi giornalieri negli ultimi 60 giorni.

## Installazione

Servono Bash, AWS CLI e `jq`.

## Utilizzo

La lista delle code è nel blocco `QUEUES` dello script. I valori iniziali sono segnaposto. Il comando accetta un solo argomento: `bash checkDLQMaxMediumValue.sh <profilo-aws>`.

## Input e output

Non legge un file. Stampa massimi giornalieri e aggregati a console.

## Effetti e limiti

Legge metriche e non riceve messaggi dalla coda. La media è calcolata sui datapoint disponibili; zero in assenza di datapoint non prova che la coda fosse vuota.

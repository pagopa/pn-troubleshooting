# Trovare log group senza tag `Microservice`

## Descrizione

Elenca i log group CloudWatch dell'account CORE che non hanno la chiave di tag `Microservice`.

## Installazione

Servono Bash, AWS CLI, `jq` e permessi di lettura sui log group e sui tag.

## Utilizzo

`bash run.sh <ambiente>` usa `sso_pn-core-<ambiente>` in `eu-south-1`.

## Input e output

Non richiede file; stampa i nomi a console.

## Effetti e limiti

Non aggiunge tag. Un errore nel recupero dei tag non costituisce prova che il tag manchi; verificare eventuali errori della CLI.

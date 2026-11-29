# Risolvere UID in codici fiscali

## Descrizione

Legge una lista di UID, li raggruppa e interroga il servizio di decodifica.

## Installazione

Dalla cartella dello script eseguire `npm install`. L'API Data Vault deve essere raggiungibile su `127.0.0.1:8888`. `--envName` etichetta l'output, ma non cambia l'endpoint: verificare a quale ambiente è collegato l'accesso locale.

## Utilizzo

`node index.js --envName <ambiente> --fileName <file> [--dimensionRequest <numero>]`

`--fileName` ha alias `-t`. `--dimensionRequest` accetta solo interi da 1 a 100, con default 10.

## Input e output

Un UID per riga. Il risultato JSON viene scritto sotto `results/`, in una cartella per ambiente e data.

## Effetti e limiti

L'output può contenere codici fiscali. Trattarlo come dato personale e conservarlo solo nei percorsi autorizzati.

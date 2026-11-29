# Riparare indirizzi cartacei usando Address Manager

## Descrizione

Rilegge gli indirizzi delle notifiche, richiede la normalizzazione e, se applicabile, aggiorna i riferimenti in CONFINFO e i dati cartacei in CORE.

## Installazione

Servono Node.js, `npm install`, accesso ai due account e connettività verso Address Manager. Verificare la configurazione locale, incluso `BASE_URL`.

## Utilizzo

> **Lo script aggiorna dati, senza modalità di simulazione.** `index.js` richiede `--envName` e `--fileName`; usare soltanto un elenco di richieste autorizzate.

## Input e output

Legge un file di testo con un `requestId` per riga. I dettagli dell'elaborazione sono a console e possono includere indirizzi.

## Effetti e limiti

Può aggiornare `pn-ConfidentialObjects`, `pn-PaperAddress` e `pn-PaperRequestDelivery`, usando KMS per i campi cifrati. Un errore può lasciare aggiornamenti parziali fra le tabelle; non conservare i log in Git.

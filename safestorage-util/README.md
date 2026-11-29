# Utility Shell per trasferimenti SafeStorage

## Descrizione

[`download.sh`](./download.sh) recupera un file tramite l'API SafeStorage. [`upload_file.sh`](./upload_file.sh) invia la richiesta di caricamento e trasferisce il file all'URL ottenuto.

## Installazione

Servono Bash, `curl` e connettività verso un endpoint autorizzato. Consultare l'help dei singoli script per le opzioni del proprio flusso.

## Utilizzo

Il download identifica il file tramite una chiave; l'upload richiede un file locale e i parametri del client SafeStorage. Non avviare un upload per provare le credenziali o la connettività.

## Input e output

Endpoint e identificativo client sono input di entrambi gli script; la chiave del documento o il percorso locale dipendono dall'operazione.

## Effetti e limiti

L'upload scrive in SafeStorage. La modalità verbosa di `curl` può esporre header e URL temporanei: non allegare i log grezzi a ticket o commit.

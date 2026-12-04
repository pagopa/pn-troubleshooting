# Recupero PREPARE primi tentativi — PN-22580

Lo script applica la correzione di `pn-PaperAddress` descritta nel [runbook](https://pagopa.atlassian.net/wiki/x/mAAm0). Usa il file come lista dei requestId da trattare e non consulta `pn-PaperRequestError`: chi esegue lo script deve selezionare solo gli ID da correggere. Non aggiorna CONFINFO o `pn-PaperRequestDelivery` e non esegue il redrive.

## Prerequisiti

- Node.js 22 o successivo e dipendenze installate con `npm install` in questa directory.
- Profili SSO già autenticati per l'ambiente scelto (`sso_pn-core-<env>` e `sso_pn-confinfo-<env>`), in `eu-south-1`. CORE richiede lettura e aggiornamento di `pn-PaperAddress`, lettura dello stack `pn-paper-channel-storage-<env>` e cifratura KMS. CONFINFO richiede lettura di `pn-ConfidentialObjects`.
- Tunnel locale verso Address Manager **dello stesso ambiente**, su `http://localhost:8887` per default. Per una porta diversa usare `--addressManagerUrl`.

## Esecuzione manuale

Il file UTF-8 contiene un requestId PREPARE per riga, senza intestazione. È richiesto il suffisso `.ATTEMPT_0`, tranne per `PREPARE_SIMPLE_REGISTERED_LETTER`, che può terminare direttamente con `.RECINDEX_<n>`. Lo script non aggiunge `.ATTEMPT_0` a questi ID. Le righe vuote vengono ignorate. Il suffisso opzionale `.PCRETRY_<n>` viene rimosso per le chiavi Paper Channel e per l'elenco dei requestId aggiornati.

```bash
node index.js --envName <env> --fileName <file> > requestIds-aggiornati.txt
```

Il comando **scrive su DynamoDB**. Prima delle scritture verifica tutto il lotto, compresa la risposta della deduplica, la variazione del CAP, l'esistenza del `RECEIVER_ADDRESS` e la cifratura dei valori. Gli eventuali campi opzionali del mapping senza valore vengono rimossi; chiavi, nominativi e TTL restano invariati.

Lo stdout contiene solo gli ID confermati; il riepilogo e gli errori sono inviati a stderr. Se una scrittura fallisce, le precedenti restano applicate e lo script termina con codice non zero. Verificare separatamente il record indicato come non confermato prima di riprovare o eseguire il redrive. Per il redrive manuale usare solo gli ID di cui è stato confermato l'aggiornamento. Conservare il file di output in una posizione ad accesso limitato.

## Anteprima (`--dryrun`)

```bash
node index.js --envName <env> --fileName <file> --dryrun
```

Esegue la deduplica e verifica che il CAP sia cambiato, poi confronta i campi proposti con quelli già salvati in `RECEIVER_ADDRESS`. Riporta su stderr, per ogni ID, i valori `prima` e `dopo` dei soli campi che cambierebbero e un totale a fine esecuzione. Un campo presente solo in `prima` verrebbe rimosso; uno presente solo in `dopo` verrebbe aggiunto.

Il report contiene indirizzi in chiaro: non condividerlo e non acquisire stderr in log condivisi. Stdout resta vuoto; il report non va usato come input per il redrive.

Non esegue scritture DynamoDB né cifratura KMS. Usa comunque i servizi live e richiede `kms:Decrypt` sulla chiave di Paper Channel al posto di `kms:Encrypt`; non servono permessi di aggiornamento DynamoDB.

## Test offline

`npm test` usa client AWS e chiamate HTTP simulati.

# Temporary CICD IAM user utility

Script temporanei, basati su `boto3`, per la gestione degli utenti IAM
dell'account `pn-cicd`. Ogni script vive nella propria cartella, con un README
di dettaglio.

| Cartella | Scopo | Scrive su AWS |
|---|---|---|
| [`old_access_keys_analysis/`](./old_access_keys_analysis) | Elenca le access key più vecchie di N giorni, genera il messaggio Slack per chiedere la rotazione e, con `--apply`, disattiva (non elimina) le chiavi `Active` | Solo con `--apply` |
| [`deprovision_users/`](./deprovision_users) | Dato un CSV di utenti, elimina le access key e il login profile (accesso console) | Solo con `--apply` |
| [`reconcile_user_tags/`](./reconcile_user_tags) | Allinea i tag `pn-*` degli utenti ai tag delle policy dei loro gruppi | Solo con `--apply` |

## Requisiti

- Python 3.9 o successivo
- profilo AWS configurato in locale (SSO: `aws sso login --profile <profilo>`)
- `boto3`: `python3 -m pip install -r requirements.txt`

## Convenzioni comuni

- Gli script richiedono sempre `--profile`.
- Modalità obbligatoria: `--analysis` esegue solo letture e mostra cosa verrebbe
  fatto; `--apply` applica le modifiche. Senza una delle due lo script non
  esegue chiamate AWS.
- `--expected-account <id>` (dove disponibile) ferma lo script se il profilo
  punta a un account diverso da quello atteso. Consigliato con `--apply`.
- Ogni esecuzione salva un report in `output/` accanto allo script; gli
  eventuali file in ingresso stanno in `input/`.
- `input/` e `output/` sono escluse da Git dal `.gitignore` del repository,
  perché contengono email, nomi utente e ID di access key.
- Il riepilogo leggibile è su stderr, mantenendo lo stdout utilizzabile.

## Flusso tipico

1. **Rotazione chiavi.** Eseguire `old_access_keys_analysis` con `--analysis`
   (profilo `pn-cicd-ro` sufficiente), copiare il messaggio Slack e inviarlo agli
   utenti. Dopo la scadenza concordata, con un profilo che abbia
   `iam:UpdateAccessKey`, eseguire `--apply` per disattivare le chiavi rimaste
   (opzioni `--exclude-user` e `--skip-used-within-days` per non toccare
   utenti o chiavi in uso).
2. **Utenti non più autorizzati.** Confrontare gli utenti IAM con
   `external_users.yaml` del repository `eng-aws-authorization-v2`, inserire
   quelli da rimuovere in un CSV in `deprovision_users/input/` ed eseguire
   `deprovision_users` prima con `--analysis`, poi con `--apply`.

## Permessi

`pn-cicd-ro` è in sola lettura: basta per `--analysis`. Per `--apply` servono
permessi di scrittura IAM specifici per ogni script (vedi i singoli README).
Le disattivazioni delle access key sono reversibili; le eliminazioni
(`deprovision_users`) no.

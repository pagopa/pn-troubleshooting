# Deprovisioning utenti IAM da CSV

Per gli utenti elencati in un CSV elimina tutte le access key ed elimina il
login profile, disattivando l'accesso alla console. Non elimina l'utente.

## Struttura

- `deprovision_users.py`: script
- `input/`: CSV in ingresso (colonna `user`/`username`/`email`, oppure una
  sola colonna senza intestazione)
- `output/`: report JSON `deprovision-*.json` generati a ogni esecuzione

## Requisiti

- Python 3.9+ e `boto3` (`python3 -m pip install -r ../requirements.txt`)
- Permessi: `sts:GetCallerIdentity`, `iam:ListUsers`, `iam:ListAccessKeys`,
  `iam:GetLoginProfile` e, con `--apply`, `iam:DeleteAccessKey` e
  `iam:DeleteLoginProfile`

## Utilizzo

`--input` è il percorso del CSV, relativo alla cartella dello script (o assoluto).

```shell
# mostra cosa verrebbe fatto, senza scritture
python3 deprovision_users.py --profile <aws-profile> \
  --input input/users_to_deprovision.csv --analysis

# applica
python3 deprovision_users.py --profile <aws-profile> \
  --input input/users_to_deprovision.csv --expected-account <account-id> --apply
```

Gli utenti del CSV non presenti in IAM sono riportati in `not_found_in_iam`.

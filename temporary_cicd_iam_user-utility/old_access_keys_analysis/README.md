# Access key IAM più vecchie di N giorni

Elenca gli utenti IAM con almeno una access key `Active` più vecchia di N giorni
(default 90), con stato, data di creazione, età e ultimo uso. Le chiavi `Inactive`
sono sempre escluse. Con `--apply`
disattiva (stato `Inactive`) le chiavi `Active` trovate, senza eliminarle: la
chiave si può riattivare con `aws iam update-access-key --status Active`.

Permessi: `sts:GetCallerIdentity`, `iam:ListUsers`, `iam:ListAccessKeys`,
`iam:GetAccessKeyLastUsed` e, con `--apply`, `iam:UpdateAccessKey`. Richiede
`boto3`. Una modalità tra `--analysis` e `--apply` è obbligatoria.

```shell
# solo lettura: mostra cosa verrebbe disattivato
python3 old_access_keys.py --profile <aws-profile> --analysis
python3 old_access_keys.py --profile <aws-profile> --days 90 --analysis

# disattiva le chiavi Active più vecchie di 90 giorni
python3 old_access_keys.py --profile <aws-profile> --expected-account <account-id> --apply
```

Per non disattivare alcune chiavi:

```shell
python3 old_access_keys.py --profile <aws-profile> --analysis \
  --exclude-user $utente \
  --skip-used-within-days 30
```

- `--exclude-user` (ripetibile): utente da non toccare.
- `--skip-used-within-days N`: salta le chiavi usate negli ultimi N giorni.

Le chiavi saltate restano nell'elenco, nel CSV (colonna `skip_reason`) e nel
messaggio Slack: devono comunque essere ruotate.

Il riepilogo è su stderr; lo stdout contiene il messaggio Slack pronto da
incollare (utenze tecniche senza email elencate a parte). In `output/` vengono
salvati `old-access-keys-*-analysis|apply.json`, `.csv` e `.slack.txt`. Lo script non invia
nulla a Slack.

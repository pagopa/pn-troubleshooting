# Confrontare le tabelle DynamoDB con i template di backup

## Descrizione

Confronta l'elenco delle tabelle DynamoDB di CORE e CONFINFO con le selezioni di backup dichiarate nei rispettivi template di `pn-infra`.

## Installazione

Dalla cartella dello script eseguire `npm install`. Servono permessi `dynamodb:ListTables` su entrambi i profili `sso_pn-core-<ambiente>` e `sso_pn-confinfo-<ambiente>`. Il client usa `eu-south-1`.

## Utilizzo

```bash
node index.js --envName dev --folderPath /percorso/ai/template
```

## Input e output

La cartella deve contenere `pn-backup_core_dynamotable.yaml` e `pn-backup_confinfo_dynamotable.yaml`, con le risorse della selezione `TagBasedBackupSelection` definite tramite `Fn::Sub`. A console vengono stampate le righe suggerite per le tabelle mancanti e i nomi delle tabelle da rimuovere.

## Effetti e limiti

Non modifica i template, le tabelle o i backup. Esclude `terraform-lock`. Il confronto non verifica lo stato di backup, le policy attive o la disponibilità di punti di ripristino.

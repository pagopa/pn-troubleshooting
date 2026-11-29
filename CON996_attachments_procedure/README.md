# CON996: correzione degli allegati e ripresa del flusso cartaceo

## Descrizione

Procedura a più passi: identifica gli allegati di una richiesta cartacea, prepara PDF corretti, li carica in SafeStorage, aggiorna i riferimenti in `pn-PaperRequestDelivery` e gestisce il redrive e l'eventuale ripristino.

> La procedura può caricare file, aggiornare DynamoDB e ripubblicare eventi. Non esiste un dry-run per l'intero flusso. Conservare separatamente input, report e backup prima degli interventi.

## Installazione

Seguire i prerequisiti dei singoli step, inclusi profilo e account corretti, dipendenze PDF e connettività verso SafeStorage. Eseguire ogni comando dalla cartella dell'entry point indicato.

## Utilizzo

| Passo | Input | Azione e output da conservare |
| --- | --- | --- |
| 0. Identificare gli allegati | Elenco dei `requestId` coinvolti, con suffisso `.PCRETRY_n` dove richiesto | [retrieve_attachments_from_requestid](../retrieve_attachments_from_requestid/README.md) produce record con richiesta, IUN e allegati. Conservare il file per il passo 3. |
| 1. Preparare i PDF | Output del passo 0 e parametri di conversione | [1_pdf-fixer](./1_pdf-fixer/README.md) produce PDF e `report.json`; consultare [1bis_pdf-fixer](./1bis_pdf-fixer/README.md) per la variante documentata. |
| 2. Caricare i PDF | Report del passo 1 e file di cache (`{}` per la prima esecuzione) | [2_safestorage_uploader](./2_safestorage_uploader/README.md) richiede connettività verso l'ALB CONFINFO. Conservare il suo `report.json`, distinto dal report precedente. |
| 3. Acquisire il backup | Output del passo 0 | [3_backup_paper_request_delivery](./3_backup_paper_request_delivery/README.md) esporta i dati originali. Verificare che siano presenti tutte le richieste interessate. |
| 4. Aggiornare i riferimenti | File JSON Lines degli atti per `requestId` e report del passo 2 | [4_updatePaperRequestDelivery](./4_updatePaperRequestDelivery/README.md) associa i vecchi `fileKey` ai nuovi metadati e produce `output.json` con i riferimenti precedenti, indicizzati per nuova chiave. |
| 5. Riprendere il flusso | Elenco di `requestId` con il `.PCRETRY_n` atteso per il redrive | Seguire [redrive_paper_event](../redrive_paper_event/README.md), verificando la variante massiva, il set di ID e i profili CORE/CONFINFO prima di ripubblicare. |
| 6. Ripristinare i riferimenti, se previsto dal runbook | File degli atti e copia di `output.json` prodotto al passo 4 | Riutilizzare [4_updatePaperRequestDelivery](./4_updatePaperRequestDelivery/README.md), prima con `--dryrun`. Conservare una copia separata perché un'altra esecuzione può riscrivere `output.json`. |

## Input e output

Non confondere il report dei PDF locali, il report SafeStorage con le nuove chiavi e la mappa di ripristino del passo 4. I due report si chiamano entrambi `report.json` ma hanno forme e ruoli diversi. Non versionare allegati, report o dump con dati reali.

## Effetti e limiti

`--dryrun` al passo 4 evita l'aggiornamento della tabella, non le letture AWS né la scrittura locale. Il redrive è un'operazione distinta: il ripristino dei riferimenti non annulla un evento già ripubblicato.

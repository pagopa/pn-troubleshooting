# pn-troubleshooting

Script e procedure operative per diagnosticare e risolvere problemi di SEND. Parti dal problema che vuoi risolvere; il README della singola cartella contiene prerequisiti, comandi e formati di input/output.

## Prima di eseguire uno script

- Verifica ambiente, account, regione e risorsa di destinazione. Gli script non usano tutti gli stessi flag o le stesse convenzioni per i profili AWS.
- Distingui **consultazione**, **lettura con effetti** (per esempio la visibilità SQS) e **intervento** (scrittura, cancellazione, replay o ripristino). Non dare per scontato che esista un dry-run.
- Non versionare dump, log, credenziali o dati reali. Le eccezioni per gli output locali vanno nel [`.gitignore` di root](./.gitignore); usa fixture sintetiche esplicitamente versionabili.

## Catalogo per attività

Le guide contrassegnate **pilota** sono state confrontate con il codice in questa tranche; le altre voci rimandano alla documentazione esistente.

### Log e diagnostica

| Obiettivo | Guida |
| --- | --- |
| Cercare nei log Athena una chiamata ai registri nazionali associata a una timeline | [retrieve_registrycall_from_athena](./retrieve_registrycall_from_athena/README.md) **pilota** |
| Eseguire una query Athena preconfigurata ed esportare i risultati | [retrieve_from_athena_template](./retrieve_from_athena_template/README.md) |
| Estrarre log o eventi da un input operativo o da un allarme | [data_extractor](./data_extractor/README.md) |
| Estrarre log archiviati in S3 | [extract_log_from_s3](./extract_log_from_s3/README.md) |
| Estrarre log di audit da OpenSearch | [opensearch_audit_extraction](./opensearch_audit_extraction/README.md) |

### Code, stream e redrive

| Obiettivo | Guida |
| --- | --- |
| Esportare da SQS senza cancellare; la ricezione cambia la visibilità dei messaggi | [dump_sqs](./dump_sqs/README.md) **pilota** |
| Esportare e cancellare durante la lettura | [dump_sqs_with_delete](./dump_sqs_with_delete/README.md) **pilota** |
| Rimuovere messaggi selezionati tramite hash | [remove_from_sqs](./remove_from_sqs/README.md) |
| Ripubblicare da DLQ, file o altro input | [put_dlq_event_to_SQS](./put_dlq_event_to_SQS/README.md), [put_event_to_SQS](./put_event_to_SQS/README.md), [put_dlq_event_to_kinesis](./put_dlq_event_to_kinesis/README.md) |
| Verificare eventi webhook duplicati | [check_webhook_events_duplicated](./check_webhook_events_duplicated/README.md) |

### Notifiche, cartaceo e PEC

| Obiettivo | Guida |
| --- | --- |
| Ottenere timeline o identificativi a partire dagli IUN | [timelines_from_iuns](./timelines_from_iuns/README.md), [retrieve_requestId_from_iun](./retrieve_requestId_from_iun/README.md), [find_timeline_elementId](./find_timeline_elementId/README.md) |
| Verificare stato, feedback ed eventi delle richieste | [check_status_request](./check_status_request/README.md), [check_feedback_from_requestId](./check_feedback_from_requestId/README.md), [check_feedback_from_requestId_simplified](./check_feedback_from_requestId_simplified/README.md), [check_ec_events](./check_ec_events/README.md), [check_pec_events](./check_pec_events/README.md) |
| Analizzare errori cartacei e indirizzi | [get_paper_request_details](./get_paper_request_details/README.md), [get_pnPaperError](./get_pnPaperError/README.md), [find_discovered_address](./find_discovered_address/README.md), [paper_address_decode](./paper_address_decode/README.md), [edit_paper_address](./edit_paper_address/README.md), [paper_address_limit_correction](./paper_address_limit_correction/README.md), [false_negative_ec_tracker](./false_negative_ec_tracker/README.md) |
| Recuperare allegati o informazioni sul mittente | [retrieve_attachments_from_iun](./retrieve_attachments_from_iun/README.md), [retrieve_attachments_from_requestid](./retrieve_attachments_from_requestid/README.md), [retrieve_sender_CON996](./retrieve_sender_CON996/README.md), [retrieve_info_sender_from_requestId](./retrieve_info_sender_from_requestId/README.md), [retrieve_iun_from_file](./retrieve_iun_from_file/README.md) |
| Recuperare o correggere un flusso cartaceo | [CON996](./CON996_attachments_procedure/README.md) **pilota**, [redrive_paper_event](./redrive_paper_event/README.md), [redrive_prepare_analog_9931](./redrive_prepare_analog_9931/README.md), [redrive_prepare_analog_start_event](./redrive_prepare_analog_start_event/README.md), [remove_from_paper_error](./remove_from_paper_error/README.md) |
| Fermare o sbloccare una notifica analogica | [tech_stop_analog_notification](./tech_stop_analog_notification/README.md), [tech_stop_analog_notification_unlock](./tech_stop_analog_notification_unlock/README.md) |
| Analizzare o gestire azioni e violazioni SLA | [dump_sla_violation](./dump_sla_violation/README.md), [sla_violations_start_workflow](./sla_violations_start_workflow/README.md), [disable_future_actions](./disable_future_actions/README.md), [refuse_invalid_timelines](./refuse_invalid_timelines/README.md), [recovery_dp-inputs](./recovery_dp-inputs/README.md) |

### SafeStorage e conservazione

| Obiettivo | Guida |
| --- | --- |
| Verificare eventi, stato e retention di un documento | [verify_ss_file_events](./verify_ss_file_events/README.md), [check_safestorage_to_deliverypush](./check_safestorage_to_deliverypush/README.md), [verify_if_exists_or_stolen](./verify_if_exists_or_stolen/README.md), [ss-coherence-check](./ss-coherence-check/README.md), [ss-manage-retention](./ss-manage-retention/README.md) |
| Richiedere il recupero da Glacier o estendere la retention degli allegati | [retrieve_glacier_s3](./retrieve_glacier_s3/README.md), [increase_doc_retention_for_late_notifications](./increase_doc_retention_for_late_notifications/README.md) |
| Estrarre errori di conservazione, preparare o ritrasmettere documenti | [legal_conservation_error_extractor](./legal_conservation_error_extractor/README.md), [generate_legal_conservation_input](./generate_legal_conservation_input/README.md), [legal_conservation_retry](./legal_conservation_retry/README.md), [legal_conservation_inject](./legal_conservation_inject/README.md) |
| Verificare modelli o modificare lo stato di un documento | [diff_document_template](./diff_document_template/README.md), [change_document_state](./change_document_state/README.md) |

### Dati e infrastruttura

| Obiettivo | Guida |
| --- | --- |
| Leggere o esportare dati da DynamoDB | [retrieve_from_dynamo_by_pk](./retrieve_from_dynamo_by_pk/README.md), [scan_dynamoDB](./scan_dynamoDB/README.md), [dump_dynamodb](./dump_dynamodb/README.md) |
| Caricare, aggiornare o verificare dati e backup DynamoDB | [dynamo_db_load_batch](./dynamo_db_load_batch/README.md), [upsert_dynamodb](./upsert_dynamodb/README.md), [check_backup_dynamodb](./check_backup_dynamodb/README.md), [check_ttl_expiration](./check_ttl_expiration/README.md), [extend_ttl_expiration](./extend_ttl_expiration/README.md) |
| Analizzare o generare metadati delle notifiche | [retrieve_notification_metadata](./retrieve_notification_metadata/README.md), [notificationMetadata-analysis](./notificationMetadata-analysis/README.md), [notificationMetadata-generation](./notificationMetadata-generation/README.md), [check_category_from_iun](./check_category_from_iun/README.md) |
| Consultare dati RADD o IPA | [check_radd_info](./check_radd_info/README.md), [retrieve_taxid_by_ipacode](./retrieve_taxid_by_ipacode/README.md) |
| Confrontare configurazioni o osservare servizi | [compare-config](./compare-config/README.md), [ecs_tasks_status](./ecs_tasks_status/README.md), [ecs-services-catalog](./ecs-services-catalog/README.md), [kms_inventory](./kms_inventory/README.md) |
| Gestire certificati, credenziali o chiavi | [check_certificate](./check_certificate/README.md), [replace_certificate](./replace_certificate/README.md), [cognito_reset_password](./cognito_reset_password/README.md), [generate_jws](./generate_jws/README.md), [kms_key_rotation](./kms_key_rotation/README.md) |

## Altre cartelle

- [pn-common](./pn-common/) è una libreria condivisa, non un runbook.
- [automation_scripts](./automation_scripts/) raccoglie automazioni e guide locali. Le procedure sotto [`_old`](./automation_scripts/_old/) non sono un percorso operativo consigliato.
- Cartelle legate a ticket o con prefisso `temporary_` possono essere interventi circoscritti: verificare il contesto prima di riutilizzarle.
- Questo catalogo non è ancora esaustivo. Per le voci non elencate, consultare la guida nella cartella e controllare che corrisponda all'entry point effettivo.

## Come documentare uno script

Mantenere **Descrizione**, **Installazione** e **Utilizzo**; aggiungere **Input e output** ed **Effetti e limiti**. Riportare opzioni e default verificati nel codice, distinguere formati come CSV, JSON e JSON Lines e mettere gli avvisi sulle operazioni con effetti prima del comando. Per le procedure, indicare quale output alimenta ogni passo. Un eventuale sito HTML dovrebbe essere generato da questi Markdown.

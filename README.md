# pn-troubleshooting

Script e procedure operative per diagnosticare e risolvere problemi di SEND. Parti dal problema che vuoi risolvere; il README della singola cartella contiene prerequisiti, comandi e formati di input/output.

## Prima di eseguire uno script

- Verifica ambiente, account, regione e risorsa di destinazione. Gli script non usano tutti gli stessi flag o le stesse convenzioni per i profili AWS.
- Distingui **consultazione**, **lettura con effetti** (per esempio la visibilità SQS) e **intervento** (scrittura, cancellazione, replay o ripristino). Non dare per scontato che esista un dry-run.
- Non versionare dump, log, credenziali o dati reali. Le eccezioni per gli output locali vanno nel [`.gitignore` di root](./.gitignore); usa fixture sintetiche esplicitamente versionabili.

## Catalogo per attività

Le guide contrassegnate **pilota** o **allineata** sono state confrontate con il codice, ma non eseguite su AWS. Le altre voci rimandano alla documentazione esistente.

### Log e diagnostica

| Obiettivo | Guida |
| --- | --- |
| Cercare nei log Athena una chiamata ai registri nazionali associata a una timeline | [retrieve_registrycall_from_athena](./retrieve_registrycall_from_athena/README.md) **pilota** |
| Eseguire una query Athena preconfigurata ed esportare i risultati | [retrieve_from_athena_template](./retrieve_from_athena_template/README.md) |
| Estrarre log o eventi da un input operativo o da un allarme | [data_extractor](./data_extractor/README.md) |
| Esportare gli eventi di uno stream CloudWatch Logs noto | [get_logs](./get_logs/README.md) **allineata** |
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
| Consultare versione e stato External Channel in CONFINFO | [check_version_requestId](./check_version_requestId/README.md) **allineata** |
| Analizzare errori cartacei e indirizzi | [get_paper_request_details](./get_paper_request_details/README.md), [get_pnPaperError](./get_pnPaperError/README.md), [find_discovered_address](./find_discovered_address/README.md), [paper_address_decode](./paper_address_decode/README.md), [edit_paper_address](./edit_paper_address/README.md), [paper_address_limit_correction](./paper_address_limit_correction/README.md), [false_negative_ec_tracker](./false_negative_ec_tracker/README.md) |
| Recuperare allegati o informazioni sul mittente | [retrieve_attachments_from_iun](./retrieve_attachments_from_iun/README.md), [retrieve_attachments_from_requestid](./retrieve_attachments_from_requestid/README.md), [retrieve_sender_CON996](./retrieve_sender_CON996/README.md), [retrieve_info_sender_from_requestId](./retrieve_info_sender_from_requestId/README.md), [retrieve_iun_from_file](./retrieve_iun_from_file/README.md) |
| Recuperare o correggere un flusso cartaceo | [CON996](./CON996_attachments_procedure/README.md) **pilota**, [redrive_paper_event](./redrive_paper_event/README.md), [redrive_prepare_analog_9931](./redrive_prepare_analog_9931/README.md), [redrive_prepare_analog_start_event](./redrive_prepare_analog_start_event/README.md), [remove_from_paper_error](./remove_from_paper_error/README.md) |
| Fermare o sbloccare una notifica analogica | [tech_stop_analog_notification](./tech_stop_analog_notification/README.md), [tech_stop_analog_notification_unlock](./tech_stop_analog_notification_unlock/README.md) |
| Analizzare o gestire azioni e violazioni SLA | [dump_sla_violation](./dump_sla_violation/README.md), [sla_violations_start_workflow](./sla_violations_start_workflow/README.md), [disable_future_actions](./disable_future_actions/README.md), [refuse_invalid_timelines](./refuse_invalid_timelines/README.md), [recovery_dp-inputs](./recovery_dp-inputs/README.md) |
| Misurare violazioni SLA e pubblicare una metrica CloudWatch | [check_validation_sla](./check_validation_sla/README.md) **allineata** |

### SafeStorage e conservazione

| Obiettivo | Guida |
| --- | --- |
| Verificare eventi, stato e retention di un documento | [verify_ss_file_events](./verify_ss_file_events/README.md), [check_safestorage_to_deliverypush](./check_safestorage_to_deliverypush/README.md), [verify_if_exists_or_stolen](./verify_if_exists_or_stolen/README.md), [ss-coherence-check](./ss-coherence-check/README.md), [ss-manage-retention](./ss-manage-retention/README.md) |
| Richiedere il recupero da Glacier o estendere la retention degli allegati | [retrieve_glacier_s3](./retrieve_glacier_s3/README.md), [increase_doc_retention_for_late_notifications](./increase_doc_retention_for_late_notifications/README.md) |
| Estrarre errori di conservazione, preparare o ritrasmettere documenti | [legal_conservation_error_extractor](./legal_conservation_error_extractor/README.md), [generate_legal_conservation_input](./generate_legal_conservation_input/README.md), [legal_conservation_retry](./legal_conservation_retry/README.md), [legal_conservation_inject](./legal_conservation_inject/README.md) |
| Verificare modelli o modificare lo stato di un documento | [diff_document_template](./diff_document_template/README.md), [change_document_state](./change_document_state/README.md) |
| Recuperare i riferimenti agli atti dalle timeline | [verify_legal_generation](./verify_legal_generation/README.md) **allineata** |

### Dati e infrastruttura

| Obiettivo | Guida |
| --- | --- |
| Cercare elementi DynamoDB per chiave, senza scansione | [retrieve_from_dynamo_by_pk](./retrieve_from_dynamo_by_pk/README.md) **allineata** |
| Esportare un'intera tabella DynamoDB come array o JSON Lines | [scan_dynamoDB](./scan_dynamoDB/README.md) **allineata**, [dump_dynamodb](./dump_dynamodb/README.md) **allineata** |
| Scrivere o sostituire elementi DynamoDB da JSON Lines tipizzato o semplice | [dynamo_db_load_batch](./dynamo_db_load_batch/README.md) **allineata**, [upsert_dynamodb](./upsert_dynamodb/README.md) **allineata** |
| Confrontare le tabelle con i template di backup | [check_backup_dynamodb](./check_backup_dynamodb/README.md) **allineata** |
| Consultare la TTL degli indirizzi cartacei | [check_ttl_expiration](./check_ttl_expiration/README.md) **allineata** |
| Estendere la TTL degli indirizzi cartacei | [extend_ttl_expiration](./extend_ttl_expiration/README.md) **allineata** |
| Analizzare o generare metadati delle notifiche | [retrieve_notification_metadata](./retrieve_notification_metadata/README.md), [notificationMetadata-analysis](./notificationMetadata-analysis/README.md), [notificationMetadata-generation](./notificationMetadata-generation/README.md), [check_category_from_iun](./check_category_from_iun/README.md) |
| Consultare dati RADD o IPA | [check_radd_info](./check_radd_info/README.md), [retrieve_taxid_by_ipacode](./retrieve_taxid_by_ipacode/README.md) |
| Confrontare configurazioni o osservare servizi | [compare-config](./compare-config/README.md), [ecs_tasks_status](./ecs_tasks_status/README.md), [ecs-services-catalog](./ecs-services-catalog/README.md), [kms_inventory](./kms_inventory/README.md) |
| Gestire certificati, credenziali o chiavi | [check_certificate](./check_certificate/README.md), [replace_certificate](./replace_certificate/README.md), [cognito_reset_password](./cognito_reset_password/README.md), [generate_jws](./generate_jws/README.md), [kms_key_rotation](./kms_key_rotation/README.md) |

## Altre cartelle

- [pn-common](./pn-common/README.md) è una libreria condivisa, non un runbook.
- [retrieve_logs_from_athena](./retrieve_logs_from_athena/README.md) è un percorso storico; la CLI versionata è in [retrieve_registrycall_from_athena](./retrieve_registrycall_from_athena/README.md).
- [automation_scripts](./automation_scripts/README.md) raccoglie automazioni e guide locali. Le procedure sotto [`_old`](./automation_scripts/_old/) non sono un percorso operativo consigliato.
- Cartelle legate a ticket o con prefisso `temporary_` possono essere interventi circoscritti: verificare il contesto prima di riutilizzarle.

## Altre guide per area

Questi link completano la navigazione per cartella. Dove non indicato diversamente, il collegamento non certifica che la guida preesistente sia stata verificata contro il codice.

- **Code e replay:** [analyze-safestorage-dlq](./analyze-safestorage-dlq/README.md), [fastScripts](./fastScripts/README.md) **allineata**, [from-file-to-sqs](./from-file-to-sqs/README.md), [put_msgs_to_SQS](./put_msgs_to_SQS/README.md), [prepare_availability_event](./prepare_availability_event/README.md), [stream_polling](./stream_polling/README.md), [webhook-stream-version](./webhook-stream-version/README.md), [update_webhook_to_delivering_state](./update_webhook_to_delivering_state/README.md).
- **Cartaceo ed External Channel:** [check-sent-paper-attachment](./check-sent-paper-attachment/README.md), [clear-paper-errors](./clear-paper-errors/README.md), [copy_mailing_receipts](./copy_mailing_receipts/README.md), [false_negative_paper_error](./false_negative_paper_error/README.md), [get-pn-ec-request-status](./get-pn-ec-request-status/README.md), [group_paper_errors](./group_paper_errors/README.md), [manage-request-status](./manage-request-status/README.md), [normalize_address_repair](./normalize_address_repair/README.md) **allineata**, [paper_address_retrack](./paper_address_retrack/README.md), [paper_request_error](./paper_request_error/README.md), [redrive_analog_status](./redrive_analog_status/README.md), [redrive_prepare_flow](./redrive_prepare_flow/README.md), [redrive_specific_analog_status](./redrive_specific_analog_status/README.md), [remove_cancelled_from_paper_error](./remove_cancelled_from_paper_error/README.md), [send_to_pn-ec_consolidatore](./send_to_pn-ec_consolidatore/README.md), [tech_analog_event_correction](./tech_analog_event_correction/README.md), [tracker_check_dryrun](./tracker_check_dryrun/README.md), [tracker_cleanup_notifications](./tracker_cleanup_notifications/README.md), [update_ec_metadata_entry](./update_ec_metadata_entry/README.md) **allineata**, [verify_analog_filekey_order](./verify_analog_filekey_order/README.md).
- **Notifiche e timeline:** [check-notification-refinement](./check-notification-refinement/README.md), [cleanup_previous_notifications](./cleanup_previous_notifications/README.md), [create_action_from_feedback](./create_action_from_feedback/README.md), [disable-attachment-future-action](./disable-attachment-future-action/README.md), [dynamo-insert-actions](./dynamo-insert-actions/README.md), [prepare_blocked_analisys](./prepare_blocked_analisys/README.md), [request-metadata-cleaning](./request-metadata-cleaning/README.md), [retrieve_info_from_timelines](./retrieve_info_from_timelines/README.md), [rework_flow](./rework_flow/README.md), [update_ttl_pn-action](./update_ttl_pn-action/README.md).
- **Allegati, PDF e conservazione:** [check-malformed-pdf](./check-malformed-pdf/README.md), [cleanup-paper-attachments](./cleanup-paper-attachments/README.md), [fill-legal-conservation-stream](./fill-legal-conservation-stream/README.md) **allineata**, [generate_and_send_custom_legal_facts](./generate_and_send_custom_legal_facts/README.md), [get-notification-attachment](./get-notification-attachment/README.md), [list-for-check-malformed-pdf](./list-for-check-malformed-pdf/README.md), [pdf-validator](./pdf-validator/README.md), [prepare_body_legal_generation](./prepare_body_legal_generation/README.md), [prepare_check_retention_attachment](./prepare_check_retention_attachment/README.md), [prepare_manifest_for_S3_batch_operations](./prepare_manifest_for_S3_batch_operations/README.md), [s3-pdf-validator](./s3-pdf-validator/README.md), [safestorage-util](./safestorage-util/README.md) **allineata**, [set_applyRasterization_true](./set_applyRasterization_true/README.md), [ss-backup-fileKey-status](./ss-backup-fileKey-status/README.md), [ss-change-logical-status](./ss-change-logical-status/README.md), [ss-change-technical-status](./ss-change-technical-status/README.md), [ss-check-differences](./ss-check-differences/README.md), [ss-checksum-fix](./ss-checksum-fix/README.md), [ss-prepare-audit-files](./ss-prepare-audit-files/README.md), [ss-upload-file](./ss-upload-file/README.md), [update_metadata_file](./update_metadata_file/README.md) **allineata**.
- **Identità, indirizzi e interoperabilità:** [Send_PDND_OnboardingTech_V3](./Send_PDND_OnboardingTech_V3/README.md), [Send_PDND_SignUP_V3](./Send_PDND_SignUP_V3/README.md), [analyze-radd](./analyze-radd/README.md), [check_address](./check_address/README.md), [check_nr_response](./check_nr_response/README.md), [check_radd_file](./check_radd_file/README.md), [decrypt-saml-request](./decrypt-saml-request/README.md), [deidentify_uids](./deidentify_uids/README.md), [import-radd-registries-csv](./import-radd-registries-csv/README.md), [inipec_error_report](./inipec_error_report/README.md), [jwt-auth](./jwt-auth/README.md), [retrieve_addresses](./retrieve_addresses/README.md), [retrieve_tax_id](./retrieve_tax_id/README.md) **allineata**.
- **Infrastruttura, costi e configurazione:** [ChangeGithubToken](./ChangeGithubToken/README.md), [CheckRepoRules](./CheckRepoRules/README.md), [CostSavingScript](./CostSavingScript/README.md), [auditstorage-ttl-fixer](./auditstorage-ttl-fixer/README.md), [backfill_tags](./backfill_tags/README.md), [change_microservices_log_level](./change_microservices_log_level/README.md), [check_diff_in_pr_params](./check_diff_in_pr_params/README.md), [delete_item_from_DynamoDB_table](./delete_item_from_DynamoDB_table/README.md), [ecs_update_tasknumber](./ecs_update_tasknumber/README.md) **allineata**, [eventbridge-manage-rules](./eventbridge-manage-rules/README.md), [export_for_va](./export_for_va/README.md), [lambda-compatibility-layer](./lambda-compatibility-layer/README.md), [lambda_start_stop_env](./lambda_start_stop_env/README.md), [list_and_categorize_eni](./list_and_categorize_eni/README.md), [log-group-without-tag](./log-group-without-tag/README.md) **allineata**, [prepare_certificates_package](./prepare_certificates_package/README.md), [shutdown_pn](./shutdown_pn/README.md), [update_param_store_radd_certificate](./update_param_store_radd_certificate/README.md).
- **Report, analisi e fatturazione:** [bi_or_not_bi](./bi_or_not_bi/README.md), [bi_or_not_bi__ec_metadata](./bi_or_not_bi__ec_metadata/README.md), [daily-report](./daily-report/README.md), [extract-data](./extract-data/README.md), [extract_check_stock](./extract_check_stock/README.md), [informal_report_csv](./informal_report_csv/README.md), [paper_tender_converter](./paper_tender_converter/README.md), [tech_spark_query](./tech_spark_query/README.md) **allineata**, [timeline_for_invoicing__add_zipcode](./timeline_for_invoicing__add_zipcode/README.md), [update-analog-costs](./update-analog-costs/README.md).
- **Interventi circoscritti, residui e note:** [PN-10223-resolution](./PN-10223-resolution/README.md), [US-06.7-recovery](./US-06.7-recovery/README.md), [change_drivercode_state](./change_drivercode_state/README.md), [delivery-push-action-PN-11794](./delivery-push-action-PN-11794/README.md), [fix_clp](./fix_clp/README.md), [tasks](./tasks/README.md), [temporary_cicd_iam_user_tagging](./temporary_cicd_iam_user_tagging/README.md), [temporary_fix_automation_script_dp-inputs](./temporary_fix_automation_script_dp-inputs/README.md).

## Come documentare uno script

Mantenere **Descrizione**, **Installazione** e **Utilizzo**; aggiungere **Input e output** ed **Effetti e limiti**. Riportare opzioni e default verificati nel codice, distinguere formati come CSV, JSON e JSON Lines e mettere gli avvisi sulle operazioni con effetti prima del comando. Per le procedure, indicare quale output alimenta ogni passo. Un eventuale sito HTML dovrebbe essere generato da questi Markdown.

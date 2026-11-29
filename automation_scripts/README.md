# Automazioni di troubleshooting

Questa cartella raccoglie wrapper Bash che coordinano più strumenti. Prima di eseguirli verificare dipendenze, profilo, ambiente e destinazioni nei rispettivi README.

| Automazione | Guida |
| --- | --- |
| Diagnosi disponibilità External Channel | [check_ec_availability_manager](./check_ec_availability_manager/README.md) |
| Errori cartacei External Channel | [check_ec_cartaceo_errors](./check_ec_cartaceo_errors/README.md) |
| Flusso External Channel → Paper Channel | [check_ec_to_pc](./check_ec_to_pc/README.md) |
| Errori del tracker External Channel | [check_ec_tracker_errors](./check_ec_tracker_errors/README.md) |
| Esame della DLQ SafeStorage | [check_safestorage_dlq](./check_safestorage_dlq/README.md) |
| Stato del Delayer | [check_delayer_info](./check_delayer_info/README.md) |
| Report del tracker cartaceo | [paper_tracker_agent](./paper_tracker_agent/README.md) |
| Accesso SSM a Spark | [ssm_apache_spark](./ssm_apache_spark/ssm_apache_spark.md) |
| Accesso SSM a CONFINFO | [ssm_bastion_to_confinfo](./ssm_bastion_to_confinfo/ssm_bastion_to_confinfo.md) |

Le letture SQS possono cambiare la visibilità dei messaggi. Se il wrapper espone `--purge`, consultare gli effetti nella guida specifica: non è una modalità di analisi. [`_old`](./_old/) contiene procedure storiche e non è il punto di partenza per un intervento.

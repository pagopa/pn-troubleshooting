# Query Spark SQL per analisi operative

## Descrizione

La cartella raccoglie query, non uno script che gestisce connessioni o autenticazione:

- [`check_loop_pec.sql`](./check_loop_pec.sql): estrae gli IUN dai risultati dell'analisi dei loop PEC.
- [`lc_retrieve_from_documents.sql`](./lc_retrieve_from_documents.sql): seleziona chiavi e metadati documentali per la conservazione.
- [`legal_fact_verification.sql`](./legal_fact_verification.sql): individua notifiche potenzialmente interessate da anomalie sugli atti.

## Installazione e utilizzo

Serve una sessione Spark SQL con accesso autorizzato alle tabelle o viste citate nel file scelto. Controllare filtri e perimetro prima di lanciare la query.

## Input e output

L'input sono le sorgenti dichiarate nelle query. L'output è un insieme di righe Spark SQL, non un file generato automaticamente.

## Effetti e limiti

I risultati diagnostici non attestano da soli la presenza di un'anomalia e possono contenere identificativi operativi.

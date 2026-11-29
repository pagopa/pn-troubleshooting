# Delete Item From DynamoDB

Script per l'eliminazione massiva di elementi dalle tabelle su DynamoDB

## Indice

* [Descrizione](#descrizione)
* [Prerequisiti](#prerequisiti)
* [Installazione](#installazione)
* [Utilizzo](#utilizzo)
* [Esempi](#esempi)

## Descrizione

Lo script legge un oggetto JSON semplice per riga, ad esempio un export di [dump_dynamodb](../dump_dynamodb/README.md) con `--json`. Legge lo schema della tabella e costruisce blocchi di massimo 25 chiavi, usando la partition key e la sort key solo se prevista. Gli altri attributi sono ignorati; una chiave obbligatoria mancante blocca l'elaborazione prima del primo batch.

Una volta creati tutti i blocchi di righe, viene eseguita l'eliminazione a batch.

Le richieste che DynamoDB restituisce come `UnprocessedItems` vengono accodate in un file di output. Le eccezioni dell'intero batch sono invece segnalate a console.

## Prerequisiti

- Node.js >= 18.0.0
- Accesso AWS SSO configurato
- File di input contenente le righe da rimuovere eseguito con l'unmrshal
- Nome della tabella

## Installazione

```bash
npm install
```

## Utilizzo

### Configurazione AWS SSO

> **Cancellazione effettiva, senza dry-run.** Verificare account, ambiente, tabella e chiavi prima di eseguire il comando.

Eseguire lo script
```bash

node delete_item_from_DynamoDB.js --accountType <AWSAccount> --envName <env> --tableName <tableName> --inputFile <path>
```
oppure
```bash
node delete_item_from_DynamoDB.js -a <AWSAccount> -e <env> -t <tableName> -f <path>
```
Dove:
- `<AWSAccount>` è l'account AWS dove si trova la tabella, deve essere uno tra: core, confinfo
- `<env>` è l'ambiente di destinazione, deve essere uno tra: dev, uat, test, prod, hotfix
- `<tableName>` è il nome della tabella dove verranno eliminate le righe
- `<path>` è il percorso al file contenente le righe da rimuovere eseguito con l'unmrshal

### Parametri

- --accountType, -a:Obbligatorio. Account dove si trova la tabella (core|confinfo)
- --envName, -e:    Obbligatorio. Ambiente di destinazione (dev|uat|test|prod|hotfix)
- --tableName, -t:  Obbligatorio. Tabella dove verranno eliminate le righe
- --inputFile, -f:  Obbligatorio. Percorso al file contenente le righe da rimuovere
- --help, -h:       Visualizza il messaggio di aiuto

### File di Output

Lo script genera un file in caso di impossibilità all'eliminazionenella cartella results/:

- `item_not_deleted.json`: JSON Lines, un oggetto `UnprocessedItems` per batch in cui il servizio segnala richieste non elaborate. Non è un dump degli elementi originali né un file da passare direttamente come input. Le esecuzioni successive accodano le righe. Un batch con elementi non elaborati o un errore di cancellazione produce uno stato di uscita non zero.

### Esempi

Analisi di un file di dump in ambiente dev:
```bash
node delete_item_from_DynamoDB.js --accountType core --envName dev --tableName pn-PaperRequestError --inputFile ./input.json
```
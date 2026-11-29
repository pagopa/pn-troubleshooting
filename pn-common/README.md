# pn-common

Libreria Node.js condivisa dagli script di troubleshooting, non uno script da eseguire direttamente.

- [`index.js`](./index.js) espone `AwsClientsWrapper`, implementato in [`libs/AwsClientWrapper.js`](./libs/AwsClientWrapper.js).
- [`libs/utils.js`](./libs/utils.js) raccoglie funzioni condivise, tra cui parsing CSV e scrittura di record su file.
- I manifest dei consumatori possono dichiarare una dipendenza locale `file:../pn-common`; installare le dipendenze dalla cartella dello script che si intende usare.

Il wrapper riconosce `core`, `confinfo` e `interop` come tipi di account per ricavare il profilo dall'ambiente. Quando è selezionato un profilo SSO, configura i client su `eu-south-1`. Un costruttore senza profilo usa invece la configurazione predefinita dell'SDK. Consultare il README dello script per sapere quali servizi vengono usati e con quali effetti: l'uso della libreria non implica che l'operazione sia di sola lettura.

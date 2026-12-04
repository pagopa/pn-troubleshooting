const { readFileSync } = require('node:fs');
const { parseArgs } = require('node:util');
const { AwsClientsWrapper } = require('pn-common');
const { unmarshall } = require('@aws-sdk/util-dynamodb');

const EXPECTED_ERROR = 'class it.pagopa.pn.paperchannel.exception.PnGenericException -> Non è stato trovata nessuna Geokey per la gara attiva';
const PAPER_ADDRESS = 'pn-PaperAddress';
const CONFIDENTIAL_OBJECTS = 'pn-ConfidentialObjects';
const REQUEST_ID = /^((PREPARE_[A-Z_]+)\.IUN_([A-Z]{4}-[A-Z]{4}-[A-Z]{4}-\d{6}-[A-Z]-\d+)\.RECINDEX_(0|[1-9]\d*)(\.ATTEMPT_0)?)(?:\.PCRETRY_\d+)?$/;
const CAP = /^\d{5}$/;
const fields = {
  address: 'addressRow', addressRow2: 'addressRow2', cap: 'cap',
  city: 'city', city2: 'city2', pr: 'pr', country: 'country'
};

class RecoveryError extends Error {}

function parseRequestIds(content) {
  const requests = new Map();
  for (const [index, raw] of content.split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (!line) continue;
    const match = REQUEST_ID.exec(line);
    const [, requestId, type, iun, recipientIndex, attempt] = match ?? [];
    if (!match || (!attempt && type !== 'PREPARE_SIMPLE_REGISTERED_LETTER')) {
      throw new RecoveryError(`Riga ${index + 1}: requestId PREPARE di primo tentativo non valido`);
    }
    requests.set(requestId, { requestId, iun, sortKey: recipientIndex.padStart(3, '0') });
  }
  if (!requests.size) throw new RecoveryError('Il file non contiene requestId');
  return [...requests.values()];
}

async function hasExpectedError(core, requestId) {
  let page;
  do {
    page = await core._queryRequest('pn-PaperRequestError', 'requestId', requestId, undefined, undefined, {
      consistentRead: true, exclusiveStartKey: page?.LastEvaluatedKey
    });
    if (page.Items?.some(item => item.error?.S === EXPECTED_ERROR)) return true;
  } while (page.LastEvaluatedKey && Object.keys(page.LastEvaluatedKey).length);
  return false;
}

async function readItem(client, table, key, keyValue, sortKey, sortValue) {
  const { Items: [Item] = [] } = await client._queryRequest(table, key, keyValue, sortKey, sortValue, { consistentRead: true });
  return Item && unmarshall(Item);
}

function makeDeduplicator(baseUrl, fetchImpl = fetch) {
  let url;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new RecoveryError('URL del tunnel Address Manager non valido');
  }
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
      url.protocol !== 'http:' || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new RecoveryError('Indicare l’URL HTTP locale del tunnel Address Manager');
  }
  return async (physicalAddress) => {
    const address = {
      cap: physicalAddress.cap, city: physicalAddress.municipality, city2: physicalAddress.municipalityDetails,
      addressRow: physicalAddress.address, addressRow2: physicalAddress.addressDetails, pr: physicalAddress.province
    };
    const response = await fetchImpl(new URL('/address-private/deduplicates', url), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': '_', 'pn-address-manager-cx-id': 'pn-paper-channel' },
      body: JSON.stringify({ correlationId: `SEND_${Date.now()}`, baseAddress: address, targetAddress: address }),
      redirect: 'error',
      signal: AbortSignal.timeout(30_000)
    });
    if (!response.ok) throw new RecoveryError(`Address Manager: HTTP ${response.status}`);
    return response.json();
  };
}

function mapAddress(normalized) {
  return Object.entries(fields).map(([attribute, source]) => {
    const value = normalized[source];
    if (value == null || value === '') return [attribute, null];
    if (typeof value !== 'string') throw new RecoveryError('Indirizzo normalizzato non valido');
    return [attribute, value];
  });
}

async function previewAddressChanges(core, keyArn, current, address) {
  const prima = {};
  const dopo = {};
  for (const [attribute, proposed] of address) {
    const present = Object.hasOwn(current, attribute);
    if (!present && proposed === null) continue;

    let previous = current[attribute];
    if (previous != null && previous !== '') {
      if (typeof previous !== 'string') throw new RecoveryError('Campo salvato non valido');
      const { Plaintext } = await core._getDecryptedValue(previous, keyArn);
      if (!Plaintext) throw new RecoveryError('KMS non ha restituito il valore decifrato');
      previous = Buffer.from(Plaintext).toString('utf8');
    }
    if (proposed !== null && previous === proposed) continue;
    if (present) prima[attribute] = previous;
    if (proposed !== null) dopo[attribute] = proposed;
  }
  return { prima, dopo };
}

async function createUpdate(core, keyArn, address) {
  const values = { requestId: { codeAttr: '#id' } };
  const remove = [];
  for (const [attribute, value] of address) {
    values[attribute] = { codeAttr: `#${attribute}` };
    if (value === null) {
      remove.push(attribute);
      continue;
    }
    const { CiphertextBlob } = await core._getEncryptedValue(value, keyArn);
    if (!CiphertextBlob?.length) throw new RecoveryError('KMS non ha restituito il valore cifrato');
    values[attribute].codeValue = `:${attribute}`;
    values[attribute].value = Buffer.from(CiphertextBlob).toString('base64');
  }
  return { values, remove };
}

async function recover(requests, { core, confinfo, keyArn, deduplicate, onUpdated, dryrun = false }) {
  const updates = [];
  const previews = [];
  for (const { requestId, iun, sortKey } of requests) {
    let stage = 'controllo pn-PaperRequestError';
    try {
      if (!await hasExpectedError(core, requestId)) throw new RecoveryError('errore Geokey atteso non trovato');
      stage = 'lettura indirizzi CONFINFO';
      const original = await readItem(confinfo, CONFIDENTIAL_OBJECTS, 'hashKey', `NOTIFY#${iun}`, 'sortKey', sortKey);
      const previous = await readItem(confinfo, CONFIDENTIAL_OBJECTS, 'hashKey', `NORMALIZED_NOTIFY#${iun}`, 'sortKey', sortKey);
      if (typeof original?.physicalAddress?.address !== 'string' || !original.physicalAddress.address.trim() ||
          typeof previous?.physicalAddress?.cap !== 'string' ||
          !CAP.test(previous.physicalAddress.cap)) {
        throw new RecoveryError('indirizzo originale o CAP normalizzato precedente assente/non valido');
      }
      stage = 'deduplica';
      const response = await deduplicate(original.physicalAddress);
      if (!response || (response.error !== null && response.error !== undefined)) {
        throw new RecoveryError('risposta di deduplica mancante o con errore');
      }
      const normalized = response.normalizedAddress;
      if (typeof normalized?.addressRow !== 'string' || !normalized.addressRow.trim() ||
          typeof normalized.cap !== 'string' || !CAP.test(normalized.cap)) {
        throw new RecoveryError('indirizzo normalizzato non valido');
      }
      if (normalized.cap === previous.physicalAddress.cap) throw new RecoveryError('CAP invariato');
      stage = 'lettura RECEIVER_ADDRESS';
      const current = await readItem(core, PAPER_ADDRESS, 'requestId', requestId, 'addressType', 'RECEIVER_ADDRESS');
      if (!current) {
        throw new RecoveryError('RECEIVER_ADDRESS non trovato');
      }
      stage = 'mappatura indirizzo';
      const address = mapAddress(normalized);
      if (dryrun) {
        stage = 'confronto con RECEIVER_ADDRESS';
        previews.push({ requestId, ...await previewAddressChanges(core, keyArn, current, address) });
        continue;
      }
      stage = 'cifratura';
      updates.push([requestId, await createUpdate(core, keyArn, address)]);
    } catch (error) {
      const detail = error instanceof RecoveryError ? `: ${error.message}` : '';
      throw new RecoveryError(`${requestId}: controllo fallito (${stage})${detail}; nessuna scrittura eseguita`);
    }
  }
  if (dryrun) return previews;
  for (const [requestId, { values, remove }] of updates) {
    try {
      await core._updateItem(PAPER_ADDRESS, { requestId, addressType: 'RECEIVER_ADDRESS' }, values, 'SET', 'attribute_exists(#id)', remove);
    } catch {
      throw new RecoveryError(`${requestId}: scrittura non confermata; verificare il record prima di un nuovo tentativo o del redrive`);
    }
    onUpdated(requestId);
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      envName: { type: 'string', short: 'e' },
      fileName: { type: 'string', short: 'f' },
      dryrun: { type: 'boolean', default: false },
      addressManagerUrl: { type: 'string', default: 'http://localhost:8887' }
    }
  });
  const { envName, fileName, addressManagerUrl, dryrun } = values;
  if (!envName || !/^[a-z][a-z0-9-]*$/.test(envName) || !fileName) {
    throw new RecoveryError('Uso: node index.js --envName <ambiente> --fileName <file> [--dryrun] [--addressManagerUrl <url>]');
  }
  let content;
  try {
    content = readFileSync(fileName, 'utf8');
  } catch (error) {
    throw new RecoveryError(`Impossibile leggere il file dei requestId (${error.code})`);
  }
  const requests = parseRequestIds(content);
  const deduplicate = makeDeduplicator(addressManagerUrl);
  const core = new AwsClientsWrapper('core', envName, { checkSso: false, quiet: true });
  const confinfo = new AwsClientsWrapper('confinfo', envName, { checkSso: false, quiet: true });
  core._initDynamoDB();
  core._initCloudFormation();
  core._initKMS();
  confinfo._initDynamoDB();
  let updated = 0;
  try {
    const keyArn = await resolveKey(core, envName);
    const previews = await recover(requests, {
      core, confinfo, keyArn, deduplicate, dryrun,
      onUpdated: (requestId) => {
        updated++;
        console.log(requestId);
      }
    });
    if (dryrun) {
      let changed = 0;
      for (const { requestId, prima, dopo } of previews) {
        if (Object.keys(prima).length || Object.keys(dopo).length) {
          changed++;
          console.error(`[dryrun] ${requestId}: modifiche previste ${JSON.stringify({ prima, dopo })}`);
        } else {
          console.error(`[dryrun] ${requestId}: nessuna modifica`);
        }
      }
      console.error(`[dryrun] ${changed}/${requests.length} record con modifiche previste`);
    }
  } finally {
    if (dryrun) console.error('[dryrun] Nessuna scrittura eseguita');
    else console.error(`Scritture confermate: ${updated}/${requests.length}`);
  }
}

async function resolveKey(client, envName) {
  let response;
  try {
    response = await client._getKeyArn(`pn-paper-channel-storage-${envName}`);
  } catch {
    throw new RecoveryError('Lettura dello stack Paper Channel fallita: verificare profilo CORE, login SSO e permessi');
  }
  const keyArn = response.Stacks?.[0]?.Outputs?.find(({ OutputKey }) => OutputKey === 'PCKmsEncDecDynamoDataKeyARN')?.OutputValue;
  if (!keyArn) throw new RecoveryError('Chiave KMS Paper Channel non trovata nello stack');
  return keyArn;
}

if (require.main === module) {
  main().catch((error) => {
    const message = error instanceof RecoveryError || error.code?.startsWith('ERR_PARSE_ARGS_')
      ? error.message : 'Errore inatteso durante il recupero';
    console.error(message);
    process.exitCode = 1;
  });
}

module.exports = { makeDeduplicator, parseRequestIds, recover };

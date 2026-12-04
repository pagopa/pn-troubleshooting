const assert = require('node:assert/strict');
const { test } = require('node:test');
const { marshall } = require('@aws-sdk/util-dynamodb');
const { AwsClientsWrapper } = require('pn-common');
const { makeDeduplicator, parseRequestIds, recover } = require('./index');

const iun = 'AAAA-BBBB-CCCC-202611-P-1';
const id = (index) => `PREPARE_ANALOG_DOMICILE.IUN_${iun}.RECINDEX_${index}.ATTEMPT_0`;
const original = { address: 'Via esempio 10', addressDetails: 'Scala 1', cap: '80123', municipality: 'Napoli', province: 'NA' };
const normalized = { addressRow: 'VIA ESEMPIO 10', cap: '80124', city: 'NAPOLI', pr: 'NA', city2: null, nameRow2: 'Non usare' };

function fixture({ deduplicate, failWrite, failEncrypt, failDecrypt, missingReceiver, missingError, receiver = () => ({}) } = {}) {
  const reads = [];
  const queries = [];
  const confidential = [];
  const writes = [];
  const encrypted = [];
  const updated = [];
  return {
    reads, queries, confidential, writes, encrypted, updated,
    services: {
      core: Object.assign(new AwsClientsWrapper('core', 'test', { checkSso: false, quiet: true }), {
        _dynamoClient: { async send({ input }) {
          if (input.TableName === 'pn-PaperRequestError') {
            queries.push(input);
            if (!input.ExclusiveStartKey) return { Items: [], LastEvaluatedKey: { requestId: input.ExpressionAttributeValues[':k'] } };
            const error = missingError ? 'altro errore' :
              'class it.pagopa.pn.paperchannel.exception.PnGenericException -> Non è stato trovata nessuna Geokey per la gara attiva';
            return { Items: [marshall({ error })] };
          }
          if (!input.UpdateExpression) {
            reads.push(input);
            const requestId = input.ExpressionAttributeValues[':k'].S;
            return missingReceiver ? {} : { Items: [marshall({ addressType: 'RECEIVER_ADDRESS', ...receiver(requestId) })] };
          }
          writes.push(input);
          if (failWrite === input.Key.requestId.S) throw new Error('dettagli da non pubblicare');
          return {};
        } },
        _kmsClient: { async send({ input }) {
          assert.equal(input.KeyId, 'test-key');
          if (input.CiphertextBlob) {
            if (failDecrypt) throw new Error('dettagli da non pubblicare');
            return { Plaintext: Buffer.from(input.CiphertextBlob) };
          }
          encrypted.push(input.Plaintext.toString('utf8'));
          if (failEncrypt) throw new Error('dettagli da non pubblicare');
          return { CiphertextBlob: Buffer.from(`encrypted:${input.Plaintext}`) };
        } }
      }),
      confinfo: Object.assign(new AwsClientsWrapper('confinfo', 'test', { checkSso: false, quiet: true }), {
        _dynamoClient: { async send({ input }) {
          confidential.push(input);
          const physicalAddress = input.ExpressionAttributeValues[':k'].S.startsWith('NOTIFY#') ? original : { cap: '80123' };
          return { Items: [marshall({ physicalAddress })] };
        } }
      }),
      keyArn: 'test-key',
      deduplicate: deduplicate ?? (async (input) => {
        assert.deepEqual(input, original);
        return { error: null, normalizedAddress: normalized };
      }),
      onUpdated: (requestId) => updated.push(requestId)
    }
  };
}

test('accetta CRLF e deduplica anche gli ID con PCRETRY; rifiuta input non valido', () => {
  assert.deepEqual(parseRequestIds(` \r\n ${id(2)}.PCRETRY_3\r\n${id(2)}\r\n`), [{ requestId: id(2), iun, sortKey: '002' }]);
  assert.throws(() => parseRequestIds(id(2).replace('ATTEMPT_0', 'ATTEMPT_1')), /Riga 1/);
  assert.throws(() => parseRequestIds(' \r\n '), /non contiene/);
});

test('aggiorna la raccomandata semplice usando la chiave senza ATTEMPT', async () => {
  const requestId = `PREPARE_SIMPLE_REGISTERED_LETTER.IUN_${iun}.RECINDEX_0`;
  const requests = parseRequestIds(`${requestId}\n${requestId}.PCRETRY_3`);
  assert.deepEqual(requests, [{ requestId, iun, sortKey: '000' }]);
  const f = fixture();
  await recover(requests, f.services);
  assert.equal(f.queries[0].ExpressionAttributeValues[':k'].S, requestId);
  assert.deepEqual(f.writes.map(({ Key }) => Key), [
    { requestId: { S: requestId }, addressType: { S: 'RECEIVER_ADDRESS' } }
  ]);
  assert.deepEqual(f.updated, [requestId]);
  assert.throws(() => parseRequestIds(`${requestId}.ATTEMPT_1`), /Riga 1/);
  assert.throws(() => parseRequestIds(id(0).replace('.ATTEMPT_0', '')), /Riga 1/);
});

test('deduplica invia lo stesso indirizzo mappato nei due campi e non segue redirect', async () => {
  const result = await makeDeduplicator('http://127.0.0.1:8887', async (url, options) => {
    assert.equal(url.pathname, '/address-private/deduplicates');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers['pn-address-manager-cx-id'], 'pn-paper-channel');
    const body = JSON.parse(options.body);
    assert.match(body.correlationId, /^SEND_\d+$/);
    assert.deepEqual(body.baseAddress, { cap: '80123', city: 'Napoli', addressRow: 'Via esempio 10', addressRow2: 'Scala 1', pr: 'NA' });
    assert.deepEqual(body.targetAddress, body.baseAddress);
    return { ok: true, json: async () => ({ error: null }) };
  })(original);
  assert.deepEqual(result, { error: null });
  assert.throws(() => makeDeduplicator('http://address.example'), /tunnel/);
});

test('seleziona il destinatario esatto e aggiorna in un colpo solo i campi cifrati', async () => {
  const f = fixture();
  await recover(parseRequestIds(`${id(2)}.PCRETRY_3`), f.services);
  assert.equal(f.queries.length, 2);
  assert.equal(f.queries[0].ExpressionAttributeValues[':k'].S, id(2));
  assert.deepEqual(f.queries[1].ExclusiveStartKey, { requestId: { S: id(2) } });
  assert.deepEqual(f.confidential.map(({ ExpressionAttributeValues }) => ExpressionAttributeValues), [
    { ':k': { S: `NOTIFY#${iun}` }, ':sk': { S: '002' } },
    { ':k': { S: `NORMALIZED_NOTIFY#${iun}` }, ':sk': { S: '002' } }
  ]);
  assert.ok(f.confidential.every(({ KeyConditionExpression }) => KeyConditionExpression === '#k = :k AND #sk = :sk'));
  assert.deepEqual(f.encrypted, ['VIA ESEMPIO 10', '80124', 'NAPOLI', 'NA']);
  assert.equal(f.writes.length, 1);
  const [write] = f.writes;
  assert.deepEqual(f.reads[0].ExpressionAttributeValues, { ':k': { S: id(2) }, ':sk': { S: 'RECEIVER_ADDRESS' } });
  assert.deepEqual(write.Key, { requestId: { S: id(2) }, addressType: { S: 'RECEIVER_ADDRESS' } });
  assert.equal(write.TableName, 'pn-PaperAddress');
  assert.equal(write.ConditionExpression, 'attribute_exists(#id)');
  assert.equal(write.UpdateExpression.replace(/\s+/g, ' '), 'SET #address = :address, #cap = :cap, #city = :city, #pr = :pr REMOVE #addressRow2, #city2, #country');
  assert.equal(write.ExpressionAttributeValues[':cap'].S, Buffer.from('encrypted:80124').toString('base64'));
  assert.deepEqual(f.updated, [id(2)]);
});

test('errore o CAP invariato sul secondo ID bloccano anche la prima scrittura', async () => {
  for (const [result, reason] of [
    [{ error: 'PNADDR003' }, /deduplica mancante o con errore/],
    [{ error: null, normalizedAddress: { ...normalized, cap: '80123' } }, /CAP invariato/]
  ]) {
    let calls = 0;
    const f = fixture({ deduplicate: async () => ++calls === 1 ? { normalizedAddress: normalized } : result });
    await assert.rejects(recover(parseRequestIds(`${id(0)}\n${id(1)}`), f.services), reason);
    assert.deepEqual(f.writes, []);
    assert.deepEqual(f.updated, []);
  }
});

test('se manca l’errore atteso o il record, o se la cifratura fallisce, non scrive', async () => {
  for (const [options, reason] of [
    [{ missingError: true }, /errore Geokey atteso non trovato/],
    [{ missingReceiver: true }, /RECEIVER_ADDRESS non trovato/],
    [{ failEncrypt: true }, /\(cifratura\); nessuna scrittura/]
  ]) {
    const f = fixture(options);
    await assert.rejects(recover(parseRequestIds(id(0)), f.services), reason);
    assert.deepEqual(f.writes, []);
  }
});

test('le chiamate precedenti al wrapper non richiedono le nuove opzioni', async () => {
  const core = new AwsClientsWrapper(undefined, undefined, { quiet: true });
  core._dynamoClient = { send: async ({ input }) => input };
  const query = await core._queryRequest('example', 'requestId', 'id');
  assert.equal(query.KeyConditionExpression, '#k = :k');
  assert.ok(!('ConsistentRead' in query) && !('ExclusiveStartKey' in query));
  const update = await core._updateItem('example', { requestId: 'id' }, {
    cap: { codeAttr: '#cap', codeValue: ':cap', value: 'ciphertext' }
  }, 'SET');
  assert.equal(update.UpdateExpression.replace(/\s+/g, ' '), 'SET #cap = :cap');
  assert.ok(!('ConditionExpression' in update));
});

test('un errore di scrittura interrompe il lotto e riporta solo gli ID confermati', async () => {
  const f = fixture({ failWrite: id(1) });
  await assert.rejects(recover(parseRequestIds(`${id(0)}\n${id(1)}\n${id(2)}`), f.services), /scrittura non confermata/);
  assert.deepEqual(f.writes.map(({ Key }) => Key.requestId.S), [id(0), id(1)]);
  assert.deepEqual(f.updated, [id(0)]);
});

test('dry run mostra prima e dopo per variazioni, aggiunte e rimozioni senza scrivere né cifrare', async () => {
  const stored = (value) => Buffer.from(value).toString('base64');
  const f = fixture({ receiver: (requestId) => ({
    address: stored(normalized.addressRow),
    cap: stored(requestId === id(0) ? '80123' : normalized.cap),
    pr: stored(normalized.pr),
    fullName: stored('Non confrontare'),
    ...(requestId === id(0) ? { addressRow2: stored('Scala 1'), city2: null } : { city: stored(normalized.city) })
  }) });
  const previews = await recover(parseRequestIds(`${id(0)}\n${id(1)}`), { ...f.services, dryrun: true });
  assert.deepEqual(previews, [
    { requestId: id(0), prima: { addressRow2: 'Scala 1', cap: '80123', city2: null }, dopo: { cap: '80124', city: 'NAPOLI' } },
    { requestId: id(1), prima: {}, dopo: {} }
  ]);
  assert.deepEqual(f.writes, []);
  assert.deepEqual(f.encrypted, []);
  assert.deepEqual(f.updated, []);
});

test('dry run segnala un errore se il confronto non può decifrare il campo salvato', async () => {
  const f = fixture({ receiver: () => ({ cap: Buffer.from('80123').toString('base64') }), failDecrypt: true });
  await assert.rejects(recover(parseRequestIds(id(0)), { ...f.services, dryrun: true }), /\(confronto con RECEIVER_ADDRESS\); nessuna scrittura/);
  assert.deepEqual(f.writes, []);
});

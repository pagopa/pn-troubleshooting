const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { parseArgs } = require('node:util');
const { marshall, unmarshall } = require('@aws-sdk/util-dynamodb');
const { _readRequests } = require('./index');

const requestId = 'test-request';
const date = '2025-04-24T10:24:00Z';
const oldDate = '2025-04-23T10:24:00Z';
const header = 'requestid;fine_recapito_stato_silver;fine_recapito_data_silver';
const pretrackerHeader = `${header};tentativo_recapito_stato;tentativo_recapito_data;certificazione_recapito_stato;certificazione_recapito_data`;
const row = `${requestId};RECRN005C;${date};RECRN010;${date};RECRN005A;${date}`;

test('pretracker parses both pairs and rejects invalid input while legacy mode ignores extra columns', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'redrive-pretracker-'));
  const file = path.join(dir, 'input.csv');
  t.after(() => {
    fs.unlinkSync(file);
    fs.rmdirSync(dir);
  });
  fs.writeFileSync(file, `${pretrackerHeader}\n${row}\n`);
  assert.deepEqual((await _readRequests(file, undefined, true))[0].pretrackerEvents, [
    { statusCode: 'RECRN010', statusDateTime: date },
    { statusCode: 'RECRN005A', statusDateTime: date }
  ]);
  assert.deepEqual(await _readRequests(file), [{ requestId, statusCode: 'RECRN005C', statusDateTime: date }]);
  fs.writeFileSync(file, `${pretrackerHeader}\n${row.replace(/[^;]+$/, 'invalid')}\n`);
  await assert.rejects(_readRequests(file, undefined, true), /valid timestamps/);
  fs.writeFileSync(file, `${header}\n${requestId};RECRN005C;${date}\n`);
  await assert.rejects(_readRequests(file, undefined, true), /Missing CSV column: tentativo_recapito_stato/);
  fs.writeFileSync(file, `${requestId},${date}\n`);
  await assert.rejects(_readRequests(file, 'RECRN005C', true), /--pretracker requires/);
  assert.deepEqual(await _readRequests(file, 'RECRN005C'), [{ requestId, statusCode: 'RECRN005C', statusDateTime: date }]);
});

function run({ dryrun = false, pretracker = true, certificationMatches = true,
  attemptDate = oldDate, missingSource = false, failWrite = false } = {}) {
  const operations = [];
  const logs = [];
  const reports = [];
  class AwsClientsWrapper {
    constructor(account) { this.account = account; }
    _initDynamoDB() {}
    _initSQS() {}
    async _getQueueUrl() { return 'queue'; }
    async _queryRequest(table, key, id, sortKey, sortValue) {
      if (table === 'pn-Timelines') return { Items: [] };
      if (table === 'pn-EcRichiesteMetadati') {
        assert.deepEqual([this.account, key, id], ['confinfo', 'requestId', `pn-cons-000~${requestId}`]);
        const eventsList = [
          ['RECRN005C', date], ['RECRN010', '2025-04-24T12:24:00+02:00'],
          ['RECRN005A', certificationMatches ? date : oldDate]
        ].map(([statusCode, statusDateTime]) => ({ paperProgrStatus: { statusCode, statusDateTime } }));
        return { Items: missingSource ? [] : [marshall({ eventsList })] };
      }
      assert.deepEqual([this.account, table, key, id, sortKey], ['core', 'pn-PaperEvents', 'pk', `META##${requestId}`, 'sk']);
      assert.ok(['META##RECRN010', 'META##RECRN005A'].includes(sortValue));
      operations.push(['read', sortValue]);
      return { Items: sortValue === 'META##RECRN010' ? [marshall({ statusDateTime: attemptDate })] : [] };
    }
    async _updateItem(...args) {
      operations.push(['write', ...JSON.parse(JSON.stringify(args))]);
      if (failWrite) throw new Error('conditional write failed');
    }
    async _sendSQSMessage(queue, message) {
      operations.push(['send', queue, message.analogMail.statusCode]);
    }
  }
  const modules = {
    'pn-common': { AwsClientsWrapper },
    'pn-common/libs/utils': {
      _getIunFromRequestId: id => id,
      _getAttemptFromRequestId: () => 0,
      _parseCSV: async () => [Object.fromEntries(pretrackerHeader.split(';').map((name, i) => [name, row.split(';')[i]]))]
    },
    util: { parseArgs: options => parseArgs({
      ...options,
      args: ['--envName', 'test', '--fileName', 'input.csv',
        ...(pretracker ? ['--pretracker'] : []), ...(dryrun ? ['--dryrun'] : [])]
    }) },
    fs: {
      readFileSync: () => `${pretrackerHeader}\n${row}\n`,
      existsSync: () => true,
      appendFileSync: (file, data) => reports.push([path.basename(file), JSON.parse(data)])
    },
    '@aws-sdk/util-dynamodb': { unmarshall }
  };
  const context = vm.createContext({ require: name => modules[name], module: {}, console: { log: line => logs.push(line) } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8'), context);
  return { completion: vm.runInContext('main()', context), operations, logs, reports };
}

test('pretracker updates only the changed timestamp and inserts the missing item before SQS', async () => {
  const { completion, operations } = run();
  await completion;
  assert.deepEqual(operations.map(([action]) => action), ['read', 'write', 'read', 'write', 'send']);
  const [, table, key, values, operator, condition] = operations[1];
  assert.deepEqual([table, key, operator, condition], [
    'pn-PaperEvents', { pk: `META##${requestId}`, sk: 'META##RECRN010' }, 'SET', '#date = :previous'
  ]);
  assert.deepEqual(Object.keys(values), ['statusDateTime']);
  assert.equal(values.statusDateTime.value, date);
  assert.equal(values.statusDateTime.condValue, oldDate);
  const [, , insertKey, insertValues, , insertCondition] = operations[3];
  assert.deepEqual(insertKey, { pk: `META##${requestId}`, sk: 'META##RECRN005A' });
  assert.deepEqual(Object.fromEntries(Object.entries(insertValues).map(([field, { value }]) => [field, value])), {
    statusDateTime: date, requestId, statusCode: 'RECRN005A', ttl: Date.parse(date) / 1000 + 3650 * 86400
  });
  assert.equal(insertCondition, 'attribute_not_exists(pk)');
  assert.deepEqual(operations[4], ['send', 'queue', 'RECRN005C']);
});

test('pretracker skips the entire request if a source timestamp differs or source is absent', async () => {
  for (const options of [{ certificationMatches: false }, { missingSource: true }]) {
    const { completion, operations, reports } = run(options);
    await completion;
    assert.deepEqual(operations, []);
    assert.equal(reports[0][0], 'skipped.json');
    assert.equal(reports[0][1].reason, 'pretracker-no-matching-event');
    assert.ok(reports[0][1][requestId].some(event => event.statusCode === 'RECRN005A'));
  }
});

test('pretracker dry-run reports unchanged, update and insert without writes or sends', async () => {
  for (const [attemptDate, action] of [['2025-04-24T10:24Z', 'unchanged'], [oldDate, 'would-update']]) {
    const { completion, operations, logs } = run({ dryrun: true, attemptDate });
    await completion;
    assert.deepEqual(operations, [['read', 'META##RECRN010'], ['read', 'META##RECRN005A']]);
    assert.ok(logs.some(line => line.includes(`RECRN010:${action},RECRN005A:would-insert DRYRUN would-send`)));
  }
  const { completion, operations } = run({ attemptDate: '2025-04-24T10:24Z' });
  await completion;
  assert.deepEqual(operations.map(([action]) => action), ['read', 'read', 'write', 'send']);
});

test('pretracker surfaces a failed write without sending to SQS', async () => {
  const { completion, operations } = run({ failWrite: true });
  await assert.rejects(completion, /conditional write failed/);
  assert.deepEqual(operations.map(([action]) => action), ['read', 'write']);
});

test('without the flag redrive does not use PaperEvents or validate pretracker metadata', async () => {
  const { completion, operations } = run({ pretracker: false, certificationMatches: false });
  await completion;
  assert.deepEqual(operations, [['send', 'queue', 'RECRN005C']]);
});

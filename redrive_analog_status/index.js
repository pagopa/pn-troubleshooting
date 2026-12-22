const { AwsClientsWrapper } = require("pn-common");
const { _getIunFromRequestId, _getAttemptFromRequestId, _parseCSV, _getRecIndexFromRequestId } = require("pn-common/libs/utils");
const { parseArgs } = require('util');
const fs = require('fs');
const { unmarshall } = require('@aws-sdk/util-dynamodb');

const PRETRACKER_COLUMNS = [
  ['tentativo_recapito_stato_silver', 'tentativo_recapito_data_silver'],
  ['certificazione_recapito_stato_silver', 'certificazione_recapito_data_silver']
];
const PAPER_EVENTS_TABLE = 'pn-PaperEvents';
const PAPER_META_TTL_SECONDS = 3650 * 24 * 60 * 60;

function _hasSpecificAttemptAnalogFeedbackEvent(timelineEvents, attempt, recindex) {
  let tmp = []
  timelineEvents.forEach(tlEvent => {
    if(tlEvent.timelineElementId.S.startsWith("SEND_ANALOG_FEEDBACK") && tlEvent.timelineElementId.S.includes(`ATTEMPT_${attempt}`) && tlEvent.timelineElementId.S.includes(`RECINDEX_${recindex}`)) {
      tmp.push(unmarshall(tlEvent))
    }
  });
  if(tmp.length > 0) {
    return true;
  }
  return false;
}

function _checkingParameters(args, values){
  const usage = "Usage: index.js --envName <envName> --fileName <fileName> [--statusCode <statusCode>] [--pretracker] [--dryrun]"
  //CHECKING PARAMETER
  args.forEach(el => {
    if(el.mandatory && !values.values[el.name]){
      console.log("Param " + el.name + " is not defined")
      console.log(usage)
      process.exit(1)
    }
  })
  args.filter(el=> {
    return el.subcommand.length > 0
  }).forEach(el => {
    if(values.values[el.name]) {
      el.subcommand.forEach(val => {
        if (!values.values[val]) {
          console.log("SubParam " + val + " is not defined")
          console.log(usage)
          process.exit(1)
        }
      })
    }
  })
}

async function _readRequests(fileName, statusCode, pretracker = false) {
  const content = fs.readFileSync(fileName, 'utf8').replace(/^\uFEFF/, '');
  const isCsv = /^"?requestid"?\s*,/i.test(content.trimStart());
  if (pretracker && !isCsv) {
    throw new Error('--pretracker requires a comma-delimited CSV with pre-tracker columns');
  }
  let requests;
  if (isCsv) {
    const requiredColumns = ['requestid', 'fine_recapito_stato_silver', 'fine_recapito_data_silver'];
    if (pretracker) {
      requiredColumns.push(...PRETRACKER_COLUMNS.flat());
    }
    const validateColumns = headers => {
      for (const name of requiredColumns) {
        if (!headers.includes(name)) {
          throw new Error(`Missing CSV column: ${name}`);
        }
      }
      return headers;
    };
    const rows = await _parseCSV(fileName, ',', {
      bom: true,
      skip_empty_lines: true,
      columns: validateColumns
    });
    // Older pn-common versions parse with columns: true and ignore parser options.
    if (pretracker && rows.length) {
      validateColumns(Object.keys(rows[0]));
    }
    requests = rows.map(row => ({
      requestId: row.requestid,
      statusCode: row.fine_recapito_stato_silver,
      statusDateTime: row.fine_recapito_data_silver,
      ...(pretracker && {
        pretrackerEvents: PRETRACKER_COLUMNS.map(([code, date]) => ({
          statusCode: row[code]?.trim(),
          statusDateTime: row[date]?.trim()
        }))
      })
    }));
  } else {
    if (!statusCode) {
      throw new Error('--statusCode is required for input without CSV status columns');
    }
    requests = content.split(/\r?\n/).filter(line => line.trim() !== '').map((line, index) => {
      const fields = line.split(',').map(field => field.trim());
      if (fields.length !== 2) {
        throw new Error(`Invalid input record ${index + 1}: expected requestId,timestamp`);
      }
      return { requestId: fields[0], statusCode, statusDateTime: fields[1] };
    });
  }
  if (requests.length === 0) {
    throw new Error('Input file contains no requests');
  }
  requests.forEach((request, index) => {
    if (!request.requestId || !request.statusCode || !request.statusDateTime ||
        !Number.isFinite(Date.parse(request.statusDateTime))) {
      throw new Error(`Invalid input record ${index + 1}: requestId, statusCode and a valid timestamp are required`);
    }
    if (pretracker) {
      const [attempt, certification] = request.pretrackerEvents;
      if (request.pretrackerEvents.some(event => !event.statusCode || !Number.isFinite(Date.parse(event.statusDateTime)))) {
        throw new Error(`Invalid input record ${index + 1}: pre-tracker statuses and valid timestamps are required`);
      }
      if (attempt.statusCode === certification.statusCode &&
          Date.parse(attempt.statusDateTime) !== Date.parse(certification.statusDateTime)) {
        throw new Error(`Invalid input record ${index + 1}: conflicting pre-tracker timestamps for ${attempt.statusCode}`);
      }
    }
  });
  return requests;
}

function _matchesEvent(event, expected) {
  return event?.statusCode === expected.statusCode &&
    Date.parse(event.statusDateTime) === Date.parse(expected.statusDateTime);
}

async function _syncPaperEvents(awsClient, requestId, events, dryrun) {
  const actions = [];
  const pk = `META##${requestId}`;
  for (const { statusCode, statusDateTime } of new Map(events.map(event => [event.statusCode, event])).values()) {
    const sk = `META##${statusCode}`;
    const { Items } = await awsClient._queryRequest(PAPER_EVENTS_TABLE, 'pk', pk, 'sk', sk);
    const current = Items?.[0] ? unmarshall(Items[0]) : null;
    if (current && Date.parse(current.statusDateTime) === Date.parse(statusDateTime)) {
      actions.push(`${statusCode}:unchanged`);
      continue;
    }

    actions.push(`${statusCode}:${dryrun ? 'would-' : ''}${current ? 'update' : 'insert'}`);
    if (dryrun) {
      continue;
    }

    const values = {
      statusDateTime: { codeAttr: '#date', codeValue: ':date', value: statusDateTime }
    };
    let condition;
    if (!current) {
      values.requestId = { codeAttr: '#request', codeValue: ':request', value: requestId };
      values.statusCode = { codeAttr: '#status', codeValue: ':status', value: statusCode };
      values.ttl = {
        codeAttr: '#ttl', codeValue: ':ttl',
        value: Math.floor(Date.parse(statusDateTime) / 1000) + PAPER_META_TTL_SECONDS
      };
      condition = 'attribute_not_exists(pk)';
    } else if (current.statusDateTime === undefined) {
      condition = 'attribute_exists(pk) AND attribute_not_exists(#date)';
    } else {
      values.statusDateTime.condCodeValue = ':previous';
      values.statusDateTime.condValue = current.statusDateTime;
      condition = '#date = :previous';
    }
    await awsClient._updateItem(PAPER_EVENTS_TABLE, { pk, sk }, values, 'SET', condition);
  }
  return actions.join(',');
}

function _prepareMessage(requestId, event) {
  const message = {
    digitalCourtesy: null,
    digitalLegal: null,
    clientId: "pn-cons-000",
    eventTimestamp: new Date().toISOString(),
    analogMail: {
      requestId: requestId,
      registeredLetterCode: event.registeredLetterCode,
      productType: event.productType,
      iun: event.iun,
      statusCode: event.statusCode,
      statusDescription: event.statusDescription,
      statusDateTime: event.statusDateTime,
      deliveryFailureCause: event.deliveryFailureCause,
      attachments: event.attachments,
      discoveredAddress: event.discoveredAddress,
      clientRequestTimeStamp: event.clientRequestTimeStamp
    },
  }
  return message

}

function appendJsonToFile(filePath, fileName, data){
  const path = `results/${filePath}`
  if(!fs.existsSync(path))
    fs.mkdirSync(path, { recursive: true });
  fs.appendFileSync(`${path}/${fileName}`, data + "\n")
}


async function main() {

  const args = [
    { name: "envName", mandatory: true, subcommand: [] },
    { name: "fileName", mandatory: true, subcommand: [] },
    { name: "statusCode", mandatory: false, subcommand: [] },
    { name: "pretracker", mandatory: false, subcommand: [] },
    { name: "dryrun", mandatory: false, subcommand: [] }
  ]
  const values = parseArgs({
    options: {
      envName: {
        type: "string", short: "e", default: undefined
      },
      fileName: {
        type: "string", short: "f", default: undefined
      },
      statusCode: {
        type: "string", short: "s", default: undefined
      },
      pretracker: {
        type: "boolean", default: false
      },
      dryrun: {
        type: "boolean", short: "d", default: false
      },
    },
  });  

  _checkingParameters(args, values)
  const { envName, fileName, statusCode, pretracker, dryrun } = values.values;
  const requestIds = await _readRequests(fileName, statusCode, pretracker);
  //INIT AWS
  const awsCoreClient = new AwsClientsWrapper( 'core', envName );
  const awsConfinfoClient = new AwsClientsWrapper( 'confinfo', envName );
  awsCoreClient._initDynamoDB();
  awsCoreClient._initSQS();
  awsConfinfoClient._initDynamoDB();
  const queueUrl = await awsCoreClient._getQueueUrl("pn-external_channel_to_paper_channel");
  const date = new Date().toISOString();
  const counts = { sent: 0, dryrun: 0, noMatch: 0, differentDates: 0, feedback: 0 };
  let pretrackerNoMatch = 0;
  let processed = 0;
  console.log(`[START] env=${envName} requests=${requestIds.length} dryrun=${dryrun} results=results/${envName}_${date}`);
  const chunkSize = 2500;
  const parser = []
  for (let i = 0; i < requestIds.length; i += chunkSize) {
    const chunk = requestIds.slice(i, i + chunkSize);
    parser.push(chunk)
  }
  for(const listPars of parser ) {
    for(const params of listPars ) {
      const { requestId, statusDateTime, statusCode, pretrackerEvents } = params;
      let logContext = `[${++processed}/${requestIds.length}] requestId=${requestId} status=${statusCode} date=${statusDateTime}`;
      const iun = _getIunFromRequestId(requestId);
      const attempt = _getAttemptFromRequestId(requestId)
      let timelineEvents = await awsCoreClient._queryRequest("pn-Timelines", "iun", iun)
      const recindex = _getRecIndexFromRequestId(requestId)
      if(!_hasSpecificAttemptAnalogFeedbackEvent(timelineEvents.Items, attempt, recindex)) {
        const metadati = (await awsConfinfoClient._queryRequest("pn-EcRichiesteMetadati", 'requestId', "pn-cons-000~" + requestId));
        const eventsList = pretracker && !metadati.Items?.[0]
          ? []
          : unmarshall(metadati.Items[0]).eventsList;
        if (pretracker) {
          const missing = pretrackerEvents.filter(expected =>
            !eventsList?.some(({ paperProgrStatus }) => _matchesEvent(paperProgrStatus, expected)));
          if (missing.length) {
            appendJsonToFile(`${envName}_${date}`, 'skipped.json', JSON.stringify({
              [requestId]: missing, reason: 'pretracker-no-matching-event'
            }));
            pretrackerNoMatch++;
            console.log(`${logContext} SKIP pretracker-no-matching-event`);
            continue;
          }
        }
        const idxResult = eventsList
          .map((e, idx) => ({ e, idx }))
          .filter(({ e }) => _matchesEvent(e.paperProgrStatus, params))
          .map(({ idx }) => idx);
        if(idxResult.length > 0) {
          let messages = []
          let event = null;
          let skip = false;
          for(let i of idxResult) {
            const message = _prepareMessage(requestId, eventsList[i].paperProgrStatus)
            event == null ? event = message : null
            event.analogMail.clientRequestTimeStamp < message.analogMail.clientRequestTimeStamp ? event = message : null
            messages.push(message)
            skip = Date.parse(messages[0].analogMail.statusDateTime) !== Date.parse(eventsList[i].paperProgrStatus.statusDateTime)
          }
          if (pretracker && !skip) {
            const actions = await _syncPaperEvents(awsCoreClient, requestId, pretrackerEvents, dryrun);
            logContext += ` paper-events=${actions}`;
          }
          if(!dryrun && !skip){
            await awsCoreClient._sendSQSMessage(queueUrl, event, 0);
          }
          const res = {
            [requestId]: messages,
          }
          if(!skip) {
            appendJsonToFile(`${envName}_${date}`, `sentToSQS.json`, JSON.stringify(res))
            counts[dryrun ? 'dryrun' : 'sent']++;
            console.log(`${logContext} ${dryrun ? 'DRYRUN would-send' : 'SENT'}`);
          }
          else {
            appendJsonToFile(`${envName}_${date}`, `skipped.json`, JSON.stringify(res))
            counts.differentDates++;
            console.log(`${logContext} SKIP different-dates`);
          }
        }
        else {
          appendJsonToFile(`${envName}_${date}`, `skipped.json`, JSON.stringify({ [requestId]: [] }))
          counts.noMatch++;
          console.log(`${logContext} SKIP no-matching-event`);
        }
      }
      else {
        appendJsonToFile(`${envName}_${date}`, `analogFeedback_.json`, requestId)
        counts.feedback++;
        console.log(`${logContext} SKIP feedback-already-present`);
      }
    }
  }
  const pretrackerSummary = pretracker ? `, pretracker-no-match=${pretrackerNoMatch}` : '';
  console.log(`[DONE] total=${processed} sent=${counts.sent} dryrun=${counts.dryrun} skipped=${counts.noMatch + counts.differentDates + counts.feedback + pretrackerNoMatch} (no-match=${counts.noMatch}, different-dates=${counts.differentDates}, feedback=${counts.feedback}${pretrackerSummary})`);
}

if (require.main === module) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { _readRequests };

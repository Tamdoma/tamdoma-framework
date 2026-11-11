/**
 * Concurrent reader for criterion 3: parses every file under the ledger
 * sessions dir for --ms milliseconds through the production read API and
 * exits non-zero on any unparseable or partial fact.
 */
import * as fs from 'fs';
import * as path from 'path';
import { readLedgerMap } from '../../../infrastructure/agent-ledger';

const args = process.argv.slice(2);
const ms = Number(args[args.indexOf('--ms') + 1] ?? '2000');
const specRoot = process.env.TAMDOMA_TEST_SPEC_ROOT!;
const sessionsDir = path.join(specRoot, 'orchestrator', 'agent-ledger', 'sessions');

const deadline = Date.now() + ms;
let reads = 0;
let sawSession = false;
while (Date.now() < deadline) {
  if (!fs.existsSync(sessionsDir)) continue;
  for (const session of fs.readdirSync(sessionsDir)) {
    const sessionId = decodeURIComponent(session);
    const map = readLedgerMap(sessionId);
    sawSession = sawSession || Object.keys(map).length > 0;
    for (const entry of Object.values(map)) {
      // readLedgerMap already parsed every event; a partial file would have
      // thrown inside it. Assert the entry is well-formed end to end.
      if (typeof entry.agent_id !== 'string' || !Array.isArray(entry.events)) {
        throw new Error('partial entry for ' + sessionId + ':' + entry.agent_id);
      }
      for (const event of entry.events) {
        if (event.kind !== 'start' && event.kind !== 'stop') {
          throw new Error('partial event in ' + sessionId + ':' + entry.agent_id);
        }
      }
    }
  }
  reads += 1;
}
process.stdout.write(`reads=${reads} sawSession=${sawSession}\n`);

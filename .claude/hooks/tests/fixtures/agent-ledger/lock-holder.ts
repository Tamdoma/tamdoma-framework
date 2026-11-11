/**
 * Holds the state lock file until killed. Used to prove file-mode ledger
 * writes never wait on the state lock (criterion 2) and to hold the lock
 * during criterion 8's breakdown check.
 */
import * as fs from 'fs';
import * as path from 'path';

const specRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
if (!specRoot) {
  throw new Error('TAMDOMA_TEST_SPEC_ROOT not set');
}
const lockPath = path.join(specRoot, 'orchestrator', '.hook-state.json.lock');
fs.mkdirSync(path.dirname(lockPath), { recursive: true });
fs.writeFileSync(lockPath, process.pid.toString(), { flag: 'wx' });
process.stdout.write('locked\n');
await new Promise(() => {});

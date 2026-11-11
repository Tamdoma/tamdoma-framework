/**
 * One cleanup turn in its own process (criterion 5's concurrent-cleaners
 * case): runs the production `maybeCleanupTurn` for the given session and
 * prints whether it claimed.
 */
import { maybeCleanupTurn } from '../../../infrastructure/agent-ledger';

const session = process.argv[process.argv.indexOf('--session') + 1];
const claimed = maybeCleanupTurn(session);
process.stdout.write('claimed=' + String(claimed) + '\n');

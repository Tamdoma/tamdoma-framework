/**
 * Acquires the ledger append lock, signals readiness, then exits while
 * still holding it (#865 F7): the callback never returns, so userland
 * release never runs — a kernel-flock owner releases by exit; a
 * lock-file owner strands every later recorder behind its timeout.
 */
import { withLedgerAppendLock } from '../../../infrastructure/agent-ledger';

withLedgerAppendLock(() => {
  process.stdout.write('append-lock-held\n');
  process.exit(0);
});

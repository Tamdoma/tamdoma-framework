/**
 * One real bindAndClaimDispatchAttempt in its own process so the caller
 * can hold the state lock from another process while it waits. The
 * expected claim arrives as a JSON string argument; stdout prints
 * `status=<status>` plus `reason=<reason>` when rejected (#865 F1 live
 * contention regression).
 */
import { bindAndClaimDispatchAttempt } from '../../../infrastructure/hook-state';

const args = process.argv.slice(2);
const windowKey = args[0];
const expected = JSON.parse(args[1]) as Parameters<typeof bindAndClaimDispatchAttempt>[1];

const result = bindAndClaimDispatchAttempt(windowKey, expected);
process.stdout.write('status=' + result.status + (result.status === 'rejected' ? ' reason=' + result.reason : '') + '\n');

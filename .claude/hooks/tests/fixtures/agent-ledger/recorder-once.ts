/**
 * One real ledger recorder call in its own process. Arguments:
 *   --kind launch|shell|handback|start|stop --session S --agent A
 *   [--other C] [--message M] [--at N] [--offer offered|not-offered]
 * Prints `outcome=<verdict>` for stops and `ok` for the others so the
 * parent can assert the real return values.
 */
import { recordAgentLaunch, recordShellLaunch, recordHandback, recordAgentStart, recordAgentStop } from '../../../infrastructure/hook-state';

const args = process.argv.slice(2);
function arg(name: string): string | null {
  const i = args.indexOf('--' + name);
  return i === -1 ? null : args[i + 1];
}

const kind = arg('kind');
const session = arg('session')!;
const agent = arg('agent')!;
const other = arg('other');
const message = arg('message');
const at = arg('at');
const offer = arg('offer');
const now = at !== null ? Number(at) : undefined;

if (kind === 'launch') {
  recordAgentLaunch(session, agent, other!, now);
  process.stdout.write('ok\n');
} else if (kind === 'shell') {
  recordShellLaunch(session, agent, other!, now);
  process.stdout.write('ok\n');
} else if (kind === 'handback') {
  recordHandback(session, agent, other ?? 'tu-1', message ?? 'report', now);
  process.stdout.write('ok\n');
} else if (kind === 'start') {
  recordAgentStart(session, agent, now);
  process.stdout.write('ok\n');
} else if (kind === 'stop') {
  const recorded = recordAgentStop(session, agent, {
    offer: { state: (offer === 'not-offered' ? 'not-offered' : 'offered'), detail: null },
    last_assistant_message: message ?? undefined
  }, now);
  process.stdout.write('outcome=' + recorded.outcome + '\n');
} else {
  throw new Error('unknown kind ' + kind);
}

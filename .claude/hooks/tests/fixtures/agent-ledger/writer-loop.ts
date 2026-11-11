/**
 * Burst writer for criterion 3: publishes `--count` events on one agent
 * through the real recorders. Event `at` values encode (writer, seq) so the
 * parent can verify exactly-once and own-order:
 *   at = <base> + writerIndex * 1000 + seq
 * --mix start|stop|pair   start: only starts; stop: only stops
 *   (not-offered); pair: one handback then alternating start/stop with
 *   offer=offered (stops must judge terminal on the published handback).
 */
import { recordAgentLaunch, recordHandback, recordAgentStart, recordAgentStop } from '../../../infrastructure/hook-state';

const args = process.argv.slice(2);
function arg(name: string): string | null {
  const i = args.indexOf('--' + name);
  return i === -1 ? null : args[i + 1];
}

const session = arg('session')!;
const agent = arg('agent')!;
const count = Number(arg('count') ?? '5');
const writerIndex = Number(arg('writer') ?? '0');
const base = Number(arg('base') ?? '100000000000');
const mix = arg('mix') ?? 'start';

if (mix === 'pair' && writerIndex === 0) {
  recordHandback(session, agent, 'tu-w' + writerIndex, 'done report', base - 1);
}
for (let seq = 0; seq < count; seq += 1) {
  const at = base + writerIndex * 1000 + seq;
  const isStop = mix === 'stop' || (mix === 'pair' && seq % 2 === 1);
  if (isStop) {
    const recorded = recordAgentStop(session, agent, {
      offer: { state: mix === 'pair' ? 'offered' : 'not-offered', detail: null }
    }, at);
    process.stdout.write(`seq=${seq} kind=stop outcome=${recorded.outcome}\n`);
  } else {
    recordAgentStart(session, agent, at);
    process.stdout.write(`seq=${seq} kind=start\n`);
  }
}

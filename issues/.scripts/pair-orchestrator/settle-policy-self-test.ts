#!/usr/bin/env bun

import type { HostEffects, OperationalState } from './connector-contract';
import { createOperationalState } from './reconciliation-scheduler';
import { classifyNarrationRepeat, emitOperationalNarration } from './narration';
import type { NarrationEvent } from './driver-model';
import {
  compactionHoldNarration,
  longToolRunNarration,
  SETTLE_WINDOWS,
  settleWindow,
  trueStallNarration,
  type SettleClass
} from './settle-policy';
import { assert } from './test-harness';
import { transcriptCompactionPending } from './transcript-policy';

const SETTLE_CLASSES: readonly SettleClass[] = [
  'agent-liveness',
  'delivery-acknowledgement',
  'long-tool-run',
  'true-stall'
];

function runSettleWindowSelfTests(): void {
  assert(
    SETTLE_CLASSES.every((settleClass) => settleWindow(settleClass).settleClass === settleClass),
    'expected every settle class to resolve to its own window'
  );
  assert(
    SETTLE_CLASSES.filter((settleClass) => settleWindow(settleClass).extendsOnEvidence).join(',') === 'long-tool-run',
    'expected exactly the long-tool-run window to extend on evidence'
  );
  assert(
    settleWindow('delivery-acknowledgement').timeoutMs < settleWindow('agent-liveness').timeoutMs &&
      settleWindow('agent-liveness').timeoutMs < settleWindow('long-tool-run').timeoutMs,
    'expected an undelivered prompt to fail faster than a busy pane and a busy pane faster than a long tool run'
  );
  assert(
    longToolRunNarration({ paneId: 'pane-1', target: 'alpha' }).channel === 'log' &&
      trueStallNarration({ paneId: 'pane-1', status: 'done', target: 'alpha' }).channel === 'warn' &&
      compactionHoldNarration({ paneId: 'pane-1', target: 'alpha' }).channel === 'log',
    'expected only the true stall to warn: a delivered-and-working pane is not an operator problem'
  );
  assert(
    trueStallNarration({ paneId: 'pane-1', status: 'done', target: 'alpha' }).reason.includes('unobserved'),
    'expected the true-stall line to name the actionable outcome'
  );
}

const COMPACTION_RECORD = JSON.stringify({ type: 'assistant', sessionId: 'session-1', isCompactSummary: true });
const ASSISTANT_RECORD = JSON.stringify({ type: 'assistant', sessionId: 'session-1' });
const OTHER_SESSION_RECORD = JSON.stringify({ type: 'assistant', sessionId: 'session-2' });

function pending(raw: string, runtime: 'claude' | 'pi' = 'claude'): boolean {
  return transcriptCompactionPending({
    runtime,
    sessionId: 'session-1',
    source: { sourcePath: 'transcript.jsonl', raw }
  });
}

function runCompactionSelfTests(): void {
  assert(!pending([ASSISTANT_RECORD].join('\n')), 'expected a transcript without a compaction boundary to be settled');
  assert(
    pending([ASSISTANT_RECORD, COMPACTION_RECORD].join('\n')),
    'expected a compaction boundary with nothing after it to hold the wait open'
  );
  assert(
    !pending([ASSISTANT_RECORD, COMPACTION_RECORD, ASSISTANT_RECORD].join('\n')),
    'expected an assistant turn after the boundary to end the compaction hold'
  );
  assert(
    pending([ASSISTANT_RECORD, COMPACTION_RECORD, OTHER_SESSION_RECORD].join('\n')),
    'expected another session turn to be ignored rather than to end this session hold'
  );
  assert(
    !pending([ASSISTANT_RECORD, COMPACTION_RECORD].join('\n'), 'pi'),
    'expected pi, which emits no compaction record, to answer false rather than unknown'
  );
  assert(
    !transcriptCompactionPending({ runtime: 'claude', sessionId: 'session-1', source: undefined }),
    'expected an unreadable transcript to leave the existing settle evidence alone'
  );
}

function narrationEvent(reason: string): NarrationEvent {
  return { channel: 'log', kind: 'settle', target: 'alpha', reason };
}

function runNarrationRepeatSelfTests(): void {
  const first = classifyNarrationRepeat(undefined, narrationEvent('waiting'));
  assert(first.emit !== null && first.next.suppressed === 0, 'expected the first line to emit');
  const second = classifyNarrationRepeat(first.next, narrationEvent('waiting'));
  const third = classifyNarrationRepeat(second.next, narrationEvent('waiting'));
  assert(
    second.emit === null && third.emit === null && third.next.suppressed === 2,
    'expected byte-identical repeats to be withheld and counted'
  );
  const changed = classifyNarrationRepeat(third.next, narrationEvent('settled'));
  assert(
    changed.emit !== null && changed.emit.reason === 'settled (2 identical line(s) suppressed since the last change)',
    'expected the withheld count to ride out on the next line that reports a different state'
  );
  assert(
    classifyNarrationRepeat(changed.next, narrationEvent('settled')).emit === null &&
      classifyNarrationRepeat(changed.next, { ...narrationEvent('settled'), channel: 'warn' }).emit !== null,
    'expected the channel to be part of the identity, so a warn is never swallowed by a log'
  );
}

function runNarrationSinkSelfTest(): void {
  const lines: string[] = [];
  const effects: Pick<HostEffects, 'log' | 'warn'> = {
    log: (message: string): void => {
      lines.push(message);
    },
    warn: (message: string): void => {
      lines.push(message);
    }
  };
  const operational: OperationalState = createOperationalState();
  const event = longToolRunNarration({ paneId: 'pane-1', target: 'alpha' });
  emitOperationalNarration(operational, effects, 'alpha', event);
  emitOperationalNarration(operational, effects, 'alpha', event);
  emitOperationalNarration(operational, effects, 'beta', event);
  assert(
    lines.length === 2,
    `expected the repeat on one pair to be withheld while another pair still narrates, got ${JSON.stringify(lines)}`
  );
  assert(
    SETTLE_WINDOWS['long-tool-run'].extendsOnEvidence && lines[0].includes('needs no kick'),
    'expected the delivered-and-working line to say so'
  );
}

export function runSettlePolicySelfTests(): void {
  runSettleWindowSelfTests();
  runCompactionSelfTests();
  runNarrationRepeatSelfTests();
  runNarrationSinkSelfTest();
}

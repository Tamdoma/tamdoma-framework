#!/usr/bin/env bun

import type { HostEffects, OperationalState } from './connector-contract';
import { flushFailureNarrationTail, persistDiagnosticsRecord } from './connector-contract';
import { emitNarration } from './diagnostics-rendering';
import type { HandoverDiagnosticsRecord, NarrationEvent, NarrationRepeat } from './driver-model';

function sameEvent(left: NarrationEvent, right: NarrationEvent): boolean {
  return (
    left.channel === right.channel &&
    left.kind === right.kind &&
    left.target === right.target &&
    left.reason === right.reason
  );
}

export function withSuppressedRepeats(event: NarrationEvent, suppressed: number): NarrationEvent {
  return suppressed === 0
    ? event
    : { ...event, reason: `${event.reason} (${suppressed} identical line(s) suppressed since the last change)` };
}

// Repeating an unchanged line every poll is what turned supervision narration into a stall signal:
// an operator reading the same "still waiting" line four times reads it as four events. A repeat is
// withheld and counted instead, and the count rides out on the next line that reports a different
// state, so the record stays complete while the stream stays state-change driven.
export function classifyNarrationRepeat(
  previous: NarrationRepeat | undefined,
  event: NarrationEvent
): { emit: NarrationEvent | null; next: NarrationRepeat } {
  if (previous !== undefined && sameEvent(previous.event, event))
    return { emit: null, next: { event, suppressed: previous.suppressed + 1 } };
  return {
    emit: withSuppressedRepeats(event, previous?.suppressed ?? 0),
    next: { event, suppressed: 0 }
  };
}

export function emitOperationalNarration(
  state: OperationalState,
  effects: Pick<HostEffects, 'log' | 'warn'>,
  pair: string,
  event: NarrationEvent
): void {
  flushFailureNarrationTail(state, effects, pair);
  const classified = classifyNarrationRepeat(state.narration.repeats.get(pair), event);
  state.narration.repeats.set(pair, classified.next);
  if (classified.emit !== null) emitNarration(effects, classified.emit);
}

export async function persistHandoverDiagnostics(
  operational: OperationalState,
  effects: HostEffects,
  record: HandoverDiagnosticsRecord
): Promise<void> {
  await persistDiagnosticsRecord(operational, effects, record);
  emitOperationalNarration(operational, effects, 'watch', {
    channel: record.kind === 'handover-stalled' ? 'warn' : 'log',
    kind: 'driver',
    target: 'watch',
    reason: record.kind.replaceAll('-', ' ')
  });
}

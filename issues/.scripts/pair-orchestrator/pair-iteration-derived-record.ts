#!/usr/bin/env bun

import { ACTION_TELEMETRY_PROTOCOL, DERIVED_RECORD_RUNTIME } from './action-telemetry-model';
import { appendActionTelemetryRecord } from './action-telemetry-store';
import { targetArguments } from './diagnostics-rendering';
import type { PairIterationResult } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import type { FreshCapture } from './postcondition-policy';
import type { ReducerDecision } from './reducer-model';
import { runLifecycleCommand } from './session-lock';
import type { PairIterationRuntime } from './pair-iteration-runtime';

// A classification the artifact settled. The record is written through the same lifecycle verb a
// dispatched classify pass would have called, so the run status is identical either way and the only
// difference is that no pane was touched. The telemetry row is what keeps the two distinguishable
// later: it carries the verdict and states that it was derived rather than emitted.
export async function writeDerivedRecord(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  decision: Extract<ReducerDecision, { kind: 'derived-record' }>
): Promise<PairIterationResult> {
  const { effects } = runtime;
  const startedAt = effects.now();
  await runLifecycleCommand(
    runtime.options.execRoot,
    ['status-record', ...targetArguments(capture.target), decision.recordKey, decision.recordValue, decision.nextStep],
    effects
  );
  await appendActionTelemetryRecord({
    execRoot: runtime.options.execRoot,
    effects,
    record: {
      protocol: ACTION_TELEMETRY_PROTOCOL,
      targetKey: targetKey(capture.target),
      actionId: `${decision.recordKey} derived`,
      semanticKey: decision.semanticKey,
      slot: decision.slot,
      // No pane ran, so no runtime did: the writer names itself rather than borrowing a pane's
      // runtime, and the absent model, tool and token counters stay absent rather than reading zero.
      runtime: DERIVED_RECORD_RUNTIME,
      startedAt,
      completedAt: effects.now(),
      outcome: 'success',
      outcomeReason: decision.reason,
      retryCount: 0,
      clearCount: 0,
      classifyVerdict: decision.recordValue,
      classifySource: 'derived'
    }
  });
  emitOperationalNarration(runtime.operational, effects, runtime.adopted.pair.label, {
    channel: 'log',
    kind: 'gate',
    target: targetKey(capture.target),
    reason: `${decision.recordKey} derived as ${decision.recordValue} without a model turn: ${decision.reason}`
  });
  return 'progress';
}

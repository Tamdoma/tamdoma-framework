#!/usr/bin/env bun

import type { IssuePhase } from '../lifecycle';
import { deliverNotification, notificationDue, notifyOnce } from './adoption-evidence';
import { reduceCFixCounter } from './adoption-lock-policy';
import { refuse } from './command-boundaries';
import type { HerdrConnector, OperationalState } from './connector-contract';
import type { DispatchActionRequest, DispatchActionResult } from './delivery-context';
import { inFlightEndpoint, reconcileStaleInFlightDescriptors } from './delivery-context';
import { dispatchAttempt } from './dispatch-attempt';
import type { NotificationRequest } from './driver-model';
import { DEFAULT_C_FIX_LOOP_CAP } from './driver-model';
import type { DispatchActionsRequest, DispatchActionsResult } from './iteration-context';
import { emitSuppressedOutcome } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import type { BenchResumeFingerprint } from './postcondition-policy';
import type { DriveAction } from './reducer-model';
import type { PostconditionDecision } from './transcript-policy';

export { dispatchAttempt } from './dispatch-attempt';

export class PairIterationInvariantError extends Error {
  readonly original: Error;
  readonly resume: BenchResumeFingerprint;

  constructor(error: Error, resume: BenchResumeFingerprint) {
    super(error.message);
    this.name = 'PairIterationInvariantError';
    this.original = error;
    this.resume = resume;
  }
}

export function dispatchResultForStop(
  reason: Extract<PostconditionDecision, { kind: 'stop' }>['reason']
): 'no-progress' | 'blocked' {
  return reason === 'blocked' ? 'blocked' : 'no-progress';
}

export async function dispatchAction(request: DispatchActionRequest): Promise<DispatchActionResult> {
  const { adopted, action, context, ownedKeys } = request;
  const { effects, operational } = context;
  const first = await dispatchAttempt({ adopted, action, context, ownedKeys, attempt: 1 });
  if (first.kind !== 'undelivered') return first;
  emitOperationalNarration(operational, effects, adopted.pair.label, {
    channel: 'warn',
    kind: 'retry',
    target: `${adopted.pair.label}:${action.slot}`,
    reason: `redelivering ${action.id} after one undelivered attempt`
  });
  const second = await dispatchAttempt({ adopted: first.adopted, action, context, ownedKeys, attempt: 2 });
  return second.kind === 'undelivered' ? { kind: 'undelivered-final', action } : second;
}

export async function notifyOnceAfterNarration(
  operational: OperationalState,
  connector: HerdrConnector,
  request: NotificationRequest
): Promise<void> {
  if (!notificationDue(operational, request)) return;
  await deliverNotification(operational, connector, request);
}

async function assertSlotsAvailable(request: DispatchActionsRequest): Promise<void> {
  const { adopted, actions, context } = request;
  for (const action of actions) {
    const endpoint = inFlightEndpoint(action.slot, adopted.pair.slots[action.slot]);
    if (reconcileStaleInFlightDescriptors(context.operational, context.effects, endpoint)) {
      const message = `Slot ${action.slot} of ${adopted.pair.label} already has an in-flight action`;
      await emitSuppressedOutcome(context.operational, context.effects, {
        adopted,
        phase: adopted.status.phase,
        nextStep: adopted.status.status.next_step,
        exitClass: 'auto-hold',
        reason: message,
        classification: 'pair-evidence-absent'
      });
      refuse('pair-evidence-absent', message, {
        slot: action.slot
      });
    }
  }
}

async function runConcurrentActions(request: DispatchActionsRequest): Promise<readonly DispatchActionResult[]> {
  const ownedKeys = request.actions.map(() => new Set<string>());
  let firstRejection: PromiseRejectedResult | undefined;
  try {
    const outcomes = await Promise.all(
      request.actions.map((action, index) =>
        dispatchAction({
          adopted: request.adopted,
          action,
          context: request.context,
          ownedKeys: ownedKeys[index]
        }).then(
          (value): PromiseSettledResult<DispatchActionResult> => ({ status: 'fulfilled', value }),
          (reason: Error): PromiseSettledResult<DispatchActionResult> => {
            const rejection: PromiseRejectedResult = { status: 'rejected', reason };
            firstRejection ??= rejection;
            return rejection;
          }
        )
      )
    );
    if (firstRejection !== undefined) throw firstRejection.reason;
    return outcomes.map((outcome) => {
      if (outcome.status === 'rejected') throw outcome.reason;
      return outcome.value;
    });
  } finally {
    ownedKeys.forEach((keys) => keys.forEach((key) => request.context.operational.inFlight.delete(key)));
  }
}

type CollectedDecisions =
  | { kind: 'decisions'; decisions: readonly PostconditionDecision[] }
  | { kind: 'result'; result: DispatchActionsResult };

function collectDecisions(
  actions: readonly DriveAction[],
  results: readonly DispatchActionResult[]
): CollectedDecisions {
  if (results.some((result) => result.kind === 'detached')) return { kind: 'result', result: 'detached' };
  const undelivered = results.find(
    (result): result is Extract<DispatchActionResult, { kind: 'undelivered-final' }> =>
      result.kind === 'undelivered-final'
  );
  if (undelivered !== undefined) {
    return { kind: 'result', result: { kind: 'undelivered', action: undelivered.action } };
  }
  const clearUnacknowledgedIndex = results.findIndex((result) => result.kind === 'clear-unacknowledged');
  if (clearUnacknowledgedIndex >= 0) {
    return { kind: 'result', result: { kind: 'clear-unacknowledged', action: actions[clearUnacknowledgedIndex] } };
  }
  const endUnobserved = results.find(
    (result): result is Extract<DispatchActionResult, { kind: 'end-unobserved' }> => result.kind === 'end-unobserved'
  );
  if (endUnobserved !== undefined) {
    return {
      kind: 'result',
      result: {
        kind: 'end-unobserved',
        action: actions[results.indexOf(endUnobserved)],
        started: endUnobserved.started
      }
    };
  }
  return {
    kind: 'decisions',
    decisions: results
      .filter((result): result is Extract<DispatchActionResult, { kind: 'decision' }> => result.kind === 'decision')
      .map((result) => result.decision)
  };
}

async function notifyStoppedPair(
  request: DispatchActionsRequest,
  stop: Extract<PostconditionDecision, { kind: 'stop' }>
): Promise<DispatchActionsResult> {
  const { adopted, context } = request;
  await notifyOnce(context.operational, context.connector, context.effects, {
    key: `${targetKey(adopted.target)}|postcondition|${stop.reason}`,
    title: `Pair stopped: ${adopted.pair.label}`,
    body: stop.reason,
    pair: adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'bench',
      target: adopted.pair.label,
      reason: `pair stopped (${stop.reason})`
    }
  });
  return dispatchResultForStop(stop.reason);
}

async function repairCapReached(
  request: DispatchActionsRequest,
  results: readonly DispatchActionResult[]
): Promise<boolean> {
  const { adopted, actions, context } = request;
  const completedRepair = actions.some(
    (action, index) =>
      action.id === 'repair-execute' && results[index].kind === 'decision' && results[index].decision.kind === 'success'
  );
  if (!completedRepair) return false;
  const current = context.operational.cFix.get(targetKey(adopted.target)) ?? {
    count: 0,
    cap: context.config.c_fix_loop_cap ?? DEFAULT_C_FIX_LOOP_CAP,
    phase: 'C-fix' as IssuePhase
  };
  const cap = reduceCFixCounter(current, 'C-fix', 'repair-completed');
  context.operational.cFix.set(targetKey(adopted.target), cap.state);
  if (cap.kind !== 'stop') return false;
  await notifyOnce(context.operational, context.connector, context.effects, {
    key: `${targetKey(adopted.target)}|c-fix-cap|${cap.state.count}`,
    title: `C-fix cap reached: ${adopted.pair.label}`,
    body: `Stopped at ${cap.state.count}/${cap.state.cap} repair rounds`,
    pair: adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'gate',
      target: adopted.pair.label,
      reason: `C-fix cap reached at ${cap.state.count}/${cap.state.cap} repair rounds`
    }
  });
  return true;
}

export async function dispatchActions(request: DispatchActionsRequest): Promise<DispatchActionsResult> {
  await assertSlotsAvailable(request);
  const results = await runConcurrentActions(request);
  const collected = collectDecisions(request.actions, results);
  if (collected.kind === 'result') return collected.result;
  const stop = collected.decisions.find(
    (decision): decision is Extract<PostconditionDecision, { kind: 'stop' }> => decision.kind === 'stop'
  );
  if (stop !== undefined) return notifyStoppedPair(request, stop);
  if (await repairCapReached(request, results)) return 'stop';
  return collected.decisions.some((decision) => decision.kind === 'success') ? 'progress' : 'idle';
}

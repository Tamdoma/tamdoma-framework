#!/usr/bin/env bun

import { persistRequiredDiagnosticsRecord, type HostEffects, type OperationalState } from './connector-contract';
import { passBoundaryBlockerFromLockOwner, type PassBoundaryDiagnosticsRecord } from './driver-model';
import type { SessionLockRefusalError } from './session-lock';
import type { LockOwner } from './session-lock-contract';

export function persistPassBoundary(request: {
  state: OperationalState;
  effects: Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now'>;
  host: PassBoundaryDiagnosticsRecord['host'];
  outcome: string;
  blocker?: LockOwner;
}): Promise<void> {
  const { state, effects, host, outcome, blocker } = request;
  return persistRequiredDiagnosticsRecord(state, effects, {
    reference: 'pending',
    kind: 'pass-boundary',
    timestamp: effects.now(),
    host,
    outcome,
    counts: state.passCounters,
    ...(blocker === undefined ? {} : { blocker: passBoundaryBlockerFromLockOwner(blocker) })
  });
}

export async function persistSettledWakeBoundary(request: {
  operational: OperationalState;
  effects: HostEffects;
  outcome: string;
  blocker: LockOwner | undefined;
  failure: { error: unknown } | undefined;
}): Promise<void> {
  try {
    await persistPassBoundary({
      state: request.operational,
      effects: request.effects,
      host: 'wake',
      outcome: request.outcome,
      blocker: request.blocker
    });
  } catch (boundaryError) {
    if (request.failure !== undefined)
      throw new AggregateError(
        [request.failure.error, boundaryError],
        'Wake runtime and pass-boundary persistence failed',
        { cause: boundaryError }
      );
    throw boundaryError;
  }
  if (request.failure !== undefined) throw request.failure.error;
}

export async function persistWatchLockRefusal(request: {
  state: OperationalState;
  effects: HostEffects;
  refusal: SessionLockRefusalError;
}): Promise<never> {
  try {
    await persistPassBoundary({
      state: request.state,
      effects: request.effects,
      host: 'watch',
      outcome: 'lock-refused',
      blocker: request.refusal.owner
    });
  } catch (persistenceError) {
    throw new AggregateError(
      [request.refusal, persistenceError],
      'Watch lock refusal and pass-boundary persistence failed',
      { cause: persistenceError }
    );
  }
  throw request.refusal;
}

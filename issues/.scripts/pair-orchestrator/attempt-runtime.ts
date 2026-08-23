#!/usr/bin/env bun

// The mutable-but-shared scaffolding one dispatch attempt carries: which pane and action it is, what
// it has already done to the pane, and the in-flight stamp that makes an interrupted attempt
// recoverable. Split out of `dispatch-attempt.ts` so the attempt flow and the outcome recording can
// both reach it without either importing the other.

import type { InFlightDescriptor, PaneNarrationContext } from './connector-contract';
import { paneNarrationContext } from './connector-contract';
import type { DispatchAttemptRequest, DispatchAttemptResult } from './delivery-context';
import { deliveryActionIdentity, inFlightEndpoint, setInFlightDescriptor } from './delivery-context';
import type { DispatchContext } from './iteration-context';
import { emitSuppressedOutcome, freshCapture, inFlightKey } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import type { ModelDispatch } from './model-routing';
import type { PairPane } from './pair-discovery';
import type { AdoptedPair, FreshCapture } from './postcondition-policy';
import { benchResumeFingerprintFromCapture } from './postcondition-policy';
import type { DriveAction } from './reducer-model';
import { isRecoveryDriveAction } from './reducer-model';

export interface AttemptRuntime {
  adopted: AdoptedPair;
  pane: PairPane;
  action: DriveAction;
  context: DispatchContext;
  ownedKeys: Set<string>;
  attempt: 1 | 2;
  narration: PaneNarrationContext;
  clears: number;
  // Stage 2 shadow mode: set when the per-step policy would have reset this pane's context and the
  // active policy did not. Instrumentation only.
  shadowClearReason?: 'fresh-step';
  // The staffing role this action resolved to, and the model it was routed to when the active
  // rollout tier routes that role. Absent only for the one dispatched action with no policy row.
  model?: ModelDispatch;
  // The pane's cumulative session dollars read immediately before this action's prompt. The dispatch
  // row records the difference against the same reading after the action settles, which is the only
  // per-pass dollar figure a lifetime-cumulative source can yield. Absent where the runtime prices
  // nothing.
  costBaselineUsd?: number;
}

// The window a single semantic action occupies: when its prompt was submitted, and the prompt head
// that locates the action inside the pane transcript.
export interface DispatchWindow {
  dispatchedAt: string;
  promptHead: string;
}

export type PreparedAttempt =
  { kind: 'ready'; runtime: AttemptRuntime; before: FreshCapture } | { kind: 'result'; result: DispatchAttemptResult };

export function createAttemptRuntime(request: DispatchAttemptRequest): AttemptRuntime {
  return {
    ...request,
    clears: 0,
    pane: request.adopted.pair.slots[request.action.slot],
    narration: paneNarrationContext(
      request.adopted.pair.label,
      request.action.slot,
      deliveryActionIdentity(request.action)
    )
  };
}

export function attemptPaneKey(runtime: AttemptRuntime): string {
  return inFlightKey(inFlightEndpoint(runtime.action.slot, runtime.pane));
}

export function stamp(
  runtime: AttemptRuntime,
  phase: InFlightDescriptor['phase'],
  promptHead: string,
  submittedAt: string
): void {
  const key = attemptPaneKey(runtime);
  runtime.ownedKeys.add(key);
  setInFlightDescriptor(runtime.context.operational, {
    key,
    deliveryId: `${targetKey(runtime.adopted.target)}|${deliveryActionIdentity(runtime.action)}`,
    tabId: runtime.adopted.pair.tabId,
    label: runtime.adopted.pair.label,
    slot: runtime.action.slot,
    paneId: runtime.pane.paneId,
    sessionId: runtime.pane.sessionId,
    actionId: runtime.action.id,
    ...(isRecoveryDriveAction(runtime.action) ? { blockId: runtime.action.blockId } : {}),
    promptHead,
    submittedAt,
    phase,
    attempt: runtime.attempt
  });
}

export async function refreshCapture(runtime: AttemptRuntime): Promise<FreshCapture> {
  const { execRoot, connector, effects, invariantState, signal } = runtime.context;
  const capture = await freshCapture(runtime.adopted, execRoot, connector, effects, signal);
  invariantState.resume = benchResumeFingerprintFromCapture(capture);
  return capture;
}

// A cancellation is a policy suppression: the durable record carries the concrete reason before
// the attempt returns its existing result shape.
export async function cancelled(
  runtime: AttemptRuntime,
  reason: string,
  capture?: Pick<FreshCapture, 'phase' | 'status'>,
  reducerDecisionKind?: string
): Promise<DispatchAttemptResult> {
  const phase = capture?.phase ?? runtime.adopted.status.phase;
  const nextStep = capture?.status.next_step ?? runtime.adopted.status.status.next_step;
  await emitSuppressedOutcome(runtime.context.operational, runtime.context.effects, {
    adopted: runtime.adopted,
    phase,
    nextStep,
    exitClass: 'cancelled',
    reason,
    classification: 'cancelled',
    ...(reducerDecisionKind === undefined ? {} : { reducerDecisionKind })
  });
  return { kind: 'cancelled', reason };
}

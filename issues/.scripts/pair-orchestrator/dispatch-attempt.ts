#!/usr/bin/env bun

import type { EndObservation, StartObservation } from './adoption-lock-policy';
import { refuse } from './command-boundaries';
import type { InFlightDescriptor, PaneNarrationContext } from './connector-contract';
import { paneNarrationContext } from './connector-contract';
import type { DispatchAttemptRequest, DispatchAttemptResult } from './delivery-context';
import {
  clearSlotSession,
  consumeBootstrapContextSkip,
  contextUsageForPane,
  deliveryActionIdentity,
  inFlightEndpoint,
  setInFlightDescriptor
} from './delivery-context';
import { CommandAbortedError } from './diagnostics-boundaries';
import { SETTLE_TIMEOUT_MS, WATCH_POLL_MS } from './driver-model';
import type { DispatchContext } from './iteration-context';
import { freshCapture, inFlightKey, pendingAction, reducerForCapture } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import type { AdoptedPair, FreshCapture, StartedDelivery } from './postcondition-policy';
import {
  benchResumeFingerprintFromCapture,
  evaluateLifecycleProgress,
  evaluatePostcondition
} from './postcondition-policy';
import { normalizedPromptHead, renderDispatchPrompt } from './prompt-templates';
import type { DriveAction } from './reducer-model';
import { isRecoveryDriveAction } from './reducer-model';
import type { PostconditionCapture } from './transcript-policy';
import { decideBootstrapContextSkip, decideContextPolicy, resolveAutoContextCeiling } from './transcript-policy';

interface AttemptRuntime {
  adopted: AdoptedPair;
  pane: PairPane;
  action: DriveAction;
  context: DispatchContext;
  ownedKeys: Set<string>;
  attempt: 1 | 2;
  narration: PaneNarrationContext;
}

type PreparedAttempt =
  { kind: 'ready'; runtime: AttemptRuntime; before: FreshCapture } | { kind: 'result'; result: DispatchAttemptResult };

function createAttemptRuntime(request: DispatchAttemptRequest): AttemptRuntime {
  return {
    ...request,
    pane: request.adopted.pair.slots[request.action.slot],
    narration: paneNarrationContext(
      request.adopted.pair.label,
      request.action.slot,
      deliveryActionIdentity(request.action)
    )
  };
}

function stamp(
  runtime: AttemptRuntime,
  phase: InFlightDescriptor['phase'],
  promptHead: string,
  submittedAt: string
): void {
  const endpoint = inFlightEndpoint(runtime.action.slot, runtime.pane);
  const key = inFlightKey(endpoint);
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

async function refreshCapture(runtime: AttemptRuntime): Promise<FreshCapture> {
  const { execRoot, connector, effects, invariantState, signal } = runtime.context;
  const capture = await freshCapture(runtime.adopted, execRoot, connector, effects, signal);
  invariantState.resume = benchResumeFingerprintFromCapture(capture);
  return capture;
}

function narrateDecision(
  runtime: AttemptRuntime,
  decision: ReturnType<typeof evaluatePostcondition>,
  suffix: string
): void {
  emitOperationalNarration(runtime.context.operational, runtime.context.effects, runtime.adopted.pair.label, {
    channel: 'log',
    kind: 'settle',
    target: runtime.narration.target,
    reason: `${runtime.action.id} ${suffix} ${decision.kind} (${decision.reason})`
  });
}

async function resolveUnobservedEnd(
  runtime: AttemptRuntime,
  unobserved: Extract<EndObservation, { kind: 'unobserved' }>,
  before: PostconditionCapture
): Promise<DispatchAttemptResult> {
  const after = await refreshCapture(runtime);
  const progress = evaluateLifecycleProgress(runtime.action, before, after);
  if (progress === undefined) return { kind: 'end-unobserved' };
  const decision = evaluatePostcondition(runtime.action, before, after, {
    started: unobserved.started,
    settledStatus: unobserved.settledStatus,
    endEvidence: { kind: 'durable-outcome-settled', reason: progress }
  });
  narrateDecision(runtime, decision, 'verified');
  return { kind: 'decision', decision };
}

async function contextDecision(runtime: AttemptRuntime, before: FreshCapture) {
  const { config, effects, operational } = runtime.context;
  const transcript = await contextUsageForPane(before.pair, runtime.action.slot, effects);
  const ceilingSetting = config.context_ceiling?.[runtime.pane.runtime];
  if (ceilingSetting === undefined) {
    refuse('context-boundary', `Missing orchestrator.context_ceiling.${runtime.pane.runtime}`, {
      slot: runtime.action.slot
    });
  }
  if (transcript.kind === 'bootstrap-pending') {
    const consumed = await consumeBootstrapContextSkip(runtime.adopted, runtime.action.slot, effects, operational);
    if (decideBootstrapContextSkip(consumed === 'already-consumed') === 'refuse') {
      refuse('context-boundary', `Bootstrap context skip already consumed for session ${runtime.pane.sessionId}`, {
        slot: runtime.action.slot
      });
    }
    return runtime.action.slot === 'a' && runtime.action.id === 'check-review-a'
      ? { kind: 'clear-before-next-prompt' as const, reason: 'slot-a-before-check' as const }
      : undefined;
  }
  return decideContextPolicy({
    slot: runtime.action.slot,
    action: runtime.action.id,
    tokens: transcript.usage.tokens,
    ceiling:
      ceilingSetting !== 'auto'
        ? ceilingSetting
        : resolveAutoContextCeiling(
            runtime.pane.runtime,
            await effects.resolveContextWindow(runtime.pane.runtime, transcript.usage.model, runtime.pane.sessionId)
          ),
    phase: before.phase
  });
}

async function clearContext(runtime: AttemptRuntime, before: FreshCapture, reason: string): Promise<PreparedAttempt> {
  const { config, connector, effects, operational, signal } = runtime.context;
  const clearCommand = config.grammar?.[runtime.pane.runtime]?.clear_command;
  if (clearCommand === undefined) {
    refuse('grammar-missing', `Missing clear command for runtime ${runtime.pane.runtime}`, {
      slot: runtime.action.slot
    });
  }
  emitOperationalNarration(operational, effects, runtime.adopted.pair.label, {
    channel: 'log',
    kind: 'dispatch',
    target: runtime.narration.target,
    reason: `clearing before ${runtime.action.id} (${reason})`
  });
  const submittedAt = effects.now();
  stamp(runtime, 'submitting', normalizedPromptHead(clearCommand), submittedAt);
  const cleared = await clearSlotSession({
    clearCommand,
    connector,
    onPendingStart: (promptHead: string): void => stamp(runtime, 'pending-start', promptHead, submittedAt),
    onStarted: (promptHead: string): void => {
      stamp(runtime, 'started', promptHead, submittedAt);
      stamp(runtime, 'settling', promptHead, submittedAt);
    },
    pair: runtime.adopted.pair,
    slot: runtime.action.slot,
    signal,
    narration: runtime.narration,
    sleep: (ms: number): Promise<void> => effects.sleep(ms)
  });
  if (cleared.kind === 'detached') return { kind: 'result', result: { kind: 'detached' } };
  if (cleared.kind === 'expired') {
    return {
      kind: 'result',
      result: { kind: 'decision', decision: { kind: 'stop', reason: 'settled-without-progress' } }
    };
  }
  if (cleared.kind === 'unobserved') return { kind: 'result', result: { kind: 'end-unobserved' } };
  if (cleared.kind === 'blocked') {
    return { kind: 'result', result: { kind: 'decision', decision: { kind: 'stop', reason: 'blocked' } } };
  }
  const adopted = { ...runtime.adopted, pair: cleared.pair };
  const refreshedRuntime = { ...runtime, adopted, pane: adopted.pair.slots[runtime.action.slot] };
  const refreshedBefore = await refreshCapture(refreshedRuntime);
  return pendingAction(reducerForCapture(refreshedBefore, config), runtime.action)
    ? { kind: 'ready', runtime: refreshedRuntime, before: refreshedBefore }
    : { kind: 'result', result: { kind: 'cancelled' } };
}

async function prepareContext(runtime: AttemptRuntime, before: FreshCapture): Promise<PreparedAttempt> {
  const decision = await contextDecision(runtime, before);
  if (decision?.kind !== 'clear-before-next-prompt') return { kind: 'ready', runtime, before };
  // A live in-flight descriptor for this endpoint means an earlier dispatch may already be
  // committed to the pane but not yet verified; clearing now would destroy that work, so the
  // fresh-start clear yields to delivery reconciliation. The over-ceiling clear still runs.
  const committed = runtime.context.operational.inFlight.has(
    inFlightKey(inFlightEndpoint(runtime.action.slot, runtime.pane))
  );
  return decision.reason === 'slot-b-before-implement' && committed
    ? { kind: 'ready', runtime, before }
    : clearContext(runtime, before, decision.reason);
}

async function handleExpiredStart(
  runtime: AttemptRuntime,
  before: FreshCapture,
  observation: Extract<StartObservation, { kind: 'expired' }>,
  submittedAt: string
): Promise<DispatchAttemptResult> {
  const after = await refreshCapture(runtime);
  const progress = evaluateLifecycleProgress(runtime.action, before, after);
  if (progress === undefined) {
    if (!pendingAction(reducerForCapture(after, runtime.context.config), runtime.action)) return { kind: 'cancelled' };
    emitOperationalNarration(runtime.context.operational, runtime.context.effects, runtime.adopted.pair.label, {
      channel: 'log',
      kind: 'settle',
      target: runtime.narration.target,
      reason: `${runtime.action.id} remained unchanged after start-observation expiry`
    });
    return {
      kind: 'undelivered',
      delivery: { kind: 'undelivered', submission: observation.pending.submission, reason: 'start-window-expired' },
      adopted: runtime.adopted
    };
  }
  const started: StartedDelivery = {
    kind: 'started',
    submission: observation.pending.submission,
    startEvidence: { kind: 'durable-outcome', reason: progress }
  };
  stamp(runtime, 'settling', started.submission.promptHead, submittedAt);
  const end = await runtime.context.connector.observeEnd(started, runtime.context.signal, runtime.narration);
  if (end.kind === 'detached') return { kind: 'detached' };
  if (end.kind === 'unobserved') return resolveUnobservedEnd(runtime, end, before);
  const decision = evaluatePostcondition(runtime.action, before, after, end.ended);
  narrateDecision(runtime, decision, 'verified');
  return { kind: 'decision', decision };
}

async function submitAndObserve(runtime: AttemptRuntime, before: FreshCapture): Promise<DispatchAttemptResult> {
  const { config, connector, effects, operational, signal } = runtime.context;
  const prompt = renderDispatchPrompt(runtime.action, runtime.pane.runtime, config, before.target);
  emitOperationalNarration(operational, effects, runtime.adopted.pair.label, {
    channel: 'log',
    kind: 'dispatch',
    target: runtime.narration.target,
    reason: `dispatch ${runtime.action.id}`
  });
  const submittedAt = effects.now();
  stamp(runtime, 'submitting', normalizedPromptHead(prompt), submittedAt);
  const pending = await connector.submitPrompt(runtime.pane, prompt, signal, runtime.narration);
  stamp(runtime, 'pending-start', pending.submission.promptHead, submittedAt);
  const start = await connector.observeStart(pending, signal, runtime.narration);
  if (start.kind === 'detached') return { kind: 'detached' };
  if (start.kind === 'expired') return handleExpiredStart(runtime, before, start, submittedAt);
  stamp(runtime, 'started', start.started.submission.promptHead, submittedAt);
  stamp(runtime, 'settling', start.started.submission.promptHead, submittedAt);
  const end = await connector.observeEnd(start.started, signal, runtime.narration);
  if (end.kind === 'detached') return { kind: 'detached' };
  if (end.kind === 'unobserved') return resolveUnobservedEnd(runtime, end, before);
  const after = await refreshCapture(runtime);
  const decision = evaluatePostcondition(runtime.action, before, after, end.ended);
  narrateDecision(runtime, decision, 'settled');
  return { kind: 'decision', decision };
}

// pi's registered agent_status is always idle (its registry state is transcript-blind), so the
// status-based settle gate cannot see a working pi turn. The pane render is the authoritative
// working signal for pi: a spinner or interrupt hint means a live turn that a clear or prompt
// would destroy.
const PI_RENDER_WORKING_PATTERN = /Working\.\.\.|esc to interrupt/;

async function piRenderSettled(runtime: AttemptRuntime): Promise<boolean> {
  if (runtime.pane.runtime !== 'pi') return true;
  const { connector, effects } = runtime.context;
  let remainingMs: number = SETTLE_TIMEOUT_MS;
  for (;;) {
    const rendered = await connector.readPane(runtime.pane.paneId);
    if (!PI_RENDER_WORKING_PATTERN.test(rendered)) return true;
    if (remainingMs === 0) return false;
    const delay = Math.min(WATCH_POLL_MS, remainingMs);
    await effects.sleep(delay);
    remainingMs = Math.max(0, remainingMs - delay);
  }
}

async function runDispatchAttempt(runtime: AttemptRuntime): Promise<DispatchAttemptResult> {
  const settled = await runtime.context.connector.waitForSettled(
    runtime.pane.paneId,
    runtime.context.signal,
    runtime.narration
  );
  if (settled === 'blocked') return { kind: 'decision', decision: { kind: 'stop', reason: 'blocked' } };
  if (!(await piRenderSettled(runtime))) return { kind: 'cancelled' };
  const before = await refreshCapture(runtime);
  if (!pendingAction(reducerForCapture(before, runtime.context.config), runtime.action)) return { kind: 'cancelled' };
  const prepared = await prepareContext(runtime, before);
  return prepared.kind === 'result' ? prepared.result : submitAndObserve(prepared.runtime, prepared.before);
}

export async function dispatchAttempt(request: DispatchAttemptRequest): Promise<DispatchAttemptResult> {
  try {
    return await runDispatchAttempt(createAttemptRuntime(request));
  } catch (error) {
    if (error instanceof CommandAbortedError) return { kind: 'detached' };
    throw error;
  }
}

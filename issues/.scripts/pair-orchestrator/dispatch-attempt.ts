import type { EndObservation, StartObservation } from './adoption-lock-policy';
import type { AttemptRuntime, DispatchWindow, PreparedAttempt } from './attempt-runtime';
import { cancelled, createAttemptRuntime, refreshCapture, stamp } from './attempt-runtime';
import { CommandExecutionError, refuse } from './command-boundaries';
import { isRetryableHerdrRead } from './connector-contract';
import type { DispatchAttemptRequest, DispatchAttemptResult } from './delivery-context';
import {
  clearSlotSession,
  consumeBootstrapContextSkip,
  contextUsageForPane,
  inFlightEndpoint,
  piRenderWorking
} from './delivery-context';
import { CommandAbortedError, type ConfiguredPromptKey } from './diagnostics-boundaries';
import { targetRootRepoPath } from './diagnostics-rendering';
import { submitAndObserveDelivery } from './delivery-attempt-core';
import { prepareDispatchModel } from './dispatch-model';
import { settleDispatchOutcome } from './dispatch-outcome';
import { DEFAULT_CONTEXT_POLICY, RETRY_BACKOFF_MS } from './driver-model';
import { SETTLE_WINDOWS } from './settle-policy';
import {
  emitDispatchStartedOutcome,
  emitSuppressedOutcome,
  inFlightKey,
  pendingAction,
  reducerForCapture
} from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import type { FreshCapture, StartedDelivery } from './postcondition-policy';
import { evaluateLifecycleProgress, evaluatePostcondition } from './postcondition-policy';
import {
  attachChildSeats,
  attachImplementerRemit,
  attachSubagentSeat,
  configuredPromptKey,
  dispatchExecutionPolicy,
  normalizedPromptHead,
  renderDispatchPrompt
} from './prompt-templates';
import type { ReducerDecision } from './reducer-model';
import { actionChainAfter } from './reducer-model';
import type { ContextDecision, PostconditionCapture } from './transcript-policy';
import {
  decideBootstrapContextSkip,
  decideContextPolicy,
  operatorStallKey,
  resolveAutoContextCeiling
} from './transcript-policy';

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
  before: PostconditionCapture,
  window: DispatchWindow
): Promise<DispatchAttemptResult> {
  const after = await refreshCapture(runtime);
  const progress = evaluateLifecycleProgress(runtime.action, before, after);
  if (progress === undefined) return { kind: 'end-unobserved', started: unobserved.started };
  const decision = evaluatePostcondition(runtime.action, before, after, {
    started: unobserved.started,
    settledStatus: unobserved.settledStatus,
    endEvidence: { kind: 'durable-outcome-settled', reason: progress }
  });
  narrateDecision(runtime, decision, 'verified');
  return settleDispatchOutcome(runtime, after, decision, window);
}

function previousSemanticKey(runtime: AttemptRuntime): ConfiguredPromptKey | undefined {
  return runtime.context.operational.settledSemanticKeys.get(
    inFlightKey(inFlightEndpoint(runtime.action.slot, runtime.pane))
  );
}

async function contextDecision(runtime: AttemptRuntime, before: FreshCapture): Promise<ContextDecision | undefined> {
  const { config, effects, operational } = runtime.context;
  const transcript = await contextUsageForPane(before.pair, runtime.action.slot, effects);
  const ceilingSetting = config.context_ceiling?.[runtime.pane.runtime];
  if (ceilingSetting === undefined) {
    refuse('context-boundary', `Missing orchestrator.context_ceiling.${runtime.pane.runtime}`, {
      slot: runtime.action.slot
    });
  }
  const semanticKey = configuredPromptKey(runtime.action);
  if (transcript.kind === 'bootstrap-pending') {
    const consumed = await consumeBootstrapContextSkip(runtime.adopted, runtime.action.slot, effects, operational);
    if (decideBootstrapContextSkip(consumed === 'already-consumed') === 'refuse') {
      refuse('context-boundary', `Bootstrap context skip already consumed for session ${runtime.pane.sessionId}`, {
        slot: runtime.action.slot
      });
    }
    // A bootstrapping pane carries no transcript, so every context boundary is already satisfied
    // and no policy reset applies. The one reset kept here is an adoption rule, not a context one:
    // slot a enters its first review through a successor session so the pair can bind it.
    return runtime.action.slot === 'a' && runtime.action.id === 'check-review-a'
      ? { kind: 'clear-before-next-prompt' as const, reason: 'phase-boundary' as const }
      : undefined;
  }
  return decideContextPolicy({
    policy: runtime.context.config.context_policy ?? DEFAULT_CONTEXT_POLICY,
    semanticKey,
    previousSemanticKey: previousSemanticKey(runtime),
    chainAfter: actionChainAfter(runtime.action),
    // Consumed here: the stall boundary belongs to the dispatch that resumes the pane. If that
    // dispatch yields to delivery reconciliation the pane keeps its context, exactly as the
    // fresh-step reset already does.
    operatorStall: operational.operatorStalls.delete(
      operatorStallKey(targetKey(runtime.adopted.target), runtime.action.slot)
    ),
    tokens: transcript.usage.tokens,
    ceiling:
      ceilingSetting !== 'auto'
        ? ceilingSetting
        : resolveAutoContextCeiling(
            runtime.pane.runtime,
            await effects.resolveContextWindow(runtime.pane.runtime, transcript.usage.model, runtime.pane.sessionId)
          )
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
    operational,
    pair: runtime.adopted.pair,
    slot: runtime.action.slot,
    signal,
    narration: runtime.narration,
    sleep: (ms: number): Promise<void> => effects.sleep(ms)
  });
  if (cleared.kind === 'detached') return { kind: 'result', result: { kind: 'detached' } };
  // The clear was submitted but never proved accepted. Sending the action now would race a
  // composer that may still hold the clear, so the attempt yields to a retryable bench instead.
  if (cleared.kind === 'unacknowledged') {
    emitOperationalNarration(operational, effects, runtime.adopted.pair.label, {
      channel: 'warn',
      kind: 'bench',
      target: runtime.narration.target,
      reason: `reset context for ${runtime.action.id} was not acknowledged`
    });
    return { kind: 'result', result: { kind: 'clear-unacknowledged' } };
  }
  if (cleared.kind === 'expired') {
    return {
      kind: 'result',
      result: { kind: 'decision', decision: { kind: 'stop', reason: 'settled-without-progress' } }
    };
  }
  // The clear's own successor session was never observed, so there is no started delivery to hand
  // the bench: the action itself was never submitted.
  if (cleared.kind === 'unobserved') return { kind: 'result', result: { kind: 'end-unobserved', started: undefined } };
  if (cleared.kind === 'blocked') {
    return { kind: 'result', result: { kind: 'decision', decision: { kind: 'stop', reason: 'blocked' } } };
  }
  const adopted = { ...runtime.adopted, pair: cleared.pair };
  const refreshedRuntime = {
    ...runtime,
    adopted,
    pane: adopted.pair.slots[runtime.action.slot],
    clears: runtime.clears + 1
  };
  const refreshedBefore = await refreshCapture(refreshedRuntime);
  const refreshedDecision = reducerForCapture(refreshedBefore, config);
  return pendingAction(refreshedDecision, runtime.action)
    ? { kind: 'ready', runtime: refreshedRuntime, before: refreshedBefore }
    : {
        kind: 'result',
        result: await retireNonPendingAction(
          refreshedRuntime,
          refreshedDecision,
          refreshedBefore,
          'action-retired-after-clear'
        )
      };
}

async function prepareContext(runtime: AttemptRuntime, before: FreshCapture): Promise<PreparedAttempt> {
  const decision = await contextDecision(runtime, before);
  if (decision === undefined) return { kind: 'ready', runtime, before };
  // A chained hop is narrated so the ledger row it produces can be read against the cleared hops for
  // the same step: the chain list only widens on that evidence.
  if (decision.reason === 'warm-chain') {
    emitOperationalNarration(runtime.context.operational, runtime.context.effects, runtime.adopted.pair.label, {
      channel: 'log',
      kind: 'dispatch',
      target: runtime.narration.target,
      reason: `chaining ${runtime.action.id} after ${decision.chainedAfter} (context kept)`
    });
    return { kind: 'ready', runtime, before };
  }
  if (decision.kind === 'keep') {
    // Stage 2: the pane keeps its context, and the reset the per-step policy would have taken is
    // carried to this action's telemetry record instead of being executed.
    const shadowed =
      decision.shadowClearReason === undefined
        ? runtime
        : { ...runtime, shadowClearReason: decision.shadowClearReason };
    return { kind: 'ready', runtime: shadowed, before };
  }
  // A live in-flight descriptor for this endpoint means an earlier dispatch may already be
  // committed to the pane but not yet verified; clearing now would destroy that work, so the
  // fresh-start clear yields to delivery reconciliation. The over-ceiling clear still runs.
  const committed = runtime.context.operational.inFlight.has(
    inFlightKey(inFlightEndpoint(runtime.action.slot, runtime.pane))
  );
  return decision.reason !== 'over-ceiling' && committed
    ? { kind: 'ready', runtime, before }
    : clearContext(runtime, before, decision.reason);
}

async function handleExpiredStart(
  runtime: AttemptRuntime,
  before: FreshCapture,
  observation: Extract<StartObservation, { kind: 'expired' }>,
  window: DispatchWindow
): Promise<DispatchAttemptResult> {
  const after = await refreshCapture(runtime);
  const progress = evaluateLifecycleProgress(runtime.action, before, after);
  if (progress === undefined) {
    const afterDecision = reducerForCapture(after, runtime.context.config);
    if (!pendingAction(afterDecision, runtime.action))
      return retireNonPendingAction(runtime, afterDecision, after, 'action-retired-during-start-window');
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
  await emitTruthfulStart(runtime, before, 'durable-progress');
  stamp(runtime, 'settling', started.submission.promptHead, window.dispatchedAt);
  const end = await runtime.context.connector.observeEnd(started, runtime.context.signal, runtime.narration);
  if (end.kind === 'detached') return { kind: 'detached' };
  if (end.kind === 'unobserved') return resolveUnobservedEnd(runtime, end, before, window);
  const decision = evaluatePostcondition(runtime.action, before, after, end.ended);
  narrateDecision(runtime, decision, 'verified');
  return settleDispatchOutcome(runtime, after, decision, window);
}

async function submitAndObserve(runtime: AttemptRuntime, before: FreshCapture): Promise<DispatchAttemptResult> {
  const { config, connector, effects, operational, signal } = runtime.context;
  const prompt = attachChildSeats(
    attachSubagentSeat(
      attachImplementerRemit(
        renderDispatchPrompt(
          runtime.action,
          runtime.pane.runtime,
          config,
          targetRootRepoPath(before.statusRead.runStatusFilePath)
        ),
        runtime.action,
        runtime.model?.kind === 'routed' ? runtime.model.resolved.modelRole : undefined
      ),
      runtime.model
    ),
    runtime.action,
    { runtime: runtime.pane.runtime, config, routed: runtime.model?.kind === 'routed' }
  );
  const policy = dispatchExecutionPolicy(runtime.action);
  emitOperationalNarration(operational, effects, runtime.adopted.pair.label, {
    channel: 'log',
    kind: 'dispatch',
    target: runtime.narration.target,
    reason:
      policy === undefined
        ? `dispatch ${runtime.action.id}`
        : `dispatch ${runtime.action.id} (policy attached: ${policy.role}, children ${policy.maxChildren})`
  });
  const submittedAt = effects.now();
  const window: DispatchWindow = { dispatchedAt: submittedAt, promptHead: normalizedPromptHead(prompt) };
  stamp(runtime, 'submitting', window.promptHead, submittedAt);
  const observation = await submitAndObserveDelivery({
    connector,
    narration: runtime.narration,
    onPhase: (phase, promptHead): void => stamp(runtime, phase, promptHead, submittedAt),
    onStarted: () => emitTruthfulStart(runtime, before, 'observed-start'),
    pane: runtime.pane,
    prompt,
    ...(signal === undefined ? {} : { signal })
  });
  if (observation.kind === 'detached') return { kind: 'detached' };
  if (observation.kind === 'expired') return handleExpiredStart(runtime, before, observation, window);
  if (observation.kind === 'unobserved') return resolveUnobservedEnd(runtime, observation, before, window);
  const after = await refreshCapture(runtime);
  const decision = evaluatePostcondition(runtime.action, before, after, observation.ended);
  narrateDecision(runtime, decision, 'settled');
  return settleDispatchOutcome(runtime, after, decision, window);
}

// A pane that cannot be read within its bounded transport retries is a pane still producing output,
// which is the same answer a working render gives. Reporting it as working keeps the settle window
// in charge of the wait instead of letting the read escape as a transport failure.
async function paneRenderWorking(runtime: AttemptRuntime): Promise<boolean> {
  try {
    return piRenderWorking(await runtime.context.connector.readPane(runtime.pane.paneId));
  } catch (error) {
    if (!(error instanceof CommandExecutionError) || !isRetryableHerdrRead(error.request)) throw error;
    return true;
  }
}

async function piRenderSettled(runtime: AttemptRuntime): Promise<boolean> {
  if (runtime.pane.runtime !== 'pi') return true;
  const { effects } = runtime.context;
  let remainingMs: number = SETTLE_WINDOWS['agent-liveness'].timeoutMs;
  for (;;) {
    if (!(await paneRenderWorking(runtime))) return true;
    if (remainingMs === 0) return false;
    const delay = Math.min(RETRY_BACKOFF_MS, remainingMs);
    await effects.sleep(delay);
    remainingMs = Math.max(0, remainingMs - delay);
  }
}

function emitTruthfulStart(
  runtime: AttemptRuntime,
  before: FreshCapture,
  startEvidence: 'durable-progress' | 'observed-start'
): Promise<void> {
  return emitDispatchStartedOutcome(runtime.context.operational, runtime.context.effects, {
    adopted: runtime.adopted,
    phase: before.phase,
    nextStep: before.status.next_step,
    exitClass: 'dispatch-started',
    action: runtime.action,
    startEvidence
  });
}

// A fresh reducer decision that no longer lists the action proves the work is done only when the
// target is stale. Every other kind (gate, park, refusal, ...) is a decision change the next pass
// must re-evaluate: cancelling there livelocks the lane if lifecycle still expects the action.
async function retireNonPendingAction(
  runtime: AttemptRuntime,
  decision: ReducerDecision,
  capture: Pick<FreshCapture, 'phase' | 'status'>,
  reason: string
): Promise<DispatchAttemptResult> {
  if (decision.kind === 'stale') return cancelled(runtime, reason, capture, decision.kind);
  await emitSuppressedOutcome(runtime.context.operational, runtime.context.effects, {
    adopted: runtime.adopted,
    phase: capture.phase,
    nextStep: capture.status.next_step,
    exitClass: 'deferred',
    reason,
    classification: 'idle',
    reducerDecisionKind: decision.kind
  });
  return { kind: 'cancelled', reason };
}

async function runDispatchAttempt(runtime: AttemptRuntime): Promise<DispatchAttemptResult> {
  const settled = await runtime.context.connector.waitForSettled(
    runtime.pane.paneId,
    runtime.context.signal,
    runtime.narration
  );
  if (settled === 'blocked') return { kind: 'decision', decision: { kind: 'stop', reason: 'blocked' } };
  if (!(await piRenderSettled(runtime))) return cancelled(runtime, 'pi-render-unsettled');
  const before = await refreshCapture(runtime);
  const beforeDecision = reducerForCapture(before, runtime.context.config);
  if (!pendingAction(beforeDecision, runtime.action))
    return retireNonPendingAction(runtime, beforeDecision, before, 'action-no-longer-pending');
  const prepared = await prepareContext(runtime, before);
  if (prepared.kind === 'result') return prepared.result;
  const routed = await prepareDispatchModel(prepared.runtime, prepared.before);
  return routed.kind === 'result' ? routed.result : submitAndObserve(routed.runtime, routed.before);
}

export async function dispatchAttempt(request: DispatchAttemptRequest): Promise<DispatchAttemptResult> {
  try {
    return await runDispatchAttempt(createAttemptRuntime(request));
  } catch (error) {
    if (error instanceof CommandAbortedError) return { kind: 'detached' };
    throw error;
  }
}

#!/usr/bin/env bun

import { emitActionTelemetry } from './action-telemetry';
import type { EndObservation, StartObservation } from './adoption-lock-policy';
import { warnUndeclaredArtifactBudgetOverflows } from './artifact-budget-warning';
import type { AttemptRuntime, DispatchWindow, PreparedAttempt } from './attempt-runtime';
import { attemptPaneKey, cancelled, createAttemptRuntime, refreshCapture, stamp } from './attempt-runtime';
import { refuse } from './command-boundaries';
import type { DispatchAttemptRequest, DispatchAttemptResult } from './delivery-context';
import {
  clearSlotSession,
  consumeBootstrapContextSkip,
  contextUsageForPane,
  deliveryActionIdentity,
  inFlightEndpoint,
  piRenderWorking
} from './delivery-context';
import type { ChildActivitySummary, ChildActivityWindow } from './child-registry';
import { childRegistryStep, summarizeChildActivity } from './child-registry';
import { readChildRegistryStepRecords } from './child-registry-store';
import type { ConfiguredPromptKey } from './diagnostics-boundaries';
import { CommandAbortedError } from './diagnostics-boundaries';
import { targetRootRepoPath } from './diagnostics-rendering';
import type { OrchestratorContextPolicy } from '../lifecycle';
import { DEFAULT_CONTEXT_POLICY, WATCH_POLL_MS } from './driver-model';
import { SETTLE_WINDOWS } from './settle-policy';
import { emitDispatchStartedOutcome, inFlightKey, pendingAction, reducerForCapture } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import type { FreshCapture, StartedDelivery } from './postcondition-policy';
import { evaluateLifecycleProgress, evaluatePostcondition } from './postcondition-policy';
import {
  attachMechanicalRemit,
  configuredPromptKey,
  dispatchExecutionPolicy,
  normalizedPromptHead,
  renderDispatchPrompt
} from './prompt-templates';
import { switchPaneModel } from './model-routing';
import { actionChainAfter } from './reducer-model';
import { appendDispatchTokenLedgerRow } from './token-ledger-write';
import type { ContextDecision, PostconditionCapture } from './transcript-policy';
import {
  actionArtifactFingerprint,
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

// What the durable child registry says happened to this step's child identities inside the action
// window, for the steps that own a registry step at all. Reused identities and identities still
// standing failed are narrated: they are the two states the whole idempotency rule exists to
// produce, and neither is visible in the counts alone.
function readChildActivity(
  runtime: AttemptRuntime,
  after: FreshCapture,
  window: ChildActivityWindow
): ChildActivitySummary | undefined {
  const promptKey = configuredPromptKey(runtime.action);
  const step = promptKey === undefined ? undefined : childRegistryStep(promptKey);
  if (step === undefined) return undefined;
  const records = readChildRegistryStepRecords({
    controlRoot: runtime.context.execRoot,
    targetKey: targetKey(after.target),
    semanticStep: step
  });
  if (records.length === 0) return undefined;
  const activity = summarizeChildActivity(records, window);
  if (activity.reusedCount > 0)
    narrateChildActivity(runtime, `${runtime.action.id} spawn reused x${activity.reusedCount}`);
  if (activity.pendingRecoveryCount > 0)
    narrateChildActivity(
      runtime,
      `${runtime.action.id} spawn refused-pending-recovery x${activity.pendingRecoveryCount}`
    );
  return activity;
}

function narrateChildActivity(runtime: AttemptRuntime, reason: string): void {
  emitOperationalNarration(runtime.context.operational, runtime.context.effects, runtime.adopted.pair.label, {
    channel: 'log',
    kind: 'telemetry',
    target: runtime.narration.target,
    reason
  });
}

// The class is always attributable; the concrete model only once a tier routes it. A record with a
// class and no model is the shadow row a later tier flip is measured against.
function telemetryModelFields(runtime: AttemptRuntime): {
  modelClass?: string;
  modelClassSource?: string;
  resolvedModel?: string;
} {
  const model = runtime.model;
  if (model === undefined) return {};
  return {
    modelClass: model.resolved.modelClass,
    modelClassSource: model.resolved.source,
    ...(model.kind === 'routed' ? { resolvedModel: model.model } : {})
  };
}

// The two records only a settled, verified dispatch earns: its row in the per-issue token ledger and
// the artifact-budget warning for what that step wrote.
async function recordSuccessfulDispatch(
  runtime: AttemptRuntime,
  after: FreshCapture,
  window: DispatchWindow & { completedAt: string },
  paneUsageEvidence: () => ReturnType<typeof contextUsageForPane>
): Promise<void> {
  const { effects } = runtime.context;
  await appendDispatchTokenLedgerRow({
    execRoot: runtime.context.execRoot,
    runStatusFilePath: after.statusRead.runStatusFilePath,
    step: deliveryActionIdentity(runtime.action),
    slot: runtime.action.slot,
    runtime: after.pair.slots[runtime.action.slot].runtime,
    readUsage: async () => {
      const evidence = await paneUsageEvidence();
      return evidence.kind === 'usage' ? evidence.usage : undefined;
    },
    dispatchedAt: window.dispatchedAt,
    verifiedAt: window.completedAt,
    effects
  });
  warnUndeclaredArtifactBudgetOverflows({
    execRoot: runtime.context.execRoot,
    target: after.target,
    step: deliveryActionIdentity(runtime.action),
    effects
  });
}

// Instrumentation only: records the verified dispatch's pane usage and wall clock in the per-issue
// token ledger, and the action's call geometry in the operational telemetry store. Neither inspects
// nor influences the decision it is handed.
async function recordDispatchOutcome(
  runtime: AttemptRuntime,
  after: FreshCapture,
  decision: ReturnType<typeof evaluatePostcondition>,
  window: DispatchWindow
): Promise<void> {
  const { effects } = runtime.context;
  const completedAt = effects.now();
  const pane = after.pair.slots[runtime.action.slot];
  const settledKey = configuredPromptKey(runtime.action);
  // The boundary this dispatch just left, for the next dispatch on the same pane to reset over.
  if (decision.kind === 'success' && settledKey !== undefined) {
    runtime.context.operational.settledSemanticKeys.set(
      inFlightKey(inFlightEndpoint(runtime.action.slot, pane)),
      settledKey
    );
  }
  // Shared lazy read: the ledger and telemetry consumers below both need the same pane usage, and
  // each keeps its own non-fatal guard, so the evidence is resolved at most once between them.
  let usageEvidence: ReturnType<typeof contextUsageForPane> | undefined;
  const paneUsageEvidence = (): ReturnType<typeof contextUsageForPane> =>
    (usageEvidence ??= contextUsageForPane(after.pair, runtime.action.slot, effects));
  if (decision.kind === 'success')
    await recordSuccessfulDispatch(runtime, after, { ...window, completedAt }, paneUsageEvidence);
  await emitActionTelemetry({
    execRoot: runtime.context.execRoot,
    targetKey: targetKey(after.target),
    actionId: deliveryActionIdentity(runtime.action),
    semanticKey: runtime.action.semanticKey,
    slot: runtime.action.slot,
    runtime: pane.runtime,
    sessionId: pane.sessionId,
    promptHead: window.promptHead,
    startedAt: window.dispatchedAt,
    completedAt,
    outcome: decision.kind,
    outcomeReason: decision.reason,
    retryCount: runtime.attempt - 1,
    clearCount: runtime.clears,
    ...(runtime.shadowClearReason === undefined ? {} : { shadowClearReason: runtime.shadowClearReason }),
    ...telemetryModelFields(runtime),
    diffFingerprint: actionArtifactFingerprint(runtime.action, after.artifacts),
    readChildActivity: () =>
      Promise.resolve(readChildActivity(runtime, after, { startedAt: window.dispatchedAt, completedAt })),
    readTranscript: () => effects.findTranscript(pane.runtime, pane.sessionId),
    readUsage: async () => {
      const evidence = await paneUsageEvidence();
      if (evidence.kind !== 'usage') return undefined;
      const { tokens, breakdown } = evidence.usage;
      return {
        contextTokens: tokens,
        ...(breakdown?.outputTokens === undefined ? {} : { outputTokens: breakdown.outputTokens })
      };
    },
    effects,
    narrate: (reason: string): void =>
      emitOperationalNarration(runtime.context.operational, effects, runtime.adopted.pair.label, {
        channel: 'warn',
        kind: 'telemetry',
        target: runtime.narration.target,
        reason
      })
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
  if (progress === undefined) return { kind: 'end-unobserved' };
  const decision = evaluatePostcondition(runtime.action, before, after, {
    started: unobserved.started,
    settledStatus: unobserved.settledStatus,
    endEvidence: { kind: 'durable-outcome-settled', reason: progress }
  });
  narrateDecision(runtime, decision, 'verified');
  await recordDispatchOutcome(runtime, after, decision, window);
  return { kind: 'decision', decision };
}

// The semantic key the pane last settled, if this driver run watched it settle. A driver that
// restarted mid-issue has no memory of it, which costs a boundary reset, never correctness: every
// pass fresh-reads its inputs from disk regardless.
function previousSemanticKey(runtime: AttemptRuntime): ConfiguredPromptKey | undefined {
  return runtime.context.operational.settledSemanticKeys.get(
    inFlightKey(inFlightEndpoint(runtime.action.slot, runtime.pane))
  );
}

function contextPolicyOf(runtime: AttemptRuntime): OrchestratorContextPolicy {
  return runtime.context.config.context_policy ?? DEFAULT_CONTEXT_POLICY;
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
    policy: contextPolicyOf(runtime),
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
  if (cleared.kind === 'unobserved') return { kind: 'result', result: { kind: 'end-unobserved' } };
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
  return pendingAction(reducerForCapture(refreshedBefore, config), runtime.action)
    ? { kind: 'ready', runtime: refreshedRuntime, before: refreshedBefore }
    : { kind: 'result', result: await cancelled(refreshedRuntime, 'action-retired-after-clear', refreshedBefore) };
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

async function prepareModel(runtime: AttemptRuntime, before: FreshCapture): Promise<PreparedAttempt> {
  const key = configuredPromptKey(runtime.action);
  if (key === undefined) return { kind: 'ready', runtime, before };
  const switched = await switchPaneModel({
    key,
    actionId: runtime.action.id,
    slot: runtime.action.slot,
    pane: runtime.pane,
    paneKey: attemptPaneKey(runtime),
    label: runtime.adopted.pair.label,
    status: before.status,
    config: runtime.context.config,
    connector: runtime.context.connector,
    effects: runtime.context.effects,
    operational: runtime.context.operational,
    narration: runtime.narration,
    ...(runtime.context.signal === undefined ? {} : { signal: runtime.context.signal })
  });
  return switched.kind === 'blocked'
    ? { kind: 'result', result: { kind: 'decision', decision: { kind: 'stop', reason: 'blocked' } } }
    : { kind: 'ready', runtime: { ...runtime, model: switched.model }, before };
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
    if (!pendingAction(reducerForCapture(after, runtime.context.config), runtime.action))
      return cancelled(runtime, 'action-retired-during-start-window', after);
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
  await recordDispatchOutcome(runtime, after, decision, window);
  return { kind: 'decision', decision };
}

async function submitAndObserve(runtime: AttemptRuntime, before: FreshCapture): Promise<DispatchAttemptResult> {
  const { config, connector, effects, operational, signal } = runtime.context;
  const prompt = attachMechanicalRemit(
    renderDispatchPrompt(
      runtime.action,
      runtime.pane.runtime,
      config,
      targetRootRepoPath(before.statusRead.runStatusFilePath)
    ),
    runtime.action,
    runtime.model?.kind === 'routed' ? runtime.model.resolved.modelClass : undefined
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
  const pending = await connector.submitPrompt(runtime.pane, prompt, { signal, narration: runtime.narration });
  stamp(runtime, 'pending-start', pending.submission.promptHead, submittedAt);
  const start = await connector.observeStart(pending, signal, runtime.narration);
  if (start.kind === 'detached') return { kind: 'detached' };
  if (start.kind === 'expired') return handleExpiredStart(runtime, before, start, window);
  stamp(runtime, 'started', start.started.submission.promptHead, submittedAt);
  await emitTruthfulStart(runtime, before, 'observed-start');
  stamp(runtime, 'settling', start.started.submission.promptHead, submittedAt);
  const end = await connector.observeEnd(start.started, signal, runtime.narration);
  if (end.kind === 'detached') return { kind: 'detached' };
  if (end.kind === 'unobserved') return resolveUnobservedEnd(runtime, end, before, window);
  const after = await refreshCapture(runtime);
  const decision = evaluatePostcondition(runtime.action, before, after, end.ended);
  narrateDecision(runtime, decision, 'settled');
  await recordDispatchOutcome(runtime, after, decision, window);
  return { kind: 'decision', decision };
}

async function piRenderSettled(runtime: AttemptRuntime): Promise<boolean> {
  if (runtime.pane.runtime !== 'pi') return true;
  const { connector, effects } = runtime.context;
  let remainingMs: number = SETTLE_WINDOWS['agent-liveness'].timeoutMs;
  for (;;) {
    const rendered = await connector.readPane(runtime.pane.paneId);
    if (!piRenderWorking(rendered)) return true;
    if (remainingMs === 0) return false;
    const delay = Math.min(WATCH_POLL_MS, remainingMs);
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

async function runDispatchAttempt(runtime: AttemptRuntime): Promise<DispatchAttemptResult> {
  const settled = await runtime.context.connector.waitForSettled(
    runtime.pane.paneId,
    runtime.context.signal,
    runtime.narration
  );
  if (settled === 'blocked') return { kind: 'decision', decision: { kind: 'stop', reason: 'blocked' } };
  if (!(await piRenderSettled(runtime))) return cancelled(runtime, 'pi-render-unsettled');
  const before = await refreshCapture(runtime);
  if (!pendingAction(reducerForCapture(before, runtime.context.config), runtime.action))
    return cancelled(runtime, 'action-no-longer-pending', before);
  const prepared = await prepareContext(runtime, before);
  if (prepared.kind === 'result') return prepared.result;
  const routed = await prepareModel(prepared.runtime, prepared.before);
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

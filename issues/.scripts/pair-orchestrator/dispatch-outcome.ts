// What one settled dispatch leaves behind: the token-ledger row every settled pass earns, the
// artifact-budget warning a verified success adds, the action-telemetry record every outcome earns,
// and the consultant park that hands a successfully routed pane back at the mid-tier seat. Split out
// of `dispatch-attempt.ts` so the attempt flow and the outcome recording stay separately readable.

import type { TokenLedgerDispatchOutcome } from '../lifecycle';
import { emitActionTelemetry, modelClassificationFields } from './action-telemetry';
import { warnUndeclaredArtifactBudgetOverflows } from './artifact-budget-warning';
import type { AttemptRuntime, DispatchWindow } from './attempt-runtime';
import { attemptPaneKey } from './attempt-runtime';
import type { ChildActivitySummary, ChildActivityWindow } from './child-registry';
import { childRegistryStep, summarizeChildActivity } from './child-registry';
import { readChildRegistryStepRecords } from './child-registry-store';
import type { DispatchAttemptResult } from './delivery-context';
import { contextUsageForPane, deliveryActionIdentity, inFlightEndpoint } from './delivery-context';
import { inFlightKey } from './iteration-context';
import { targetKey } from './lifecycle-boundary-codec';
import { parkPaneModel } from './model-routing';
import { emitOperationalNarration } from './narration';
import type { FreshCapture } from './postcondition-policy';
import type { evaluatePostcondition } from './postcondition-policy';
import { configuredPromptKey } from './prompt-templates';
import { appendDispatchTokenLedgerRow } from './token-ledger-write';
import { actionArtifactFingerprint } from './transcript-policy';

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
  boundModel?: string;
  effort?: string;
} {
  const model = runtime.model;
  if (model === undefined) return {};
  const boundModel = runtime.context.config.model_roles?.[runtime.pane.runtime]?.[model.resolved.modelRole]?.model;
  return {
    modelClass: model.resolved.modelRole,
    modelClassSource: model.resolved.source,
    ...(model.kind === 'routed' ? { resolvedModel: model.model } : {}),
    ...(boundModel === undefined ? {} : { boundModel }),
    effort: model.kind === 'routed' ? model.effort : model.resolved.effort
  };
}

// The records a settled dispatch earns whether or not it verified: its row in the per-issue token
// ledger — a stop is priced too, because the context it consumed is real spend a cost review must
// see — and, only on a verified pass, the artifact-budget warning for what that step wrote.
async function recordSettledDispatch(
  runtime: AttemptRuntime,
  after: FreshCapture,
  window: DispatchWindow & { completedAt: string; outcome?: TokenLedgerDispatchOutcome },
  paneUsageEvidence: () => ReturnType<typeof contextUsageForPane>
): Promise<void> {
  const { effects } = runtime.context;
  await appendDispatchTokenLedgerRow({
    execRoot: runtime.context.execRoot,
    runStatusFilePath: after.statusRead.runStatusFilePath,
    step: deliveryActionIdentity(runtime.action),
    slot: runtime.action.slot,
    runtime: after.pair.slots[runtime.action.slot].runtime,
    ...(runtime.model === undefined ? {} : { riskResponse: runtime.model.riskResponse }),
    ...(window.outcome === undefined ? {} : { outcome: window.outcome }),
    ...(runtime.costBaselineUsd === undefined ? {} : { costBaselineUsd: runtime.costBaselineUsd }),
    readUsage: async () => {
      const evidence = await paneUsageEvidence();
      return evidence.kind === 'usage' ? evidence.usage : undefined;
    },
    dispatchedAt: window.dispatchedAt,
    verifiedAt: window.completedAt,
    effects
  });
  if (window.outcome !== undefined) return;
  warnUndeclaredArtifactBudgetOverflows({
    execRoot: runtime.context.execRoot,
    target: after.target,
    step: deliveryActionIdentity(runtime.action),
    effects
  });
}

// Instrumentation only: records the settled dispatch's pane usage and wall clock in the per-issue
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
  await recordSettledDispatch(
    runtime,
    after,
    { ...window, completedAt, ...(decision.kind === 'stop' ? { outcome: decision.reason } : {}) },
    paneUsageEvidence
  );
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
    ...modelClassificationFields(runtime.action, after.status.records, decision.kind === 'success'),
    diffFingerprint: actionArtifactFingerprint(runtime.action, after.artifacts),
    readChildActivity: () =>
      Promise.resolve(readChildActivity(runtime, after, { startedAt: window.dispatchedAt, completedAt })),
    readTranscript: () => effects.findTranscript(pane.runtime, pane.sessionId),
    readUsage: async () => {
      const evidence = await paneUsageEvidence();
      if (evidence.kind !== 'usage') return undefined;
      const { tokens, breakdown } = evidence.usage;
      return {
        contextTokenCount: tokens,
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

// The one settle boundary all three observation paths share: record the outcome, then park the pane.
// A successful routed dispatch leaves its pane on the dispatched binding — for a judge-routed pass,
// the most expensive seat — and any prompt submitted outside the driver would inherit it. Parking
// re-states the consultant binding here, where the turn is provably over; unverified and failed
// outcomes leave the pane alone, because their next dispatch re-reads pane state anyway.
export async function settleDispatchOutcome(
  runtime: AttemptRuntime,
  after: FreshCapture,
  decision: ReturnType<typeof evaluatePostcondition>,
  window: DispatchWindow
): Promise<DispatchAttemptResult> {
  await recordDispatchOutcome(runtime, after, decision, window);
  if (decision.kind === 'success' && runtime.model?.kind === 'routed') {
    const { config, connector, effects, operational, signal } = runtime.context;
    await parkPaneModel({
      actionId: runtime.action.id,
      slot: runtime.action.slot,
      pane: runtime.pane,
      paneKey: attemptPaneKey(runtime),
      label: runtime.adopted.pair.label,
      config,
      connector,
      effects,
      operational,
      narration: runtime.narration,
      ...(signal === undefined ? {} : { signal })
    });
  }
  return { kind: 'decision', decision };
}

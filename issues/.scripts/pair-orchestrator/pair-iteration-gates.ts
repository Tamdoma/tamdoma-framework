import { RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS as BLOCK_NOTIFICATION_MAX_CODEPOINTS } from '../lifecycle';
import { notifyOnce } from './adoption-evidence';
import {
  gateNotificationKey,
  reduceBlockCounter,
  reduceCFixCounter,
  releaseBlockCounter
} from './adoption-lock-policy';
import { DEFAULT_C_FIX_LOOP_CAP } from './driver-model';
import { emitSuppressedOutcome, type PairIterationResult } from './iteration-context';
import { targetKey, truncateCodePoints } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import { benchStateKey, type BenchRecord, type FreshCapture } from './postcondition-policy';
import type { ReducerDecision, StandardDriveAction } from './reducer-model';
import { blockCapReleaseKey, reconcileMergeTarget } from './session-lock';
import { operatorStallEndsContext, operatorStallKey, unresolvedBlockIds } from './transcript-policy';
import { bench, benchWithKey, type BenchController } from './pair-iteration-bench';
import type { WipGuardEvaluation } from './pair-iteration-footprint';
import { renderWipQueueNarration } from './wip-policy';
import type { PairIterationRuntime } from './pair-iteration-runtime';
import { refreshIterationCapture } from './pair-iteration-runtime';

type PreparedCapture = {
  readonly capture: FreshCapture;
  readonly preBench?: {
    readonly reason: string;
    readonly exitClass: string;
    readonly key: string;
    readonly retryable: boolean;
  };
};

const MERGE_RECONCILIATION_BENCH_KEY_PREFIX = 'merge-reconciliation|';

function mergeReconciliationBenchKey(stateKey: string): string {
  return `${MERGE_RECONCILIATION_BENCH_KEY_PREFIX}${stateKey}`;
}

export function isMergeReconciliationBench(record: BenchRecord | undefined): boolean {
  return (
    record !== undefined &&
    record.kind === 'state' &&
    record.retryable &&
    record.key.startsWith(MERGE_RECONCILIATION_BENCH_KEY_PREFIX)
  );
}

export async function prepareIterationCapture(runtime: PairIterationRuntime): Promise<PreparedCapture> {
  const capture = await refreshIterationCapture(runtime);
  if (capture.phase !== 'D-merge') return { capture };
  const reconciliation = await reconcileMergeTarget(runtime.options.execRoot, capture.target, runtime.effects);
  if (reconciliation.outcome === 'recorded') {
    await notifyMergeLanded(runtime, targetKey(capture.target));
    const refreshed = await refreshIterationCapture(runtime);
    return {
      capture: refreshed,
      preBench: {
        reason: 'merge landed — finalization pending; run merge-issue',
        exitClass: 'merge-finalization-pending',
        key: benchStateKey(refreshed),
        retryable: false
      }
    };
  }
  if (reconciliation.outcome === 'already-recorded') {
    return {
      capture,
      preBench: {
        reason: 'merge landed — finalization pending; run merge-issue',
        exitClass: 'merge-finalization-pending',
        key: benchStateKey(capture),
        retryable: false
      }
    };
  }
  return reconciliation.outcome === 'command-error'
    ? {
        capture,
        preBench: {
          reason: `merge reconciliation command error ${JSON.stringify(reconciliation.raw)}`,
          exitClass: 'merge-reconciliation-error',
          key: mergeReconciliationBenchKey(benchStateKey(capture)),
          retryable: true
        }
      }
    : { capture };
}

async function notifyMergeLanded(runtime: PairIterationRuntime, target: string): Promise<void> {
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${target}|merge-landed`,
    title: `Merge landed: ${runtime.adopted.pair.label}`,
    body: 'finalization pending; run merge-issue',
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'gate',
      target: runtime.adopted.pair.label,
      reason: 'merge landed; finalization pending; run merge-issue'
    }
  });
}

export async function applyIterationCaps(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  target: string,
  controller: BenchController
): Promise<PairIterationResult | undefined> {
  const cFixResult = await applyCFixCap(runtime, capture, target, controller);
  return cFixResult ?? applyBlockCap(runtime, capture, target, controller);
}

export async function applyPendingBlockCapRelease(runtime: PairIterationRuntime, target: string): Promise<void> {
  if (!runtime.operational.blockCapReleases.delete(blockCapReleaseKey(runtime.options.execRoot, target))) return;
  const current = runtime.operational.blockCounters.get(target) ?? {
    seenIds: new Set<string>(),
    count: 0,
    cap: runtime.config.c_fix_loop_cap ?? DEFAULT_C_FIX_LOOP_CAP
  };
  const released = releaseBlockCounter(current);
  runtime.operational.blockCounters.set(target, released);
  const benchRecord = runtime.operational.benched.get(runtime.adopted.pair.tabId);
  if (benchRecord?.blockCap === true) runtime.operational.benched.delete(runtime.adopted.pair.tabId);
  const title = `Block cap released: ${runtime.adopted.pair.label}`;
  runtime.operational.gateKeys.delete(title);
  runtime.operational.gateKeys.delete(`Block cap reached: ${runtime.adopted.pair.label}`);
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${target}|block-cap-release`,
    title,
    body: `Reset to ${released.count}/${released.cap} observed unresolved blocks`,
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'gate',
      target: runtime.adopted.pair.label,
      reason: `Block cap released for ${target}; reset to ${released.count}/${released.cap} observed unresolved blocks`
    }
  });
}

async function applyCFixCap(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  target: string,
  controller: BenchController
): Promise<PairIterationResult | undefined> {
  const current = runtime.operational.cFix.get(target) ?? {
    count: 0,
    cap: runtime.config.c_fix_loop_cap ?? DEFAULT_C_FIX_LOOP_CAP,
    phase: capture.phase
  };
  const observed = reduceCFixCounter(current, capture.phase, 'observe');
  runtime.operational.cFix.set(target, observed.state);
  if (observed.kind !== 'stop') return undefined;
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${target}|c-fix-cap|${observed.state.count}`,
    title: `C-fix cap reached: ${runtime.adopted.pair.label}`,
    body: `Stopped at ${observed.state.count}/${observed.state.cap} repair rounds`,
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'gate',
      target: runtime.adopted.pair.label,
      reason: `C-fix cap reached at ${observed.state.count}/${observed.state.cap} repair rounds`
    }
  });
  return bench(controller, 'c-fix-cap', 'c-fix-cap');
}

async function applyBlockCap(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  target: string,
  controller: BenchController
): Promise<PairIterationResult | undefined> {
  const current = runtime.operational.blockCounters.get(target) ?? {
    seenIds: new Set<string>(),
    count: 0,
    cap: runtime.config.c_fix_loop_cap ?? DEFAULT_C_FIX_LOOP_CAP
  };
  const counter = reduceBlockCounter(current, [...unresolvedBlockIds(capture.status)]);
  runtime.operational.blockCounters.set(target, counter.state);
  if (counter.kind !== 'stop') return undefined;
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${target}|block-cap|${counter.state.count}`,
    title: `Block cap reached: ${runtime.adopted.pair.label}`,
    body: `Stopped at ${counter.state.count}/${counter.state.cap} observed unresolved blocks`,
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'gate',
      target: runtime.adopted.pair.label,
      reason: `Block cap reached at ${counter.state.count}/${counter.state.cap} observed unresolved blocks`
    }
  });
  return benchWithKey(controller, {
    reason: 'block-cap',
    exitClass: 'block-cap',
    key: controller.stateKey,
    retryable: false,
    blockCap: true
  });
}

type DecisionResolution =
  | { kind: 'dispatch'; decision: Extract<ReducerDecision, { kind: 'dispatch' }> }
  | { kind: 'result'; result: PairIterationResult };

type DecisionRequest = {
  readonly runtime: PairIterationRuntime;
  readonly capture: FreshCapture;
  readonly decision: ReducerDecision;
  readonly target: string;
  readonly controller: BenchController;
  readonly wip: WipGuardEvaluation;
};

export async function resolveIterationDecision(request: DecisionRequest): Promise<DecisionResolution> {
  const { runtime, capture, decision, target, controller, wip } = request;
  switch (decision.kind) {
    case 'dispatch': {
      const missingTemplateResult = await handleMissingTemplate(runtime, capture, decision, target);
      if (missingTemplateResult !== undefined) return { kind: 'result', result: missingTemplateResult };
      const queued = await queueBehindActiveFootprint(controller, wip);
      return queued === undefined ? { kind: 'dispatch', decision } : { kind: 'result', result: queued };
    }
    case 'terminal':
      return { kind: 'result', result: await bench(controller, decision.reason, 'terminal') };
    case 'merge-release':
      await emitGateSuppression(runtime, capture, 'merge-release', 'merge-release');
      return { kind: 'result', result: 'idle' };
    case 'operator-gate':
      return { kind: 'result', result: await notifyOperatorGate(runtime, capture, decision) };
    case 'refusal':
      return {
        kind: 'result',
        result: await notifyRefusal({ runtime, capture, decision, target, controller })
      };
    case 'stale':
      return { kind: 'result', result: await handleStaleDecision(runtime, capture, decision, target) };
    default:
      return assertNeverDecision(decision);
  }
}

function assertNeverDecision(decision: never): never {
  throw new Error(`Unsupported reducer decision ${JSON.stringify(decision)}`);
}

function emitGateSuppression(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  exitClass: string,
  reason: string
): Promise<void> {
  return emitSuppressedOutcome(runtime.operational, runtime.effects, {
    adopted: runtime.adopted,
    phase: capture.phase,
    nextStep: capture.status.next_step,
    exitClass,
    reason,
    classification: 'idle'
  });
}

// The pre-dispatch WIP guard. It sits after the template gate and before any pane is touched, so a
// queued pass costs one store read and never a model turn. The bench names the owner rather than a
// state fingerprint, so it resumes on that issue's release and not on anything this pair does.
async function queueBehindActiveFootprint(
  controller: BenchController,
  wip: WipGuardEvaluation
): Promise<PairIterationResult | undefined> {
  if (wip.decision.kind !== 'queue' || wip.semanticKey === undefined) return undefined;
  return benchWithKey(controller, {
    reason: renderWipQueueNarration(wip.semanticKey, wip.decision),
    exitClass: 'wip-queued',
    key: controller.stateKey,
    retryable: false,
    wipOwner: wip.decision.owner
  });
}

async function handleMissingTemplate(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  decision: Extract<ReducerDecision, { kind: 'dispatch' }>,
  target: string
): Promise<PairIterationResult | undefined> {
  const missing = decision.actions.find(
    (action): action is StandardDriveAction =>
      action.kind === 'standard' && runtime.validation.missingRequired.includes(action.semanticKey)
  );
  if (missing === undefined) return undefined;
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${target}|template|${missing.semanticKey}`,
    title: `Pair template gate: ${runtime.adopted.pair.label}`,
    body: `Missing prompt template ${missing.semanticKey}`,
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'gate',
      target: runtime.adopted.pair.label,
      reason: `missing prompt template ${missing.semanticKey}`
    }
  });
  await emitGateSuppression(runtime, capture, 'missing-template', `missing prompt template ${missing.semanticKey}`);
  return 'idle';
}

async function notifyOperatorGate(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  decision: Extract<ReducerDecision, { kind: 'operator-gate' }>
): Promise<'idle'> {
  markOperatorStall(runtime, capture);
  const notificationKey = gateNotificationKey(capture.target, capture.phase, capture.status.next_step, decision.reason);
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${notificationKey}|${decision.blockId ?? 'operator-gate'}`,
    title: `Operator gate: ${runtime.adopted.pair.label}`,
    body: truncateCodePoints(decision.reason, BLOCK_NOTIFICATION_MAX_CODEPOINTS),
    pair: runtime.adopted.pair.label,
    event: { channel: 'log', kind: 'gate', target: runtime.adopted.pair.label, reason: decision.reason }
  });
  await emitGateSuppression(runtime, capture, 'operator-gate', decision.reason);
  return 'idle';
}

// Both slots idle at a stall the operator owns, so both are marked; the mark is consumed by whichever
// pane the driver dispatches to next. A stall the operator answers inside the pane — the position
// interview — is not one of these, because its resume is a warm chain rather than a boundary.
function markOperatorStall(runtime: PairIterationRuntime, capture: FreshCapture): void {
  if (!operatorStallEndsContext(capture.status.next_step)) return;
  const target = targetKey(capture.target);
  (['a', 'b'] as const).forEach((slot) => runtime.operational.operatorStalls.add(operatorStallKey(target, slot)));
}

async function notifyRefusal(request: {
  readonly runtime: PairIterationRuntime;
  readonly capture: FreshCapture;
  readonly decision: Extract<ReducerDecision, { kind: 'refusal' }>;
  readonly target: string;
  readonly controller: BenchController;
}): Promise<'stop'> {
  const { runtime, capture, decision, target, controller } = request;
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${target}|${capture.phase}|${capture.status.next_step}|${decision.reason}|${decision.message}`,
    title: `Pair refusal: ${runtime.adopted.pair.label}`,
    body: `${decision.reason}: ${decision.message}`,
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'bench',
      target: runtime.adopted.pair.label,
      reason: `${decision.reason}: ${decision.message}`
    }
  });
  return bench(controller, decision.reason, 'refusal');
}

async function handleStaleDecision(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  decision: Extract<ReducerDecision, { kind: 'stale' }>,
  target: string
): Promise<'idle'> {
  const staleKey = `${target}|${capture.phase}|${capture.status.next_step}|${decision.reason}`;
  if (runtime.operational.gateKeys.get(`stale:${runtime.adopted.pair.label}`) !== staleKey) {
    emitOperationalNarration(runtime.operational, runtime.effects, runtime.adopted.pair.label, {
      channel: 'log',
      kind: 'state',
      target: runtime.adopted.pair.label,
      reason: `idle on stale step - ${decision.reason} (${capture.phase} ${capture.status.next_step})`
    });
    runtime.operational.gateKeys.set(`stale:${runtime.adopted.pair.label}`, staleKey);
  }
  await emitGateSuppression(runtime, capture, 'stale', decision.reason);
  return 'idle';
}

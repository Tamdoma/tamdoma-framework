import { RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS as BLOCK_NOTIFICATION_MAX_CODEPOINTS } from '../lifecycle';
import { notifyOnce } from './adoption-evidence';
import { gateNotificationKey, reduceBlockCounter, reduceCFixCounter } from './adoption-lock-policy';
import { DEFAULT_C_FIX_LOOP_CAP } from './driver-model';
import type { PairIterationResult } from './iteration-context';
import { targetKey, truncateCodePoints } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import type { FreshCapture } from './postcondition-policy';
import type { ReducerDecision, StandardDriveAction } from './reducer-model';
import { reconcileMergeTarget } from './session-lock';
import { unresolvedBlockIds } from './transcript-policy';
import { bench, type BenchController } from './pair-iteration-bench';
import type { PairIterationRuntime } from './pair-iteration-runtime';
import { refreshIterationCapture } from './pair-iteration-runtime';

type PreparedCapture = {
  readonly capture: FreshCapture;
  readonly preBenchReason?: string;
};

export async function prepareIterationCapture(runtime: PairIterationRuntime): Promise<PreparedCapture> {
  const capture = await refreshIterationCapture(runtime);
  if (capture.phase !== 'D-merge') return { capture };
  const reconciliation = await reconcileMergeTarget(runtime.options.execRoot, capture.target, runtime.effects);
  if (reconciliation.outcome === 'recorded') {
    await notifyMergeLanded(runtime, targetKey(capture.target));
    return {
      capture: await refreshIterationCapture(runtime),
      preBenchReason: 'merge landed — finalization pending; run merge-issue'
    };
  }
  if (reconciliation.outcome === 'already-recorded') {
    return { capture, preBenchReason: 'merge landed — finalization pending; run merge-issue' };
  }
  return reconciliation.outcome === 'command-error'
    ? { capture, preBenchReason: `merge reconciliation command error ${JSON.stringify(reconciliation.raw)}` }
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
  return bench(controller, 'c-fix-cap');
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
  return bench(controller, 'block-cap');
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
};

export async function resolveIterationDecision(request: DecisionRequest): Promise<DecisionResolution> {
  const { runtime, capture, decision, target, controller } = request;
  if (decision.kind === 'dispatch') {
    const missingTemplateResult = await handleMissingTemplate(runtime, decision, target);
    return missingTemplateResult === undefined
      ? { kind: 'dispatch', decision }
      : { kind: 'result', result: missingTemplateResult };
  }
  if (decision.kind === 'terminal') return { kind: 'result', result: await bench(controller, decision.reason) };
  if (decision.kind === 'merge-release') return { kind: 'result', result: 'idle' };
  if (decision.kind === 'operator-gate') {
    return { kind: 'result', result: await notifyOperatorGate(runtime, capture, decision) };
  }
  if (decision.kind === 'refusal') {
    return {
      kind: 'result',
      result: await notifyRefusal({ runtime, capture, decision, target, controller })
    };
  }
  return { kind: 'result', result: handleStaleDecision(runtime, capture, decision, target) };
}

async function handleMissingTemplate(
  runtime: PairIterationRuntime,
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
  return 'idle';
}

async function notifyOperatorGate(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  decision: Extract<ReducerDecision, { kind: 'operator-gate' }>
): Promise<'idle'> {
  const notificationKey = gateNotificationKey(capture.target, capture.phase, capture.status.next_step, decision.reason);
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${notificationKey}|${decision.blockId ?? 'operator-gate'}`,
    title: `Operator gate: ${runtime.adopted.pair.label}`,
    body: truncateCodePoints(decision.reason, BLOCK_NOTIFICATION_MAX_CODEPOINTS),
    pair: runtime.adopted.pair.label,
    event: { channel: 'log', kind: 'gate', target: runtime.adopted.pair.label, reason: decision.reason }
  });
  return 'idle';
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
  return bench(controller, decision.reason);
}

function handleStaleDecision(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  decision: Extract<ReducerDecision, { kind: 'stale' }>,
  target: string
): 'idle' {
  const staleKey = `${target}|${capture.phase}|${capture.status.next_step}|${decision.reason}`;
  if (runtime.operational.gateKeys.get(`stale:${runtime.adopted.pair.label}`) === staleKey) return 'idle';
  emitOperationalNarration(runtime.operational, runtime.effects, runtime.adopted.pair.label, {
    channel: 'log',
    kind: 'state',
    target: runtime.adopted.pair.label,
    reason: `idle on stale step - ${decision.reason} (${capture.phase} ${capture.status.next_step})`
  });
  runtime.operational.gateKeys.set(`stale:${runtime.adopted.pair.label}`, staleKey);
  return 'idle';
}

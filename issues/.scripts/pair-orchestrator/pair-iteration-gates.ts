import { RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS as BLOCK_NOTIFICATION_MAX_CODEPOINTS } from '../lifecycle';
import { notifyOnce } from './adoption-evidence';
import { gateNotificationKey, reduceBlockCounter, reduceCFixCounter } from './adoption-lock-policy';
import type { DependencyHoldEvaluation } from './dependency-hold';
import { DEPENDENCY_HELD_EXIT_CLASS, renderDependencyHoldNarration } from './dependency-hold';
import { DEFAULT_C_FIX_LOOP_CAP, STALE_SUPPRESSION_CAP } from './driver-model';
import { emitSuppressedOutcome, type PairIterationResult } from './iteration-context';
import { targetKey, truncateCodePoints } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import { benchStateKey, type BenchRecord, type FreshCapture } from './postcondition-policy';
import type { ReducerDecision } from './reducer-model';
import { reconcileMergeTarget } from './session-lock';
import { writeDerivedRecord } from './pair-iteration-derived-record';
import { operatorStallEndsContext, operatorStallKey, unresolvedBlockIds } from './transcript-policy';
import { bench, benchWithKey, benchWithKeyWithoutNarration, type BenchController } from './pair-iteration-bench';
import type { WipGuardEvaluation } from './pair-iteration-footprint';
import type { WipDecision } from './wip-policy';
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

// The one observable a parked target is recognised by, in the suppressed-outcome record and on the
// board's own row (`issue-master/board-sources.ts`).
export const PARKED_EXIT_CLASS = 'parked';

export const STALE_SUPPRESSION_CAP_EXIT_CLASS = 'stale-suppression-cap';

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
  readonly dependency: DependencyHoldEvaluation;
};

// The two pre-dispatch holds, in the order they cost least. A dependency hold comes first: an
// issue whose declared inputs are not on main yet has nothing to contest a surface with, so holding
// it here keeps it out of the footprint queue entirely.
async function resolveDispatchDecision(
  request: DecisionRequest,
  decision: Extract<ReducerDecision, { kind: 'dispatch' }>
): Promise<DecisionResolution> {
  const held = await holdBehindOpenDependency(request.runtime, request.capture, request.dependency);
  if (held !== undefined) return { kind: 'result', result: held };
  const queued = await queueBehindActiveFootprint(request.controller, request.wip);
  return queued === undefined ? { kind: 'dispatch', decision } : { kind: 'result', result: queued };
}

export async function resolveIterationDecision(request: DecisionRequest): Promise<DecisionResolution> {
  const { runtime, capture, decision, target, controller } = request;
  switch (decision.kind) {
    case 'dispatch':
      return resolveDispatchDecision(request, decision);
    case 'terminal':
      return { kind: 'result', result: await bench(controller, decision.reason, 'terminal') };
    case 'merge-release':
      await emitGateSuppression(runtime, capture, 'merge-release', 'merge-release');
      return { kind: 'result', result: 'idle' };
    case 'operator-gate':
      return { kind: 'result', result: await notifyOperatorGate(runtime, capture, decision) };
    case 'park':
      return { kind: 'result', result: await parkTarget(runtime, capture, decision, controller) };
    case 'refusal':
      return {
        kind: 'result',
        result: await notifyRefusal({ runtime, capture, decision, target, controller })
      };
    case 'derived-record':
      return { kind: 'result', result: await writeDerivedRecord(runtime, capture, decision) };
    case 'stale':
      return { kind: 'result', result: await handleStaleDecision({ runtime, capture, decision, target, controller }) };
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
): Promise<number> {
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
  const cyclePending = wip.decision.wait.kind === 'cycle';
  // A cycle no member can break is an operator's problem, not a queue's: every member waits on a
  // surface another member holds through `D-merge`. Named once here rather than left as an
  // `owned-pending` suppression an operator only finds by reading the dispatch journal.
  if (cyclePending) await notifyFootprintCycle(controller, wip.decision);
  return benchWithKey(controller, {
    reason: renderWipQueueNarration(wip.semanticKey, wip.decision),
    recordReason: cyclePending ? 'cycle-pending' : undefined,
    exitClass: cyclePending ? 'cycle-pending' : 'wip-queued',
    key: controller.stateKey,
    retryable: false,
    wipOwner: wip.decision.owner
  });
}

// Visible, never silent, and never a bench: the pass reports `dependency-held` naming the open
// dependency and answers `idle`, so the driver spends the slot on another lane and re-asks next
// iteration. The dependency's merge releases it — the folder leaves `issues/open/` — with nothing to
// clear by hand.
async function holdBehindOpenDependency(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  dependency: DependencyHoldEvaluation
): Promise<'idle' | undefined> {
  if (dependency.decision.kind !== 'held') return undefined;
  const held = dependency.decision;
  const reason = renderDependencyHoldNarration(held);
  const target = targetKey(capture.target);
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${target}|${DEPENDENCY_HELD_EXIT_CLASS}|${[...held.open].sort().join(',')}`,
    title: `Dependency held: ${runtime.adopted.pair.label}`,
    body: `${held.open.join(', ')} must merge first; declared depends_on ${held.declared.join(', ')}`,
    pair: runtime.adopted.pair.label,
    event: { channel: 'log', kind: 'gate', target: runtime.adopted.pair.label, reason }
  });
  await emitGateSuppression(runtime, capture, DEPENDENCY_HELD_EXIT_CLASS, reason);
  return 'idle';
}

async function notifyFootprintCycle(
  controller: BenchController,
  decision: Extract<WipDecision, { kind: 'queue' }>
): Promise<void> {
  const { runtime } = controller;
  const members = decision.wait.kind === 'cycle' ? decision.wait.members : [];
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${targetKey(runtime.adopted.target)}|footprint-cycle|${[...members].sort().join(',')}`,
    title: `Footprint cycle: ${runtime.adopted.pair.label}`,
    body: `${decision.owner} holds ${decision.clusters.join(', ')}; cycle members ${members.join(', ')}. No member can release first — release a footprint or park one member.`,
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'gate',
      target: runtime.adopted.pair.label,
      reason: `footprint cycle across ${members.join(', ')}`
    }
  });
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

// Park and report (W4). One notification keyed to the block, one bench, and the pair stops asking:
// the target resumes when its state changes — a re-seed or a released block — not when an operator
// answers a question mid-pipeline, because no question is asked.
async function parkTarget(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  decision: Extract<ReducerDecision, { kind: 'park' }>,
  controller: BenchController
): Promise<'stop'> {
  const notificationKey = gateNotificationKey(capture.target, capture.phase, capture.status.next_step, decision.reason);
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${notificationKey}|${decision.blockId}|parked`,
    title: `Parked: ${runtime.adopted.pair.label}`,
    body: truncateCodePoints(decision.reason, BLOCK_NOTIFICATION_MAX_CODEPOINTS),
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'gate',
      target: runtime.adopted.pair.label,
      reason: `parked: ${decision.reason}`
    }
  });
  // A park has no retry by design and was announced above, so its bench is terminal from birth;
  // the retry-unavailable retirement notification is reserved for benches that lose their retry.
  return benchWithKeyWithoutNarration(controller, {
    reason: `parked: ${decision.reason}`,
    exitClass: PARKED_EXIT_CLASS,
    key: controller.stateKey,
    retryable: false,
    retryTerminal: 'retry-unavailable'
  });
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
  return benchWithKey(controller, {
    reason: decision.reason,
    exitClass: 'refusal',
    key: controller.stateKey,
    retryable: false,
    ...(decision.reason === 'stage-join' ? { stageJoin: true as const } : {})
  });
}

async function handleStaleDecision(request: {
  readonly runtime: PairIterationRuntime;
  readonly capture: FreshCapture;
  readonly decision: Extract<ReducerDecision, { kind: 'stale' }>;
  readonly target: string;
  readonly controller: BenchController;
}): Promise<PairIterationResult> {
  const { runtime, capture, decision, target, controller } = request;
  // The existing counter is keyed by target and outcome, and an identity change resets this run.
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
  const count = await emitGateSuppression(runtime, capture, 'stale', decision.reason);
  if (count !== STALE_SUPPRESSION_CAP) return 'idle';
  return benchWithKey(controller, {
    reason: `stale suppression cap reached for ${capture.status.next_step} at count ${count}: ${decision.reason}`,
    exitClass: STALE_SUPPRESSION_CAP_EXIT_CLASS,
    key: controller.stateKey,
    retryable: false
  });
}

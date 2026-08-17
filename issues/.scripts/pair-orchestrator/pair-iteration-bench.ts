import {
  benchCoverageChanged,
  benchResumePolicy,
  emitBenchCoverageDiagnostics,
  emitSuppressedOutcome,
  pendingAction
} from './iteration-context';
import { emitOperationalNarration } from './narration';
import type { BenchRecord, BenchResumeFingerprint, FreshCapture } from './postcondition-policy';
import {
  benchResumeFingerprintForRecord,
  benchResumeFingerprintFromCapture,
  classifyHeadAdvance,
  sameBenchResumeFingerprint,
  shouldResumeBench,
  shouldRetryBench
} from './postcondition-policy';
import type { DriveAction, ReducerDecision } from './reducer-model';
import { changedPathsBetweenHeads, readControlHead } from './session-lock';
import type { WipDecision } from './wip-policy';
import type { PairIterationRuntime } from './pair-iteration-runtime';

export type BenchController = {
  readonly runtime: PairIterationRuntime;
  readonly stateKey: string;
  readonly stateResume: BenchResumeFingerprint;
  readonly nowMs: number;
  readonly capture: FreshCapture;
  coverageBaseline: BenchRecord | undefined;
};

export function createBenchController(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  stateKey: string
): BenchController {
  return {
    runtime,
    stateKey,
    stateResume: benchResumeFingerprintFromCapture(capture),
    nowMs: Date.parse(runtime.effects.now()),
    capture,
    coverageBaseline: runtime.operational.benched.get(runtime.adopted.pair.tabId)
  };
}

type BenchRequest = {
  readonly reason: string;
  readonly exitClass: string;
  readonly key: string;
  readonly retryable: boolean;
  readonly owner?: DriveAction;
  readonly wipOwner?: string;
  readonly blockCap?: true;
  readonly resume?: BenchResumeFingerprint;
};

export async function benchWithKey(controller: BenchController, request: BenchRequest): Promise<'stop'> {
  const { reason, exitClass, key, retryable, owner, wipOwner, blockCap, resume = controller.stateResume } = request;
  const { runtime } = controller;
  const headAtBench = (await readControlHead(runtime.options.execRoot, runtime.effects)).head;
  const prior = runtime.operational.benched.get(runtime.adopted.pair.tabId);
  const nextRecord: BenchRecord = {
    key,
    resume,
    kind: 'state',
    headAtBench,
    retryable,
    benchedAt: controller.nowMs,
    retries: prior !== undefined && prior.key === key ? prior.retries : 0,
    owner,
    wipOwner,
    blockCap
  };
  runtime.operational.benched.set(runtime.adopted.pair.tabId, nextRecord);
  emitBenchNarration(runtime, { reason, owner, wipOwner, retryable });
  if (benchCoverageChanged(controller.coverageBaseline, nextRecord)) {
    await emitBenchCoverageDiagnostics(
      runtime.operational,
      runtime.effects,
      runtime.adopted,
      'bench',
      key,
      benchResumePolicy(nextRecord)
    );
  }
  controller.coverageBaseline = nextRecord;
  await emitSuppressedOutcome(runtime.operational, runtime.effects, {
    adopted: runtime.adopted,
    phase: controller.capture.phase,
    nextStep: controller.capture.status.next_step,
    exitClass,
    reason,
    classification: 'stop'
  });
  return 'stop';
}

function benchNarrationReason(request: {
  reason: string;
  owner: DriveAction | undefined;
  wipOwner: string | undefined;
  retryable: boolean;
}): string {
  if (request.wipOwner !== undefined)
    return `benched (${request.reason}); resumes when ${request.wipOwner} releases its footprint`;
  if (request.owner !== undefined)
    return `benched (${request.reason}); resumes when ${request.owner.id} is no longer pending`;
  return `benched (${request.reason}); resumes when its state changes${request.retryable ? ', after one settled-pane retry,' : ''} or control-root code advances`;
}

function emitBenchNarration(
  runtime: PairIterationRuntime,
  request: { reason: string; owner: DriveAction | undefined; wipOwner: string | undefined; retryable: boolean }
): void {
  emitOperationalNarration(runtime.operational, runtime.effects, runtime.adopted.pair.label, {
    channel: 'log',
    kind: 'bench',
    target: runtime.adopted.pair.label,
    reason: benchNarrationReason(request)
  });
}

export function bench(controller: BenchController, reason: string, exitClass: string): Promise<'stop'> {
  return benchWithKey(controller, { reason, exitClass, key: controller.stateKey, retryable: false });
}

type ResumeOutcome = { kind: 'continue' } | { kind: 'result'; result: 'idle' };

export async function resumeFromBench(
  controller: BenchController,
  capture: FreshCapture,
  decision: ReducerDecision,
  wip: WipDecision
): Promise<ResumeOutcome> {
  const { runtime } = controller;
  const previous = runtime.operational.benched.get(runtime.adopted.pair.tabId);
  if (previous?.wipOwner !== undefined) {
    return resumeQueuedBench(controller, { ...previous, wipOwner: previous.wipOwner }, wip);
  }
  if (previous?.owner !== undefined) {
    return resumeOwnedBench(controller, { ...previous, owner: previous.owner }, decision);
  }
  if (previous !== undefined && !shouldResumeBench(previous, benchResumeFingerprintForRecord(previous, capture))) {
    return resumeUnchangedBench(controller, capture, previous);
  }
  if (previous !== undefined) await resumeAdvancedBench(controller, previous);
  return { kind: 'continue' };
}

// Both externally-owned benches — an action still pending, an issue still holding a footprint —
// resolve the same two ways, so they share the hold and the retirement. Only the release question
// and the resume sentence differ.
async function resumeExternallyOwnedBench(
  controller: BenchController,
  previous: BenchRecord,
  stillHeld: boolean,
  resumeReason: string
): Promise<ResumeOutcome> {
  const { runtime } = controller;
  if (stillHeld) {
    if (previous.key !== controller.stateKey || !sameBenchResumeFingerprint(previous.resume, controller.stateResume)) {
      runtime.operational.benched.set(runtime.adopted.pair.tabId, {
        ...previous,
        key: controller.stateKey,
        resume: controller.stateResume
      });
    }
    await emitSuppressedOutcome(runtime.operational, runtime.effects, {
      adopted: runtime.adopted,
      phase: controller.capture.phase,
      nextStep: controller.capture.status.next_step,
      exitClass: 'owned-pending',
      reason: 'owned-pending',
      classification: 'idle'
    });
    return { kind: 'result', result: 'idle' };
  }
  runtime.operational.benched.delete(runtime.adopted.pair.tabId);
  emitResumeNarration(runtime, resumeReason);
  await emitResumeCoverage(runtime, previous);
  controller.coverageBaseline = undefined;
  return { kind: 'continue' };
}

// A queued pass resumes on the owner's release, never on its own state: the whole point is that
// nothing about this pair changes while it waits. A queue that now names a different owner also
// resumes, so the next pass through re-benches under the owner it actually overlaps.
function resumeQueuedBench(
  controller: BenchController,
  previous: BenchRecord & { wipOwner: string },
  wip: WipDecision
): Promise<ResumeOutcome> {
  return resumeExternallyOwnedBench(
    controller,
    previous,
    wip.kind === 'queue' && wip.owner === previous.wipOwner,
    `${previous.wipOwner} released its footprint; resuming`
  );
}

function resumeOwnedBench(
  controller: BenchController,
  previous: BenchRecord & { owner: DriveAction },
  decision: ReducerDecision
): Promise<ResumeOutcome> {
  return resumeExternallyOwnedBench(
    controller,
    previous,
    pendingAction(decision, previous.owner),
    'benched action retired; resuming'
  );
}

async function resumeUnchangedBench(
  controller: BenchController,
  capture: FreshCapture,
  previous: BenchRecord
): Promise<ResumeOutcome> {
  const { runtime } = controller;
  const controlHead = await readControlHead(runtime.options.execRoot, runtime.effects);
  const changedPaths =
    previous.headAtBench === controlHead.head
      ? []
      : await changedPathsBetweenHeads(controlHead.root, previous.headAtBench, controlHead.head, runtime.effects);
  const decision = classifyHeadAdvance(previous.headAtBench, controlHead.head, changedPaths);
  if (decision === 'reanchor') {
    runtime.operational.benched.set(runtime.adopted.pair.tabId, { ...previous, headAtBench: controlHead.head });
    await emitSuppressedOutcome(runtime.operational, runtime.effects, {
      adopted: runtime.adopted,
      phase: controller.capture.phase,
      nextStep: controller.capture.status.next_step,
      exitClass: 'reanchor',
      reason: 'reanchor',
      classification: 'idle'
    });
    return { kind: 'result', result: 'idle' };
  }
  if (decision === 'reverify') {
    runtime.operational.benched.set(runtime.adopted.pair.tabId, { ...previous, headAtBench: controlHead.head });
    emitResumeNarration(runtime, 'control-root code advanced; re-verifying benched state once');
    return { kind: 'continue' };
  }
  return retrySettledBench(controller, capture, previous);
}

async function retrySettledBench(
  controller: BenchController,
  capture: FreshCapture,
  previous: BenchRecord
): Promise<ResumeOutcome> {
  const { runtime } = controller;
  const panesSettled = (['a', 'b'] as const).every((slot) => {
    const status = capture.pair.slots[slot].status;
    return status === 'idle' || status === 'done';
  });
  if (!shouldRetryBench(previous, benchResumeFingerprintForRecord(previous, capture), controller.nowMs, panesSettled)) {
    await emitSuppressedOutcome(runtime.operational, runtime.effects, {
      adopted: runtime.adopted,
      phase: controller.capture.phase,
      nextStep: controller.capture.status.next_step,
      exitClass: 'retry-declined',
      reason: 'retry-declined',
      classification: 'idle'
    });
    return { kind: 'result', result: 'idle' };
  }
  runtime.operational.benched.set(runtime.adopted.pair.tabId, { ...previous, retries: 1 });
  emitResumeNarration(runtime, 'retrying benched dispatch once (no state change after cooldown; panes settled)');
  return { kind: 'continue' };
}

async function resumeAdvancedBench(controller: BenchController, previous: BenchRecord): Promise<void> {
  const { runtime } = controller;
  runtime.operational.benched.delete(runtime.adopted.pair.tabId);
  await emitResumeCoverage(runtime, previous);
  controller.coverageBaseline = undefined;
  if (previous.kind === 'state') emitResumeNarration(runtime, 'state advanced; resuming from bench');
}

function emitResumeNarration(runtime: PairIterationRuntime, reason: string): void {
  emitOperationalNarration(runtime.operational, runtime.effects, runtime.adopted.pair.label, {
    channel: 'log',
    kind: 'resume',
    target: runtime.adopted.pair.label,
    reason
  });
}

async function emitResumeCoverage(runtime: PairIterationRuntime, previous: BenchRecord): Promise<void> {
  await emitBenchCoverageDiagnostics(
    runtime.operational,
    runtime.effects,
    runtime.adopted,
    'resume',
    previous.key,
    benchResumePolicy(previous)
  );
}

import {
  benchCoverageChanged,
  benchResumePolicy,
  emitBenchCoverageDiagnostics,
  emitSuppressedOutcome,
  pendingAction
} from './iteration-context';
import { notifyOnce } from './adoption-evidence';
import { OWNED_BENCH_REOBSERVE_LIMIT, reobserveOwnedBench } from './bench-owner-reobservation';
import { persistOwnedBenches } from './bench-owner-store';
import { TRANSPORT_REPROBE_LIMIT } from './driver-model';
import { targetKey } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import type {
  BenchActionRef,
  BenchOwnerDelivery,
  BenchRecord,
  BenchResumeFingerprint,
  FreshCapture
} from './postcondition-policy';
import {
  benchResumeFingerprintForRecord,
  benchResumeFingerprintFromCapture,
  benchRetryBudget,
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
  readonly recordReason?: string;
  readonly exitClass: string;
  readonly key: string;
  readonly retryable: boolean;
  readonly owner?: BenchActionRef;
  readonly ownerSessionId?: string;
  readonly ownerDelivery?: BenchOwnerDelivery;
  readonly wipOwner?: string;
  readonly blockCap?: true;
  readonly resume?: BenchResumeFingerprint;
  readonly postconditionActions?: readonly DriveAction[];
  readonly reprobe?: true;
  readonly stageJoin?: true;
  readonly retryTerminal?: BenchRecord['retryTerminal'];
};

type BenchNarrationRequest = Pick<
  BenchRequest,
  'reason' | 'owner' | 'wipOwner' | 'retryable' | 'postconditionActions' | 'reprobe' | 'stageJoin'
>;

export async function benchWithKey(controller: BenchController, request: BenchRequest): Promise<'stop'> {
  return recordBench(controller, request, emitBenchNarration);
}

export function benchWithKeyWithoutNarration(controller: BenchController, request: BenchRequest): Promise<'stop'> {
  return recordBench(controller, request, (): void => undefined);
}

async function recordBench(
  controller: BenchController,
  request: BenchRequest,
  narrate: (runtime: PairIterationRuntime, request: BenchNarrationRequest) => void
): Promise<'stop'> {
  const {
    reason,
    recordReason = reason,
    exitClass,
    key,
    retryable,
    owner,
    ownerSessionId,
    ownerDelivery,
    wipOwner,
    blockCap,
    resume = controller.stateResume,
    postconditionActions,
    reprobe,
    stageJoin,
    retryTerminal
  } = request;
  const { runtime } = controller;
  const headAtBench = (await readControlHead(runtime.options.execRoot, runtime.effects)).head;
  const prior = runtime.operational.benched.get(runtime.adopted.pair.tabId);
  const nextRecord: BenchRecord = {
    key,
    recordReason,
    resume,
    kind: 'state',
    headAtBench,
    retryable,
    benchedAt: controller.nowMs,
    retries: prior !== undefined && prior.key === key ? prior.retries : 0,
    owner,
    ownerSessionId,
    ownerDelivery,
    wipOwner,
    blockCap,
    postconditionActions,
    reprobe,
    stageJoin,
    retryTerminal
  };
  runtime.operational.benched.set(runtime.adopted.pair.tabId, nextRecord);
  await persistOwnedBenches(runtime.options.execRoot, runtime.effects, runtime.operational);
  narrate(runtime, request);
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
    reason: recordReason,
    classification: 'stop'
  });
  return 'stop';
}

function benchNarrationReason(request: BenchNarrationRequest): string {
  if (request.postconditionActions !== undefined)
    return `benched (${request.reason}); resumes when ${request.postconditionActions
      .map((action) => action.id)
      .sort()
      .join(', ')} postcondition surface changes`;
  if (request.reprobe === true)
    return `benched (${request.reason}); re-probes on cooldown up to ${TRANSPORT_REPROBE_LIMIT} times`;
  if (request.wipOwner !== undefined)
    return `benched (${request.reason}); resumes when ${request.wipOwner} releases its footprint`;
  if (request.owner !== undefined)
    return `benched (${request.reason}); resumes when ${request.owner.id} is no longer pending`;
  if (request.stageJoin === true)
    return `benched (${request.reason}); resumes when the stage join completes or its state changes`;
  return `benched (${request.reason}); resumes when its state changes${request.retryable ? ', after one settled-pane retry,' : ''} or control-root code advances`;
}

function emitBenchNarration(runtime: PairIterationRuntime, request: BenchNarrationRequest): void {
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
  if (stageJoinResumeReady(previous, decision)) {
    await resumeCompletedStageJoinBench(controller, previous);
    return { kind: 'continue' };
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
  request: { stillHeld: boolean; heldOutcome: string; resumeReason: string }
): Promise<ResumeOutcome> {
  const { runtime } = controller;
  if (request.stillHeld) {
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
      exitClass: request.heldOutcome,
      reason: request.heldOutcome,
      classification: 'idle'
    });
    return { kind: 'result', result: 'idle' };
  }
  runtime.operational.benched.delete(runtime.adopted.pair.tabId);
  await persistOwnedBenches(runtime.options.execRoot, runtime.effects, runtime.operational);
  emitResumeNarration(runtime, request.resumeReason);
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
  return resumeExternallyOwnedBench(controller, previous, {
    stillHeld: wip.kind === 'queue' && wip.owner === previous.wipOwner,
    // A queue holds under the class it was benched under. Reporting the repeat as `owned-pending`
    // spent the only distinguishing evidence there was: an owned-dispatch hold reports the same
    // class through the same resumePolicy, so a queue that held a lane for hours was legible only
    // as its single `wip-queued` bench record, and a reader who counted classes concluded the
    // queue had released seconds after opening.
    heldOutcome: wip.kind === 'queue' && wip.wait.kind === 'cycle' ? 'cycle-pending' : 'wip-queued',
    resumeReason: `${previous.wipOwner} released its footprint; resuming`
  });
}

async function resumeOwnedBench(
  controller: BenchController,
  previous: BenchRecord & { owner: BenchActionRef },
  decision: ReducerDecision
): Promise<ResumeOutcome> {
  // A slot whose current session no longer matches the dispatched one can never complete the owner
  // action, so pendingAction would hold this bench forever: release and re-dispatch to the live session.
  const pane = controller.capture.pair.slots[previous.owner.slot];
  const ownerSessionLive = previous.ownerSessionId === undefined || previous.ownerSessionId === pane.sessionId;
  if (!ownerSessionLive || !pendingAction(decision, previous.owner)) {
    return resumeExternallyOwnedBench(controller, previous, {
      stillHeld: false,
      heldOutcome: 'owned-pending',
      resumeReason: ownerSessionLive
        ? 'benched action retired; resuming'
        : `${previous.owner.id} owner session replaced; resuming`
    });
  }
  // Still pending in a live session says nothing about whether the dispatched pass is running: a
  // pass that ended without recording leaves exactly this state, and the host survives its own dead
  // pass, so the hold would never end. Re-observing the dispatch's own end is what separates them.
  const reobserved = await reobserveOwnedBench(controller.runtime, previous, pane);
  return resumeExternallyOwnedBench(controller, reobserved.record, {
    // `abandoned` releases for the opposite reason `ended` does: not because the pass was seen to
    // finish, but because the target recorded no verification across the whole budget while its end
    // stayed unobservable. That is evidence the dispatch is not running, which is the one thing that
    // makes re-dispatching safe.
    stillHeld: reobserved.verdict !== 'ended' && reobserved.verdict !== 'abandoned',
    // A spent budget takes no further reading, so this hold can only end by hand. Reporting it as
    // ordinary `owned-pending` is what let it repeat unbounded without ever escalating.
    heldOutcome: reobserved.verdict === 'exhausted' ? 'owned-unresolved' : 'owned-pending',
    resumeReason:
      reobserved.verdict === 'abandoned'
        ? `${previous.owner.id} recorded no verification across ${OWNED_BENCH_REOBSERVE_LIMIT} readings; resuming`
        : `${previous.owner.id} ended without recording; resuming`
  });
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
  // A block-cap hold waits on an operator release, never on retries or its own state. It journals
  // its suppression on every pass so the repeat count climbs past the liveness suppression limit
  // and the freeze classifies 'failing' instead of reading as an idle board forever.
  if (previous.blockCap === true) {
    await emitSuppressedOutcome(runtime.operational, runtime.effects, {
      adopted: runtime.adopted,
      phase: controller.capture.phase,
      nextStep: controller.capture.status.next_step,
      exitClass: 'block-cap',
      reason: 'block-cap-hold',
      classification: 'idle'
    });
    return { kind: 'result', result: 'idle' };
  }
  if (previous.retryTerminal !== undefined) return { kind: 'result', result: 'idle' };
  const panesSettled = (['a', 'b'] as const).every((slot) => {
    const status = capture.pair.slots[slot].status;
    return status === 'idle' || status === 'done';
  });
  const decision = shouldRetryBench(
    previous,
    benchResumeFingerprintForRecord(previous, capture),
    controller.nowMs,
    panesSettled
  );
  if (decision === 'retry') {
    const retries = previous.retries + 1;
    // The cooldown restarts from this probe, so a re-probing transport bench spends one attempt per
    // cooldown at whatever sweep or wake the reconciler next runs — never a timer of its own.
    runtime.operational.benched.set(runtime.adopted.pair.tabId, {
      ...previous,
      retries,
      benchedAt: controller.nowMs
    });
    emitResumeNarration(
      runtime,
      previous.reprobe === true
        ? `re-probing benched transport ${retries}/${benchRetryBudget(previous)} (cooldown elapsed; panes settled)`
        : 'retrying benched dispatch once (no state change after cooldown; panes settled)'
    );
    return { kind: 'continue' };
  }
  if (decision === 'budget-spent') {
    const completed = await completeStagedDelivery(controller, capture);
    if (completed !== undefined) return completed;
    return exhaustBenchRetry(controller, previous);
  }
  if (decision === 'never-retryable') return terminalizeUnavailableRetry(controller, previous);
  return { kind: 'result', result: 'idle' };
}

async function exhaustBenchRetry(controller: BenchController, previous: BenchRecord): Promise<ResumeOutcome> {
  const { runtime } = controller;
  runtime.operational.benched.set(runtime.adopted.pair.tabId, { ...previous, retryTerminal: 'retry-exhausted' });
  await emitRetryTerminalOutcome(controller, 'retry-exhausted');
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${targetKey(runtime.adopted.target)}|retry-exhausted|${previous.key}`,
    title: `Pair retry exhausted: ${runtime.adopted.pair.label}`,
    body: `${previous.recordReason}; retry count ${previous.retries}; resumes when the state fingerprint changes or control-root code advances`,
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'bench',
      target: runtime.adopted.pair.label,
      reason: `retry exhausted for ${previous.recordReason}`
    }
  });
  return { kind: 'result', result: 'idle' };
}

async function terminalizeUnavailableRetry(controller: BenchController, previous: BenchRecord): Promise<ResumeOutcome> {
  const { runtime } = controller;
  runtime.operational.benched.set(runtime.adopted.pair.tabId, {
    ...previous,
    retryTerminal: 'retry-unavailable'
  });
  await emitRetryTerminalOutcome(controller, 'retry-unavailable');
  await notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${targetKey(runtime.adopted.target)}|retry-unavailable|${previous.key}`,
    title: `Pair retry unavailable: ${runtime.adopted.pair.label}`,
    body: `${previous.recordReason}; no auto-recovery applies; resumes when the state fingerprint changes or control-root code advances`,
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'bench',
      target: runtime.adopted.pair.label,
      reason: `retry unavailable for ${previous.recordReason}`
    }
  });
  return { kind: 'result', result: 'idle' };
}

async function emitRetryTerminalOutcome(
  controller: BenchController,
  terminal: NonNullable<BenchRecord['retryTerminal']>
): Promise<void> {
  const { runtime } = controller;
  await emitSuppressedOutcome(runtime.operational, runtime.effects, {
    adopted: runtime.adopted,
    phase: controller.capture.phase,
    nextStep: controller.capture.status.next_step,
    exitClass: terminal,
    reason: terminal,
    classification: 'idle'
  });
}

// A delivery whose transport failed after the composer accepted the text leaves the driver's own
// prompt staged and unsubmitted. That pane never starts a turn, so the pair's state never changes,
// the one settled-pane retry is spent, and every later pass declines the retry — the pair holds
// until an operator submits the staged text by hand. Submitting the driver's own staged text is
// the only exit that needs no operator, and it runs only on the connector's own claim evidence.
async function completeStagedDelivery(
  controller: BenchController,
  capture: FreshCapture
): Promise<ResumeOutcome | undefined> {
  const { runtime } = controller;
  for (const slot of ['a', 'b'] as const) {
    const completion = await runtime.connector.completeStagedDelivery(capture.pair.slots[slot]);
    if (completion.kind !== 'submitted') continue;
    runtime.operational.benched.delete(runtime.adopted.pair.tabId);
    emitResumeNarration(
      runtime,
      `submitted staged ${completion.action} text on slot ${slot} (${completion.promptHead}); delivery completed after transport failure`
    );
    await emitSuppressedOutcome(runtime.operational, runtime.effects, {
      adopted: runtime.adopted,
      phase: controller.capture.phase,
      nextStep: controller.capture.status.next_step,
      exitClass: 'staged-delivery-completed',
      reason: 'staged-delivery-completed',
      classification: 'idle'
    });
    return { kind: 'result', result: 'idle' };
  }
  return undefined;
}

// A stage-join bench waits on records other passes write, which may never touch the bench
// fingerprint. The fresh reducer decision is already in hand at resume, so the join is re-checked
// directly: any decision that is no longer a stage-join refusal resumes the pair.
function stageJoinResumeReady(previous: BenchRecord | undefined, decision: ReducerDecision): previous is BenchRecord {
  return previous?.stageJoin === true && !(decision.kind === 'refusal' && decision.reason === 'stage-join');
}

async function resumeCompletedStageJoinBench(controller: BenchController, previous: BenchRecord): Promise<void> {
  const { runtime } = controller;
  runtime.operational.benched.delete(runtime.adopted.pair.tabId);
  await emitResumeCoverage(runtime, previous);
  controller.coverageBaseline = undefined;
  emitResumeNarration(runtime, 'stage join no longer refuses; resuming from bench');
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

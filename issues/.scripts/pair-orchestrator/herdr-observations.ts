import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import type { AgentStatus } from './command-boundaries';
import type { PaneNarrationContext } from './connector-contract';
import { CommandAbortedError } from './diagnostics-boundaries';
import { WATCH_POLL_MS } from './driver-model';
import { emitOperationalNarration } from './narration';
import {
  abortableSleep,
  command,
  confirmSnapshotSettled,
  deliveryTranscript,
  type HerdrRuntimeContext,
  observeTranscriptStart,
  paneStatus,
  settleWait,
  snapshot
} from './herdr-runtime-context';
import type { StartedDelivery } from './postcondition-policy';
import type { TranscriptMatchResult } from './prompt-templates';
import { compactionHoldNarration, SETTLE_WINDOWS, trueStallNarration } from './settle-policy';
import { matchTranscriptAssistantTurn, transcriptCompactionPending } from './transcript-policy';

type ObservationRequest = {
  readonly signal?: AbortSignal;
  readonly narration?: PaneNarrationContext;
};

async function observeTranscriptEnd(
  context: HerdrRuntimeContext,
  started: StartedDelivery
): Promise<TranscriptMatchResult<{ sourcePath: string; assistantLine: number }>> {
  if (started.startEvidence.kind !== 'transcript-turn') return { kind: 'no-match' };
  const transcript = await deliveryTranscript(context, started.submission.pane);
  return matchTranscriptAssistantTurn(
    started.submission.pane.runtime,
    transcript,
    started.submission.pane.sessionId,
    started.startEvidence.turn
  );
}

export async function observeStart(
  context: HerdrRuntimeContext,
  pending: DeliveredPendingStart,
  request: ObservationRequest
): Promise<StartObservation> {
  try {
    return await observeStartUntilExpired(context, pending, request);
  } catch (error) {
    if (error instanceof CommandAbortedError) return { kind: 'detached', pending };
    throw error;
  }
}

async function observeStartUntilExpired(
  context: HerdrRuntimeContext,
  pending: DeliveredPendingStart,
  request: ObservationRequest
): Promise<StartObservation> {
  let remainingMs = context.startObservationTimeoutMs;
  for (;;) {
    const current = await snapshot(context, request.signal, request.narration);
    if (paneStatus(current, pending.submission.pane.paneId) === 'working') {
      return {
        kind: 'started',
        started: { kind: 'started', submission: pending.submission, startEvidence: { kind: 'pane-working' } }
      };
    }
    const transcriptMatch = await observeTranscriptStart(context, pending.submission);
    if (transcriptMatch.kind === 'matched') {
      return {
        kind: 'started',
        started: {
          kind: 'started',
          submission: pending.submission,
          startEvidence: { kind: 'transcript-turn', turn: transcriptMatch.value }
        }
      };
    }
    if (remainingMs === 0) return { kind: 'expired', pending };
    const delay = Math.min(WATCH_POLL_MS, remainingMs);
    await abortableSleep(
      context,
      delay,
      command(context, ['agent', 'wait', pending.submission.pane.paneId, '--until', 'working'], delay, request.signal)
    );
    remainingMs = Math.max(0, remainingMs - delay);
  }
}

function endedAfterWorking(started: StartedDelivery, settledStatus: AgentStatus): EndObservation {
  return {
    kind: 'ended',
    ended: { started, settledStatus, endEvidence: { kind: 'working-settled' } }
  };
}

async function compactionPending(context: HerdrRuntimeContext, started: StartedDelivery): Promise<boolean> {
  const pane = started.submission.pane;
  return transcriptCompactionPending({
    runtime: pane.runtime,
    sessionId: pane.sessionId,
    source: await deliveryTranscript(context, pane)
  });
}

function narrate(
  context: HerdrRuntimeContext,
  request: ObservationRequest,
  event: ReturnType<typeof compactionHoldNarration>
): void {
  emitOperationalNarration(context.operational, context.effects, request.narration?.pair ?? 'watch', event);
}

async function settleOnce(
  context: HerdrRuntimeContext,
  started: StartedDelivery,
  request: ObservationRequest
): Promise<AgentStatus> {
  return await settleWait(context, {
    paneId: started.submission.pane.paneId,
    timeoutMs: SETTLE_WINDOWS['long-tool-run'].timeoutMs,
    signal: request.signal,
    narration: request.narration
  });
}

// The compaction hold costs exactly one further settle wait. That wait already extends for as long
// as the pane keeps reporting `working`, so the model resuming after its summary is waited out
// inside it; a boundary still unanswered afterwards is a pane with no completion evidence at all,
// which is the true-stall outcome rather than a completion this function may claim.
async function settleWorking(
  context: HerdrRuntimeContext,
  started: StartedDelivery,
  request: ObservationRequest
): Promise<EndObservation> {
  const status = await settleOnce(context, started, request);
  if (!(await compactionPending(context, started))) return endedAfterWorking(started, status);
  const paneId = started.submission.pane.paneId;
  narrate(context, request, compactionHoldNarration({ paneId, target: request.narration?.target ?? paneId }));
  const afterCompaction = await settleOnce(context, started, request);
  if (!(await compactionPending(context, started))) return endedAfterWorking(started, afterCompaction);
  narrate(
    context,
    request,
    trueStallNarration({ paneId, status: afterCompaction, target: request.narration?.target ?? paneId })
  );
  return { kind: 'unobserved', started, settledStatus: afterCompaction };
}

async function observeDurableOutcome(
  context: HerdrRuntimeContext,
  started: StartedDelivery,
  request: ObservationRequest
): Promise<EndObservation> {
  const paneId = started.submission.pane.paneId;
  const current = await snapshot(context, request.signal, request.narration);
  const confirmed = await confirmSnapshotSettled(
    context,
    { paneId, signal: request.signal, narration: request.narration },
    paneStatus(current, paneId)
  );
  if (confirmed.kind === 'working') return settleWorking(context, started, request);
  if (started.startEvidence.kind !== 'durable-outcome') throw new Error('Expected durable outcome start evidence');
  return {
    kind: 'ended',
    ended: {
      started,
      settledStatus: confirmed.status,
      endEvidence: { kind: 'durable-outcome-settled', reason: started.startEvidence.reason }
    }
  };
}

async function observeTranscriptCompletion(
  context: HerdrRuntimeContext,
  started: StartedDelivery,
  request: ObservationRequest,
  status: AgentStatus
): Promise<EndObservation | undefined> {
  const transcriptMatch = await observeTranscriptEnd(context, started);
  if (transcriptMatch.kind !== 'matched') return undefined;
  const paneId = started.submission.pane.paneId;
  const confirmed = await confirmSnapshotSettled(
    context,
    { paneId, signal: request.signal, narration: request.narration },
    status
  );
  if (confirmed.kind !== 'working' && (await compactionPending(context, started))) {
    narrate(context, request, compactionHoldNarration({ paneId, target: request.narration?.target ?? paneId }));
    return undefined;
  }
  return confirmed.kind === 'working'
    ? undefined
    : {
        kind: 'ended',
        ended: {
          started,
          settledStatus: confirmed.status,
          endEvidence: { kind: 'transcript-turn-settled', sourcePath: transcriptMatch.value.sourcePath }
        }
      };
}

async function observeExpiredEnd(
  context: HerdrRuntimeContext,
  started: StartedDelivery,
  request: ObservationRequest,
  status: AgentStatus
): Promise<EndObservation> {
  const paneId = started.submission.pane.paneId;
  const confirmed = await confirmSnapshotSettled(
    context,
    { paneId, signal: request.signal, narration: request.narration },
    status
  );
  if (confirmed.kind === 'working') return settleWorking(context, started, request);
  if (await compactionPending(context, started)) {
    narrate(context, request, compactionHoldNarration({ paneId, target: request.narration?.target ?? paneId }));
    return settleWorking(context, started, request);
  }
  narrate(
    context,
    request,
    trueStallNarration({ paneId, status: confirmed.status, target: request.narration?.target ?? paneId })
  );
  return { kind: 'unobserved', started, settledStatus: confirmed.status };
}

async function observeTranscriptEndUntilExpired(
  context: HerdrRuntimeContext,
  started: StartedDelivery,
  request: ObservationRequest
): Promise<EndObservation> {
  let remainingMs = SETTLE_WINDOWS['true-stall'].timeoutMs;
  for (;;) {
    const paneId = started.submission.pane.paneId;
    const current = await snapshot(context, request.signal, request.narration);
    const status = paneStatus(current, paneId);
    if (status === 'working') return settleWorking(context, started, request);
    const transcriptCompletion = await observeTranscriptCompletion(context, started, request, status);
    if (transcriptCompletion !== undefined) return transcriptCompletion;
    if (remainingMs === 0) return observeExpiredEnd(context, started, request, status);
    const delay = Math.min(WATCH_POLL_MS, remainingMs);
    await abortableSleep(
      context,
      delay,
      command(context, ['agent', 'wait', paneId, '--until', 'idle'], delay, request.signal)
    );
    remainingMs = Math.max(0, remainingMs - delay);
  }
}

export async function observeEnd(
  context: HerdrRuntimeContext,
  started: StartedDelivery,
  request: ObservationRequest
): Promise<EndObservation> {
  try {
    if (started.startEvidence.kind === 'pane-working') return await settleWorking(context, started, request);
    if (started.startEvidence.kind === 'durable-outcome') return await observeDurableOutcome(context, started, request);
    return await observeTranscriptEndUntilExpired(context, started, request);
  } catch (error) {
    if (error instanceof CommandAbortedError) return { kind: 'detached', started };
    throw error;
  }
}

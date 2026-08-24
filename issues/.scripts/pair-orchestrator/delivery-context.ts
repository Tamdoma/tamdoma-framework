#!/usr/bin/env bun

import { queuePairFileOperation, readPairFile, transcriptEvidence } from './adoption-evidence';
import type { TranscriptEvidence, UndeliveredDelivery } from './adoption-lock-policy';
import { renderPairFile } from './adoption-lock-policy';
import type { SessionSnapshot } from './command-boundaries';
import { BoundaryParseError, refuse } from './command-boundaries';
import type { HerdrConnector, HostEffects, InFlightDescriptor, OperationalState } from './connector-contract';
import { composerBody, stripFaintGhostText } from './connector-contract';
import { normalizePendingPayload } from './delivery-contract';
import { CommandAbortedError } from './diagnostics-boundaries';
import type { Slot } from './driver-model';
import { CLEAR_ACKNOWLEDGEMENT_TIMEOUT_MS, RETRY_BACKOFF_MS } from './driver-model';
import { SETTLE_WINDOWS } from './settle-policy';
import type { DispatchContext, InFlightEndpoint } from './iteration-context';
import { descriptorEndpoint, inFlightKey, renderInFlightEndpoint } from './iteration-context';
import { acceptClearedSlotSession } from './lifecycle-boundary-model';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import type { AdoptedPair, StartedDelivery } from './postcondition-policy';
import { pairRecordSessionId } from './postcondition-policy';
import type { DriveAction } from './reducer-model';
import { isRecoveryDriveAction } from './reducer-model';
import type { PostconditionDecision } from './transcript-policy';

export type DispatchAttemptResult =
  | { kind: 'decision'; decision: PostconditionDecision }
  | { kind: 'cancelled'; reason: string }
  | { kind: 'clear-unacknowledged' }
  | { kind: 'undelivered'; delivery: UndeliveredDelivery; adopted: AdoptedPair }
  // `started` is the delivery whose end went unobserved, held so the bench that owns it can
  // re-observe that same end later. It is `undefined` for the clear path alone, where the clear was
  // submitted and its successor session never seen, so no start was ever evidenced.
  | { kind: 'end-unobserved'; started: StartedDelivery | undefined }
  | { kind: 'detached' };

export type DispatchActionResult = DispatchAttemptResult | { kind: 'undelivered-final'; action: DriveAction };

export interface DispatchAttemptRequest {
  adopted: AdoptedPair;
  action: DriveAction;
  context: DispatchContext;
  ownedKeys: Set<string>;
  attempt: 1 | 2;
}

export interface DispatchActionRequest {
  adopted: AdoptedPair;
  action: DriveAction;
  context: DispatchContext;
  ownedKeys: Set<string>;
}

export function inFlightEndpoint(slot: Slot, pane: PairPane): InFlightEndpoint {
  return { tabId: pane.tabId, slot, paneId: pane.paneId, sessionId: pane.sessionId };
}

export function setInFlightDescriptor(operational: OperationalState, descriptor: InFlightDescriptor): void {
  operational.inFlight.set(descriptor.key, descriptor);
}

export function reconcileStaleInFlightDescriptors(
  operational: OperationalState,
  effects: Pick<HostEffects, 'warn'>,
  endpoint: InFlightEndpoint
): boolean {
  let exactMatch = false;
  const endpointKey = inFlightKey(endpoint);
  for (const descriptor of [...operational.inFlight.values()]) {
    if (descriptor.tabId !== endpoint.tabId || descriptor.slot !== endpoint.slot) continue;
    const existingEndpoint = descriptorEndpoint(descriptor);
    if (descriptor.key === endpointKey) {
      exactMatch = true;
      continue;
    }
    operational.inFlight.delete(descriptor.key);
    effects.warn(
      JSON.stringify({
        event: 'pair-orchestrator-stale-delivery',
        label: descriptor.label,
        deliveryId: descriptor.deliveryId,
        tabId: descriptor.tabId,
        slot: descriptor.slot,
        paneId: descriptor.paneId,
        sessionId: descriptor.sessionId,
        action: descriptor.actionId,
        ...(descriptor.blockId === undefined ? {} : { blockId: descriptor.blockId }),
        promptHead: descriptor.promptHead,
        phase: descriptor.phase,
        attempt: descriptor.attempt,
        submittedAt: descriptor.submittedAt,
        oldEndpoint: renderInFlightEndpoint(existingEndpoint),
        newEndpoint: renderInFlightEndpoint(endpoint)
      })
    );
  }
  return exactMatch;
}

export function deliveryActionIdentity(action: DriveAction): string {
  return isRecoveryDriveAction(action) ? `${action.id}|${action.blockId}` : action.id;
}

export async function readPaneTranscriptEvidence(
  pane: PairPane,
  effects: Pick<HostEffects, 'findTranscript'>
): Promise<TranscriptEvidence> {
  try {
    const source = await effects.findTranscript(pane.runtime, pane.sessionId);
    return transcriptEvidence(pane.runtime, source, pane.sessionId, true);
  } catch (error) {
    if (error instanceof BoundaryParseError)
      refuse('context-boundary', error.message, { slot: pane.slot, sessionId: pane.sessionId });
    throw error;
  }
}

export function contextUsageForPane(
  pair: DiscoveredPair,
  slot: Slot,
  effects: HostEffects
): Promise<TranscriptEvidence> {
  return Promise.resolve().then(() => {
    return readPaneTranscriptEvidence(pair.slots[slot], effects);
  });
}

export interface ClearSlotSessionRequest {
  clearCommand: string;
  connector: Pick<HerdrConnector, 'observeEnd' | 'observeStart' | 'readPane' | 'snapshot' | 'submitPrompt'>;
  onPendingStart?: (promptHead: string) => void;
  onStarted?: (promptHead: string) => void;
  operational: OperationalState;
  pair: DiscoveredPair;
  slot: Slot;
  signal?: AbortSignal;
  narration?: { pair: string; slot: Slot | null; target: string; action: string };
  sleep?: (ms: number) => Promise<void>;
}

export type ClearSlotSessionResult =
  | { kind: 'blocked' }
  | { kind: 'cleared'; pair: DiscoveredPair }
  | { kind: 'detached' }
  | { kind: 'expired' }
  | { kind: 'unacknowledged' }
  | { kind: 'unobserved' };

// pi's registered agent_status is always idle (its registry state is transcript-blind), so the
// status-based settle gate cannot see a working pi turn. The pane render is the authoritative
// working signal for pi: a spinner or interrupt hint means a live turn that a clear or prompt
// would destroy.
// A compacting pane is occupied on the same terms. pi refuses the submit outright — `Cannot submit
// a prompt while compaction is in progress` — and keeps the prompt queued as steering, so reading
// that pane as quiet expires the start window against a submission the host still holds and will
// run. Only the spinner line is matched: it is transient statusline text that leaves the visible
// read once the state moves on, while the refusal line persists in scrollback and would report a
// settled pane as occupied long after compaction ended. The suffix varies across pi builds
// (`(esc to cancel)` and `(escape to cancel)` are both observed), so the stable prefix is the match.
const PI_RENDER_WORKING_PATTERN = /Working\.\.\.|esc to interrupt|Compacting context/;

export function piRenderWorking(rendered: string): boolean {
  return PI_RENDER_WORKING_PATTERN.test(rendered);
}

// What a single pane render says about a submitted reset-context command. The composer is the
// only acknowledgement evidence the host exposes for an in-place pi reset: pi keeps its session
// id and file, reports no working turn, and emits no extension event or transcript boundary the
// driver can read, so a fresh-context marker is not observable here. An empty composer over a
// non-working render is therefore the acceptance evidence; the command still sitting in the
// composer is the driver's own unacknowledged submission; anything else is foreign input.
export type ClearAcknowledgement = { kind: 'accepted' } | { kind: 'pending' } | { kind: 'foreign'; body: string };

export function classifyClearAcknowledgement(rendered: string, clearCommand: string): ClearAcknowledgement {
  if (piRenderWorking(rendered)) return { kind: 'pending' };
  const body = composerBody(stripFaintGhostText(rendered));
  if (body === undefined) return { kind: 'pending' };
  if (body.length === 0) return { kind: 'accepted' };
  return normalizePendingPayload(body) === normalizePendingPayload(clearCommand)
    ? { kind: 'pending' }
    : { kind: 'foreign', body };
}

// The acknowledgement wait for an in-place pi reset. Nothing about the submission proves the
// command ran: the session id is unchanged by design, so returning `cleared` at submission
// would let the next delivery race a composer that still holds the clear. The driver keeps its
// staged-clear claim for as long as its own text is what occupies the composer, so a later
// attempt reclaims that text instead of refusing it as foreign operator input.
async function acknowledgeInPlaceClear(
  request: ClearSlotSessionRequest,
  pane: PairPane
): Promise<ClearSlotSessionResult> {
  const key = pane.paneId;
  request.operational.stagedClears.set(key, normalizePendingPayload(request.clearCommand));
  let remainingMs: number = CLEAR_ACKNOWLEDGEMENT_TIMEOUT_MS;
  for (;;) {
    const acknowledgement = classifyClearAcknowledgement(
      await request.connector.readPane(pane.paneId),
      request.clearCommand
    );
    if (acknowledgement.kind === 'accepted') {
      request.operational.stagedClears.delete(key);
      return { kind: 'cleared', pair: request.pair };
    }
    if (acknowledgement.kind === 'foreign') {
      request.operational.stagedClears.delete(key);
      return { kind: 'unacknowledged' };
    }
    if (remainingMs === 0) return { kind: 'unacknowledged' };
    const delay = Math.min(RETRY_BACKOFF_MS, remainingMs);
    await request.sleep?.(delay);
    remainingMs = Math.max(0, remainingMs - delay);
  }
}

function clearObservation(request: {
  pair: DiscoveredPair;
  slot: Slot;
  pane: PairPane;
  snapshot: SessionSnapshot;
  remainingMs: number;
}): ClearSlotSessionResult | undefined {
  const agent = request.snapshot.agents.find((entry) => entry.paneId === request.pane.paneId);
  if (agent?.status === 'blocked') return { kind: 'blocked' };
  const sessionAdopted =
    agent !== undefined && agent.sessionId !== request.pane.sessionId && agent.status !== 'working';
  return sessionAdopted || request.remainingMs === 0
    ? {
        kind: 'cleared',
        pair: acceptClearedSlotSession(request.pair, request.slot, request.snapshot)
      }
    : undefined;
}

// A clear never produces a working turn or an old-session transcript record (Claude logs the
// command into the successor session's file), so the observable postcondition is the pane
// adopting a new session id in the Herdr snapshot — the same evidence acceptClearedSlotSession
// records. Runtime session adoption may lag the clear, so a still-old session after the
// observation window is accepted as-is and left for the next adoption pass to reconcile.
async function acknowledgeSuccessorSession(
  request: ClearSlotSessionRequest,
  pane: PairPane,
  onObserved: () => void
): Promise<ClearSlotSessionResult> {
  let remainingMs: number = SETTLE_WINDOWS['delivery-acknowledgement'].timeoutMs;
  for (;;) {
    const current = await request.connector.snapshot(request.signal, request.narration);
    const observation = clearObservation({
      pair: request.pair,
      slot: request.slot,
      pane,
      snapshot: current,
      remainingMs
    });
    if (observation !== undefined) {
      onObserved();
      return observation;
    }
    const delay = Math.min(RETRY_BACKOFF_MS, remainingMs);
    await request.sleep?.(delay);
    remainingMs = Math.max(0, remainingMs - delay);
  }
}

export async function clearSlotSession(request: ClearSlotSessionRequest): Promise<ClearSlotSessionResult> {
  const pane = request.pair.slots[request.slot];
  const pending = await request.connector.submitPrompt(pane, request.clearCommand, {
    signal: request.signal,
    narration: request.narration,
    expectation: 'clear'
  });
  request.onPendingStart?.(pending.submission.promptHead);
  // pi /clear resets context in place: the session file and id survive the clear, so there is no
  // successor session to adopt. Snapshot-derived adoption is never consulted for pi — a stale
  // registry entry must not replace the live id — and acceptance is proved against the composer.
  const onObserved = (): void => request.onStarted?.(pending.submission.promptHead);
  try {
    if (pane.runtime !== 'pi') return await acknowledgeSuccessorSession(request, pane, onObserved);
    const acknowledged = await acknowledgeInPlaceClear(request, pane);
    if (acknowledged.kind === 'cleared') onObserved();
    return acknowledged;
  } catch (error) {
    if (error instanceof CommandAbortedError) return { kind: 'detached' };
    throw error;
  }
}

export function consumeBootstrapContextSkip(
  adopted: AdoptedPair,
  slot: Slot,
  effects: HostEffects,
  operational: OperationalState
): Promise<'consumed' | 'already-consumed'> {
  return Promise.resolve().then(() => {
    return queuePairFileOperation(adopted.pairPath, operational, async (): Promise<'consumed' | 'already-consumed'> => {
      const pairFile = await readPairFile(adopted.pairPath, effects);
      const record = pairFile[slot];
      const pane = adopted.pair.slots[slot];
      if (record === undefined || pairRecordSessionId(record) !== pane.sessionId) {
        refuse('context-boundary', `Bootstrap pair record does not match session ${pane.sessionId}`, { slot });
      }
      if ('model' in record) {
        await effects.writeTextAtomic(
          adopted.pairPath,
          renderPairFile({
            ...pairFile,
            [slot]: {
              runtime: record.runtime,
              tab_id: record.tab_id,
              workspace_id: record.workspace_id,
              pane_id: record.pane_id,
              session_id: record.session_id,
              bootstrap_pending: true,
              context_skip_consumed: true,
              role: record.role,
              ...(record.released === true ? { released: true as const } : {})
            }
          })
        );
        return 'consumed';
      }
      if (record.context_skip_consumed === true) return 'already-consumed';
      await effects.writeTextAtomic(
        adopted.pairPath,
        renderPairFile({
          ...pairFile,
          [slot]: { ...record, context_skip_consumed: true }
        })
      );
      return 'consumed';
    });
  });
}

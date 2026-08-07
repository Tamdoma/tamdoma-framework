#!/usr/bin/env bun

import { queuePairFileOperation, readPairFile, transcriptEvidence } from './adoption-evidence';
import type { TranscriptEvidence, UndeliveredDelivery } from './adoption-lock-policy';
import { renderPairFile } from './adoption-lock-policy';
import type { SessionSnapshot } from './command-boundaries';
import { BoundaryParseError, refuse } from './command-boundaries';
import type { HerdrConnector, HostEffects, InFlightDescriptor, OperationalState } from './connector-contract';
import { CommandAbortedError } from './diagnostics-boundaries';
import type { Slot } from './driver-model';
import { START_OBSERVATION_TIMEOUT_MS, WATCH_POLL_MS } from './driver-model';
import type { DispatchContext, InFlightEndpoint } from './iteration-context';
import { descriptorEndpoint, inFlightKey, renderInFlightEndpoint } from './iteration-context';
import { acceptClearedSlotSession } from './lifecycle-boundary-model';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import type { AdoptedPair } from './postcondition-policy';
import { pairRecordSessionId } from './postcondition-policy';
import type { DriveAction } from './reducer-model';
import { isRecoveryDriveAction } from './reducer-model';
import type { PostconditionDecision } from './transcript-policy';

export type DispatchAttemptResult =
  | { kind: 'decision'; decision: PostconditionDecision }
  | { kind: 'cancelled' }
  | { kind: 'undelivered'; delivery: UndeliveredDelivery; adopted: AdoptedPair }
  | { kind: 'end-unobserved' }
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
  connector: Pick<HerdrConnector, 'observeEnd' | 'observeStart' | 'snapshot' | 'submitPrompt'>;
  onPendingStart?: (promptHead: string) => void;
  onStarted?: (promptHead: string) => void;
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
  | { kind: 'unobserved' };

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

export async function clearSlotSession(request: ClearSlotSessionRequest): Promise<ClearSlotSessionResult> {
  const pane = request.pair.slots[request.slot];
  const pending = await request.connector.submitPrompt(
    pane,
    request.clearCommand,
    request.signal,
    request.narration,
    'clear'
  );
  request.onPendingStart?.(pending.submission.promptHead);
  // pi /clear resets context in place: the session file and id survive the clear, so there is
  // no successor session to adopt and no snapshot observation to wait for. Snapshot-derived
  // adoption is never consulted for pi — a stale registry entry must not replace the live id.
  if (pane.runtime === 'pi') {
    request.onStarted?.(pending.submission.promptHead);
    return { kind: 'cleared', pair: request.pair };
  }
  // A clear never produces a working turn or an old-session transcript record (Claude logs the
  // command into the successor session's file), so the observable postcondition is the pane
  // adopting a new session id in the Herdr snapshot — the same evidence acceptClearedSlotSession
  // records. Runtime session adoption may lag the clear, so a still-old session after the
  // observation window is accepted as-is and left for the next adoption pass to reconcile.
  let remainingMs: number = START_OBSERVATION_TIMEOUT_MS;
  try {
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
        request.onStarted?.(pending.submission.promptHead);
        return observation;
      }
      const delay = Math.min(WATCH_POLL_MS, remainingMs);
      await request.sleep?.(delay);
      remainingMs = Math.max(0, remainingMs - delay);
    }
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

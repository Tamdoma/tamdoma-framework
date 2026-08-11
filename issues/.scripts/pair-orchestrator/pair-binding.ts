#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { readPairFile, transcriptEvidence } from './adoption-evidence';
import type { LockOwner } from './adoption-lock-policy';
import { parseLockOwner, sessionLockIdentity } from './adoption-lock-policy';
import type { PaneLayoutObservation, PaneListEntry, SessionSnapshot } from './command-boundaries';
import { BoundaryParseError, refuse } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { targetLabel } from './diagnostics-rendering';
import type { RuntimeKind } from './driver-model';
import { SETTLE_DEBOUNCE_MS } from './driver-model';
import { createHerdrConnector } from './herdr-connector';
import { targetKey } from './lifecycle-boundary-codec';
import { adoptPair, requiredPairFile } from './pair-adoption';
import type { DiscoveredPair, DiscoveryOutcome, PairPane } from './pair-discovery';
import { discoverPairOutcomes, normalizeFilesystemPath, sideBySide } from './pair-discovery';
import type { PairFile } from './postcondition-policy';
import type { WatchHostOutcome } from './reconciliation-contract';
import { createOperationalState, initializeStandaloneNarration } from './reconciliation-scheduler';
import type { TemplateValidation } from './reducer-policy';
import { bindTarget, ownerIsLive } from './session-lock';
import {
  parkPair,
  readVersionedTargetStatus,
  resolveFocusedPair,
  resolveSnapshotPair,
  unparkPair
} from './wake-actions';

export async function runParkUnparkAction(
  execRoot: string,
  paneId: string,
  effects: HostEffects
): Promise<'parked' | 'unparked'> {
  const operational = createOperationalState(undefined, initializeStandaloneNarration(execRoot, effects));
  const connector = createHerdrConnector(execRoot, effects, operational, SETTLE_DEBOUNCE_MS, effects.herdrBinPath);
  const focused = await resolveFocusedPair(paneId, connector, effects);
  const adopted = await adoptPair(focused.pair, focused.config, focused.root, effects, operational);
  const status = await readVersionedTargetStatus(focused.root, adopted.target, effects);
  const result =
    status.status.next_step === 'park.hold'
      ? await unparkPair(adopted, focused.root, paneId, connector, effects)
      : await parkPair(adopted, focused.root, connector, effects);
  await connector.notify(result === 'parked' ? 'Pair parked' : 'Pair unparked', focused.pair.label);
  return result;
}

export async function readLiveDriverLockOwner(effects: HostEffects): Promise<LockOwner | undefined> {
  const identity = sessionLockIdentity(effects.socketPath, effects.temporaryDirectory, effects.workspaceId);
  const ownerPath = path.join(identity.directory, 'owner.json');
  if (!(await effects.fileExists(ownerPath))) return undefined;
  const owner = parseLockOwner(await effects.readText(ownerPath), ownerPath);
  return (await ownerIsLive(owner, effects)) ? owner : undefined;
}

export interface WitnessedPane {
  pane: PaneListEntry;
  runtime: RuntimeKind;
  sessionId: string;
}

export function paneEvidenceGaps(tabPanes: readonly PaneListEntry[]): readonly string[] {
  return tabPanes.flatMap((pane) => [
    ...(pane.runtime === undefined ? [`${pane.paneId}.agent`] : []),
    ...(pane.sessionId === undefined ? [`${pane.paneId}.agent_session.value`] : [])
  ]);
}

export function witnessPaneListEvidence(
  panes: readonly PaneListEntry[],
  paneId: string
): { focused: PaneListEntry; witnessed: readonly WitnessedPane[] } {
  const focused = panes.find((pane) => pane.paneId === paneId);
  if (focused === undefined)
    refuse('bind-evidence-missing', `Pane ${paneId} is missing from both snapshot.agents and herdr pane list`, {
      paneId
    });
  const tabPanes = panes.filter((pane) => pane.tabId === focused.tabId);
  if (tabPanes.length !== 2)
    refuse('pair-count', `Expected exactly two panes in tab ${focused.tabId}, got ${tabPanes.length}`, { paneId });
  const missing = paneEvidenceGaps(tabPanes);
  if (missing.length > 0)
    refuse('bind-evidence-missing', `Pane list evidence is missing ${missing.join(', ')} for tab ${focused.tabId}`, {
      paneId
    });
  if (
    tabPanes.some((pane) => pane.workspaceId !== focused.workspaceId) ||
    normalizeFilesystemPath(tabPanes[0].cwd) !== normalizeFilesystemPath(tabPanes[1].cwd)
  ) {
    refuse('workspace-mismatch', `Workspace or repo identity mismatch in tab ${focused.tabId}`, { paneId });
  }
  return {
    focused,
    witnessed: tabPanes.flatMap((pane) =>
      pane.runtime === undefined || pane.sessionId === undefined
        ? []
        : [{ pane, runtime: pane.runtime, sessionId: pane.sessionId }]
    )
  };
}

export async function corroborateWitnessedTranscripts(
  witnessed: readonly WitnessedPane[],
  effects: HostEffects
): Promise<void> {
  await Promise.all(
    witnessed.map(async ({ pane, runtime, sessionId }): Promise<void> => {
      const source = await effects.findTranscript(runtime, sessionId);
      if (source === undefined)
        refuse(
          'bind-evidence-missing',
          `No ${runtime} transcript corroborates session ${sessionId} for pane ${pane.paneId}`,
          { paneId: pane.paneId }
        );
      try {
        transcriptEvidence(runtime, source, sessionId, true);
      } catch (error) {
        if (error instanceof BoundaryParseError)
          refuse(
            'bind-evidence-missing',
            `Transcript for session ${sessionId} does not corroborate pane ${pane.paneId}: ${error.message}`,
            { paneId: pane.paneId }
          );
        throw error;
      }
    })
  );
}

export function joinWitnessedGeometry(
  witnessed: readonly WitnessedPane[],
  layout: PaneLayoutObservation,
  tabId: string
): readonly Omit<PairPane, 'slot'>[] {
  const joined = witnessed
    .map(({ pane, runtime, sessionId }): Omit<PairPane, 'slot'> => {
      const layoutPane = layout.panes.find((entry) => entry.paneId === pane.paneId);
      if (layoutPane === undefined)
        refuse('missing-layout-entry', `Missing geometry for pane ${pane.paneId} in tab ${tabId}`, {
          paneId: pane.paneId
        });
      return {
        runtime,
        sessionId,
        status: pane.status,
        paneId: pane.paneId,
        tabId: pane.tabId,
        workspaceId: pane.workspaceId,
        cwd: normalizeFilesystemPath(pane.cwd),
        rect: layoutPane.rect
      };
    })
    .sort((left, right) => left.rect.x - right.rect.x);
  if (joined[0].rect.x === joined[1].rect.x)
    refuse('ambiguous-geometry', `Pane x coordinates are equal in tab ${tabId}`, { tabId });
  if (!sideBySide(joined[0].rect, joined[1].rect))
    refuse('stacked-layout', `Panes are not side-by-side in tab ${tabId}`, { tabId });
  return joined;
}

export async function resolvePaneListPair(
  snapshot: SessionSnapshot,
  paneId: string,
  connector: HerdrConnector,
  effects: HostEffects
): Promise<{ root: string; config: IssuesOrchestrator; pair: DiscoveredPair }> {
  const { focused, witnessed } = witnessPaneListEvidence(await connector.listPanes(), paneId);
  const root = normalizeFilesystemPath(focused.cwd);
  const config = await effects.readOrchestratorConfig(root);
  if (config?.enabled !== true)
    refuse('focused-pane', `Focused pane cwd is not an orchestrator-enabled lifecycle control root`, { paneId, root });
  await corroborateWitnessedTranscripts(witnessed, effects);
  const joined = joinWitnessedGeometry(witnessed, await connector.layout(paneId), focused.tabId);
  const tab = snapshot.tabs.find((entry) => entry.tabId === focused.tabId);
  if (tab === undefined || tab.label.length === 0 || tab.label !== tab.label.trim()) {
    refuse('invalid-tab-label', `Tab ${focused.tabId} does not have a clean non-empty label`, { paneId });
  }
  return {
    root,
    config,
    pair: {
      tabId: focused.tabId,
      workspaceId: joined[0].workspaceId,
      label: tab.label,
      repoRoot: root,
      protocol: snapshot.protocol,
      version: snapshot.version,
      slots: {
        a: { ...joined[0], slot: 'a' },
        b: { ...joined[1], slot: 'b' }
      }
    }
  };
}

export interface PairBindRequest {
  paneId: string;
  expectedTarget?: string;
}

export interface PairBindResult {
  target: string;
  pairPath: string;
  pair: Required<PairFile>;
}

export async function runPairBindWithConnector(
  request: PairBindRequest,
  connector: HerdrConnector,
  effects: HostEffects,
  operational: OperationalState
): Promise<PairBindResult> {
  // D4: the liveness check reads only the local lock owner file and must precede
  // every Herdr call so a live driver refusal issues no snapshot I/O.
  const liveOwner = await readLiveDriverLockOwner(effects);
  if (liveOwner !== undefined) {
    refuse('driver-live', `Pair driver is live for Herdr session ${liveOwner.sessionName}; it will bind`, {
      pid: liveOwner.pid
    });
  }
  const snapshot = await connector.snapshot();
  // D2 rung 1 requires the snapshot to account for both panes of the focused
  // pane's tab; a partially visible tab (focused pane registered, peer not)
  // descends to the pane-list rung instead of refusing inside snapshot discovery.
  const focusedAgent = snapshot.agents.find((agent) => agent.paneId === request.paneId);
  const focused =
    focusedAgent !== undefined && snapshot.agents.filter((agent) => agent.tabId === focusedAgent.tabId).length === 2
      ? await resolveSnapshotPair(snapshot, request.paneId, effects)
      : await resolvePaneListPair(snapshot, request.paneId, connector, effects);
  const target = await bindTarget(focused.root, focused.pair.label, effects);
  if (
    request.expectedTarget !== undefined &&
    request.expectedTarget !== targetKey(target) &&
    request.expectedTarget !== targetLabel(target)
  ) {
    refuse(
      'focused-pane',
      `Focused pair resolves to ${targetKey(target)}, not the requested ${request.expectedTarget}`,
      { paneId: request.paneId }
    );
  }
  const adopted = await adoptPair(focused.pair, focused.config, focused.root, effects, operational);
  const written = requiredPairFile(await readPairFile(adopted.pairPath, effects), adopted.pairPath);
  return { target: targetKey(adopted.target), pairPath: adopted.pairPath, pair: written };
}

export function runPairBindAction(
  execRoot: string,
  request: PairBindRequest,
  effects: HostEffects
): Promise<PairBindResult> {
  return Promise.resolve().then(() => {
    const operational = createOperationalState(undefined, initializeStandaloneNarration(execRoot, effects));
    const connector = createHerdrConnector(execRoot, effects, operational, SETTLE_DEBOUNCE_MS, effects.herdrBinPath);
    return runPairBindWithConnector(request, connector, effects, operational);
  });
}

export interface SharedSnapshotReader {
  read(signal?: AbortSignal): Promise<SessionSnapshot>;
}

export interface WatchControlGeneration {
  generation: number;
  config: IssuesOrchestrator;
  validation: TemplateValidation;
  paused: boolean;
  stopKind?: WatchHostOutcome;
}

export interface WatchControlStore {
  current: WatchControlGeneration;
}

export function createSharedSnapshotReader(connector: Pick<HerdrConnector, 'snapshot'>): SharedSnapshotReader {
  let inFlight: Promise<SessionSnapshot> | undefined;
  return {
    read(signal?: AbortSignal): Promise<SessionSnapshot> {
      if (inFlight === undefined) {
        const request = connector.snapshot(signal).finally(() => {
          if (inFlight === request) inFlight = undefined;
        });
        inFlight = request;
      }
      return inFlight;
    }
  };
}

export async function sleepUntilControlChange(
  milliseconds: number,
  effects: Pick<HostEffects, 'sleep'>,
  signal: AbortSignal
): Promise<void> {
  if (signal.aborted) return;
  await new Promise<void>((resolve, reject) => {
    const finish = (): void => {
      signal.removeEventListener('abort', finish);
      resolve();
    };
    signal.addEventListener('abort', finish, { once: true });
    effects
      .sleep(milliseconds)
      .then(finish)
      .catch((error: Error) => {
        signal.removeEventListener('abort', finish);
        reject(error);
      });
  });
}

export function discoveryOutcomeForTab(
  snapshot: SessionSnapshot,
  execRoot: string,
  workspaceId: string,
  tabId: string
): DiscoveryOutcome | undefined {
  return discoverPairOutcomes(snapshot, execRoot, workspaceId).find(
    (outcome) => (outcome.kind === 'pair' ? outcome.pair.tabId : outcome.tabId) === tabId
  );
}

export function logDetachedHandoffs(
  operational: OperationalState,
  effects: Pick<HostEffects, 'log'>,
  reason: 'operator-stop' | 'source-reload' | 'config-disabled'
): void {
  for (const descriptor of operational.inFlight.values()) {
    effects.log(
      JSON.stringify({
        event: 'pair-orchestrator-handoff',
        reason,
        tabId: descriptor.tabId,
        label: descriptor.label,
        slot: descriptor.slot,
        paneId: descriptor.paneId,
        sessionId: descriptor.sessionId,
        action: descriptor.actionId,
        deliveryId: descriptor.deliveryId,
        ...(descriptor.blockId === undefined ? {} : { blockId: descriptor.blockId }),
        promptHead: descriptor.promptHead,
        phase: descriptor.phase,
        attempt: descriptor.attempt,
        submittedAt: descriptor.submittedAt
      })
    );
  }
}

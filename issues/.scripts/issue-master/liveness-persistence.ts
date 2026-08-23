import * as fs from 'node:fs';
import * as path from 'node:path';
import { renameAtomicSync } from '../atomic-rename';
import { parseLivenessState } from './liveness-codec';
import { ISSUE_MASTER_CONTAINMENT_EXTENSION_KEY, parseIssueMasterContainmentState } from './liveness-containment';
import {
  ISSUE_MASTER_RUN_DIRECTORY,
  LIVENESS_PROTOCOL,
  STATE_UPDATE_LOCK_ATTEMPTS,
  STATE_UPDATE_LOCK_WAIT_MS,
  type JsonObject,
  type JsonValue,
  type LivenessState,
  type WorkspaceIssueMasterLane
} from './liveness-model';
import { DEAD_PANE_RECOVERY_EXTENSION_KEY } from './dead-pane-remediation';
import { LANE_RECONCILE_EXTENSION_KEY, LEGACY_DRIVER_RESPAWN_EXTENSION_KEY } from './lane-reconciliation';
import { ISSUE_MASTER_MONITOR_EPOCH_EXTENSION_KEY, parseIssueMasterMonitorEpochState } from './monitor-epochs';
import { ISSUE_MASTER_STALENESS_EXTENSION_KEY, ISSUE_MASTER_STALL_ALARM_EXTENSION_KEY } from './wake-observables';
import { ISSUE_MASTER_MERGER_ATTENTION_EXTENSION_KEY } from './merger-attention';
import { encodeSessionRegistrySegment, renderSessionDeclaration } from './session-registry-codec';
import type { SessionDeclaration } from './session-registry-model';
import { renderRotation } from './session-rotation-state-codec';

function renderTransport(lane: WorkspaceIssueMasterLane): JsonObject {
  const transport = lane.transport;
  if (transport.kind === 'idle') return { kind: transport.kind };
  if (transport.kind === 'latched-deadman')
    return { kind: transport.kind, dueAt: transport.dueAt, sessionId: transport.sessionId };
  if (transport.kind === 'committed')
    return {
      kind: transport.kind,
      actionFingerprint: transport.actionFingerprint,
      committedAt: transport.committedAt,
      prompt: transport.prompt,
      reason: transport.reason
    };
  return {
    kind: transport.kind,
    actionFingerprint: transport.actionFingerprint,
    committedAt: transport.committedAt,
    deliveredAt: transport.deliveredAt,
    prompt: transport.prompt,
    reason: transport.reason
  };
}

function declarationValue(declaration: SessionDeclaration): JsonValue {
  return JSON.parse(renderSessionDeclaration(declaration)) as JsonValue;
}

function renderIdentity(identity: WorkspaceIssueMasterLane['identity']): JsonObject {
  if (identity.kind === 'absent' || identity.kind === 'claimant-mismatch') return { kind: identity.kind };
  if (identity.kind === 'selected') return { kind: identity.kind, declaration: declarationValue(identity.declaration) };
  return {
    kind: identity.kind,
    candidates: identity.candidates.map(declarationValue)
  };
}

function renderIssueMaster(lane: WorkspaceIssueMasterLane): JsonObject {
  return {
    selection: lane.issueMaster.selection,
    paneId: lane.issueMaster.paneId,
    revision: lane.issueMaster.revision,
    rootRefusal:
      lane.issueMaster.rootRefusal === null
        ? null
        : {
            controlRoot: lane.issueMaster.rootRefusal.controlRoot,
            processCwd: lane.issueMaster.rootRefusal.processCwd
          },
    sessionId: lane.issueMaster.sessionId,
    stateChangeSeq: lane.issueMaster.stateChangeSeq,
    status: lane.issueMaster.status,
    tabId: lane.issueMaster.tabId
  };
}

function renderHealth(lane: WorkspaceIssueMasterLane): JsonObject {
  return { kind: lane.health.kind, reasons: [...lane.health.reasons] };
}

function renderLastWake(lane: WorkspaceIssueMasterLane): JsonValue {
  return lane.lastWake === null
    ? null
    : {
        actionFingerprint: lane.lastWake.actionFingerprint,
        changedSlugs: [...lane.lastWake.changedSlugs],
        prompt: lane.lastWake.prompt,
        reason: lane.lastWake.reason,
        sentAt: lane.lastWake.sentAt
      };
}

function renderLane(lane: WorkspaceIssueMasterLane): JsonObject {
  return {
    issueMaster: renderIssueMaster(lane),
    identity: renderIdentity(lane.identity),
    degradedReasons: [...lane.degradedReasons],
    health: renderHealth(lane),
    activityFingerprint: lane.activityFingerprint,
    lastActivityAt: lane.lastActivityAt,
    lastSuccessfullyDeliveredActionFingerprint: lane.lastSuccessfullyDeliveredActionFingerprint,
    transport: renderTransport(lane),
    lastWake: renderLastWake(lane),
    rotation: renderRotation(lane.rotation)
  };
}

export function renderLivenessState(state: LivenessState): string {
  const lanes = Object.fromEntries(
    Object.entries(state.lanes)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([workspaceId, lane]) => [workspaceId, renderLane(lane)])
  );
  const targetFingerprints = Object.fromEntries(
    Object.entries(state.targetFingerprints).sort(([left], [right]) => left.localeCompare(right))
  );
  return `${JSON.stringify(
    {
      protocol: LIVENESS_PROTOCOL,
      observedAt: state.observedAt,
      targetFingerprints,
      boardFingerprint: state.boardFingerprint,
      changedSlugs: state.changedSlugs,
      authorizedActions: state.authorizedActions,
      authorizedActionFingerprint: state.authorizedActionFingerprint,
      driver: state.driver,
      health: state.health,
      lanes,
      extensions: state.extensions
    },
    null,
    2
  )}\n`;
}

export function issueMasterWorkspaceDirectory(controlRoot: string, workspaceId: string): string {
  return path.join(controlRoot, ISSUE_MASTER_RUN_DIRECTORY, encodeSessionRegistrySegment(workspaceId));
}

export function livenessStatePath(controlRoot: string, workspaceId: string): string {
  return path.join(issueMasterWorkspaceDirectory(controlRoot, workspaceId), 'liveness.json');
}

export function readPersistedLivenessState(controlRoot: string, workspaceId: string): LivenessState | null {
  const filePath = livenessStatePath(controlRoot, workspaceId);
  if (!fs.existsSync(filePath)) return null;
  const state = parseLivenessState(fs.readFileSync(filePath, 'utf8'), filePath);
  parseIssueMasterContainmentState(state.extensions);
  parseIssueMasterMonitorEpochState(state.extensions);
  return state;
}

function stateUpdateLockPath(controlRoot: string, workspaceId: string): string {
  return path.join(issueMasterWorkspaceDirectory(controlRoot, workspaceId), 'state-update.lock');
}

function waitForStateLock(): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT)), 0, 0, STATE_UPDATE_LOCK_WAIT_MS);
}

function acquireStateUpdateLock(controlRoot: string, workspaceId: string): string {
  const directory = issueMasterWorkspaceDirectory(controlRoot, workspaceId);
  const lockPath = stateUpdateLockPath(controlRoot, workspaceId);
  fs.mkdirSync(directory, { recursive: true });
  for (let attempt = 1; attempt <= STATE_UPDATE_LOCK_ATTEMPTS; attempt += 1) {
    try {
      fs.mkdirSync(lockPath);
      return lockPath;
    } catch (error) {
      if (!(error instanceof Error) || (error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      if (attempt === STATE_UPDATE_LOCK_ATTEMPTS)
        throw new Error(`Timed out acquiring liveness state update lock ${lockPath}`, { cause: error });
      waitForStateLock();
    }
  }
  throw new Error(`Unable to acquire liveness state update lock ${lockPath}`);
}

export function writePersistedLivenessState(controlRoot: string, workspaceId: string, state: LivenessState): void {
  const filePath = livenessStatePath(controlRoot, workspaceId);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporary = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temporary, renderLivenessState(state), 'utf8');
  renameAtomicSync(temporary, filePath);
}

export function updatePersistedLivenessStateWithResult<T>(
  controlRoot: string,
  workspaceId: string,
  update: (current: LivenessState | null) => { state: LivenessState; result: T }
): { state: LivenessState; result: T } {
  const lockPath = acquireStateUpdateLock(controlRoot, workspaceId);
  try {
    const updated = update(readPersistedLivenessState(controlRoot, workspaceId));
    writePersistedLivenessState(controlRoot, workspaceId, updated.state);
    return updated;
  } finally {
    fs.rmdirSync(lockPath);
  }
}

export function updatePersistedLivenessState(
  controlRoot: string,
  workspaceId: string,
  update: (current: LivenessState | null) => LivenessState
): LivenessState {
  return updatePersistedLivenessStateWithResult(controlRoot, workspaceId, (current) => ({
    result: undefined,
    state: update(current)
  })).state;
}

export function replacePersistedLivenessState(
  controlRoot: string,
  workspaceId: string,
  state: LivenessState
): LivenessState {
  return updatePersistedLivenessState(controlRoot, workspaceId, (current) => ({
    ...state,
    extensions: mergeOwnedExtensions(current?.extensions ?? {}, state.extensions)
  }));
}

// The legacy driver-respawn key is owned so that a liveness file written before lane
// reconciliation drops it on the first write instead of lingering beside its successor.
const OBSERVATION_OWNED_EXTENSION_KEYS = [
  DEAD_PANE_RECOVERY_EXTENSION_KEY,
  LANE_RECONCILE_EXTENSION_KEY,
  LEGACY_DRIVER_RESPAWN_EXTENSION_KEY,
  ISSUE_MASTER_CONTAINMENT_EXTENSION_KEY,
  ISSUE_MASTER_MERGER_ATTENTION_EXTENSION_KEY,
  ISSUE_MASTER_MONITOR_EPOCH_EXTENSION_KEY,
  ISSUE_MASTER_STALENESS_EXTENSION_KEY,
  ISSUE_MASTER_STALL_ALARM_EXTENSION_KEY
] as const;

export function mergeOwnedExtensions(
  current: Readonly<Record<string, JsonValue>>,
  candidate: Readonly<Record<string, JsonValue>>
): Readonly<Record<string, JsonValue>> {
  const owned: readonly string[] = OBSERVATION_OWNED_EXTENSION_KEYS;
  const foreign = Object.fromEntries(Object.entries(current).filter(([namespace]) => !owned.includes(namespace)));
  const adopted = Object.fromEntries(
    OBSERVATION_OWNED_EXTENSION_KEYS.flatMap((namespace) => {
      const value = candidate[namespace];
      return value === undefined ? [] : [[namespace, value] as const];
    })
  );
  return { ...foreign, ...adopted };
}

export function readLivenessExtension(
  controlRoot: string,
  workspaceId: string,
  namespace: string
): JsonValue | undefined {
  return readPersistedLivenessState(controlRoot, workspaceId)?.extensions[namespace];
}

export function updateLivenessExtension(
  controlRoot: string,
  workspaceId: string,
  namespace: string,
  update: (current: JsonValue | undefined) => JsonValue
): LivenessState {
  return updatePersistedLivenessState(controlRoot, workspaceId, (current) => {
    if (current === null)
      throw new Error(
        `Expected initialized issue-master liveness state at ${livenessStatePath(controlRoot, workspaceId)}`
      );
    return {
      ...current,
      extensions: { ...current.extensions, [namespace]: update(current.extensions[namespace]) }
    };
  });
}

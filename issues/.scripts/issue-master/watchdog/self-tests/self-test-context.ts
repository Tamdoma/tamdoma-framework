#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { observeBoard } from '../../../issue-master-liveness';
import {
  ESCALATION_HOLD_MS,
  ESCALATION_REPEAT_MS,
  parseLivenessState,
  renderLivenessState,
  type IssueMasterObservation,
  type LivenessState
} from '../../../issue-master-liveness';
import { nextState } from '../../liveness-policy';
import type {
  ContextMetric,
  ObservationResult,
  PathObservationResult,
  RotationWarning
} from '../../../issue-master-session-rotation';
import { type AgentStatus } from '../../../pair-orchestrator';
import type { LockDependencies, TransportDependencies, WatchdogScope, WatchdogWarningRecord } from '../watchdog-contract';
import { runCommand } from '../watchdog-contract';
import type {
  EscalationDeliveryRequest,
  EscalationDeliveryResult,
  EscalationKnobs,
  EscalationWarningRecord
} from '../escalation/escalation-model';
import { emptyCheckpointHostDependencies } from './checkpoint/poll-cycle-fixtures';

interface SnapshotRequest {
  agent?: string;
  cwd: string;
  duplicateAgents?: boolean;
  duplicatePanes?: boolean;
  duplicateTabOwned?: boolean;
  duplicateTabs?: boolean;
  missingTab?: boolean;
  sessionId?: string;
  status: AgentStatus;
}

interface LockFixtureRequest {
  beforeConfirmReclaim?: () => void;
  existingOwnerRaw: string | null;
  existingReclaimRaw?: string;
  processStartedAtByPid: Map<number, string | undefined>;
  writeOwnerFails?: boolean;
}

interface LockFixtureResult {
  dependencies: LockDependencies;
  removed(): number;
  replaceOwner(raw: string): void;
}

interface PollFixtureRequest {
  deliverEscalation?: TransportDependencies['deliverEscalation'];
  nowValues?: readonly string[];
  observe?: TransportDependencies['observe'];
  previous: LivenessState | null;
  readContextSidecar?: (sessionId: string) => ContextMetric | null;
  readHeldOperatorGates?: () => readonly string[];
  readSurface?: TransportDependencies['readSurface'];
  runHerdr(args: readonly string[]): string;
  startMs?: number;
}

interface PollFixtureResult {
  dependencies: TransportDependencies;
  escalationWarnings: EscalationWarningRecord[];
  rotationWarnings: RotationWarning[];
  agentPromptCount(): number;
  sendKeysCount(): number;
  sendTextCount(): number;
  warnings: WatchdogWarningRecord[];
  writes: LivenessState[];
}

interface LockFixtureState {
  currentOwnerRaw: string | null;
  initialReclaimSeeded: boolean;
  present: boolean;
  reclaimClaims: Map<string, string>;
  removed: number;
}

interface PollFixtureState {
  agentPromptCount: number;
  nowIndex: number;
  nowMsValue: number;
  sendKeysCount: number;
  sendTextCount: number;
}

function initializeRepository(): { root: string; subdirectoryRoot: string; worktreeRoot: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-watchdog-'));
  runCommand({ args: ['init'], command: 'git', cwd: root, timeoutMs: 10_000 });
  runCommand({ args: ['config', 'user.email', 'watchdog@example.com'], command: 'git', cwd: root, timeoutMs: 10_000 });
  runCommand({ args: ['config', 'user.name', 'Issue Master Watchdog'], command: 'git', cwd: root, timeoutMs: 10_000 });
  fs.writeFileSync(path.join(root, 'README.md'), 'fixture\n', 'utf8');
  fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
    'utf8'
  );
  runCommand({ args: ['add', 'README.md'], command: 'git', cwd: root, timeoutMs: 10_000 });
  runCommand({ args: ['add', 'issues/config.yaml'], command: 'git', cwd: root, timeoutMs: 10_000 });
  runCommand({ args: ['commit', '-m', 'fixture'], command: 'git', cwd: root, timeoutMs: 10_000 });
  runCommand({ args: ['branch', 'issue-master-linked'], command: 'git', cwd: root, timeoutMs: 10_000 });
  const subdirectoryRoot = path.join(root, 'nested', 'inside');
  fs.mkdirSync(subdirectoryRoot, { recursive: true });
  const worktreeRoot = `${root}-worktree`;
  runCommand({
    args: ['worktree', 'add', worktreeRoot, 'issue-master-linked'],
    command: 'git',
    cwd: root,
    timeoutMs: 10_000
  });
  return { root, subdirectoryRoot, worktreeRoot };
}

function primaryAgent(request: SnapshotRequest): readonly object[] {
  if (request.missingTab === true) return [];
  return [
    {
      agent: request.agent ?? 'claude',
      agent_session: { value: request.sessionId ?? 'session-im' },
      agent_status: request.status,
      cwd: request.cwd,
      pane_id: 'pane-im',
      revision: 1,
      state_change_seq: request.status === 'working' ? 2 : 1,
      tab_id: 'tab-im',
      workspace_id: 'ws'
    }
  ];
}

function duplicateAgents(request: SnapshotRequest): readonly object[] {
  const agents: object[] = [];
  if (request.duplicateAgents === true)
    agents.push({
      agent: 'claude',
      agent_session: { value: 'session-duplicate' },
      agent_status: request.status,
      cwd: request.cwd,
      pane_id: 'pane-duplicate',
      revision: 1,
      state_change_seq: request.status === 'working' ? 2 : 1,
      tab_id: 'tab-im',
      workspace_id: 'ws'
    });
  if (request.duplicateTabOwned === true)
    agents.push({
      agent: 'claude',
      agent_session: { value: 'session-owned-duplicate' },
      agent_status: 'idle',
      cwd: request.cwd,
      pane_id: 'pane-duplicate-layout',
      revision: 1,
      state_change_seq: 1,
      tab_id: 'tab-duplicate',
      workspace_id: 'ws'
    });
  return agents;
}

function snapshotLayouts(request: SnapshotRequest): readonly object[] {
  const layouts: object[] = [];
  if (request.missingTab !== true)
    layouts.push({
      panes: [
        { pane_id: 'pane-im', rect: { height: 1, width: 1, x: 0, y: 0 } },
        ...(request.duplicatePanes === true
          ? [{ pane_id: 'pane-second', rect: { height: 1, width: 1, x: 1, y: 0 } }]
          : [])
      ],
      tab_id: 'tab-im',
      workspace_id: 'ws'
    });
  if (request.duplicateTabs === true)
    layouts.push({
      panes: [{ pane_id: 'pane-duplicate-layout', rect: { height: 1, width: 1, x: 0, y: 0 } }],
      tab_id: 'tab-duplicate',
      workspace_id: 'ws'
    });
  return layouts;
}

function snapshotRaw(request: SnapshotRequest): string {
  const tabs: object[] =
    request.missingTab === true ? [] : [{ label: 'ISSUE-MASTER', tab_id: 'tab-im', workspace_id: 'ws' }];
  if (request.duplicateTabs === true) tabs.push({ label: 'ISSUE-MASTER', tab_id: 'tab-duplicate', workspace_id: 'ws' });
  const panes: object[] = request.missingTab === true ? [] : [{ pane_id: 'pane-im' }];
  if (request.duplicatePanes === true) panes.push({ pane_id: 'pane-second' });
  if (request.duplicateAgents === true) panes.push({ pane_id: 'pane-duplicate' });
  if (request.duplicateTabs === true) panes.push({ pane_id: 'pane-duplicate-layout' });
  return JSON.stringify({
    id: '1',
    result: {
      snapshot: {
        agents: [...primaryAgent(request), ...duplicateAgents(request)],
        layouts: snapshotLayouts(request),
        panes,
        protocol: 1,
        tabs,
        version: '1'
      },
      type: 'session_snapshot'
    }
  });
}

function agentResultRaw(status: 'blocked' | 'done' | 'idle' | 'unknown' | 'working'): string {
  return JSON.stringify({ result: { agent: { agent_status: status } } });
}

function issueMasterObservation(): IssueMasterObservation {
  return {
    paneId: 'pane-im',
    revision: 1,
    rootRefusal: null,
    selection: 'matched',
    sessionId: 'session-im',
    stateChangeSeq: 1,
    status: 'idle',
    tabId: 'tab-im'
  };
}

function observedLane(): ReturnType<typeof observeBoard>['lanes'][string] {
  return {
    issueMaster: issueMasterObservation(),
    identity: {
      kind: 'selected',
      declaration: {
        claimantExecutable: 'claude',
        claimantPid: 42,
        claimantStartedAt: '2026-08-01T00:00:00.000Z',
        cwd: 'D:/repo',
        declaredAt: '2026-08-01T00:00:00.000Z',
        paneId: 'pane-im',
        sessionId: 'session-im',
        workspaceId: 'ws'
      }
    },
    degradedReasons: [],
    health: { kind: 'ok', reasons: [] }
  };
}

function wakeObservation(): ReturnType<typeof observeBoard> {
  return {
    currentObservationExtensions: {
      issue_master_containment: { protocol: 'issue-master-containment/v1', records: [] }
    },
    driver: { coverage: [], cursor: null, kind: 'absent', pid: null, reason: 'watch-process-missing', runId: null },
    health: { kind: 'ok', reasons: [] },
    lanes: { ws: observedLane() },
    observedAt: '2026-08-01T00:00:00.000Z',
    targets: [
      {
        actionObservations: [
          {
            actionId: 'implementation-execute',
            fingerprint: 'action',
            outcome: 'authorized',
            prompt: '/issue',
            semanticKey: 'implementation_execute',
            slot: 'b'
          }
        ],
        authorizedActions: [
          {
            actionId: 'implementation-execute',
            class: 'supervision-work',
            fingerprint: 'action',
            phase: 'I-ready',
            prompt: '/issue',
            semanticKey: 'implementation_execute',
            slot: 'b',
            targetKey: 'issue:fixture',
            targetPath: 'fixture'
          }
        ],
        benchStateKeyFingerprint: null,
        containment: null,
        phase: 'I-ready',
        quietReason: null,
        targetFingerprint: 'target',
        targetKey: 'issue:fixture',
        targetPath: 'fixture'
      }
    ]
  };
}

function quietObservation(): ReturnType<typeof observeBoard> {
  return {
    currentObservationExtensions: {
      issue_master_containment: { protocol: 'issue-master-containment/v1', records: [] }
    },
    driver: { coverage: [], cursor: null, kind: 'absent', pid: null, reason: 'watch-process-missing', runId: null },
    health: { kind: 'ok', reasons: [] },
    lanes: { ws: observedLane() },
    observedAt: '2026-08-01T00:31:00.000Z',
    targets: []
  };
}

function missingError(): NodeJS.ErrnoException {
  return Object.assign(new Error('missing'), { code: 'ENOENT' });
}

function createLockDependencies(request: LockFixtureRequest, state: LockFixtureState): LockDependencies {
  return {
    beforeConfirmReclaim: request.beforeConfirmReclaim,
    claimReclaim: (filePath: string, raw: string): boolean => {
      if (!state.initialReclaimSeeded) {
        state.initialReclaimSeeded = true;
        if (request.existingReclaimRaw !== undefined) state.reclaimClaims.set(filePath, request.existingReclaimRaw);
      }
      if (state.reclaimClaims.has(filePath)) return false;
      state.reclaimClaims.set(filePath, raw);
      return true;
    },
    mkdir: (): void => {
      if (state.present) throw Object.assign(new Error('already exists'), { code: 'EEXIST' });
      state.present = true;
    },
    processStartedAt: (pid: number): string | undefined => request.processStartedAtByPid.get(pid),
    readText: (filePath: string): string => {
      if (path.basename(filePath) === 'owner.json') {
        if (!state.present || state.currentOwnerRaw === null) throw missingError();
        return state.currentOwnerRaw;
      }
      const raw = state.reclaimClaims.get(filePath);
      if (raw === undefined) throw missingError();
      return raw;
    },
    removeDirectory: (): void => {
      state.removed += 1;
      state.present = false;
      state.currentOwnerRaw = null;
      state.reclaimClaims.clear();
    },
    writeText: (_filePath: string, raw: string): void => {
      if (request.writeOwnerFails === true) throw new Error('owner write failed');
      state.currentOwnerRaw = raw;
      state.present = true;
    }
  };
}

function createLockFixture(request: LockFixtureRequest): LockFixtureResult {
  const state: LockFixtureState = {
    currentOwnerRaw: request.existingOwnerRaw,
    initialReclaimSeeded: false,
    present: request.existingOwnerRaw !== null,
    reclaimClaims: new Map(),
    removed: 0
  };
  return {
    dependencies: createLockDependencies(request, state),
    removed: (): number => state.removed,
    replaceOwner: (raw: string): void => {
      state.currentOwnerRaw = raw;
      state.present = true;
    }
  };
}

function createPollDependencies(
  request: PollFixtureRequest,
  state: PollFixtureState,
  result: Omit<PollFixtureResult, 'agentPromptCount' | 'dependencies' | 'sendKeysCount' | 'sendTextCount'>
): TransportDependencies {
  const nowValues = request.nowValues ?? [
    '2026-08-01T00:00:00.000Z',
    '2026-08-01T00:00:01.000Z',
    '2026-08-01T00:00:02.000Z'
  ];
  return {
    addLog: (): ObservationResult => ({ kind: 'failed', reason: 'unexpected add-log observation' }),
    checkpointHost: emptyCheckpointHostDependencies(),
    deliverEscalation:
      request.deliverEscalation ??
      ((delivery: EscalationDeliveryRequest): EscalationDeliveryResult => {
        throw new Error(`unexpected escalation delivery ${JSON.stringify(delivery.payload)}`);
      }),
    escalationConfig: (): EscalationKnobs => ({ holdMs: ESCALATION_HOLD_MS, repeatMs: ESCALATION_REPEAT_MS }),
    readHeldOperatorGates: request.readHeldOperatorGates ?? ((): readonly string[] => []),
    warnEscalation: (record: EscalationWarningRecord): void => {
      result.escalationWarnings.push(record);
    },
    head: (): ObservationResult => ({ kind: 'ok', value: 'fixture-head' }),
    listRootFiles: (): readonly string[] => ['HANDOFF-2026-08-01-session1.md'],
    localDate: (): string => '2026-08-01',
    mergeBase: (): ObservationResult => ({ kind: 'ok', value: 'fixture-head' }),
    now: (): string => nowValues[state.nowIndex++] ?? nowValues[nowValues.length - 1],
    nowMs: (): number => state.nowMsValue,
    observe: request.observe ?? (() => wakeObservation()),
    pathExists: (): boolean => false,
    pathExistsAtHead: (): PathObservationResult => ({ exists: false, kind: 'ok' }),
    readContextSidecar: request.readContextSidecar ?? ((): ContextMetric | null => null),
    readState: (): LivenessState | null => result.writes[result.writes.length - 1] ?? request.previous,
    readSurface: request.readSurface ?? (() => ({ kind: 'empty-input' })),
    rotationConfig: () => ({ clearCommand: '/fixture-clear', threshold: 150_000 }),
    runHerdr: (_scope: WatchdogScope, args: readonly string[]): string => {
      if (args[0] === 'agent' && args[1] === 'prompt') state.agentPromptCount += 1;
      if (args[0] === 'pane' && args[1] === 'send-text') state.sendTextCount += 1;
      if (args[0] === 'pane' && args[1] === 'send-keys') state.sendKeysCount += 1;
      return request.runHerdr(args);
    },
    sleep: (milliseconds: number): Promise<void> => {
      state.nowMsValue += milliseconds;
      return Promise.resolve();
    },
    warn: (record: WatchdogWarningRecord): void => {
      result.warnings.push(record);
    },
    warnRotation: (record: RotationWarning): void => {
      result.rotationWarnings.push(record);
    },
    writeState: (_scope: WatchdogScope, nextState: LivenessState): void => {
      result.writes.push(nextState);
    }
  };
}

function createPollFixture(request: PollFixtureRequest): PollFixtureResult {
  const state: PollFixtureState = {
    agentPromptCount: 0,
    nowIndex: 0,
    nowMsValue: request.startMs ?? Date.parse(request.nowValues?.[0] ?? '2026-08-01T00:00:00.000Z'),
    sendKeysCount: 0,
    sendTextCount: 0
  };
  const result = {
    escalationWarnings: [],
    rotationWarnings: [],
    warnings: [],
    writes: []
  } satisfies Omit<PollFixtureResult, 'agentPromptCount' | 'dependencies' | 'sendKeysCount' | 'sendTextCount'>;
  return {
    ...result,
    agentPromptCount: (): number => state.agentPromptCount,
    dependencies: createPollDependencies(request, state, result),
    sendKeysCount: (): number => state.sendKeysCount,
    sendTextCount: (): number => state.sendTextCount
  };
}

function makeState(): LivenessState {
  return parseLivenessState(renderLivenessState(nextState(null, quietObservation())), 'fixture');
}

export function createWatchdogSelfTestContext() {
  const repository = initializeRepository();
  const scope: WatchdogScope = { controlRoot: repository.root, workspaceId: 'ws' };
  return {
    agentResultRaw,
    createLockFixture,
    createPollFixture,
    makeState,
    ownerFixtureRaw: (pid: number, startedAt: string): string =>
      `${JSON.stringify({ pid, sessionName: 'issue-master-watchdog', socketPath: 'issue-master-watchdog', startedAt })}\n`,
    quietObservation,
    root: repository.root,
    scope,
    snapshotRaw,
    subdirectoryRoot: repository.subdirectoryRoot,
    wakeObservation,
    worktreeRoot: repository.worktreeRoot
  };
}

export type WatchdogSelfTestContext = ReturnType<typeof createWatchdogSelfTestContext>;

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT,
  parseCurrentDiagnosticsRunEvidence,
  parseDiagnosticsRecord
} from '../pair-orchestrator';
import type { LockOwner, SessionLockEvidence } from '../pair-orchestrator';

import { commandResultWithRetry, parseRunStatusRead, readDiagnosticsWithinBoundary } from './liveness-boundaries';
import { reconcileLanesForHost } from './lane-activation';
import { parseLivenessState } from './liveness-codec';
import type { CommandRequest, JsonValue, LivenessState, WarningRecord } from './liveness-model';
import {
  BoundaryParseError,
  CURRENT_RUN_DIAGNOSTICS_BYTE_LIMIT,
  CommandExecutionError,
  HERDR_TIMEOUT_MS
} from './liveness-model';
import {
  issueMasterWorkspaceDirectory,
  livenessStatePath,
  readLivenessExtension,
  readPersistedLivenessState,
  renderLivenessState,
  replacePersistedLivenessState,
  updateLivenessExtension,
  updatePersistedLivenessState,
  updatePersistedLivenessStateWithResult
} from './liveness-persistence';
import {
  emptyLaneReconcileState,
  LANE_ABSENCE_GRACE_MS,
  LANE_LAUNCH_RETRY_MS,
  parseLaneReconcileState,
  writeLaneReconcileState,
  type LaneReconcileState
} from './lane-reconciliation';
import { assert, nextState, parseJson } from './liveness-policy';
import { assertThrows, baseObservation, FIXTURE_WORKSPACE_ID } from './liveness-self-test-fixtures';

const SUPERVISION_START = '2026-08-01T00:00:00.000Z';

function assertDiagnosticsParsing(): void {
  const parsed = parseDiagnosticsRecord(
    '{"reference":"d1","kind":"bench","timestamp":"2026-08-01T00:00:00.000Z","pair":"fixture","tabId":"tab-1","target":"issue:fixture","benchStateKeyFingerprint":"abc","resumePolicy":"state-change-only"}',
    'diagnostics'
  );
  assert('kind' in parsed && parsed.kind === 'bench', 'expected bench diagnostics parsing');
}

function assertCommandRetryBoundaries(): void {
  const warnings: WarningRecord[] = [];
  const request: CommandRequest = {
    args: ['api', 'snapshot'],
    command: 'herdr',
    cwd: 'D:/repo',
    timeoutMs: HERDR_TIMEOUT_MS
  };
  let attempts = 0;
  const retried = commandResultWithRetry(
    request,
    'herdr',
    (current: CommandRequest): string => {
      attempts += 1;
      if (attempts === 1) throw new CommandExecutionError(current, 1, '', 'retry me', 'non-zero exit');
      return 'ok';
    },
    (record: WarningRecord): void => {
      warnings.push(record);
    }
  );
  assert(
    retried === 'ok' && attempts === 2 && warnings.length === 1 && warnings[0]?.boundary === 'herdr',
    'expected one structured retry warning before success'
  );
  let parseAttempts = 0;
  assertThrows(
    () =>
      commandResultWithRetry(request, 'lifecycle', (): string => {
        parseAttempts += 1;
        throw new BoundaryParseError('json', 'status-read', 'bad');
      }),
    'status-read'
  );
  assert(parseAttempts === 1, 'expected parse failures to skip retry');
}

function assertRunStatusBoundaries(): void {
  assertThrows(
    () =>
      parseRunStatusRead(
        JSON.stringify({
          phase: 'C-ready',
          runStatusFilePath: 'issues/open/sample/run-status.yaml',
          slug: 'sample',
          status: { next_step: 'repair.nope', protocol: 'completion-records/v2', records: {} },
          statusState: 'present',
          terminalSentence: 'fixture'
        }),
        'status-read'
      ),
    'next_step'
  );
  assertThrows(
    () =>
      parseRunStatusRead(
        JSON.stringify({
          phase: 'C-ready',
          runStatusFilePath: 'issues/open/sample/run-status.yaml',
          slug: 'sample',
          status: {
            merge_verdicts: { c: 'merge-ready' },
            next_step: 'check.review',
            protocol: 'completion-records/v2',
            records: {}
          },
          statusState: 'present',
          terminalSentence: 'fixture'
        }),
        'status-read'
      ),
    'unexpected key(s): c'
  );
}

function assertLivenessStateInvariants(deliveredDeadman: LivenessState): void {
  const baseline = JSON.parse(renderLivenessState(nextState(null, baseObservation([])))) as LivenessState;
  const baselineLane = baseline.lanes[FIXTURE_WORKSPACE_ID];
  assertThrows(
    () =>
      parseLivenessState(
        JSON.stringify({
          ...baseline,
          lanes: {
            ...baseline.lanes,
            [FIXTURE_WORKSPACE_ID]: {
              ...baselineLane,
              issueMaster: {
                paneId: 'pane-im',
                revision: 1,
                selection: 'matched',
                sessionId: null,
                stateChangeSeq: 1,
                status: 'idle',
                tabId: 'tab-im'
              }
            }
          }
        }),
        'illegal-matched'
      ),
    'fully populated'
  );
  assertThrows(
    () =>
      parseLivenessState(
        JSON.stringify({ ...baseline, health: { kind: 'dead', reasons: ['absent'] } }),
        'illegal-health'
      ),
    'expected aggregate degraded health'
  );
  const delivered = JSON.parse(renderLivenessState(deliveredDeadman)) as {
    lanes: Record<string, Record<string, JsonValue>>;
  };
  const deliveredLane = delivered.lanes[FIXTURE_WORKSPACE_ID];
  assertThrows(
    () =>
      parseLivenessState(
        JSON.stringify({
          ...delivered,
          lanes: {
            ...delivered.lanes,
            [FIXTURE_WORKSPACE_ID]: { ...deliveredLane, lastWake: null }
          }
        }),
        'illegal-delivery'
      ),
    'lastWake must match the last successful delivery fingerprint'
  );
  assertThrows(
    () =>
      parseLivenessState(
        JSON.stringify({
          ...delivered,
          lanes: {
            ...delivered.lanes,
            [FIXTURE_WORKSPACE_ID]: {
              ...deliveredLane,
              lastSuccessfullyDeliveredActionFingerprint: null
            }
          }
        }),
        'illegal-last-success'
      ),
    'must match the last successful delivery fingerprint'
  );
}

function assertSupervisionHealthRoundTrip(): void {
  const healthy = nextState(null, {
    ...baseObservation([]),
    health: { kind: 'ok', reasons: [] },
    lanes: {},
    targets: []
  });
  const parsed = parseLivenessState(
    renderLivenessState({
      ...healthy,
      health: { kind: 'dead', reasons: ['dead:supervision-watchdog-unrecoverable'] }
    }),
    'supervision health round trip'
  );
  assert(
    Object.keys(parsed.lanes).length === 0 &&
      parsed.health.kind === 'dead' &&
      parsed.health.reasons.join('|') === 'dead:supervision-watchdog-unrecoverable',
    'expected supervision dead health to round trip without a workspace lane'
  );
}

function serializedPersist(events: string[]): typeof updatePersistedLivenessStateWithResult {
  return <T>(
    controlRoot: string,
    workspaceId: string,
    apply: (current: LivenessState | null) => { state: LivenessState; result: T }
  ): { state: LivenessState; result: T } => {
    const result = updatePersistedLivenessStateWithResult(controlRoot, workspaceId, (current) => {
      events.push('ledger-read');
      const updated = apply(current);
      events.push('decision');
      return updated;
    });
    events.push('write');
    return result;
  };
}

async function runSerializedLaneHost(request: {
  events: string[];
  launches: string[];
  liveOwner: LockOwner;
  now: string;
  persist: typeof updatePersistedLivenessStateWithResult;
  root: string;
  stateLockPath: string;
  workspaceId: string;
}): Promise<Awaited<ReturnType<typeof reconcileLanesForHost>>> {
  return reconcileLanesForHost(
    {
      controlRoot: request.root,
      graceMs: LANE_ABSENCE_GRACE_MS,
      paneId: 'pane-serialized',
      socketPath: null,
      workspaceId: request.workspaceId
    },
    {
      lockEvidence: (lane): SessionLockEvidence => {
        assert(!fs.existsSync(request.stateLockPath), 'expected lane evidence before the state lock');
        request.events.push(`evidence:${lane}`);
        return lane === 'driver' ? { kind: 'absent' } : { kind: 'live', owner: request.liveOwner };
      },
      launch: (lane): void => {
        request.events.push(`launch:${lane}`);
        request.launches.push(lane);
        const committed = readPersistedLivenessState(request.root, request.workspaceId);
        assert(
          committed !== null &&
            parseLaneReconcileState(committed.extensions).lanes.driver.last_launch_at === request.now,
          'expected the launch callback to observe the committed ledger'
        );
      },
      now: (): string => request.now,
      persist: request.persist,
      warn: (): void => {}
    }
  );
}

export async function assertSerializedLaneReconcile(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lane-reconcile-serialized-'));
  const workspaceId = 'workspace-serialized';
  const launchAtMs = Date.parse(SUPERVISION_START) + LANE_ABSENCE_GRACE_MS + LANE_LAUNCH_RETRY_MS;
  const launchAt = new Date(launchAtMs).toISOString();
  const events: string[] = [];
  const launches: string[] = [];
  const stateLockPath = path.join(issueMasterWorkspaceDirectory(root, workspaceId), 'state-update.lock');
  try {
    const previous = nextState(null, baseObservation([]));
    const empty = emptyLaneReconcileState();
    const initialLedger: LaneReconcileState = {
      ...empty,
      lanes: {
        ...empty.lanes,
        driver: {
          ...empty.lanes.driver,
          absent_since: SUPERVISION_START,
          consecutive_failures: 1,
          last_launch_at: SUPERVISION_START
        }
      }
    };
    updatePersistedLivenessState(root, workspaceId, (): LivenessState => ({
      ...previous,
      extensions: writeLaneReconcileState(previous.extensions, initialLedger)
    }));
    const liveOwner: LockOwner = {
      diagnosticsRunId: null,
      execRoot: root,
      ownership: { kind: 'session-owned', sessionId: 'session-serialized' },
      pairHostKind: 'watch',
      paneId: 'pane-serialized',
      pid: 4242,
      sessionName: 'pair-watch',
      socketPath: 'socket-serialized',
      startedAt: SUPERVISION_START,
      workspaceId
    };
    const persist = serializedPersist(events);
    const host = (): Promise<Awaited<ReturnType<typeof reconcileLanesForHost>>> =>
      runSerializedLaneHost({
        events,
        launches,
        liveOwner,
        now: launchAt,
        persist,
        root,
        stateLockPath,
        workspaceId
      });
    const first = await host();
    const second = await host();
    const firstPersisted = readPersistedLivenessState(root, workspaceId);
    const secondPersisted = readPersistedLivenessState(root, workspaceId);
    if (firstPersisted === null || secondPersisted === null) throw new Error('expected serialized liveness state');
    const firstLedger = parseLaneReconcileState(firstPersisted.extensions);
    const secondLedger = parseLaneReconcileState(secondPersisted.extensions);
    assert(
      first.decision.launches.join('|') === 'driver' &&
        launches.join('|') === 'driver' &&
        firstLedger.lanes.driver.last_launch_at === launchAt &&
        firstLedger.lanes.driver.consecutive_failures === 2,
      'expected one serialized launch to commit its retry state'
    );
    assert(
      second.decision.launches.length === 0 &&
        secondLedger.lanes.driver.last_launch_at === launchAt &&
        secondLedger.lanes.driver.consecutive_failures === 2,
      'expected the next serialized decision to retain the committed retry state'
    );
    assert(
      events.join('|') ===
        'evidence:driver|evidence:watchdog|ledger-read|decision|write|launch:driver|evidence:driver|evidence:watchdog|ledger-read|decision|write',
      `expected serialized host ordering, got ${events.join('|')}`
    );
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
}

function assertDiagnosticsLimits(): void {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-liveness-'));
  const filePath = path.join(directory, 'diagnostics.jsonl');
  const line = (index: number, pair = 'fixture'): string =>
    `{"reference":"d${index}","kind":"bench","timestamp":"2026-08-01T00:00:00.000Z","pair":"${pair}","tabId":"tab-1","target":"issue:fixture","benchStateKeyFingerprint":"abc","resumePolicy":"state-change-only"}`;
  const read = (): ReturnType<typeof readDiagnosticsWithinBoundary> =>
    readDiagnosticsWithinBoundary(filePath, CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT);
  try {
    const longRun = Array.from({ length: 5_000 }, (_, index) => line(index + 1));
    fs.writeFileSync(filePath, `${longRun.join('\n')}\n`, 'utf8');
    const tail = read();
    assert(
      tail.kind === 'available' && tail.raw?.split('\n').length === CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT,
      'expected a long healthy run to retain the latest 512 records'
    );
    assert(tail.raw?.startsWith(line(4_489)) === true && tail.raw.endsWith(line(5_000)), 'expected latest tail order');

    const exactly = Array.from({ length: CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT }, (_, index) => line(index + 1));
    fs.writeFileSync(filePath, `${exactly.join('\r\n')}\r\n`, 'utf8');
    assert(read().kind === 'available', 'expected exactly 512 CRLF records to remain legal');

    fs.writeFileSync(filePath, `not-json\n${exactly.join('\n')}\n`, 'utf8');
    const historicalMalformed = read();
    assert(historicalMalformed.kind === 'available', 'expected malformed history before the window to be discarded');
    if (historicalMalformed.kind === 'available') {
      const evidence = parseCurrentDiagnosticsRunEvidence(
        { pid: 1, runId: 'run', filePath },
        historicalMalformed.raw,
        CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT
      );
      assert(evidence.kind === 'records', 'expected retained records after malformed history to parse');
    }

    fs.writeFileSync(filePath, `${line(1)}\n{"partial":`, 'utf8');
    const torn = read();
    assert(torn.kind === 'available' && torn.raw === line(1), 'expected an unterminated final record to be dropped');

    const multibyte = line(1, `${'a'.repeat(4_050)}🙂`);
    fs.writeFileSync(filePath, `\n${multibyte}\n\n`, 'utf8');
    const utf8 = read();
    assert(utf8.kind === 'available' && utf8.raw?.includes('🙂') === true, 'expected split UTF-8 chunks to decode');

    fs.writeFileSync(filePath, `${'x'.repeat(CURRENT_RUN_DIAGNOSTICS_BYTE_LIMIT + 1)}\n`, 'utf8');
    assert(read().kind === 'overflow', 'expected bounded diagnostics byte overflow detection');
  } finally {
    fs.rmSync(directory, { force: true, recursive: true });
  }
}

export function runStateUpdateFixture(): void {
  const extensionIndex = process.argv.indexOf('--state-update-extension');
  if (extensionIndex >= 0) {
    const [controlRoot, workspaceId, namespace, raw] = process.argv.slice(extensionIndex + 1, extensionIndex + 5);
    updateLivenessExtension(controlRoot, workspaceId, namespace, (): JsonValue =>
      parseJson(raw, 'state update fixture')
    );
    return;
  }
  const primaryIndex = process.argv.indexOf('--state-update-primary');
  if (primaryIndex >= 0) {
    const [controlRoot, workspaceId, stalePrimaryPath] = process.argv.slice(primaryIndex + 1, primaryIndex + 4);
    replacePersistedLivenessState(
      controlRoot,
      workspaceId,
      parseLivenessState(fs.readFileSync(stalePrimaryPath, 'utf8'), stalePrimaryPath)
    );
  }
}

async function runConcurrentUpdates(entryPath: string, root: string, stalePrimaryPath: string): Promise<void> {
  const children = [
    Bun.spawn(
      [
        process.execPath,
        entryPath,
        '--state-update-extension',
        root,
        FIXTURE_WORKSPACE_ID,
        'fixture',
        JSON.stringify({ metric: 1 })
      ],
      { stderr: 'pipe', stdout: 'pipe', windowsHide: true }
    ),
    Bun.spawn(
      [
        process.execPath,
        entryPath,
        '--state-update-extension',
        root,
        FIXTURE_WORKSPACE_ID,
        'other',
        JSON.stringify({ preserved: true })
      ],
      { stderr: 'pipe', stdout: 'pipe', windowsHide: true }
    ),
    Bun.spawn([process.execPath, entryPath, '--state-update-primary', root, FIXTURE_WORKSPACE_ID, stalePrimaryPath], {
      stderr: 'pipe',
      stdout: 'pipe',
      windowsHide: true
    })
  ];
  const statuses = await Promise.all(children.map((child) => child.exited));
  const failures = await Promise.all(
    children.map(async (child, index): Promise<string[]> =>
      statuses[index] === 0 ? [] : [await new Response(child.stderr).text()]
    )
  );
  assert(failures.flat().length === 0, `expected concurrent state updater success: ${failures.flat().join(' | ')}`);
}

async function assertSerializedStateUpdates(entryPath: string): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-liveness-state-'));
  try {
    const initial = nextState(null, baseObservation([]));
    updatePersistedLivenessState(root, FIXTURE_WORKSPACE_ID, (): LivenessState => initial);
    const primaryUpdate = { ...initial, boardFingerprint: 'updated-primary', extensions: {} };
    const stalePrimaryPath = path.join(root, 'stale-primary.json');
    fs.writeFileSync(stalePrimaryPath, renderLivenessState(primaryUpdate), 'utf8');
    await runConcurrentUpdates(entryPath, root, stalePrimaryPath);
    const persisted = readPersistedLivenessState(root, FIXTURE_WORKSPACE_ID);
    assert(persisted?.boardFingerprint === 'updated-primary', 'expected serialized primary state replacement');
    assert(
      JSON.stringify(persisted.extensions.fixture) === JSON.stringify({ metric: 1 }),
      'expected primary replacement to preserve extension updates'
    );
    assert(
      JSON.stringify(persisted.extensions.other) === JSON.stringify({ preserved: true }),
      'expected concurrent unrelated extension namespace preservation'
    );
    assert(
      JSON.stringify(readLivenessExtension(root, FIXTURE_WORKSPACE_ID, 'fixture')) === JSON.stringify({ metric: 1 }),
      'expected unrelated extension namespace preservation'
    );
    assertThrows(
      () =>
        updateLivenessExtension(path.join(root, 'missing'), FIXTURE_WORKSPACE_ID, 'fixture', (): JsonValue => ({
          metric: 2
        })),
      'Expected initialized issue-master liveness state'
    );
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
}

function assertWorkspaceScopedPersistence(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-liveness-workspaces-'));
  try {
    const initial = nextState(null, baseObservation([]));
    const pathA = livenessStatePath(root, 'workspace-a');
    const pathB = livenessStatePath(root, 'workspace-b');
    assert(pathA !== pathB, 'expected distinct per-workspace liveness state paths');
    fs.mkdirSync(path.join(issueMasterWorkspaceDirectory(root, 'workspace-a'), 'state-update.lock'), {
      recursive: true
    });
    updatePersistedLivenessState(root, 'workspace-b', (): LivenessState => ({
      ...initial,
      boardFingerprint: 'workspace-b'
    }));
    assert(
      readPersistedLivenessState(root, 'workspace-b')?.boardFingerprint === 'workspace-b' &&
        readPersistedLivenessState(root, 'workspace-a') === null,
      'expected a held workspace-a state lock to leave workspace-b writes uncontended and isolated'
    );
    assertThrows(
      () => updatePersistedLivenessState(root, 'workspace-a', (): LivenessState => initial),
      'Timed out acquiring liveness state update lock'
    );
    fs.rmdirSync(path.join(issueMasterWorkspaceDirectory(root, 'workspace-a'), 'state-update.lock'));
    updatePersistedLivenessState(root, 'workspace-a', (): LivenessState => initial);
    assert(
      readPersistedLivenessState(root, 'workspace-a')?.boardFingerprint === initial.boardFingerprint &&
        readPersistedLivenessState(root, 'workspace-b')?.boardFingerprint === 'workspace-b',
      'expected workspace state files to persist independently under one control root'
    );
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
}

export async function runLivenessDiagnosticsSelfTests(
  entryPath: string,
  deliveredDeadman: LivenessState
): Promise<void> {
  assertDiagnosticsParsing();
  assertCommandRetryBoundaries();
  assertRunStatusBoundaries();
  assertLivenessStateInvariants(deliveredDeadman);
  assertSupervisionHealthRoundTrip();
  await assertSerializedLaneReconcile();
  assertDiagnosticsLimits();
  await assertSerializedStateUpdates(entryPath);
  assertWorkspaceScopedPersistence();
}

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { ActivePairTarget } from '../lifecycle';
import {
  diagnosticsRunIdFromNow,
  OrchestratorRefusalError,
  processStartedAtCommand,
  sessionLockIdentity,
  type DiscoveredPair,
  type NonCurrentRunStatusRead
} from '../pair-orchestrator';

import {
  commandResultWithRetry,
  diagnosticsDirectory,
  executeProcessStartedAt,
  executeTargetStatusRead,
  observeDriver,
  parseRunStatusRead,
  processStartedAt
} from './liveness-boundaries';
import { artifactSources, observeTarget, parseObservedPairFile } from './liveness-observation';
import type { CommandExecutor, CommandRequest, ObservationEffects, WarningRecord } from './liveness-model';
import { CommandExecutionError } from './liveness-model';
import { assert } from './liveness-policy';
import { normalizePath } from './path-normalization';

// A pid that is never allocated on either platform, so the probe always reports it as gone.
const GONE_PID = 999991;

const DRIVER_WORKSPACE = 'workspace-1';

const STATUS_REQUEST: CommandRequest = {
  command: 'bun',
  args: ['issues/.scripts/lifecycle.ts', 'status-read', 'issue', 'sample'],
  cwd: 'D:/repo',
  timeoutMs: 15_000
};

function nonCurrentStatusRaw(verdict: NonCurrentRunStatusRead['verdict']): string {
  const status =
    verdict === 'legacy'
      ? { protocol: 'completion-records/v1', next_step: 'implementation.execute', records: {} }
      : verdict === 'unsupported-future'
        ? { protocol: 'completion-records/v9', content: { future: true } }
        : undefined;
  return JSON.stringify({
    slug: 'sample',
    phase: 'I-ready',
    runStatusFilePath: 'issues/open/sample/run-status.yaml',
    verdict,
    drivable: false,
    remedy: { action: 'repair' },
    diagnostic: { field: 'protocol', message: verdict },
    ...(status === undefined ? {} : { status })
  });
}

function currentStatusRaw(statusState: 'absent' | 'present'): string {
  return JSON.stringify({
    slug: 'sample',
    phase: 'I-ready',
    runStatusFilePath: 'issues/open/sample/run-status.yaml',
    statusState,
    status:
      statusState === 'absent'
        ? null
        : { protocol: 'completion-records/v2', next_step: 'implementation.execute', records: {} },
    terminalSentence: statusState === 'absent' ? null : 'fixture'
  });
}

function assertStatusBoundaryClassification(): void {
  for (const verdict of ['malformed', 'legacy', 'unsupported-future'] as const) {
    let invocations = 0;
    const warnings: WarningRecord[] = [];
    const raw = nonCurrentStatusRaw(verdict);
    const result = commandResultWithRetry(
      STATUS_REQUEST,
      'lifecycle',
      (request): string =>
        executeTargetStatusRead(request, (): string => {
          invocations += 1;
          throw new CommandExecutionError(request, 1, raw, 'status diagnostic', 'non-zero exit');
        }),
      (warning): void => {
        warnings.push(warning);
      }
    );
    const parsed = parseRunStatusRead(result, 'classified-status');
    assert(
      parsed !== null && !('statusState' in parsed) && parsed.verdict === verdict,
      `expected classified ${verdict} result`
    );
    assert(invocations === 1 && warnings.length === 0, `expected one quiet ${verdict} invocation`);
  }
}

function assertUnclassifiedStatusFailure(raw: string, status: number | null): void {
  let invocations = 0;
  const warnings: WarningRecord[] = [];
  let observed: CommandExecutionError | null = null;
  try {
    commandResultWithRetry(
      STATUS_REQUEST,
      'lifecycle',
      (request): string =>
        executeTargetStatusRead(request, (): string => {
          invocations += 1;
          throw new CommandExecutionError(request, status, raw, 'status stderr', 'status failed');
        }),
      (warning): void => {
        warnings.push(warning);
      }
    );
  } catch (error) {
    if (error instanceof CommandExecutionError) observed = error;
    else throw error;
  }
  assert(observed !== null, 'expected unclassified status failure');
  assert(invocations === 2 && warnings.length === 1, 'expected warning, retry, and final failure');
  assert(
    observed.request === STATUS_REQUEST &&
      observed.status === status &&
      observed.stdout === raw &&
      observed.stderr === 'status stderr',
    'expected full final command evidence'
  );
}

function assertFatalStatusNeighbors(): void {
  assertUnclassifiedStatusFailure('{invalid', 1);
  assertUnclassifiedStatusFailure(currentStatusRaw('present'), 1);
  assertUnclassifiedStatusFailure(currentStatusRaw('absent'), 1);
  assertUnclassifiedStatusFailure(nonCurrentStatusRaw('malformed'), 2);
  assertUnclassifiedStatusFailure('', null);
}

const ARTIFACT_TARGET: ActivePairTarget = {
  target: 'issue',
  slug: 'sample',
  phase: 'I-ready',
  stateFilePath: 'issues/open/sample/state.yaml',
  controlRoot: 'D:/repo',
  pairRoot: 'issues/open/sample',
  pairFilePath: 'issues/open/sample/pair.yaml',
  artifactRoot: 'issues/open/sample',
  sharedArtifactPaths: []
};

function discoveredPair(tabId: string): DiscoveredPair {
  const pane = (slot: 'a' | 'b') => ({
    slot,
    runtime: slot === 'a' ? ('claude' as const) : ('pi' as const),
    sessionId: `session-${slot}`,
    status: 'idle' as const,
    paneId: `pane-${slot}`,
    tabId,
    workspaceId: 'workspace',
    cwd: 'D:/repo',
    rect: { height: 1, width: 1, x: slot === 'a' ? 0 : 1, y: 0 }
  });
  return {
    tabId,
    workspaceId: 'workspace',
    label: 'sample',
    repoRoot: 'D:/repo',
    protocol: 1,
    version: '1',
    slots: { a: pane('a'), b: pane('b') }
  };
}

function targetObservationRequest(readText: (filePath: string) => string): Parameters<typeof observeTarget>[0] {
  const effects: ObservationEffects = {
    now: (): string => '2026-08-04T00:00:00.000Z',
    observeClaimantProcesses: () => [],
    readSessionDeclarations: () => [],
    readText,
    readTargetStatus: () => parseRunStatusRead(currentStatusRaw('present'), 'current target fixture'),
    resolveGitRoot: (): null => null,
    resolveProcessCwd: (): null => null,
    runHerdr: (): string => ''
  };
  return {
    config: undefined,
    controlRoot: 'D:/repo',
    driver: { coverage: [], cursor: null, kind: 'absent', pid: null, reason: 'watch-process-missing', runId: null },
    effects,
    pairByLabel: new Map(),
    readSurface: (): never => {
      throw new Error('unexpected surface read');
    },
    target: ARTIFACT_TARGET
  };
}

function assertAbsentStatusObservation(): void {
  const request = targetObservationRequest((): never => {
    throw new Error('unexpected artifact read after absent status');
  });
  const result = observeTarget({
    ...request,
    effects: { ...request.effects, readTargetStatus: (): null => null }
  });
  assert(
    result.quietReason === 'degraded:status-read' &&
      result.containment === null &&
      result.authorizedActions.length === 0,
    'expected absent status to remain an ordinary degraded observation with no authorized actions'
  );
}

function assertContainmentPrecedence(): void {
  const duplicatePairs = new Map([['sample', [discoveredPair('tab-1'), discoveredPair('tab-2')]]]);
  const artifact = observeTarget({
    ...targetObservationRequest((filePath): string => {
      if (filePath.endsWith(path.join('implementation', 'b.md')))
        throw Object.assign(new Error('artifact denied'), { code: 'EACCES' });
      return '# fixture';
    }),
    pairByLabel: duplicatePairs
  });
  assert(artifact.containment?.kind === 'artifact-read', 'expected artifact containment before pair matching');
  const pairRequest = targetObservationRequest((filePath): string =>
    filePath.endsWith('pair.yaml') ? 'a: [malformed\n' : '# fixture'
  );
  const pair = observeTarget({
    ...pairRequest,
    effects: {
      ...pairRequest.effects,
      readTargetStatus: () => ({
        slug: 'sample',
        phase: 'D-merge',
        runStatusFilePath: 'issues/open/sample/run-status.yaml',
        statusState: 'present',
        status: {
          kind: 'versioned-v2',
          protocol: 'completion-records/v2',
          next_step: 'merge.execute',
          get records(): never {
            throw new Error('artifact parser reached after pair containment');
          },
          merge_verdicts: { a: 'merge-ready', b: 'merge-ready' }
        },
        terminalSentence: 'merge.execute complete'
      })
    },
    pairByLabel: duplicatePairs,
    target: { ...ARTIFACT_TARGET, phase: 'D-merge' }
  });
  assert(
    pair.containment?.kind === 'pair-file-parse',
    'expected pair containment before artifact parsing, pair matching, and reduction'
  );
}

function assertReducerFailurePropagates(): void {
  const request = targetObservationRequest((filePath): string =>
    filePath.endsWith('pair.yaml') ? '{}\n' : '# fixture'
  );
  let observed: Error | null = null;
  try {
    observeTarget({
      ...request,
      effects: {
        ...request.effects,
        readTargetStatus: () => ({
          slug: 'sample',
          phase: 'D-merge',
          runStatusFilePath: 'issues/open/sample/run-status.yaml',
          statusState: 'present',
          status: {
            kind: 'versioned-v2',
            protocol: 'completion-records/v2',
            next_step: 'merge.execute',
            records: {},
            merge_verdicts: { a: 'merge-ready', b: 'merge-ready' }
          },
          terminalSentence: 'merge.execute complete'
        })
      },
      target: { ...ARTIFACT_TARGET, phase: 'D-merge' }
    });
  } catch (error) {
    if (error instanceof Error) observed = error;
    else throw error;
  }
  assert(observed?.message === 'Expected merge gate for merge release decision', 'expected reducer failure to escape');
}

function assertArtifactContainment(): void {
  for (const code of ['ENOENT', 'EACCES', 'EPERM'] as const) {
    const reads: string[] = [];
    const result = artifactSources('D:/repo', ARTIFACT_TARGET, (filePath): string => {
      reads.push(filePath);
      if (filePath.endsWith(path.join('implementation', 'b.md'))) {
        throw Object.assign(new Error(`cannot read ${code}`), { code });
      }
      return '# fixture';
    });
    assert(
      result.kind === 'unreadable' &&
        result.containment.code === code &&
        result.containment.path.endsWith(path.join('implementation', 'b.md')) &&
        result.containment.message === `cannot read ${code}`,
      `expected exact ${code} artifact containment`
    );
    assert(
      new Set(reads).size === reads.length && reads.length === 5,
      'expected one ordered read per reached artifact'
    );
  }
  let propagated = false;
  try {
    artifactSources('D:/repo', ARTIFACT_TARGET, (filePath): string => {
      if (filePath.endsWith(path.join('planning', 'a.md'))) throw Object.assign(new Error('io'), { code: 'EIO' });
      return '# fixture';
    });
  } catch (error) {
    propagated = error instanceof Error && error.message === 'io';
  }
  assert(propagated, 'expected unlisted artifact errno to propagate');
}

function assertPairFileContainment(): void {
  const contained = parseObservedPairFile('a: [malformed\n', 'issues/open/sample/pair.yaml');
  const incompatible = parseObservedPairFile('a:\n  role: strategist\n', 'issues/open/sample/pair.yaml');
  assert(
    contained.kind === 'contained' &&
      contained.containment.kind === 'pair-file-parse' &&
      contained.containment.path === 'issues/open/sample/pair.yaml' &&
      contained.containment.message.length > 0 &&
      incompatible.kind === 'contained',
    'expected pair-record-incompatible parse containment'
  );
  assert(parseObservedPairFile('{}\n', 'issues/open/sample/pair.yaml').kind === 'parsed', 'expected valid pair parse');
  for (const error of [new OrchestratorRefusalError('pair-unbound', 'other refusal'), new Error('arbitrary')]) {
    let propagated: Error | null = null;
    try {
      parseObservedPairFile('{}\n', 'issues/open/sample/pair.yaml', (): never => {
        throw error;
      });
    } catch (caught) {
      if (caught instanceof Error) propagated = caught;
      else throw caught;
    }
    assert(propagated === error, 'expected nonmatching pair parser failure to propagate');
  }
}

function assertMisconfiguredObserver(driverRoot: string): void {
  delete process.env.HERDR_SOCKET_PATH;
  const misconfigured = observeDriver(driverRoot, DRIVER_WORKSPACE);
  assert(
    misconfigured.kind === 'degraded' && misconfigured.reason === 'socket-path-missing',
    `expected a missing HERDR_SOCKET_PATH to degrade observation rather than claim an absent driver, got ${JSON.stringify(misconfigured)}`
  );

  process.env.HERDR_SOCKET_PATH = path.join(driverRoot, 'sessions', 'absent', 'herdr.sock');
  const unlocked = observeDriver(driverRoot, DRIVER_WORKSPACE);
  assert(
    unlocked.kind === 'absent' && unlocked.reason === 'watch-process-missing' && unlocked.pid === null,
    `expected no session lock to report an absent driver from lock evidence, got ${JSON.stringify(unlocked)}`
  );
}

function assertDeadOwnerProbe(): void {
  // Lock owners are routinely dead (crash/kill restart), and this path runs the real platform probe
  // rather than a stub: a probe that errors instead of reporting "gone" would take the whole watchdog
  // cycle down here.
  assert(
    processStartedAt(GONE_PID) === undefined,
    'expected the real started-at probe to report a dead pid as gone rather than throwing'
  );

  // The real probe above only exercises this host's platform branch, so pin both: POSIX signals a
  // gone process by exiting 1, win32 by printing nothing, and a genuine command failure must stay a
  // failure on either.
  const goneRequest = processStartedAtCommand(GONE_PID);
  const exitOne: CommandExecutor = (): string => {
    throw new CommandExecutionError(goneRequest, 1, '', '', 'non-zero exit');
  };
  assert(
    executeProcessStartedAt(goneRequest, 'linux', exitOne) === '',
    'expected a POSIX probe exit status of 1 to report a gone process rather than throwing'
  );
  assert(
    executeProcessStartedAt(goneRequest, 'win32', (): string => '') === '',
    'expected empty win32 probe output to report a gone process'
  );

  let win32FailureStayedFatal = false;
  try {
    executeProcessStartedAt(goneRequest, 'win32', exitOne);
  } catch (error) {
    win32FailureStayedFatal = error instanceof CommandExecutionError;
  }
  assert(
    win32FailureStayedFatal,
    'expected a win32 probe command failure to stay a command failure rather than read as a gone process'
  );
}

function withLockDirectory(driverRoot: string, sessionName: string, body: (socketPath: string) => void): void {
  const socketPath = path.join(driverRoot, 'sessions', sessionName, 'herdr.sock');
  const identity = sessionLockIdentity(socketPath, os.tmpdir(), DRIVER_WORKSPACE);
  fs.mkdirSync(identity.directory, { recursive: true });
  process.env.HERDR_SOCKET_PATH = socketPath;
  try {
    body(identity.directory);
  } finally {
    fs.rmSync(identity.directory, { recursive: true, force: true });
  }
}

function assertStaleOwner(driverRoot: string): void {
  withLockDirectory(driverRoot, 'stale', (directory) => {
    const staleOwner = {
      pid: GONE_PID,
      startedAt: '2026-08-02T00:00:00.0000000Z',
      sessionName: 'stale',
      socketPath: path.join(driverRoot, 'sessions', 'stale', 'herdr.sock'),
      execRoot: normalizePath(driverRoot)
    };
    fs.writeFileSync(path.join(directory, 'owner.json'), `${JSON.stringify(staleOwner)}\n`, 'utf8');
    const stale = observeDriver(driverRoot, DRIVER_WORKSPACE);
    assert(
      stale.kind === 'absent' && stale.reason === 'watch-process-missing',
      `expected a stale lock whose owner process is gone to report an absent driver, got ${JSON.stringify(stale)}`
    );
  });
}

function assertLegacyOwner(driverRoot: string): void {
  withLockDirectory(driverRoot, 'legacy', (directory) => {
    const legacyOwner = {
      pid: process.pid,
      startedAt: 'Sunday, August 2, 2026 17:30:30',
      sessionName: 'legacy',
      socketPath: path.join(driverRoot, 'sessions', 'legacy', 'herdr.sock')
    };
    fs.writeFileSync(path.join(directory, 'owner.json'), `${JSON.stringify(legacyOwner)}\n`, 'utf8');
    const legacy = observeDriver(driverRoot, DRIVER_WORKSPACE);
    assert(
      legacy.kind === 'absent' && legacy.reason === 'watch-process-missing',
      `expected a pre-exec-root lock to read as absent at the observer during deploy rollover, got ${JSON.stringify(legacy)}`
    );
  });
}

function assertLiveOwnerObservations(driverRoot: string): void {
  withLockDirectory(driverRoot, 'live', (directory) => {
    const ownerPath = path.join(directory, 'owner.json');
    const foreignOwner = {
      pid: process.pid,
      startedAt: processStartedAt(process.pid) ?? '',
      sessionName: 'live',
      socketPath: path.join(driverRoot, 'sessions', 'live', 'herdr.sock'),
      execRoot: normalizePath(path.join(driverRoot, 'other-repo'))
    };
    fs.writeFileSync(ownerPath, `${JSON.stringify(foreignOwner)}\n`, 'utf8');
    const foreign = observeDriver(driverRoot, DRIVER_WORKSPACE);
    assert(
      foreign.kind === 'absent' && foreign.reason === 'watch-process-missing',
      `expected a live driver owned by another control root to read as absent here, got ${JSON.stringify(foreign)}`
    );

    // Same live owner, this control root: evidence quality degrades rather than claiming absence.
    const localOwner = { ...foreignOwner, execRoot: normalizePath(driverRoot) };
    fs.writeFileSync(ownerPath, `${JSON.stringify(localOwner)}\n`, 'utf8');
    const localDegraded = observeDriver(driverRoot, DRIVER_WORKSPACE);
    assert(
      localDegraded.kind === 'degraded' && localDegraded.reason === 'diagnostics-run-missing',
      `expected a live local driver with no diagnostics run file to degrade rather than read absent, got ${JSON.stringify(localDegraded)}`
    );

    // The issue's acceptance case: live lock evidence joined to this driver's own diagnostics run
    // file must observe live with pid, run id and coverage. Without it every executing observation
    // case is negative, so a regression back to a permanently absent driver would stay green.
    const runDirectory = diagnosticsDirectory(driverRoot, DRIVER_WORKSPACE);
    fs.mkdirSync(runDirectory, { recursive: true });
    // Built by the production run-id builder rather than a hand-encoded filename, and dated after the
    // owner's start so sub-millisecond truncation in the platform probe cannot flip the ordering
    // selectCurrentDiagnosticsRunFile applies.
    const liveRunId = diagnosticsRunIdFromNow(new Date(Date.parse(localOwner.startedAt) + 1_000), process.pid);
    fs.writeFileSync(
      path.join(runDirectory, `${liveRunId}.jsonl`),
      '{"reference":"d1","kind":"bench","timestamp":"2026-08-01T00:00:00.000Z","pair":"fixture","tabId":"tab-1","target":"issue:fixture","benchStateKeyFingerprint":"bench","resumePolicy":"state-change-only"}\n',
      'utf8'
    );
    const live = observeDriver(driverRoot, DRIVER_WORKSPACE);
    assert(
      live.kind === 'live' &&
        live.pid === process.pid &&
        live.runId === liveRunId &&
        live.cursor === 'd1' &&
        live.coverage.length === 1 &&
        live.coverage[0]?.targetKey === 'issue:fixture',
      `expected a live local driver with its own diagnostics run file to be observed live with pid, run id and coverage, got ${JSON.stringify(live)}`
    );
  });
}

// Driver observation is a per-workspace world: a driver that is live only for workspace B must
// never satisfy workspace A's observation.
function assertWorkspaceScopedDriver(driverRoot: string): void {
  const socketPath = path.join(driverRoot, 'sessions', 'workspaces', 'herdr.sock');
  const identityB = sessionLockIdentity(socketPath, os.tmpdir(), 'workspace-b');
  fs.mkdirSync(identityB.directory, { recursive: true });
  process.env.HERDR_SOCKET_PATH = socketPath;
  try {
    const ownerB = {
      pid: process.pid,
      startedAt: processStartedAt(process.pid) ?? '',
      sessionName: identityB.sessionName,
      socketPath,
      workspaceId: 'workspace-b',
      execRoot: normalizePath(driverRoot)
    };
    fs.writeFileSync(path.join(identityB.directory, 'owner.json'), `${JSON.stringify(ownerB)}\n`, 'utf8');
    const runDirectoryB = diagnosticsDirectory(driverRoot, 'workspace-b');
    fs.mkdirSync(runDirectoryB, { recursive: true });
    const runIdB = diagnosticsRunIdFromNow(new Date(Date.parse(ownerB.startedAt) + 1_000), process.pid);
    fs.writeFileSync(path.join(runDirectoryB, `${runIdB}.jsonl`), '', 'utf8');
    const liveB = observeDriver(driverRoot, 'workspace-b');
    assert(
      liveB.kind === 'live' && liveB.runId === runIdB,
      `expected workspace B's driver to observe live from its own lock evidence, got ${JSON.stringify(liveB)}`
    );
    const absentA = observeDriver(driverRoot, 'workspace-a');
    assert(
      absentA.kind === 'absent' && absentA.reason === 'watch-process-missing',
      `expected workspace A to ignore a driver that is live only for workspace B, got ${JSON.stringify(absentA)}`
    );
  } finally {
    fs.rmSync(identityB.directory, { recursive: true, force: true });
  }
}

export function runLivenessObservationSelfTests(): void {
  const driverRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-driver-'));
  const previousSocketPath = process.env.HERDR_SOCKET_PATH;
  try {
    assertMisconfiguredObserver(driverRoot);
    assertDeadOwnerProbe();
    assertStatusBoundaryClassification();
    assertFatalStatusNeighbors();
    assertAbsentStatusObservation();
    assertArtifactContainment();
    assertPairFileContainment();
    assertContainmentPrecedence();
    assertReducerFailurePropagates();
    assertStaleOwner(driverRoot);
    assertLegacyOwner(driverRoot);
    assertLiveOwnerObservations(driverRoot);
    assertWorkspaceScopedDriver(driverRoot);
  } finally {
    if (previousSocketPath === undefined) delete process.env.HERDR_SOCKET_PATH;
    else process.env.HERDR_SOCKET_PATH = previousSocketPath;
    fs.rmSync(driverRoot, { recursive: true, force: true });
  }
}

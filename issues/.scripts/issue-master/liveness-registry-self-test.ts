import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import { processTableCommand, type SessionSnapshot } from '../pair-orchestrator';
import { parseLivenessState } from './liveness-codec';
import type { BoardObservation, DriverObservation } from './liveness-model';
import { BoundaryParseError, CommandExecutionError } from './liveness-model';
import { deriveHealth, nextState, targetFingerprint } from './liveness-policy';
import { normalizePath } from './path-normalization';
import { renderLivenessState } from './liveness-persistence';
import { baseObservation, FIXTURE_WORKSPACE_ID, knownV1Fixture } from './liveness-self-test-fixtures';
import {
  decodeSessionRegistrySegment,
  encodeSessionRegistrySegment,
  parseSessionDeclaration,
  renderSessionDeclaration
} from './session-registry-codec';
import {
  claimantMatchesProcess,
  classifySessionDeclarations,
  readSessionDeclarations
} from './session-registry-persistence';
import { SESSION_REGISTRY_PROTOCOL, type SessionDeclaration } from './session-registry-model';
import {
  observeProcessTable,
  PROCESS_OBSERVATION_ATTEMPTS,
  selectDurableClaudeClaimant,
  type ProcessObservation
} from './session-registry-process';
import { classifyIssueMasterTopology, deriveLaneHealth, workspaceIssueMasterLane } from './liveness-ownership';
import { observeBoard } from './liveness-observation';
import type { ObservationEffects } from './liveness-model';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertBoundaryFailure(operation: () => void, message: string): void {
  try {
    operation();
  } catch (error) {
    assert(error instanceof BoundaryParseError, message);
    return;
  }
  throw new Error(message);
}

function declaration(sessionId: string, declaredAt: string, pid = 9): SessionDeclaration {
  return {
    sessionId,
    workspaceId: 'workspace-a',
    paneId: 'pane-a',
    cwd: 'D:/repo',
    declaredAt,
    claimantPid: pid,
    claimantStartedAt: '2026-08-01T00:00:00.000Z',
    claimantExecutable: 'claude'
  };
}

function assertCodecAndPathBoundaries(successor: SessionDeclaration): void {
  assert(
    parseSessionDeclaration(renderSessionDeclaration(successor), 'fixture').sessionId === 'successor',
    'expected registry round trip'
  );
  assertBoundaryFailure(
    () => parseSessionDeclaration(JSON.stringify({ protocol: 'session-registry/v2', ...successor }), 'future'),
    'expected unknown registry protocol refusal'
  );
  assertBoundaryFailure(
    () =>
      parseSessionDeclaration(
        JSON.stringify({ protocol: SESSION_REGISTRY_PROTOCOL, ...successor, extra: true }),
        'extra'
      ),
    'expected extra registry field refusal'
  );
  assertBoundaryFailure(
    () =>
      parseSessionDeclaration(
        JSON.stringify({ protocol: SESSION_REGISTRY_PROTOCOL, ...successor, claimantExecutable: undefined }),
        'missing'
      ),
    'expected missing registry field refusal'
  );
  const encoded = encodeSessionRegistrySegment('../workspace/pane');
  assert(!encoded.includes('.') && !encoded.includes('/'), 'expected traversal-safe registry segment');
  assert(decodeSessionRegistrySegment(encoded) === '../workspace/pane', 'expected safe segment round trip');
  assertBoundaryFailure(
    () => decodeSessionRegistrySegment('../workspace'),
    'expected unchecked traversal segment refusal'
  );
}

function assertSelectionRules(predecessor: SessionDeclaration, successor: SessionDeclaration): void {
  const selected = classifySessionDeclarations([predecessor, successor], (): boolean => true);
  assert(
    selected.kind === 'selected' && selected.declaration.sessionId === 'successor',
    'expected clear successor selection'
  );
  const older = declaration('older', '2026-07-31T23:59:59.000Z');
  const ordered = classifySessionDeclarations([successor, older, predecessor], (): boolean => true);
  assert(ordered.kind === 'selected' && ordered.declaration.sessionId === 'successor', 'expected older claim to lose');
  const ambiguous = classifySessionDeclarations(
    [predecessor, declaration('nested', '2026-08-01T00:00:01.000Z', 10)],
    (): boolean => true
  );
  assert(ambiguous.kind === 'ambiguous-claimant', 'expected distinct claimant ambiguity');
  const tied = classifySessionDeclarations(
    [successor, declaration('successor', successor.declaredAt), declaration('tied', successor.declaredAt)],
    (): boolean => true
  );
  assert(tied.kind === 'ambiguous-claimant', 'expected latest timestamp tie to fail closed');
  const mismatch = classifySessionDeclarations([predecessor], (): boolean => false);
  assert(mismatch.kind === 'claimant-mismatch', 'expected claimant mismatch');
}

function processFixture(): ProcessObservation {
  return {
    rows: [
      { pid: 30, parentPid: 20, startedAt: 'hook-start', executable: 'bun' },
      { pid: 20, parentPid: 10, startedAt: 'shell-start', executable: 'bash' },
      { pid: 10, parentPid: 1, startedAt: 'claimant-start', executable: '/usr/bin/claude' }
    ]
  };
}

function assertProcessBoundaries(predecessor: SessionDeclaration): void {
  const claimant = selectDurableClaudeClaimant(processFixture(), 30);
  assert(claimant?.pid === 10 && claimant.executable === '/usr/bin/claude', 'expected durable Claude claimant');
  assert(
    selectDurableClaudeClaimant({ rows: [{ pid: 30, parentPid: 1, startedAt: 'hook', executable: 'claude' }] }, 30) ===
      null,
    'expected hook process rejection'
  );
  assert(
    selectDurableClaudeClaimant(
      {
        rows: [
          { pid: 30, parentPid: 20, startedAt: 'job', executable: 'bun' },
          { pid: 20, parentPid: 1, startedAt: 'shell', executable: 'bash' }
        ]
      },
      30
    ) === null,
    'expected inherited background job without a claimant to fail closed'
  );
  assertBoundaryFailure(
    () =>
      selectDurableClaudeClaimant(
        {
          rows: [
            { pid: 30, parentPid: 20, startedAt: 'hook', executable: 'bun' },
            { pid: 20, parentPid: 30, startedAt: 'shell', executable: 'bash' }
          ]
        },
        30
      ),
    'expected process ancestry cycle refusal'
  );
  assert(!claimantMatchesProcess(predecessor, undefined), 'expected dead claimant refusal');
  assert(
    !claimantMatchesProcess(predecessor, { pid: 9, startedAt: 'reused', executable: 'claude' }),
    'expected reused pid refusal'
  );
  assert(
    !claimantMatchesProcess(predecessor, { pid: 9, startedAt: predecessor.claimantStartedAt, executable: 'other' }),
    'expected executable mismatch refusal'
  );
}

function assertProcessTableParsing(): void {
  const rejectWarn = (line: string): void => {
    throw new Error(`unexpected process observation warning: ${line}`);
  };
  const posix = observeProcessTable(
    {
      warn: rejectWarn,
      run: (request): string => {
        assert(request.timeoutMs === 5_000, 'expected bounded POSIX process observation');
        return ' 30 20 Fri Aug  1 00:00:00 2026 bun\n 20 10 Fri Aug  1 00:00:00 2026 bash\n';
      }
    },
    'linux'
  );
  assert(posix.rows.length === 2 && posix.rows[0].parentPid === 20, 'expected POSIX process-table parse');
  const windows = observeProcessTable(
    {
      warn: rejectWarn,
      run: (request): string => {
        assert(request.timeoutMs === 5_000, 'expected bounded Windows process observation');
        return JSON.stringify({
          ProcessId: 30,
          ParentProcessId: 20,
          CreationDate: '2026-08-01T00:00:00.000Z',
          Name: 'claude.exe'
        });
      }
    },
    'win32'
  );
  assert(windows.rows[0].executable === 'claude.exe', 'expected Windows process-table parse');
  let parseRuns = 0;
  assertBoundaryFailure(
    () =>
      observeProcessTable(
        {
          warn: rejectWarn,
          run: (): string => {
            parseRuns += 1;
            return JSON.stringify({
              ProcessId: 30,
              ParentProcessId: 20,
              CreationDate: '2026-08-01T00:00:00.000Z',
              Name: 'claude.exe',
              Extra: true
            });
          }
        },
        'win32'
      ),
    'expected extra Windows process field refusal'
  );
  assert(parseRuns === 1, 'expected no retry on a parse refusal');
  let timedOut = false;
  let exhaustedRuns = 0;
  const exhaustedWarnings: string[] = [];
  try {
    observeProcessTable({
      warn: (line): void => {
        exhaustedWarnings.push(line);
      },
      run: (request): string => {
        exhaustedRuns += 1;
        throw new CommandExecutionError(request, null, '', '', 'timed out');
      }
    });
  } catch (error) {
    timedOut = error instanceof CommandExecutionError && error.request.timeoutMs === 5_000;
  }
  assert(timedOut, 'expected typed process observation timeout');
  assert(exhaustedRuns === PROCESS_OBSERVATION_ATTEMPTS, 'expected every observation attempt before raising');
  assert(
    exhaustedWarnings.length === PROCESS_OBSERVATION_ATTEMPTS - 1 &&
      exhaustedWarnings.every((line) => line.includes('"boundary":"process-table"')),
    'expected a structured warning per failed non-final attempt'
  );
  let transientRuns = 0;
  const transientWarnings: string[] = [];
  const recovered = observeProcessTable(
    {
      warn: (line): void => {
        transientWarnings.push(line);
      },
      run: (request): string => {
        transientRuns += 1;
        if (transientRuns === 1) throw new CommandExecutionError(request, null, '', '', 'spawnSync powershell ETIMEDOUT');
        return JSON.stringify({
          ProcessId: 30,
          ParentProcessId: 20,
          CreationDate: '2026-08-01T00:00:00.000Z',
          Name: 'claude.exe'
        });
      }
    },
    'win32'
  );
  assert(recovered.rows[0].pid === 30, 'expected recovery after a transient observation timeout');
  assert(transientRuns === 2 && transientWarnings.length === 1, 'expected one warned retry before recovery');
  assert(processTableCommand('win32', 900).command === 'powershell', 'expected Windows process command fixture');
}

function workspaceSnapshot(): SessionSnapshot {
  const workspaces = [
    { workspaceId: 'workspace-a', paneId: 'pane-a', tabId: 'tab-a', sessionId: 'recognized-a' },
    { workspaceId: 'workspace-b', paneId: 'pane-b', tabId: 'tab-b', sessionId: 'recognized-b' }
  ];
  return {
    id: 'fixture',
    agents: workspaces.map((workspace) => ({
      agent: 'claude',
      cwd: 'D:/repo',
      paneId: workspace.paneId,
      revision: 1,
      sessionId: workspace.sessionId,
      stateChangeSeq: 1,
      status: 'idle',
      tabId: workspace.tabId,
      workspaceId: workspace.workspaceId
    })),
    layouts: workspaces.map((workspace) => ({
      panes: [{ paneId: workspace.paneId, rect: { height: 1, width: 1, x: 0, y: 0 } }],
      tabId: workspace.tabId,
      workspaceId: workspace.workspaceId
    })),
    paneIds: workspaces.map((workspace) => workspace.paneId),
    protocol: 1,
    tabs: workspaces.map((workspace) => ({
      label: 'ISSUE-MASTER',
      tabId: workspace.tabId,
      workspaceId: workspace.workspaceId
    })),
    version: '1'
  };
}

// gitRoot returns normalizePath output while callers pass controlRoot raw; the topology
// comparison must normalize both sides or real lanes classify wrong-root (on win32 the
// drive-letter case alone breaks raw equality).
function assertTopologyRootNormalization(): void {
  const snapshot = workspaceSnapshot();
  assert(
    classifyIssueMasterTopology({
      controlRoot: 'D:/repo/',
      resolveGitRoot: (): string => normalizePath('D:/repo'),
      resolveProcessCwd: (): string => 'D:/repo',
      snapshot,
      workspaceId: 'workspace-a'
    }).selection === 'matched',
    'expected a normalized git root to match an unnormalized controlRoot'
  );
  if (process.platform === 'win32')
    assert(
      classifyIssueMasterTopology({
        controlRoot: 'D:/Repo',
        resolveGitRoot: (): string => 'd:\\repo',
        resolveProcessCwd: (): string => 'D:/repo',
        snapshot,
        workspaceId: 'workspace-a'
      }).selection === 'matched',
      'expected win32 topology matching to ignore path case'
    );
}

// Root ownership must come from the live process's working directory, not the
// snapshot's pane-level cwd: the pane attribute records where the shell was opened
// and never changes, so an agent started in the control root from a pane opened
// elsewhere would otherwise classify wrong-root permanently.
function assertProcessCwdOwnership(): void {
  const paneOpenedElsewhere = {
    ...workspaceSnapshot(),
    agents: workspaceSnapshot().agents.map((agent) => ({ ...agent, cwd: 'D:/elsewhere' }))
  };
  const divergent = classifyIssueMasterTopology({
    controlRoot: 'D:/repo',
    resolveGitRoot: (cwd): string | null => (cwd === 'D:/repo' ? 'D:/repo' : null),
    resolveProcessCwd: (): string => 'D:/repo',
    snapshot: paneOpenedElsewhere,
    workspaceId: 'workspace-a'
  });
  assert(
    divergent.selection === 'matched' && divergent.rootRefusal === null,
    'expected an agent process working in the control root to match despite divergent pane provenance'
  );
  const wrongRoot = classifyIssueMasterTopology({
    controlRoot: 'D:/repo',
    resolveGitRoot: (cwd): string | null => (cwd === 'D:/other' ? 'D:/other' : null),
    resolveProcessCwd: (): string => 'D:/other',
    snapshot: workspaceSnapshot(),
    workspaceId: 'workspace-a'
  });
  assert(
    wrongRoot.selection === 'wrong-root' &&
      wrongRoot.rootRefusal?.processCwd === 'D:/other' &&
      wrongRoot.rootRefusal.controlRoot === 'D:/repo',
    'expected an agent process working elsewhere to refuse with legible cwd evidence'
  );
  assert(
    deriveLaneHealth(wrongRoot, { kind: 'absent' }, ['wrong-root']).kind === 'dead',
    'expected a genuine wrong-root process verdict to stay dead'
  );
  const inconclusive = classifyIssueMasterTopology({
    controlRoot: 'D:/repo',
    resolveGitRoot: (): never => {
      throw new Error('inconclusive process cwd must not resolve a git root');
    },
    resolveProcessCwd: (): null => null,
    snapshot: workspaceSnapshot(),
    workspaceId: 'workspace-a'
  });
  assert(
    inconclusive.selection === 'root-inconclusive' &&
      inconclusive.rootRefusal?.processCwd === null &&
      inconclusive.rootRefusal.controlRoot === 'D:/repo',
    'expected an unavailable process cwd to classify inconclusive, not wrong-root'
  );
  assert(
    deriveLaneHealth(inconclusive, { kind: 'absent' }, ['root-inconclusive']).kind === 'ambiguous',
    'expected an inconclusive ownership verdict to invite retry instead of reading dead'
  );
  const refusalRoundTrip = parseLivenessState(
    renderLivenessState(
      nextState(null, {
        ...baseObservation([]),
        lanes: {
          [FIXTURE_WORKSPACE_ID]: {
            degradedReasons: ['wrong-root'],
            health: { kind: 'dead', reasons: ['wrong-root'] },
            identity: { kind: 'absent' },
            issueMaster: wrongRoot
          }
        },
        health: { kind: 'dead', reasons: [`${FIXTURE_WORKSPACE_ID}:wrong-root`] }
      })
    ),
    'wrong-root-refusal-roundtrip'
  );
  const persistedRefusal = refusalRoundTrip.lanes[FIXTURE_WORKSPACE_ID].issueMaster.rootRefusal;
  assert(
    persistedRefusal?.processCwd === 'D:/other' && persistedRefusal.controlRoot === 'D:/repo',
    'expected root-refusal evidence to survive a persisted lane-state round trip'
  );
}

function assertWorkspaceClassification(): void {
  const snapshot = workspaceSnapshot();
  const topology = (workspaceId: string, source = snapshot) =>
    classifyIssueMasterTopology({
      controlRoot: 'D:/repo',
      resolveGitRoot: (): string => 'D:/repo',
      resolveProcessCwd: (): string => 'D:/repo',
      snapshot: source,
      workspaceId
    });
  assert(topology('workspace-a').selection === 'matched', 'expected workspace-a topology');
  assert(topology('workspace-b').selection === 'matched', 'expected workspace-b topology');
  assert(
    topology('workspace-a', {
      ...snapshot,
      tabs: [...snapshot.tabs, { label: 'ISSUE-MASTER', tabId: 'tab-extra', workspaceId: 'workspace-a' }]
    }).selection === 'duplicate-tabs',
    'expected same-workspace duplicate topology'
  );
  const zeroAgents = topology('workspace-a', {
    ...snapshot,
    agents: snapshot.agents.filter((agent) => agent.workspaceId !== 'workspace-a')
  });
  assert(
    zeroAgents.selection === 'absent' && zeroAgents.tabId === 'tab-a',
    'expected a zero-agent issue-master tab to classify absent with tab evidence'
  );
  const zeroAgentHealth = deriveLaneHealth(zeroAgents, { kind: 'absent' }, ['absent']);
  assert(zeroAgentHealth.kind === 'dead', 'expected a zero-agent lane to read dead rather than ambiguous');
  const zeroAgentRoundTrip = parseLivenessState(
    renderLivenessState(
      nextState(null, {
        ...baseObservation([]),
        lanes: {
          [FIXTURE_WORKSPACE_ID]: {
            degradedReasons: ['absent'],
            health: zeroAgentHealth,
            identity: { kind: 'absent' },
            issueMaster: zeroAgents
          }
        },
        health: { kind: 'dead', reasons: [`${FIXTURE_WORKSPACE_ID}:absent`] }
      })
    ),
    'zero-agent-absent-roundtrip'
  );
  assert(
    zeroAgentRoundTrip.lanes[FIXTURE_WORKSPACE_ID].issueMaster.selection === 'absent' &&
      zeroAgentRoundTrip.lanes[FIXTURE_WORKSPACE_ID].issueMaster.tabId === 'tab-a',
    'expected absent selection with tab evidence to round trip through the codec'
  );

  const selected = declaration('selected-a', '2026-08-01T00:00:02.000Z');
  const selectedLane = workspaceIssueMasterLane({
    claimantProcesses: [
      {
        executable: selected.claimantExecutable,
        pid: selected.claimantPid,
        startedAt: selected.claimantStartedAt
      }
    ],
    controlRoot: 'D:/repo',
    readDeclarations: (): readonly SessionDeclaration[] => [selected],
    resolveGitRoot: (): string => 'D:/repo',
    resolveProcessCwd: (): string => 'D:/repo',
    snapshot,
    workspaceId: 'workspace-a'
  });
  assert(
    selectedLane.identity.kind === 'selected' &&
      selectedLane.degradedReasons.includes('degraded:session-registry-recognition-mismatch'),
    'expected registry-selected identity with non-blocking recognition mismatch'
  );
  const absentLane = workspaceIssueMasterLane({
    claimantProcesses: [],
    controlRoot: 'D:/repo',
    readDeclarations: (): readonly SessionDeclaration[] => [],
    resolveGitRoot: (): string => 'D:/repo',
    resolveProcessCwd: (): string => 'D:/repo',
    snapshot,
    workspaceId: 'workspace-b'
  });
  assert(
    absentLane.identity.kind === 'absent' && absentLane.health.kind === 'degraded',
    'expected registry-absent matched lane to be degraded and non-deliverable'
  );
  const mismatchLane = workspaceIssueMasterLane({
    claimantProcesses: [],
    controlRoot: 'D:/repo',
    readDeclarations: (): readonly SessionDeclaration[] => [selected],
    resolveGitRoot: (): string => 'D:/repo',
    resolveProcessCwd: (): string => 'D:/repo',
    snapshot,
    workspaceId: 'workspace-a'
  });
  assert(
    mismatchLane.identity.kind === 'claimant-mismatch' && mismatchLane.health.kind === 'degraded',
    'expected claimant mismatch to fail closed without reporting dead topology'
  );
}

function twoWorkspaceSnapshotRaw(cwd: string): string {
  const workspaces = [
    { workspaceId: 'workspace-a', paneId: 'pane-a', tabId: 'tab-a', sessionId: 'session-a' },
    { workspaceId: 'workspace-b', paneId: 'pane-b', tabId: 'tab-b', sessionId: 'session-b' }
  ];
  return JSON.stringify({
    id: '1',
    result: {
      snapshot: {
        agents: workspaces.map((workspace) => ({
          agent: 'claude',
          agent_session: { value: workspace.sessionId },
          agent_status: 'idle',
          cwd,
          pane_id: workspace.paneId,
          revision: 1,
          state_change_seq: 1,
          tab_id: workspace.tabId,
          workspace_id: workspace.workspaceId
        })),
        layouts: workspaces.map((workspace) => ({
          panes: [{ pane_id: workspace.paneId, rect: { height: 1, width: 1, x: 0, y: 0 } }],
          tab_id: workspace.tabId,
          workspace_id: workspace.workspaceId
        })),
        panes: workspaces.map((workspace) => ({ pane_id: workspace.paneId })),
        protocol: 1,
        tabs: workspaces.map((workspace) => ({
          label: 'ISSUE-MASTER',
          tab_id: workspace.tabId,
          workspace_id: workspace.workspaceId
        })),
        version: '1'
      },
      type: 'session_snapshot'
    }
  });
}

function assertSingleLaneBoardObservation(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-lane-scope-'));
  try {
    assert(Bun.spawnSync({ cmd: ['git', 'init'], cwd: root }).exitCode === 0, 'expected lane-scope git initialization');
    fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
    fs.writeFileSync(
      path.join(root, 'issues', 'config.yaml'),
      'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
      'utf8'
    );
    const effects: ObservationEffects = {
      now: (): string => '2026-08-01T00:00:00.000Z',
      observeClaimantProcesses: () => [],
      readSessionDeclarations: () => [],
      readText: (filePath: string): never => {
        throw new Error(`unexpected lane-scope text read ${filePath}`);
      },
      readTargetStatus: (): never => {
        throw new Error('unexpected lane-scope target status read');
      },
      resolveGitRoot: (): string => root,
      resolveProcessCwd: (): string => root,
      runHerdr: (args): string => {
        if (args.length === 2 && args[0] === 'api' && args[1] === 'snapshot') return twoWorkspaceSnapshotRaw(root);
        throw new Error(`unexpected lane-scope command ${JSON.stringify(args)}`);
      }
    };
    const observation = observeBoard(root, 'workspace-a', null, effects);
    assert(
      Object.keys(observation.lanes).join(',') === 'workspace-a' &&
        observation.lanes['workspace-a'].issueMaster.selection === 'matched',
      'expected board observation to build exactly the scoped workspace lane'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

async function assertConcurrentAtomicWrites(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'session-registry-'));
  const moduleUrl = pathToFileURL(path.resolve(import.meta.dir, 'session-registry-persistence.ts')).href;
  const declarations = [
    declaration('concurrent-a', '2026-08-01T00:00:02.000Z'),
    declaration('concurrent-b', '2026-08-01T00:00:03.000Z')
  ];
  try {
    const children = declarations.map((entry) => {
      const source = `import { writeSessionDeclaration } from ${JSON.stringify(moduleUrl)}; writeSessionDeclaration(${JSON.stringify(root)}, ${JSON.stringify(entry)}, 2000);`;
      return Bun.spawn({ cmd: [process.execPath, '-e', source], stdout: 'pipe', stderr: 'pipe' });
    });
    const statuses = await Promise.all(children.map((child) => child.exited));
    const errors = await Promise.all(children.map((child) => new Response(child.stderr).text()));
    assert(
      statuses.every((status) => status === 0),
      `expected concurrent writes to succeed: ${errors.join('|')}`
    );
    const written = readSessionDeclarations(root, declarations[0]);
    assert(written.length === 2, 'expected two complete immutable concurrent candidates');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function assertV1RepositoryHealthConversion(): void {
  const current = nextState(null, baseObservation([]));
  const v1 = knownV1Fixture(current);
  const degradedDriver = {
    kind: 'degraded' as const,
    coverage: [],
    cursor: null,
    pid: 77,
    reason: 'degraded:driver-fixture',
    runId: 'driver-run'
  };
  const deadConverted = parseLivenessState(
    JSON.stringify({
      ...v1,
      issueMaster: {
        selection: 'absent',
        paneId: null,
        revision: null,
        sessionId: null,
        stateChangeSeq: null,
        status: null,
        tabId: null
      },
      activityFingerprint: null,
      lastActivityAt: null,
      driver: degradedDriver,
      health: { kind: 'dead', reasons: ['absent', 'degraded:driver-fixture', 'degraded:target-fixture'] }
    }),
    'dead-v1'
  );
  assert(
    deadConverted.health.kind === 'degraded' &&
      deadConverted.health.reasons.join('|') === 'degraded:driver-fixture|degraded:target-fixture',
    'expected v1 dead lane evidence to cold start without dropping repository degradation'
  );
  const ambiguousConverted = parseLivenessState(
    JSON.stringify({
      ...v1,
      issueMaster: {
        selection: 'duplicate-tabs',
        paneId: null,
        revision: null,
        sessionId: null,
        stateChangeSeq: null,
        status: null,
        tabId: null
      },
      activityFingerprint: null,
      lastActivityAt: null,
      health: { kind: 'ambiguous', reasons: ['degraded:target-fixture', 'duplicate-tabs'] }
    }),
    'ambiguous-v1'
  );
  assert(
    ambiguousConverted.health.kind === 'degraded' &&
      ambiguousConverted.health.reasons.join('|') === 'degraded:target-fixture',
    'expected v1 ambiguous lane evidence to cold start without dropping target degradation'
  );
  assertBoundaryFailure(
    () =>
      parseLivenessState(
        renderLivenessState({ ...current, driver: degradedDriver, health: { kind: 'ok', reasons: [] } }),
        'driver-reason-omission'
      ),
    'expected v2 aggregate health to require degraded driver evidence'
  );
}

function assertDominantHealthRoundTrip(): void {
  const driver: DriverObservation = {
    coverage: [],
    cursor: null,
    kind: 'degraded',
    pid: 4,
    reason: 'degraded:driver-transport-unconfirmed',
    runId: 'run'
  };
  const targetReason = 'degraded:target-fixture';
  for (const kind of ['dead', 'ambiguous'] as const) {
    const base = baseObservation([], 'idle', driver);
    const laneReason = kind === 'dead' ? 'degraded:issue-master-absent' : 'degraded:issue-master-duplicate-tabs';
    const target = { ...base.targets[0], quietReason: targetReason };
    const targets = [{ ...target, targetFingerprint: targetFingerprint(target) }];
    const lanes: BoardObservation['lanes'] = {
      [FIXTURE_WORKSPACE_ID]: {
        degradedReasons: [laneReason],
        health: { kind, reasons: [laneReason] },
        identity: { kind: 'absent' },
        issueMaster: {
          paneId: null,
          revision: null,
          rootRefusal: null,
          selection: kind === 'dead' ? 'absent' : 'duplicate-tabs',
          sessionId: null,
          stateChangeSeq: null,
          status: null,
          tabId: null
        }
      }
    };
    const state = nextState(null, { ...base, driver, health: deriveHealth(lanes, driver, targets), lanes, targets });
    const expectedReasons = [`${FIXTURE_WORKSPACE_ID}:${laneReason}`, driver.reason, targetReason].sort().join('|');
    assert(
      state.health.kind === kind && state.health.reasons.join('|') === expectedReasons,
      `expected ${kind} health to retain lane, driver, and target reasons`
    );
    const parsed = parseLivenessState(renderLivenessState(state), `${kind}-health-roundtrip`);
    assert(
      parsed.health.kind === kind && parsed.health.reasons.join('|') === expectedReasons,
      `expected ${kind} health with degraded reasons to round trip`
    );
  }
}

export async function runLivenessRegistrySelfTests(): Promise<void> {
  const predecessor = declaration('predecessor', '2026-08-01T00:00:00.000Z');
  const successor = declaration('successor', '2026-08-01T00:00:01.000Z');
  assertCodecAndPathBoundaries(successor);
  assertSelectionRules(predecessor, successor);
  assertProcessBoundaries(predecessor);
  assertProcessTableParsing();
  assertWorkspaceClassification();
  assertProcessCwdOwnership();
  assertTopologyRootNormalization();
  assertSingleLaneBoardObservation();
  assertV1RepositoryHealthConversion();
  assertDominantHealthRoundTrip();
  await assertConcurrentAtomicWrites();
  console.log('issue-master registry: self-test passed');
}

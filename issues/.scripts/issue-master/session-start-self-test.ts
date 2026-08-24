import {
  REGISTRATION_HARD_BUDGET_MS,
  runSessionStart,
  tupleIsIssueMasterPane,
  type SessionStartDependencies
} from '../issue-master-session-start';
import {
  activateIssueMaster,
  runIssueMasterActivationSelfTest,
  withManagedWorktreeActivationFixture,
  type IssueMasterActivation
} from './issue-master-activation';
import { SessionRegistryWriteError } from './session-registry-persistence';
import type { ClaimantProcess, SessionTuple } from './session-registry-model';
import type { OperatorClearMarker, RotationState } from './session-rotation-model';
import type { SessionSnapshot } from '../pair-orchestrator';

export function fixtureRotation(): RotationState {
  return {
    kind: 'clear-requested',
    heldEvaluations: 0,
    sourceSessionId: 'old',
    sourcePaneId: 'pane-a',
    baselineHead: 'base',
    predecessorPath: 'HANDOFF-2026-08-01-session9.md',
    expectedPath: 'HANDOFF-2026-08-01-session10.md',
    requestedAt: '2026-08-01T00:00:00.000Z',
    deadlineAt: '2026-08-01T00:20:00.000Z',
    addingCommit: 'abc123',
    observedHead: 'head',
    verifiedAt: '2026-08-01T00:01:00.000Z',
    clearCommand: '/clear',
    clearRequestedAt: '2026-08-01T00:01:01.000Z'
  };
}

export function fixtureInput(source: 'clear' | 'resume' | 'startup'): string {
  return JSON.stringify({
    hook_event_name: 'SessionStart',
    cwd: 'D:/repo/worktree',
    source,
    session_id: 'successor'
  });
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertRegistrationFailureOutputs(dependencies: SessionStartDependencies, writeCount: () => number): void {
  const env = { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' };
  const initialWrites = writeCount();
  const claimantFailure = runSessionStart(fixtureInput('clear'), env, {
    ...dependencies,
    captureClaimant: (): null => null
  });
  assert(claimantFailure.includes('Verified successor handoff'), 'expected truthful output after claimant failure');
  const writeFailure = runSessionStart(fixtureInput('clear'), env, {
    ...dependencies,
    writeDeclaration: (_root, declaration): void => {
      throw new SessionRegistryWriteError('write', declaration, 'fixture write failure');
    }
  });
  assert(writeFailure.includes('Verified successor handoff'), 'expected truthful output after typed write failure');
  assert(writeCount() === initialWrites, 'expected no partial declaration after typed registration failures');
}

function assertRegistrationTiming(dependencies: SessionStartDependencies): void {
  const env = { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' };
  let timeoutCaptureCalls = 0;
  let timeoutWriteCalls = 0;
  const timeoutOutput = runSessionStart(fixtureInput('clear'), env, {
    ...dependencies,
    captureClaimant: (): ClaimantProcess => {
      timeoutCaptureCalls += 1;
      return { pid: 9, startedAt: 'claimant-start', executable: 'claude' };
    },
    now: (() => {
      const values = [0, REGISTRATION_HARD_BUDGET_MS + 1];
      let index = 0;
      return (): number => values[index++];
    })(),
    writeDeclaration: (): void => {
      timeoutWriteCalls += 1;
    }
  });
  assert(timeoutOutput.includes('Verified successor handoff'), 'expected truthful output after registration timeout');
  assert(timeoutCaptureCalls === 1 && timeoutWriteCalls === 0, 'expected one bounded observation and no timeout write');

  const timeouts: number[] = [];
  const warnings: Readonly<Record<string, string | number>>[] = [];
  runSessionStart(fixtureInput('startup'), env, {
    ...dependencies,
    now: (() => {
      const values = [0, 900, 950, 1_101];
      let index = 0;
      return (): number => values[index++];
    })(),
    warn: (record): void => {
      warnings.push(record);
    },
    writeDeclaration: (_root, _declaration, timeoutMs): void => {
      timeouts.push(timeoutMs);
    }
  });
  assert(timeouts.length === 1 && timeouts[0] === 1_100, 'expected lock wait capped inside hard budget');
  assert(
    warnings.some((record) => record.elapsedMs === 1_101),
    'expected target-budget warning evidence'
  );
}

function assertCallerBoundaries(dependencies: SessionStartDependencies): void {
  let captureCalls = 0;
  const isolated = {
    ...dependencies,
    captureClaimant: (): ClaimantProcess => {
      captureCalls += 1;
      return { pid: 9, startedAt: 'claimant-start', executable: 'claude' };
    },
    writeDeclaration: (): void => {}
  };
  assert(runSessionStart(fixtureInput('startup'), {}, isolated) === '', 'expected missing Herdr tuple inactivity');
  assert(captureCalls === 0, 'expected no claimant observation without a Herdr tuple');
  const plain = runSessionStart(
    fixtureInput('clear'),
    { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' },
    isolated
  );
  const wrapper = runSessionStart(
    fixtureInput('clear'),
    {
      HERDR_WORKSPACE_ID: 'workspace-a',
      HERDR_PANE_ID: 'pane-a',
      HERDR_BIN_PATH: 'herdr'
    },
    isolated
  );
  assert(plain === wrapper, 'expected launch environment parity');
  withManagedWorktreeActivationFixture(({ controlRoot, worktreeRoot }) => {
    const declarationRoots: string[] = [];
    const managed = {
      ...isolated,
      activate: activateIssueMaster,
      writeDeclaration: (root: string): void => {
        declarationRoots.push(root);
      }
    };
    const run = (cwd: string, sessionId: string, launchEnv: NodeJS.ProcessEnv): string =>
      runSessionStart(
        JSON.stringify({ cwd, hook_event_name: 'SessionStart', session_id: sessionId, source: 'startup' }),
        launchEnv,
        managed
      );
    const rootOutput = run(controlRoot, 'plain-session', {
      HERDR_PANE_ID: 'pane-a',
      HERDR_WORKSPACE_ID: 'workspace-a'
    });
    const worktreeOutput = run(worktreeRoot, 'wrapper-session', {
      HERDR_BIN_PATH: 'herdr',
      HERDR_PANE_ID: 'pane-a',
      HERDR_WORKSPACE_ID: 'workspace-a'
    });
    assert(
      rootOutput === worktreeOutput && declarationRoots.length === 2 && declarationRoots[0] === declarationRoots[1],
      'expected real control-root and managed-worktree SessionStart calls to share launch semantics'
    );
  });
}

function assertRegistrationBeforeTopologyFailure(
  input: (source: 'clear' | 'resume' | 'startup') => string,
  dependencies: SessionStartDependencies,
  writeCount: () => number
): void {
  const initialWrites = writeCount();
  let topologyFailure = false;
  try {
    runSessionStart(
      input('clear'),
      { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' },
      {
        ...dependencies,
        isIssueMasterTuple: (): boolean => {
          throw new Error('topology fixture failure');
        }
      }
    );
  } catch (error) {
    topologyFailure = error instanceof Error && error.message === 'topology fixture failure';
  }
  assert(topologyFailure && writeCount() === initialWrites + 1, 'expected clear registration before topology failure');
}

function assertWorkspaceLocalClearEvidence(dependencies: SessionStartDependencies): void {
  const env = { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' };
  const higherUnrelatedHandoff = runSessionStart(fixtureInput('clear'), env, {
    ...dependencies,
    listRootFiles: (): readonly string[] => ['HANDOFF-2026-08-01-session10.md', 'HANDOFF-2026-08-01-session11.md'],
    pathExists: (_root, relativePath): boolean => relativePath === 'HANDOFF-2026-08-01-session10.md'
  });
  assert(
    higherUnrelatedHandoff.includes('Verified successor handoff: HANDOFF-2026-08-01-session10.md'),
    'expected workspace-local verified clear evidence to survive a newer unrelated root handoff'
  );
  let rejectedMissingExpectedPath = false;
  try {
    runSessionStart(fixtureInput('clear'), env, { ...dependencies, pathExists: (): boolean => false });
  } catch (error) {
    rejectedMissingExpectedPath = error instanceof Error && error.message.includes('clear evidence mismatch');
  }
  assert(rejectedMissingExpectedPath, 'expected disproven workspace-local clear evidence to fail closed');
}

function assertWorkspaceScopedTupleConfirmation(): void {
  const agent: SessionSnapshot['agents'][number] = {
    agent: 'claude',
    sessionId: 'session-a',
    status: 'idle',
    cwd: 'D:/repo',
    paneId: 'pane-a',
    tabId: 'tab-1',
    workspaceId: 'workspace-a',
    revision: 1,
    stateChangeSeq: 1
  };
  const base: SessionSnapshot = {
    id: 'fixture',
    agents: [agent],
    layouts: [],
    tabs: [{ tabId: 'tab-1', workspaceId: 'workspace-b', label: 'ISSUE-MASTER' }],
    paneIds: ['pane-a'],
    protocol: 1,
    version: 'fixture'
  };
  const tuple: SessionTuple = { workspaceId: 'workspace-a', paneId: 'pane-a' };
  assert(
    !tupleIsIssueMasterPane(base, tuple),
    'expected an ISSUE-MASTER tab in a foreign workspace to not validate the caller tuple'
  );
  assert(
    tupleIsIssueMasterPane(
      { ...base, tabs: [{ tabId: 'tab-1', workspaceId: 'workspace-a', label: 'ISSUE-MASTER' }] },
      tuple
    ),
    'expected the own-workspace ISSUE-MASTER tab to validate the caller tuple'
  );
}

// Deliverable 2's hook half: an issue-master session start confirms its own pane and verifies the
// lane set on every source, not only on a clear, because the non-wrapper start this covers is
// exactly the one no other process observes.
function assertActivationReconcilesLanes(topologyReads: number, laneReconciliations: readonly string[]): void {
  assert(topologyReads === 3, 'expected every issue-master session start to confirm its own pane');
  assert(
    laneReconciliations.join('|') === 'D:/repo|D:/repo|D:/repo',
    'expected every issue-master session start to verify its supervision lane set'
  );
}

// A clear with no root handoff at all still produces context rather than an empty string, and an
// operator clear is recorded for the watchdog even when there is nothing to point the successor at.
function assertNoPointerClearOutput(dependencies: SessionStartDependencies): void {
  const noPointer = runSessionStart(
    fixtureInput('clear'),
    { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' },
    {
      ...dependencies,
      listRootFiles: (): readonly string[] => [],
      readRotation: (): RotationState => ({ kind: 'monitoring', sessionId: 'successor', heldEvaluations: 0 })
    }
  );
  assert(noPointer.includes('No handoff pointer'), 'expected no-pointer handoff output');
}

// The watchdog can only resume an operator-cleared pane if the hook left evidence the clear
// happened. A watchdog-driven clear must NOT leave one: that rotation already delivers its own
// resume, and a marker would make the successor receive two prompts for one clear. The fixture's
// default rotation is `clear-requested`, i.e. a clear the watchdog asked for.
function assertOperatorClearRecording(
  dependencies: SessionStartDependencies,
  recorded: readonly OperatorClearMarker[]
): void {
  const env = { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' };
  const before = recorded.length;
  runSessionStart(fixtureInput('clear'), env, dependencies);
  assert(recorded.length === before, 'expected a watchdog-driven clear to record no operator marker');
  runSessionStart(fixtureInput('clear'), env, {
    ...dependencies,
    readRotation: (): RotationState => ({ kind: 'monitoring', sessionId: 'successor', heldEvaluations: 0 })
  });
  const marker = recorded[before];
  assert(
    recorded.length === before + 1 && marker.paneId === 'pane-a' && marker.workspaceId === 'workspace-a',
    'expected an operator clear to record a marker naming the cleared pane'
  );
}

export function runSessionStartSelfTest(): void {
  runIssueMasterActivationSelfTest();
  assertWorkspaceScopedTupleConfirmation();
  const writes: Parameters<SessionStartDependencies['writeDeclaration']>[1][] = [];
  const warnings: Readonly<Record<string, string | number>>[] = [];
  let topologyReads = 0;
  const laneReconciliations: string[] = [];
  const operatorClears: OperatorClearMarker[] = [];
  const writeCount = (): number => writes.length;
  const dependencies: SessionStartDependencies = {
    recordOperatorClear: (_root: string, marker: OperatorClearMarker): void => void operatorClears.push(marker),
    activate: (): IssueMasterActivation => ({
      kind: 'active',
      controlRoot: 'D:/repo',
      config: {
        issues_root: 'issues',
        scripts_dir: 'issues/.scripts',
        worktree_root: 'issues/worktrees',
        branch_prefix: 'worktree-',
        grounding: 'none'
      }
    }),
    captureClaimant: (): ClaimantProcess => ({ pid: 9, startedAt: '2026-08-01T00:00:00.000Z', executable: 'claude' }),
    reconcileLanes: (controlRoot: string): void => {
      laneReconciliations.push(controlRoot);
    },
    isIssueMasterTuple: (): boolean => {
      topologyReads += 1;
      return true;
    },
    listRootFiles: (): readonly string[] => ['HANDOFF-2026-08-01-session10.md'],
    now: (): number => Date.parse('2026-08-01T00:00:00.000Z'),
    pathExists: (): boolean => true,
    readRotation: (): RotationState => fixtureRotation(),
    warn: (record): void => {
      warnings.push(record);
    },
    writeDeclaration: (_root, declaration): void => {
      writes.push(declaration);
    }
  };
  for (const source of ['startup', 'resume', 'clear'] as const) {
    const output = runSessionStart(
      fixtureInput(source),
      { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' },
      dependencies
    );
    assert(source !== 'clear' || output.includes('Verified successor handoff'), `expected ${source} output contract`);
  }
  assert(writeCount() === 3, 'expected all SessionStart sources to register');
  assertActivationReconcilesLanes(topologyReads, laneReconciliations);
  assert(
    writes.every((entry) => entry.workspaceId === 'workspace-a' && entry.paneId === 'pane-a'),
    'expected tuple registration'
  );
  const unverified = runSessionStart(
    fixtureInput('clear'),
    { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' },
    {
      ...dependencies,
      readRotation: (): RotationState => ({ kind: 'monitoring', sessionId: 'successor', heldEvaluations: 0 })
    }
  );
  assert(unverified.includes('Unverified newest root handoff'), 'expected unverified handoff output');
  assertNoPointerClearOutput(dependencies);
  assertWorkspaceLocalClearEvidence(dependencies);
  assertRegistrationFailureOutputs(dependencies, writeCount);
  assert(warnings.length > 0, 'expected claimant failure warning');
  assertRegistrationTiming(dependencies);
  assertCallerBoundaries(dependencies);
  assertOperatorClearRecording(dependencies, operatorClears);
  assertRegistrationBeforeTopologyFailure(fixtureInput, dependencies, writeCount);
  console.log('issue-master-session-start: self-test passed');
}

#!/usr/bin/env bun

import * as fs from 'node:fs';
import { parseSnapshotEnvelope, type SessionSnapshot } from './pair-orchestrator';
import {
  activateIssueMaster,
  runIssueMasterActivationSelfTest,
  withManagedWorktreeActivationFixture,
  type IssueMasterActivation
} from './issue-master/issue-master-activation';
import { selectDurableClaudeClaimant, observeProcessTable } from './issue-master/session-registry-process';
import { SessionRegistryWriteError, writeSessionDeclaration } from './issue-master/session-registry-persistence';
import type { ClaimantProcess, SessionTuple } from './issue-master/session-registry-model';
import { highestRootHandoff, type RotationState } from './issue-master-session-rotation';
import { readPersistedLivenessState } from './issue-master-liveness';
import { BoundaryParseError as RegistryBoundaryParseError, CommandExecutionError } from './issue-master/liveness-model';

const REGISTRATION_HARD_BUDGET_MS = 2_000;
const REGISTRATION_TARGET_MS = 1_000;

interface SessionStartInput {
  readonly cwd: string;
  readonly sessionId: string;
  readonly source: 'clear' | 'resume' | 'startup';
}

export interface SessionStartDependencies {
  readonly activate: (cwd: string) => IssueMasterActivation;
  readonly captureClaimant: (hookPid: number) => ClaimantProcess | null;
  readonly isIssueMasterTuple: (controlRoot: string, tuple: SessionTuple) => boolean;
  readonly listRootFiles: (controlRoot: string) => readonly string[];
  readonly now: () => number;
  readonly pathExists: (controlRoot: string, relativePath: string) => boolean;
  readonly readRotation: (controlRoot: string, tuple: SessionTuple) => RotationState;
  readonly warn: (record: Readonly<Record<string, string | number>>) => void;
  readonly writeDeclaration: (
    controlRoot: string,
    declaration: Parameters<typeof writeSessionDeclaration>[1],
    timeoutMs: number
  ) => void;
}

class BoundaryParseError extends Error {
  constructor(source: string, message: string) {
    super(`session-start boundary error at ${source}: ${message}`);
    this.name = 'BoundaryParseError';
  }
}

class SessionRegistrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SessionRegistrationError';
  }
}

function asObject(value: unknown, source: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new BoundaryParseError(source, 'expected an object');
  return value as Record<string, unknown>;
}

function asString(value: unknown, source: string): string {
  if (typeof value !== 'string' || value.length === 0)
    throw new BoundaryParseError(source, 'expected a non-empty string');
  return value;
}

function parseInput(raw: string): SessionStartInput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    if (error instanceof SyntaxError) throw new BoundaryParseError('stdin', error.message);
    throw error;
  }
  const record = asObject(parsed, 'stdin');
  if (asString(record.hook_event_name, 'stdin.hook_event_name') !== 'SessionStart')
    throw new BoundaryParseError('stdin.hook_event_name', 'expected SessionStart');
  const source = asString(record.source, 'stdin.source');
  if (source !== 'startup' && source !== 'clear' && source !== 'resume')
    throw new BoundaryParseError('stdin.source', 'expected startup, clear, or resume');
  return {
    cwd: asString(record.cwd, 'stdin.cwd'),
    sessionId: asString(record.session_id, 'stdin.session_id'),
    source
  };
}

export function tupleIsIssueMasterPane(snapshot: SessionSnapshot, tuple: SessionTuple): boolean {
  const agent = snapshot.agents.find(
    (candidate) => candidate.workspaceId === tuple.workspaceId && candidate.paneId === tuple.paneId
  );
  return (
    agent !== undefined &&
    snapshot.tabs.find((tab) => tab.workspaceId === tuple.workspaceId && tab.tabId === agent.tabId)?.label ===
      'ISSUE-MASTER'
  );
}

function defaultDependencies(): SessionStartDependencies {
  return {
    activate: activateIssueMaster,
    captureClaimant: (hookPid: number): ClaimantProcess | null =>
      selectDurableClaudeClaimant(observeProcessTable(), hookPid),
    isIssueMasterTuple: (controlRoot: string, tuple: SessionTuple): boolean => {
      const raw = Bun.spawnSync({ cmd: [process.env.HERDR_BIN_PATH ?? 'herdr', 'api', 'snapshot'], cwd: controlRoot });
      if (raw.exitCode !== 0)
        throw new Error(`Unable to read Herdr topology for SessionStart ${new TextDecoder().decode(raw.stderr)}`);
      return tupleIsIssueMasterPane(
        parseSnapshotEnvelope(new TextDecoder().decode(raw.stdout), 'herdr api snapshot'),
        tuple
      );
    },
    listRootFiles: (controlRoot: string): readonly string[] => fs.readdirSync(controlRoot),
    now: (): number => Date.now(),
    pathExists: (controlRoot: string, relativePath: string): boolean => fs.existsSync(`${controlRoot}/${relativePath}`),
    readRotation: (controlRoot: string, tuple: SessionTuple): RotationState =>
      readPersistedLivenessState(controlRoot, tuple.workspaceId)?.lanes?.[tuple.workspaceId]?.rotation ?? {
        kind: 'monitoring',
        sessionId: null
      },
    warn: (record: Readonly<Record<string, string | number>>): void => console.warn(JSON.stringify(record)),
    writeDeclaration: writeSessionDeclaration
  };
}

function tupleFromEnvironment(env: NodeJS.ProcessEnv): SessionTuple | null {
  const workspaceId = env.HERDR_WORKSPACE_ID;
  const paneId = env.HERDR_PANE_ID;
  return workspaceId === undefined || workspaceId.length === 0 || paneId === undefined || paneId.length === 0
    ? null
    : { workspaceId, paneId };
}

type VerifiedClearStartState = Extract<RotationState, { kind: 'clear-requested' | 'resume-requested' }>;

function verifiedClearStartState(state: RotationState): VerifiedClearStartState | null {
  return state.kind === 'clear-requested' || state.kind === 'resume-requested' ? state : null;
}

function clearContext(
  rotation: RotationState,
  rootFiles: readonly string[],
  exists: (path: string) => boolean
): string {
  const verified = verifiedClearStartState(rotation);
  const highest = highestRootHandoff(rootFiles);
  if (verified !== null) {
    if (!exists(verified.expectedPath))
      throw new Error(
        `SessionStart clear evidence mismatch: ${JSON.stringify({ expectedPath: verified.expectedPath, highestPath: highest?.name ?? null })}`
      );
    return `Verified successor handoff: ${verified.expectedPath} (adding commit ${verified.addingCommit}). Read that handoff before taking any action.`;
  }
  return highest === null
    ? 'No handoff pointer is available for this issue-master clear.'
    : `Unverified newest root handoff: ${highest.name}. Read it before taking any action.`;
}

function register(
  input: SessionStartInput,
  controlRoot: string,
  tuple: SessionTuple,
  dependencies: SessionStartDependencies
): void {
  const startedAt = dependencies.now();
  try {
    const claimant = dependencies.captureClaimant(process.pid);
    if (claimant === null) throw new SessionRegistrationError('durable Claude claimant was not provable');
    const elapsed = dependencies.now() - startedAt;
    const remaining = REGISTRATION_HARD_BUDGET_MS - elapsed;
    if (remaining <= 0) throw new SessionRegistrationError('claimant observation exceeded the registration budget');
    dependencies.writeDeclaration(
      controlRoot,
      {
        sessionId: input.sessionId,
        workspaceId: tuple.workspaceId,
        paneId: tuple.paneId,
        cwd: input.cwd,
        declaredAt: new Date(dependencies.now()).toISOString(),
        claimantPid: claimant.pid,
        claimantStartedAt: claimant.startedAt,
        claimantExecutable: claimant.executable
      },
      remaining
    );
    const total = dependencies.now() - startedAt;
    if (total > REGISTRATION_TARGET_MS)
      dependencies.warn({
        boundary: 'session-registry',
        message: 'registration exceeded target',
        elapsedMs: total,
        targetMs: REGISTRATION_TARGET_MS
      });
  } catch (error) {
    if (
      !(error instanceof SessionRegistrationError) &&
      !(error instanceof SessionRegistryWriteError) &&
      !(error instanceof RegistryBoundaryParseError) &&
      !(error instanceof CommandExecutionError)
    )
      throw error;
    dependencies.warn({
      boundary: 'session-registry',
      message: error instanceof Error ? error.message : String(error),
      hardBudgetMs: REGISTRATION_HARD_BUDGET_MS,
      targetMs: REGISTRATION_TARGET_MS
    });
  }
}

export function runSessionStart(
  raw: string,
  env: NodeJS.ProcessEnv,
  dependencies: SessionStartDependencies = defaultDependencies()
): string {
  const input = parseInput(raw);
  const activation = dependencies.activate(input.cwd);
  if (activation.kind === 'inactive') return '';
  const tuple = tupleFromEnvironment(env);
  if (tuple === null) return '';
  register(input, activation.controlRoot, tuple, dependencies);
  if (input.source !== 'clear' || !dependencies.isIssueMasterTuple(activation.controlRoot, tuple)) return '';
  const context = clearContext(
    dependencies.readRotation(activation.controlRoot, tuple),
    dependencies.listRootFiles(activation.controlRoot),
    (relativePath: string): boolean => dependencies.pathExists(activation.controlRoot, relativePath)
  );
  return `${JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: context } })}\n`;
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function fixtureRotation(): RotationState {
  return {
    kind: 'clear-requested',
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

function fixtureInput(source: SessionStartInput['source']): string {
  return JSON.stringify({
    hook_event_name: 'SessionStart',
    cwd: 'D:/repo/worktree',
    source,
    session_id: 'successor'
  });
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
  input: (source: SessionStartInput['source']) => string,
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

function runSelfTest(): void {
  runIssueMasterActivationSelfTest();
  assertWorkspaceScopedTupleConfirmation();
  const writes: Parameters<SessionStartDependencies['writeDeclaration']>[1][] = [];
  const warnings: Readonly<Record<string, string | number>>[] = [];
  let topologyReads = 0;
  const writeCount = (): number => writes.length;
  const dependencies: SessionStartDependencies = {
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
  assert(topologyReads === 1, 'expected topology lookup only for clear handoff output');
  assert(
    writes.every((entry) => entry.workspaceId === 'workspace-a' && entry.paneId === 'pane-a'),
    'expected tuple registration'
  );
  const unverified = runSessionStart(
    fixtureInput('clear'),
    { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' },
    { ...dependencies, readRotation: (): RotationState => ({ kind: 'monitoring', sessionId: 'successor' }) }
  );
  assert(unverified.includes('Unverified newest root handoff'), 'expected unverified handoff output');
  const noPointer = runSessionStart(
    fixtureInput('clear'),
    { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' },
    {
      ...dependencies,
      listRootFiles: (): readonly string[] => [],
      readRotation: (): RotationState => ({ kind: 'monitoring', sessionId: 'successor' })
    }
  );
  assert(noPointer.includes('No handoff pointer'), 'expected no-pointer handoff output');
  assertWorkspaceLocalClearEvidence(dependencies);
  assertRegistrationFailureOutputs(dependencies, writeCount);
  assert(warnings.length > 0, 'expected claimant failure warning');
  assertRegistrationTiming(dependencies);
  assertCallerBoundaries(dependencies);
  assertRegistrationBeforeTopologyFailure(fixtureInput, dependencies, writeCount);
  console.log('issue-master-session-start: self-test passed');
}

if (import.meta.main) {
  if (process.argv.includes('--self-test')) runSelfTest();
  else process.stdout.write(runSessionStart(fs.readFileSync(0, 'utf8'), process.env));
}

#!/usr/bin/env bun

import * as fs from 'node:fs';
import { runSpawn } from './child-process';
import { parseSnapshotEnvelope, type SessionSnapshot } from './pair-orchestrator';
import { activateIssueMaster, type IssueMasterActivation } from './issue-master/issue-master-activation';
import { selectDurableClaudeClaimant, observeProcessTableWithinBudget } from './issue-master/session-registry-process';
import { SessionRegistryWriteError, writeSessionDeclaration } from './issue-master/session-registry-persistence';
import type { ClaimantProcess, SessionTuple } from './issue-master/session-registry-model';
import { highestRootHandoff, type OperatorClearMarker, type RotationState } from './issue-master-session-rotation';
import { writeOperatorClearMarker } from './issue-master/operator-clear-marker';
import { readPersistedLivenessState } from './issue-master-liveness';
import { BoundaryParseError as RegistryBoundaryParseError, CommandExecutionError } from './issue-master/liveness-model';

export const REGISTRATION_HARD_BUDGET_MS = 2_000;
const REGISTRATION_TARGET_MS = 1_000;
// The claimant probe is the dominant cost of registration, so its bound is DERIVED from the hard
// budget rather than written as a second free-standing number: the two cannot drift back into
// contradiction, and `remaining` below always has this reserve left to bound the declaration write.
// Unbounded, the same probe could spend 7.5x the whole budget and the overrun was only ever
// detected after it had already been paid.
// Measured on this Windows box over ~750-760 processes: 1120-1500ms per enumeration under load.
// That is most of the budget for one full process-table scan to find ONE process's ancestor, so the
// durable fix is to stop enumerating every process — see the handoff. This bound makes the cost
// honest and refusable; it does not make it cheap.
const REGISTRATION_WRITE_RESERVE_MS = 400;
const REGISTRATION_CLAIMANT_BUDGET_MS = REGISTRATION_HARD_BUDGET_MS - REGISTRATION_WRITE_RESERVE_MS;

interface SessionStartInput {
  readonly cwd: string;
  readonly sessionId: string;
  readonly source: 'clear' | 'resume' | 'startup';
}

export interface SessionStartDependencies {
  readonly activate: (cwd: string) => IssueMasterActivation;
  readonly reconcileLanes: (controlRoot: string) => void;
  readonly captureClaimant: (hookPid: number) => ClaimantProcess | null;
  readonly isIssueMasterTuple: (controlRoot: string, tuple: SessionTuple) => boolean;
  readonly listRootFiles: (controlRoot: string) => readonly string[];
  readonly now: () => number;
  readonly pathExists: (controlRoot: string, relativePath: string) => boolean;
  readonly readRotation: (controlRoot: string, tuple: SessionTuple) => RotationState;
  readonly recordOperatorClear: (controlRoot: string, marker: OperatorClearMarker) => void;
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

// Activation's half of the supervision invariant. The pass is spawned detached rather than run
// inline because it reads two lock files and probes their pids, which the hook's registration budget
// has no room for; the pass itself is bounded by the shared lane ledger.
function startLaneReconciliation(controlRoot: string): void {
  const child = runSpawn(
    process.execPath,
    [`${controlRoot}/issues/.scripts/issue-master-liveness.ts`, 'reconcile-lanes'],
    { cwd: controlRoot, detached: true, stdio: 'ignore', windowsHide: true }
  );
  child.once('error', (error: Error) => {
    console.warn(JSON.stringify({ boundary: 'supervision-lane', message: error.message }));
  });
  child.unref();
}

function defaultDependencies(): SessionStartDependencies {
  return {
    activate: activateIssueMaster,
    reconcileLanes: startLaneReconciliation,
    captureClaimant: (hookPid: number): ClaimantProcess | null =>
      selectDurableClaudeClaimant(observeProcessTableWithinBudget(REGISTRATION_CLAIMANT_BUDGET_MS), hookPid),
    isIssueMasterTuple: (controlRoot: string, tuple: SessionTuple): boolean => {
      const raw = Bun.spawnSync({
        cmd: [process.env.HERDR_BIN_PATH ?? 'herdr', 'api', 'snapshot'],
        cwd: controlRoot,
        windowsHide: true
      });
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
    recordOperatorClear: writeOperatorClearMarker,
    readRotation: (controlRoot: string, tuple: SessionTuple): RotationState =>
      readPersistedLivenessState(controlRoot, tuple.workspaceId)?.lanes?.[tuple.workspaceId]?.rotation ?? {
        kind: 'monitoring',
        sessionId: null,
        heldEvaluations: 0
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
  // Every issue-master session start verifies its lane set, not only a clear: the non-wrapper start
  // this covers is exactly the one nobody else observes.
  if (!dependencies.isIssueMasterTuple(activation.controlRoot, tuple)) return '';
  dependencies.reconcileLanes(activation.controlRoot);
  if (input.source !== 'clear') return '';
  const rotation = dependencies.readRotation(activation.controlRoot, tuple);
  // additionalContext is passive: it rides along with whatever turn the session eventually takes,
  // and never creates one. A watchdog-driven clear is followed by a resume prompt that starts that
  // turn, but an operator clear has nothing behind it, so the successor reads this text only if a
  // human types something first. Recording the clear is what lets the next rotation pass deliver
  // the prompt; this is the only point in the system that can tell the two clears apart.
  if (verifiedClearStartState(rotation) === null)
    dependencies.recordOperatorClear(activation.controlRoot, {
      paneId: tuple.paneId,
      recordedAt: new Date(dependencies.now()).toISOString(),
      sessionId: input.sessionId,
      workspaceId: tuple.workspaceId
    });
  const context = clearContext(
    rotation,
    dependencies.listRootFiles(activation.controlRoot),
    (relativePath: string): boolean => dependencies.pathExists(activation.controlRoot, relativePath)
  );
  return `${JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: context } })}\n`;
}

if (import.meta.main) {
  if (process.argv.includes('--self-test')) {
    import('./issue-master/session-start-self-test')
      .then(({ runSessionStartSelfTest }) => {
        runSessionStartSelfTest();
      })
      .catch((error: Error) => {
        process.stderr.write(`${error.message}\n`);
        process.exitCode = 1;
      });
  } else process.stdout.write(runSessionStart(fs.readFileSync(0, 'utf8'), process.env));
}

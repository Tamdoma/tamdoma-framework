#!/usr/bin/env bun

import * as fs from 'node:fs';
import type { SpawnSyncOptionsWithStringEncoding, SpawnSyncReturns } from 'node:child_process';
import { runSpawnSync } from './child-process';
import { activateIssueMaster, type IssueMasterActivation } from './issue-master/issue-master-activation';
import type * as IssueMasterLiveness from './issue-master-liveness';

interface StopInput {
  readonly cwd: string;
  readonly sessionId: string;
  readonly stopHookActive: boolean;
}
interface StopDependencies {
  readonly activate: (cwd: string) => IssueMasterActivation;
  readonly evaluate: (controlRoot: string, workspaceId: string, paneId: string, sessionId: string) => string;
}
type StopSpawn = (
  command: string,
  args: readonly string[],
  options: SpawnSyncOptionsWithStringEncoding
) => SpawnSyncReturns<string>;
type StopLiveness = Pick<
  typeof IssueMasterLiveness,
  'LANE_ABSENCE_GRACE_MS' | 'evaluateStop' | 'observeStopBoard' | 'readPersistedLivenessState' | 'reconcileLanesForHost'
>;
type StopObservation = ReturnType<StopLiveness['observeStopBoard']>;
type StopState = NonNullable<ReturnType<StopLiveness['readPersistedLivenessState']>>;
type StopEvaluation = ReturnType<StopLiveness['evaluateStop']>;
type ReconcileResult = Awaited<ReturnType<StopLiveness['reconcileLanesForHost']>>;
type StopLane = NonNullable<StopObservation['lanes']>[string];

interface EvaluateCoreRequest {
  readonly controlRoot: string;
  readonly workspaceId: string;
  readonly paneId: string;
  readonly sessionId: string;
  readonly injectedLiveness?: StopLiveness;
}

class BoundaryParseError extends Error {
  constructor(source: string, message: string) {
    super(`stop-hook boundary error at ${source}: ${message}`);
    this.name = 'BoundaryParseError';
  }
}
function parse(raw: string): StopInput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    if (error instanceof SyntaxError) throw new BoundaryParseError('stdin', error.message);
    throw error;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
    throw new BoundaryParseError('stdin', 'expected an object');
  const record = parsed as Record<string, unknown>;
  if (
    record.hook_event_name !== 'Stop' ||
    typeof record.cwd !== 'string' ||
    typeof record.session_id !== 'string' ||
    typeof record.stop_hook_active !== 'boolean'
  )
    throw new BoundaryParseError('stdin', 'expected Stop input');
  return { cwd: record.cwd, sessionId: record.session_id, stopHookActive: record.stop_hook_active };
}
function tuple(env: NodeJS.ProcessEnv): { paneId: string; workspaceId: string } | null {
  const workspaceId = env.HERDR_WORKSPACE_ID;
  const paneId = env.HERDR_PANE_ID;
  return workspaceId === undefined || paneId === undefined || workspaceId.length === 0 || paneId.length === 0
    ? null
    : { workspaceId, paneId };
}
function defaultDependencies(
  spawn: StopSpawn = runSpawnSync,
  writeStderr: (chunk: string) => void = (chunk): void => {
    process.stderr.write(chunk);
  }
): StopDependencies {
  return {
    activate: activateIssueMaster,
    evaluate: (controlRoot, workspaceId, paneId, sessionId): string => {
      const result = spawn(
        process.execPath,
        [import.meta.path, '--evaluate-core', controlRoot, workspaceId, paneId, sessionId],
        { cwd: controlRoot, windowsHide: true, encoding: 'utf8', timeout: 90_000 }
      );
      if (result.error !== undefined || result.status !== 0)
        throw new Error(
          `Stop evaluation failed ${JSON.stringify({ status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '', error: result.error?.message })}`
        );
      const stderr = result.stderr ?? '';
      if (stderr.length > 0) writeStderr(stderr);
      return result.stdout ?? '';
    }
  };
}
function selectedLaneForCaller(lane: StopLane | undefined, paneId: string, sessionId: string): boolean {
  return (
    lane !== undefined &&
    lane.issueMaster.paneId === paneId &&
    lane.identity.kind === 'selected' &&
    lane.identity.declaration.sessionId === sessionId
  );
}

async function evaluateCore(request: EvaluateCoreRequest): Promise<string> {
  const { controlRoot, workspaceId, paneId, sessionId, injectedLiveness } = request;
  const liveness = injectedLiveness ?? (await import('./issue-master-liveness'));
  const previous = liveness.readPersistedLivenessState(controlRoot, workspaceId);
  const observation = liveness.observeStopBoard({ controlRoot, workspaceId, paneId });
  if (!selectedLaneForCaller(observation.lanes?.[workspaceId], paneId, sessionId))
    return JSON.stringify({ kind: 'quiet' });
  try {
    await liveness.reconcileLanesForHost({
      controlRoot,
      graceMs: liveness.LANE_ABSENCE_GRACE_MS,
      paneId,
      socketPath: (process.env.HERDR_SOCKET_PATH ?? '').trim() || null,
      workspaceId
    });
  } catch (error) {
    console.error(
      JSON.stringify({
        boundary: 'supervision-lane-reconcile',
        error: error instanceof Error ? error.message : String(error)
      })
    );
  }
  const evaluation = liveness.evaluateStop(previous, observation);
  return JSON.stringify(
    evaluation.kind === 'block-stop' ? { kind: 'block-stop', reason: evaluation.reason } : { kind: 'quiet' }
  );
}
function run(raw: string, env: NodeJS.ProcessEnv, dependencies: StopDependencies = defaultDependencies()): string {
  if (raw.trim().length === 0) return '';
  const input = parse(raw);
  if (input.stopHookActive) return '';
  const caller = tuple(env);
  if (caller === null) return '';
  const activation = dependencies.activate(input.cwd);
  if (activation.kind === 'inactive') return '';
  const result = JSON.parse(
    dependencies.evaluate(activation.controlRoot, caller.workspaceId, caller.paneId, input.sessionId)
  ) as { kind: string; reason?: string };
  return result.kind === 'block-stop' && result.reason !== undefined
    ? `${JSON.stringify({ decision: 'block', reason: result.reason })}\n`
    : '';
}
function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function emptyStopState(): StopState {
  return {
    protocol: 'issue-master-liveness/v6',
    observedAt: '2026-08-21T00:00:00.000Z',
    targetFingerprints: {},
    boardFingerprint: 'fixture',
    changedSlugs: [],
    authorizedActions: [],
    authorizedActionFingerprint: null,
    driver: {
      kind: 'absent',
      coverage: [],
      outcomes: [],
      cursor: null,
      pid: null,
      reason: 'watch-process-missing',
      runId: null
    },
    health: { kind: 'ok', reasons: [] },
    lanes: {},
    extensions: {}
  };
}

function emptyReconcileResult(): ReconcileResult {
  return {
    decision: {
      blocks: [],
      launches: [],
      state: {
        protocol: 'issue-master-lane-reconcile/v1',
        lanes: {
          driver: { absent_since: null, consecutive_failures: 0, last_launch_at: null },
          watchdog: { absent_since: null, consecutive_failures: 0, last_launch_at: null }
        }
      }
    },
    nextDeadlineMs: null
  };
}

function stopObservation(
  identity: 'selected' | 'foreign',
  issueMasterPaneId: string,
  declarationSessionId: string
): StopObservation {
  const declaration = {
    claimantExecutable: 'claude.exe',
    claimantPid: 100,
    claimantStartedAt: '2026-08-21T00:00:00.000Z',
    cwd: 'D:/repo',
    declaredAt: '2026-08-21T00:00:01.000Z',
    paneId: 'pane-a',
    sessionId: declarationSessionId,
    workspaceId: 'workspace-a'
  };
  return {
    observedAt: '2026-08-21T00:00:02.000Z',
    currentObservationExtensions: {},
    targets: [],
    driver: {
      kind: 'absent',
      coverage: [],
      outcomes: [],
      cursor: null,
      pid: null,
      reason: 'watch-process-missing',
      runId: null
    },
    health: { kind: 'ok', reasons: [] },
    lanes: {
      'workspace-a': {
        degradedReasons: [],
        health: { kind: 'ok', reasons: [] },
        identity: identity === 'selected' ? { kind: 'selected', declaration } : { kind: 'claimant-mismatch' },
        issueMaster: {
          selection: 'matched',
          paneId: issueMasterPaneId,
          revision: null,
          rootRefusal: null,
          sessionId: declarationSessionId,
          stateChangeSeq: null,
          status: 'idle',
          tabId: 'tab-a'
        }
      }
    }
  };
}

function testLiveness(
  observation: StopObservation,
  graceMs: StopLiveness['LANE_ABSENCE_GRACE_MS'],
  reconciles: number[],
  evaluationKind: 'quiet' | 'block-stop'
): StopLiveness {
  return {
    LANE_ABSENCE_GRACE_MS: graceMs,
    readPersistedLivenessState: (): StopState | null => null,
    observeStopBoard: (): StopObservation => observation,
    reconcileLanesForHost: (request): Promise<ReconcileResult> => {
      reconciles.push(request.graceMs);
      return Promise.resolve(emptyReconcileResult());
    },
    evaluateStop: (): StopEvaluation =>
      evaluationKind === 'block-stop'
        ? { kind: 'block-stop', nextState: emptyStopState(), reason: 'Wake required for fixture' }
        : { kind: 'quiet', nextState: emptyStopState() }
  };
}

async function assertSelectedCaller(request: {
  expectedGraceMs: StopLiveness['LANE_ABSENCE_GRACE_MS'];
  reconciles: number[];
}): Promise<void> {
  const { expectedGraceMs, reconciles } = request;
  const result = await evaluateCore({
    controlRoot: 'D:/repo',
    workspaceId: 'workspace-a',
    paneId: 'pane-a',
    sessionId: 'session-a',
    injectedLiveness: testLiveness(
      stopObservation('selected', 'pane-a', 'session-a'),
      expectedGraceMs,
      reconciles,
      'block-stop'
    )
  });
  assert(
    result === JSON.stringify({ kind: 'block-stop', reason: 'Wake required for fixture' }),
    'expected selected caller core block'
  );
  assert(reconciles[0] === expectedGraceMs, 'expected selected caller reconcile grace');
  reconciles.length = 0;
}

async function assertRejectedCallers(request: {
  expectedGraceMs: StopLiveness['LANE_ABSENCE_GRACE_MS'];
  reconciles: number[];
}): Promise<void> {
  const cases = [
    { paneId: 'pane-b', identity: 'selected' as const, declarationSessionId: 'session-a', label: 'foreign pane' },
    { paneId: 'pane-a', identity: 'selected' as const, declarationSessionId: 'session-b', label: 'mismatched session' },
    {
      paneId: 'pane-a',
      identity: 'foreign' as const,
      declarationSessionId: 'session-a',
      label: 'non-selected identity'
    }
  ];
  for (const testCase of cases) {
    const result = await evaluateCore({
      controlRoot: 'D:/repo',
      workspaceId: 'workspace-a',
      paneId: testCase.paneId,
      sessionId: 'session-a',
      injectedLiveness: testLiveness(
        stopObservation(testCase.identity, 'pane-a', testCase.declarationSessionId),
        request.expectedGraceMs,
        request.reconciles,
        'block-stop'
      )
    });
    assert(result === JSON.stringify({ kind: 'quiet' }), `expected ${testCase.label} core quiet`);
    assert(request.reconciles.length === 0, `expected ${testCase.label} to skip reconcile`);
  }
}

function assertSuccessfulChildStderrForwarded(): void {
  const forwarded: string[] = [];
  const dependencies = defaultDependencies(
    (): SpawnSyncReturns<string> => ({
      pid: 1,
      output: [],
      stdout: `${JSON.stringify({ kind: 'quiet' })}\n`,
      stderr: 'supervision warning\n',
      status: 0,
      signal: null
    }),
    (chunk: string): void => {
      forwarded.push(chunk);
    }
  );
  const output = dependencies.evaluate('D:/repo', 'workspace-a', 'pane-a', 'session-a');
  assert(output === `${JSON.stringify({ kind: 'quiet' })}\n`, 'expected the child stdout protocol to remain unchanged');
  assert(forwarded.join('') === 'supervision warning\n', 'expected successful child stderr to reach the parent');
}

async function selfTest(): Promise<void> {
  const active: IssueMasterActivation = {
    kind: 'active',
    controlRoot: 'D:/repo',
    config: {
      issues_root: 'issues',
      scripts_dir: 'issues/.scripts',
      worktree_root: 'issues/worktrees',
      branch_prefix: 'worktree-',
      grounding: 'none'
    }
  };
  const input = (stopHookActive: boolean): string =>
    JSON.stringify({
      hook_event_name: 'Stop',
      cwd: 'D:/repo',
      session_id: 'session-a',
      stop_hook_active: stopHookActive
    });
  const expectedGraceMs: StopLiveness['LANE_ABSENCE_GRACE_MS'] = (await import('./issue-master-liveness'))
    .LANE_ABSENCE_GRACE_MS;
  const reconciles: number[] = [];
  let evaluateCalls = 0;
  assertSuccessfulChildStderrForwarded();
  const dependencies: StopDependencies = {
    activate: (): IssueMasterActivation => active,
    evaluate: (_root, workspace, pane, session): string => {
      evaluateCalls += 1;
      return workspace === 'workspace-a' && pane === 'pane-a' && session === 'session-a'
        ? JSON.stringify({ kind: 'block-stop', reason: 'Wake required for fixture' })
        : JSON.stringify({ kind: 'quiet' });
    }
  };
  assert(
    run(input(false), { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' }, dependencies).includes('block'),
    'expected caller tuple block'
  );
  await assertSelectedCaller({ expectedGraceMs, reconciles });
  await assertRejectedCallers({ expectedGraceMs, reconciles });
  const callsBeforeRecursiveStop = evaluateCalls;
  assert(
    run(input(true), { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' }, dependencies) === '',
    'expected recursive stop quiet'
  );
  assert(
    evaluateCalls === callsBeforeRecursiveStop && reconciles.length === 0,
    'expected recursive stop to skip reconcile'
  );
  assert(
    run(input(false), { HERDR_WORKSPACE_ID: 'workspace-b', HERDR_PANE_ID: 'pane-b' }, dependencies) === '',
    'expected other workspace quiet'
  );
  assert(run(input(false), {}, dependencies) === '', 'expected missing tuple quiet');
  console.log('issue-master-stop-hook: self-test passed');
}
if (import.meta.main) {
  if (process.argv[2] === '--evaluate-core')
    process.stdout.write(
      `${await evaluateCore({
        controlRoot: process.argv[3],
        workspaceId: process.argv[4],
        paneId: process.argv[5],
        sessionId: process.argv[6]
      })}\n`
    );
  else if (process.argv.includes('--self-test')) await selfTest();
  else {
    const output = run(fs.readFileSync(0, 'utf8'), process.env);
    if (output.length > 0) process.stdout.write(output);
  }
}

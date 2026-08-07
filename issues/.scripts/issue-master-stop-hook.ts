#!/usr/bin/env bun

import * as fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { activateIssueMaster, type IssueMasterActivation } from './issue-master/issue-master-activation';

interface StopInput {
  readonly cwd: string;
  readonly sessionId: string;
  readonly stopHookActive: boolean;
}
interface StopDependencies {
  readonly activate: (cwd: string) => IssueMasterActivation;
  readonly evaluate: (controlRoot: string, workspaceId: string, paneId: string, sessionId: string) => string;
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
function defaultDependencies(): StopDependencies {
  return {
    activate: activateIssueMaster,
    evaluate: (controlRoot, workspaceId, paneId, sessionId): string => {
      const result = spawnSync(
        process.execPath,
        [import.meta.path, '--evaluate-core', controlRoot, workspaceId, paneId, sessionId],
        { cwd: controlRoot, encoding: 'utf8', timeout: 90_000 }
      );
      if (result.error !== undefined || result.status !== 0)
        throw new Error(
          `Stop evaluation failed ${JSON.stringify({ status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '', error: result.error?.message })}`
        );
      return result.stdout ?? '';
    }
  };
}
async function evaluateCore(
  controlRoot: string,
  workspaceId: string,
  paneId: string,
  sessionId: string
): Promise<string> {
  const liveness = await import('./issue-master-liveness');
  const previous = liveness.readPersistedLivenessState(controlRoot, workspaceId);
  const observation = liveness.observeStopBoard({ controlRoot, workspaceId, paneId });
  const lane = observation.lanes?.[workspaceId];
  if (
    lane === undefined ||
    lane.issueMaster.paneId !== paneId ||
    lane.identity.kind !== 'selected' ||
    lane.identity.declaration.sessionId !== sessionId
  )
    return JSON.stringify({ kind: 'quiet' });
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
function selfTest(): void {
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
  const input = JSON.stringify({
    hook_event_name: 'Stop',
    cwd: 'D:/repo',
    session_id: 'session-a',
    stop_hook_active: false
  });
  const dependencies: StopDependencies = {
    activate: (): IssueMasterActivation => active,
    evaluate: (_root, workspace, pane, session): string =>
      workspace === 'workspace-a' && pane === 'pane-a' && session === 'session-a'
        ? JSON.stringify({ kind: 'block-stop', reason: 'Wake required for fixture' })
        : JSON.stringify({ kind: 'quiet' })
  };
  assert(
    run(input, { HERDR_WORKSPACE_ID: 'workspace-a', HERDR_PANE_ID: 'pane-a' }, dependencies).includes('block'),
    'expected caller tuple block'
  );
  assert(
    run(input, { HERDR_WORKSPACE_ID: 'workspace-b', HERDR_PANE_ID: 'pane-b' }, dependencies) === '',
    'expected other workspace quiet'
  );
  assert(run(input, {}, dependencies) === '', 'expected missing tuple quiet');
  console.log('issue-master-stop-hook: self-test passed');
}
if (import.meta.main) {
  if (process.argv[2] === '--evaluate-core')
    process.stdout.write(`${await evaluateCore(process.argv[3], process.argv[4], process.argv[5], process.argv[6])}\n`);
  else if (process.argv.includes('--self-test')) selfTest();
  else {
    const output = run(fs.readFileSync(0, 'utf8'), process.env);
    if (output.length > 0) process.stdout.write(output);
  }
}

import * as path from 'node:path';
import { runSpawn } from '../child-process';
import type { SupervisionLane } from './lane-reconciliation';

// `agent-pane` is not a supervision lane; it shares this request shape because a dead pane's agent
// is relaunched by exactly the same detached, arbitrated mechanism.
export type LaunchSubject = SupervisionLane | 'agent-pane';

export interface LaneLaunchRequest {
  readonly args: readonly string[];
  readonly command: string;
  readonly cwd: string;
  readonly lane: LaunchSubject;
}

export interface LaneLaunchEnvironment {
  readonly paneId: string;
  readonly workspaceId: string;
}

export class LaneSpawnError extends Error {
  readonly request: LaneLaunchRequest;

  constructor(request: LaneLaunchRequest, cause: Error) {
    super(
      `Unable to launch ${request.lane}: ${JSON.stringify({
        command: request.command,
        args: request.args,
        cwd: request.cwd,
        error: cause.message
      })}`
    );
    this.name = 'LaneSpawnError';
    this.request = request;
  }
}

// The pair watch host, launched exactly the way the internal session-owned launch does. The spawned
// CLI resolves its own session from the Herdr snapshot, and the session lock guarantees a duplicate
// launch refuses cleanly while a live owner exists.
export function driverHostArguments(controlRoot: string, pauseFilePath: string): readonly string[] {
  return [
    path.join(controlRoot, 'issues', '.scripts', 'pair-orchestrator.ts'),
    'watch',
    '--session-owner',
    '--pause-file',
    pauseFilePath
  ];
}

export function laneLaunchRequest(options: {
  controlRoot: string;
  lane: SupervisionLane;
  pauseFilePath: string;
}): LaneLaunchRequest {
  return {
    args:
      options.lane === 'driver'
        ? driverHostArguments(options.controlRoot, options.pauseFilePath)
        : [path.join(options.controlRoot, 'issues', '.scripts', 'issue-master-watchdog.ts'), '--session-owner'],
    command: process.execPath,
    cwd: options.controlRoot,
    lane: options.lane
  };
}

// The dead-agent remediation request. `launch-agent.ts` is the typed launch path that already
// handles `herdr agent start` refusing a ready shell, verifies the typed command landed, and refuses
// a pane that still holds a recognized agent — so a race against a recovering pane costs one refusal
// instead of a second agent. It waits for runtime recognition, far longer than a poll cycle, which
// is why it is detached rather than awaited.
export function agentRespawnRequest(options: {
  controlRoot: string;
  paneId: string;
  runtime: 'claude' | 'pi';
}): LaneLaunchRequest {
  return {
    args: [path.join(options.controlRoot, 'issues', '.scripts', 'launch-agent.ts'), options.paneId, options.runtime],
    command: process.execPath,
    cwd: options.controlRoot,
    lane: 'agent-pane'
  };
}

// Session-owned and detached: the launching process is a watchdog poll or a session-start hook, and
// neither outlives the lane it starts. A refused duplicate is decided inside the child against the
// live owner's lock, so the launch itself never needs to ask whether it is allowed.
export function launchLane(
  request: LaneLaunchRequest,
  environment: LaneLaunchEnvironment,
  warn: (record: Readonly<Record<string, string>>) => void
): void {
  const child = runSpawn(request.command, [...request.args], {
    cwd: request.cwd,
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
    env: { ...process.env, HERDR_WORKSPACE_ID: environment.workspaceId, HERDR_PANE_ID: environment.paneId }
  });
  child.once('error', (error: Error) => {
    warn({ boundary: 'process', lane: request.lane, message: new LaneSpawnError(request, error).message });
  });
  child.unref();
}

export interface LauncherResult {
  paneId: string;
  kind: 'claude' | 'pi';
  path: 'agent-start' | 'typed';
  sessionId?: string;
}

export interface LauncherExecution {
  status: number | 'spawn-error' | 'signal';
  stdout: string;
  stderr: string;
}

export interface LauncherFailureContext extends LauncherExecution {
  command: readonly string[];
}

export class LauncherExecutionError extends Error {
  constructor(public readonly context: LauncherFailureContext) {
    super(`launch-agent failed ${JSON.stringify(context)}`);
  }
}

export type LauncherSpawn = (command: string, args: readonly string[], timeoutMs: number) => Promise<LauncherExecution>;

export function parseLauncherResult(raw: string): LauncherResult {
  const value = JSON.parse(raw) as Record<string, object | string | number>;
  const paneId = value.pane_id;
  const kind = value.kind;
  const path = value.path;
  if (
    typeof paneId !== 'string' ||
    (kind !== 'claude' && kind !== 'pi') ||
    (path !== 'agent-start' && path !== 'typed')
  )
    throw new Error(`Malformed launch-agent result: ${raw}`);
  return { paneId, kind, path, ...(typeof value.sessionId === 'string' ? { sessionId: value.sessionId } : {}) };
}

export async function launchAgent(request: {
  bunPath: string;
  launcherPath: string;
  paneId: string;
  runtime: 'claude' | 'pi';
  nativeArgs: readonly string[];
  timeoutMs: number;
  spawn: LauncherSpawn;
}): Promise<LauncherResult> {
  const args = [
    request.launcherPath,
    request.paneId,
    request.runtime,
    ...(request.nativeArgs.length === 0 ? [] : ['--', ...request.nativeArgs])
  ];
  const result = await request.spawn(request.bunPath, args, request.timeoutMs);
  if (result.status !== 0) throw new LauncherExecutionError({ command: [request.bunPath, ...args], ...result });
  return parseLauncherResult(result.stdout);
}

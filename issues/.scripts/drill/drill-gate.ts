import type { ShadowGateResult } from './drill';
import { runQualityGateProcess } from './drill-effects';

export function defaultShadowGateExecutor(request: {
  command: string;
  cwd: string;
  worktreePath: string;
}): ShadowGateResult {
  const startedAt = new Date().toISOString();
  const result = runQualityGateProcess(request.cwd);
  const completedAt = new Date().toISOString();
  return {
    command: request.command,
    cwd: request.cwd,
    exitCode: result.status ?? -1,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}`,
    startedAt,
    completedAt
  };
}

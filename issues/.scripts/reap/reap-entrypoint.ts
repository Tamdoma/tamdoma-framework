import * as path from 'path';
import { readConfig, resolveControlRoot } from '../lifecycle';
import { ReapObservationError, renderReapReport } from './reap-report';
import { requireCommand } from './reap-effects';
import { parseReapCliOptions, requireTargetCallerIdentity, requireWorkspaceId } from './reap-cli-options';
import { runReap, runTargetReap, targetReapEffects } from '../reap';

function runCli(): void {
  const { execute, shellScript, target } = parseReapCliOptions(process.argv.slice(2));
  const execRoot = requireCommand('git', ['rev-parse', '--show-toplevel'], process.cwd()).stdout.trim();
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  if (target !== undefined) {
    const caller = requireTargetCallerIdentity(process.env);
    process.stdout.write(
      `${JSON.stringify(runTargetReap({ target, caller, effects: targetReapEffects(controlRoot, caller.workspaceId) }))}\n`
    );
    return;
  }
  const workspaceId = requireWorkspaceId(process.env);
  const defaultShellScript = path.join(controlRoot, 'issues', '.scripts', 'reap', 'reap-stale-worktree-shells.ps1');
  try {
    process.stdout.write(
      renderReapReport(runReap(controlRoot, workspaceId, execute, shellScript ?? defaultShellScript))
    );
  } catch (error) {
    if (!(error instanceof ReapObservationError)) throw error;
    process.stdout.write(renderReapReport(error.report));
    throw error.observationError;
  }
}

export function runReapEntrypoint(): void {
  if (process.argv[2] === '--self-test' && process.argv.length === 3) {
    import('./reap-self-test')
      .then(({ runReapSelfTest }) => {
        runReapSelfTest();
        console.log('reap: self-test ok');
      })
      .catch((error: Error) => {
        process.stderr.write(`${error.message}\n`);
        process.exitCode = 1;
      });
  } else runCli();
}

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseIssuesConfig, type IssuesConfig } from '../lifecycle';

export type IssueMasterActivation =
  | { readonly kind: 'inactive' }
  | { readonly kind: 'active'; readonly config: IssuesConfig; readonly controlRoot: string };

export interface ActivationCommand {
  readonly args: readonly string[];
  readonly command: string;
  readonly cwd: string;
  readonly timeoutMs: number;
}

export interface ActivationCommandResult {
  readonly error?: Error;
  readonly status: number | null;
  readonly stderr: string;
  readonly stdout: string;
}

export interface ActivationDependencies {
  readonly readText: (filePath: string) => string;
  readonly run: (request: ActivationCommand) => ActivationCommandResult;
}

export class IssueMasterActivationError extends Error {
  constructor(
    readonly request: ActivationCommand,
    readonly result: ActivationCommandResult,
    message: string
  ) {
    super(
      `${message}: ${JSON.stringify({
        command: request.command,
        args: request.args,
        cwd: request.cwd,
        timeoutMs: request.timeoutMs,
        status: result.status,
        stdout: result.stdout,
        stderr: result.stderr,
        error: result.error?.message
      })}`
    );
    this.name = 'IssueMasterActivationError';
  }
}

function command(cwd: string): ActivationCommand {
  return {
    command: 'git',
    args: ['-C', cwd, 'rev-parse', '--path-format=absolute', '--git-common-dir'],
    cwd,
    timeoutMs: 10_000
  };
}

function defaultDependencies(): ActivationDependencies {
  return {
    readText: (filePath: string): string => fs.readFileSync(filePath, 'utf8'),
    run: (request: ActivationCommand): ActivationCommandResult => {
      const result = spawnSync(request.command, [...request.args], {
        cwd: request.cwd,
        encoding: 'utf8',
        timeout: request.timeoutMs
      });
      return {
        ...(result.error === undefined ? {} : { error: result.error }),
        status: result.status,
        stdout: result.stdout ?? '',
        stderr: result.stderr ?? ''
      };
    }
  };
}

function isExpectedInactiveGitResult(result: ActivationCommandResult): boolean {
  return result.status === 128 && /not a git repository|cannot change to/i.test(result.stderr);
}

function normalizePath(value: string): string {
  const normalized = path.resolve(value).replace(/[\\/]+$/, '');
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

export function activateIssueMaster(
  cwd: string,
  dependencies: ActivationDependencies = defaultDependencies()
): IssueMasterActivation {
  const request = command(cwd);
  const result = dependencies.run(request);
  if (result.error !== undefined || result.status !== 0) {
    if (result.error === undefined && isExpectedInactiveGitResult(result)) return { kind: 'inactive' };
    throw new IssueMasterActivationError(request, result, 'Unable to derive issue-master control root');
  }
  const commonDirectory = result.stdout.trim();
  if (commonDirectory.length === 0)
    throw new IssueMasterActivationError(request, result, 'Git returned an empty common directory');
  const controlRoot = normalizePath(path.dirname(commonDirectory));
  const configPath = path.join(controlRoot, 'issues', 'config.yaml');
  try {
    return { kind: 'active', controlRoot, config: parseIssuesConfig(dependencies.readText(configPath), configPath) };
  } catch (error) {
    if (error instanceof Error && (error as NodeJS.ErrnoException).code === 'ENOENT') return { kind: 'inactive' };
    throw new Error(`Unable to read issue-master activation config at ${configPath}`, { cause: error });
  }
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function runFixtureGit(cwd: string, args: readonly string[]): void {
  const result = spawnSync('git', [...args], { cwd, encoding: 'utf8' });
  assert(result.status === 0, `git fixture command failed ${JSON.stringify({ args, stderr: result.stderr })}`);
}

export function withManagedWorktreeActivationFixture(
  run: (fixture: { controlRoot: string; worktreeRoot: string }) => void
): void {
  const container = fs.mkdtempSync(path.join(os.tmpdir(), 'session-start-activation-'));
  const controlRoot = path.join(container, 'control');
  const worktreeRoot = path.join(container, 'managed');
  fs.mkdirSync(controlRoot);
  runFixtureGit(controlRoot, ['init']);
  runFixtureGit(controlRoot, ['config', 'user.email', 'session-start@example.com']);
  runFixtureGit(controlRoot, ['config', 'user.name', 'Session Start']);
  fs.mkdirSync(path.join(controlRoot, 'issues'));
  fs.writeFileSync(
    path.join(controlRoot, 'issues', 'config.yaml'),
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
    'utf8'
  );
  runFixtureGit(controlRoot, ['add', 'issues/config.yaml']);
  runFixtureGit(controlRoot, ['commit', '-m', 'fixture']);
  runFixtureGit(controlRoot, ['branch', 'managed-fixture']);
  runFixtureGit(controlRoot, ['worktree', 'add', worktreeRoot, 'managed-fixture']);
  run({ controlRoot, worktreeRoot });
  fs.rmSync(container, { force: true, recursive: true });
}

export function runIssueMasterActivationSelfTest(): void {
  const successful: ActivationDependencies = {
    readText: (): string =>
      'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
    run: (): ActivationCommandResult => ({ status: 0, stdout: 'D:/repo/.git\n', stderr: '' })
  };
  const active = activateIssueMaster('D:/repo/worktree', successful);
  assert(
    active.kind === 'active' && active.controlRoot === normalizePath(path.dirname('D:/repo/.git')),
    'expected common-dir control root'
  );
  const inactive = activateIssueMaster('D:/outside', {
    ...successful,
    run: (): ActivationCommandResult => ({ status: 128, stdout: '', stderr: 'fatal: not a git repository' })
  });
  assert(inactive.kind === 'inactive', 'expected non-repository inactivity');
  const missing = activateIssueMaster('D:/repo', {
    ...successful,
    readText: (): string => {
      const error = new Error('missing') as NodeJS.ErrnoException;
      error.code = 'ENOENT';
      throw error;
    }
  });
  assert(missing.kind === 'inactive', 'expected absent config inactivity');
  let malformed = false;
  try {
    activateIssueMaster('D:/repo', { ...successful, readText: (): string => 'orchestrator: [' });
  } catch {
    malformed = true;
  }
  assert(malformed, 'expected malformed config failure');
  let gitFailure = false;
  try {
    activateIssueMaster('D:/repo', {
      ...successful,
      run: (): ActivationCommandResult => ({ status: 1, stdout: 'partial', stderr: 'git failed' })
    });
  } catch (error) {
    gitFailure = error instanceof IssueMasterActivationError && error.message.includes('partial');
  }
  assert(gitFailure, 'expected contextual git failure');
}

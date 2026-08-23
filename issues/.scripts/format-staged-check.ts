#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { getFileInfo } from 'prettier';
import { runSpawnSync, type SpawnSyncReturns } from './child-process';
import { readConfig } from './lifecycle.ts';
import { resolveQualityScopes } from './quality.ts';
import { QUALITY_MAINTAINER_FORMAT_PATHS, QUALITY_PRETTIER_ARGS } from './quality/quality-contract.ts';

// The versioned pre-commit gate: a commit whose staged files inside the formatted scopes are not
// prettier-clean is refused before it lands, so format debt cannot arrive on main through
// out-of-band commits. Scope is the staged file list only — debt in files a commit does not touch
// never blocks it — and prettier checks the on-disk content, which is what the commit publishes
// for a fully staged file.
interface StagedCheckRequest {
  readonly repoRoot: string;
  // The directory whose node_modules provides prettier: this script's own checkout, so the check
  // works from a fixture repository that installs nothing.
  readonly scriptsDir: string;
  readonly scopes: readonly string[];
}

function gitText(root: string, args: string[]): string {
  const result = runSpawnSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  if (result.status !== 0) {
    throw new Error(
      `format-staged-check git failed: ${JSON.stringify({ root, args, status: result.status, stderr: result.stderr })}`
    );
  }
  return result.stdout;
}

function stagedPaths(repoRoot: string): string[] {
  return gitText(repoRoot, ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'])
    .split('\0')
    .filter((entry) => entry.length > 0);
}

function inScope(scopes: readonly string[], staged: string): boolean {
  return scopes.some((scope) => staged === scope || staged.startsWith(`${scope}/`));
}

async function prettierTargets(request: StagedCheckRequest): Promise<string[]> {
  const scoped = stagedPaths(request.repoRoot).filter((file) => inScope(request.scopes, file));
  const ignorePath = path.join(request.repoRoot, '.prettierignore');
  const fileInfo = await Promise.all(
    scoped.map((file) => getFileInfo(path.join(request.repoRoot, file), { ignorePath }))
  );
  return scoped.filter((_, index) => !fileInfo[index].ignored && fileInfo[index].inferredParser !== null);
}

// Prettier colors its warn markers, so the lines are matched with ANSI escapes stripped. The
// escape byte is built at runtime so no control character appears in this source.
const ANSI_COLOR_PATTERN = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');

function unformattedTargets(
  request: StagedCheckRequest,
  result: SpawnSyncReturns<string>,
  targets: readonly string[]
): string[] {
  const byResolved = new Map(targets.map((target) => [path.resolve(request.repoRoot, target), target]));
  return result.stderr
    .replace(ANSI_COLOR_PATTERN, '')
    .split(/\r?\n/)
    .filter((line) => line.startsWith('[warn] '))
    .map((line) => byResolved.get(path.resolve(request.repoRoot, line.slice('[warn] '.length))))
    .filter((target): target is string => target !== undefined);
}

async function runStagedFormatCheck(request: StagedCheckRequest): Promise<string[]> {
  const targets = await prettierTargets(request);
  if (targets.length === 0) return [];
  const result = runSpawnSync(
    path.join(request.scriptsDir, 'node_modules', '.bin', 'prettier'),
    [...QUALITY_PRETTIER_ARGS, '--check', ...targets],
    { cwd: request.repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
  );
  if (result.status === 0) return [];
  const failures = unformattedTargets(request, result, targets);
  // Zero parsed findings means prettier failed for a reason other than formatting, so that failure
  // is raised with its output rather than reported as a refusal.
  if (failures.length === 0) {
    throw new Error(
      `format-staged-check prettier failed: ${JSON.stringify({
        status: result.status,
        signal: result.signal,
        stderr: result.stderr,
        error: result.error?.message,
        targets
      })}`
    );
  }
  return failures;
}

function checkScopes(config: ReturnType<typeof readConfig>): string[] {
  return [...resolveQualityScopes(config, config.scripts_dir), ...QUALITY_MAINTAINER_FORMAT_PATHS];
}

function resolveRepoRequest(): StagedCheckRequest {
  const repoRoot = gitText(process.cwd(), ['rev-parse', '--show-toplevel']).trim();
  return { repoRoot, scriptsDir: import.meta.dir, scopes: checkScopes(readConfig(repoRoot)) };
}

function assertCheck(condition: boolean, message: string): void {
  if (!condition) throw new Error(`format-staged-check self-test: ${message}`);
}

function writeFixtureFile(root: string, relative: string, content: string): void {
  const absolute = path.join(root, relative);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, content);
}

const FIXTURE_CONFIG = [
  'issues_root: issues',
  'scripts_dir: issues/.scripts',
  'worktree_root: issues/worktrees',
  'branch_prefix: worktree-',
  'grounding: none',
  'quality:',
  '  analyzed_scopes: [src]',
  ''
].join('\n');

function createFixtureRepo(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'format-staged-check-'));
  writeFixtureFile(root, 'issues/config.yaml', FIXTURE_CONFIG);
  gitText(root, ['init', '-b', 'main']);
  gitText(root, ['config', 'user.name', 'Fixture']);
  gitText(root, ['config', 'user.email', 'fixture@example.com']);
  gitText(root, ['add', '.']);
  gitText(root, ['commit', '-m', 'fixture']);
  return root;
}

async function runSelfTest(): Promise<void> {
  const root = createFixtureRepo();
  try {
    const request: StagedCheckRequest = {
      repoRoot: root,
      scriptsDir: import.meta.dir,
      scopes: checkScopes(readConfig(root))
    };
    assertCheck((await runStagedFormatCheck(request)).length === 0, 'empty stage passes');
    writeFixtureFile(root, 'src/clean.ts', 'export const clean = 1;\n');
    gitText(root, ['add', 'src/clean.ts']);
    assertCheck((await runStagedFormatCheck(request)).length === 0, 'clean staged file passes');
    writeFixtureFile(root, 'src/dirty.ts', 'export const dirty=1\n');
    gitText(root, ['add', 'src/dirty.ts']);
    assertCheck(
      (await runStagedFormatCheck(request)).join('|') === 'src/dirty.ts',
      'staged unformatted file is listed'
    );
    gitText(root, ['reset', 'src/dirty.ts']);
    assertCheck((await runStagedFormatCheck(request)).length === 0, 'unstaged dirty file passes');
    writeFixtureFile(root, 'notes/dirty.ts', 'export const outside=1\n');
    gitText(root, ['add', 'notes/dirty.ts']);
    assertCheck((await runStagedFormatCheck(request)).length === 0, 'out-of-scope dirty file passes');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  console.log('format-staged-check: self-test ok');
}

async function runCli(): Promise<void> {
  const [mode, extra] = process.argv.slice(2);
  if (mode === '--self-test' && extra === undefined) return await runSelfTest();
  if (mode !== undefined) throw new Error('Usage: format-staged-check.ts [--self-test]');
  const failures = await runStagedFormatCheck(resolveRepoRequest());
  if (failures.length === 0) return;
  console.error(
    `format-staged-check: staged files are not prettier-clean:\n${failures
      .map((file) => `  ${file}`)
      .join('\n')}\nformat-staged-check: run \`prettier ${QUALITY_PRETTIER_ARGS.join(
      ' '
    )} --write\` on the listed files and restage.`
  );
  process.exitCode = 1;
}

if (import.meta.main) {
  await runCli();
}

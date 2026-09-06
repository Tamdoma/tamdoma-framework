#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { runSpawnSync } from './child-process';
import { applyFormat, type FormatApplyResult } from './quality/format-apply.ts';

// The implementer's pre-commit auto-apply: prettier writes over the tree's changed files, with no
// arguments beyond the tree it stands in. Nothing here refuses a commit — the blocking format check
// this file once held is gone, and formatting is applied rather than gated.
function gitText(root: string, args: string[]): string {
  const result = runSpawnSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  if (result.status !== 0) {
    throw new Error(
      `format-staged-check git failed: ${JSON.stringify({ root, args, status: result.status, stderr: result.stderr })}`
    );
  }
  return result.stdout;
}

function gitLines(root: string, args: string[]): string[] {
  return gitText(root, [...args, '-z'])
    .split('\0')
    .filter((entry) => entry.length > 0);
}

// The diff scope: every file the branch changed against main, plus working-tree and untracked
// changes. On main itself the merge base is HEAD, so only uncommitted changes are in scope.
function changedFiles(repoRoot: string): string[] {
  const base = gitText(repoRoot, ['merge-base', 'main', 'HEAD']).trim();
  return [
    ...new Set([
      ...gitLines(repoRoot, ['diff', '--name-only', '--diff-filter=ACMR', base]),
      ...gitLines(repoRoot, ['ls-files', '--others', '--exclude-standard'])
    ])
  ].sort();
}

function runPrettier(operation: string, args: readonly string[], cwd: string): FormatApplyResult {
  const result = runSpawnSync(operation, [...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

async function applyTreeFormat(repoRoot: string): Promise<string[]> {
  return await applyFormat({ repoRoot, scriptsDir: import.meta.dir, changedFiles: changedFiles(repoRoot), runPrettier });
}

function assertCheck(condition: boolean, message: string): void {
  if (!condition) throw new Error(`format-staged-check self-test: ${message}`);
}

function writeFixtureFile(root: string, relative: string, content: string): void {
  const absolute = path.join(root, relative);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, content);
}

function createFixtureRepo(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'format-staged-check-'));
  writeFixtureFile(root, 'src/base.ts', 'export const base = 1;\n');
  writeFixtureFile(root, 'src/untouched.ts', 'export const untouched=1\n');
  gitText(root, ['init', '-b', 'main']);
  gitText(root, ['config', 'user.name', 'Fixture']);
  gitText(root, ['config', 'user.email', 'fixture@example.com']);
  gitText(root, ['add', '.']);
  gitText(root, ['commit', '-m', 'fixture']);
  gitText(root, ['checkout', '-b', 'worktree-sample']);
  return root;
}

// Diff-scoped: a misformatted committed change, a working-tree change, and an untracked file are
// rewritten; a misformatted file the branch never touched is left alone. Idempotent: the second run
// rewrites nothing.
async function runSelfTest(): Promise<void> {
  const root = createFixtureRepo();
  try {
    assertCheck((await applyTreeFormat(root)).length === 0, 'clean tree applies nothing');
    writeFixtureFile(root, 'src/committed.ts', 'export const committed=1\n');
    gitText(root, ['add', 'src/committed.ts']);
    gitText(root, ['commit', '-m', 'change']);
    writeFixtureFile(root, 'src/base.ts', 'export const base=2\n');
    writeFixtureFile(root, 'src/untracked.ts', 'export const untracked=1\n');
    writeFixtureFile(root, 'notes/plain.txt', 'no parser here\n');
    assertCheck(
      (await applyTreeFormat(root)).join('|') === 'src/base.ts|src/committed.ts|src/untracked.ts',
      'every changed prettier file is rewritten'
    );
    assertCheck(
      fs.readFileSync(path.join(root, 'src', 'committed.ts'), 'utf8') === 'export const committed = 1;\n',
      'rewritten file is prettier-formatted'
    );
    assertCheck(
      fs.readFileSync(path.join(root, 'src', 'untouched.ts'), 'utf8') === 'export const untouched=1\n',
      'untouched file keeps its formatting'
    );
    assertCheck((await applyTreeFormat(root)).length === 0, 'second run applies nothing');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  console.log('format-staged-check: self-test ok');
}

async function runCli(): Promise<void> {
  const [mode, extra] = process.argv.slice(2);
  if (mode === '--self-test' && extra === undefined) return await runSelfTest();
  if (mode !== undefined) throw new Error('Usage: format-staged-check.ts [--self-test]');
  const repoRoot = gitText(process.cwd(), ['rev-parse', '--show-toplevel']).trim();
  const written = await applyTreeFormat(repoRoot);
  console.log(`format-staged-check: applied prettier to ${written.length} changed file(s)`);
  for (const file of written) console.log(`  ${file}`);
}

if (import.meta.main) {
  await runCli();
}

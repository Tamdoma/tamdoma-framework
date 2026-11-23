// This file proves the schema producer gate reports skipped: true in a
// consumer repo holding only a site commit as origin/main and the
// .claude/installed-release marker — with origin/HEAD set, without it,
// and with a blank AKROGON_BASE. A consumer repo holds no framework git
// history, so the gate has no producer base to resolve against. The file
// still spawns bun <gate> itself, never bun test.

import { describe, expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const WORKTREE = resolve(import.meta.dir, '..', '..', '..');
const GATE = resolve(WORKTREE, '.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts');
const MARKER_REL = '.claude/installed-release';

const git = (cwd: string, args: readonly string[]): string =>
  execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

type Run = { exitCode: number; stdout: string; stderr: string };

const spawn = (args: readonly string[], cwd: string, env: NodeJS.ProcessEnv): Run => {
  const result = spawnSync('bun', args, { cwd, env, encoding: 'utf8' });
  if (result.error !== undefined) {
    throw new Error('spawn failed for ' + args.join(' ') + ': ' + result.error.message);
  }
  return {
    exitCode: result.status === null ? 1 : result.status,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
};

// Env for child runs: the seat's AKROGON_BASE and context vars never leak
// into a consumer-shaped repo.
const consumerEnv = (): NodeJS.ProcessEnv => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env['AKROGON_BASE'];
  delete env['CLAUDE_PROJECT_DIR'];
  delete env['TAMDOMA_TEST_SPEC_ROOT'];
  delete env['CLAUDE_PATH'];
  return env;
};

type SkipReport = { skipped?: boolean; reason?: string; unbumped_paths?: string[] };

const expectSkip = (label: string, run: Run): void => {
  expect(run.exitCode, label + ' exits 0: ' + run.stderr.slice(0, 800)).toBe(0);
  const parsed = JSON.parse(run.stdout) as SkipReport;
  expect(parsed.skipped, label + ' skipped').toBe(true);
  expect(parsed.reason, label + ' reason names the marker').toContain(MARKER_REL);
  expect(parsed.unbumped_paths, label + ' unbumped_paths').toEqual([]);
};

describe('a consumer repo with no framework objects', () => {
  test('the schema gate skips with origin/HEAD set, without it, and with a blank AKROGON_BASE', () => {
    const root = mkdtempSync(join(tmpdir(), 'verify-history-free-'));
    try {
      // Minimal consumer scratch: one site commit as origin/main with
      // origin/HEAD on it, plus the installed-release marker as a real
      // file. No framework objects exist in its history.
      git(root, ['init', '-q', '-b', 'main']);
      git(root, ['config', 'user.email', 'fixtures@example.com']);
      git(root, ['config', 'user.name', 'Fixture Runner']);
      git(root, ['config', 'commit.gpgsign', 'false']);
      writeFileSync(join(root, 'index.html'), '<html><body>consumer site</body></html>\n');
      git(root, ['add', '-A']);
      git(root, ['commit', '-qm', 'site content']);
      git(root, ['update-ref', 'refs/remotes/origin/main', 'HEAD']);
      git(root, ['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main']);
      mkdirSync(join(root, '.claude'));
      writeFileSync(join(root, MARKER_REL), '0'.repeat(40) + '\n');

      const base = consumerEnv();
      expectSkip('with origin/HEAD', spawn([GATE], root, base));
      expect(existsSync(join(root, MARKER_REL))).toBe(true);
      git(root, ['symbolic-ref', '-d', 'refs/remotes/origin/HEAD']);
      expectSkip('without origin/HEAD', spawn([GATE], root, base));
      const blankEnv = { ...base, AKROGON_BASE: '   ' };
      expectSkip('blank AKROGON_BASE', spawn([GATE], root, blankEnv));
      git(root, ['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main']);
      expectSkip('blank AKROGON_BASE with origin/HEAD', spawn([GATE], root, blankEnv));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

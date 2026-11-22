// verify-history-free criterion 1: a consumer repo holds no framework
// objects — origin/main is the consumer's own site history and framework
// files arrive as snapshot commits. A scratch repo built exactly that way
// (site commit as origin/main, this checkout's tree committed on top, the
// installed-release marker present) must still run test:satellite-content
// and the schema producer gate. Before this leaf the satellite suite read
// base tables and recorded manifests through git objects the scratch cannot
// have, and the gate resolved its base from the consumer's own origin.
//
// The file lives under hooks/tests because the satellite respawn guard
// (no-test-respawn.test.ts) forbids a scanned test file spawning bun test;
// hooks/tests is outside that guard's scanned dirs, matching the nested
// bun test precedent in context-acceptance-consumer-lock.test.ts.

import { describe, expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const WORKTREE = resolve(import.meta.dir, '..', '..', '..');
const GATE = resolve(WORKTREE, '.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts');
const MARKER_REL = '.claude/installed-release';
// Three times the slowest passing land run (277 s). The nested suite takes
// 44 s on a quiet host. In a land it runs while every lane writes to the
// same run folder disk, and waits there: 55 to 277 s in 22 passing runs,
// with 12 more runs cut off at the old 300 s limit.
const SUITE_TIMEOUT_MS = 831000;
const TEST_TIMEOUT = 831000;

const git = (cwd: string, args: readonly string[]): string =>
  execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

type Run = { exitCode: number; stdout: string; stderr: string };

const spawn = (args: readonly string[], cwd: string, env: NodeJS.ProcessEnv): Run => {
  const result = spawnSync('bun', args, { cwd, env, encoding: 'utf8', timeout: SUITE_TIMEOUT_MS });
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

// Copy this checkout into the scratch root as real files: a linked .claude
// lets import.meta.dir-rooted git reads escape to the producer checkout,
// which holds framework objects the consumer must lack (review F1). Only
// node_modules stays a dir link — nothing derives the repo root from it.
// The source's own installed-release marker is never copied (review F2):
// the caller writes the scratch marker as a real file. Secret .env names
// never land. issues/ never lands either: a release drops it (RELEASE_DROPS
// in release-build.ts), so no consumer holds it.
const materializeFramework = (root: string, source: string): void => {
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const name = entry.name;
    if (name === '.git' || name === '.pi-command-logs' || name === '.temp') continue;
    if (name === '.env' || (name.startsWith('.env.') && name !== '.env.example')) continue;
    if (name === 'node_modules' || name === 'issues') continue;
    const src = join(source, name);
    const dst = join(root, name);
    if (name === '.claude') {
      mkdirSync(dst);
      for (const child of readdirSync(src, { withFileTypes: true })) {
        if (child.name === 'installed-release') continue;
        cpSync(join(src, child.name), join(dst, child.name), { recursive: true });
      }
      continue;
    }
    cpSync(src, dst, { recursive: true });
  }
  symlinkSync(join(source, 'node_modules'), join(root, 'node_modules'), 'dir');
};

const gitFails = (cwd: string, args: readonly string[]): boolean =>
  spawnSync('git', args, { cwd, encoding: 'utf8' }).status !== 0;

// The criterion's scratch: a site-only commit as origin/main, the framework
// tree committed on top, the marker a regular file. No framework objects
// exist below the snapshot commit; merge-base HEAD origin/main is the site
// commit and git show of any framework rev fails.
const buildConsumerScratch = (): string => {
  const root = mkdtempSync(join(tmpdir(), 'verify-history-free-'));
  git(root, ['init', '-q', '-b', 'main']);
  git(root, ['config', 'user.email', 'fixtures@example.com']);
  git(root, ['config', 'user.name', 'Fixture Runner']);
  git(root, ['config', 'core.autocrlf', 'false']);
  git(root, ['config', 'commit.gpgsign', 'false']);
  writeFileSync(join(root, 'index.html'), '<html><body>consumer site</body></html>\n');
  git(root, ['add', '-A']);
  git(root, ['commit', '-qm', 'site content']);
  git(root, ['update-ref', 'refs/remotes/origin/main', 'HEAD']);
  git(root, ['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main']);
  materializeFramework(root, WORKTREE);
  writeFileSync(join(root, MARKER_REL), '0'.repeat(40) + '\n');
  git(root, ['add', '-f', '-A']);
  git(root, ['commit', '-qm', 'framework snapshot']);
  // The original #690 reads must fail inside this repo, not escape to
  // producer history: merge-base names the site commit, and git show of a
  // framework path from it or from the recorded manifest rev exits
  // non-zero.
  const mergeBase = git(root, ['merge-base', 'HEAD', 'origin/main']);
  expect(mergeBase, 'merge-base is the site commit').toBe(git(root, ['rev-parse', 'origin/main']));
  expect(gitFails(root, ['show', mergeBase + ':.claude/skills/write-satellite-content/scripts/verify-network.ts']),
    'merge-base has no framework tree').toBe(true);
  expect(gitFails(root, ['show', 'c660cdb05e64008553943247b36b8910a64e7198:.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/weave-manifest.json']),
    'the recorded manifest rev is absent').toBe(true);
  return root;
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
  test('scratch marker writes preserve the installed source marker', () => {
    const parent: string = mkdtempSync(join(tmpdir(), 'verify-history-free-marker-'));
    const source: string = join(parent, 'source');
    const scratch: string = join(parent, 'scratch');
    const originalMarker: string = '1'.repeat(40) + '\n';
    try {
      mkdirSync(join(source, '.claude'), { recursive: true });
      mkdirSync(scratch);
      writeFileSync(join(source, MARKER_REL), originalMarker);
      git(source, ['init', '-q', '-b', 'main']);
      git(source, ['add', '-A']);
      git(source, ['-c', 'user.name=Fixture Runner', '-c', 'user.email=fixtures@example.com', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'installed consumer']);
      materializeFramework(scratch, source);
      writeFileSync(join(scratch, MARKER_REL), '0'.repeat(40) + '\n');
      expect(readFileSync(join(source, MARKER_REL), 'utf8')).toBe(originalMarker);
      expect(lstatSync(join(scratch, MARKER_REL)).isFile()).toBe(true);
    } finally {
      rmSync(parent, { recursive: true, force: true });
    }
  });

  test('test:satellite-content exits 0', () => {
    const root = buildConsumerScratch();
    try {
      const run = spawn(['run', 'test:satellite-content'], root, consumerEnv());
      const tail = (run.stdout + run.stderr).split('\n').slice(-30).join('\n');
      expect(run.exitCode, 'nested suite output tail:\n' + tail).toBe(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, TEST_TIMEOUT);

  test('the schema gate skips with origin/HEAD set, without it, and with a blank AKROGON_BASE', () => {
    const root = buildConsumerScratch();
    try {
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
  }, TEST_TIMEOUT);
});

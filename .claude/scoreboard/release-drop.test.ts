/**
 * RELEASE DROP TEST - criterion 6: a release build on a temporary clone
 * holds no .claude/scoreboard/.
 *
 * Clones this worktree, commits a probe file under .claude/scoreboard/ on a
 * scratch branch, builds the release tree with the real buildReleaseCommit,
 * and asserts the probe is absent while an ordinary .claude/ file survives.
 * The test fails while RELEASE_DROPS lacks .claude/scoreboard.
 */

import { afterEach, describe, expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { buildReleaseCommit } from '../skills/admin-factory-update/scripts/release-build';

const WORKTREE_ROOT: string = path.resolve(import.meta.dir, '..', '..');

const cleanup: string[] = [];
afterEach(() => {
  for (const dir of cleanup.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function git(dir: string, args: readonly string[]): string {
  return execFileSync('git', ['-C', dir].concat(args), { encoding: 'utf8' }).trim();
}

describe('release build drops the scoreboard folder', () => {
  test('a release built on a temporary clone holds no .claude/scoreboard/ tree entries', () => {
    const root: string = mkdtempSync(path.join(tmpdir(), 'scoreboard-release-test-'));
    cleanup.push(root);
    const clone: string = path.join(root, 'framework');
    execFileSync('git', ['clone', '-q', '--shared', '--no-checkout', WORKTREE_ROOT, clone]);
    git(clone, ['config', 'user.email', 'fixture@example.com']);
    git(clone, ['config', 'user.name', 'fixture']);
    git(clone, ['checkout', '-qB', 'scratch-release-probe', 'HEAD']);

    mkdirSync(path.join(clone, '.claude', 'scoreboard'), { recursive: true });
    writeFileSync(path.join(clone, '.claude', 'scoreboard', 'probe.txt'), 'probe');
    git(clone, ['add', '.claude/scoreboard/probe.txt']);
    git(clone, ['commit', '-q', '--no-verify', '-m', 'probe: scoreboard probe file']);
    const ref: string = git(clone, ['rev-parse', 'HEAD']);

    const releaseCommit: string = buildReleaseCommit({ repoDir: clone, ref, previousRef: null });
    const scoreboardEntries: string = git(clone, ['ls-tree', '-r', '--name-only', releaseCommit, '--', '.claude/scoreboard']);
    expect(scoreboardEntries).toBe('');
    // an ordinary framework file survives the strip: the drop is scoped
    const surviving: string = git(clone, ['ls-tree', '--name-only', releaseCommit, '--', '.claude/skills/admin-factory-update/scripts/release-build.ts']);
    expect(surviving).toBe('.claude/skills/admin-factory-update/scripts/release-build.ts');
  }, 60000);

  test('a release tree ships no verification reference to the dropped scoreboard and its cheap lane executes', () => {
    const root: string = mkdtempSync(path.join(tmpdir(), 'scoreboard-release-exec-'));
    cleanup.push(root);
    const clone: string = path.join(root, 'framework');
    execFileSync('git', ['clone', '-q', '--shared', '--no-checkout', WORKTREE_ROOT, clone]);
    git(clone, ['config', 'user.email', 'fixture@example.com']);
    git(clone, ['config', 'user.name', 'fixture']);
    git(clone, ['checkout', '-qB', 'scratch-release-exec', 'HEAD']);
    const ref: string = git(clone, ['rev-parse', 'HEAD']);

    const releaseCommit: string = buildReleaseCommit({ repoDir: clone, ref, previousRef: null });
    git(clone, ['checkout', '-q', '--detach', releaseCommit]);
    const pkg: Record<string, unknown> = JSON.parse(readFileSync(path.join(clone, 'package.json'), 'utf8')) as Record<string, unknown>;
    const scripts: Record<string, string> = pkg.scripts as Record<string, string>;
    // the framework-only suite is dropped with its folder: the shipped
    // verification dependency chain carries no reference to it
    expect(scripts['test:stop-census']).toBeUndefined();
    expect(scripts['framework:verify:cheap']).not.toContain('test:stop-census');
    // execution proof: the cheap lane consumers run passes on the release tree.
    // release-only-history: the release commit no longer parents main, so the
    // schema producer gate cannot find a merge base in this detached probe —
    // exactly why the gate skips in a real consumer, whose checkout carries
    // the installed-release marker the updater writes. The probe installs
    // that consumer shape: the marker present and the leaf-only AKROGON_BASE
    // absent, as on a consumer machine.
    mkdirSync(path.join(clone, '.claude'), { recursive: true });
    writeFileSync(path.join(clone, '.claude', 'installed-release'), releaseCommit + '\n');
    const hostModules: string = path.join(WORKTREE_ROOT, 'node_modules');
    expect(existsSync(hostModules)).toBe(true);
    symlinkSync(hostModules, path.join(clone, 'node_modules'));
    const runEnv: NodeJS.ProcessEnv = { ...process.env };
    delete runEnv.AKROGON_BASE;
    const run: ReturnType<typeof spawnSync> = spawnSync('bun', ['run', 'framework:verify:cheap'], {
      cwd: clone,
      encoding: 'utf8',
      timeout: 280000,
      env: runEnv,
    });
    expect(run.error).toBeUndefined();
    expect(run.status).toBe(0);
  }, 300000);
});

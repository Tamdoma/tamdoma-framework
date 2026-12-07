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
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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
  test('a release built on a tiny fixture repo holds no .claude/scoreboard/ tree entries', () => {
    // cut-heavy replacement: the drop logic is content-independent, so the
    // fixture is a tiny Git repo holding the probe plus one ordinary file —
    // no clone of the real framework tree.
    const root: string = mkdtempSync(path.join(tmpdir(), 'scoreboard-release-test-'));
    cleanup.push(root);
    const clone: string = path.join(root, 'framework');
    mkdirSync(clone, { recursive: true });
    execFileSync('git', ['init', '-q', '-b', 'main', clone]);
    git(clone, ['config', 'user.email', 'fixture@example.com']);
    git(clone, ['config', 'user.name', 'fixture']);

    mkdirSync(path.join(clone, '.claude', 'scoreboard'), { recursive: true });
    writeFileSync(path.join(clone, '.claude', 'scoreboard', 'probe.txt'), 'probe');
    mkdirSync(path.join(clone, '.claude', 'skills', 'admin-factory-update', 'scripts'), { recursive: true });
    writeFileSync(path.join(clone, '.claude', 'skills', 'admin-factory-update', 'scripts', 'release-build.ts'), '// ordinary framework file\n');
    mkdirSync(path.join(clone, 'issues'), { recursive: true });
    writeFileSync(path.join(clone, 'issues', 'probe.md'), 'probe');
    git(clone, ['add', '-A']);
    git(clone, ['commit', '-q', '--no-verify', '-m', 'probe: scoreboard probe file']);
    const ref: string = git(clone, ['rev-parse', 'HEAD']);

    const releaseCommit: string = buildReleaseCommit({ repoDir: clone, ref, previousRef: null });
    const scoreboardEntries: string = git(clone, ['ls-tree', '-r', '--name-only', releaseCommit, '--', '.claude/scoreboard']);
    expect(scoreboardEntries).toBe('');
    // an ordinary framework file survives the strip: the drop is scoped
    const surviving: string = git(clone, ['ls-tree', '--name-only', releaseCommit, '--', '.claude/skills/admin-factory-update/scripts/release-build.ts']);
    expect(surviving).toBe('.claude/skills/admin-factory-update/scripts/release-build.ts');
  }, 60000);
});

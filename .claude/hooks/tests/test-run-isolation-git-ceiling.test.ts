import { expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { execFileSync } from 'node:child_process';
import { makeScratch, runPlainBunTest } from './harness/test-run-isolation-helpers';

// Proof for the test-run-isolation leaf, criterion 3: with TMPDIR inside a git
// worktree, a git command run in a folder under the temp folder that holds no
// .git must get git's "not a git repository" error, exactly as it does with
// the default TMPDIR. The preload's GIT_CEILING_DIRECTORIES assignment
// (realpath of os.tmpdir()) is what keeps git from discovering the enclosing
// worktree when fixture scratch lives inside one.

// The probe test file the child runs: git rev-parse inside a folder with no
// .git under the in-worktree TMPDIR must fail the same way it fails outside
// any repository.
const GIT_PROBE = `import { test, expect } from 'bun:test';
import { execFileSync } from 'node:child_process';
test('git rev-parse in a .git-less temp subfolder is refused', () => {
  const target = process.env.TRI_GIT_TARGET!;
  let error: unknown = null;
  try {
    execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: target, encoding: 'utf8', stdio: 'pipe' });
  } catch (thrown) {
    error = thrown;
  }
  expect(error, 'git rev-parse must fail in a folder with no .git').not.toBeNull();
  const message = String((error as { stderr?: string; message?: string }).stderr ?? (error as Error).message);
  expect(message, 'the failure is git not-a-repository').toContain('not a git repository');
});
`;

function gitInitRepo(repoDir: string): void {
  fs.mkdirSync(repoDir, { recursive: true });
  execFileSync('git', ['init', '-q', '.'], { cwd: repoDir, stdio: 'pipe' });
}

test('git-negative temp folders stay git-negative when TMPDIR sits inside a git worktree', () => {
  const scratch = makeScratch('tri-crit3-');
  try {
    // The "worktree": a scratch git repo; TMPDIR points inside it, exactly the
    // akrogon leaf-worktree shape that broke git-negative fixtures (#984).
    const worktree = path.join(scratch.dir, 'worktree');
    gitInitRepo(worktree);
    const tmpInside = path.join(worktree, 'tmp');
    fs.mkdirSync(tmpInside);
    const targetInWorktree = path.join(tmpInside, 'nogit');
    fs.mkdirSync(targetInWorktree);

    // Control: the same shape with TMPDIR in a plain non-git folder — this arm
    // holds today and guards the probe itself.
    const tmpOutside = path.join(scratch.dir, 'plain-tmp');
    fs.mkdirSync(tmpOutside);
    const targetOutside = path.join(tmpOutside, 'nogit');
    fs.mkdirSync(targetOutside);

    const probeFile = scratch.write('git-negative-probe.test.ts', GIT_PROBE);

    for (const [label, tmpdir, target] of [
      ['control TMPDIR outside any repo', tmpOutside, targetOutside],
      ['TMPDIR inside a git worktree', tmpInside, targetInWorktree],
    ] as const) {
      const run = runPlainBunTest([probeFile], { TMPDIR: tmpdir, TRI_GIT_TARGET: target }, 60_000);
      expect(
        run.status,
        `${label}: the git-negative probe must pass — the child preload must ceiling git discovery at the temp folder:\n${run.output.slice(-1500)}`,
      ).toBe(0);
      expect(run.output, `${label}: the probe case ran`).toContain('git rev-parse in a .git-less temp subfolder is refused');
    }
  } finally {
    scratch.cleanup();
  }
}, 120_000);

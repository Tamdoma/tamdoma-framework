import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Shared fresh-root fixture installer for tests that must run `bun install`
// outside the repo: hardlinked installs poison the shared global cache against
// worktree deletion, so every install here pins --backend=copyfile.
const SKIP_DIRS = new Set(['node_modules', '.git', '.astro', '.wrangler', 'dist', 'test-results', 'playwright-report', '.e2e-evidence']);
const SKIP_FILES = new Set(['dist-declared', '.text-contrast-report.json', 'provenance.json']);

function assertOutsideGitRepo(start) {
  let cur = start;
  while (true) {
    if (fs.existsSync(path.join(cur, '.git'))) {
      throw new Error('createFixtureRoot: root inside git repo: ' + start);
    }
    const parent = path.dirname(cur);
    if (parent === cur) return;
    cur = parent;
  }
}

function hasLockfile(dir) {
  return fs.existsSync(path.join(dir, 'bun.lock')) || fs.existsSync(path.join(dir, 'bun.lockb'));
}

export function createFixtureRoot(sourceDir, { installs = ['.'] } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), path.basename(sourceDir) + '-'));
  try {
    assertOutsideGitRepo(root);
    const fixtureDir = path.join(root, path.basename(sourceDir));
    fs.cpSync(sourceDir, fixtureDir, {
      recursive: true,
      filter: (src) => {
        const rel = path.relative(sourceDir, src);
        if (rel === '') return true;
        const segments = rel.split(path.sep);
        return !segments.some((s) => SKIP_DIRS.has(s)) && !SKIP_FILES.has(segments[segments.length - 1]);
      },
    });
    for (const d of installs) {
      const dir = path.join(fixtureDir, d);
      fs.writeFileSync(path.join(dir, 'bunfig.toml'), '[install]\nauto = "disable"\n');
      const args = ['install', '--backend=copyfile'];
      if (hasLockfile(dir)) args.push('--frozen-lockfile');
      // Transient registry/network failures (ETIMEDOUT and friends) dominate
      // this install's flake history: the spine forced-cause diagnosis
      // (emdash-trim-area) showed spawn-level ETIMEDOUT killing conversions
      // under load. One retry per install absorbs the transient class without
      // hiding a persistent failure — the second failure throws identically.
      let res = spawnSync('bun', args, { cwd: dir, encoding: 'utf8' });
      if (res.error) throw res.error;
      const transient = (r) => {
        const text = String(r.stderr ?? '') + String(r.stdout ?? '');
        return r.status !== 0 && /ETIMEDOUT|ECONNRESET|ECONNREFUSED|EAI_AGAIN|network timeout/i.test(text);
      };
      if (transient(res)) {
        res = spawnSync('bun', args, { cwd: dir, encoding: 'utf8' });
        if (res.error) throw res.error;
      }
      if (res.status !== 0) {
        const stderrTail = String(res.stderr ?? '').slice(-2048);
        throw new Error(
          'createFixtureRoot: install failed: ' + ['bun', ...args].join(' ') +
          ' (cwd ' + dir + ') exited ' + res.status + '\n' + stderrTail
        );
      }
    }
    let disposed = false;
    const dispose = () => {
      if (disposed) return;
      disposed = true;
      process.off('exit', dispose);
      fs.rmSync(root, { recursive: true, force: true });
    };
    // Runs under node and plain `bun` callers (scripts, Playwright), covering
    // module-scope throws that exit before any afterAll hook is registered.
    // Never runs under `bun test`: the runner exits natively without firing
    // exit handlers, the root cause of #987 that sibling units fix at call sites.
    process.on('exit', dispose);
    return { root, fixtureDir, dispose };
  } catch (error) {
    fs.rmSync(root, { recursive: true, force: true });
    throw error;
  }
}

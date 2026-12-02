import { expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { CHECKOUT_ROOT } from './harness/test-run-isolation-helpers';

// Proofs for the test-run-isolation leaf, criterion 4: a createFixtureRoot
// root at each design Q3 site is removed when a throw lands after the create
// and before the test's own cleanup. Each probe copies the REAL site file into
// scratch, rewrites its relative imports to absolute checkout paths, injects
// one deliberate throw inside the site's unprotected window (after the create,
// before the disposal path), and runs the copy as a child `bun test` at the
// checkout root with TMPDIR pinned to the probe's counting dir. The proof is
// the leftover count in that TMPDIR: on the unfixed file the root leaks
// (createFixtureRoot's process-exit handler never runs under `bun test`); on
// the fixed file it is zero.
//
// The injection is the deliberate violation itself — the red-at-planning run
// is this same probe over the unmodified file, no separate edit needed.

const WORKER_RESPONSE = path.join(CHECKOUT_ROOT, '.claude', 'skills', 'dev-build-astro', 'test', 'emdash-kit', 'worker-response.test.ts');
const EMDASH_BUILD_SITE = path.join(CHECKOUT_ROOT, '.claude', 'skills', 'dev-cf-workers-deploy', 'test', 'emdash-build-site.test.ts');
const MEDIA_RANGE = path.join(CHECKOUT_ROOT, '.claude', 'skills', 'dev-cf-workers-deploy', 'test', 'media-range.test.ts');
const UPLOAD_REVIEW = path.join(CHECKOUT_ROOT, '.claude', 'skills', 'dev-cf-workers-deploy', 'test', 'upload-review-rejection.test.ts');
const LOCAL_DEV_DEADLINE = path.join(CHECKOUT_ROOT, '.claude', 'skills', 'dev-build-astro', 'test', 'emdash-kit', 'local-dev-deadline.test.ts');

const PROBE_THROW = `throw new Error('test-run-isolation-probe');`;

interface ProbeSpec {
  readonly name: string;
  readonly source: string;
  readonly leftoverPrefix: string;
  // Anchor must be unique in the file. The throw is injected before or after
  // the anchor line as directed.
  readonly anchor: string;
  readonly position: 'before' | 'after';
  readonly select?: string;
  readonly timeoutMs: number;
}

// Resolve the leading static import statements against the copied file's
// origin directory, and pin import.meta.dir to the origin directory, so the
// copy exercises the real libraries and fixtures exactly as the original
// does. Only the contiguous import block at the top of the file is rewritten:
// template literals deeper in these files carry relative import strings as
// worker source text, and those must never be touched. The site files hold no
// dynamic relative imports (verified: their one dynamic import resolves
// through path.join, not a specifier literal).
function rebaseImports(source: string, originDir: string): string {
  const lines = source.split('\n');
  let inStatement = false;
  let blockOpen = true;
  const rewritten = lines.map((line) => {
    if (!blockOpen) return line;
    const blankOrComment = /^\s*$/.test(line) || /^\s*\/\//.test(line);
    const startsImport = /^import\s/.test(line);
    if (!blankOrComment && !startsImport && !inStatement) {
      // First real code line: the leading import block is over. Everything
      // below — including import-shaped lines inside template literals —
      // passes through untouched.
      blockOpen = false;
      return line;
    }
    if (!startsImport && !inStatement) return line;
    const out = line.replace(/(from\s*)(["'])(\.[^"'\n]+)(["'])/, (_match, prefix: string, open: string, spec: string, close: string) => {
      return `${prefix}${open}${path.resolve(originDir, spec)}${close}`;
    });
    // A multiline import stays open until its `from` line.
    inStatement = /[{,]\s*$/.test(line) && !/from\s+["']/.test(line) ? true : /from\s+["']/.test(line) || /^import\s+["']/.test(line) ? false : inStatement;
    return out;
  });
  return rewritten.join('\n').replace(/\bimport\.meta\.dir\b/g, JSON.stringify(originDir));
}

function injectThrow(source: string, anchor: string, position: 'before' | 'after', probeName: string): string {
  const at = source.indexOf(anchor);
  if (at === -1) throw new Error(`${probeName}: injection anchor not found — the site file drifted: ${anchor.slice(0, 80)}`);
  if (source.indexOf(anchor, at + 1) !== -1) throw new Error(`${probeName}: injection anchor is not unique: ${anchor.slice(0, 80)}`);
  if (position === 'before') {
    return `${source.slice(0, at)}${PROBE_THROW}\n${source.slice(at)}`;
  }
  const lineEnd = source.indexOf('\n', at + anchor.length);
  const insertAt = lineEnd === -1 ? source.length : lineEnd + 1;
  return `${source.slice(0, insertAt)}${PROBE_THROW}\n${source.slice(insertAt)}`;
}

const PROBES: ProbeSpec[] = [
  {
    // S2: module-top create, then requires and Bun.serve before the try that
    // disposes. Injected right after the create.
    name: 'worker-response module-top create',
    source: WORKER_RESPONSE,
    leftoverPrefix: 'site-',
    anchor: 'const siteFx: { fixtureDir: string; dispose(): void } = createFixtureRoot(path.join(import.meta.dir, "site"));',
    position: 'after',
    timeoutMs: 120_000,
  },
  {
    // S1: bootWithStaticBuild never disposes its root. Injected inside the
    // helper after the config write, before bootWorker — the throw lands
    // inside the always-slash test, so afterAll runs (probed bun behavior).
    name: 'worker-response bootWithStaticBuild',
    source: WORKER_RESPONSE,
    leftoverPrefix: 'site-',
    anchor: '  const booted = await bootWorker(scratch);',
    position: 'before',
    select: '^an always-slash site redirects a slashless 200 html page path to the slash form$',
    timeoutMs: 300_000,
  },
  {
    // S3: green and red are created before the try. Injected between the red
    // create and the try.
    name: 'emdash-build-site creates before try',
    source: EMDASH_BUILD_SITE,
    leftoverPrefix: 'site-',
    anchor: '  try {\n    symlinkSync(',
    position: 'before',
    select: '^kit site builds through buildEmdashProject',
    timeoutMs: 600_000,
  },
  {
    // S4: module-top create, then top-level awaits with no protection before
    // afterAll(cleanup). Injected right after the create.
    name: 'media-range module-top create',
    source: MEDIA_RANGE,
    leftoverPrefix: 'upload-review-miniflare-',
    anchor: 'const fixtureFx: { fixtureDir: string; dispose(): void } = createFixtureRoot(path.join(import.meta.dir, "fixtures", "upload-review-miniflare"));',
    position: 'after',
    timeoutMs: 120_000,
  },
  {
    // S5: the sync requireFromFixture runs between the create and the boot
    // try. Injected after the requires, before the boot function.
    name: 'upload-review-rejection require before try',
    source: UPLOAD_REVIEW,
    leftoverPrefix: 'upload-review-miniflare-',
    anchor: '// Boot the deployed review shape',
    position: 'before',
    timeoutMs: 120_000,
  },
  {
    // S6: slowFixture's config edit after the create has no dispose on throw.
    // Injected after the edit, before the return.
    name: 'local-dev-deadline slowFixture edit',
    source: LOCAL_DEV_DEADLINE,
    leftoverPrefix: 'site-',
    anchor: '  return root;\n}',
    position: 'before',
    select: '^startLocalEmDash rejects at its deadline',
    timeoutMs: 600_000,
  },
];

function leftoverRoots(countingDir: string, prefix: string): string[] {
  if (!fs.existsSync(countingDir)) return [];
  return fs.readdirSync(countingDir).filter((entry) => entry.startsWith(prefix));
}

for (const probe of PROBES) {
  test(`${probe.name}: a throw after the create leaves no fixture root`, () => {
    const probeRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tri-crit4-probe-'));
    try {
      const countingDir = path.join(probeRoot, 'counted-tmp');
      const copyDir = path.join(probeRoot, 'copy');
      fs.mkdirSync(countingDir);
      fs.mkdirSync(copyDir);
      const original = fs.readFileSync(probe.source, 'utf8');
      // Anchor against the original bytes first, then rebase: the rewrite
      // replaces import.meta.dir, which anchors can legitimately contain.
      const injected = injectThrow(original, probe.anchor, probe.position, probe.name);
      const patched = rebaseImports(injected, path.dirname(probe.source));
      const importBlock = patched.split('\n').slice(0, 12).join('\n');
      expect(importBlock, 'import rewrite is total in the leading block').not.toMatch(/from\s+["']\.[^"']*["']/);
      const copyFile = path.join(copyDir, `${probe.name.replace(/\s+/g, '-')}.test.ts`);
      fs.writeFileSync(copyFile, patched);

      const args = ['test', copyFile, ...(probe.select ? ['-t', probe.select] : [])];
      const child = spawnSync(process.execPath, args, {
        cwd: CHECKOUT_ROOT,
        env: { ...process.env, TMPDIR: countingDir },
        encoding: 'utf8',
        timeout: probe.timeoutMs,
      });
      const output = (child.stdout ?? '') + (child.stderr ?? '');
      expect(child.error, `child spawn completed within budget for ${probe.name}`).toBeUndefined();
      expect(output, 'the injected throw surfaced in the child run').toContain('test-run-isolation-probe');
      const leftovers = leftoverRoots(countingDir, probe.leftoverPrefix);
      expect(
        leftovers.join(', '),
        `${probe.name}: fixture roots left in the temp folder after the throw (exit ${child.status}):\n${output.slice(-1200)}`,
      ).toBe('');
    } finally {
      fs.rmSync(probeRoot, { recursive: true, force: true });
    }
  }, 660_000);
}

test('worker-response green run leaves no fixture roots behind', () => {
  // The brief's worker-response observation as a criterion-level guard: the
  // bootWithStaticBuild roots leak on every GREEN run on the unfixed file.
  // A plain run of the real file with a pinned TMPDIR must end with a zero
  // fixture-root delta.
  const probeRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tri-crit4-green-'));
  try {
    const countingDir = path.join(probeRoot, 'counted-tmp');
    fs.mkdirSync(countingDir);
    const before = leftoverRoots(countingDir, 'site-').length;
    const child = spawnSync(process.execPath, ['test', WORKER_RESPONSE], {
      cwd: CHECKOUT_ROOT,
      env: { ...process.env, TMPDIR: countingDir },
      encoding: 'utf8',
      timeout: 600_000,
    });
    const output = (child.stdout ?? '') + (child.stderr ?? '');
    const after = leftoverRoots(countingDir, 'site-');
    expect(child.error, 'worker-response run completed within budget').toBeUndefined();
    expect(child.status, `worker-response green run exit:\n${output.slice(-1200)}`).toBe(0);
    expect(after.length - before, `fixture roots leaked by a green run: ${after.join(', ') || 'none'}`).toBe(0);
  } finally {
    fs.rmSync(probeRoot, { recursive: true, force: true });
  }
}, 660_000);

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'bun:test';

// playback-to-core criterion 3, proven at the real boundary (no launch mock):
// with the configured browser binary missing, the playback proof fails with a
// reason naming the binary and the launch error, bun test reports the failure
// and exits normally (never code 3 from a raw process.exit), and the proof's
// server scratch and browser runtime dirs are cleaned up.
// The child gets a private TMPDIR: cleanup evidence is attributable — under
// framework:verify:core other lanes hold live page-measure-* dirs in the
// shared os.tmpdir(), so a shared scan can never tell this proof's leak from
// a sibling's in-flight runtime dir.
const REPO_ROOT: string = resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const PROOF_PATH: string =
  './.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts';
const MISSING_BINARY: string = '/nonexistent/browser/playback-to-core-missing';
// The bunfig test preload mkdtemps a tamdoma-hooks-spec-* sandbox root per
// bun test process (runner artifact, kept by design); only the proof's own
// prefixes count as leak evidence.
const SCRATCH_DIRS: RegExp = /^(playback-control-|playback-persist-|page-measure-)/;

test(
  'missing browser binary fails the proof with a named reason and cleans up',
  (): void => {
    const childTmp: string = mkdtempSync(join(tmpdir(), 'plf-'));
    try {
      const run = spawnSync(process.execPath, ['test', '--isolate', PROOF_PATH], {
        cwd: REPO_ROOT,
        encoding: 'utf8',
        timeout: 120000,
        env: {
          ...process.env,
          TMPDIR: childTmp,
          CDP_BROWSER_BINARY: MISSING_BINARY,
          CHROME_PATH: '',
        },
      });
      expect(run.error, 'child run errored or timed out').toBeUndefined();
      const output: string = `${run.stdout ?? ''}\n${run.stderr ?? ''}`;
      // bun test reports failing tests as exit 1; exit 3 means a raw
      // process.exit(3) escaped the launch path before cleanup/reporting.
      expect(run.status, output).not.toBe(0);
      expect(run.status, output).not.toBe(3);
      expect(output, 'failure must carry the unavailable-browser reason').toContain(
        'BROWSER_UNAVAILABLE',
      );
      expect(output, 'failure must name the configured binary').toContain(MISSING_BINARY);
      expect(output, 'failure must name the launch error').toMatch(/ENOENT|not found|launch/i);
      // The proof's scratch (playback-control-*, playback-persist-*) and
      // browser runtime (page-measure-*) dirs all live under the child's
      // private TMPDIR; a clean exit leaves none of them behind.
      const leftovers: string[] = readdirSync(childTmp).filter((d) => SCRATCH_DIRS.test(d));
      expect(leftovers, 'server scratch or browser runtime dirs left behind').toEqual([]);
    } finally {
      rmSync(childTmp, { recursive: true, force: true });
    }
  },
  { timeout: 150000 },
);

const CLI_PATH: string = resolve(import.meta.dir, 'playback-probe.mjs');
const FIXTURE_SERVE: string = resolve(
  import.meta.dir,
  '..', '..', '..', 'test', 'variant-review-fixtures', 'playback-content',
);

// Codec lane rule: the playback CLI is the real-Chrome lane (brief criterion
// 3). With no override and no Chrome-family binary resolvable it must halt
// BROWSER_UNAVAILABLE naming the Chrome it needs — never run codecs on the
// managed Chromium and write a clean exit-0 record (review F1, shown by
// implementation/review-B-playback-no-chrome.log's exit-0 managed record).
test(
  'playback-probe CLI fails naming real Chrome when no Chrome-family binary exists',
  (): void => {
    const childTmp: string = mkdtempSync(join(tmpdir(), 'plf-nochrome-'));
    try {
      const bin: string = join(childTmp, 'bin');
      mkdirSync(bin);
      for (const tool of ['which', 'node', 'blepsis']) {
        symlinkSync(
          spawnSync('which', [tool], { encoding: 'utf8' }).stdout.trim(),
          join(bin, tool),
        );
      }
      const serve: string = join(childTmp, 'serve');
      cpSync(FIXTURE_SERVE, serve, { recursive: true });
      const out: string = join(childTmp, 'record.json');
      const run = spawnSync(
        process.execPath,
        [CLI_PATH, '--serve', serve, '--map', join(serve, 'playback-probe-map-variant-01.json'), '--url-path', 'variant-01-content.html', '--out', out],
        {
          cwd: REPO_ROOT,
          encoding: 'utf8',
          timeout: 120000,
          env: {
            ...process.env,
            TMPDIR: childTmp,
            PATH: bin,
            CDP_BROWSER_BINARY: '',
            CHROME_PATH: '',
          },
        },
      );
      expect(run.error, 'child run errored or timed out').toBeUndefined();
      const output: string = `${run.stdout ?? ''}\n${run.stderr ?? ''}`;
      expect(run.status, output).not.toBe(0);
      expect(output, 'failure must carry the unavailable-browser reason').toContain(
        'BROWSER_UNAVAILABLE',
      );
      expect(output, 'failure must name the real-Chrome binary the lane pins').toContain(
        'google-chrome',
      );
      expect(existsSync(out), 'no codec record may be written without real Chrome').toBe(false);
    } finally {
      rmSync(childTmp, { recursive: true, force: true });
    }
  },
  { timeout: 150000 },
);

// A configured CHROME_PATH is an explicit real-Chrome override (plan D1): the
// missing-Chrome sentinel applies only when no override is set (plan D3a), so
// a CHROME_PATH-only run with no Chrome on PATH must record on that Chrome
// (review-B F1 re-check: the sentinel rejected the configured browser).
test(
  'playback-probe CLI records on a configured CHROME_PATH when PATH has no Chrome',
  (): void => {
    const chrome: string = spawnSync('which', ['google-chrome-stable'], { encoding: 'utf8' }).stdout.trim();
    expect(chrome, 'this real-Chrome lane needs google-chrome-stable installed').not.toBe('');
    const childTmp: string = mkdtempSync(join(tmpdir(), 'plf-chromepath-'));
    try {
      const bin: string = join(childTmp, 'bin');
      mkdirSync(bin);
      // The google-chrome wrapper script needs these coreutils; no Chrome name is on PATH.
      for (const tool of ['which', 'node', 'blepsis', 'grep', 'readlink', 'dirname', 'mkdir', 'cat']) {
        symlinkSync(
          spawnSync('which', [tool], { encoding: 'utf8' }).stdout.trim(),
          join(bin, tool),
        );
      }
      const serve: string = join(childTmp, 'serve');
      cpSync(FIXTURE_SERVE, serve, { recursive: true });
      const out: string = join(childTmp, 'record.json');
      const run = spawnSync(
        process.execPath,
        [CLI_PATH, '--serve', serve, '--map', join(serve, 'playback-probe-map-variant-01.json'), '--url-path', 'variant-01-content.html', '--out', out],
        {
          cwd: REPO_ROOT,
          encoding: 'utf8',
          timeout: 120000,
          env: {
            ...process.env,
            TMPDIR: childTmp,
            PATH: bin,
            CDP_BROWSER_BINARY: '',
            CHROME_PATH: chrome,
          },
        },
      );
      expect(run.error, 'child run errored or timed out').toBeUndefined();
      const output: string = `${run.stdout ?? ''}\n${run.stderr ?? ''}`;
      expect(output, 'a configured CHROME_PATH must not be reported unavailable').not.toContain(
        'BROWSER_UNAVAILABLE',
      );
      expect(existsSync(out), output).toBe(true);
    } finally {
      rmSync(childTmp, { recursive: true, force: true });
    }
  },
  { timeout: 150000 },
);

test(
  'playback proof uses a configured CHROME_PATH when PATH has no Chrome',
  (): void => {
    const chrome: string = spawnSync('which', ['google-chrome-stable'], { encoding: 'utf8' }).stdout.trim();
    expect(chrome, 'this real-Chrome lane needs google-chrome-stable installed').not.toBe('');
    const childTmp: string = mkdtempSync(join(tmpdir(), 'plf-proof-chromepath-'));
    try {
      const bin: string = join(childTmp, 'bin');
      mkdirSync(bin);
      for (const tool of ['which', 'node', 'blepsis', 'grep', 'readlink', 'dirname', 'mkdir', 'cat']) {
        symlinkSync(
          spawnSync('which', [tool], { encoding: 'utf8' }).stdout.trim(),
          join(bin, tool),
        );
      }
      const run = spawnSync(
        process.execPath,
        ['test', '--isolate', '--timeout=150000', PROOF_PATH],
        {
          cwd: REPO_ROOT,
          encoding: 'utf8',
          timeout: 150000,
          env: { ...process.env, TMPDIR: childTmp, PATH: bin, CDP_BROWSER_BINARY: '', CHROME_PATH: chrome },
        },
      );
      expect(run.error, 'child run errored or timed out').toBeUndefined();
      expect(run.status, `${run.stdout ?? ''}\n${run.stderr ?? ''}`).toBe(0);
    } finally {
      rmSync(childTmp, { recursive: true, force: true });
    }
  },
  { timeout: 180000 },
);

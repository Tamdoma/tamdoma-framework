import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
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

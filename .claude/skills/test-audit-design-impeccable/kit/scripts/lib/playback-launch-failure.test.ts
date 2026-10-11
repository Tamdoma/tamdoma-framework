import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { expect, test } from 'bun:test';

// playback-to-core criterion 3, proven at the real boundary (no launch mock):
// with the configured browser binary missing, the playback proof fails with a
// reason naming the binary and the launch error, bun test reports the failure
// and exits normally (never code 3 from a raw process.exit), and the proof's
// server scratch and browser runtime dirs are cleaned up.
const REPO_ROOT: string = resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const PROOF_PATH: string =
  './.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts';
const MISSING_BINARY: string = '/nonexistent/browser/playback-to-core-missing';
const SCRATCH_DIRS: RegExp = /^(playback-control-|playback-persist-|page-measure-)/;

test(
  'missing browser binary fails the proof with a named reason and cleans up',
  (): void => {
    const run = spawnSync(process.execPath, ['test', '--isolate', PROOF_PATH], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      timeout: 120000,
      env: { ...process.env, CDP_BROWSER_BINARY: MISSING_BINARY, CHROME_PATH: '' },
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
    const leftovers: string[] = readdirSync(tmpdir()).filter((d) => SCRATCH_DIRS.test(d));
    expect(leftovers, 'server scratch or browser runtime dirs left behind').toEqual([]);
  },
  { timeout: 150000 },
);

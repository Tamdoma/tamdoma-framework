import { test, expect, describe } from 'bun:test';
import { execFileSync } from 'child_process';
import { existsSync, mkdtempSync, cpSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

/**
 * Recorded-run replay for the variant-count-and-briefs proof surface (plan
 * D8). Live runs are gated behind --record; this test replays committed
 * evidence.
 */

const ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const CHECK_SCRIPT = join(ROOT, '.claude/workflow/scripts/check-variant-count-proofs.ts');
const RECORDING_DIR = join(ROOT, '.claude/workflow/scripts/recordings/variant-count-proofs');
const CASES = ['one-design', 'mini-blueprint', 'targeted'];

function runCheck(args: string[]): { status: number; output: string } {
  const result = Bun.spawnSync(['bun', CHECK_SCRIPT, ...args], {
    cwd: ROOT,
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 120_000,
    env: { ...process.env, BUN_OPTIONS: '' },
  });
  const output = result.stdout.toString() + result.stderr.toString();
  return { status: result.exitCode ?? 2, output };
}

describe('variant-count-proofs check', () => {
  test('replays committed evidence and re-derives verdicts', () => {
    if (!existsSync(join(RECORDING_DIR, 'cases', 'one-design', 'evidence.json'))) {
      console.log('variant-count-proofs: recordings not yet committed; skipping replay');
      return;
    }
    const scratch = mkdtempSync(join(tmpdir(), 'vcb-replay-'));
    const copied = join(scratch, 'recordings');
    cpSync(RECORDING_DIR, copied, { recursive: true });
    const { status, output } = runCheck(['--recording', copied]);
    expect(status).toBe(0);
    for (const name of CASES) {
      expect(output).toContain('PASS ' + name);
    }
  });

  test('recording dir with corrupted evidence fails', () => {
    if (!existsSync(join(RECORDING_DIR, 'cases', 'one-design', 'evidence.json'))) {
      console.log('variant-count-proofs: recordings not yet committed; skipping negative check');
      return;
    }
    const scratch = mkdtempSync(join(tmpdir(), 'vcb-bad-'));
    const copied = join(scratch, 'recordings');
    cpSync(RECORDING_DIR, copied, { recursive: true });
    const ev = join(copied, 'cases', 'one-design', 'evidence.json');
    const parsed = JSON.parse(require('fs').readFileSync(ev, 'utf8'));
    parsed.launch_error = 'tampered';
    require('fs').writeFileSync(ev, JSON.stringify(parsed));
    const { status, output } = runCheck(['--recording', copied]);
    expect(status).toBe(1);
    expect(output).toContain('FAIL one-design');
  });
});

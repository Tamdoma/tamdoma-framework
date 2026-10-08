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
const CASES = ['one-design', 'mini-blueprint', 'targeted', 'conflict'];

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

  test('conflict recording with the report stripped fails', () => {
    if (!existsSync(join(RECORDING_DIR, 'cases', 'conflict', 'evidence.json'))) {
      console.log('variant-count-proofs: conflict recording not yet committed; skipping negative check');
      return;
    }
    const scratch = mkdtempSync(join(tmpdir(), 'vcb-conflict-bad-'));
    const copied = join(scratch, 'recordings');
    cpSync(RECORDING_DIR, copied, { recursive: true });
    const assignments = join(copied, 'cases', 'conflict', 'plan', '_variant-assignments.yaml');
    const stripped = require('fs').readFileSync(assignments, 'utf8').split('\n')
      .filter((line: string, i: number, lines: string[]) => {
        const start = lines.findIndex((l: string) => /^conflicts:/.test(l));
        if (start === -1 || i < start) return true;
        const end = lines.findIndex((l: string, j: number) => j > start && /^[a-z_]+:/.test(l));
        return end !== -1 && i >= end;
      })
      .join('\n');
    require('fs').writeFileSync(assignments, stripped);
    const { status, output } = runCheck(['--recording', copied]);
    expect(status).toBe(1);
    expect(output).toContain('FAIL conflict');
  });
});

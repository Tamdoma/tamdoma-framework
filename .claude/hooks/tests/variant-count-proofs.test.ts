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

function copyRecordings(destination: string): void {
  if (!existsSync(RECORDING_DIR)) {
    throw new Error('MISSING_PREREQ(variant-count recordings): ' + RECORDING_DIR + ' absent. Provide it: restore the committed recordings or regenerate with bun .claude/workflow/scripts/check-variant-count-proofs.ts --record');
  }
  cpSync(RECORDING_DIR, destination, { recursive: true });
}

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
    const scratch = mkdtempSync(join(tmpdir(), 'vcb-replay-'));
    const copied = join(scratch, 'recordings');
    copyRecordings(copied);
    const { status, output } = runCheck(['--recording', copied]);
    expect(status).toBe(0);
    for (const name of CASES) {
      expect(output).toContain('PASS ' + name);
    }
  });

  test('recording dir with corrupted evidence fails', () => {
    const scratch = mkdtempSync(join(tmpdir(), 'vcb-bad-'));
    const copied = join(scratch, 'recordings');
    copyRecordings(copied);
    const ev = join(copied, 'cases', 'one-design', 'evidence.json');
    const parsed = JSON.parse(require('fs').readFileSync(ev, 'utf8'));
    parsed.launch_error = 'tampered';
    require('fs').writeFileSync(ev, JSON.stringify(parsed));
    const { status, output } = runCheck(['--recording', copied]);
    expect(status).toBe(1);
    expect(output).toContain('FAIL one-design');
  });

  test('conflict recording with the report stripped fails', () => {
    const scratch = mkdtempSync(join(tmpdir(), 'vcb-conflict-bad-'));
    const copied = join(scratch, 'recordings');
    copyRecordings(copied);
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

  test('conflict recording fails when the prep log drops the requirement id', () => {
    const scratch = mkdtempSync(join(tmpdir(), 'vcb-req-bad-'));
    const copied = join(scratch, 'recordings');
    copyRecordings(copied);
    const prepLog = join(copied, 'cases', 'conflict', 'prep-log.md');
    const rewritten = require('fs').readFileSync(prepLog, 'utf8').replace(/req-1/g, 'req-9');
    require('fs').writeFileSync(prepLog, rewritten);
    const { status, output } = runCheck(['--recording', copied]);
    expect(status).toBe(1);
    expect(output).toContain('FAIL conflict');
  });

  test('conflict recording passes without the word conflict', () => {
    const scratch = mkdtempSync(join(tmpdir(), 'vcb-noword-'));
    const copied = join(scratch, 'recordings');
    copyRecordings(copied);
    const prepLog = join(copied, 'cases', 'conflict', 'prep-log.md');
    const rewritten = require('fs').readFileSync(prepLog, 'utf8')
      .replace(/# Prep log: vcb \(conflict walk\)/, '# Prep log: vcb (dispute walk)')
      .replace(/## Conflict report \(operator action needed\)/, '## Dispute report (operator action needed)')
      .replace(/\(`conflict-brief\.md`\)/, '(the supplied brief)');
    require('fs').writeFileSync(prepLog, rewritten);
    const { status, output } = runCheck(['--recording', copied]);
    expect(status).toBe(0);
    expect(output).toContain('PASS conflict');
  });
});

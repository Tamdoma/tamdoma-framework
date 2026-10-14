import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, relative, resolve } from 'node:path';

const repo: string = resolve(import.meta.dir, '../../../../..');
const lanes: readonly string[] = ['hero-small-h1', 'action-activation'];

test('diagnostic lane traces and the action report remain readable after runner exit', () => {
  const outputs: Set<string> = new Set<string>();
  try {
    for (const lane of lanes) {
      const result: SpawnSyncReturns<string> = spawnSync('bun', ['run', `test:e2e:${lane}`], {
        cwd: repo,
        env: { ...process.env, TAMDOMA_DIAGNOSTIC_RERUN: '1' },
        encoding: 'utf8',
        timeout: 240000,
      });
      expect(result.status, result.stdout + result.stderr).toBe(0);
      const artifactLine: string = result.stdout.split('\n').find((line: string): boolean =>
        line.startsWith(`${lane}: trace artifacts: `),
      )!;
      const traces: string[] = artifactLine.slice(`${lane}: trace artifacts: `.length).split(', ');
      expect(traces.length).toBeGreaterThan(0);
      for (const trace of traces) {
        outputs.add(dirname(dirname(trace)));
        expect(readFileSync(trace).subarray(0, 2).toString()).toBe('PK');
        expect(relative(tmpdir(), trace).startsWith('..')).toBe(true);
      }
      if (lane === 'action-activation') {
        const reportLine: string = result.stdout.split('\n').find((line: string): boolean =>
          line.startsWith('action-activation: report '),
        )!;
        const reportPath: string = reportLine.slice('action-activation: report '.length);
        const report: { status: string; traces: string[] } = JSON.parse(readFileSync(reportPath, 'utf8'));
        expect(report.status).toBe('pass');
        expect(report.traces).toEqual(traces);
      }
    }
  } finally {
    for (const output of outputs) rmSync(output, { recursive: true, force: true });
  }
}, 480000);

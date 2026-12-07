import * as fs from 'node:fs';
import * as path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';

const runner: string = path.join(process.cwd(), '.claude/hooks/scripts/run-verify-stages.ts');
const source: string = fs.readFileSync(runner, 'utf8');
const marker: string = 'return outcome.status ?? 1;';
assert.equal(source.split(marker).length, 2, 'Expected one stage-status propagation site');
try {
  fs.writeFileSync(runner, source.replace(marker, 'return 0;'));
  const result: SpawnSyncReturns<string> = spawnSync('bun', [
    'test', '--timeout=10000', './.claude/hooks/tests/run-with-root-state-guard.test.ts',
  ], { cwd: process.cwd(), encoding: 'utf8' });
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  if (result.error) throw result.error;
  if (result.signal) throw new Error(`Proof terminated by ${result.signal}`);
  process.exitCode = result.status as number;
} finally {
  fs.writeFileSync(runner, source);
}

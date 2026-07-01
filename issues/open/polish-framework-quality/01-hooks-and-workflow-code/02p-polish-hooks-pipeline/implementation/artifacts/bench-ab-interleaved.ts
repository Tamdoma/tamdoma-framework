#!/usr/bin/env bun
/**
 * Issue work product: interleaved A/B re-run for entries whose first-pass median
 * regressed within noise. A = baseline checkout, B = polished worktree; spawns
 * alternate A,B,A,B... in one session so machine drift affects both equally.
 *
 * Usage: bun bench-ab-interleaved.ts <baseline-root> <polished-root>
 */
import { spawnSync } from 'child_process';

const [baselineRoot, polishedRoot] = [process.argv[2], process.argv[3]];
if (!baselineRoot || !polishedRoot) {
  console.error('Usage: bun bench-ab-interleaved.ts <baseline-root> <polished-root>');
  process.exit(1);
}

const ENTRIES = [
  { name: 'userprompt-controls', entry: '.claude/hooks/userprompt/userprompt-controls.ts', payload: { prompt: 'hello world' } },
  { name: 'index (Edit)', entry: '.claude/hooks/index.ts', payload: { tool_name: 'Edit', tool_input: { file_path: '.temp/bench.md', old_string: 'a', new_string: 'b' } } }
] as const;

const N = 15;

function medianOf(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]!;
}

function timedRun(root: string, entry: string, input: string): number {
  const start = performance.now();
  spawnSync('bun', [entry], {
    cwd: root,
    input,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_MODE: 'true' }
  });
  return performance.now() - start;
}

console.log('entry\tbaseline_median_ms\tpolished_median_ms\tdelta_ms');
for (const bench of ENTRIES) {
  const input = JSON.stringify(bench.payload);
  const a: number[] = [];
  const b: number[] = [];
  for (let i = 0; i < N; i++) {
    a.push(timedRun(baselineRoot, bench.entry, input));
    b.push(timedRun(polishedRoot, bench.entry, input));
  }
  const am = medianOf(a);
  const bm = medianOf(b);
  console.log(`${bench.name}\t${am.toFixed(1)}\t${bm.toFixed(1)}\t${(bm - am).toFixed(1)}`);
}

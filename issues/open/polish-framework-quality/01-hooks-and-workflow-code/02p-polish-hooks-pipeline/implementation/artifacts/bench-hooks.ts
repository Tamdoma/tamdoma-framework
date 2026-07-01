#!/usr/bin/env bun
/**
 * Issue work product for polish-hooks-pipeline: per-entry hook process benchmark.
 * Spawns each registered hook command as a real `bun <entry>` process, N=15 runs,
 * reports per-entry median wall time plus headroom against the registered timeout
 * ceiling (.claude/settings.json). Payload shapes lifted from
 * .claude/hooks/tests/test-hook-runtime-overhead.ts.
 *
 * Usage: bun bench-hooks.ts <repo-root>
 */
import { spawnSync } from 'child_process';

const repoRoot = process.argv[2];
if (!repoRoot) {
  console.error('Usage: bun bench-hooks.ts <repo-root>');
  process.exit(1);
}

interface BenchEntry {
  readonly name: string;
  readonly entry: string;
  readonly ceilingMs: number;
  readonly payload: Record<string, unknown>;
}

const ENTRIES: readonly BenchEntry[] = [
  { name: 'userprompt-controls', entry: '.claude/hooks/userprompt/userprompt-controls.ts', ceilingMs: 5000, payload: { prompt: 'hello world' } },
  { name: 'index (Write)', entry: '.claude/hooks/index.ts', ceilingMs: 5000, payload: { tool_name: 'Write', tool_input: { file_path: '.temp/bench.md', content: '# Bench\n\nBody paragraph.\n' } } },
  { name: 'index (Edit)', entry: '.claude/hooks/index.ts', ceilingMs: 5000, payload: { tool_name: 'Edit', tool_input: { file_path: '.temp/bench.md', old_string: 'a', new_string: 'b' } } },
  { name: 'pretool-task', entry: '.claude/hooks/pretool/pretool-task.ts', ceilingMs: 8000, payload: { tool_name: 'Task', tool_input: { prompt: 'Run this task.', subagent_type: 'general-purpose' } } },
  { name: 'pretool-skill', entry: '.claude/hooks/pretool/pretool-skill.ts', ceilingMs: 8000, payload: { tool_name: 'Skill', tool_input: { skill: 'dev-build-astro' } } },
  { name: 'pretool-read', entry: '.claude/hooks/pretool/pretool-read.ts', ceilingMs: 3000, payload: { tool_name: 'Read', tool_input: { file_path: 'README.md' } } },
  { name: 'pretool-bash-astro-init', entry: '.claude/hooks/pretool/pretool-bash-astro-init.ts', ceilingMs: 3000, payload: { tool_name: 'Bash', tool_input: { command: 'echo hi' } } },
  { name: 'posttool-task', entry: '.claude/hooks/posttool/posttool-task.ts', ceilingMs: 8000, payload: { tool_name: 'Task', tool_input: { prompt: 'Run this task.' }, tool_output: '' } },
  { name: 'posttool-skill', entry: '.claude/hooks/posttool/posttool-skill.ts', ceilingMs: 8000, payload: { tool_name: 'Skill', tool_input: { skill: 'dev-build-astro' }, tool_output: 'done' } },
  { name: 'posttool-read', entry: '.claude/hooks/posttool/posttool-read.ts', ceilingMs: 3000, payload: { tool_name: 'Read', tool_input: { file_path: 'README.md' }, tool_output: 'content' } }
];

const N = 15;

function medianOf(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]!;
}

console.log(`entry\tmedian_ms\tceiling_ms\theadroom_ms`);
for (const bench of ENTRIES) {
  const input = JSON.stringify(bench.payload);
  const times: number[] = [];
  for (let i = 0; i < N; i++) {
    const start = performance.now();
    spawnSync('bun', [bench.entry], {
      cwd: repoRoot,
      input,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: repoRoot, TAMDOMA_TEST_MODE: 'true' }
    });
    times.push(performance.now() - start);
  }
  const median = medianOf(times);
  console.log(`${bench.name}\t${median.toFixed(1)}\t${bench.ceilingMs}\t${(bench.ceilingMs - median).toFixed(1)}`);
}

#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { detectRepoRoot } from '../infrastructure/paths';
import { CONSUMER_ROOT, sweepAbandonedLanes } from '../../workflow/scripts/lib/context-acceptance-consumer';

// Sweep the lanes under the checkout the sentinel guards. CLAUDE_PROJECT_DIR
// overrides (sandboxed tests, hook contexts) target their own tree; the real
// proof-34b parent is only swept when the project root is the main checkout.
const sweepParent: string = process.env.CLAUDE_PROJECT_DIR === undefined
  ? path.dirname(CONSUMER_ROOT)
  : path.join(process.env.CLAUDE_PROJECT_DIR, '.temp', 'proof-34b');

type SentinelSnapshot =
  | { kind: 'absent' }
  | { kind: 'present'; bytes: Buffer };

function snapshotSentinel(sentinelPath: string): SentinelSnapshot {
  return fs.existsSync(sentinelPath)
    ? { kind: 'present', bytes: fs.readFileSync(sentinelPath) }
    : { kind: 'absent' };
}

function describeViolation(before: SentinelSnapshot, after: SentinelSnapshot): string | null {
  if (before.kind === 'absent' && after.kind === 'present') {
    return 'was absent and was materialized';
  }
  if (before.kind === 'present' && after.kind === 'absent') {
    return 'was present and was deleted';
  }
  if (before.kind === 'present' && after.kind === 'present' && !before.bytes.equals(after.bytes)) {
    return 'bytes changed';
  }
  return null;
}

function childFailure(
  status: number | null,
  signal: NodeJS.Signals | null,
  error: Error | undefined
): string | null {
  if (error) {
    return `child spawn failed: ${error.message}`;
  }
  if (signal) {
    return `child terminated by signal ${signal}`;
  }
  if (status !== 0) {
    return `child exited with code ${status}`;
  }
  return null;
}

const rawArgs = process.argv.slice(2);
if (rawArgs[0] !== '--' || rawArgs.length === 1) {
  throw new TypeError('Usage: run-with-root-state-guard.ts -- <command> [args...]');
}
const args = rawArgs.slice(1);

const [command, ...commandArgs] = args;
const sentinelPath = path.join(detectRepoRoot(), '.spec', 'orchestrator', 'state.md');
const before = snapshotSentinel(sentinelPath);
sweepAbandonedLanes(sweepParent);
const child = spawnSync(command, commandArgs, {
  cwd: process.cwd(),
  env: process.env,
  stdio: 'inherit'
});
const after = snapshotSentinel(sentinelPath);
const violation = describeViolation(before, after);
const failure = childFailure(child.status, child.signal, child.error);

if (violation) {
  const childFact = failure ? `; ${failure}` : '; child exited successfully';
  console.error(
    `[root-state-guard] Root activation sentinel preservation violation at "${sentinelPath}": ${violation}${childFact}`
  );
  process.exit(1);
}

if (child.error) {
  console.error(`[root-state-guard] ${failure}`);
  process.exit(1);
}

if (child.signal) {
  process.kill(process.pid, child.signal);
}

process.exit(child.status!);

#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { detectRepoRoot } from '../infrastructure/paths';
import { CONSUMER_ROOT, sweepAbandonedLanes } from '../../workflow/scripts/lib/context-acceptance-consumer';
import { describeChildFailure, runGuardedChild, sweepGuardLanes, snapshotIgnoredEntries } from './checkout-guard-shared';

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

const rawArgs = process.argv.slice(2);
if (rawArgs[0] !== '--' && rawArgs[0] !== '--check-scratch') {
  throw new TypeError('Usage: run-with-root-state-guard.ts -- <command> [args...]');
}
let args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs;
const checkScratch = args[0] === '--check-scratch';
if (checkScratch) {
  args = args.slice(1);
}
if (args.length === 0 || args[0] === '--') {
  throw new TypeError('Usage: run-with-root-state-guard.ts -- <command> [args...]');
}

const [command, ...commandArgs] = args;
const sentinelPath = path.join(detectRepoRoot(), '.spec', 'orchestrator', 'state.md');
const before = snapshotSentinel(sentinelPath);
sweepGuardLanes(CONSUMER_ROOT, path.join(detectRepoRoot(), '.temp', 'proof-34b'), sweepAbandonedLanes);

const violations: string[] = [];
let ignoredBefore: Set<string> | null = null;
if (checkScratch) {
  try {
    ignoredBefore = snapshotIgnoredEntries(process.cwd());
  } catch (error) {
    console.error(`[root-state-guard] ${(error as Error).message}`);
    process.exit(1);
  }
}

const child = runGuardedChild(command, commandArgs, process.cwd(), process.env);
const after = snapshotSentinel(sentinelPath);
let ignoredAfter: Set<string> | null = null;
if (checkScratch) {
  try {
    ignoredAfter = snapshotIgnoredEntries(process.cwd());
  } catch (error) {
    violations.push((error as Error).message);
  }
}
const violation = describeViolation(before, after);
const failure = describeChildFailure(child.status, child.signal, child.error);

if (violation) {
  violations.push(
    `Root activation sentinel preservation violation at "${sentinelPath}": ${violation}`
  );
}
if (ignoredBefore !== null && ignoredAfter !== null) {
  const newEntries = [...ignoredAfter].filter((entry) => !ignoredBefore.has(entry)).sort();
  if (newEntries.length > 0) {
    violations.push(
      `new ignored entries under ${process.cwd()}:\n${newEntries.join('\n')}`
    );
  }
}

if (violations.length > 0) {
  const childFact = failure ? `; ${failure}` : '; child exited successfully';
  console.error(
    `[root-state-guard] ${violations.join('\n')}${childFact}`
  );
  console.error('root-state-guard | Exited with code 1');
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

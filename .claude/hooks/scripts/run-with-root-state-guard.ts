#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { detectRepoRoot } from '../infrastructure/paths';
import { CONSUMER_ROOT, sweepAbandonedLanes } from '../../workflow/scripts/lib/context-acceptance-consumer';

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

const SCRATCH_EXCLUDED_SEGMENTS = new Set(['node_modules', '.pi-command-logs']);

function isScratchExcluded(relPath: string): boolean {
  return relPath.split('/').some((segment) => SCRATCH_EXCLUDED_SEGMENTS.has(segment));
}

function snapshotIgnoredEntries(cwd: string): Set<string> {
  const entries = new Set<string>();
  const status = spawnSync('git', ['status', '--porcelain', '--ignored'], { cwd, encoding: 'utf8' });
  if (status.status !== 0) {
    return entries;
  }
  const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd, encoding: 'utf8' });
  const repoRoot = top.status === 0 ? top.stdout.trim() : cwd;
  const ignoredDirs: string[] = [];
  for (const line of status.stdout.split('\n')) {
    if (!line.startsWith('!! ')) continue;
    const rel = line.slice(3).replace(/\/+$/, '');
    if (rel === '' || isScratchExcluded(rel)) continue;
    entries.add(rel);
    if (fs.lstatSync(path.join(repoRoot, rel)).isDirectory()) {
      ignoredDirs.push(rel);
    }
  }
  for (const dir of ignoredDirs) {
    walkIgnoredDir(repoRoot, dir, entries);
  }
  return entries;
}

function walkIgnoredDir(repoRoot: string, relDir: string, entries: Set<string>): void {
  for (const child of fs.readdirSync(path.join(repoRoot, relDir), { withFileTypes: true })) {
    const rel = `${relDir}/${child.name}`;
    if (isScratchExcluded(rel)) continue;
    entries.add(rel);
    if (child.isDirectory()) {
      walkIgnoredDir(repoRoot, rel, entries);
    }
  }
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
for (const parent of new Set([path.dirname(CONSUMER_ROOT), path.join(detectRepoRoot(), '.temp', 'proof-34b')])) {
  sweepAbandonedLanes(parent);
}
const ignoredBefore = checkScratch ? snapshotIgnoredEntries(process.cwd()) : null;
const child = spawnSync(command, commandArgs, {
  cwd: process.cwd(),
  env: process.env,
  stdio: 'inherit'
});
const after = snapshotSentinel(sentinelPath);
const ignoredAfter = checkScratch ? snapshotIgnoredEntries(process.cwd()) : null;
const violation = describeViolation(before, after);
const failure = childFailure(child.status, child.signal, child.error);

const violations: string[] = [];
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

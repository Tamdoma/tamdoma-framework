#!/usr/bin/env bun

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { detectRepoRoot } from '../infrastructure/paths';
import { CONSUMER_ROOT, sweepAbandonedLanes } from '../../workflow/scripts/lib/context-acceptance-consumer';
import { describeChildFailure, runGuardedChild, sweepGuardLanes, snapshotIgnoredEntries } from './checkout-guard-shared';

interface CheckoutSnapshot {
  readonly tracked: ReadonlyMap<string, string>;
  readonly untracked: ReadonlySet<string>;
  readonly spec: ReadonlySet<string>;
  readonly ignored: ReadonlySet<string>;
}

interface PorcelainRows {
  readonly tracked: Map<string, string>;
  readonly untracked: Set<string>;
}

function hashCheckoutEntry(repoRoot: string, relPath: string): string {
  try {
    fs.lstatSync(path.join(repoRoot, relPath));
    return crypto.createHash('sha256').update(fs.readFileSync(path.join(repoRoot, relPath))).digest('hex');
  } catch {
    return 'deleted';
  }
}

function readPorcelain(repoRoot: string): PorcelainRows {
  const args = ['status', '--porcelain=v1', '-z', '--untracked-files=all'];
  const result = spawnSync('git', args, { cwd: repoRoot, encoding: 'buffer' });
  if (result.status !== 0) {
    const detail = result.error ? result.error.message : result.stderr.toString().trim();
    throw new Error(`git ${args.join(' ')} failed in ${repoRoot} (exit ${result.status}): ${detail}`);
  }
  const tracked = new Map<string, string>();
  const untracked = new Set<string>();
  const fields = result.stdout.toString('utf8').split('\0');
  for (let i = 0; i < fields.length; i += 1) {
    const field = fields[i];
    if (field === '') continue;
    const xy = field.slice(0, 2);
    const relPath = field.slice(3);
    if (xy === '??') {
      untracked.add(relPath);
      continue;
    }
    tracked.set(relPath, hashCheckoutEntry(repoRoot, relPath));
    if (xy.includes('R') || xy.includes('C')) {
      // With -z a rename/copy row's next NUL field carries the source path;
      // consume it so it is not parsed as its own record.
      i += 1;
    }
  }
  return { tracked, untracked };
}

function snapshotSpecTree(repoRoot: string): Set<string> {
  const entries = new Set<string>();
  const specRoot = path.join(repoRoot, '.spec');
  if (!fs.existsSync(specRoot)) {
    return entries;
  }
  const walk = (dir: string): void => {
    for (const child of fs.readdirSync(dir, { withFileTypes: true })) {
      const absolute = path.join(dir, child.name);
      entries.add(path.relative(repoRoot, absolute).split(path.sep).join('/'));
      if (child.isDirectory()) {
        walk(absolute);
      }
    }
  };
  walk(specRoot);
  return entries;
}

function snapshotCheckout(repoRoot: string): CheckoutSnapshot {
  const { tracked, untracked } = readPorcelain(repoRoot);
  return {
    tracked,
    untracked,
    spec: snapshotSpecTree(repoRoot),
    ignored: snapshotIgnoredEntries(repoRoot),
  };
}

function diffCheckouts(repoRoot: string, before: CheckoutSnapshot, after: CheckoutSnapshot): string[] {
  const violations: string[] = [];
  const trackedPaths: Set<string> = new Set([...before.tracked.keys(), ...after.tracked.keys()]);
  for (const relPath of [...trackedPaths].sort((a, b) => a.localeCompare(b))) {
    const hash: string = after.tracked.get(relPath) ?? hashCheckoutEntry(repoRoot, relPath);
    if (!before.tracked.has(relPath) || before.tracked.get(relPath) !== hash) {
      violations.push(`tracked file changed: ${relPath}`);
    }
  }
  for (const relPath of [...after.untracked].sort()) {
    if (!before.untracked.has(relPath)) {
      violations.push(`new untracked file: ${relPath}`);
    }
  }
  for (const relPath of [...after.spec].sort()) {
    if (!before.spec.has(relPath)) {
      violations.push(`new path under .spec: ${relPath}`);
    }
  }
  const newIgnored = [...after.ignored].filter((entry) => !before.ignored.has(entry)).sort();
  if (newIgnored.length > 0) {
    violations.push(`new ignored entries under ${repoRoot}:\n${newIgnored.join('\n')}`);
  }
  return violations;
}

const rawArgs = process.argv.slice(2);
if (rawArgs[0] !== '--') {
  throw new TypeError('Usage: run-with-checkout-guard.ts -- <command> [args...]');
}
const args = rawArgs.slice(1);
if (args.length === 0 || args[0] === '--') {
  throw new TypeError('Usage: run-with-checkout-guard.ts -- <command> [args...]');
}

const [command, ...commandArgs] = args;
const repoRoot = detectRepoRoot();
sweepGuardLanes(CONSUMER_ROOT, path.join(repoRoot, '.temp', 'proof-34b'), sweepAbandonedLanes);

let before: CheckoutSnapshot;
try {
  before = snapshotCheckout(repoRoot);
} catch (error) {
  console.error(`[checkout-guard] ${(error as Error).message}`);
  process.exit(1);
}

const child = runGuardedChild(command, commandArgs, process.cwd(), process.env);
const failure = describeChildFailure(child.status, child.signal, child.error);

const violations: string[] = [];
let after: CheckoutSnapshot | null = null;
try {
  after = snapshotCheckout(repoRoot);
} catch (error) {
  violations.push((error as Error).message);
}
if (after !== null) {
  violations.push(...diffCheckouts(repoRoot, before, after));
}

if (violations.length > 0) {
  console.error(`[checkout-guard] ${violations.join('\n')}; ${failure ?? 'child exited successfully'}`);
  process.exit(1);
}

if (child.error) {
  console.error(`[checkout-guard] ${failure}`);
  process.exit(1);
}

if (child.signal) {
  process.kill(process.pid, child.signal);
}

process.exit(child.status!);

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';

export function describeChildFailure(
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

export function runGuardedChild(
  command: string,
  commandArgs: string[],
  cwd: string,
  env: NodeJS.ProcessEnv
): SpawnSyncReturns<Buffer> {
  return spawnSync(command, commandArgs, { cwd, env, stdio: 'inherit' });
}

export function sweepGuardLanes(
  consumerRoot: string,
  repoTempParent: string,
  sweep: (parentDir: string) => string[]
): void {
  for (const parent of new Set([path.dirname(consumerRoot), repoTempParent])) {
    sweep(parent);
  }
}

const SCRATCH_EXCLUDED_SEGMENTS = new Set(['node_modules', '.pi-command-logs']);

function isScratchExcluded(relPath: string): boolean {
  return relPath.split('/').some((segment) => SCRATCH_EXCLUDED_SEGMENTS.has(segment));
}

export function snapshotIgnoredEntries(cwd: string): Set<string> {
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

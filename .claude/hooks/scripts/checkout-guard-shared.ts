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

export interface PorcelainRow {
  readonly xy: string;
  readonly relPath: string;
}

// Parses `git status --porcelain=v1 -z` stdout into one row per record.
// A rename/copy row's next NUL field carries the source path and is consumed
// here so it is never yielded as its own record.
export function parsePorcelainZ(stdout: Buffer): PorcelainRow[] {
  const rows: PorcelainRow[] = [];
  const fields = stdout.toString('utf8').split('\0');
  for (let i = 0; i < fields.length; i += 1) {
    const field = fields[i];
    if (field === '') continue;
    const xy = field.slice(0, 2);
    rows.push({ xy, relPath: field.slice(3) });
    if (xy.includes('R') || xy.includes('C')) {
      i += 1;
    }
  }
  return rows;
}

function gitOrThrow(cwd: string, args: string[]): SpawnSyncReturns<Buffer> {
  const result = spawnSync('git', args, { cwd, encoding: 'buffer' });
  if (result.error !== undefined || result.status !== 0) {
    const detail = result.error !== undefined ? result.error.message : result.stderr.toString('utf8').trim();
    throw new Error(`git ${args.join(' ')} failed in ${cwd} (exit ${result.status}): ${detail}`);
  }
  return result;
}

export function snapshotIgnoredEntries(cwd: string): Set<string> {
  const entries = new Set<string>();
  const statusArgs = ['status', '--porcelain=v1', '-z', '--ignored'];
  const status = gitOrThrow(cwd, statusArgs);
  const topArgs = ['rev-parse', '--show-toplevel'];
  const repoRoot = gitOrThrow(cwd, topArgs).stdout.toString('utf8').trim();
  const ignoredDirs: string[] = [];
  for (const row of parsePorcelainZ(status.stdout)) {
    if (row.xy !== '!!') continue;
    const rel = row.relPath.replace(/\/+$/, '');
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

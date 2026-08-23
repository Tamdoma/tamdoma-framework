#!/usr/bin/env bun

import * as path from 'node:path';

export const FIXER_STATE_FILE_NAME = 'state.json';

export const FIXER_LOCK_FILE_NAME = 'fixer.lock';

export interface FixerLockOwner {
  pid: number;
  startedAt: string;
}

export interface FixerLockHandle {
  path: string;
  ownerRaw: string;
}

export interface FixerLockDependencies {
  createExclusive(filePath: string, raw: string): boolean;
  now(): string;
  pid: number;
  processAlive(pid: number): boolean;
  readText(filePath: string): string;
  removeFile(filePath: string): void;
}

export class FixerLockRefusalError extends Error {
  readonly path: string;
  readonly owner: FixerLockOwner;

  constructor(filePath: string, owner: FixerLockOwner) {
    super(`FIXER supervisor already owns ${filePath}: ${JSON.stringify(owner)}`);
    this.name = 'FixerLockRefusalError';
    this.path = filePath;
    this.owner = owner;
  }
}

function parseFixerLockOwner(raw: string, filePath: string): FixerLockOwner {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch (error) {
    if (error instanceof SyntaxError)
      throw new Error(`Cannot parse FIXER lock ${filePath}: ${error.message}`, { cause: error });
    throw error;
  }
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value) ||
    typeof (value as { pid?: unknown }).pid !== 'number' ||
    !Number.isInteger((value as { pid: number }).pid) ||
    (value as { pid: number }).pid <= 0 ||
    typeof (value as { startedAt?: unknown }).startedAt !== 'string'
  ) {
    throw new Error(`Cannot parse FIXER lock ${filePath}: expected pid and startedAt`);
  }
  return { pid: (value as { pid: number }).pid, startedAt: (value as { startedAt: string }).startedAt };
}

export function acquireFixerLock(filePath: string, dependencies: FixerLockDependencies): FixerLockHandle {
  const ownerRaw = `${JSON.stringify({ pid: dependencies.pid, startedAt: dependencies.now() })}\n`;
  if (dependencies.createExclusive(filePath, ownerRaw)) return { path: filePath, ownerRaw };
  const owner = parseFixerLockOwner(dependencies.readText(filePath), filePath);
  if (dependencies.processAlive(owner.pid)) throw new FixerLockRefusalError(filePath, owner);
  dependencies.removeFile(filePath);
  if (!dependencies.createExclusive(filePath, ownerRaw)) {
    const contender = parseFixerLockOwner(dependencies.readText(filePath), filePath);
    throw new FixerLockRefusalError(filePath, contender);
  }
  return { path: filePath, ownerRaw };
}

type FixerLockReleaseDependencies = Pick<FixerLockDependencies, 'readText' | 'removeFile'>;

export function releaseFixerLock(handle: FixerLockHandle, dependencies: FixerLockReleaseDependencies): void {
  const current = dependencies.readText(handle.path);
  if (current !== handle.ownerRaw)
    throw new Error(`Refusing to release a FIXER lock owned by another process: ${current.trim()}`);
  dependencies.removeFile(handle.path);
}

export function resolveFixerConfigPath(configPath: string, controlRoot: string): string {
  const resolved = path.resolve(controlRoot, configPath);
  const fixerRoot = path.resolve(controlRoot, 'issues', 'run', 'fixer');
  const relative = path.relative(fixerRoot, resolved);
  if (relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative) || path.dirname(relative) === '.')
    throw new Error(`FIXER config must be under ${fixerRoot}${path.sep}<config-key>`);
  return resolved;
}

export function fixerRunDirectory(configPath: string): string {
  return path.dirname(path.resolve(configPath));
}

export function fixerStatePath(configPath: string): string {
  return path.join(fixerRunDirectory(configPath), FIXER_STATE_FILE_NAME);
}

export function fixerLockPath(configPath: string): string {
  return path.join(fixerRunDirectory(configPath), FIXER_LOCK_FILE_NAME);
}

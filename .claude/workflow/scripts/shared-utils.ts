// Single copies of helpers previously duplicated byte-identically across the
// scripts in this directory. defaultRoot resolves relative to this directory,
// so it must stay colocated with its consumers under .claude/workflow/scripts/.
import * as path from 'path';

export function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

export function defaultRoot(): string {
  return path.resolve(__dirname, '../../..');
}

export function normalizeRepoPath(value: string): string {
  return value.trim().replace(/\\/g, '/').replace(/^\/+/, '');
}

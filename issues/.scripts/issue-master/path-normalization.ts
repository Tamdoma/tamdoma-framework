import * as path from 'node:path';

// Leaf shared by liveness ownership, liveness policy, and the watchdog contract;
// it must not import any other issue-master module.
export function normalizePath(value: string): string {
  const normalized = path.resolve(value).replace(/[\\/]+$/, '');
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

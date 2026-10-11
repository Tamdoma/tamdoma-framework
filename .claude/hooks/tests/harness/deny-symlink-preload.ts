import { mock } from 'bun:test';
import * as fsReal from 'node:fs';

/**
 * Test preload that simulates a host without unprivileged symlink creation:
 * every fs.symlinkSync call fails EPERM. Passed to `bun test --preload` by
 * prereq-fails.test.ts to remove the symlink prerequisite inside the real
 * test files.
 */
const patched = {
  ...fsReal,
  symlinkSync: (): never => {
    throw new Error('EPERM: operation not permitted, symlink (denied by deny-symlink-preload)');
  },
};

mock.module('node:fs', () => ({ ...patched, default: patched }));
mock.module('fs', () => ({ ...patched, default: patched }));

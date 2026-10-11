import { mock } from 'bun:test';
import * as fsReal from 'node:fs';

/**
 * Test preload that simulates an absent csp-spine stage-1 recording: every
 * fs.existsSync call on a path under recordings/stage-1 returns false. Passed
 * to `bun test --preload` by prereq-fails.test.ts so the MISSING_PREREQ check
 * fires inside the child run and the committed fixture tree is never renamed.
 */
const realExistsSync = fsReal.existsSync;
const patched = {
  ...fsReal,
  existsSync: (p: fsReal.PathLike): boolean =>
    String(p).split('\\').join('/').includes('recordings/stage-1') ? false : realExistsSync(p),
};

mock.module('node:fs', () => ({ ...patched, default: patched }));
mock.module('fs', () => ({ ...patched, default: patched }));

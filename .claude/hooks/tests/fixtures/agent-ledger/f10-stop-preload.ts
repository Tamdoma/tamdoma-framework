export {};
/**
 * Loaded via `bun --preload` in the SubagentStop process of the F10
 * backup-recovery regression (#865). Two hooks on node:fs:
 *  - the first read of the primary state file marks `sweep-reading` and
 *    waits for `go-read`, so the claimant stays inside the state lock
 *    while the recorder's sweep read runs under the append lock;
 *  - attempts on the state lock file are appended to `attempts.log`
 *    with their outcome, so the test can observe the recovery write
 *    escalating into the lock (the EEXIST lines) before releasing the
 *    claimant — deterministic on cyclic heads, skipped on repaired ones.
 * No static fs/path imports here: an ESM import in the preload snapshots
 * node:fs before the patch runs and every later importer keeps that copy.
 */
const fsmod = require('node:fs');
const fs = fsmod as typeof import('node:fs');
const path = require('node:path') as typeof import('node:path');

const statePath = process.env.F10_STATE_PATH;
const lockPath = process.env.F10_STATE_LOCK;
const markDir = process.env.F10_MARK_DIR;
const originalRead = fsmod.readFileSync;
const originalWrite = fsmod.writeFileSync;
let readLatched = false;
const mark = (name: string): void => {
  if (markDir) fs.writeFileSync(path.join(markDir, name), '');
};
const spin = (until: string, ms: number): void => {
  const deadline = Date.now() + ms;
  while (!fs.existsSync(path.join(markDir!, until)) && Date.now() < deadline) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5);
  }
};
const log = (line: string): void => {
  if (markDir) originalWrite.apply(fsmod, [path.join(markDir, 'attempts.log'), `${line}\n`, { flag: 'a' }] as never);
};
fsmod.readFileSync = function (target: unknown, options: unknown) {
  if (!readLatched && typeof target === 'string' && target === statePath && markDir) {
    readLatched = true;
    mark('sweep-reading');
    spin('go-read', 30000);
  }
  return originalRead.apply(this, arguments as never);
};
fsmod.writeFileSync = function (this: unknown, target: unknown, data: unknown, options: unknown) {
  if (typeof target === 'string' && target === lockPath && markDir) {
    try {
      const r = originalWrite.apply(this, arguments as never);
      log('lock-write-ok');
      return r;
    } catch (e) {
      log(`lock-write-${(e as NodeJS.ErrnoException).code ?? 'err'}`);
      throw e;
    }
  }
  return originalWrite.apply(this, arguments as never);
};

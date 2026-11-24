export {};
/**
 * Loaded via `bun --preload` in the claimant process of the F10
 * backup-recovery regression (#865). The read of the primary state file
 * is the claimant's first step inside the state lock: marking
 * `claimant-held` and waiting for `go` there keeps hook state held while
 * the recorder takes the append lock and reaches its own read.
 * No static fs/path imports here: an ESM import in the preload snapshots
 * node:fs before the patch runs and every later importer keeps that copy.
 */
const fsmod = require('node:fs');
const fs = fsmod as typeof import('node:fs');
const path = require('node:path') as typeof import('node:path');

const statePath = process.env.F10_STATE_PATH;
const markDir = process.env.F10_MARK_DIR;
const originalRead = fsmod.readFileSync;
let latched = false;
fsmod.readFileSync = function (target: unknown, options: unknown) {
  if (!latched && typeof target === 'string' && target === statePath && markDir) {
    latched = true;
    fs.writeFileSync(path.join(markDir, 'claimant-held'), '');
    const deadline = Date.now() + 30000;
    while (!fs.existsSync(path.join(markDir, 'go')) && Date.now() < deadline) {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5);
    }
  }
  return originalRead.apply(this, arguments as never);
};

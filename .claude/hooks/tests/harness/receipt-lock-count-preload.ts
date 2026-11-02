/**
 * Counts hook-state lock acquisitions in the spawned hook process.
 * Loaded via `bun --preload`; wraps `require('node:fs').writeFileSync` and
 * appends one line to RECEIPT_LOCK_COUNT_FILE for each successful O_EXCL
 * create of the RECEIPT_STATE_LOCK path (the acquisition primitive in
 * hook-state-core acquireLock). Retries that fail EEXIST never reach the
 * append, so the file's line count is the number of lock acquisitions.
 * require() is deliberate: a CJS patch is visible to ESM `import * as fs`.
 */
const fsmod = require('node:fs');
const originalWriteFileSync = fsmod.writeFileSync;
const lockPath = process.env.RECEIPT_STATE_LOCK;
const countPath = process.env.RECEIPT_LOCK_COUNT_FILE;
fsmod.writeFileSync = function (target: unknown, data: unknown, options: unknown) {
  const flag = typeof options === 'object' && options !== null
    ? (options as { flag?: string }).flag
    : undefined;
  if (typeof target === 'string' && target === lockPath && flag === 'wx') {
    const result = originalWriteFileSync.apply(this, arguments as never);
    fsmod.appendFileSync(countPath, 'A');
    return result;
  }
  return originalWriteFileSync.apply(this, arguments as never);
};

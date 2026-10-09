/**
 * bun-runtime-pin Test
 *
 * Bun 1.4.2 loses a spawnSync child's exit when a GC finalizer runs inside an
 * earlier spawnSync (oven-sh/bun#34069, fixed by oven-sh/bun#44581), which
 * stalls `bun test --isolate` forever. The repo pins a fixed Bun as a
 * devDependency so `bun run` scripts resolve it from node_modules/.bin.
 * - the selftest runtime is the pinned build
 * - the upstream deterministic repro completes on that runtime
 */

import { describe, expect, test } from 'bun:test';

const PINNED_REVISION_PREFIX = '620b50f6a';

// Child script from upstream test/js/bun/spawn/spawnsync-isolated-event-loop.test.ts at 13a98b0.
const REPRO = `
globalThis.writers = [];
const refs = [];
for (let i = 0; i < 3; i++) {
  const writer = Bun.stderr.writer();
  writer.write("");
  writer.flush();
  globalThis.writers.push(writer);
  refs.push(new WeakRef(writer));
}
await Bun.sleep(0);
Bun.spawnSync({
  cmd: ["true"],
  stdout: "pipe",
  stderr: "ignore",
  get maxBuffer() { Bun.gc(true); globalThis.writers = null; },
});
let collectedDuringCall = 0;
for (const ref of refs) if (ref.deref() === undefined) collectedDuringCall++;
const { stdout, exitedDueToTimeout } = Bun.spawnSync({
  cmd: ["sh", "-c", "sleep 0.1; echo polled"],
  stdout: "pipe",
  stderr: "pipe",
  timeout: 2000,
});
console.log(JSON.stringify({ collectedDuringCall, stdout: stdout.toString(), exitedDueToTimeout }));
`;

describe('bun runtime pin', () => {
  test('selftest runs on the pinned Bun build', () => {
    expect(Bun.revision.startsWith(PINNED_REVISION_PREFIX)).toBe(true);
  });

  test('a spawnSync after a finalizer-releasing spawnSync still sees its child exit', async () => {
    const proc = Bun.spawn([process.execPath, '-e', REPRO], {
      env: { ...process.env, BUN_JSC_slowPathAllocsBetweenGCs: '3' },
      stdout: 'pipe',
      stderr: 'pipe',
    });
    const [stdout, , exitCode] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);
    expect({ stdout: stdout.trim(), exitCode }).toEqual({
      stdout: JSON.stringify({ collectedDuringCall: 3, stdout: 'polled\n', exitedDueToTimeout: false }),
      exitCode: 0,
    });
  });
});

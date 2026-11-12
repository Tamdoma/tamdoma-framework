/**
 * bun-runtime-pin Test
 *
 * Bun 1.4.2 loses a spawnSync child's exit when a GC finalizer runs inside an
 * earlier spawnSync (oven-sh/bun#34069, fixed by oven-sh/bun#44581), which
 * stalls `bun test --isolate` forever. The repo no longer pins a Bun; this
 * repro is what still catches a stalling runtime: it fails by name in about
 * 2 s on bun 1.4.2.
 * - the upstream deterministic repro completes on the runtime that runs it
 */

import { describe, expect, test } from 'bun:test';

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

describe('bun runtime stall repro', () => {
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

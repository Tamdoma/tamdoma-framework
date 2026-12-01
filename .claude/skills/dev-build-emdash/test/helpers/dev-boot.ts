// Captured at module load: tests that monkeypatch Bun.spawn inside a test
// body (launch-sequence's wrangler double) patch after every import of this
// helper has already run, and bun's node:child_process emulation delegates
// to the patched Bun.spawn as well. Only the captured original is safe.
const realSpawn: typeof Bun.spawn = Bun.spawn;

/**
 * Boot deadline for the dev and production EmDash servers these tests start.
 * The kit default is sized for one cold boot under CPUQuota=15%; under the
 * parallel directory run up to four files cold-compile astro servers at once
 * on the same quota-capped host, so a single boot can take more than double
 * the one-boot time. Doubling the default keeps the deadline a deadline
 * (a stuck boot still fails) without flaking on scheduling noise.
 */
export const DEV_BOOT_DEADLINE_MS = 480_000;

/**
 * Delete a per-test scratch tree detached from the test verdict. bun's
 * afterEach budget is a fixed 5 seconds and the conversion pipeline writes
 * a bun-install node_modules tree into every fixture copy, so an awaited
 * recursive delete cannot fit the budget whenever IO is contended — the
 * hook dies and the passing test flips red. The deletion still happens,
 * only unhooked from the verdict the budget cannot hold.
 */
export function detachRm(target: string): void {
  realSpawn(["rm", "-rf", target], { stdout: "ignore", stderr: "ignore" }).unref();
}

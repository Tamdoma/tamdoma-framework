import { expect, test } from "bun:test";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bcOk } from "../../_shared/libraries/page-measure.mjs";

// shared-test-browser review-B F3 reproduction: a timed-out in-process
// self-test case must be cancelled and joined before the case returns — its
// fixture dir is deleted in the case's finally and the worker is reused. On
// the detached-deadline head the orphaned run() keeps its CDP context and
// opens a page target after the case has returned (or keeps one open), which
// this poll catches; the fixed head disposes the context on abort so no page
// target can appear once the deadline case reports.
//
// Realistic source: the lane's own setup cases (two-variants shape) run real
// captures; a case exceeding its deadline while a capture is pending is the
// state the deadline exists for.

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const MODULE = join(REPO, ".claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs");
const PAGE_MEASURE = join(REPO, ".claude/skills/_shared/libraries/page-measure.mjs");

const CHILD = `
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const pm = await import(${JSON.stringify(PAGE_MEASURE)});
const rv = await import(${JSON.stringify(MODULE)});
if (typeof rv.runSelfTestCase !== 'function') { console.error('runSelfTestCase not exported'); process.exit(9); }
const browser = await pm.launchIsolatedBrowser();
const seenLeakedPage = () => fetch('http://127.0.0.1:' + browser.port + '/json/list')
  .then((r) => r.json())
  .then((list) => list.some((t) => t.type === 'page'));
const stateDir = mkdtempSync(join(tmpdir(), 'rv-timeout-state-'));
try {
  const noState = join(stateDir, 'no-state.md');
  console.log('fixture=' + browser.child.pid + ' ' + browser.runtimeDir + ' ' + stateDir);
  const c = {
    name: 'timeout-teardown',
    timeoutMs: 1500,
    setup() {
      const dir = mkdtempSync(join(tmpdir(), 'rv-timeout-case-'));
      writeFileSync(join(dir, 'variant-01.html'),
        '<!doctype html><html><head><title>v1</title></head><body><p>slow variant</p>' +
        // Block the renderer forever so the in-flight capture outlives the
        // deadline regardless of transport speed — the timeout exercises a
        // pending run, not a race the capture's own latency controls.
        '<script>while (true) {}</script></body></html>');
      return dir;
    },
  };
  const r = await rv.runSelfTestCase(c, noState, browser);
  const timedOut = r.errs.some((e) => /timed out/.test(e));
  // After the case returns it must own nothing: poll the shared browser for
  // any page target for 20s (the detached-run window in which the orphaned
  // case's tab would appear or linger).
  const deadline = Date.now() + 20000;
  let leaked = false;
  while (Date.now() < deadline) {
    if (await seenLeakedPage()) { leaked = true; break; }
    await new Promise((res) => setTimeout(res, 200));
  }
  console.log('timedOut=' + timedOut + ' leakedPage=' + leaked + ' errs=' + r.errs.join(';'));
  process.exitCode = timedOut && !leaked ? 0 : 11;
} finally {
  try {
    await pm.closeBrowser(browser);
  } finally {
    rmSync(stateDir, { recursive: true, force: true });
  }
}
`;

test.each([false, true])(
  "timeout child closes its browser and removes scratch on forced failure=%s",
  async (forceFailure: boolean): Promise<void> => {
    // The forced failure throws once the timed-out case returns, so cleanup
    // runs on the error path without replaying the leak watch.
    const script: string = forceFailure
      ? CHILD.replace("  // After the case returns it must own nothing", "  throw new Error('forced failure');\n  // After the case returns it must own nothing")
      : CHILD;
    const run: SpawnSyncReturns<string> = spawnSync("bun", ["-e", script], {
      cwd: REPO,
      encoding: "utf8",
      timeout: 180_000,
    });
    const metadata: RegExpMatchArray | null = run.stdout.match(/^fixture=(\d+) (\S+) (\S+)$/m);
    if (metadata === null) throw new Error("Missing browser fixture metadata: " + run.stderr);
    const browserPid: number = Number(metadata[1]);
    const runtimeDir: string = metadata[2];
    const stateDir: string = metadata[3];
    const processPath: string = "/proc/" + browserPid;
    try {
      expect({ status: run.status, stdout: run.stdout.slice(-600), stderr: run.stderr.slice(-1200) })
        .toMatchObject({ status: forceFailure ? 1 : 0 });
      expect(run.stderr.includes("forced failure")).toBe(forceFailure);
      expect(existsSync(processPath)).toBe(false);
      expect(existsSync(runtimeDir)).toBe(false);
      expect(existsSync(stateDir)).toBe(false);
    } finally {
      if (existsSync(runtimeDir)) await bcOk(runtimeDir, ["stop"]);
      if (existsSync(processPath)) {
        process.kill(browserPid, "SIGTERM");
        const deadline: number = Date.now() + 10_000;
        while (existsSync(processPath) && Date.now() < deadline) {
          await new Promise<void>((resolve) => setTimeout(resolve, 100));
        }
        expect(existsSync(processPath)).toBe(false);
      }
      rmSync(runtimeDir, { recursive: true, force: true });
      rmSync(stateDir, { recursive: true, force: true });
    }
  },
  190_000,
);

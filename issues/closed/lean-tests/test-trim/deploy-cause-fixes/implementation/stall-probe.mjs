// Scratch probe (deploy-cause-fixes D2, derived from the retired leaf's
// stall-probe.mjs). Fixture: document registers /sw.js and fetches /hold,
// both never answered, so two route handlers park in r.fetch at decision
// time. The browser process tree freezes at capture start for 90s, so the
// 30s settle timer expires inside the stall and the failure-path teardown's
// context.close() is issued against the frozen browser — the forced version
// of the rescued rows' browser congestion across close+drain. The drain
// wedge the retired leaf recorded (close-cancellation dropped server-side)
// does not exist in this Playwright version: continuations are rejected
// client-side when the context close completes, so the unbounded part the
// fix bounds is the close itself, which demonstrably absorbs the whole
// stall length in the unfixed harness. Witness per leg:
//   unfixed: capture return ≈ SIGCONT + ~5s  (teardown absorbed the 90s stall)
//   fixed:   capture return ≈ settle-fire + 10s bound ≪ SIGCONT
// Exit 0 with the timings on stdout either way; analysis compares them.
import { createServer } from "node:http";
import { readFileSync, readdirSync } from "node:fs";

const t0 = Date.now();
const stamp = (msg) => console.log(`+${Date.now() - t0}ms ${msg}`);

const childrenOf = (pid) => {
  const kids = [];
  for (const entry of readdirSync("/proc")) {
    if (!/^\d+$/.test(entry)) continue;
    try {
      const stat = readFileSync(`/proc/${entry}/stat`, "utf8");
      const ppid = Number(stat.slice(stat.lastIndexOf(")") + 2).split(" ")[1]);
      if (ppid === pid) kids.push(Number(entry));
    } catch { /* process gone */ }
  }
  return kids;
};

const treeOf = (root) => {
  const all = [root];
  for (let i = 0; i < all.length; i++) all.push(...childrenOf(all[i]).filter((p) => !all.includes(p)));
  return all;
};

const freezeMs = Number(process.env.PROBE_FREEZE_MS ?? 90000);

let holdHit = false;
const server = createServer((req, res) => {
  const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
  if (pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
      '<!doctype html><script>navigator.serviceWorker.register("/sw.js"); fetch("/hold");</script>',
    );
    return;
  }
  if (pathname === "/sw.js") {
    // Never answered: the capture's route handler parks inside `await
    // r.fetch()` itself, the exact shape the retired leaf probed.
    return;
  }
  if (pathname === "/hold") {
    holdHit = true;
    return; // never answered: the handler stays parked in r.fetch
  }
  res.writeHead(404).end();
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

const { captureSite } = await import("./.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts");
const { chromium } = await import("@playwright/test");
const { launchTestBrowser } = await import("./.claude/skills/_shared/libraries/browser-owner/index.mjs");

const ownChildren = () => childrenOf(process.pid);
const beforeLaunch = ownChildren();
const browser = await launchTestBrowser(chromium, { headless: true });
await new Promise((resolve) => setTimeout(resolve, 300));
// launchTestBrowser spawns two new children: the browser-owner reaper (a bun
// process) and the browser itself. The freeze must hit the browser tree.
const browserPid = ownChildren().find((pid) => {
  if (beforeLaunch.includes(pid)) return false;
  try {
    return /chrom|headless_shell/.test(readFileSync(`/proc/${pid}/cmdline`, "utf8"));
  } catch { return false; }
});
if (!browserPid) throw new Error("browser process pid unavailable");

let captureResult;
let captureReturnedAt = 0;
const capturePromise = captureSite({ baseUrl, routes: ["/"], browser }).then(
  (value) => { captureReturnedAt = Date.now(); captureResult = { kind: "resolved", value }; },
  (err) => { captureReturnedAt = Date.now(); captureResult = { kind: "rejected", err }; },
);

while (!holdHit) await new Promise((resolve) => setTimeout(resolve, 25));

const treeAtStop = treeOf(browserPid);
for (const pid of treeAtStop) {
  try { process.kill(pid, "SIGSTOP"); } catch { /* process gone */ }
}
stamp(`browser tree SIGSTOP for ${freezeMs}ms (armed on /hold, spans the settle timer and the teardown close+drain)`);
await new Promise((resolve) => setTimeout(resolve, freezeMs));
const contAt = Date.now();
for (const pid of treeAtStop) {
  try { process.kill(pid, "SIGCONT"); } catch { /* process gone */ }
}
stamp("browser tree SIGCONT");

const result = await Promise.race([
  capturePromise.then(() => captureResult),
  new Promise((resolve) => setTimeout(() => resolve({ kind: "cap" }), 150000)),
]);

const elapsed = Date.now() - contAt;
const totalCapture = captureReturnedAt === 0 ? 0 : captureReturnedAt - t0;
if (result.kind === "cap") {
  stamp(`capture did not return within 150s of SIGCONT`);
} else if (result.kind === "rejected") {
  const message = result.err instanceof Error ? result.err.message : String(result.err);
  stamp(`captureSite returned at probe+${totalCapture}ms total (SIGCONT+${elapsed}ms): rejected ${message}`);
} else {
  stamp(`captureSite returned at probe+${totalCapture}ms total (SIGCONT+${elapsed}ms): resolved (unexpected)`);
}

void browser.close().catch(() => undefined);
server.close();
await new Promise((resolve) => setTimeout(resolve, 300));
stamp("done");
process.exit(result.kind === "cap" ? 124 : result.kind === "rejected" ? 0 : 2);

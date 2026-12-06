import { afterAll, beforeAll, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { mintBrowserRuntime, removeBrowserRuntime } from "../../_shared/libraries/browser-owner/index.mjs";
const HERE = import.meta.dir;
const SPINE = path.join(HERE, "..", "scripts", "spine.ts");
// Peer worktrees share the default blepsis runtime profile; an isolated
// runtime pair keeps the spine browser launch free of profile-lock
// collisions when suites run concurrently. The daemon socket binds under
// the short $XDG_RUNTIME_DIR/pm- link while every byte stays in the run
// TMPDIR (browser-socket-runtime). BLEPSIS_RUNTIME_DIR and CDP_PROFILE_DIR
// are always set as a pair: pairing a foreign runtime with this profile
// makes blepsis pin a profile it did not launch.
const browserRuntime: { link: string; dir: string } = mintBrowserRuntime("bc-sp-");
const priorBlepsisRuntime: string | undefined = process.env["BLEPSIS_RUNTIME_DIR"];
const priorProfileDir: string | undefined = process.env["CDP_PROFILE_DIR"];
process.env["BLEPSIS_RUNTIME_DIR"] = browserRuntime.link;
process.env["CDP_PROFILE_DIR"] = path.join(browserRuntime.dir, "browser-profile");

afterAll(() => {
  if (priorBlepsisRuntime === undefined) delete process.env["BLEPSIS_RUNTIME_DIR"];
  else process.env["BLEPSIS_RUNTIME_DIR"] = priorBlepsisRuntime;
  if (priorProfileDir === undefined) delete process.env["CDP_PROFILE_DIR"];
  else process.env["CDP_PROFILE_DIR"] = priorProfileDir;
  removeBrowserRuntime(browserRuntime);
});
const FIXTURE_DIR = path.join(HERE, "fixture");
const repoRootDir = path.resolve(HERE, "..", "..", "..", "..");

interface SpineReportFile {
  stages: Array<{
    name: string;
    owner: string;
    mode: string;
    source: Record<string, unknown>;
    error?: string;
  }>;
}

interface RunResult {
  exitCode: number | null;
  out: string;
}

function runSpineCli(args: string[]): RunResult {
  const proc = Bun.spawnSync([process.execPath, SPINE, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

/** sha1 manifest of every file under dir, excluding node_modules. */
function hashTree(dir: string): string {
  const hash = createHash("sha1");
  const walk = (rel: string): string[] => {
    const abs = path.join(dir, rel);
    if (statSync(abs).isDirectory()) {
      if (rel === "node_modules") return [];
      return readdirSync(abs).flatMap((entry) => walk(path.join(rel, entry)));
    }
    return [rel];
  };
  const files = walk("").sort();
  for (const rel of files) {
    hash.update(rel + "\\0");
    hash.update(readFileSync(path.join(dir, rel)));
  }
  return hash.digest("hex");
}

let scratchRoot = "";

beforeAll(async () => {
  scratchRoot = await mkdtemp(path.join(os.tmpdir(), "spine-test-"));
});

afterAll(async () => {
  if (scratchRoot !== "") detachRm(scratchRoot);
});

test("spine exits 1 naming the conversion stage on a broken fill seed", async () => {
  const wallStart = Date.now();
  const runRoot = await mkdtemp(path.join(scratchRoot, "broken-"));
  const result = runSpineCli(["--scratch-root", runRoot, "--break-fill-seed-collection", "locations"]);
  expect(result.exitCode, result.out.slice(-2000)).toBe(1);
  expect(result.out).toContain('"conversion"');
  expect(result.out).toContain("MANIFEST_COLLECTION_MISSING");
  const reportLine = result.out.split("\n").find((line) => line.includes("report="));
  expect(reportLine).toBeDefined();
  const reportPath = (reportLine as string).split("report=")[1] as string;
  expect(reportPath.startsWith(runRoot)).toBe(true);
  const report = JSON.parse(readFileSync(reportPath, "utf8")) as SpineReportFile;
  expect(report.stages.length).toBe(1);
  expect(report.stages[0]?.name).toBe("conversion");
  expect(report.stages[0]?.mode).toBe("real");
  expect(report.stages[0]?.error).toContain("MANIFEST_COLLECTION_MISSING");
  console.log("broken spine wall seconds: " + String(Math.round((Date.now() - wallStart) / 1000)));
}, 1800000);

// The 1800 s budget is the measured-floor rule applied: the four-stage run
// exceeds 600 s under CPUQuota=15% at rest (floor-15pct.log), so the old 600 s
// budget was tighter than the work before any merge-load contention.
test("spine runs four stages with real and recorded modes and leaves the committed fixture identical", async () => {
  const wallStart = Date.now();
  const fixtureHashBefore = hashTree(FIXTURE_DIR);
  const runRoot = await mkdtemp(path.join(scratchRoot, "full-"));
  // Transient shared-machine Chrome failures are retryable by contract;
  // same retry shape as simple-banner.test.ts.
  let result = runSpineCli(["--scratch-root", runRoot]);
  for (let i = 0; i < 2 && (result.out.includes("browser_launch_failed") || result.out.includes("daemon_start_failed")); i++) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    result = runSpineCli(["--scratch-root", runRoot]);
  }
  expect(result.exitCode, result.out.slice(-2000)).toBe(0);
  expect(result.out).toContain("spine: ok");
  const reportLine = result.out.split("\n").find((line) => line.includes("report="));
  expect(reportLine).toBeDefined();
  const reportPath = (reportLine as string).split("report=")[1] as string;
  expect(reportPath.startsWith(runRoot)).toBe(true);
  const report = JSON.parse(readFileSync(reportPath, "utf8")) as SpineReportFile;
  expect(report.stages.map((s) => s.name)).toEqual(["conversion", "gated-launch", "content-fixes", "launch-checks"]);
  expect(report.stages.map((s) => s.owner)).toEqual(["emdash-conversion", "emdash-launch", "emdash-content-fixes", "emdash-launch"]);
  expect(report.stages.map((s) => s.mode)).toEqual(["real", "recorded", "real", "recorded"]);
  for (const stage of report.stages) {
    expect(stage.error).toBeUndefined();
  }
  const projectDir = report.stages[0]?.source["fixture"] as string;
  expect(projectDir.startsWith(runRoot)).toBe(true);
  const scripts = report.stages[0]?.source["scripts"] as string[][];
  expect(scripts.map((argv) => path.basename(argv[0] as string))).toEqual([
    "write-profile.ts",
    "build-seed.ts",
    "fill-local.ts",
    "crawl-compare.ts",
    "run-gates.ts",
    "export.ts",
  ]);
  for (const argv of scripts) {
    expect(argv).toContain(projectDir);
  }
  const importSource = report.stages[1]?.source as Record<string, unknown>;
  const replays = importSource["replays"] as Array<{ call: string; recording: string; date: string; deployedEmdash: string; capture: string }>;
  expect(replays.map((r) => r.call)).toEqual(["runEmdashPreflight", "runPrep", "runBringUp", "openGate", "proveGate", "closeGate"]);
  expect(replays.map((r) => path.basename(r.recording))).toEqual(["l4-preflight.json", "l4-prep.json", "l4-bringup.json", "l5-gate.json", "l5-gate.json", "l5-gate.json"]);
  for (const replay of replays) {
    expect(replay.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(replay.deployedEmdash).toBe("1.0.1");
    expect(replay.capture.length).toBeGreaterThan(0);
    expect(statSync(path.join(repoRootDir, replay.recording)).isFile()).toBe(true);
  }
  expect(importSource["real"]).toEqual(["runLaunch guards", "claimSetup", "runSiteImport"]);
  expect(importSource["devBypass"]).toBeUndefined();
  expect(String(importSource["siteUrl"])).toStartWith("http://localhost:");
  const launch = importSource["launch"] as { gate?: unknown; claim?: { skipped: boolean }; import?: { verification: string }; gateClose?: unknown };
  expect(launch.gate).toBeDefined();
  expect(launch.claim?.skipped).toBe(false);
  expect(launch.import?.verification).toBe("verified");
  expect(launch.gateClose).toBeDefined();
  expect(importSource["packagePath"]).toBe(path.join(projectDir, ".emdash", "site-package.emdash"));
  expect(importSource["entryIdsPath"]).toBe(path.join(projectDir, "src", "emdash", "entry-ids.json"));
  expect(importSource["pageEntryMapPath"]).toBe(path.join(projectDir, "page-entry-map.json"));
  expect(importSource["call"]).toContain("runLaunch");
  expect(importSource["call"]).toContain("runSiteImport");
  expect(String(importSource["localId"])).toContain("emdash-dst");
  const receipt = importSource["receipt"] as {
    state: string;
    verification: string;
    receiptDigestValid: boolean;
    packageDigest: string;
    resolvedEntries: Array<{ collection: string; id: string }>;
  };
  expect(receipt.state).toBe("complete");
  expect(receipt.verification).toBe("verified");
  expect(receipt.receiptDigestValid).toBe(true);
  const conversion = JSON.parse(
    readFileSync(path.join(projectDir, ".emdash", "conversion-receipt.json"), "utf8"),
  ) as { packageDigest: string };
  expect(receipt.packageDigest).toBe(conversion.packageDigest);
  expect(receipt.resolvedEntries.length).toBeGreaterThanOrEqual(2);
  expect(statSync(path.join(projectDir, ".emdash", "site-package.emdash")).size).toBeGreaterThan(0);
  expect(statSync(path.join(projectDir, "src", "emdash", "entry-ids.json")).isFile()).toBe(true);
  expect(statSync(path.join(projectDir, "page-entry-map.json")).isFile()).toBe(true);
  const fixesSource = report.stages[2]?.source as Record<string, unknown>;
  expect(fixesSource["fixture"]).toBe(projectDir);
  expect(fixesSource["pageEntryMapPath"]).toBe(path.join(projectDir, "page-entry-map.json"));
  expect(String(fixesSource["call"])).toContain("planContentFixes");
  expect(String(fixesSource["call"])).toContain("verifyContentFixReceipt");
  const fixesReceipt = fixesSource["receipt"] as { items: Array<Record<string, unknown>> };
  expect(fixesReceipt.items.length).toBe(2);
  expect(fixesReceipt.items[0]?.["dataPath"]).toBe("src/data/pages/home.json");
  expect(fixesReceipt.items[0]?.["field"]).toBe("heading");
  expect(fixesReceipt.items[1]?.["dataPath"]).toBe("src/data/pages/home.json");
  expect(fixesReceipt.items[1]?.["field"]).toBe("seo.title");
  for (const item of fixesReceipt.items) {
    expect(item["status"]).toBe("applied");
    expect(typeof item["entryId"]).toBe("string");
    expect((item["entryId"] as string).length).toBeGreaterThan(0);
    expect(typeof item["revAfterPublish"]).toBe("string");
    expect((item["revAfterPublish"] as string).length).toBeGreaterThan(0);
    expect(typeof item["updatedAtOrRevisionId"]).toBe("string");
    expect((item["updatedAtOrRevisionId"] as string).length).toBeGreaterThan(0);
    const check = item["servedPageCheck"] as Record<string, unknown>;
    expect(typeof check["url"]).toBe("string");
    expect(Array.isArray(check["present"])).toBe(true);
    expect(Array.isArray(check["absent"])).toBe(true);
    expect("cfCacheStatus" in check).toBe(true);
    expect("age" in check).toBe(true);
    expect(check["ok"]).toBe(true);
  }
  const proofs = fixesSource["proofs"] as Array<{ ok: boolean; url: string }>;
  expect(proofs.length).toBe(2);
  for (const proof of proofs) expect(proof.ok).toBe(true);
  const menu = fixesSource["menu"] as Record<string, unknown>;
  expect(menu["status"]).toBe("applied");
  expect(menu["menu"]).toBe("primary");
  expect(typeof menu["itemId"]).toBe("string");
  expect((menu["proof"] as { ok: boolean }).ok).toBe(true);
  const setting = fixesSource["setting"] as Record<string, unknown>;
  expect(setting["status"]).toBe("applied");
  expect(setting["key"]).toBe("title");
  expect((setting["proof"] as { ok: boolean }).ok).toBe(true);
  const checksSource = report.stages[3]?.source as Record<string, unknown>;
  expect(checksSource["live"]).toEqual(["check 1", "check 4", "check 5", "check 6 admin sign-in (openAdminSession)"]);
  const recordedChecks = checksSource["recorded"] as Array<{ check: string; recording: string; date: string; deployedEmdash: string; capture: string }>;
  expect(recordedChecks.map((c) => c.check)).toEqual(["2", "3"]);
  expect(recordedChecks.map((c) => path.basename(c.recording))).toEqual(["check2-crawl-compare.json", "check3-cache.json"]);
  for (const recorded of recordedChecks) {
    expect(recorded.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(recorded.deployedEmdash).toBe("1.0.1");
    expect(recorded.capture.length).toBeGreaterThan(0);
  }
  expect(hashTree(FIXTURE_DIR)).toBe(fixtureHashBefore);
  expect(readFileSync(reportPath, "utf8")).not.toContain("Bearer ");
  expect(result.out).not.toContain("Bearer ");
  console.log("full spine wall seconds: " + String(Math.round((Date.now() - wallStart) / 1000)));
}, 1800000);

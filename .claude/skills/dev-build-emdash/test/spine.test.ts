import { afterAll, beforeAll, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const HERE = import.meta.dir;
const SPINE = path.join(HERE, "..", "scripts", "spine.ts");
const FIXTURE_DIR = path.join(HERE, "fixture");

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
  if (scratchRoot !== "") await rm(scratchRoot, { recursive: true, force: true });
});

test("spine exits 1 naming the conversion stage on a broken fill seed", async () => {
  const wallStart = Date.now();
  const runRoot = await mkdtemp(path.join(scratchRoot, "broken-"));
  const result = runSpineCli(["--scratch-root", runRoot, "--break-fill-seed-collection", "locations"]);
  expect(result.exitCode).toBe(1);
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
}, 600000);

test("spine runs three stages real and leaves the committed fixture identical", async () => {
  const wallStart = Date.now();
  const fixtureHashBefore = hashTree(FIXTURE_DIR);
  const runRoot = await mkdtemp(path.join(scratchRoot, "full-"));
  const result = runSpineCli(["--scratch-root", runRoot]);
  expect(result.exitCode).toBe(0);
  expect(result.out).toContain("spine: ok");
  const reportLine = result.out.split("\n").find((line) => line.includes("report="));
  expect(reportLine).toBeDefined();
  const reportPath = (reportLine as string).split("report=")[1] as string;
  expect(reportPath.startsWith(runRoot)).toBe(true);
  const report = JSON.parse(readFileSync(reportPath, "utf8")) as SpineReportFile;
  expect(report.stages.map((s) => s.name)).toEqual(["conversion", "local-import", "content-fixes"]);
  for (const stage of report.stages) {
    expect(stage.mode).toBe("real");
    expect(stage.error).toBeUndefined();
  }
  expect(report.stages[0]?.owner).toBe("emdash-conversion");
  expect(report.stages[1]?.owner).toBe("emdash-conversion");
  expect(report.stages[2]?.owner).toBe("emdash-content-fixes");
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
  expect(importSource["packagePath"]).toBe(path.join(projectDir, ".emdash", "site-package.emdash"));
  expect(importSource["entryIdsPath"]).toBe(path.join(projectDir, "src", "emdash", "entry-ids.json"));
  expect(importSource["pageEntryMapPath"]).toBe(path.join(projectDir, "page-entry-map.json"));
  expect(importSource["call"]).toContain("runSiteImport");
  expect(importSource["devBypass"]).toContain("content=0");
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
  expect(hashTree(FIXTURE_DIR)).toBe(fixtureHashBefore);
  expect(readFileSync(reportPath, "utf8")).not.toContain("Bearer ");
  expect(result.out).not.toContain("Bearer ");
  console.log("full spine wall seconds: " + String(Math.round((Date.now() - wallStart) / 1000)));
}, 600000);

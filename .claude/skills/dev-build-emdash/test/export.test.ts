import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { copyFixture } from "./helpers/index";
import { type ConversionReceipt } from "../scripts/export";
import type { StepRecord } from "../scripts/lib/step-record";

const HERE = import.meta.dir;
const WRITE_PROFILE = path.join(HERE, "..", "scripts", "write-profile.ts");
const BUILD_SEED = path.join(HERE, "..", "scripts", "build-seed.ts");
const FILL_LOCAL = path.join(HERE, "..", "scripts", "fill-local.ts");
const EXPORT = path.join(HERE, "..", "scripts", "export.ts");

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U7 Export Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u7-export.invalid";

const scratchParents: string[] = [];

function trackScratch(dest: string): string {
  scratchParents.push(path.dirname(dest));
  return dest;
}

afterEach(async () => {
  while (scratchParents.length > 0) {
    const parent = scratchParents.pop() as string;
    detachRm(parent);
  }
});

interface RunResult {
  exitCode: number | null;
  out: string;
}

function run(script: string, args: string[]): RunResult {
  const proc = Bun.spawnSync([process.execPath, script, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

const SKIP_DIRS = new Set(["node_modules", ".wrangler", ".astro", ".emdash", "dist-static", "dist-emdash"]);

function snapshot(projectDir: string): Map<string, string> {
  const found = new Map<string, string>();
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      const rel = path.relative(projectDir, abs).split(path.sep).join("/");
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        walk(abs);
      } else if (entry.isFile()) {
        found.set(rel, createHash("sha1").update(readFileSync(abs)).digest("hex"));
      }
    }
  };
  walk(projectDir);
  return found;
}

function globToRegExp(glob: string): RegExp {
  return new RegExp("^" + glob.split("*").map((s) => s.replace(/[.+?^$(){}|[\]\\]/g, "\\$&")).join(".*") + "$");
}

function isIgnored(rel: string, patterns: string[]): boolean {
  // emdash-env.d.ts (dev-server typegen) and .wrangler/ (local state) are
  // written by astro dev runs, not by the conversion scripts; the kit site
  // gitignores both, but write-profile does not add them (U4 gap, noted in
  // the U7 report). They are excluded here so the diff pins only
  // conversion-written files.
  if (rel === "emdash-env.d.ts") return true;
  if (rel === ".wrangler" || rel.startsWith(".wrangler/")) return true;
  const base = rel.split("/").pop() as string;
  let ignored = false;
  for (const raw of patterns) {
    if (raw === "" || raw.startsWith("#")) continue;
    const negated = raw.startsWith("!");
    const pattern = negated ? raw.slice(1) : raw;
    let hit = false;
    if (pattern.endsWith("/")) {
      hit = rel === pattern.slice(0, -1) || rel.startsWith(pattern);
    } else if (pattern.includes("/")) {
      hit = globToRegExp(pattern).test(rel);
    } else {
      hit = globToRegExp(pattern).test(base);
    }
    if (hit) ignored = !negated;
  }
  return ignored;
}

function readIgnorePatterns(projectDir: string): string[] {
  const ignorePath = path.join(projectDir, ".gitignore");
  if (!existsSync(ignorePath)) return [];
  return readFileSync(ignorePath, "utf8").split("\n").map((l) => l.trim()).filter((l) => l !== "");
}

test("export writes the package and conversion receipt with complete written_paths", async () => {
  const wallStart = Date.now();
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const before = snapshot(projectDir);

  const profile = run(WRITE_PROFILE, [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
  ]);
  expect(profile.exitCode).toBe(0);
  const seed = run(BUILD_SEED, [
    "--project", projectDir,
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    "--redirect-map", path.join(projectDir, "inputs", "approved-redirect-map.json"),
  ]);
  expect(seed.exitCode).toBe(0);
  const fill = run(FILL_LOCAL, ["--project", projectDir]);
  expect(fill.exitCode).toBe(0);

  const evidenceDir = path.join(path.dirname(projectDir), "evidence");
  const exported = run(EXPORT, ["--project", projectDir, "--evidence-dir", evidenceDir]);
  expect(exported.out).not.toContain("FAILED");
  expect(exported.out).not.toContain("ec_pat_");
  expect(exported.exitCode).toBe(0);

  const packageAbs = path.join(projectDir, ".emdash", "site-package.emdash");
  expect(existsSync(packageAbs)).toBe(true);
  expect(statSync(packageAbs).size).toBeGreaterThan(0);

  const receiptPath = path.join(evidenceDir, "conversion-receipt.json");
  expect(existsSync(receiptPath)).toBe(true);
  const receipt = JSON.parse(readFileSync(receiptPath, "utf8")) as ConversionReceipt;
  expect(receipt.packageDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
  expect(receipt.packagePath).toBe(".emdash/site-package.emdash");
  expect(Array.isArray(receipt.steps)).toBe(true);
  // F8: the receipt carries every recorded convert step plus site-export.
  expect(receipt.steps.map((s) => s.name)).toEqual(["write-profile", "build-seed", "fill-local", "site-export"]);
  for (const step of receipt.steps) {
    expect(step.exit_code).toBe(0);
    expect(step.argv.length).toBeGreaterThan(0);
    expect(step.seconds).toBeGreaterThan(0);
    expect(Date.parse(step.started_at)).toBeLessThanOrEqual(Date.parse(receipt.ended_at));
  }
  const siteExport = receipt.steps[receipt.steps.length - 1] as StepRecord;
  expect(siteExport.argv).toContain("site");
  expect(siteExport.argv).toContain("export");
  expect(siteExport.argv).toContain("--json");
  // The script-level records also live in the project-local steps log.
  const stepLog = readFileSync(path.join(projectDir, ".emdash", "steps.jsonl"), "utf8")
    .split("\n").filter((l) => l !== "").map((l) => JSON.parse(l) as StepRecord);
  expect(stepLog.map((s) => s.name)).toEqual(["write-profile", "build-seed", "fill-local", "export"]);
  expect(Date.parse(receipt.started_at)).toBeLessThanOrEqual(Date.parse(receipt.ended_at));
  expect(receipt.run_seconds).toBeGreaterThanOrEqual(0);
  expect(Math.abs(receipt.run_seconds - (Date.parse(receipt.ended_at) - Date.parse(receipt.started_at)) / 1000)).toBeLessThan(1);
  // Whole-run time covers at least the sum of recorded step durations.
  expect(receipt.run_seconds).toBeGreaterThanOrEqual(receipt.steps.reduce((t, s) => t + s.seconds, 0) - 0.01);
  expect(JSON.stringify(receipt)).not.toContain("ec_pat_");
  expect(JSON.stringify(receipt)).not.toContain("EMDASH_TOKEN");

  const patterns = readIgnorePatterns(projectDir);
  expect(patterns).toContain(".emdash/");
  for (const rel of receipt.written_paths) {
    expect(isIgnored(rel, patterns)).toBe(false);
    expect(existsSync(path.join(projectDir, rel))).toBe(true);
  }
  expect([...receipt.written_paths].sort()).toEqual(receipt.written_paths);

  const after = snapshot(projectDir);
  const missing: string[] = [];
  for (const [rel, hash] of after) {
    if (before.get(rel) === hash) continue;
    if (isIgnored(rel, patterns)) continue;
    if (!receipt.written_paths.includes(rel)) missing.push(rel);
  }
  expect(missing).toEqual([]);

  // F7: committed paths gone after conversion must be receipt-listed; a
  // written_paths-only consumer cannot see them.
  const unlistedRemovals: string[] = [];
  for (const rel of before.keys()) {
    if (after.has(rel)) continue;
    if (isIgnored(rel, patterns)) continue;
    if (!receipt.removed_paths.includes(rel)) unlistedRemovals.push(rel);
  }
  expect(unlistedRemovals).toEqual([]);
  expect(receipt.removed_paths).toContain("src/pages/about.astro");
  expect(receipt.removed_paths).toContain("dist/index.html");
  for (const rel of receipt.removed_paths) {
    expect(existsSync(path.join(projectDir, rel))).toBe(false);
    expect(receipt.written_paths).not.toContain(rel);
  }

  expect(receipt.written_paths).toContain("src/emdash/entry-ids.json");
  // purge-refusal-log criterion 4: the conversion receipt lists the copied
  // kit cache provider so launch commits it.
  expect(receipt.written_paths).toContain("src/emdash/cache-provider.ts");
  expect(receipt.written_paths).toContain(path.join("seed", "seed.json").split(path.sep).join("/"));
  expect(receipt.written_paths).toContain("page-entry-map.json");

  console.log("export e2e wall seconds: " + String(Math.round((Date.now() - wallStart) / 1000)));
}, 600000);

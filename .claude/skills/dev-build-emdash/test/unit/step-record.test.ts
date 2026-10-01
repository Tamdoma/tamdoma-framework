import { expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  readRemovedPaths,
  readStepRecords,
  recordStep,
  resetStepRecords,
  writeRemovedPaths,
} from "../../scripts/lib/step-record";

function withScratch(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = mkdtempSync(path.join(os.tmpdir(), "step-record-"));
  return fn(dir).finally(() => rmSync(dir, { recursive: true, force: true }));
}

test("recordStep appends name, argv, exit code and timing", async () => {
  await withScratch(async (dir) => {
    const argv = ["--project", dir, "--flag", "x"];
    const result = await recordStep("build-seed", async () => 0, argv);
    expect(result).toBe(0);
    const records = readStepRecords(dir);
    expect(records.length).toBe(1);
    const step = records[0];
    expect(step !== undefined).toBe(true);
    if (step === undefined) return;
    expect(step.name).toBe("build-seed");
    expect(step.exit_code).toBe(0);
    expect(step.argv[0]).toBe(process.execPath);
    expect(step.argv.slice(1)).toEqual(argv);
    expect(step.seconds).toBeGreaterThanOrEqual(0);
    expect(Number.isNaN(Date.parse(step.started_at))).toBe(false);
  });
});

test("recordStep records a thrown step with exit code and rethrows", async () => {
  await withScratch(async (dir) => {
    const coded = Object.assign(new Error("bad input"), { code: "USAGE" });
    await expect(recordStep("write-profile", () => { throw coded; }, ["--project", dir])).rejects.toBe(coded);
    await expect(recordStep("fill-local", () => { throw new Error("boom"); }, ["--project=" + dir])).rejects.toThrow("boom");
    const records = readStepRecords(dir);
    expect(records.map((r) => [r.name, r.exit_code])).toEqual([["write-profile", 2], ["fill-local", 1]]);
  });
});

test("recordStep without --project records nothing", async () => {
  await withScratch(async (dir) => {
    const code = await recordStep("run-gates", () => 1, []);
    expect(code).toBe(1);
    expect(readStepRecords(dir)).toEqual([]);
    expect(existsSync(path.join(dir, ".emdash"))).toBe(false);
  });
});

test("resetStepRecords drops a previous run's records", async () => {
  await withScratch(async (dir) => {
    await recordStep("write-profile", async () => undefined, ["--project", dir]);
    resetStepRecords(dir);
    expect(readStepRecords(dir)).toEqual([]);
  });
});

test("removed paths round-trip and absent file reads empty", async () => {
  await withScratch(async (dir) => {
    expect(readRemovedPaths(dir)).toEqual([]);
    await writeRemovedPaths(dir, [path.join("src", "pages", "about.astro"), path.join("dist", "index.html")]);
    expect(readRemovedPaths(dir)).toEqual(["dist/index.html", "src/pages/about.astro"]);
    const raw = JSON.parse(readFileSync(path.join(dir, ".emdash", "removed-paths.json"), "utf8")) as unknown;
    expect(Array.isArray(raw)).toBe(true);
  });
});

test("writeRemovedPaths merges persisted removals across reruns", async () => {
  await withScratch(async (dir) => {
    await writeRemovedPaths(dir, ["src/pages/about.astro", "dist/index.html"]);
    // Rerun: nothing is removed this invocation (route and dist are already
    // gone), so the persisted list must carry the pending deletions forward.
    await writeRemovedPaths(dir, []);
    expect(readRemovedPaths(dir)).toEqual(["dist/index.html", "src/pages/about.astro"]);
    // A second rerun adds a new removal without dropping the carried ones.
    await writeRemovedPaths(dir, ["dist/about.html"]);
    expect(readRemovedPaths(dir)).toEqual(["dist/about.html", "dist/index.html", "src/pages/about.astro"]);
  });
});

test("writeRemovedPaths drops paths that exist again", async () => {
  await withScratch(async (dir) => {
    await writeRemovedPaths(dir, ["src/pages/about.astro", "dist/index.html"]);
    // The user recreates the route before a rerun; a present path is not removed.
    const restored = path.join(dir, "src", "pages");
    mkdirSync(restored, { recursive: true });
    writeFileSync(path.join(restored, "about.astro"), "---\n---\n<p>about</p>\n");
    await writeRemovedPaths(dir, []);
    expect(readRemovedPaths(dir)).toEqual(["dist/index.html"]);
  });
});

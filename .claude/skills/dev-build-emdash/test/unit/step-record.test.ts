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





test("removed paths round-trip and absent file reads empty", async () => {
  await withScratch(async (dir) => {
    expect(readRemovedPaths(dir)).toEqual([]);
    await writeRemovedPaths(dir, [path.join("src", "pages", "about.astro"), path.join("dist", "index.html")]);
    expect(readRemovedPaths(dir)).toEqual(["dist/index.html", "src/pages/about.astro"]);
    const raw = JSON.parse(readFileSync(path.join(dir, ".emdash", "removed-paths.json"), "utf8")) as unknown;
    expect(Array.isArray(raw)).toBe(true);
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

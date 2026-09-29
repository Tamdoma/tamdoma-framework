/**
 * chrome-copy end-to-end (brief criterion 8): one site per type plus a
 * read-only peer, real content-verify gate, real frozen renderer, real audit
 * comparison, the repair lane through batch-lane and the real worker context
 * injector, and three negative cases (missing label, over-long label,
 * peer-equal footer line).
 *
 * All work runs in a child script so CLAUDE_PROJECT_DIR / cwd isolation never
 * leaks into other tests: bun chrome-copy-e2e-run.ts <mkdtemp dir>. The child
 * writes result.json next to the run root; this file asserts on it.
 */

import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const RUNNER = join(HERE, "chrome-copy-e2e-run.ts");

interface CheckRow { id: string; ok: boolean; detail: string }
interface RunResult { ok: boolean; checks: CheckRow[]; runRoot: string }

describe("chrome-copy e2e", () => {
  test("verify, render, repair lane and negatives", () => {
    const runRoot = mkdtempSync(join(tmpdir(), "chrome-copy-e2e-"));
    const proc = spawnSync("bun", [RUNNER, runRoot], {
      cwd: resolve(HERE, "..", "..", "..", ".."),
      encoding: "utf8",
      timeout: 570_000,
    });
    const resultPath = join(runRoot, "result.json");
    const command = "bun " + RUNNER + " " + runRoot;
    console.log("command: " + command);
    console.log("exit: " + String(proc.status));
    console.log("output dir: " + runRoot);
    if (!existsSync(resultPath)) {
      console.log((proc.stdout + "\n" + proc.stderr).slice(-3000));
      throw new Error("runner produced no result.json");
    }
    const result = JSON.parse(readFileSync(resultPath, "utf8")) as RunResult;
    const failed = result.checks.filter((c) => !c.ok);
    if (proc.status !== 0 || failed.length > 0) {
      console.log("failed checks: " + JSON.stringify(failed));
      console.log((proc.stdout + "\n" + proc.stderr).slice(-3000));
    }
    expect(proc.status).toBe(0);
    expect(failed).toEqual([]);

    const ids = result.checks.map((c) => c.id);
    // Every criterion-8 surface is covered by at least one child check.
    for (const expected of [
      "verify.pass",
      "render.all",
      "peer.readonly",
      "stale.chrome",
      "stale.clean",
      "repair.verify_exit",
      "repair.envelope",
      "lane.handoff",
      "inject.subroutine",
      "repair.clean",
      "repair.bodies",
      "neg.missing_label",
      "neg.long_label",
      "neg.peer_repeat",
    ]) {
      expect(ids).toContain(expected);
    }
    // Per-site coverage: labels, footers and the 404 contract on all five.
    for (const siteId of ["site-1", "site-2", "site-3", "site-4", "site-5"]) {
      expect(ids.some((id) => id.startsWith("nav.label:" + siteId + ":"))).toBe(true);
      for (const c of ["nf.noindex", "nf.canonical", "nf.copy", "nf.sitemap"]) {
        expect(ids).toContain(c + ":" + siteId);
      }
    }
    for (const siteId of ["site-1", "site-2", "site-3", "site-4"]) {
      expect(ids).toContain("rerender.hash:" + siteId);
    }
  }, 590_000);
});

/**
 * site-nav end-to-end (plan D11, brief criterion 8): nine affected sites
 * covering all three header variants and both pinned behaviours, plus one
 * read-only peer (recorded static + sheet chrome-plan). The child runner uses
 * the real U1 planner, the real frozen CURRENT_RENDERER bundle, the real U4 capture on
 * headless Chromium, Playwright interaction asserts, and the real U5
 * rendered-review gate; both named negatives close the run.
 *
 * All work runs in a child script so CLAUDE_PROJECT_DIR / cwd isolation never
 * leaks into other tests: bun site-nav-e2e-run.ts <mkdtemp dir>. The child
 * writes result.json next to the run root; this file asserts on it.
 */

import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const RUNNER = join(HERE, "site-nav-e2e-run.ts");

interface CheckRow { id: string; ok: boolean; detail: string }
interface RunResult { ok: boolean; checks: CheckRow[]; runRoot: string }

describe("site-nav e2e", () => {
  test("plan, render, capture, gate and negatives", () => {
    const runRoot = mkdtempSync(join(tmpdir(), "site-nav-e2e-"));
    const proc = spawnSync("bun", [RUNNER, runRoot], {
      cwd: resolve(HERE, "..", "..", "..", ".."),
      encoding: "utf8",
      timeout: 780_000,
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
    // Only a TAMDOMA_DIAGNOSTIC_RERUN=1 run records interaction traces.
    expect(existsSync(join(runRoot, "traces"))).toBe(process.env.TAMDOMA_DIAGNOSTIC_RERUN === "1");

    const ids = result.checks.map((c) => c.id);
    // Every criterion surface is covered by at least one child check.
    for (const expected of [
      "pools",
      "plan.upstream",
      "plan.mix",
      "render.all",
      "peer.readonly",
      "stale.chrome_plan",
      "stale.clean",
      "nav.variants",
      "gate.pass",
      "gate.envelope",
      "neg.menu_evidence",
      "neg.chrome_mix",
      "browser.capture_launches",
      "browser.pw_launches",
      "browser.capture_contexts",
    ]) {
      expect(ids).toContain(expected);
    }
    for (const siteId of ["site-1", "site-2", "site-3", "site-4", "site-5", "site-6", "site-7", "site-8", "site-9", "site-10"]) {
      for (const c of ["plan.chrome", "cap.menu_open", "cap.header_1440", "cap.header_1024", "cap.scrolled", "cap.anchor", "cap.overflow_x", "ix.menu_open1024", "ix.tab_walk", "ix.escape", "ix.jsoff"]) {
        expect(ids).toContain(c + ":" + siteId);
      }
      expect(ids.some((id) => id.startsWith("nav.label:" + siteId + ":"))).toBe(true);
      expect(ids.some((id) => id.startsWith("nav.about_last:" + siteId + ":"))).toBe(true);
    }
    for (const siteId of ["site-1", "site-2", "site-3", "site-4", "site-5", "site-6", "site-8", "site-9", "site-10"]) {
      expect(ids).toContain("rerender.hash:" + siteId);
    }
  }, 800_000);
});

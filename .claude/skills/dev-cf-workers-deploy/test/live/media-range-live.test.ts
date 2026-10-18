import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const skillDir = path.resolve(import.meta.dir, "..", "..");
const script = path.join(import.meta.dir, "media-range-live.ts");

const mainCheckoutRoot = (): string => {
  const result = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: skillDir });
  if (result.status !== 0) throw new Error(`git rev-parse failed: ${result.stderr.toString()}`);
  return path.dirname(result.stdout.toString().trim());
};

type CaseRow = { path: string; status: number; content_range: string | null; bytes: number; bytes_equal: boolean | null; marker: boolean; client_cache: string | null; assets_cache: Array<string | null> };
type Criterion = { verdict: "pass" | "fail" | "deviated"; detail: string };
type Report = {
  script_name: string;
  kit_revision: string;
  versions: Record<string, string>;
  configs: Record<string, { url: string; cases: Record<string, CaseRow[]> }>;
  checker: { review_off: string; assets_only: string; planted: string };
  absence: { status: number; codes: number[] };
  criteria: { c1: Criterion; c2: Criterion; c3: Criterion; c4: Criterion; c5: Criterion; c6: Criterion };
};

describe("media-range-live live proof (grant G3b)", () => {
  test("one pass proves brief done-criteria 1-6 against a disposable probe worker", async () => {
    // The report survives the run under out/ (gitignored): it is the leaf's
    // evidence, and a failed run's rows are still needed for repair.
    const reportPath = path.join(import.meta.dir, "out", `report-${Date.now()}.json`);
    const envFile = path.join(mainCheckoutRoot(), ".env");
      const run = spawnSync(process.execPath, ["--env-file", envFile, script, "--report", reportPath], {
        cwd: skillDir,
        timeout: 15 * 60 * 1000,
        encoding: "utf8",
      });
      expect(run.status, `script exited ${run.status}: stdout tail ${run.stdout.slice(-3000)} stderr tail ${run.stderr.slice(-2000)}`).toBe(0);
      expect(existsSync(reportPath)).toBe(true);
      const report = JSON.parse(await Bun.file(reportPath).text()) as Report;

      // c1: assets-only baseline answers every Range with full 200 and no Content-Range,
      // or the deviation is recorded and every other criterion still ran.
      expect(["pass", "deviated"]).toContain(report.criteria.c1.verdict);
      const baseline = report.configs["assets-only"];
      expect(Object.keys(baseline.cases).length).toBeGreaterThanOrEqual(7);
      for (const rows of Object.values(baseline.cases)) for (const row of rows) expect(row.status).toBeGreaterThan(0);

      // c2..c6: the script asserts each brief criterion against live responses and fails hard on a miss.
      expect(report.criteria.c2.verdict, report.criteria.c2.detail).toBe("pass");
      expect(report.criteria.c3.verdict, report.criteria.c3.detail).toBe("pass");
      expect(report.criteria.c4.verdict, report.criteria.c4.detail).toBe("pass");
      expect(report.criteria.c5.verdict, report.criteria.c5.detail).toBe("pass");
      expect(report.criteria.c6.verdict, report.criteria.c6.detail).toBe("pass");
      expect(report.checker.review_off).toBe("checked");
      expect(report.checker.assets_only).toBe("MEDIA_RANGE_FAILED");
      expect(report.checker.planted).toBe("MEDIA_RANGE_FAILED");
      expect(report.absence.status).toBe(404);
      expect(report.absence.codes).toContain(10007);
  }, 15 * 60 * 1000);
});

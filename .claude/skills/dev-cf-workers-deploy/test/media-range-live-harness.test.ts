import { expect, test } from "bun:test";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const script: string = path.join(import.meta.dir, "live/media-range-live.ts");
const preload: string = path.join(import.meta.dir, "fixtures/media-range-live/preload.ts");

test("a deploy that creates the Worker then fails still deletes and confirms absence", async (): Promise<void> => {
  const scratch: string = await mkdtemp(path.join(os.tmpdir(), "media-range-cleanup-test-"));
  const reportPath: string = path.join(scratch, "report.json");
  try {
    const run: SpawnSyncReturns<string> = spawnSync(process.execPath, ["--preload", preload, script, "--report", reportPath], {
      encoding: "utf8",
      timeout: 30000,
      env: { ...process.env, TAMDOMA_CF_ACCOUNT_ID: "offline-account", TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN: "offline-token" },
    });
    expect(run.status, run.stderr).toBe(1);
    const report: { fatal: string[]; absence: { status: number; codes: number[] }; criteria: { c6: { verdict: string } } } = JSON.parse(await readFile(reportPath, "utf8"));
    expect(report.fatal.join(" ")).toContain("created remotely, deploy failed locally");
    expect(report.absence).toEqual({ status: 404, codes: [10007] });
    expect(report.criteria.c6.verdict).toBe("pass");
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
});

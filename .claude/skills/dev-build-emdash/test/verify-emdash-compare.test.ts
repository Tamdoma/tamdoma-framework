import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { mkdtemp, rm } from "node:fs/promises";
import { mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const HERE = import.meta.dir;
const VERIFY = path.join(HERE, "..", "scripts", "verify-emdash-compare.ts");

const scratchParents: string[] = [];

afterEach(async () => {
  while (scratchParents.length > 0) {
    const parent = scratchParents.pop() as string;
    detachRm(parent);
  }
});

function run(args: string[]): { exitCode: number | null; out: string } {
  const proc = Bun.spawnSync([process.execPath, VERIFY, ...args], { stdout: "pipe", stderr: "pipe" });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

async function projectWithReport(report: unknown | null): Promise<string> {
  const projectDir = await mkdtemp(path.join(os.tmpdir(), "verify-compare-"));
  scratchParents.push(projectDir);
  if (report !== null) {
    mkdirSync(path.join(projectDir, "dist-emdash"), { recursive: true });
    await Bun.write(path.join(projectDir, "dist-emdash", ".compare-report.json"), JSON.stringify(report));
  }
  return projectDir;
}

test("verify-emdash-compare passes on an empty report", async () => {
  const projectDir = await projectWithReport({ version: 1, routes: [], issues: [] });
  const { exitCode, out } = run([projectDir]);
  expect(exitCode).toBe(0);
  expect(out).toContain("verify-emdash-compare: ok");
});

test("verify-emdash-compare fails on route issues", async () => {
  const projectDir = await projectWithReport({
    version: 1,
    routes: [{ route: "/", statusEmdash: 200, statusApproved: 200 }],
    issues: [{ route: "/", aspect: "title", code: "COMPARE_MISMATCH", detail: "title differs" }],
  });
  const { exitCode, out } = run([projectDir]);
  expect(exitCode).toBe(1);
  expect(out).toContain("COMPARE_ISSUE / title");
});

test("verify-emdash-compare fails when the report is missing", async () => {
  const projectDir = await projectWithReport(null);
  const { exitCode, out } = run([projectDir]);
  expect(exitCode).toBe(1);
  expect(out).toContain("COMPARE_REPORT_MISSING");
});

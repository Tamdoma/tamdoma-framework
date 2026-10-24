// Criterion proof for factory-update-one-process.
// Criterion 2: an induced failure in one scratch fixture (a throw, or the
// file's own process.exit) makes `bun run-fixtures.ts` exit non-zero,
// names that file, and the other files still run.
// Criterion 3: a fixture file that exists only in the scratch glob joins
// the run untouched, and the timestamped log under
// os.tmpdir()/factory-update-tests/ is still written.
// One-process proof: every scratch fixture appends its process.pid to a
// sentinel; under the old one-spawn-per-file runner the pids differ and
// this test is red.

import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const RUNNER_SOURCE = path.join(import.meta.dir, "run-fixtures.ts");
const NL = String.fromCharCode(10);

const roots: string[] = [];
afterAll(() => {
  for (const root of roots) {
    rmSync(root, { recursive: true, force: true });
  }
});

type Run = { status: number; output: string };

const buildScratch = (fixtures: Record<string, string>): { dir: string; sentinel: string } => {
  const dir = mkdtempSync(path.join(tmpdir(), "run-fixtures-proof-"));
  roots.push(dir);
  copyFileSync(RUNNER_SOURCE, path.join(dir, "run-fixtures.ts"));
  const sentinel = path.join(dir, "sentinel.txt");
  for (const name of Object.keys(fixtures)) {
    const body =
      'import { appendFileSync } from "node:fs";' +
      NL +
      'appendFileSync(' +
      JSON.stringify(sentinel) +
      ', String(process.pid) + " " + ' +
      JSON.stringify(name) +
      " + String.fromCharCode(10));" +
      NL +
      fixtures[name];
    writeFileSync(path.join(dir, name), body);
  }
  return { dir, sentinel };
};

const runCopied = (dir: string): Run => {
  const result = spawnSync("bun", [path.join(dir, "run-fixtures.ts")], { cwd: dir, encoding: "utf8", timeout: 120000 });
  return {
    status: result.status === null ? 1 : (result.status as number),
    output: String(result.stdout ?? "") + String(result.stderr ?? ""),
  };
};

describe("run-fixtures one-process runner", () => {
  test("induced failures name their files, others still run, all in one process, log written", () => {
    const { dir, sentinel } = buildScratch({
      "a-exit.fixtures.ts": "process.exit(7);" + NL,
      "b-throw.fixtures.ts": 'throw new Error("planted");' + NL,
      "c-ok.fixtures.ts": 'process.stdout.write("c-ok-body\\n");' + NL,
      "d-new.fixtures.ts": 'process.stdout.write("d-new-body\\n");' + NL,
    });
    const started = Date.now();
    const run = runCopied(dir);
    expect(run.status).toBe(1);
    expect(run.output).toContain("FAIL a-exit.fixtures.ts");
    expect(run.output).toContain("FAIL b-throw.fixtures.ts");
    expect(run.output).toContain("PASS c-ok.fixtures.ts");
    expect(run.output).toContain("PASS d-new.fixtures.ts");
    expect(run.output).toContain("2 fixture file(s) failed: a-exit.fixtures.ts, b-throw.fixtures.ts");
    const seen: string[] = readFileSync(sentinel, "utf8")
      .split(NL)
      .filter((line) => line.length > 0);
    expect(seen.map((line) => line.split(" ")[1])).toEqual([
      "a-exit.fixtures.ts",
      "b-throw.fixtures.ts",
      "c-ok.fixtures.ts",
      "d-new.fixtures.ts",
    ]);
    const pids = new Set(seen.map((line) => line.split(" ")[0]));
    expect(pids.size).toBe(1);
    const logDir = path.join(tmpdir(), "factory-update-tests");
    const logs = readdirSync(logDir).filter((name) => name.endsWith(".log") && statSync(path.join(logDir, name)).mtimeMs >= started);
    expect(logs.length).toBe(1);
    const logBody = readFileSync(path.join(logDir, logs[0] as string), "utf8");
    expect(logBody).toContain("2 fixture file(s) failed: a-exit.fixtures.ts, b-throw.fixtures.ts");
  });
});

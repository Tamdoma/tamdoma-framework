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
// update-fixture-portability adds: a fixed-name skip error reports SKIP
// counted separately, every temp dir lands under one per-run root swept
// at start and removed at end, and the log stays outside the root.

import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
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
    mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    writeFileSync(path.join(dir, name), body);
  }
  return { dir, sentinel };
};

const runCopied = (dir: string, env?: Record<string, string>): Run => {
  const merged: NodeJS.ProcessEnv = { ...process.env };
  if (env !== undefined) {
    for (const key of Object.keys(env)) {
      merged[key] = env[key] as string;
    }
  }
  const result = spawnSync("bun", [path.join(dir, "run-fixtures.ts")], { cwd: dir, env: merged, encoding: "utf8", timeout: 120000 });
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

  test("a fixed-name skip reports SKIP counted apart from PASS and FAIL", () => {
    const { dir } = buildScratch({
      "a-skip.fixtures.ts": 'const e = new Error("pinned commit absent: deadbeef0123"); e.name = "FixtureSkip"; throw e;' + NL,
      "b-ok.fixtures.ts": 'process.stdout.write("b-ok-body\\n");' + NL,
    });
    const run = runCopied(dir);
    expect(run.status).toBe(0);
    expect(run.output).toContain("SKIP a-skip.fixtures.ts: pinned commit absent: deadbeef0123");
    expect(run.output).toContain("PASS b-ok.fixtures.ts");
    expect(run.output).toContain("1 passed, 1 skipped, 0 failed");
  });

  test("a plain error still reports FAIL and fails the run", () => {
    const { dir } = buildScratch({
      "a-ok.fixtures.ts": 'process.stdout.write("a-ok-body\\n");' + NL,
      "b-throw.fixtures.ts": 'throw new Error("planted");' + NL,
    });
    const run = runCopied(dir);
    expect(run.status).toBe(1);
    expect(run.output).toContain("FAIL b-throw.fixtures.ts");
    expect(run.output).toContain("1 passed, 0 skipped, 1 failed");
    expect(run.output).toContain("1 fixture file(s) failed: b-throw.fixtures.ts");
  });

  test("fixture temp dirs land under the run root, the root is removed, the log stays outside", () => {
    const host = mkdtempSync(path.join(tmpdir(), "runner-tmp-"));
    roots.push(host);
    const { dir } = buildScratch({
      "a-probe.fixtures.ts":
        'import { appendFileSync, mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path";' +
        NL +
        'appendFileSync(process.env["OBSERVED_PATH"] as string, tmpdir() + String.fromCharCode(10));' +
        NL +
        'mkdtempSync(path.join(tmpdir(), "probe-"));' +
        NL,
    });
    const observed = path.join(dir, "observed.txt");
    const dead = path.join(host, "factory-update-run-2147483000");
    mkdirSync(dead, { recursive: true });
    const live = path.join(host, "factory-update-run-" + String(process.pid));
    mkdirSync(live, { recursive: true });
    writeFileSync(path.join(live, "kept.txt"), "kept");
    const run = runCopied(dir, { TMPDIR: host, OBSERVED_PATH: observed });
    expect(run.status).toBe(0);
    const seenTmp = readFileSync(observed, "utf8").trim();
    expect(seenTmp).toMatch(/^.*factory-update-run-\d+$/);
    expect(existsSync(dead)).toBe(false);
    expect(existsSync(path.join(live, "kept.txt"))).toBe(true);
    const leftovers = readdirSync(host).filter((name) => name.startsWith("factory-update-run-"));
    expect(leftovers).toEqual(["factory-update-run-" + String(process.pid)]);
    const logs = readdirSync(path.join(host, "factory-update-tests")).filter((name) => name.endsWith(".log"));
    expect(logs.length).toBe(1);
    expect(readFileSync(path.join(host, "factory-update-tests", logs[0] as string), "utf8")).toContain("1 passed, 0 skipped, 0 failed");
    expect(run.output).toContain("log: " + path.join(host, "factory-update-tests"));
  });

  test("an absent framework-history folder prints one SKIP line not counted in the summary", () => {
    const { dir } = buildScratch({
      "a-ok.fixtures.ts": 'process.stdout.write("a-ok-body\\n");' + NL,
    });
    const run = runCopied(dir);
    expect(run.status).toBe(0);
    const folderLines = run.output.split(NL).filter((line) => line.startsWith("SKIP framework-history"));
    expect(folderLines).toEqual(["SKIP framework-history: folder absent"]);
    expect(run.output).toContain("1 passed, 0 skipped, 0 failed");
  });

  test("a present framework-history folder's fixtures run after the top-level files, named folder-relative", () => {
    const { dir, sentinel } = buildScratch({
      "a-ok.fixtures.ts": 'process.stdout.write("a-ok-body\\n");' + NL,
      "framework-history/b-ok.fixtures.ts": 'process.stdout.write("b-ok-body\\n");' + NL,
    });
    const run = runCopied(dir);
    expect(run.status).toBe(0);
    expect(run.output).toContain("PASS framework-history/b-ok.fixtures.ts");
    expect(run.output).not.toContain("SKIP framework-history");
    expect(run.output).toContain("2 passed, 0 skipped, 0 failed");
    const seen: string[] = readFileSync(sentinel, "utf8")
      .split(NL)
      .filter((line) => line.length > 0);
    expect(seen.map((line) => line.split(" ")[1])).toEqual(["a-ok.fixtures.ts", "framework-history/b-ok.fixtures.ts"]);
  });

  test("a failing fixture's run root is removed too", () => {
    const host = mkdtempSync(path.join(tmpdir(), "runner-tmp-"));
    roots.push(host);
    const { dir } = buildScratch({
      "a-fail.fixtures.ts":
        'import { appendFileSync, mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path";' +
        NL +
        'appendFileSync(process.env["OBSERVED_PATH"] as string, tmpdir() + String.fromCharCode(10));' +
        NL +
        'mkdtempSync(path.join(tmpdir(), "probe-"));' +
        NL +
        'throw new Error("planted");' +
        NL,
    });
    const observed = path.join(dir, "observed.txt");
    const run = runCopied(dir, { TMPDIR: host, OBSERVED_PATH: observed });
    expect(run.status).toBe(1);
    const seenTmp = readFileSync(observed, "utf8").trim();
    expect(seenTmp).toMatch(/^.*factory-update-run-\d+$/);
    const leftovers = readdirSync(host).filter((name) => name.startsWith("factory-update-run-"));
    expect(leftovers).toEqual([]);
  });
});

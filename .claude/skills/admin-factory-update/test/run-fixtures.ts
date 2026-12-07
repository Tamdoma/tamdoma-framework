#!/usr/bin/env bun
// Runs every *.fixtures.ts file in this directory in parallel bun child
// processes (globbed at runtime so new files join automatically), owns all
// fixture temp space under factory-update-run-<pid> in the system temp dir
// (stale run roots from dead pids are swept at start, this run's root is
// removed at end and exported as TMPDIR before any fixture imports), tees
// output to a timestamped log under os.tmpdir()/factory-update-tests/, and
// propagates any failure. A child reporting FixtureSkip counts as SKIP
// apart from pass and fail; nothing configured runs a fixture alone.

import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const RUN_ROOT_PREFIX = "factory-update-run-";
const FIXTURE_SKIP_NAME = "FixtureSkip";
const NL = String.fromCharCode(10);
const dir = import.meta.dir;
const entries: { rel: string; abs: string }[] = readdirSync(dir)
  .filter((name) => name.endsWith(".fixtures.ts"))
  .sort()
  .map((name) => ({ rel: name, abs: path.join(dir, name) }));
const stamp = new Date().toISOString().replace(/:/g, "-");
const logDir = path.join(tmpdir(), "factory-update-tests");
const systemTmp = tmpdir();
mkdirSync(logDir, { recursive: true });
const logPath = path.join(logDir, stamp + ".log");
const chunks: string[] = [];

const pidAlive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== "ESRCH";
  }
};

for (const name of readdirSync(systemTmp)) {
  if (!name.startsWith(RUN_ROOT_PREFIX)) {
    continue;
  }
  const pid = Number.parseInt(name.slice(RUN_ROOT_PREFIX.length), 10);
  if (Number.isNaN(pid) || pid === process.pid || pidAlive(pid)) {
    continue;
  }
  rmSync(path.join(systemTmp, name), { recursive: true, force: true });
}

const runRoot = path.join(systemTmp, RUN_ROOT_PREFIX + String(process.pid));
mkdirSync(runRoot, { recursive: true });
process.env.TMPDIR = runRoot;

const wrap = (stream: NodeJS.WriteStream): void => {
  const original = stream.write.bind(stream);
  const wrapped = (chunk: unknown, ...rest: unknown[]): boolean => {
    chunks.push(typeof chunk === "string" ? chunk : Buffer.from(chunk as Uint8Array).toString("utf8"));
    return (original as (...args: unknown[]) => boolean)(chunk, ...rest);
  };
  stream.write = wrapped as typeof stream.write;
};
wrap(process.stdout);
wrap(process.stderr);

const failures: string[] = [];
const skips: string[] = [];
let passed = 0;

// Each fixture imports in its own bun child through run-one.ts so the
// fixtures pool across cores instead of chaining in one process. The child
// inherits this process's environment, so TMPDIR (this run's root) is shared
// scratch swept with the root at the end.
// Fixtures batch round-robin into parallel bun children through run-one.ts
// so the pool spreads across cores with few process startups. Each child
// imports its batch in sequence; a child inherits this process's
// environment, so TMPDIR (this run's root) is shared scratch swept with the
// root at the end.
const CHILD_COUNT = 16;
type BatchOutcome = { rel: string; kind: "pass" | "skip" | "fail"; skipMessage: string };
const runBatch = async (batch: { rel: string; abs: string }[]): Promise<BatchOutcome[]> => {
  if (batch.length === 0) {
    return [];
  }
  const proc = Bun.spawn(["bun", path.join(dir, "run-one.ts"), ...batch.map((entry) => entry.abs)], {
    stdout: "pipe",
    stderr: "pipe",
    env: process.env,
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  void exitCode;
  const verdicts: Map<string, BatchOutcome> = new Map();
  for (const line of stdout.split(NL)) {
    if (line.startsWith("FIXTURE-PASS ")) {
      verdicts.set(line.slice("FIXTURE-PASS ".length), { rel: "", kind: "pass", skipMessage: "" });
    } else if (line.startsWith("FIXTURE-FAIL ")) {
      verdicts.set(line.slice("FIXTURE-FAIL ".length), { rel: "", kind: "fail", skipMessage: "" });
    } else if (line.startsWith("FIXTURE-SKIP ")) {
      const rest: string = line.slice("FIXTURE-SKIP ".length);
      const space: number = rest.indexOf(" ");
      verdicts.set(space === -1 ? rest : rest.slice(0, space), { rel: "", kind: "skip", skipMessage: space === -1 ? "" : rest.slice(space + 1) });
    }
  }
  // Child-level output (fixture red-run noise included) is echoed under a
  // batch header so the log keeps the failure context.
  const noise: string = (stdout + stderr)
    .split(NL)
    .filter((line) => !line.startsWith("FIXTURE-PASS ") && !line.startsWith("FIXTURE-FAIL ") && !line.startsWith("FIXTURE-SKIP "))
    .join(NL)
    .trim();
  if (noise.length > 0) {
    process.stdout.write("=== batch " + batch[0].rel + " ===" + NL + noise + NL);
  }
  return batch.map((entry) => {
    const verdict: BatchOutcome | undefined = verdicts.get(entry.abs);
    if (verdict === undefined) {
      // The child died before reporting this fixture: count it failed.
      return { rel: entry.rel, kind: "fail" as const, skipMessage: "" };
    }
    return { ...verdict, rel: entry.rel };
  });
};

const batches: { rel: string; abs: string }[][] = Array.from({ length: Math.min(CHILD_COUNT, entries.length) }, () => []);
entries.forEach((entry, index) => {
  batches[index % batches.length].push(entry);
});
let batchResults: BatchOutcome[][] = [];
try {
  batchResults = await Promise.all(batches.map((batch) => runBatch(batch)));
} finally {
  rmSync(runRoot, { recursive: true, force: true });
}
const byRel: Map<string, BatchOutcome> = new Map();
for (const result of batchResults) {
  for (const outcome of result) {
    byRel.set(outcome.rel, outcome);
  }
}
// Report in glob order, not completion order, so the log is stable.
for (const entry of entries) {
  const outcome: BatchOutcome | undefined = byRel.get(entry.rel);
  if (outcome === undefined) {
    failures.push(entry.rel);
    process.stderr.write("FAIL " + entry.rel + NL);
    continue;
  }
  if (outcome.kind === "pass") {
    passed += 1;
    process.stdout.write("PASS " + entry.rel + NL);
  } else if (outcome.kind === "skip") {
    skips.push(entry.rel);
    process.stdout.write("SKIP " + entry.rel + ": " + outcome.skipMessage + NL);
  } else {
    failures.push(entry.rel);
    process.stderr.write("FAIL " + entry.rel + NL);
  }
}
process.stdout.write(passed + " passed, " + skips.length + " skipped, " + failures.length + " failed" + NL);
if (failures.length > 0) {
  process.stderr.write(failures.length + " fixture file(s) failed: " + failures.join(", ") + NL);
}
writeFileSync(logPath, chunks.join(""));
process.stdout.write("log: " + logPath + NL);
if (failures.length > 0) {
  process.exit(1);
}

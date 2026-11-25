#!/usr/bin/env bun
// Runs every *.fixtures.ts file in this directory in sequence (globbed at
// runtime so new files join automatically) in this one process, owns all
// fixture temp space under factory-update-run-<pid> in the system temp dir
// (stale run roots from dead pids are swept at start, this run's root is
// removed at end and exported as TMPDIR before any fixture imports), tees
// output to a timestamped log under os.tmpdir()/factory-update-tests/, and
// propagates any failure. An error named FixtureSkip reports SKIP and is
// counted apart from pass and fail; nothing configured runs a fixture
// alone.

import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const RUN_ROOT_PREFIX = "factory-update-run-";
const FIXTURE_SKIP_NAME = "FixtureSkip";
const NL = String.fromCharCode(10);
const dir = import.meta.dir;
const HISTORY_FOLDER = "framework-history";
const entries: { rel: string; abs: string }[] = readdirSync(dir)
  .filter((name) => name.endsWith(".fixtures.ts"))
  .sort()
  .map((name) => ({ rel: name, abs: path.join(dir, name) }));
const historyDir = path.join(dir, HISTORY_FOLDER);
const historyPresent = existsSync(historyDir);
if (historyPresent) {
  for (const name of readdirSync(historyDir)
    .filter((file) => file.endsWith(".fixtures.ts"))
    .sort()) {
    entries.push({ rel: HISTORY_FOLDER + "/" + name, abs: path.join(historyDir, name) });
  }
}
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
const realExit: typeof process.exit = process.exit;
let insideFixture = false;
process.exit = ((code?: number): never => {
  if (!insideFixture) {
    realExit(code);
  }
  throw new Error("fixture called process.exit(" + String(code) + ")");
}) as typeof process.exit;

try {
  for (const entry of entries) {
    insideFixture = true;
    try {
      await import(pathToFileURL(entry.abs).href);
      passed += 1;
      process.stdout.write("PASS " + entry.rel + NL);
    } catch (error) {
      if (error instanceof Error && error.name === FIXTURE_SKIP_NAME) {
        skips.push(entry.rel);
        process.stdout.write("SKIP " + entry.rel + ": " + error.message + NL);
      } else {
        const message: string = error instanceof Error ? (error.stack ?? error.message) : String(error);
        process.stderr.write(message + NL);
        failures.push(entry.rel);
        process.stderr.write("FAIL " + entry.rel + NL);
      }
    }
  }
  if (!historyPresent) {
    process.stdout.write("SKIP " + HISTORY_FOLDER + ": folder absent" + NL);
  }
} finally {
  insideFixture = false;
  rmSync(runRoot, { recursive: true, force: true });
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

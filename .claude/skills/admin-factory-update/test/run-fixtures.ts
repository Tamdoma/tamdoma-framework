#!/usr/bin/env bun
// Runs every *.fixtures.ts file in this directory in sequence (globbed at
// runtime so new files join automatically), tees output to a timestamped log
// under os.tmpdir()/factory-update-tests/, and propagates any failure.

import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const NL = String.fromCharCode(10);
const dir = import.meta.dir;
const files = readdirSync(dir).filter((name) => name.endsWith(".fixtures.ts")).sort();
const stamp = new Date().toISOString().replace(/:/g, "-");
const logDir = path.join(tmpdir(), "factory-update-tests");
mkdirSync(logDir, { recursive: true });
const logPath = path.join(logDir, stamp + ".log");
const chunks: string[] = [];
const tee = (text: string, stream: NodeJS.WriteStream): void => {
  chunks.push(text);
  stream.write(text);
};
const failures: string[] = [];
for (const file of files) {
  const result = spawnSync("bun", [path.join(dir, file)], { cwd: dir, encoding: "utf8", timeout: 900000 });
  if (result.stdout !== null && result.stdout !== undefined && String(result.stdout).length > 0) {
    tee(String(result.stdout), process.stdout);
  }
  if (result.stderr !== null && result.stderr !== undefined && String(result.stderr).length > 0) {
    tee(String(result.stderr), process.stderr);
  }
  if (result.error !== undefined || (result.status === null ? 1 : result.status) !== 0) {
    failures.push(file);
    tee("FAIL " + file + NL, process.stderr);
  } else {
    tee("PASS " + file + NL, process.stdout);
  }
}
if (failures.length > 0) {
  tee(failures.length + " fixture file(s) failed: " + failures.join(", ") + NL, process.stderr);
} else {
  tee("all " + files.length + " fixture files passed" + NL, process.stdout);
}
writeFileSync(logPath, chunks.join(""));
process.stdout.write("log: " + logPath + NL);
if (failures.length > 0) {
  process.exit(1);
}

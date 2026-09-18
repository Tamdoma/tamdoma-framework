#!/usr/bin/env bun
// Runs every *.fixtures.ts file in this directory in sequence (globbed at
// runtime so new files join automatically) and propagates any failure.

import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";

const dir = import.meta.dir;
const files = readdirSync(dir).filter((name) => name.endsWith(".fixtures.ts")).sort();
const failures: string[] = [];
for (const file of files) {
  const result = spawnSync("bun", [path.join(dir, file)], { cwd: dir, stdio: "inherit", timeout: 900000 });
  if (result.error !== undefined || (result.status === null ? 1 : result.status) !== 0) {
    failures.push(file);
    process.stderr.write(`FAIL ${file}` + String.fromCharCode(10));
  } else {
    process.stdout.write(`PASS ${file}` + String.fromCharCode(10));
  }
}
if (failures.length > 0) {
  process.stderr.write(failures.length + " fixture file(s) failed: " + failures.join(", ") + String.fromCharCode(10));
  process.exit(1);
}
process.stdout.write("all " + files.length + " fixture files passed" + String.fromCharCode(10));

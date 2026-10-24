#!/usr/bin/env bun
// Runs every *.fixtures.ts file in this directory in sequence (globbed at
// runtime so new files join automatically) in this one process, tees output
// to a timestamped log under os.tmpdir()/factory-update-tests/, and
// propagates any failure.

import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const NL = String.fromCharCode(10);
const dir = import.meta.dir;
const files = readdirSync(dir).filter((name) => name.endsWith(".fixtures.ts")).sort();
const stamp = new Date().toISOString().replace(/:/g, "-");
const logDir = path.join(tmpdir(), "factory-update-tests");
mkdirSync(logDir, { recursive: true });
const logPath = path.join(logDir, stamp + ".log");
const chunks: string[] = [];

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
const realExit: typeof process.exit = process.exit;
let insideFixture = false;
process.exit = ((code?: number): never => {
  if (!insideFixture) {
    realExit(code);
  }
  throw new Error("fixture called process.exit(" + String(code) + ")");
}) as typeof process.exit;

for (const file of files) {
  insideFixture = true;
  try {
    await import(pathToFileURL(path.join(dir, file)).href);
    process.stdout.write("PASS " + file + NL);
  } catch (error) {
    const message: string = error instanceof Error ? error.stack ?? error.message : String(error);
    process.stderr.write(message + NL);
    failures.push(file);
    process.stderr.write("FAIL " + file + NL);
  }
}
insideFixture = false;
if (failures.length > 0) {
  process.stderr.write(failures.length + " fixture file(s) failed: " + failures.join(", ") + NL);
} else {
  process.stdout.write("all " + files.length + " fixture files passed" + NL);
}
writeFileSync(logPath, chunks.join(""));
process.stdout.write("log: " + logPath + NL);
if (failures.length > 0) {
  process.exit(1);
}

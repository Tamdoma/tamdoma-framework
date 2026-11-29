#!/usr/bin/env bun
// Spawn-failure reason proof (git-failure-names-cause): a git spawn failure
// (no git on PATH) ends the update with exit 1, empty stdout and a stderr
// line naming the failing step followed by the spawn error; on the base the
// line ends at the colon. A failure where git wrote real stderr keeps that
// stderr verbatim after the caller's prefix, so the fallback never replaces
// it. Both cases share one consumer pair, run even when a sibling case
// fails, and the file throws one aggregate error naming each failing case.

import { cleanupPair, runRunner, setupPair } from "./fixture-harness";
import type { Pair, RunResult } from "./fixture-harness";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const NL = String.fromCharCode(10);

// A PATH holding bun but no git: a scratch bin dir with a lone symlink to
// the running bun binary. dirname(process.execPath) cannot serve: on this
// host it is /usr/bin, which also contains git.
const bunOnlyBin = (): string => {
  const root: string = mkdtempSync(path.join(tmpdir(), "spawn-error-path-"));
  const bin: string = path.join(root, "bin");
  mkdirSync(bin);
  symlinkSync(process.execPath, path.join(bin, "bun"));
  return root;
};

const caseSpawnError = (pair: Pair): void => {
  const pathRoot: string = bunOnlyBin();
  try {
    const result: RunResult = runRunner(pair.consumerDir, [], { env: { PATH: path.join(pathRoot, "bin") } });
    if (result.exitCode !== 1) {
      throw new Error("expected exit 1, got " + String(result.exitCode));
    }
    if (result.stdout !== "") {
      throw new Error("stdout not empty: " + JSON.stringify(result.stdout.slice(0, 300)));
    }
    const prefix: string = "Failed to add tamdomasource: ";
    if (!result.stderr.startsWith(prefix)) {
      throw new Error("stderr does not start with the step prefix: " + JSON.stringify(result.stderr.slice(0, 300)));
    }
    const firstLineEnd: number = result.stderr.indexOf(NL);
    const firstLine: string = firstLineEnd === -1 ? result.stderr : result.stderr.slice(0, firstLineEnd);
    const reason: string = firstLine.slice(prefix.length);
    if (reason === "") {
      throw new Error("reason after the step prefix is empty: " + JSON.stringify(firstLine));
    }
    if (!reason.includes("git")) {
      throw new Error("reason does not mention git: " + JSON.stringify(reason));
    }
  } finally {
    rmSync(pathRoot, { recursive: true, force: true });
  }
};

const caseRealStderrKept = (pair: Pair): void => {
  const result: RunResult = runRunner(pair.consumerDir, ["totally-absent-ref"]);
  if (result.exitCode !== 1) {
    throw new Error("expected exit 1, got " + String(result.exitCode));
  }
  const want: string = "Unknown ref: totally-absent-ref: fatal:";
  if (!result.stderr.startsWith(want)) {
    throw new Error("stderr does not carry git's own text after the prefix: " + JSON.stringify(result.stderr.slice(0, 300)));
  }
};

const pair: Pair = setupPair();
try {
  const cases: Array<[string, () => void]> = [
    ["criterion-1-spawn-error", (): void => caseSpawnError(pair)],
    ["criterion-1-real-stderr-kept", (): void => caseRealStderrKept(pair)],
  ];
  const failures: string[] = [];
  for (const [name, run] of cases) {
    try {
      run();
    } catch (error) {
      failures.push(name + ": " + (error instanceof Error ? error.message : String(error)));
      process.stderr.write("case " + name + " failed" + NL);
    }
  }
  if (failures.length > 0) {
    throw new Error(failures.length + " spawn-error-reason case(s) failed:" + NL + failures.join(NL));
  }
} finally {
  cleanupPair(pair);
}
process.stdout.write("spawn-error-reason-ok" + NL);

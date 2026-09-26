#!/usr/bin/env bun
// Markerless failed adoption (C9b4): a PATH bun shim that delegates every
// call except `bun install` (which exits 1) makes the post-checkout
// install fail (D10). The adoption exits 1, writes no marker, moves no
// commit, and the printed recovery pipeline executed via sh -c restores
// worktree and index to the pre-run inventory.

import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  MARKER,
  assertTreeUnchanged,
  cleanupPair,
  git,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const RECOVERY_PREFIX: string = "git diff --cached --name-only -z |";

// The consumer .gitignore is unmarked, so adoption stages the incoming
// block alongside the docs checkout before the shim kills the install.
const pair = setupPair({
  marker: "none",
  frameworkUpdate: {
    "docs/keep.md": "# Docs\n\nChanged upstream.\n",
  },
  consumerExtraFiles: { ".gitignore": ".spec/\nnode_modules/\n.env.secret\n" },
});
const consumerDir = pair.consumerDir;

// The runner spawn resolves bun through the same PATH, so the shim
// delegates non-install calls to the real bun instead of exiting.
const shimDir: string = mkdtempSync(path.join(tmpdir(), "bun-shim-"));
writeFile(shimDir, "bun", '#!/bin/sh\nif [ "$1" = "install" ]; then exit 1; fi\nexec "' + process.execPath + '" "$@"\n');
chmodSync(path.join(shimDir, "bun"), 0o755);
const shimEnv: Record<string, string> = { PATH: shimDir + ":" + (process.env.PATH ?? "") };

const beforeRed = snapshotInventory(consumerDir);
const red = runRunner(consumerDir, []);
if (red.exitCode !== 1) {
  throw new Error("expected red exit 1, got " + String(red.exitCode) + " out=" + red.stdout.slice(0, 500));
}
if (!red.stdout.includes("genesis")) {
  throw new Error("red run did not fail on unreachable genesis: " + JSON.stringify(red.stdout.slice(0, 500)));
}
assertTreeUnchanged(consumerDir, beforeRed, pair.pre);
process.stdout.write("red exit=1: " + red.stdout.split(NL)[0] + "\n");

const before = snapshotInventory(consumerDir);
const result = runRunnerWithGenesis(consumerDir, [], pair.oldReleaseSha, { env: shimEnv });
rmSync(shimDir, { recursive: true, force: true });
if (result.exitCode !== 1) {
  throw new Error("expected install-failure exit 1, got " + String(result.exitCode) + " out=" + (result.stdout + result.stderr).slice(0, 500));
}
const output: string = result.stdout + result.stderr;
if (!output.includes("bun install failed")) {
  throw new Error("failure is not the forced install failure: " + JSON.stringify(output.slice(0, 500)));
}
const command: string | undefined = output.split(NL).find((line: string): boolean => line.startsWith(RECOVERY_PREFIX));
if (command === undefined) {
  throw new Error("recovery pipeline missing: " + JSON.stringify(output.slice(0, 500)));
}
const failLine: string = output.split(NL).find((line: string): boolean => line.includes("bun install failed")) as string;
process.stdout.write("forced-failure exit=1: " + failLine + "\n");
process.stdout.write("recovery: " + command + "\n");
if (existsSync(path.join(consumerDir, MARKER))) {
  throw new Error("marker created by failed adoption");
}
if (git(consumerDir, ["rev-parse", "HEAD"]) !== pair.pre) {
  throw new Error("failed adoption committed");
}
execFileSync("sh", ["-c", command], { cwd: consumerDir });
assertTreeUnchanged(consumerDir, before, pair.pre);
if (existsSync(path.join(consumerDir, MARKER))) {
  throw new Error("marker created by recovery");
}
cleanupPair(pair);
process.stdout.write("markerless-failed-adoption-ok\n");

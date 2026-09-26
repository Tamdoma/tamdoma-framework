#!/usr/bin/env bun
// Markerless failed adoption (C9b4): an invalid incoming package.json makes
// the post-checkout bun install fail. The adoption exits 1, writes no
// marker, moves no commit, and the printed recovery pipeline executed via
// sh -c restores worktree and index to the pre-run inventory.

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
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
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const RECOVERY_PREFIX: string = "git diff --cached --name-only -z |";

const pair = setupPair({
  marker: "none",
  frameworkUpdate: {
    "docs/keep.md": "# Docs\n\nChanged upstream.\n",
    "package.json": "not json\n",
  },
});
const consumerDir = pair.consumerDir;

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
const result = runRunnerWithGenesis(consumerDir, [], pair.oldReleaseSha);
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

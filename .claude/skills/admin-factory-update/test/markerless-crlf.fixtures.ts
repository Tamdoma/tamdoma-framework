#!/usr/bin/env bun
// Markerless CRLF (C9b1): fixtures set core.autocrlf false, so bytes are
// committed and compared exactly.
// (a) The consumer commits shared/eol.md with CRLF bytes while every
//     release shipped LF: the committed tuple matches no shipped tuple and
//     adoption refuses unmatched-overlap; the CRLF blob stays untouched.
// (b) HEAD holds the shipped LF blob and the worktree alone carries CRLF:
//     the refusal is dirty, not unmatched-overlap, proving the comparison
//     used the committed entry, not worktree bytes.

import { existsSync } from "node:fs";
import path from "node:path";

import {
  MARKER,
  assertTreeUnchanged,
  cleanupPair,
  git,
  gitTry,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const REL: string = "shared/eol.md";
const LF_V1: string = "line1\nline2\n";
const LF_V2: string = "line1\nline2 upstream edit\n";
const CRLF: string = "line1\r\nline2\r\n";

const assertRedGenesis = (label: string, dir: string, beforeHead: string): void => {
  const before = snapshotInventory(dir);
  const red = runRunner(dir, []);
  if (red.exitCode !== 1) {
    throw new Error(label + ": expected red exit 1, got " + String(red.exitCode) + " out=" + red.stdout.slice(0, 500));
  }
  if (!red.stderr.includes("genesis")) {
    throw new Error(label + ": red run did not fail on unreachable genesis: " + JSON.stringify(red.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, beforeHead);
  if (existsSync(path.join(dir, MARKER))) {
    throw new Error(label + ": marker exists before adoption");
  }
  process.stdout.write("red-" + label + " exit=1: " + red.stderr.split(NL)[0] + "\n");
};

// (a) Committed CRLF blob refuses: no published release ever shipped it.
{
  const pair = setupPair({
    marker: "none",
    frameworkBase: { [REL]: LF_V1 },
    frameworkUpdate: { [REL]: LF_V2 },
    consumerExtraFiles: { [REL]: CRLF },
  });
  const consumerDir = pair.consumerDir;
  const committed = gitTry(consumerDir, ["show", "HEAD:" + REL]);
  if (committed.stdout !== CRLF) {
    throw new Error("crlf-commit setup wrong: HEAD blob is " + JSON.stringify(committed.stdout));
  }
  assertRedGenesis("crlf-commit", consumerDir, pair.pre);

  const before = snapshotInventory(consumerDir);
  const result = runRunnerWithGenesis(consumerDir, [], pair.oldReleaseSha);
  if (result.exitCode !== 1) {
    throw new Error("crlf-commit: expected refusal exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes(REL) || !result.stderr.includes("unmatched-overlap")) {
    throw new Error("crlf-commit: refusal missing path or reason: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(consumerDir, before, pair.pre);
  process.stderr.write("refusal exit=1: " + result.stderr.split(NL)[0] + "\n");
  if (existsSync(path.join(consumerDir, MARKER))) {
    throw new Error("crlf-commit: marker created on refusal");
  }
  const still = gitTry(consumerDir, ["show", "HEAD:" + REL]);
  if (still.stdout !== CRLF) {
    throw new Error("crlf-commit: committed blob changed: " + JSON.stringify(still.stdout));
  }
  cleanupPair(pair);
  process.stdout.write("markerless-crlf-commit-ok\n");
}

// (b) CRLF only in the worktree: dirty refusal, never unmatched-overlap.
{
  const pair = setupPair({
    marker: "none",
    frameworkBase: { [REL]: LF_V1 },
    frameworkUpdate: { [REL]: LF_V2 },
  });
  const consumerDir = pair.consumerDir;
  writeFile(consumerDir, REL, CRLF);
  assertRedGenesis("crlf-dirty", consumerDir, pair.pre);

  const before = snapshotInventory(consumerDir);
  const result = runRunnerWithGenesis(consumerDir, [], pair.oldReleaseSha);
  if (result.exitCode !== 1) {
    throw new Error("crlf-dirty: expected refusal exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes(REL) || !result.stderr.includes("dirty")) {
    throw new Error("crlf-dirty: refusal missing path or dirty reason: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  if (result.stderr.includes("unmatched-overlap")) {
    throw new Error("crlf-dirty: comparison used worktree bytes, not the committed entry: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(consumerDir, before, pair.pre);
  process.stderr.write("refusal exit=1: " + result.stderr.split(NL)[0] + "\n");
  if (existsSync(path.join(consumerDir, MARKER))) {
    throw new Error("crlf-dirty: marker created on refusal");
  }
  const headBlob = gitTry(consumerDir, ["show", "HEAD:" + REL]);
  if (headBlob.stdout !== LF_V1) {
    throw new Error("crlf-dirty: committed entry changed: " + JSON.stringify(headBlob.stdout));
  }
  if (git(consumerDir, ["rev-parse", "HEAD"]) !== pair.pre) {
    throw new Error("crlf-dirty: HEAD moved");
  }
  cleanupPair(pair);
  process.stdout.write("markerless-crlf-dirty-ok\n");
}

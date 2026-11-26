#!/usr/bin/env bun
// Worktree clashes: consumer file where incoming ships a dir with a file
// beneath, and consumer dir with files where incoming ships a file, each as
// tracked, untracked, and ignored. Every case exits 1 with tree, index, and
// marker bytes unchanged.

import type { PairOptions } from "./fixture-harness";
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
import { readFileSync } from "node:fs";
import path from "node:path";

const NL = String.fromCharCode(10);

const expectClash = (pair: ReturnType<typeof setupPair>, head: string, refused: string): void => {
  const before = snapshotInventory(pair.consumerDir);
  const markerBytes = readFileSync(path.join(pair.consumerDir, MARKER), "utf8");
  const result = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha);
  if (result.exitCode !== 1) {
    throw new Error("expected refusal exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes("refusal: " + refused + " file-dir-clash")) {
    throw new Error("missing refusal line for " + refused + ": " + JSON.stringify(result.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(pair.consumerDir, before, head);
  const staged = gitTry(pair.consumerDir, ["diff", "--cached", "--quiet"]);
  if (!staged.ok) {
    throw new Error("index changed by refused run: " + staged.stderr.slice(0, 300));
  }
  const markerAfter = readFileSync(path.join(pair.consumerDir, MARKER), "utf8");
  if (markerAfter !== markerBytes) {
    throw new Error("marker bytes changed: " + JSON.stringify(markerAfter));
  }
  cleanupPair(pair);
};

// Direction A: incoming ships file beneath a consumer file.
const clashIn = (kind: "tracked" | "untracked" | "ignored"): void => {
  const opts: PairOptions = { frameworkUpdate: { "clash/a/inner.md": "# Nested" + NL } };
  const pair = setupPair(kind === "ignored" ? { ...opts, ignoredPaths: ["clash/a"] } : opts);
  if (kind === "tracked") {
    writeFile(pair.consumerDir, "clash/a", "tracked consumer file" + NL);
    git(pair.consumerDir, ["add", "clash/a"]);
    git(pair.consumerDir, ["commit", "-m", "consumer adds clash/a"]);
  } else {
    writeFile(pair.consumerDir, "clash/a", kind + " consumer file" + NL);
  }
  const head = git(pair.consumerDir, ["rev-parse", "HEAD"]);
  expectClash(pair, head, "clash/a/inner.md");
  process.stdout.write("clash-file-over-dir-" + kind + "-ok" + NL);
};

// Direction B: incoming ships a file where the consumer holds a dir.
const dirIn = (kind: "tracked" | "untracked" | "ignored"): void => {
  const opts: PairOptions = { frameworkUpdate: { dirx: "# Framework file" + NL } };
  const pair = setupPair(kind === "ignored" ? { ...opts, ignoredPaths: ["*.dat"] } : opts);
  if (kind === "tracked") {
    writeFile(pair.consumerDir, "dirx/inner.md", "tracked consumer file" + NL);
    git(pair.consumerDir, ["add", "dirx/inner.md"]);
    git(pair.consumerDir, ["commit", "-m", "consumer adds dirx/inner.md"]);
  } else {
    writeFile(pair.consumerDir, kind === "ignored" ? "dirx/inner.dat" : "dirx/inner.md", kind + " consumer file" + NL);
  }
  const head = git(pair.consumerDir, ["rev-parse", "HEAD"]);
  expectClash(pair, head, "dirx");
  process.stdout.write("clash-dir-over-file-" + kind + "-ok" + NL);
};

for (const kind of ["tracked", "untracked", "ignored"] as const) {
  clashIn(kind);
  dirIn(kind);
}

#!/usr/bin/env bun
// Markerless two-paths (C9a2): one blob shipped at two paths, then updated
// to a new identical blob at both. Provenance matching is per-path, not
// per-blob: a per-blob map that kept one path per blob would refuse one.

import { existsSync } from "node:fs";
import path from "node:path";

import {
  MARKER,
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  assertOwnedMatchesRelease,
  assertTreeUnchanged,
  cleanupPair,
  git,
  ownedFiles,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const DUP_OLD = "shared duplicate content v1\n";
const DUP_NEW = "shared duplicate content v2\n";

const pair = setupPair({
  marker: "none",
  frameworkBase: { "a/dup.md": DUP_OLD, "b/dup.md": DUP_OLD },
  frameworkUpdate: { "a/dup.md": DUP_NEW, "b/dup.md": DUP_NEW },
});
const consumerDir = pair.consumerDir;
const release = pair.releaseSha as string;
const owned = ownedFiles(consumerDir, release, release);

const beforeRed = snapshotInventory(consumerDir);
const red = runRunner(consumerDir, []);
if (red.exitCode !== 1) {
  throw new Error("expected red exit 1, got " + String(red.exitCode) + " out=" + red.stdout.slice(0, 500));
}
if (!red.stderr.includes("genesis")) {
  throw new Error("red run did not fail on unreachable genesis: " + JSON.stringify(red.stdout.slice(0, 500)));
}
assertTreeUnchanged(consumerDir, beforeRed, pair.pre);
if (existsSync(path.join(consumerDir, MARKER))) {
  throw new Error("marker exists before adoption");
}

const before = snapshotInventory(consumerDir);
const result = runRunnerWithGenesis(consumerDir, [], pair.oldReleaseSha);
if (result.exitCode !== 0) {
  throw new Error("markerless adoption failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
}
for (const rel of ["a/dup.md", "b/dup.md"]) {
  const content = git(consumerDir, ["show", "HEAD:" + rel]);
  if (content !== DUP_NEW.trimEnd()) {
    throw new Error(rel + " not replaced: " + JSON.stringify(content));
  }
}
assertOutsideOwnedUnchanged(before, snapshotInventory(consumerDir), owned);
assertOwnedMatchesRelease(consumerDir, release, owned);
assertMarker(consumerDir, release);
assertCommitDelta(consumerDir, pair.pre, 1);
cleanupPair(pair);
process.stdout.write("markerless-two-paths-ok\n");

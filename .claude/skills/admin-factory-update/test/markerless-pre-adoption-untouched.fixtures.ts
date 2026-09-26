#!/usr/bin/env bun
// Markerless pre-adoption untouched (C9b5, L1): R0 ships shared/legacy.md
// and R1 drops it. A markerless adoption retires nothing, so legacy.md
// survives the adoption untouched, and the following marker-backed update
// to a worker-published R2 still cannot see it: it sits outside every
// installed/incoming union forever.

import { existsSync, readFileSync } from "node:fs";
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
  publishRelease,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const LEGACY: string = "shared/legacy.md";
const LEGACY_BYTES: string = "legacy content shipped only before adoption\n";

// R1 drops legacy.md and edits docs/keep.md so provenance differs from
// HEAD: without a differing shipped path the genesis walk never runs and
// the production runner would adopt without ever failing on genesis.
const pair = setupPair({
  marker: "none",
  frameworkBase: { [LEGACY]: LEGACY_BYTES },
  frameworkUpdate: { [LEGACY]: null, "docs/keep.md": "# Docs\n\nR1 edit.\n" },
});
const consumerDir = pair.consumerDir;
const r1 = pair.releaseSha as string;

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
if (existsSync(path.join(consumerDir, MARKER))) {
  throw new Error("marker exists before adoption");
}

// Adopt R1: markerless plans produce no remove, so legacy.md survives.
const ownedAdopt = ownedFiles(consumerDir, r1, r1);
const beforeAdopt = snapshotInventory(consumerDir);
const adopt = runRunnerWithGenesis(consumerDir, [], pair.oldReleaseSha);
if (adopt.exitCode !== 0) {
  throw new Error("adoption failed: exit=" + String(adopt.exitCode) + " out=" + adopt.stdout.slice(0, 500) + " err=" + adopt.stderr.slice(0, 500));
}
assertOutsideOwnedUnchanged(beforeAdopt, snapshotInventory(consumerDir), ownedAdopt);
assertOwnedMatchesRelease(consumerDir, r1, ownedAdopt);
assertMarker(consumerDir, r1);
if (readFileSync(path.join(consumerDir, LEGACY), "utf8") !== LEGACY_BYTES) {
  throw new Error("legacy.md touched by adoption");
}

// Worker publishes R2; the marker-backed update still leaves legacy.md
// alone because it is in neither installed (R1) nor incoming (R2).
writeFile(pair.frameworkDir, "docs/keep.md", "# Docs\n\nR2 edit.\n");
git(pair.frameworkDir, ["add", "-A"]);
git(pair.frameworkDir, ["commit", "-m", "framework r2"]);
const r2 = publishRelease(pair.frameworkDir);
git(consumerDir, ["fetch", "-q", "tamdomasource"]);

const ownedR2 = ownedFiles(consumerDir, r1, r2);
const beforeR2 = snapshotInventory(consumerDir);
const update = runRunner(consumerDir, [r2]);
if (update.exitCode !== 0) {
  throw new Error("marker-backed update failed: exit=" + String(update.exitCode) + " out=" + update.stdout.slice(0, 500) + " err=" + update.stderr.slice(0, 500));
}
assertOutsideOwnedUnchanged(beforeR2, snapshotInventory(consumerDir), ownedR2);
assertOwnedMatchesRelease(consumerDir, r2, ownedR2);
assertMarker(consumerDir, r2);
assertCommitDelta(consumerDir, pair.pre, 2);
if (readFileSync(path.join(consumerDir, LEGACY), "utf8") !== LEGACY_BYTES) {
  throw new Error("legacy.md touched by marker-backed update");
}
cleanupPair(pair);
process.stdout.write("markerless-pre-adoption-untouched-ok\n");

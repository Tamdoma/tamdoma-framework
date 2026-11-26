#!/usr/bin/env bun
// Markerless adopted then retired (C9b6): adopted R1 ships shared/temp.md
// and the worker-published R2 drops it. Adoption installs nothing new for
// temp.md (HEAD already matches R1) and leaves it; the marker-backed update
// to R2 removes it while a consumer sibling in shared/ survives.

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
const TEMP: string = "shared/temp.md";
const TEMP_BYTES: string = "temporary shipped content\n";
const SIBLING: string = "shared/sibling.md";
const SIBLING_BYTES: string = "consumer sibling in shared\n";

const pair = setupPair({
  marker: "none",
  frameworkBase: { [TEMP]: TEMP_BYTES },
  frameworkUpdate: { "docs/keep.md": "# Docs\n\nR1 edit.\n" },
  consumerExtraFiles: { [SIBLING]: SIBLING_BYTES },
});
const consumerDir = pair.consumerDir;
const r1 = pair.releaseSha as string;

const beforeRed = snapshotInventory(consumerDir);
const red = runRunner(consumerDir, []);
if (red.exitCode !== 1) {
  throw new Error("expected red exit 1, got " + String(red.exitCode) + " out=" + red.stdout.slice(0, 500));
}
if (!red.stderr.includes("genesis")) {
  throw new Error("red run did not fail on unreachable genesis: " + JSON.stringify(red.stdout.slice(0, 500)));
}
assertTreeUnchanged(consumerDir, beforeRed, pair.pre);
process.stdout.write("red exit=1: " + red.stdout.split(NL)[0] + "\n");
if (existsSync(path.join(consumerDir, MARKER))) {
  throw new Error("marker exists before adoption");
}

// Adopt R1: temp.md already matches the incoming blob, stays untouched.
const ownedAdopt = ownedFiles(consumerDir, r1, r1);
const beforeAdopt = snapshotInventory(consumerDir);
const adopt = runRunnerWithGenesis(consumerDir, [], pair.oldReleaseSha);
if (adopt.exitCode !== 0) {
  throw new Error("adoption failed: exit=" + String(adopt.exitCode) + " out=" + adopt.stdout.slice(0, 500) + " err=" + adopt.stderr.slice(0, 500));
}
assertOutsideOwnedUnchanged(beforeAdopt, snapshotInventory(consumerDir), ownedAdopt);
assertOwnedMatchesRelease(consumerDir, r1, ownedAdopt);
assertMarker(consumerDir, r1);
if (readFileSync(path.join(consumerDir, TEMP), "utf8") !== TEMP_BYTES) {
  throw new Error("temp.md does not match R1 after adoption");
}

// Worker publishes R2 without temp.md; the marker-backed update retires it.
writeFile(pair.frameworkDir, "docs/keep.md", "# Docs\n\nR2 edit.\n");
git(pair.frameworkDir, ["rm", "-q", "--", TEMP]);
git(pair.frameworkDir, ["add", "-A"]);
git(pair.frameworkDir, ["commit", "-m", "framework r2 drops temp"]);
const r2 = publishRelease(pair.frameworkDir);
const tempInR2 = git(pair.frameworkDir, ["ls-tree", "-r", "--name-only", r2, "--", TEMP]);
if (tempInR2 === TEMP) {
  throw new Error("fixture setup wrong: temp.md still in R2");
}
git(consumerDir, ["fetch", "-q", "tamdomasource"]);

const ownedR2 = ownedFiles(consumerDir, r1, r2);
const beforeR2 = snapshotInventory(consumerDir);
const update = runRunnerWithGenesis(consumerDir, [r2], pair.oldReleaseSha);
if (update.exitCode !== 0) {
  throw new Error("marker-backed update failed: exit=" + String(update.exitCode) + " out=" + update.stdout.slice(0, 500) + " err=" + update.stderr.slice(0, 500));
}
assertOutsideOwnedUnchanged(beforeR2, snapshotInventory(consumerDir), ownedR2);
assertOwnedMatchesRelease(consumerDir, r2, ownedR2);
assertMarker(consumerDir, r2);
assertCommitDelta(consumerDir, pair.pre, 2);
if (existsSync(path.join(consumerDir, TEMP))) {
  throw new Error("temp.md not retired by R2 update");
}
if (readFileSync(path.join(consumerDir, SIBLING), "utf8") !== SIBLING_BYTES) {
  throw new Error("consumer sibling in shared/ damaged");
}
cleanupPair(pair);
process.stdout.write("markerless-adopted-then-retired-ok\n");

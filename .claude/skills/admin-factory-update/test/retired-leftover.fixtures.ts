#!/usr/bin/env bun
// Retired leftover (brief 2): R0 ships shared/legacy.md and R1 drops it. A
// consumer cloned at R0 keeps the file tracked but marks itself installed
// at R1, so legacy.md sits outside installed (R1) union incoming (R1) and
// only release history proves it shipped. The very next update — even a
// same-release rerun — removes it while the consumer-authored sibling and
// issues/ stay, and the run after that is a true no-op.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import {
  assertCommitDelta,
  assertMarker,
  cleanupPair,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const LEGACY: string = "shared/legacy.md";
const LEGACY_BYTES: string = "legacy content shipped only in R0\n";
const MINE: string = "shared/mine.md";
const MINE_BYTES: string = "consumer-authored sibling\n";

// marker: pair.releaseSha stamps the consumer at R1 while HEAD still holds
// the R0 tree, reproducing a markerless-origin leftover. R1 differs from R0
// only by dropping legacy.md: every other R0 file at HEAD already equals R1,
// so no owned path reads as a local edit.
const pair = setupPair({
  marker: "release",
  frameworkBase: { [LEGACY]: LEGACY_BYTES },
  frameworkUpdate: { [LEGACY]: null },
  consumerExtraFiles: { [MINE]: MINE_BYTES },
});
const consumerDir = pair.consumerDir;
const r1 = pair.releaseSha as string;

// First update on the release already installed: legacy.md is removed by
// the retired rule even though installed === incoming.
const first = runRunnerWithGenesis(consumerDir, [r1], pair.oldReleaseSha);
if (first.exitCode !== 0) {
  throw new Error("first update failed: exit=" + String(first.exitCode) + " out=" + first.stdout.slice(0, 500) + " err=" + first.stderr.slice(0, 500));
}
if (existsSync(path.join(consumerDir, LEGACY))) {
  throw new Error("leftover not removed by same-release update");
}
if (readFileSync(path.join(consumerDir, MINE), "utf8") !== MINE_BYTES) {
  throw new Error("consumer sibling damaged");
}
if (!existsSync(path.join(consumerDir, "issues/consumer-note.md"))) {
  throw new Error("consumer issues file touched");
}
assertMarker(consumerDir, r1);
assertCommitDelta(consumerDir, pair.pre, 1);

// Second run on the same release is a real no-op: nothing left to remove.
const beforeSecond = snapshotInventory(consumerDir);
const second = runRunnerWithGenesis(consumerDir, [r1], pair.oldReleaseSha);
if (second.exitCode !== 0) {
  throw new Error("second update failed: exit=" + String(second.exitCode) + " out=" + second.stdout.slice(0, 500) + " err=" + second.stderr.slice(0, 500));
}
if (!second.stdout.includes("nothing to do")) {
  throw new Error("second run did not no-op: " + JSON.stringify(second.stdout.slice(0, 300)));
}
const afterSecond = snapshotInventory(consumerDir);
for (const rel of Object.keys(beforeSecond)) {
  if (afterSecond[rel] !== beforeSecond[rel]) {
    throw new Error("second run changed state: " + rel);
  }
}
assertCommitDelta(consumerDir, pair.pre, 1);
cleanupPair(pair);
process.stdout.write("retired-leftover-ok" + NL);

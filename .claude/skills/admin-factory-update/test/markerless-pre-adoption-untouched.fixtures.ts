#!/usr/bin/env bun
// Markerless adoption retires shipped leftovers (#255, brief 1): R0 ships
// shared/legacy.md and R1 drops it. The retired rule runs on every update,
// so the markerless adoption removes legacy.md while the consumer-authored
// shared/mine.md and issues/ stay. The following marker-backed update to a
// worker-published R2 keeps both outcomes: legacy.md stays gone, mine.md
// stays put.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import {
  MARKER,
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  git,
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
const MINE: string = "shared/mine.md";
const MINE_BYTES: string = "consumer-authored, never shipped\n";

// R1 drops legacy.md and edits docs/keep.md so provenance differs from
// HEAD: without a differing shipped path the genesis walk never ran before
// the retired rule existed, and the red probe below still proves the
// production runner would fail on unreachable genesis.
const pair = setupPair({
  marker: "none",
  frameworkBase: { [LEGACY]: LEGACY_BYTES },
  frameworkUpdate: { [LEGACY]: null, "docs/keep.md": "# Docs\n\nR1 edit.\n" },
  consumerExtraFiles: { [MINE]: MINE_BYTES },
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

// Adopt R1: the retired rule removes legacy.md (its tuple shipped in R0)
// while mine.md, never shipped, stays.
const adopt = runRunnerWithGenesis(consumerDir, [], pair.oldReleaseSha);
if (adopt.exitCode !== 0) {
  throw new Error("adoption failed: exit=" + String(adopt.exitCode) + " out=" + adopt.stdout.slice(0, 500) + " err=" + adopt.stderr.slice(0, 500));
}
if (existsSync(path.join(consumerDir, LEGACY))) {
  throw new Error("adoption did not remove retired shipped file");
}
if (readFileSync(path.join(consumerDir, MINE), "utf8") !== MINE_BYTES) {
  throw new Error("consumer-authored file touched by adoption");
}
if (!existsSync(path.join(consumerDir, "issues/consumer-note.md"))) {
  throw new Error("consumer issues file touched by adoption");
}
assertMarker(consumerDir, r1);

// Worker publishes R2; the marker-backed update keeps the outcomes:
// legacy.md stays removed, mine.md stays untouched.
writeFile(pair.frameworkDir, "docs/keep.md", "# Docs\n\nR2 edit.\n");
git(pair.frameworkDir, ["add", "-A"]);
git(pair.frameworkDir, ["commit", "-m", "framework r2"]);
const r2 = publishRelease(pair.frameworkDir);
git(consumerDir, ["fetch", "-q", "tamdomasource"]);

const update = runRunnerWithGenesis(consumerDir, [r2], pair.oldReleaseSha);
if (update.exitCode !== 0) {
  throw new Error("marker-backed update failed: exit=" + String(update.exitCode) + " out=" + update.stdout.slice(0, 500) + " err=" + update.stderr.slice(0, 500));
}
assertMarker(consumerDir, r2);
assertCommitDelta(consumerDir, pair.pre, 2);
if (existsSync(path.join(consumerDir, LEGACY))) {
  throw new Error("legacy.md reappeared after R2 update");
}
if (readFileSync(path.join(consumerDir, MINE), "utf8") !== MINE_BYTES) {
  throw new Error("consumer-authored file touched by R2 update");
}
cleanupPair(pair);
process.stdout.write("markerless-adoption-retires-ok\n");

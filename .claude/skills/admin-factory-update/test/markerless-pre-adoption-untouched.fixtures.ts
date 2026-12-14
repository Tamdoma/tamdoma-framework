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
import { RELEASE_DROPS } from "../scripts/release-build";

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

// Reserved dev paths on a markerless first update: the same four files as
// the marker-backed case in retired-unresolved (never-shipped bench and
// record script, shipped-earlier edited hooks file, consumer-added
// test-growth file) plus near misses and protected paths. The adoption
// removes exactly the four and a rerun plans no removal.
const RES_BENCH: string = ".claude/scoreboard/bench-parallel.ts";
const RES_SHIPPED: string = ".claude/hooks/tests/reserved-shipped.ts";
const RES_CONSUMER_ADD: string = ".claude/test-growth/consumer-add.ts";
const RES_RECORD: string = ".claude/workflow/scripts/record-topic-ownership.ts";
const RES_NEAR_DIR: string = ".claude/scoreboard-local/notes.md";
const RES_NEAR_BAK: string = RES_RECORD + ".bak";
const RES_WORKFLOW: string = ".github/workflows/release-branch.yml";
const RES_FOUR: readonly string[] = [RES_BENCH, RES_SHIPPED, RES_CONSUMER_ADD, RES_RECORD];
const shipHooksDrops: readonly string[] = RELEASE_DROPS.filter((d: string): boolean => d !== ".claude/hooks/tests");

const assertNoLineFor = (lines: readonly string[], rel: string, label: string): void => {
  if (lines.some((line: string): boolean => line.includes(rel))) {
    throw new Error(label + " named " + rel + ": " + lines.join(", "));
  }
};

{
  const pair2 = setupPair({
    marker: "none",
    oldReleaseDrops: shipHooksDrops,
    frameworkBase: {
      [RES_BENCH]: "bench on main, never in a release\n",
      [RES_SHIPPED]: "shipped earlier bytes\n",
      [RES_RECORD]: "record script on main, never in a release\n",
      [RES_WORKFLOW]: "name: release branch\n",
    },
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nR1 edit.\n" },
    consumerExtraFiles: {
      [RES_SHIPPED]: "consumer edited shipped bytes\n",
      [RES_CONSUMER_ADD]: "consumer added under a reserved entry\n",
      [RES_NEAR_DIR]: "near miss outside the scoreboard entry\n",
      [RES_NEAR_BAK]: "near miss beside the exact record script\n",
      "learnings/consumer-note.md": "consumer learnings\n",
      "fix-A-report.md": "consumer fix report\n",
    },
  });
  const dir = pair2.consumerDir;
  const r1 = pair2.releaseSha as string;

  const beforeCheck = snapshotInventory(dir);
  const check = runRunnerWithGenesis(dir, ["--check", r1], pair2.oldReleaseSha);
  if (check.exitCode !== 0) {
    throw new Error("markerless reserved check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 500) + " err=" + check.stderr.slice(0, 500));
  }
  const lines: string[] = check.stdout.split(NL);
  const removeLines: string[] = lines.filter((line: string): boolean => line.startsWith("remove: ")).map((line: string): string => line.slice("remove: ".length)).sort();
  const wantRemove: string[] = [...RES_FOUR].sort();
  if (JSON.stringify(removeLines) !== JSON.stringify(wantRemove)) {
    throw new Error("markerless reserved check remove lines wrong: got " + JSON.stringify(removeLines) + " want " + JSON.stringify(wantRemove) + " stdout=" + check.stdout.slice(0, 800));
  }
  assertNoLineFor(lines, RES_NEAR_DIR, "markerless reserved check");
  assertNoLineFor(lines, RES_NEAR_BAK, "markerless reserved check");
  assertNoLineFor(lines, "learnings/consumer-note.md", "markerless reserved check");
  assertNoLineFor(lines, "fix-A-report.md", "markerless reserved check");
  assertNoLineFor(lines, RES_WORKFLOW, "markerless reserved check");
  for (const rel of RES_FOUR) {
    if (lines.includes("unresolved-retired: " + rel)) {
      throw new Error("markerless reserved check planned " + rel + " as unresolved-retired");
    }
  }
  assertTreeUnchanged(dir, beforeCheck, pair2.pre);

  const run = runRunnerWithGenesis(dir, [r1], pair2.oldReleaseSha);
  if (run.exitCode !== 0) {
    throw new Error("markerless reserved apply failed: exit=" + String(run.exitCode) + " out=" + run.stdout.slice(0, 500) + " err=" + run.stderr.slice(0, 500));
  }
  for (const rel of RES_FOUR) {
    if (existsSync(path.join(dir, rel))) {
      throw new Error("markerless reserved file still present after apply: " + rel);
    }
  }
  const keptBytes: Array<[string, string]> = [
    [RES_NEAR_DIR, "near miss outside the scoreboard entry\n"],
    [RES_NEAR_BAK, "near miss beside the exact record script\n"],
    ["learnings/consumer-note.md", "consumer learnings\n"],
    ["fix-A-report.md", "consumer fix report\n"],
    [RES_WORKFLOW, "name: release branch\n"],
  ];
  for (const [rel, want] of keptBytes) {
    const got: string = readFileSync(path.join(dir, rel), "utf8");
    if (got !== want) {
      throw new Error(rel + " changed by markerless reserved apply: " + JSON.stringify(got));
    }
  }
  if (!existsSync(path.join(dir, "issues/consumer-note.md"))) {
    throw new Error("consumer issues file touched by markerless reserved apply");
  }
  assertMarker(dir, r1);

  const rerun = runRunnerWithGenesis(dir, ["--check", r1], pair2.oldReleaseSha);
  if (rerun.exitCode !== 0) {
    throw new Error("markerless reserved rerun check failed: exit=" + String(rerun.exitCode) + " err=" + rerun.stderr.slice(0, 500));
  }
  if (rerun.stdout.split(NL).some((line: string): boolean => line.startsWith("remove: "))) {
    throw new Error("markerless reserved rerun still plans removals: " + rerun.stdout.slice(0, 500));
  }
  cleanupPair(pair2);
  process.stdout.write("reserved-markerless-ok" + NL);
}

// Reserved-matching path still present in the incoming release on a
// markerless first update: written as incoming, never removed.
{
  const capture: string = ".claude/workflow/scripts/capture-chain-evidence.ts";
  const drops: readonly string[] = RELEASE_DROPS.filter((d: string): boolean => d !== capture);
  const pair3 = setupPair({
    marker: "none",
    oldReleaseDrops: drops,
    frameworkBase: { [capture]: "capture v1\n" },
    frameworkUpdate: { [capture]: "capture v2\n" },
  });
  const dir = pair3.consumerDir;
  const incoming = publishRelease(pair3.frameworkDir, { drops });
  git(dir, ["fetch", "-q", "tamdomasource"]);

  const check = runRunnerWithGenesis(dir, ["--check", incoming], pair3.oldReleaseSha);
  if (check.exitCode !== 0) {
    throw new Error("markerless incoming-present check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 500) + " err=" + check.stderr.slice(0, 500));
  }
  const lines: string[] = check.stdout.split(NL);
  if (lines.includes("remove: " + capture)) {
    throw new Error("markerless incoming-present reserved path planned for removal");
  }
  if (!lines.includes("write: " + capture)) {
    throw new Error("markerless incoming-present reserved path not planned as write: " + check.stdout.slice(0, 500));
  }
  const run = runRunnerWithGenesis(dir, [incoming], pair3.oldReleaseSha);
  if (run.exitCode !== 0) {
    throw new Error("markerless incoming-present apply failed: exit=" + String(run.exitCode) + " err=" + run.stderr.slice(0, 500));
  }
  if (readFileSync(path.join(dir, capture), "utf8") !== "capture v2\n") {
    throw new Error("markerless incoming-present reserved path not written as incoming");
  }
  assertMarker(dir, incoming);
  cleanupPair(pair3);
  process.stdout.write("reserved-markerless-incoming-present-ok" + NL);
}

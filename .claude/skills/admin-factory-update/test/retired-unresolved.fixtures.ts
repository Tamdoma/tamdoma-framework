#!/usr/bin/env bun
// Retired unresolved + dirty + preview (brief 3, 4, 5, 7). R0 ships
// shared/matched.md and README.md; R1 drops both. The consumer is stamped
// at R1 while holding the R0 tree plus consumer-authored files.
// - --check previews remove: matched.md and unresolved-retired: lines for
//   every kept candidate, writing nothing.
// - A dirty matched candidate refuses dirty before any write.
// - Unmatched candidates (edited shipped path, consumer-only path) stay
//   clean or dirty, and --overwrite cannot remove them.
// - README.md is shared, not a retired candidate, so it survives as a
//   skipped seed even though a shipped tuple exists.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import {
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  git,
  publishRelease,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";
import { RELEASE_DROPS } from "../scripts/release-build";

const NL: string = String.fromCharCode(10);
const MATCHED: string = "shared/matched.md";
const MATCHED_BYTES: string = "shipped then dropped, verbatim at HEAD\n";
const EDITED: string = "shared/edited.md";
const EDITED_SHIPPED: string = "shipped in R0, dropped in R1\n";
const EDITED_BYTES: string = "consumer edited before R1 dropped it\n";
const ONLY: string = "consumer-only/note.md";
const ONLY_BYTES: string = "exists only in consumer history\n";
const README_BYTES: string = "# Fixture\n\nshipped seed, dropped in R1\n";

// A: --check preview names every removal and every kept candidate, then
// the real run enacts exactly that.
{
  const pair = setupPair({
    marker: "release",
    frameworkBase: { [MATCHED]: MATCHED_BYTES, [EDITED]: EDITED_SHIPPED, "README.md": README_BYTES },
    frameworkUpdate: {
      [MATCHED]: null,
      [EDITED]: null,
      "README.md": null,
    },
    consumerExtraFiles: { [EDITED]: EDITED_BYTES, [ONLY]: ONLY_BYTES },
  });
  const dir = pair.consumerDir;
  const r1 = pair.releaseSha as string;

  const beforeCheck = snapshotInventory(dir);
  const check = runRunnerWithGenesis(dir, ["--check", r1], pair.oldReleaseSha);
  if (check.exitCode !== 0) {
    throw new Error("check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 500) + " err=" + check.stderr.slice(0, 500));
  }
  const lines: string[] = check.stdout.split(NL);
  if (!lines.includes("remove: " + MATCHED)) {
    throw new Error("check missing removal line: " + JSON.stringify(check.stdout.slice(0, 500)));
  }
  if (!lines.includes("unresolved-retired: " + EDITED)) {
    throw new Error("check missing unresolved-retired line: " + JSON.stringify(check.stdout.slice(0, 500)));
  }
  if (lines.includes("unresolved-retired: " + ONLY) || lines.some((line: string): boolean => line.includes(ONLY))) {
    throw new Error("check classified never-shipped consumer path: " + JSON.stringify(check.stdout));
  }
  if (lines.some((line: string): boolean => line.includes("README.md") && !line.startsWith("shared:"))) {
    throw new Error("check named shared README.md as a retired candidate: " + JSON.stringify(check.stdout));
  }
  assertTreeUnchanged(dir, beforeCheck, pair.pre);
  assertCommitDelta(dir, pair.pre, 0);

  const run = runRunnerWithGenesis(dir, [r1], pair.oldReleaseSha);
  if (run.exitCode !== 0) {
    throw new Error("run failed: exit=" + String(run.exitCode) + " out=" + run.stdout.slice(0, 500) + " err=" + run.stderr.slice(0, 500));
  }
  if (existsSync(path.join(dir, MATCHED))) {
    throw new Error("matched candidate still present");
  }
  for (const [rel, want] of [[EDITED, EDITED_BYTES], [ONLY, ONLY_BYTES], ["README.md", README_BYTES]] as Array<[string, string]>) {
    const got: string = readFileSync(path.join(dir, rel), "utf8");
    if (got !== want) {
      throw new Error(rel + " changed: " + JSON.stringify(got));
    }
  }
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("unresolved-kept-ok" + NL);
}

// B: dirty matched candidate stops the update with the dirty refusal
// before anything is written; dirty unmatched candidates are left alone
// and survive even under --overwrite.
{
  const pair = setupPair({
    marker: "release",
    frameworkBase: { [MATCHED]: MATCHED_BYTES, [EDITED]: EDITED_SHIPPED },
    frameworkUpdate: { [MATCHED]: null, [EDITED]: null },
    consumerExtraFiles: { [EDITED]: EDITED_BYTES },
  });
  const dir = pair.consumerDir;
  const r1 = pair.releaseSha as string;

  const dirtyMatched: string = "uncommitted consumer edit\n";
  const dirtyUnmatched: string = "uncommitted edit on unmatched candidate\n";
  writeFile(dir, MATCHED, dirtyMatched);
  writeFile(dir, EDITED, dirtyUnmatched);
  const dirtyHead: string = git(dir, ["rev-parse", "HEAD"]);
  const beforeDirty = snapshotInventory(dir);

  const refused = runRunnerWithGenesis(dir, [r1], pair.oldReleaseSha);
  if (refused.exitCode !== 1) {
    throw new Error("expected dirty refusal exit 1, got " + String(refused.exitCode) + " out=" + refused.stdout.slice(0, 500));
  }
  if (!refused.stderr.split(NL).includes("refusal: " + MATCHED + " dirty")) {
    throw new Error("dirty refusal missing: " + JSON.stringify(refused.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, beforeDirty, dirtyHead);

  // Clean the matched path; the dirty unmatched file stays dirty and stays.
  git(dir, ["restore", "--source=HEAD", "--worktree", "--", MATCHED]);
  const beforeClean = snapshotInventory(dir);
  const run = runRunnerWithGenesis(dir, [r1], pair.oldReleaseSha);
  if (run.exitCode !== 0) {
    throw new Error("run failed: exit=" + String(run.exitCode) + " out=" + run.stdout.slice(0, 500) + " err=" + run.stderr.slice(0, 500));
  }
  if (existsSync(path.join(dir, MATCHED))) {
    throw new Error("matched candidate still present after clean run");
  }
  if (readFileSync(path.join(dir, EDITED), "utf8") !== dirtyUnmatched) {
    throw new Error("dirty unmatched candidate touched");
  }

  // --overwrite on a rerun removes nothing unmatched: EDITED is not an op.
  const forced = runRunnerWithGenesis(dir, ["--overwrite", r1], pair.oldReleaseSha);
  if (forced.exitCode !== 0) {
    throw new Error("overwrite rerun failed: exit=" + String(forced.exitCode) + " out=" + forced.stdout.slice(0, 500) + " err=" + forced.stderr.slice(0, 500));
  }
  if (readFileSync(path.join(dir, EDITED), "utf8") !== dirtyUnmatched) {
    throw new Error("--overwrite touched unmatched candidate");
  }
  const diff = snapshotInventory(dir);
  for (const rel of Object.keys(beforeClean)) {
    if (rel !== MATCHED && diff[rel] !== beforeClean[rel]) {
      throw new Error("overwrite rerun changed " + rel);
    }
  }
  cleanupPair(pair);
  process.stdout.write("dirty-refusal-and-overwrite-ok" + NL);
}

// Reserved dev paths: four HEAD files under reserved entries and absent
// from the incoming release get remove: lines and removal, whatever their
// provenance. Bench and the record script were never in a release, the
// hooks file shipped in the old release and was edited by the consumer,
// and the test-growth file was added by the consumer. Near misses outside
// every entry and the protected paths stay with no output line.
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

// Criterion 1, marker-backed.
{
  const pair = setupPair({
    marker: "old",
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
  const dir = pair.consumerDir;
  const r1 = pair.releaseSha as string;

  const beforeCheck = snapshotInventory(dir);
  const check = runRunnerWithGenesis(dir, ["--check", r1], pair.oldReleaseSha);
  if (check.exitCode !== 0) {
    throw new Error("reserved check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 500) + " err=" + check.stderr.slice(0, 500));
  }
  const lines: string[] = check.stdout.split(NL);
  const removeLines: string[] = lines.filter((line: string): boolean => line.startsWith("remove: ")).map((line: string): string => line.slice("remove: ".length)).sort();
  const wantRemove: string[] = [...RES_FOUR].sort();
  if (JSON.stringify(removeLines) !== JSON.stringify(wantRemove)) {
    throw new Error("reserved check remove lines wrong: got " + JSON.stringify(removeLines) + " want " + JSON.stringify(wantRemove) + " stdout=" + check.stdout.slice(0, 800));
  }
  assertNoLineFor(lines, RES_NEAR_DIR, "reserved check");
  assertNoLineFor(lines, RES_NEAR_BAK, "reserved check");
  assertNoLineFor(lines, "learnings/consumer-note.md", "reserved check");
  assertNoLineFor(lines, "fix-A-report.md", "reserved check");
  assertNoLineFor(lines, RES_WORKFLOW, "reserved check");
  if (lines.includes("local-edit: " + RES_SHIPPED)) {
    throw new Error("reserved check planned shipped-earlier file as local edit");
  }
  for (const rel of RES_FOUR) {
    if (lines.includes("unresolved-retired: " + rel)) {
      throw new Error("reserved check planned " + rel + " as unresolved-retired");
    }
  }
  assertTreeUnchanged(dir, beforeCheck, pair.pre);

  const run = runRunnerWithGenesis(dir, [r1], pair.oldReleaseSha);
  if (run.exitCode !== 0) {
    throw new Error("reserved apply failed: exit=" + String(run.exitCode) + " out=" + run.stdout.slice(0, 500) + " err=" + run.stderr.slice(0, 500));
  }
  for (const rel of RES_FOUR) {
    if (existsSync(path.join(dir, rel))) {
      throw new Error("reserved file still present after apply: " + rel);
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
      throw new Error(rel + " changed by reserved apply: " + JSON.stringify(got));
    }
  }
  if (!existsSync(path.join(dir, "issues/consumer-note.md"))) {
    throw new Error("consumer issues file touched by reserved apply");
  }
  assertMarker(dir, r1);
  assertCommitDelta(dir, pair.pre, 1);

  const rerun = runRunnerWithGenesis(dir, ["--check", r1], pair.oldReleaseSha);
  if (rerun.exitCode !== 0) {
    throw new Error("reserved rerun check failed: exit=" + String(rerun.exitCode) + " err=" + rerun.stderr.slice(0, 500));
  }
  if (rerun.stdout.split(NL).some((line: string): boolean => line.startsWith("remove: "))) {
    throw new Error("reserved rerun still plans removals: " + rerun.stdout.slice(0, 500));
  }
  cleanupPair(pair);
  process.stdout.write("reserved-marker-backed-ok" + NL);
}

// Criterion 1, reserved-matching path still present in the incoming
// release: it is written as incoming, never removed. The incoming release
// is built with explicit drops omitting only its entry.
{
  const capture: string = ".claude/workflow/scripts/capture-chain-evidence.ts";
  const drops: readonly string[] = RELEASE_DROPS.filter((d: string): boolean => d !== capture);
  const pair = setupPair({
    marker: "old",
    oldReleaseDrops: drops,
    frameworkBase: { [capture]: "capture v1\n" },
    frameworkUpdate: { [capture]: "capture v2\n" },
  });
  const dir = pair.consumerDir;
  const incoming = publishRelease(pair.frameworkDir, { drops });
  git(dir, ["fetch", "-q", "tamdomasource"]);

  const check = runRunnerWithGenesis(dir, ["--check", incoming], pair.oldReleaseSha);
  if (check.exitCode !== 0) {
    throw new Error("incoming-present check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 500) + " err=" + check.stderr.slice(0, 500));
  }
  const lines: string[] = check.stdout.split(NL);
  if (lines.includes("remove: " + capture)) {
    throw new Error("incoming-present reserved path planned for removal");
  }
  if (!lines.includes("write: " + capture)) {
    throw new Error("incoming-present reserved path not planned as write: " + check.stdout.slice(0, 500));
  }
  const run = runRunnerWithGenesis(dir, [incoming], pair.oldReleaseSha);
  if (run.exitCode !== 0) {
    throw new Error("incoming-present apply failed: exit=" + String(run.exitCode) + " err=" + run.stderr.slice(0, 500));
  }
  if (readFileSync(path.join(dir, capture), "utf8") !== "capture v2\n") {
    throw new Error("incoming-present reserved path not written as incoming");
  }
  assertMarker(dir, incoming);
  cleanupPair(pair);
  process.stdout.write("reserved-incoming-present-ok" + NL);
}

// Criterion 2: an edited, committed reserved file is removed with no
// local-edit stop and no --overwrite, while an unstaged edit still gets
// the dirty refusal and a staged change still gets the index stop.
{
  const pair = setupPair({
    oldReleaseDrops: shipHooksDrops,
    frameworkBase: { [RES_SHIPPED]: "shipped earlier bytes\n" },
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nR1 edit.\n" },
    consumerExtraFiles: { [RES_SHIPPED]: "consumer edited committed bytes\n" },
  });
  const dir = pair.consumerDir;
  const r1 = pair.releaseSha as string;

  const check = runRunnerWithGenesis(dir, ["--check", r1], pair.oldReleaseSha);
  if (check.exitCode !== 0) {
    throw new Error("edited reserved check failed: exit=" + String(check.exitCode) + " err=" + check.stderr.slice(0, 500));
  }
  const checkLines: string[] = check.stdout.split(NL);
  if (!checkLines.includes("remove: " + RES_SHIPPED)) {
    throw new Error("edited reserved file not planned for removal: " + check.stdout.slice(0, 500));
  }
  if (checkLines.includes("local-edit: " + RES_SHIPPED)) {
    throw new Error("edited reserved file planned as local edit");
  }

  writeFile(dir, RES_SHIPPED, "unstaged edit\n");
  const dirtyHead: string = git(dir, ["rev-parse", "HEAD"]);
  const beforeDirty = snapshotInventory(dir);
  const refused = runRunnerWithGenesis(dir, [r1], pair.oldReleaseSha);
  if (refused.exitCode !== 1) {
    throw new Error("dirty reserved file not refused: exit=" + String(refused.exitCode) + " out=" + refused.stdout.slice(0, 500));
  }
  if (!refused.stderr.split(NL).includes("refusal: " + RES_SHIPPED + " dirty")) {
    throw new Error("dirty reserved refusal missing: " + JSON.stringify(refused.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, beforeDirty, dirtyHead);
  git(dir, ["restore", "--source=HEAD", "--worktree", "--", RES_SHIPPED]);

  writeFile(dir, RES_SHIPPED, "staged edit\n");
  git(dir, ["add", "--", RES_SHIPPED]);
  const stagedHead: string = git(dir, ["rev-parse", "HEAD"]);
  const beforeStaged = snapshotInventory(dir);
  const staged = runRunnerWithGenesis(dir, [r1], pair.oldReleaseSha);
  if (staged.exitCode !== 1) {
    throw new Error("staged reserved file not stopped: exit=" + String(staged.exitCode) + " out=" + staged.stdout.slice(0, 500));
  }
  if (!staged.stderr.includes("Index is not empty")) {
    throw new Error("staged reserved stop missing: " + JSON.stringify(staged.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, beforeStaged, stagedHead);
  git(dir, ["restore", "--staged", "--worktree", "--source=HEAD", "--", RES_SHIPPED]);

  const run = runRunnerWithGenesis(dir, [r1], pair.oldReleaseSha);
  if (run.exitCode !== 0) {
    throw new Error("edited reserved apply stopped: exit=" + String(run.exitCode) + " out=" + run.stdout.slice(0, 500) + " err=" + run.stderr.slice(0, 500));
  }
  if (existsSync(path.join(dir, RES_SHIPPED))) {
    throw new Error("edited reserved file still present after apply");
  }
  assertMarker(dir, r1);
  cleanupPair(pair);
  process.stdout.write("reserved-edited-and-refusals-ok" + NL);
}

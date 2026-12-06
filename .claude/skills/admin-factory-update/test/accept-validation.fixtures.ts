#!/usr/bin/env bun
// accept-covered-edits criteria 2 and 4 (no-marker half): accept entries
// outside the run's local-edit list or with a blank reason refuse exit 1
// naming the entry, the variable with --check exits 1, unreadable and
// malformed files refuse, and a set variable in a consumer with no release
// marker exits 1 saying no installed release is recorded. Every refusal
// writes nothing.

import {
  ACCEPT_ENV,
  assertCommitDelta,
  assertTreeUnchanged,
  cleanupPair,
  gitTry,
  mergeHeadOf,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";
import type { Pair } from "./fixture-harness";
import path from "node:path";
import { readFileSync } from "node:fs";

const NL: string = String.fromCharCode(10);
const BEGIN: string = "# >>> tamdoma-framework >>>";
const END: string = "# <<< tamdoma-framework <<<";
const B: string = "docs/keep.md";
const A: string = ".claude/keep.md";

const writeAcceptRaw = (pair: Pair, content: string): string => {
  writeFile(pair.tmpRoot, "accept.json", content);
  return path.join(pair.tmpRoot, "accept.json");
};

const expectRefusal = (label: string, run: { exitCode: number; stdout: string; stderr: string }, fragment: string): void => {
  if (run.exitCode !== 1) {
    throw new Error(label + ": expected exit 1, got " + String(run.exitCode) + " out=" + run.stdout.slice(0, 500) + " err=" + run.stderr.slice(0, 500));
  }
  if (!run.stderr.includes(fragment)) {
    throw new Error(label + ": stderr missing " + JSON.stringify(fragment) + ": " + JSON.stringify(run.stderr.slice(0, 500)));
  }
};

// not-a-local-edit: the run's only local edit is docs/keep.md; an entry
// naming .claude/keep.md (present in the run, just not edited) refuses.
{
  const pair: Pair = setupPair({
    frameworkUpdate: { [B]: "# Docs" + NL + NL + "Changed upstream." + NL },
    consumerExtraFiles: { [B]: "# Docs" + NL + NL + "Consumer edit." + NL },
  });
  const before = snapshotInventory(pair.consumerDir);
  const file: string = writeAcceptRaw(pair, JSON.stringify([{ path: A, reason: "covered" }]) + NL);
  expectRefusal("not-a-local-edit", runRunner(pair.consumerDir, [], { env: { [ACCEPT_ENV]: file } }), A + " is not a local edit in this run");
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("accept-not-a-local-edit-ok" + NL);
}

// blank-reason: empty and whitespace-only reasons both refuse, proving the
// blank test trims.
for (const [label, reason] of [["empty", ""], ["whitespace", "   "]] as const) {
  const pair: Pair = setupPair({
    frameworkUpdate: { [B]: "# Docs" + NL + NL + "Changed upstream." + NL },
    consumerExtraFiles: { [B]: "# Docs" + NL + NL + "Consumer edit." + NL },
  });
  const before = snapshotInventory(pair.consumerDir);
  const file: string = writeAcceptRaw(pair, JSON.stringify([{ path: B, reason }]) + NL);
  expectRefusal("blank-reason-" + label, runRunner(pair.consumerDir, [], { env: { [ACCEPT_ENV]: file } }), B + " has a blank reason");
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("accept-blank-reason-" + label + "-ok" + NL);
}

// shared-root-stop-entry: .gitignore is a real shared stop in this run,
// yet accepting it refuses because only local edits are acceptable.
{
  const incoming: string = BEGIN + NL + "node_modules/" + NL + "dist/" + NL + END + NL;
  const consumer: string = BEGIN + NL + "consumer-inside" + NL + END + NL + "consumer-rule" + NL;
  const pair: Pair = setupPair({
    frameworkUpdate: { ".gitignore": incoming },
    consumerExtraFiles: { ".gitignore": consumer },
  });
  const before = snapshotInventory(pair.consumerDir);
  const file: string = writeAcceptRaw(pair, JSON.stringify([{ path: ".gitignore", reason: "the release reordered the block" }]) + NL);
  expectRefusal("shared-root-stop-entry", runRunner(pair.consumerDir, [], { env: { [ACCEPT_ENV]: file } }), ".gitignore is not a local edit in this run");
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("accept-shared-root-stop-entry-ok" + NL);
}

// check-exclusive: the variable with --check exits 1 before reading the file.
{
  const pair: Pair = setupPair({
    frameworkUpdate: { [B]: "# Docs" + NL + NL + "Changed upstream." + NL },
    consumerExtraFiles: { [B]: "# Docs" + NL + NL + "Consumer edit." + NL },
  });
  const before = snapshotInventory(pair.consumerDir);
  const absent: string = path.join(pair.tmpRoot, "never-read.json");
  const run = runRunner(pair.consumerDir, ["--check"], { env: { [ACCEPT_ENV]: absent } });
  expectRefusal("check-exclusive", run, "FRAMEWORK_UPDATE_ACCEPT and --check are exclusive");
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("accept-check-exclusive-ok" + NL);
}

// unreadable-file and invalid-json refuse before any write.
{
  const pair: Pair = setupPair({
    frameworkUpdate: { [B]: "# Docs" + NL + NL + "Changed upstream." + NL },
    consumerExtraFiles: { [B]: "# Docs" + NL + NL + "Consumer edit." + NL },
  });
  const before = snapshotInventory(pair.consumerDir);
  const absent: string = path.join(pair.tmpRoot, "missing-accept.json");
  expectRefusal("unreadable-file", runRunner(pair.consumerDir, [], { env: { [ACCEPT_ENV]: absent } }), "FRAMEWORK_UPDATE_ACCEPT file " + absent + " unreadable");
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  cleanupPair(pair);
  process.stdout.write("accept-unreadable-file-ok" + NL);
}
{
  const pair: Pair = setupPair({
    frameworkUpdate: { [B]: "# Docs" + NL + NL + "Changed upstream." + NL },
    consumerExtraFiles: { [B]: "# Docs" + NL + NL + "Consumer edit." + NL },
  });
  const before = snapshotInventory(pair.consumerDir);
  const file: string = writeAcceptRaw(pair, "{" + NL);
  expectRefusal("invalid-json", runRunner(pair.consumerDir, [], { env: { [ACCEPT_ENV]: file } }), "not valid JSON");
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  cleanupPair(pair);
  process.stdout.write("accept-invalid-json-ok" + NL);
}

// no-marker: a consumer with no release marker refuses a set variable
// saying no installed release is recorded, ahead of any refusal or
// provenance read.
{
  const pair: Pair = setupPair({
    marker: "none",
    frameworkUpdate: { [B]: "# Docs" + NL + NL + "Changed upstream." + NL },
    consumerExtraFiles: { [B]: "# Docs" + NL + NL + "Consumer edit." + NL },
  });
  const before = snapshotInventory(pair.consumerDir);
  const file: string = writeAcceptRaw(pair, JSON.stringify([{ path: B, reason: "covered" }]) + NL);
  const run = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha, { env: { [ACCEPT_ENV]: file } });
  if (run.exitCode !== 1) {
    throw new Error("no-marker: expected exit 1, got " + String(run.exitCode) + " out=" + run.stdout.slice(0, 500) + " err=" + run.stderr.slice(0, 500));
  }
  const want: string = "FRAMEWORK_UPDATE_ACCEPT is set but no installed release is recorded";
  const lines: string[] = run.stderr.split(NL);
  if (!lines.includes(want)) {
    throw new Error("no-marker: stderr missing the exact line " + JSON.stringify(want) + ": " + JSON.stringify(run.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("accept-no-marker-ok" + NL);
}

// empty-variable (repair-round-1 reproduction of review F3; realistic
// source: a shell wrapper passing FRAMEWORK_UPDATE_ACCEPT="$accept_file"
// where the path was never populated): a set-but-empty variable is set,
// so exclusivity fires with --check and --overwrite never treats it as
// absent. Round-2 correction (review F3 remainder, criterion 4): in a
// markerless consumer the missing-marker diagnosis outranks the empty
// input, because the set-variable contract names that exit there.
{
  const pair: Pair = setupPair({
    frameworkUpdate: { [B]: "# Docs" + NL + NL + "Changed upstream." + NL },
    consumerExtraFiles: { [B]: "# Docs" + NL + NL + "Consumer edit." + NL },
  });
  const before = snapshotInventory(pair.consumerDir);
  expectRefusal("empty-variable-check", runRunner(pair.consumerDir, ["--check"], { env: { [ACCEPT_ENV]: "" } }), "FRAMEWORK_UPDATE_ACCEPT and --check are exclusive");
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  cleanupPair(pair);
  process.stdout.write("accept-empty-variable-check-ok" + NL);
}
{
  const pair: Pair = setupPair({
    frameworkUpdate: { [B]: "# Docs" + NL + NL + "Changed upstream." + NL },
    consumerExtraFiles: { [B]: "# Docs" + NL + NL + "Consumer edit." + NL },
  });
  const before = snapshotInventory(pair.consumerDir);
  const run = runRunner(pair.consumerDir, ["--overwrite"], { env: { [ACCEPT_ENV]: "" } });
  expectRefusal("empty-variable-overwrite", run, "FRAMEWORK_UPDATE_ACCEPT is set but empty");
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("accept-empty-variable-overwrite-ok" + NL);
}
{
  const pair: Pair = setupPair({
    marker: "none",
    frameworkUpdate: { [B]: "# Docs" + NL + NL + "Changed upstream." + NL },
    consumerExtraFiles: { [B]: "# Docs" + NL + NL + "Consumer edit." + NL },
  });
  const before = snapshotInventory(pair.consumerDir);
  const run = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha, { env: { [ACCEPT_ENV]: "" } });
  expectRefusal("empty-variable-markerless", run, "FRAMEWORK_UPDATE_ACCEPT is set but no installed release is recorded");
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("accept-empty-variable-markerless-ok" + NL);
}

// paused-merge-validation-order (repair-round-1 reproduction of review
// F2; realistic source: a consumer rerunning the update against the same
// release while the release merge is still paused): invalid accept input
// exits 1 naming the entry before any mutation, so the paused merge and
// the staged release paths survive the refusal.
{
  const pair: Pair = setupPair({
    frameworkUpdate: {
      [A]: "# Framework" + NL + NL + "Changed upstream A." + NL,
      [B]: "# Docs" + NL + NL + "Changed upstream B." + NL,
    },
    consumerExtraFiles: {
      [B]: "# Docs" + NL + NL + "Consumer edit." + NL,
    },
  });
  // release-only-history: release commits no longer share main ancestry,
  // so the merge needs --allow-unrelated-histories to reach the paused
  // conflicting state at all.
  const merge = gitTry(pair.consumerDir, ["merge", "--no-commit", "--no-ff", "--allow-unrelated-histories", pair.releaseSha as string]);
  if (merge.ok) {
    throw new Error("paused-merge setup wrong: the merge committed cleanly, MERGE_HEAD never pauses");
  }
  const mergeHead = mergeHeadOf(pair.consumerDir);
  if (mergeHead === null) {
    throw new Error("paused-merge setup wrong: MERGE_HEAD absent after the conflicting merge");
  }
  const before = snapshotInventory(pair.consumerDir);
  const file: string = writeAcceptRaw(pair, JSON.stringify([{ path: B, reason: "" }]) + NL);
  const run = runRunner(pair.consumerDir, [], { env: { [ACCEPT_ENV]: file } });
  expectRefusal("paused-merge-blank-reason", run, B + " has a blank reason");
  const afterHead = mergeHeadOf(pair.consumerDir);
  if (afterHead !== mergeHead) {
    throw new Error("paused-merge-blank-reason: MERGE_HEAD changed through the refusal, before=" + (mergeHead as string) + " after=" + String(afterHead));
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("accept-paused-merge-validation-order-ok" + NL);
}

// autostash-marker-regression (repair-round-2 reproduction of review F5;
// realistic source: a consumer pausing a matching release merge with
// git merge --autostash while a local marker repair sits unstaged): the
// abort restores the dirty marker, and the ordinary update must read the
// post-abort bytes — exiting 1 on the malformed restored marker, HEAD
// unmoved, the marker file overwritten by nobody.
{
  const pair: Pair = setupPair({
    frameworkUpdate: {
      [A]: "# Framework" + NL + NL + "Changed upstream A." + NL,
      [B]: "# Docs" + NL + NL + "Changed upstream B." + NL,
    },
    consumerExtraFiles: {},
  });
  const dirtyMarker: string = "locally repaired, not a sha" + NL;
  writeFile(pair.consumerDir, ".claude/installed-release", dirtyMarker);
  gitTry(pair.consumerDir, ["merge", "--autostash", "--no-ff", "--no-commit", "--allow-unrelated-histories", pair.releaseSha as string]);
  if (mergeHeadOf(pair.consumerDir) === null) {
    throw new Error("autostash setup wrong: MERGE_HEAD absent after the paused merge");
  }
  const run = runRunner(pair.consumerDir, []);
  if (run.exitCode !== 1) {
    throw new Error("autostash-marker: expected exit 1, got " + String(run.exitCode) + " out=" + run.stdout.slice(0, 500) + " err=" + run.stderr.slice(0, 500));
  }
  if (!run.stderr.includes("Installed marker is not a 40-hex SHA")) {
    throw new Error("autostash-marker: stderr missing the malformed-marker refusal: " + JSON.stringify(run.stderr.slice(0, 500)));
  }
  const remaining: string = readFileSync(path.join(pair.consumerDir, ".claude/installed-release"), "utf8");
  if (remaining !== dirtyMarker) {
    throw new Error("autostash-marker: the restored marker bytes did not survive: " + JSON.stringify(remaining));
  }
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  if (mergeHeadOf(pair.consumerDir) !== null) {
    throw new Error("autostash-marker: MERGE_HEAD unexpectedly survived the designed abort");
  }
  cleanupPair(pair);
  process.stdout.write("accept-autostash-marker-ok" + NL);
}

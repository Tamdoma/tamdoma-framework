#!/usr/bin/env bun
// --check with and without a paused merge writes nothing beyond the fetch.

import {
  assertCommitDelta,
  assertTreeUnchanged,
  cleanupPair,
  git,
  mergeHeadOf,
  runRunner,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

// Clean check prints write/local-edit lines, exit 0, zero commits.
{
  const pair = setupPair({
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
    consumerExtraFiles: { "docs/keep.md": "# Docs\n\nConsumer edit.\n" },
  });
  const before = snapshotInventory(pair.consumerDir);
  const result = runRunner(pair.consumerDir, ["--check"]);
  if (result.exitCode !== 0) {
    throw new Error("check failed: exit=" + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
  }
  if (!result.stdout.includes("write: docs/keep.md") || !result.stdout.includes("local-edit: docs/keep.md")) {
    throw new Error("check output missing write or local-edit line: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("check-clean-ok\n");
}

// Check with a paused merge reports without aborting.
{
  const pair = setupPair({ frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" } });
  git(pair.consumerDir, ["merge", "--no-commit", "--no-ff", pair.newSha]);
  const mergeHead = mergeHeadOf(pair.consumerDir);
  if (mergeHead === null) {
    throw new Error("fixture setup wrong: no MERGE_HEAD");
  }
  const before = snapshotInventory(pair.consumerDir);
  const result = runRunner(pair.consumerDir, ["--check"]);
  if (result.exitCode !== 1) {
    throw new Error("expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes("MERGE_HEAD")) {
    throw new Error("check output missing merge report: " + JSON.stringify(result.stderr.slice(0, 500)));
  }
  if (mergeHeadOf(pair.consumerDir) !== mergeHead) {
    throw new Error("check aborted the merge");
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("check-paused-merge-ok\n");
}

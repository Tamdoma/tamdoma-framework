#!/usr/bin/env bun
// No-op with zero commits: marker already equals the release.

import {
  assertCommitDelta,
  assertTreeUnchanged,
  cleanupPair,
  git,
  runRunner,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const pair = setupPair({ marker: "release" });
const before = snapshotInventory(pair.consumerDir);
const result = runRunner(pair.consumerDir, []);
if (result.exitCode !== 0) {
  throw new Error("noop run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
}
if (!result.stdout.includes("nothing to do")) {
  throw new Error("noop output missing marker line: " + JSON.stringify(result.stdout.slice(0, 300)));
}
assertTreeUnchanged(pair.consumerDir, before, pair.pre);
assertCommitDelta(pair.consumerDir, pair.pre, 0);
const head = git(pair.consumerDir, ["rev-parse", "HEAD"]);
if (head !== pair.pre) {
  throw new Error("HEAD moved on noop");
}
cleanupPair(pair);
process.stdout.write("noop-ok\n");

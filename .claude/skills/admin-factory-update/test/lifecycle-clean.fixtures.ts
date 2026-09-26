#!/usr/bin/env bun
// Clean replace plus marker rewrite.

import {
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  assertOwnedMatchesRelease,
  cleanupPair,
  git,
  ownedFiles,
  runRunner,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const pair = setupPair({
  frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
  consumerWorkspaces: [{ name: "site", content: "# State\n\nConsumer-owned.\n" }],
});
const release = pair.releaseSha as string;
const before = snapshotInventory(pair.consumerDir);
const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
const result = runRunner(pair.consumerDir, []);
if (result.exitCode !== 0) {
  throw new Error("clean run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 1000) + " err=" + result.stderr.slice(0, 1000));
}
const after = snapshotInventory(pair.consumerDir);
assertOutsideOwnedUnchanged(before, after, owned);
assertOwnedMatchesRelease(pair.consumerDir, release, owned);
assertMarker(pair.consumerDir, release);
assertCommitDelta(pair.consumerDir, pair.pre, 1);
const subject = git(pair.consumerDir, ["log", "-1", "--format=%s"]);
if (subject !== "framework: update to release " + release + " (2 files)") {
  throw new Error("unexpected subject: " + subject);
}
const docs = git(pair.consumerDir, ["show", "HEAD:docs/keep.md"]);
if (docs !== "# Docs\n\nChanged upstream.") {
  throw new Error("docs not replaced: " + JSON.stringify(docs));
}
cleanupPair(pair);
process.stdout.write("clean-ok\n");

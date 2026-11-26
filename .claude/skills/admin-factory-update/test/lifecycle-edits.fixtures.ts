#!/usr/bin/env bun
// Local committed edit stops, then --overwrite records the list.

import {
  SEED_LINE,
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  assertOwnedMatchesRelease,
  assertTreeUnchanged,
  cleanupPair,
  git,
  ownedFiles,
  runRunner,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const pair = setupPair({
  frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
  consumerExtraFiles: { "docs/keep.md": "# Docs\n\nConsumer edit.\n" },
});
const release = pair.releaseSha as string;
const before = snapshotInventory(pair.consumerDir);
const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
const stopped = runRunner(pair.consumerDir, []);
if (stopped.exitCode !== 2) {
  throw new Error("expected stop exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500));
}
if (!stopped.stderr.includes("docs/keep.md") || !stopped.stderr.includes(SEED_LINE)) {
  throw new Error("stop output missing path or seed line: " + JSON.stringify(stopped.stderr.slice(0, 500)));
}
assertTreeUnchanged(pair.consumerDir, before, pair.pre);
const done = runRunner(pair.consumerDir, ["--overwrite"]);
if (done.exitCode !== 0) {
  throw new Error("overwrite run failed: exit=" + String(done.exitCode) + " err=" + done.stderr.slice(0, 500));
}
const body = git(pair.consumerDir, ["log", "-1", "--format=%B"]);
if (!body.includes("docs/keep.md")) {
  throw new Error("commit body missing edit list: " + JSON.stringify(body.slice(0, 300)));
}
const docs = git(pair.consumerDir, ["show", "HEAD:docs/keep.md"]);
if (docs !== "# Docs\n\nChanged upstream.") {
  throw new Error("docs not replaced by overwrite: " + JSON.stringify(docs));
}
assertOutsideOwnedUnchanged(before, snapshotInventory(pair.consumerDir), owned);
assertOwnedMatchesRelease(pair.consumerDir, release, owned);
assertMarker(pair.consumerDir, release);
assertCommitDelta(pair.consumerDir, pair.pre, 1);
cleanupPair(pair);
process.stdout.write("edits-ok\n");

#!/usr/bin/env bun
// First adoption without a marker: clean completes; a diverged file whose
// consumer blob shipped in the old release is adopted on the first run.

import {
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  assertOwnedMatchesRelease,
  cleanupPair,
  git,
  ownedFiles,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

// Clean: consumer already matches the release; run writes the marker.
{
  const pair = setupPair({ marker: "none" });
  const release = pair.releaseSha as string;
  const before = snapshotInventory(pair.consumerDir);
  const owned = ownedFiles(pair.consumerDir, release, release);
  const result = runRunner(pair.consumerDir, []);
  if (result.exitCode !== 0) {
    throw new Error("clean first adoption failed: exit=" + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
  }
  assertOutsideOwnedUnchanged(before, snapshotInventory(pair.consumerDir), owned);
  assertOwnedMatchesRelease(pair.consumerDir, release, owned);
  assertMarker(pair.consumerDir, release);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  const subject = git(pair.consumerDir, ["log", "-1", "--format=%s"]);
  if (!subject.startsWith("framework: update to release " + release)) {
    throw new Error("unexpected subject: " + subject);
  }
  cleanupPair(pair);
  process.stdout.write("first-adoption-clean-ok\n");
}

// Diverged: the consumer docs/keep.md blob shipped in the old release, so
// the shipped-tuple rule adopts the upstream change on the first run. The
// genesis entry is required: the synthetic chain cannot reach the production
// genesis, so plain runRunner exits 1 here.
{
  const pair = setupPair({
    marker: "none",
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
  });
  const release = pair.releaseSha as string;
  const before = snapshotInventory(pair.consumerDir);
  const owned = ownedFiles(pair.consumerDir, release, release);
  const done = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha);
  if (done.exitCode !== 0) {
    throw new Error("adoption run failed: exit=" + String(done.exitCode) + " out=" + done.stdout.slice(0, 500) + " err=" + done.stderr.slice(0, 500));
  }
  const docs = git(pair.consumerDir, ["show", "HEAD:docs/keep.md"]);
  if (docs !== "# Docs\n\nChanged upstream.") {
    throw new Error("upstream change not adopted: " + JSON.stringify(docs));
  }
  // Nothing retired is removed on first adoption: issues/ survives intact.
  const issuesNote = git(pair.consumerDir, ["show", "HEAD:issues/framework-note.md"]);
  if (!issuesNote.includes("Stripped from the release tree")) {
    throw new Error("consumer issues damaged: " + JSON.stringify(issuesNote.slice(0, 200)));
  }
  assertOutsideOwnedUnchanged(before, snapshotInventory(pair.consumerDir), owned);
  assertOwnedMatchesRelease(pair.consumerDir, release, owned);
  assertMarker(pair.consumerDir, release);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("first-adoption-diverged-ok\n");
}

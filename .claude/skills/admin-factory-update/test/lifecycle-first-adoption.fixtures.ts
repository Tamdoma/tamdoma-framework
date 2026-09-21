#!/usr/bin/env bun
// First adoption without a marker: clean completes, diverged stops.

import {
  SEED_LINE,
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  assertOwnedMatchesRelease,
  assertTreeUnchanged,
  cleanupPair,
  git,
  ownedTops,
  runRunner,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

// Clean: consumer already matches the release; run writes the marker.
{
  const pair = setupPair({ marker: "none" });
  const release = pair.releaseSha as string;
  const before = snapshotInventory(pair.consumerDir);
  const owned = ownedTops(pair.consumerDir, release, release);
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

// Diverged: comparison against the incoming release stops, then --overwrite completes.
{
  const pair = setupPair({
    marker: "none",
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
  });
  const release = pair.releaseSha as string;
  const before = snapshotInventory(pair.consumerDir);
  const owned = ownedTops(pair.consumerDir, release, release);
  const stopped = runRunner(pair.consumerDir, []);
  if (stopped.exitCode !== 2) {
    throw new Error("expected stop exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500));
  }
  if (!stopped.stdout.includes("docs/keep.md") || !stopped.stdout.includes(SEED_LINE)) {
    throw new Error("stop output missing path or seed line: " + JSON.stringify(stopped.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  const done = runRunner(pair.consumerDir, ["--overwrite"]);
  if (done.exitCode !== 0) {
    throw new Error("overwrite run failed: exit=" + String(done.exitCode) + " err=" + done.stderr.slice(0, 500));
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

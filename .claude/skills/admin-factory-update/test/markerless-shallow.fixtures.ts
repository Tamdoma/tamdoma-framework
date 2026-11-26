#!/usr/bin/env bun
// Markerless shallow (C9a5): (a) a consumer made shallow by a depth-1 fetch
// still adopts, because the provenance walk deepens once via unshallow;
// (b) a bogus genesis that the release chain never reaches stops exit 1
// naming the missing history with the tree and marker untouched.

import { existsSync } from "node:fs";
import path from "node:path";

import {
  MARKER,
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  assertOwnedMatchesRelease,
  assertTreeUnchanged,
  cleanupPair,
  git,
  ownedFiles,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

// (a) Shallow consumer deepens automatically and adopts.
{
  const pair = setupPair({
    marker: "none",
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
  });
  const consumerDir = pair.consumerDir;
  const release = pair.releaseSha as string;

  const beforeRed = snapshotInventory(consumerDir);
  const red = runRunner(consumerDir, []);
  if (red.exitCode !== 1) {
    throw new Error("expected red exit 1, got " + String(red.exitCode) + " out=" + red.stdout.slice(0, 500));
  }
  if (!red.stderr.includes("genesis")) {
    throw new Error("red run did not fail on unreachable genesis: " + JSON.stringify(red.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(consumerDir, beforeRed, pair.pre);

  git(consumerDir, ["fetch", "--depth=1", "tamdomasource", "release"]);
  const shallow = git(consumerDir, ["rev-parse", "--is-shallow-repository"]);
  if (shallow !== "true") {
    throw new Error("consumer not shallow after depth-1 fetch: " + shallow);
  }

  const owned = ownedFiles(consumerDir, release, release);
  const before = snapshotInventory(consumerDir);
  const result = runRunnerWithGenesis(consumerDir, [], pair.oldReleaseSha);
  if (result.exitCode !== 0) {
    throw new Error("shallow adoption failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const keep = git(consumerDir, ["show", "HEAD:docs/keep.md"]);
  if (!keep.includes("Changed upstream.")) {
    throw new Error("docs/keep.md not replaced after deepen");
  }
  assertOutsideOwnedUnchanged(before, snapshotInventory(consumerDir), owned);
  assertOwnedMatchesRelease(consumerDir, release, owned);
  assertMarker(consumerDir, release);
  assertCommitDelta(consumerDir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("markerless-shallow-deepen-ok\n");
}

// (b) Bogus genesis: the walk ends at the chain root without reaching it.
{
  const pair = setupPair({
    marker: "none",
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
  });
  const consumerDir = pair.consumerDir;
  const bogus = "0000000000000000000000000000000000000001";

  const before = snapshotInventory(consumerDir);
  const result = runRunnerWithGenesis(consumerDir, [], bogus);
  if (result.exitCode !== 1) {
    throw new Error("expected missing-history exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes(bogus) && !result.stderr.includes("genesis")) {
    throw new Error("failure does not name the missing history: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(consumerDir, before, pair.pre);
  if (existsSync(path.join(consumerDir, MARKER))) {
    throw new Error("marker created on missing-history failure");
  }
  cleanupPair(pair);
  process.stdout.write("markerless-shallow-bogus-ok\n");
}

#!/usr/bin/env bun
// Markerless adoption (C9a1): consumer with no marker that copied the old
// release's files. Production genesis is unreachable in the synthetic chain
// (red run), then the fixture genesis proves provenance and adoption
// completes: matched files replaced, new files installed, marker written,
// issues/ untouched (D4: no retirement without an installed marker).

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

const pair = setupPair({
  marker: "none",
  frameworkUpdate: {
    "docs/keep.md": "# Docs\n\nChanged upstream.\n",
    "docs/new.md": "# New\n\nNew incoming file.\n",
  },
});
const consumerDir = pair.consumerDir;
const release = pair.releaseSha as string;
const owned = ownedFiles(consumerDir, release, release);

// Red: the production runner's fixed genesis is not in this synthetic
// release chain, so the provenance walk ends before reaching it.
const beforeRed = snapshotInventory(consumerDir);
const red = runRunner(consumerDir, []);
if (red.exitCode !== 1) {
  throw new Error("expected red exit 1, got " + String(red.exitCode) + " out=" + red.stdout.slice(0, 500));
}
if (!red.stderr.includes("genesis")) {
  throw new Error("red run did not fail on unreachable genesis: " + JSON.stringify(red.stdout.slice(0, 500)));
}
assertTreeUnchanged(consumerDir, beforeRed, pair.pre);
if (existsSync(path.join(consumerDir, MARKER))) {
  throw new Error("marker exists before adoption");
}

// Green: same adoption through the fixture chain genesis.
const before = snapshotInventory(consumerDir);
const result = runRunnerWithGenesis(consumerDir, [], pair.oldReleaseSha);
if (result.exitCode !== 0) {
  throw new Error("markerless adoption failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
}
const keep = git(consumerDir, ["show", "HEAD:docs/keep.md"]);
if (!keep.includes("Changed upstream.")) {
  throw new Error("docs/keep.md not replaced by the release copy");
}
const added = git(consumerDir, ["show", "HEAD:docs/new.md"]);
if (!added.includes("New incoming file.")) {
  throw new Error("docs/new.md not installed");
}
const note = git(consumerDir, ["show", "HEAD:issues/consumer-note.md"]);
if (!note.includes("Consumer-owned.")) {
  throw new Error("issues/consumer-note.md damaged by adoption");
}
const fwNote = git(consumerDir, ["show", "HEAD:issues/framework-note.md"]);
if (!fwNote.includes("Stripped from the release tree")) {
  throw new Error("issues/framework-note.md retired on adoption");
}
assertOutsideOwnedUnchanged(before, snapshotInventory(consumerDir), owned);
assertOwnedMatchesRelease(consumerDir, release, owned);
assertMarker(consumerDir, release);
assertCommitDelta(consumerDir, pair.pre, 1);
cleanupPair(pair);
process.stdout.write("markerless-adoption-ok\n");

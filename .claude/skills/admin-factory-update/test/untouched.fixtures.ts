#!/usr/bin/env bun
// Unrelated unstaged project edits and consumer files survive byte-identical.

import {
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  assertOwnedMatchesRelease,
  cleanupPair,
  ownedFiles,
  runRunner,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";
import { readFileSync } from "node:fs";
import path from "node:path";

const pair = setupPair({
  frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
  consumerWorkspaces: [{ name: "site", content: "# State\n\nLive work.\n" }],
  ignoredPaths: ["scratch/"],
});
const release = pair.releaseSha as string;
// Unrelated unstaged edits: tracked consumer file outside owned,
// untracked root file, ignored scratch file.
writeFile(pair.consumerDir, "issues/consumer-note.md", "# Consumer note\n\nEdited live.\n");
writeFile(pair.consumerDir, "scratch.txt", "untracked work\n");
writeFile(pair.consumerDir, "scratch/tmp.dat", "ignored work\n");
const before = snapshotInventory(pair.consumerDir);
const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
const result = runRunner(pair.consumerDir, []);
if (result.exitCode !== 0) {
  throw new Error("run failed: exit=" + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
}
const after = snapshotInventory(pair.consumerDir);
assertOutsideOwnedUnchanged(before, after, owned);
assertOwnedMatchesRelease(pair.consumerDir, release, owned);
assertMarker(pair.consumerDir, release);
assertCommitDelta(pair.consumerDir, pair.pre, 1);
const note = readFileSync(path.join(pair.consumerDir, "issues/consumer-note.md"), "utf8");
if (note !== "# Consumer note\n\nEdited live.\n") {
  throw new Error("unstaged consumer edit damaged: " + JSON.stringify(note));
}
const scratch = readFileSync(path.join(pair.consumerDir, "scratch.txt"), "utf8");
if (scratch !== "untracked work\n") {
  throw new Error("untracked file damaged");
}
cleanupPair(pair);
process.stdout.write("untouched-ok\n");

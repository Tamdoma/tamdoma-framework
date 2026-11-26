#!/usr/bin/env bun
// Markerless first-parent (C9a3): a crafted release commit ships blob B at
// shared/fp.md while no main commit ever contains B. The consumer copied B.
// Adoption proves the provenance walk reads first-parent release snapshots,
// not main history: walking main would find only C and refuse.

import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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
  publishRelease,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const NL = String.fromCharCode(10);
const BASE_B = "fp base content\n";
const BLOB_B = "fp first-parent blob B\n";
const BLOB_C = "fp incoming blob C\n";

const pair = setupPair({
  marker: "none",
  publishRelease: false,
  frameworkBase: { "shared/fp.md": BASE_B },
  frameworkUpdate: { "shared/fp.md": BLOB_C },
  consumerExtraFiles: { "shared/fp.md": BLOB_B },
});
const frameworkDir = pair.frameworkDir;
const consumerDir = pair.consumerDir;

// Craft a release commit whose tree carries B: main0's tree with
// shared/fp.md replaced, parents [main0], ref refs/heads/release.
const main0 = pair.oldSha;
const indexDir = mkdtempSync(path.join(tmpdir(), "brief6-fp-index-"));
const idxEnv: NodeJS.ProcessEnv = {
  ...process.env,
  GIT_INDEX_FILE: path.join(indexDir, "index"),
  GIT_AUTHOR_NAME: "Fixture Runner",
  GIT_AUTHOR_EMAIL: "fixtures@example.com",
  GIT_COMMITTER_NAME: "Fixture Runner",
  GIT_COMMITTER_EMAIL: "fixtures@example.com",
};
let craftedRelease = "";
try {
  const bFile = path.join(indexDir, "fp-blob.txt");
  writeFileSync(bFile, BLOB_B, "utf8");
  const blobB = git(frameworkDir, ["hash-object", "-w", bFile]);
  git(frameworkDir, ["read-tree", main0], idxEnv);
  git(frameworkDir, ["rm", "-rq", "--cached", "--ignore-unmatch", "--", "issues"], idxEnv);
  git(frameworkDir, ["update-index", "--add", "--cacheinfo", "100644," + blobB + ",shared/fp.md"], idxEnv);
  const tree = git(frameworkDir, ["write-tree"], idxEnv);
  craftedRelease = git(frameworkDir, ["commit-tree", tree, "-p", main0, "-m", "release: crafted with fp blob B"], idxEnv);
  git(frameworkDir, ["update-ref", "refs/heads/release", craftedRelease]);
} finally {
  rmSync(indexDir, { recursive: true, force: true });
}

// Verify the crafted commit: B at the path, parent main0, and B absent
// from every main commit.
const fpInCrafted = git(frameworkDir, ["show", craftedRelease + ":shared/fp.md"]);
if (fpInCrafted !== BLOB_B.trimEnd()) {
  throw new Error("crafted release lacks B: " + JSON.stringify(fpInCrafted));
}
const craftedParents = git(frameworkDir, ["rev-list", "--parents", "-n", "1", craftedRelease]).split(" ");
if (craftedParents.length !== 2 || craftedParents[1] !== main0) {
  throw new Error("crafted release parents not [main0]: " + craftedParents.join(" "));
}
for (const mainSha of git(frameworkDir, ["rev-list", "main"]).split(NL)) {
  const listed = git(frameworkDir, ["ls-tree", "-r", "--name-only", mainSha, "--", "shared/fp.md"]);
  if (listed === "shared/fp.md") {
    const content = git(frameworkDir, ["show", mainSha + ":shared/fp.md"]);
    if (content === BLOB_B.trimEnd()) {
      throw new Error("blob B found in main commit " + mainSha);
    }
  }
}

// The normal second publish keeps the path with C; its first parent is the
// crafted release so the chain stays first-parent linear.
const release = publishRelease(frameworkDir);
const releaseParents = git(frameworkDir, ["rev-list", "--parents", "-n", "1", release]).split(" ");
if (releaseParents.length < 2 || releaseParents[1] !== craftedRelease) {
  throw new Error("second release first parent is not the crafted release: " + releaseParents.join(" "));
}
const fpInRelease = git(frameworkDir, ["show", release + ":shared/fp.md"]);
if (fpInRelease !== BLOB_C.trimEnd()) {
  throw new Error("release lacks C: " + JSON.stringify(fpInRelease));
}

git(consumerDir, ["fetch", "-q", "tamdomasource"]);
const owned = ownedFiles(consumerDir, release, release);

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

const before = snapshotInventory(consumerDir);
const result = runRunnerWithGenesis(consumerDir, [], craftedRelease);
if (result.exitCode !== 0) {
  throw new Error("markerless adoption failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
}
const adopted = git(consumerDir, ["show", "HEAD:shared/fp.md"]);
if (adopted !== BLOB_C.trimEnd()) {
  throw new Error("shared/fp.md not replaced by C: " + JSON.stringify(adopted));
}
assertOutsideOwnedUnchanged(before, snapshotInventory(consumerDir), owned);
assertOwnedMatchesRelease(consumerDir, release, owned);
assertMarker(consumerDir, release);
assertCommitDelta(consumerDir, pair.pre, 1);
cleanupPair(pair);
process.stdout.write("markerless-first-parent-ok\n");

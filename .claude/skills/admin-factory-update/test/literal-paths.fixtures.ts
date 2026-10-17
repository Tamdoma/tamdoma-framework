#!/usr/bin/env bun
// Literal pathspecs: incoming ships glob-magic names fw[1].txt and a*.md;
// tracked consumer files fw1.txt and ab.md that a wildcard pathspec would
// match stay byte-identical after the update.

import {
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  cleanupPair,
  git,
  ownedFiles,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";
import { readFileSync } from "node:fs";
import path from "node:path";

const NL = String.fromCharCode(10);
const MAGIC: Record<string, string> = {
  "fw[1].txt": "magic fw file" + NL,
  "a*.md": "# magic glob name" + NL,
};
const CONSUMER: Record<string, string> = {
  "fw1.txt": "consumer fw1" + NL,
  "ab.md": "# consumer ab" + NL,
};

const pair = setupPair({
  frameworkUpdate: MAGIC,
  consumerExtraFiles: CONSUMER,
});
const release = pair.releaseSha as string;
const before = snapshotInventory(pair.consumerDir);
const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
const result = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha);
if (result.exitCode !== 0) {
  throw new Error("run failed: exit=" + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
}
const after = snapshotInventory(pair.consumerDir);
for (const rel of Object.keys(MAGIC)) {
  const got = readFileSync(path.join(pair.consumerDir, rel), "utf8");
  if (got !== MAGIC[rel]) {
    throw new Error("incoming magic file wrong: " + rel + " -> " + JSON.stringify(got));
  }
}
for (const rel of Object.keys(CONSUMER)) {
  const got = readFileSync(path.join(pair.consumerDir, rel), "utf8");
  if (got !== CONSUMER[rel]) {
    throw new Error("consumer file changed: " + rel + " -> " + JSON.stringify(got));
  }
  if (owned.includes(rel)) {
    throw new Error("consumer path entered owned set: " + rel);
  }
}
const tracked = git(pair.consumerDir, ["ls-files"]);
for (const rel of Object.keys(MAGIC)) {
  if (!tracked.split(NL).includes(rel)) {
    throw new Error("magic path not tracked after update: " + rel);
  }
}
assertOutsideOwnedUnchanged(before, after, owned);
assertMarker(pair.consumerDir, release);
assertCommitDelta(pair.consumerDir, pair.pre, 1);
cleanupPair(pair);
process.stdout.write("literal-paths-ok" + NL);

#!/usr/bin/env bun
// Markerless exec bit (C9b2): the consumer commits a shipped path with the
// executable bit flipped. The shipped tuple is path plus mode plus blob, so
// the 100755 entry matches no shipped tuple and adoption refuses
// unmatched-overlap; tree, index, and no-marker state stay unchanged.

import { chmodSync, existsSync } from "node:fs";
import path from "node:path";

import {
  MARKER,
  assertTreeUnchanged,
  cleanupPair,
  commitAll,
  git,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const REL: string = "shared/run.sh";
const V1: string = "#!/bin/sh\necho v1\n";
const V2: string = "#!/bin/sh\necho v2\n";

const pair = setupPair({
  marker: "none",
  frameworkBase: { [REL]: V1 },
  frameworkUpdate: { [REL]: V2 },
});
const consumerDir = pair.consumerDir;
writeFile(consumerDir, REL, V1);
chmodSync(path.join(consumerDir, REL), 0o755);
commitAll(consumerDir, "consumer flips exec bit");
const consumerHead = git(consumerDir, ["rev-parse", "HEAD"]);
const mode = git(consumerDir, ["ls-files", "-s", "--", REL]);
if (!mode.startsWith("100755 ")) {
  throw new Error("execbit setup wrong: index mode is " + JSON.stringify(mode));
}

const beforeRed = snapshotInventory(consumerDir);
const red = runRunner(consumerDir, []);
if (red.exitCode !== 1) {
  throw new Error("expected red exit 1, got " + String(red.exitCode) + " out=" + red.stdout.slice(0, 500));
}
if (!red.stderr.includes("genesis")) {
  throw new Error("red run did not fail on unreachable genesis: " + JSON.stringify(red.stdout.slice(0, 500)));
}
assertTreeUnchanged(consumerDir, beforeRed, consumerHead);
process.stdout.write("red exit=1: " + red.stderr.split(NL)[0] + "\n");

const before = snapshotInventory(consumerDir);
const result = runRunnerWithGenesis(consumerDir, [], pair.oldReleaseSha);
if (result.exitCode !== 1) {
  throw new Error("expected refusal exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
}
if (!result.stderr.includes(REL) || !result.stderr.includes("unmatched-overlap")) {
  throw new Error("refusal missing path or reason: " + JSON.stringify(result.stdout.slice(0, 500)));
}
assertTreeUnchanged(consumerDir, before, consumerHead);
process.stdout.write("refusal exit=1: " + result.stderr.split(NL)[0] + "\n");
if (existsSync(path.join(consumerDir, MARKER))) {
  throw new Error("marker created on refusal");
}
cleanupPair(pair);
process.stdout.write("markerless-execbit-ok\n");

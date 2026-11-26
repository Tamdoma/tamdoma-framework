#!/usr/bin/env bun
// Markerless main-only (C9a4): the consumer holds v3 at shared/v.md and the
// same v3 bytes exist on framework main, but v3 was never in a published
// release. The incoming release carries v2. Provenance walks release
// history only, so v3 does not match and adoption refuses unmatched-overlap
// with tree, index, and marker state untouched.

import { existsSync } from "node:fs";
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

const V1 = "shared v1\n";
const V2 = "shared v2 incoming\n";
const V3 = "shared v3 unpublished\n";

const pair = setupPair({
  marker: "none",
  frameworkBase: { "shared/v.md": V1 },
  frameworkUpdate: { "shared/v.md": V2 },
});
const frameworkDir = pair.frameworkDir;
const consumerDir = pair.consumerDir;

// v3 committed on framework main without publishing, and the identical v3
// bytes committed in the consumer.
writeFile(frameworkDir, "shared/v.md", V3);
commitAll(frameworkDir, "framework unpublished v3");
writeFile(consumerDir, "shared/v.md", V3);
commitAll(consumerDir, "consumer v3 copy");
const consumerHead = git(consumerDir, ["rev-parse", "HEAD"]);
git(consumerDir, ["fetch", "-q", "tamdomasource"]);

const beforeRed = snapshotInventory(consumerDir);
const red = runRunner(consumerDir, []);
if (red.exitCode !== 1) {
  throw new Error("expected red exit 1, got " + String(red.exitCode) + " out=" + red.stdout.slice(0, 500));
}
if (!red.stderr.includes("genesis")) {
  throw new Error("red run did not fail on unreachable genesis: " + JSON.stringify(red.stdout.slice(0, 500)));
}
assertTreeUnchanged(consumerDir, beforeRed, consumerHead);

// Green genesis still refuses: v3 exists only in main history, never in a
// published release, so it cannot match the shipped-tuple set.
const before = snapshotInventory(consumerDir);
const result = runRunnerWithGenesis(consumerDir, [], pair.oldReleaseSha);
if (result.exitCode !== 1) {
  throw new Error("expected refusal exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
}
if (!result.stderr.includes("shared/v.md") || !result.stderr.includes("unmatched-overlap")) {
  throw new Error("refusal missing path or reason: " + JSON.stringify(result.stdout.slice(0, 500)));
}
assertTreeUnchanged(consumerDir, before, consumerHead);
if (existsSync(path.join(consumerDir, MARKER))) {
  throw new Error("marker created on refusal");
}
const stillV3 = git(consumerDir, ["show", "HEAD:shared/v.md"]);
if (stillV3 !== V3.trimEnd()) {
  throw new Error("shared/v.md changed: " + JSON.stringify(stillV3));
}
cleanupPair(pair);
process.stdout.write("markerless-main-only-ok\n");

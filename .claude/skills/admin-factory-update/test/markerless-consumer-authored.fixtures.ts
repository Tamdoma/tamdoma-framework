#!/usr/bin/env bun
// Markerless consumer-authored (C9b3): the incoming release adds
// shared/new.md for the first time while the consumer already committed its
// own never-shipped bytes there. The committed tuple matches no shipped
// tuple, so adoption refuses unmatched-overlap and --overwrite cannot clear
// a refusal; tree and no-marker state stay unchanged.

import { existsSync } from "node:fs";
import path from "node:path";

import {
  MARKER,
  assertTreeUnchanged,
  cleanupPair,
  git,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const REL: string = "shared/new.md";
const CONSUMER_BYTES: string = "consumer-authored content, never shipped\n";
const INCOMING_BYTES: string = "incoming shipped content\n";

const pair = setupPair({
  marker: "none",
  frameworkUpdate: { [REL]: INCOMING_BYTES },
  consumerExtraFiles: { [REL]: CONSUMER_BYTES },
});
const consumerDir = pair.consumerDir;

const beforeRed = snapshotInventory(consumerDir);
const red = runRunner(consumerDir, []);
if (red.exitCode !== 1) {
  throw new Error("expected red exit 1, got " + String(red.exitCode) + " out=" + red.stdout.slice(0, 500));
}
if (!red.stderr.includes("genesis")) {
  throw new Error("red run did not fail on unreachable genesis: " + JSON.stringify(red.stdout.slice(0, 500)));
}
assertTreeUnchanged(consumerDir, beforeRed, pair.pre);
process.stdout.write("red exit=1: " + red.stdout.split(NL)[0] + "\n");

const before = snapshotInventory(consumerDir);
const refused = runRunnerWithGenesis(consumerDir, [], pair.oldReleaseSha);
if (refused.exitCode !== 1) {
  throw new Error("expected refusal exit 1, got " + String(refused.exitCode) + " out=" + refused.stdout.slice(0, 500));
}
if (!refused.stderr.includes(REL) || !refused.stderr.includes("unmatched-overlap")) {
  throw new Error("refusal missing path or reason: " + JSON.stringify(refused.stdout.slice(0, 500)));
}
const overwritten = runRunnerWithGenesis(consumerDir, ["--overwrite"], pair.oldReleaseSha);
if (overwritten.exitCode !== 1) {
  throw new Error("expected --overwrite refusal exit 1, got " + String(overwritten.exitCode) + " out=" + overwritten.stdout.slice(0, 500));
}
if (!overwritten.stderr.includes(REL) || !overwritten.stderr.includes("unmatched-overlap")) {
  throw new Error("--overwrite refusal missing path or reason: " + JSON.stringify(overwritten.stdout.slice(0, 500)));
}
assertTreeUnchanged(consumerDir, before, pair.pre);
process.stdout.write("refusal exit=1: " + refused.stdout.split(NL)[0] + "\n");
process.stdout.write("overwrite exit=1: " + overwritten.stdout.split(NL)[0] + "\n");
if (existsSync(path.join(consumerDir, MARKER))) {
  throw new Error("marker created on refusal");
}
const still = git(consumerDir, ["show", "HEAD:" + REL]);
if (still !== CONSUMER_BYTES.trimEnd()) {
  throw new Error("consumer bytes changed: " + JSON.stringify(still));
}
cleanupPair(pair);
process.stdout.write("markerless-consumer-authored-ok\n");

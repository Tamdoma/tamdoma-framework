#!/usr/bin/env bun
// Shared .gitignore block policy (A1-A2): adoption onto an unmarked file
// (marker-backed and markerless runs), marked block replace, in-block
// consumer edit stop + --overwrite, and marker refusals.

import { readFileSync } from "node:fs";
import path from "node:path";

import {
  SEED_LINE,
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  git,
  gitTry,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const BEGIN: string = "# >>> tamdoma-framework >>>";
const END: string = "# <<< tamdoma-framework <<<";
const marked = (inner: string): string => BEGIN + NL + inner + END + NL;

// Case A: marker-backed update adopts a consumer .gitignore that has no
// markers (installed release shipped it unmarked). The incoming block goes
// on top, consumer lines stay byte-identical below it.
{
  const oldIgnore: string = ".spec/" + NL + "node_modules/" + NL;
  const incoming: string = marked("node_modules/" + NL + "dist/" + NL);
  const consumer: string = ".spec/" + NL + "node_modules/" + NL + ".env.secret" + NL;
  const pair = setupPair({
    frameworkBase: { ".gitignore": oldIgnore },
    frameworkUpdate: { ".gitignore": incoming },
    consumerExtraFiles: { ".gitignore": consumer },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const result = runRunner(dir, []);
  if (result.exitCode !== 0) {
    throw new Error("adoption run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const want: string = BEGIN + NL + "node_modules/" + NL + "dist/" + NL + END + NL + consumer;
  const got: string = readFileSync(path.join(dir, ".gitignore"), "utf8");
  if (got !== want) {
    throw new Error("adoption result mismatch: " + JSON.stringify(got));
  }
  const ignored = gitTry(dir, ["check-ignore", ".env.secret"]);
  if (!ignored.ok) {
    throw new Error("check-ignore .env.secret failed after adoption");
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("gitignore-adoption-ok\n");
}

// Case B: markerless adoption. The consumer has no marker; its .gitignore
// is the old release text plus consumer lines. The genesis walk still
// adopts: block on top, consumer lines below.
{
  const incoming: string = marked("node_modules/" + NL + "dist/" + NL);
  const consumer: string = ".spec/" + NL + "node_modules/" + NL + ".env.secret" + NL;
  const pair = setupPair({
    marker: "none",
    frameworkUpdate: { ".gitignore": incoming },
    consumerExtraFiles: { ".gitignore": consumer },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
  if (result.exitCode !== 0) {
    throw new Error("markerless adoption failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const want: string = BEGIN + NL + "node_modules/" + NL + "dist/" + NL + END + NL + consumer;
  const got: string = readFileSync(path.join(dir, ".gitignore"), "utf8");
  if (got !== want) {
    throw new Error("markerless adoption result mismatch: " + JSON.stringify(got));
  }
  const ignored = gitTry(dir, ["check-ignore", ".env.secret"]);
  if (!ignored.ok) {
    throw new Error("markerless check-ignore .env.secret failed");
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("gitignore-markerless-adoption-ok\n");
}

// Case C: marked block replace. Consumer kept the installed block and
// appended lines below it; a release block change replaces the block only.
{
  const installedMarked: string = marked(".spec/" + NL + "node_modules/" + NL);
  const incoming: string = marked("node_modules/" + NL + "dist/" + NL);
  const consumer: string = installedMarked + "consumer-rule" + NL;
  const pair = setupPair({
    frameworkUpdate: { ".gitignore": incoming },
    consumerExtraFiles: { ".gitignore": consumer },
  });
  const dir: string = pair.consumerDir;
  const result = runRunner(dir, []);
  if (result.exitCode !== 0) {
    throw new Error("block replace failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const want: string = BEGIN + NL + "node_modules/" + NL + "dist/" + NL + END + NL + "consumer-rule" + NL;
  const got: string = readFileSync(path.join(dir, ".gitignore"), "utf8");
  if (got !== want) {
    throw new Error("block replace mismatch: " + JSON.stringify(got));
  }
  assertMarker(dir, pair.releaseSha as string);
  cleanupPair(pair);
  process.stdout.write("gitignore-block-replace-ok\n");
}

// Case D: consumer edited inside the block. The run stops exit 2 listing
// .gitignore; --overwrite replaces the block only and records the path.
{
  const incoming: string = marked("node_modules/" + NL + "dist/" + NL);
  const consumer: string = BEGIN + NL + "consumer-inside" + NL + END + NL + "consumer-rule" + NL;
  const pair = setupPair({
    frameworkUpdate: { ".gitignore": incoming },
    consumerExtraFiles: { ".gitignore": consumer },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const stopped = runRunner(dir, []);
  if (stopped.exitCode !== 2) {
    throw new Error("in-block edit: expected exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500));
  }
  if (!stopped.stderr.includes(".gitignore") || !stopped.stderr.includes(SEED_LINE)) {
    throw new Error("in-block stop missing path or seed line: " + JSON.stringify(stopped.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  const done = runRunner(dir, ["--overwrite"]);
  if (done.exitCode !== 0) {
    throw new Error("in-block overwrite failed: exit=" + String(done.exitCode) + " err=" + done.stderr.slice(0, 500));
  }
  const want: string = BEGIN + NL + "node_modules/" + NL + "dist/" + NL + END + NL + "consumer-rule" + NL;
  const got: string = readFileSync(path.join(dir, ".gitignore"), "utf8");
  if (got !== want) {
    throw new Error("overwrite result mismatch: " + JSON.stringify(got));
  }
  const body = git(dir, ["log", "-1", "--format=%B"]);
  if (!body.includes(".gitignore")) {
    throw new Error("commit body missing overwritten path: " + JSON.stringify(body.slice(0, 300)));
  }
  cleanupPair(pair);
  process.stdout.write("gitignore-block-edit-ok\n");
}

// Case E: incoming .gitignore with a single marker is malformed, exit 1,
// tree/index/marker unchanged.
{
  const pair = setupPair({
    frameworkUpdate: { ".gitignore": BEGIN + NL + "orphan" + NL },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const result = runRunner(dir, []);
  if (result.exitCode !== 1) {
    throw new Error("single-marker incoming: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes(".gitignore")) {
    throw new Error("single-marker incoming did not name .gitignore: " + JSON.stringify(result.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  cleanupPair(pair);
  process.stdout.write("gitignore-single-marker-ok\n");
}

// Case F: consumer .gitignore with doubled begin marker is malformed,
// exit 1 naming the file, tree/index/marker unchanged.
{
  const consumer: string = BEGIN + NL + "a" + NL + BEGIN + NL + "b" + NL + END + NL;
  const pair = setupPair({
    frameworkUpdate: { ".gitignore": marked("node_modules/" + NL) },
    consumerExtraFiles: { ".gitignore": consumer },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const result = runRunner(dir, []);
  if (result.exitCode !== 1) {
    throw new Error("malformed HEAD: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes(".gitignore")) {
    throw new Error("malformed HEAD did not name .gitignore: " + JSON.stringify(result.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  cleanupPair(pair);
  process.stdout.write("gitignore-malformed-head-ok\n");
}

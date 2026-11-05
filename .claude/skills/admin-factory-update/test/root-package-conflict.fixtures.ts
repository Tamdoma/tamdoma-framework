#!/usr/bin/env bun
// package.json key conflicts (A7): both-changed script stops exit 2 and
// --overwrite takes incoming recording the key; a name the release newly
// claims from the consumer refuses exit 1 with and without --overwrite.

import { readFileSync } from "node:fs";
import path from "node:path";

import {
  OWNED_NAME,
  SCRIPT_ROUTES,
  SEED_LINE,
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  git,
  runRunner,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);

const manifestText = (extra: Record<string, unknown>): string =>
  JSON.stringify({ name: "fixture-framework", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, ...extra }, null, 2) + NL;

const readPkg = (dir: string): Record<string, unknown> => JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")) as Record<string, unknown>;

// Case A: script build changed on both sides. Stop lists the key; the
// --overwrite run takes the incoming value and records it in the body.
{
  const installed: string = manifestText({ scripts: { build: "echo old" } });
  const incoming: string = manifestText({ scripts: { build: "echo new" } });
  const consumer: string = manifestText({ name: "consumer-app", scripts: { build: "echo consumer" } });
  const pair = setupPair({
    frameworkBase: { "package.json": installed },
    frameworkUpdate: { "package.json": incoming },
    consumerExtraFiles: { "package.json": consumer },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const stopped = runRunner(dir, []);
  if (stopped.exitCode !== 2) {
    throw new Error("both-changed: expected exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500));
  }
  if (!stopped.stdout.includes("package.json scripts.build") || !stopped.stdout.includes(SEED_LINE)) {
    throw new Error("both-changed stop missing key or seed line: " + JSON.stringify(stopped.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  const done = runRunner(dir, ["--overwrite"]);
  if (done.exitCode !== 0) {
    throw new Error("both-changed overwrite failed: exit=" + String(done.exitCode) + " err=" + done.stderr.slice(0, 500));
  }
  const scripts = (readPkg(dir).scripts ?? {}) as Record<string, string>;
  if (scripts.build !== "echo new") {
    throw new Error("overwrite did not take incoming script: " + JSON.stringify(scripts));
  }
  const body: string = git(dir, ["log", "-1", "--format=%B"]);
  if (!body.includes("package.json scripts.build")) {
    throw new Error("commit body missing overwritten key: " + JSON.stringify(body.slice(0, 300)));
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("package-both-changed-ok" + NL);
}

// Case B: the consumer already used a script name the release newly
// claims. Exit 1 with and without --overwrite; the consumer value stays.
{
  const installed: string = manifestText({ scripts: { build: "echo old" } });
  const incoming: string = manifestText({ scripts: { build: "echo old", lint: "fw-lint" } });
  const consumer: string = manifestText({ name: "consumer-app", scripts: { build: "echo old", lint: "consumer-lint" } });
  const pair = setupPair({
    frameworkBase: { "package.json": installed },
    frameworkUpdate: { "package.json": incoming },
    consumerExtraFiles: { "package.json": consumer },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const plain = runRunner(dir, []);
  if (plain.exitCode !== 1) {
    throw new Error("newly claimed: expected exit 1, got " + String(plain.exitCode) + " out=" + plain.stdout.slice(0, 500));
  }
  if (!plain.stdout.includes("scripts.lint")) {
    throw new Error("newly claimed refusal did not name the key: " + JSON.stringify(plain.stdout.slice(0, 500)));
  }
  const claimLine: string | undefined = plain.stdout.split(NL).filter((l) => l.startsWith("refusal:"))[0];
  if (claimLine === undefined || !claimLine.startsWith("refusal: package.json scripts.lint ") || !claimLine.includes(OWNED_NAME) || !claimLine.includes(SCRIPT_ROUTES)) {
    throw new Error("newly claimed refusal missing key, ownership or routes: " + JSON.stringify(claimLine));
  }
  const forced = runRunner(dir, ["--overwrite"]);
  if (forced.exitCode !== 1) {
    throw new Error("newly claimed --overwrite: expected exit 1, got " + String(forced.exitCode) + " out=" + forced.stdout.slice(0, 500));
  }
  const scripts = (readPkg(dir).scripts ?? {}) as Record<string, string>;
  if (scripts.lint !== "consumer-lint") {
    throw new Error("consumer script value changed after refusal: " + JSON.stringify(scripts));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  assertMarker(dir, pair.oldReleaseSha);
  cleanupPair(pair);
  process.stdout.write("package-newly-claimed-ok" + NL);
}

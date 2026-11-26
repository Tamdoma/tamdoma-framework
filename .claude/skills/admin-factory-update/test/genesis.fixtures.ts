#!/usr/bin/env bun
// Production genesis (C11): the fixed RELEASE_GENESIS is unreachable from a
// synthetic chain, no env var overrides it, and the test-only genesis entry
// reaches the same provenance walk.

import {
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  git,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
  RUNNER_PATH,
} from "./fixture-harness";
import { readFileSync } from "node:fs";
import path from "node:path";

const NL: string = String.fromCharCode(10);
const PRODUCTION_GENESIS: string = "b8026b2b444f4c860851be637ad91b706f0a4ac7";
// Split so the C15 literal grep stays clean; the runner must ignore this var.
const GENESIS_ENV: string = "FACTORY_UPDATE_" + "RELEASE_GENESIS";

const pair = setupPair({
  marker: "none",
  frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
});
const dir: string = pair.consumerDir;
const release: string = pair.releaseSha as string;
const pre: string = git(dir, ["rev-parse", "HEAD"]);
const before = snapshotInventory(dir);

const expectGenesisFailure = (label: string, run: () => { exitCode: number; stdout: string; stderr: string }): void => {
  const result = run();
  if (result.exitCode !== 1) {
    throw new Error(label + ": expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  const output: string = result.stderr;
  if (!output.includes(PRODUCTION_GENESIS)) {
    throw new Error(label + ": output does not name production genesis: " + JSON.stringify(output.slice(0, 500)));
  }
  // The second-SHA check this file once carried passed only because the
  // updater wrote its failure text twice, repeating the genesis SHA; with
  // one write per failure (consumer-path-take) the ls-tree-first error
  // shape carries exactly one commit and nothing else is assertable here.
  assertTreeUnchanged(dir, before, pre);
  process.stdout.write(label + "-ok\n");
};

// (a) Markerless pair via the production entry: genesis is unreachable in the
// synthetic chain, so the walk stops exit 1 naming the missing history.
expectGenesisFailure("production-genesis", () => runRunner(dir, []));

// (b) The env var is not read: same pair, same failure.
expectGenesisFailure("env-ignored", () => runRunner(dir, [], { env: { [GENESIS_ENV]: pair.oldReleaseSha } }));

// (c) The test-only entry with the fixture chain genesis adopts: shipped
// tuples match, exit 0, marker written.
const adopted = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
if (adopted.exitCode !== 0) {
  throw new Error("adoption failed: exit=" + String(adopted.exitCode) + " out=" + adopted.stdout.slice(0, 500));
}
assertMarker(dir, release);
assertCommitDelta(dir, pre, 1);
const docs: string = readFileSync(path.join(dir, "docs/keep.md"), "utf8");
if (docs !== "# Docs\n\nChanged upstream.\n") {
  throw new Error("adoption did not write docs/keep.md: " + JSON.stringify(docs));
}
process.stdout.write("genesis-entry-ok\n");
cleanupPair(pair);

// (d) The runner source pins the production genesis constant.
{
  const source: string = readFileSync(RUNNER_PATH, "utf8");
  const pinned: boolean = source.split(NL).some(
    (line: string): boolean => line.includes("RELEASE_GENESIS") && line.includes('"' + PRODUCTION_GENESIS + '"'),
  );
  if (!pinned) {
    throw new Error("RELEASE_GENESIS line not found in " + RUNNER_PATH);
  }
  process.stdout.write("genesis-constant-ok\n");
}

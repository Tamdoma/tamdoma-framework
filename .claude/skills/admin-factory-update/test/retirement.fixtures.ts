#!/usr/bin/env bun
// Retired files under file-level ownership: untouched retired file removed
// while a consumer sibling in the same directory survives; consumer-changed
// retired file stops exit 2 and --overwrite removes it, listing it in the
// commit body; consumer-deleted retired file is no operation and no edit.

import {
  SEED_LINE,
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
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const NL = String.fromCharCode(10);

// A: retired file removed, consumer sibling in the same directory survives.
{
  const pair = setupPair({
    frameworkBase: { "ret/old.md": "# Old" + NL },
    frameworkUpdate: { "ret/old.md": null },
    consumerExtraFiles: { "ret/mine.md": "# Mine" + NL + "Consumer file beside retired path." + NL },
  });
  const release = pair.releaseSha as string;
  const before = snapshotInventory(pair.consumerDir);
  const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
  if (!owned.includes("ret/old.md")) {
    throw new Error("ret/old.md not in owned: " + owned.join(","));
  }
  if (owned.includes("ret/mine.md")) {
    throw new Error("consumer sibling entered owned set");
  }
  const result = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha);
  if (result.exitCode !== 0) {
    throw new Error("retired run failed: exit=" + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
  }
  if (existsSync(path.join(pair.consumerDir, "ret/old.md"))) {
    throw new Error("retired file still present");
  }
  const mine = readFileSync(path.join(pair.consumerDir, "ret/mine.md"), "utf8");
  if (mine !== "# Mine" + NL + "Consumer file beside retired path." + NL) {
    throw new Error("consumer sibling damaged: " + JSON.stringify(mine));
  }
  assertOutsideOwnedUnchanged(before, snapshotInventory(pair.consumerDir), owned);
  assertOwnedMatchesRelease(pair.consumerDir, release, owned);
  assertMarker(pair.consumerDir, release);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("retired-removed-ok" + NL);
}

// B: consumer-changed retired file stops exit 2; --overwrite removes it and
// the commit body lists it.
{
  const pair = setupPair({
    frameworkBase: { "ret/old.md": "# Old" + NL },
    frameworkUpdate: { "ret/old.md": null },
    consumerExtraFiles: { "ret/old.md": "# Old" + NL + "Consumer edit." + NL },
  });
  const release = pair.releaseSha as string;
  const before = snapshotInventory(pair.consumerDir);
  const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
  const stopped = runRunner(pair.consumerDir, []);
  if (stopped.exitCode !== 2) {
    throw new Error("expected stop exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500));
  }
  if (!stopped.stderr.includes("ret/old.md") || !stopped.stderr.includes(SEED_LINE)) {
    throw new Error("stop output missing path or seed line: " + JSON.stringify(stopped.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  const done = runRunner(pair.consumerDir, ["--overwrite"]);
  if (done.exitCode !== 0) {
    throw new Error("overwrite run failed: exit=" + String(done.exitCode) + " err=" + done.stderr.slice(0, 500));
  }
  if (existsSync(path.join(pair.consumerDir, "ret/old.md"))) {
    throw new Error("retired file still present after --overwrite");
  }
  const body = git(pair.consumerDir, ["log", "-1", "--format=%B"]);
  if (!body.includes("ret/old.md")) {
    throw new Error("commit body missing edit list: " + JSON.stringify(body.slice(0, 300)));
  }
  assertOutsideOwnedUnchanged(before, snapshotInventory(pair.consumerDir), owned);
  assertOwnedMatchesRelease(pair.consumerDir, release, owned);
  assertMarker(pair.consumerDir, release);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("retired-overwritten-ok" + NL);
}

// C: consumer already deleted the retired file; update exits 0 and --check
// on an identical pair never names the path.
{
  const OPTS = {
    frameworkBase: { "ret/old.md": "# Old" + NL },
    frameworkUpdate: { "ret/old.md": null },
    consumerExtraFiles: { "ret/old.md": null },
  };
  const pair = setupPair(OPTS);
  const release = pair.releaseSha as string;
  const before = snapshotInventory(pair.consumerDir);
  const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
  if (owned.includes("ret/old.md")) {
    throw new Error("absent-everywhere path entered owned set");
  }
  const result = runRunner(pair.consumerDir, []);
  if (result.exitCode !== 0) {
    throw new Error("run failed: exit=" + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
  }
  if (existsSync(path.join(pair.consumerDir, "ret/old.md"))) {
    throw new Error("retired file reappeared");
  }
  assertOutsideOwnedUnchanged(before, snapshotInventory(pair.consumerDir), owned);
  assertOwnedMatchesRelease(pair.consumerDir, release, owned);
  assertMarker(pair.consumerDir, release);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  cleanupPair(pair);
  const checkPair = setupPair(OPTS);
  const check = runRunner(checkPair.consumerDir, ["--check"]);
  if (check.exitCode !== 0) {
    throw new Error("check failed: exit=" + String(check.exitCode) + " err=" + check.stderr.slice(0, 500));
  }
  if (check.stdout.includes("ret/old.md")) {
    throw new Error("check output names absent path: " + JSON.stringify(check.stdout));
  }
  cleanupPair(checkPair);
  process.stdout.write("retired-deleted-ok" + NL);
}

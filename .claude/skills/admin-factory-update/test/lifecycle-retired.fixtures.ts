#!/usr/bin/env bun
// Retired paths: removed, already-deleted-in-HEAD, nested deletion.

import {
  SEED_LINE,
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  assertOwnedMatchesRelease,
  assertTreeUnchanged,
  cleanupPair,
  git,
  ownedTops,
  runRunner,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";
import { existsSync } from "node:fs";
import path from "node:path";

// A: retired top-level path is removed.
{
  const pair = setupPair({
    frameworkBase: { "legacy/old.md": "# Legacy\n" },
    frameworkUpdate: { "legacy/old.md": null },
  });
  const release = pair.releaseSha as string;
  const before = snapshotInventory(pair.consumerDir);
  const owned = ownedTops(pair.consumerDir, pair.oldReleaseSha, release);
  if (!owned.includes("legacy")) {
    throw new Error("legacy not in owned: " + owned.join(","));
  }
  const result = runRunner(pair.consumerDir, []);
  if (result.exitCode !== 0) {
    throw new Error("retired run failed: exit=" + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
  }
  if (existsSync(path.join(pair.consumerDir, "legacy/old.md"))) {
    throw new Error("retired file still present");
  }
  assertOutsideOwnedUnchanged(before, snapshotInventory(pair.consumerDir), owned);
  assertOwnedMatchesRelease(pair.consumerDir, release, owned);
  assertMarker(pair.consumerDir, release);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("retired-removed-ok\n");
}

// B: retired path already deleted in HEAD is skipped and listed as a local edit.
{
  const pair = setupPair({
    frameworkBase: { "legacy/old.md": "# Legacy\n" },
    frameworkUpdate: { "legacy/old.md": null },
    consumerExtraFiles: { "legacy/old.md": null },
  });
  const release = pair.releaseSha as string;
  const before = snapshotInventory(pair.consumerDir);
  const owned = ownedTops(pair.consumerDir, pair.oldReleaseSha, release);
  const stopped = runRunner(pair.consumerDir, []);
  if (stopped.exitCode !== 2) {
    throw new Error("expected stop exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500));
  }
  if (!stopped.stdout.includes("legacy/old.md") || !stopped.stdout.includes(SEED_LINE)) {
    throw new Error("stop output missing path or seed line: " + JSON.stringify(stopped.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  const done = runRunner(pair.consumerDir, ["--overwrite"]);
  if (done.exitCode !== 0) {
    throw new Error("overwrite run failed: exit=" + String(done.exitCode) + " err=" + done.stderr.slice(0, 500));
  }
  const body = git(pair.consumerDir, ["log", "-1", "--format=%B"]);
  if (!body.includes("legacy/old.md")) {
    throw new Error("commit body missing edit list: " + JSON.stringify(body.slice(0, 300)));
  }
  assertOutsideOwnedUnchanged(before, snapshotInventory(pair.consumerDir), owned);
  assertOwnedMatchesRelease(pair.consumerDir, release, owned);
  assertMarker(pair.consumerDir, release);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("retired-deleted-ok\n");
}

// C: upstream-deleted file inside .claude is removed.
{
  const pair = setupPair({
    frameworkBase: { ".claude/extra.md": "# Extra\n" },
    frameworkUpdate: { ".claude/extra.md": null },
  });
  const release = pair.releaseSha as string;
  const before = snapshotInventory(pair.consumerDir);
  const owned = ownedTops(pair.consumerDir, pair.oldReleaseSha, release);
  const result = runRunner(pair.consumerDir, []);
  if (result.exitCode !== 0) {
    throw new Error("nested delete run failed: exit=" + String(result.exitCode));
  }
  if (existsSync(path.join(pair.consumerDir, ".claude/extra.md"))) {
    throw new Error("nested retired file still present");
  }
  assertOutsideOwnedUnchanged(before, snapshotInventory(pair.consumerDir), owned);
  assertOwnedMatchesRelease(pair.consumerDir, release, owned);
  assertMarker(pair.consumerDir, release);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("nested-deleted-ok\n");
}

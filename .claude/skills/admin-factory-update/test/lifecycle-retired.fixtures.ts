#!/usr/bin/env bun
// Retired paths: removed, already-deleted-in-HEAD, nested deletion.

import {
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  assertOwnedMatchesRelease,
  cleanupPair,
  ownedFiles,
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
  const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
  if (!owned.includes("legacy/old.md")) {
    throw new Error("legacy/old.md not in owned: " + owned.join(","));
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

// B: retired path already deleted in HEAD is nothing (absent HEAD, absent
// incoming): the run completes exit 0 and only the marker commit lands.
{
  const pair = setupPair({
    frameworkBase: { "legacy/old.md": "# Legacy\n" },
    frameworkUpdate: { "legacy/old.md": null },
    consumerExtraFiles: { "legacy/old.md": null },
  });
  const release = pair.releaseSha as string;
  const before = snapshotInventory(pair.consumerDir);
  const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
  if (owned.includes("legacy/old.md")) {
    throw new Error("consumer-deleted path wrongly owned: " + owned.join(","));
  }
  const done = runRunner(pair.consumerDir, []);
  if (done.exitCode !== 0) {
    throw new Error("retired-deleted run failed: exit=" + String(done.exitCode) + " out=" + done.stdout.slice(0, 500) + " err=" + done.stderr.slice(0, 500));
  }
  if (existsSync(path.join(pair.consumerDir, "legacy/old.md"))) {
    throw new Error("retired file unexpectedly restored");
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
  const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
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

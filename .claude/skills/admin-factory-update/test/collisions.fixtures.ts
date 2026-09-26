#!/usr/bin/env bun
// Collisions refuse with exit 1; prefix siblings do not collide.

import {
  assertCommitDelta,
  assertMarker,
  assertOwnedMatchesRelease,
  assertTreeUnchanged,
  cleanupPair,
  ownedFiles,
  runRunner,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";
import { readFileSync } from "node:fs";
import path from "node:path";

const expectCollision = (label: string, consumerDir: string, beforeHead: string): void => {
  const before = snapshotInventory(consumerDir);
  const result = runRunner(consumerDir, []);
  if (result.exitCode !== 1) {
    throw new Error(label + ": expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  assertTreeUnchanged(consumerDir, before, beforeHead);
  process.stdout.write(label + "-ok\n");
};

// Untracked file where an incoming file lands.
{
  const pair = setupPair({ frameworkUpdate: { "docs/new.md": "# New\n" } });
  writeFile(pair.consumerDir, "docs/new.md", "# Mine\n");
  expectCollision("untracked-file", pair.consumerDir, pair.pre);
  cleanupPair(pair);
}

// Ignored file where an incoming file lands.
{
  const pair = setupPair({
    frameworkUpdate: { "docs/ignored-new.md": "# New\n" },
    ignoredPaths: ["docs/ignored-new.md"],
  });
  writeFile(pair.consumerDir, "docs/ignored-new.md", "# Mine\n");
  expectCollision("ignored-file", pair.consumerDir, pair.pre);
  cleanupPair(pair);
}

// Untracked directory over an incoming file.
{
  const pair = setupPair({ frameworkUpdate: { "docs/new.md": "# New\n" } });
  writeFile(pair.consumerDir, "docs/new.md/child.md", "# Child\n");
  expectCollision("untracked-dir-over-file", pair.consumerDir, pair.pre);
  cleanupPair(pair);
}

// Incoming directory over an untracked file.
{
  const pair = setupPair({ frameworkUpdate: { "newdir/a.md": "# A\n" } });
  writeFile(pair.consumerDir, "newdir", "I am a file\n");
  expectCollision("incoming-dir-over-file", pair.consumerDir, pair.pre);
  cleanupPair(pair);
}

// Prefix sibling (docs-extra vs docs) does not collide: run succeeds.
{
  const pair = setupPair({ frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged.\n" } });
  writeFile(pair.consumerDir, "docs-extra.md", "# Sibling\n");
  const release = pair.releaseSha as string;
  const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
  const result = runRunner(pair.consumerDir, []);
  if (result.exitCode !== 0) {
    throw new Error("sibling run failed: exit=" + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
  }
  const kept = readFileSync(path.join(pair.consumerDir, "docs-extra.md"), "utf8");
  if (kept !== "# Sibling\n") {
    throw new Error("sibling file damaged: " + JSON.stringify(kept));
  }
  assertOwnedMatchesRelease(pair.consumerDir, release, owned);
  assertMarker(pair.consumerDir, release);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("prefix-sibling-ok\n");
}

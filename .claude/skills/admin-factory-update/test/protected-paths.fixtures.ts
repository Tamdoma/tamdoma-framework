#!/usr/bin/env bun
// Protected paths (C6): committed and dirty files under .spec/ and issues/
// survive a release update byte-identical, never appear in --check output,
// and their dirty state never blocks the run.

import {
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  assertOwnedMatchesRelease,
  cleanupPair,
  git,
  ownedFiles,
  runRunner,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";
import { readFileSync } from "node:fs";
import path from "node:path";

const pair = setupPair({
  frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
});
const dir: string = pair.consumerDir;
const release: string = pair.releaseSha as string;

const committedSpec: string = "# Spec\n\nCommitted spec work.\n";
const committedIssues: string = "# Issues\n\nCommitted issue work.\n";
const dirtySpec: string = "# Spec dirty\n\nEdited after commit.\n";
const dirtyIssues: string = "# Issues dirty\n\nEdited after commit.\n";

// Committed protected files (.spec is gitignored, so -f is required).
writeFile(dir, ".spec/committed.md", committedSpec);
writeFile(dir, ".spec/dirty.md", "# Spec dirty\n\nBase.\n");
writeFile(dir, "issues/committed.md", committedIssues);
writeFile(dir, "issues/dirty.md", "# Issues dirty\n\nBase.\n");
git(dir, ["add", "-f", "--", ".spec/committed.md", ".spec/dirty.md", "issues/committed.md", "issues/dirty.md"]);
git(dir, ["commit", "-m", "protected files"]);
// Dirty variants: uncommitted worktree bytes that must survive the run.
writeFile(dir, ".spec/dirty.md", dirtySpec);
writeFile(dir, "issues/dirty.md", dirtyIssues);
const pre: string = git(dir, ["rev-parse", "HEAD"]);
const before = snapshotInventory(dir);
const owned: string[] = ownedFiles(dir, pair.oldReleaseSha, release);

// A --check pair never names protected paths.
const check = runRunner(dir, ["--check"]);
if (check.exitCode !== 0) {
  throw new Error("check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 500));
}
for (const line of check.stdout.split("\n")) {
  if (/^(write|remove|local-edit): (\.spec\/|issues\/)/.test(line)) {
    throw new Error("check named a protected path: " + line);
  }
}

// Dirty protected state does not block the update.
const result = runRunner(dir, []);
if (result.exitCode !== 0) {
  throw new Error("run failed: exit=" + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
}

const expected: Array<[string, string]> = [
  [".spec/committed.md", committedSpec],
  [".spec/dirty.md", dirtySpec],
  ["issues/committed.md", committedIssues],
  ["issues/dirty.md", dirtyIssues],
];
for (const [rel, want] of expected) {
  const got: string = readFileSync(path.join(dir, rel), "utf8");
  if (got !== want) {
    throw new Error(rel + " not byte-identical: " + JSON.stringify(got));
  }
}
assertOutsideOwnedUnchanged(before, snapshotInventory(dir), owned);
assertOwnedMatchesRelease(dir, release, owned);
assertMarker(dir, release);
assertCommitDelta(dir, pre, 1);
cleanupPair(pair);
process.stdout.write("protected-paths-ok\n");

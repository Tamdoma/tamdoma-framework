#!/usr/bin/env bun
// --check output (C13, A16): planned writes, removals, local edits and
// shared-root outcomes print with paths, exit 0, write nothing beyond the
// fetch. Refusals exit 1 under both --check and a real run.

import {
  assertCommitDelta,
  assertTreeUnchanged,
  cleanupPair,
  git,
  runRunner,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);

// Pair with a changed file, a retired file, and a committed consumer edit.
{
  const pair = setupPair({
    frameworkBase: { "docs/retired.md": "# Retired\n\nGone in the new release.\n" },
    frameworkUpdate: {
      "docs/keep.md": "# Docs\n\nChanged upstream.\n",
      "docs/retired.md": null,
    },
  });
  const dir: string = pair.consumerDir;
  writeFile(dir, ".claude/keep.md", "# Framework\n\nConsumer edit.\n");
  git(dir, ["add", "--", ".claude/keep.md"]);
  git(dir, ["commit", "-m", "consumer edit"]);
  const pre: string = git(dir, ["rev-parse", "HEAD"]);
  const before = snapshotInventory(dir);

  const check = runRunner(dir, ["--check"]);
  if (check.exitCode !== 0) {
    throw new Error("check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 500));
  }
  const want: string =
    "write: .claude/keep.md" + NL +
    "write: docs/keep.md" + NL +
    "remove: docs/retired.md" + NL +
    "local-edit: .claude/keep.md" + NL +
    "shared: .gitignore unchanged" + NL +
    "shared: package.json unchanged" + NL;
  if (check.stdout !== want) {
    throw new Error("check output mismatch: " + JSON.stringify(check.stdout));
  }
  assertCommitDelta(dir, pre, 0);
  assertTreeUnchanged(dir, before, pre);

  // The same local edit stops a real run at exit 2.
  const real = runRunner(dir, []);
  if (real.exitCode !== 2) {
    throw new Error("real run: expected exit 2, got " + String(real.exitCode) + " out=" + real.stdout.slice(0, 500));
  }
  if (!real.stderr.split(NL).includes(".claude/keep.md")) {
    throw new Error("real run did not name the local edit: " + JSON.stringify(real.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pre);
  process.stdout.write("check-lines-ok\n");
  cleanupPair(pair);
}

// Clash pair: untracked consumer file at an incoming write path refuses
// exit 1 under --check and a real run, tree unchanged both times.
{
  const pair = setupPair({
    frameworkUpdate: { "docs/added.md": "# Added\n\nNew upstream file.\n" },
  });
  const dir: string = pair.consumerDir;
  writeFile(dir, "docs/added.md", "consumer bytes\n");
  const pre: string = git(dir, ["rev-parse", "HEAD"]);
  const refusal: string = "refusal: docs/added.md file-dir-clash";
  const beforeCheck = snapshotInventory(dir);

  const check = runRunner(dir, ["--check"]);
  if (check.exitCode !== 1) {
    throw new Error("clash check: expected exit 1, got " + String(check.exitCode) + " out=" + check.stdout.slice(0, 500));
  }
  if (!check.stderr.split(NL).includes(refusal)) {
    throw new Error("clash check missing " + JSON.stringify(refusal) + " in " + JSON.stringify(check.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, beforeCheck, pre);

  const beforeRun = snapshotInventory(dir);
  const real = runRunner(dir, []);
  if (real.exitCode !== 1) {
    throw new Error("clash run: expected exit 1, got " + String(real.exitCode) + " out=" + real.stdout.slice(0, 500));
  }
  if (!real.stderr.split(NL).includes(refusal)) {
    throw new Error("clash run missing " + JSON.stringify(refusal) + " in " + JSON.stringify(real.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, beforeRun, pre);
  process.stdout.write("clash-both-modes-ok\n");
  cleanupPair(pair);
}

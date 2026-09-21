#!/usr/bin/env bun
// Every refusal exits 1 and leaves the tree unchanged.

import {
  assertTreeUnchanged,
  cleanupPair,
  git,
  runRunner,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";

const expectRefused = (label: string, consumerDir: string, beforeHead: string, args: readonly string[]): void => {
  const before = snapshotInventory(consumerDir);
  const result = runRunner(consumerDir, args);
  if (result.exitCode !== 1) {
    throw new Error(label + ": expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  assertTreeUnchanged(consumerDir, before, beforeHead);
  process.stdout.write(label + "-ok\n");
};

// Dirty marker.
{
  const pair = setupPair({ frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged.\n" } });
  writeFile(pair.consumerDir, ".claude/installed-release", "0000000000000000000000000000000000000000\n");
  expectRefused("dirty-marker", pair.consumerDir, pair.pre, []);
  cleanupPair(pair);
}

// Non-empty index.
{
  const pair = setupPair({ frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged.\n" } });
  writeFile(pair.consumerDir, "docs/keep.md", "# Docs\n\nStaged edit.\n");
  git(pair.consumerDir, ["add", "--", "docs/keep.md"]);
  expectRefused("nonempty-index", pair.consumerDir, pair.pre, []);
  cleanupPair(pair);
}

// Uncommitted change under owned paths.
{
  const pair = setupPair({ frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged.\n" } });
  writeFile(pair.consumerDir, "docs/keep.md", "# Docs\n\nUnstaged edit.\n");
  expectRefused("dirty-owned", pair.consumerDir, pair.pre, []);
  cleanupPair(pair);
}

// Paused merge with MERGE_HEAD not equal to the release.
{
  const pair = setupPair({ frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged.\n" } });
  const merged = git(pair.consumerDir, ["merge", "--no-commit", "--no-ff", pair.newSha]);
  void merged;
  const head = git(pair.consumerDir, ["rev-parse", "--verify", "MERGE_HEAD"]);
  if (head === pair.releaseSha) {
    throw new Error("fixture setup wrong: MERGE_HEAD equals release");
  }
  expectRefused("paused-merge", pair.consumerDir, pair.pre, []);
  const still = git(pair.consumerDir, ["rev-parse", "--verify", "MERGE_HEAD"]);
  if (still !== head) {
    throw new Error("refused run touched MERGE_HEAD");
  }
  cleanupPair(pair);
}

// Cherry-pick in progress.
{
  const pair = setupPair({ frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged.\n" } });
  git(pair.consumerDir, ["cherry-pick", "--no-commit", pair.newSha]);
  expectRefused("cherry-pick", pair.consumerDir, pair.pre, []);
  cleanupPair(pair);
}

// Rebase in progress.
{
  const pair = setupPair({ frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged.\n" } });
  git(pair.consumerDir, ["checkout", "-qb", "side"]);
  writeFile(pair.consumerDir, "docs/keep.md", "# Docs\n\nSide.\n");
  git(pair.consumerDir, ["add", "-A"]);
  git(pair.consumerDir, ["commit", "-m", "side work"]);
  git(pair.consumerDir, ["checkout", "-q", "main"]);
  writeFile(pair.consumerDir, "docs/keep.md", "# Docs\n\nMain.\n");
  git(pair.consumerDir, ["add", "-A"]);
  git(pair.consumerDir, ["commit", "-m", "main work"]);
  const rebased = ((): string => {
    try {
      git(pair.consumerDir, ["checkout", "-q", "side"]);
      git(pair.consumerDir, ["rebase", "main"]);
      return "clean";
    } catch {
      return "stopped";
    }
  })();
  if (rebased !== "stopped") {
    throw new Error("fixture setup wrong: rebase did not stop");
  }
  const head = git(pair.consumerDir, ["rev-parse", "HEAD"]);
  expectRefused("rebase", pair.consumerDir, head, []);
  cleanupPair(pair);
}

// tamdomasource at the wrong URL.
{
  const pair = setupPair({ frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged.\n" } });
  git(pair.consumerDir, ["remote", "set-url", "tamdomasource", "https://example.com/evil.git"]);
  expectRefused("bad-remote", pair.consumerDir, pair.pre, []);
  cleanupPair(pair);
}

// Incoming tree with a top-level .spec entry.
{
  const pair = setupPair({ frameworkUpdate: { ".spec/evil.md": "# Evil\n" } });
  expectRefused("incoming-spec", pair.consumerDir, pair.pre, []);
  cleanupPair(pair);
}

// Incoming tree with a top-level issues entry (via explicit main ref,
// since the release ref always strips issues).
{
  const pair = setupPair({ frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged.\n" } });
  expectRefused("incoming-issues", pair.consumerDir, pair.pre, ["tamdomasource/main"]);
  cleanupPair(pair);
}

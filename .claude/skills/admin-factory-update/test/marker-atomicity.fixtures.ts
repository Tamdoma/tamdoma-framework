#!/usr/bin/env bun
// Marker atomicity (C10, D10): the marker is written only after checkout and
// install succeed, staged, and committed in the update commit. Six forced
// failures (install, marker staging, rejecting pre-commit hook; each with and
// without a prior marker) restore prior marker state and leave the checkout's
// staged changes for the recovery command. Two success controls commit it.

import {
  MARKER,
  assertCommitDelta,
  assertMarker,
  cleanupPair,
  git,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  writeFile,
} from "./fixture-harness";
import { chmodSync, existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

const NL: string = String.fromCharCode(10);
const NUL: string = String.fromCharCode(0);
const RECOVERY_PREFIX: string = "git diff --cached --name-only -z |";
const BAD_PKG: Record<string, string> = {
  "docs/keep.md": "# Docs\n\nChanged upstream.\n",
  "package.json": "not json\n",
};
const DOC_EDIT: Record<string, string> = { "docs/keep.md": "# Docs\n\nChanged upstream.\n" };

const stagedPaths = (dir: string): string[] => {
  return git(dir, ["diff", "--cached", "--name-only", "-z"]).split(NUL).filter((s: string): boolean => s.length > 0);
};

const assertRunFailed = (label: string, run: { exitCode: number; stdout: string; stderr: string }): void => {
  if (run.exitCode !== 1) {
    throw new Error(label + ": expected exit 1, got " + String(run.exitCode) + " out=" + (run.stdout + run.stderr).slice(0, 500));
  }
  const output: string = run.stdout + run.stderr;
  if (!output.split(NL).some((line: string): boolean => line.startsWith(RECOVERY_PREFIX))) {
    throw new Error(label + ": recovery command missing: " + JSON.stringify(output.slice(0, 500)));
  }
};

// priorBytes: null means the failed run must leave no marker file. The
// marker's index entry must be unchanged (absent from the staged list);
// checkout-staged changes stay for the recovery command.
const assertMarkerState = (label: string, dir: string, priorBytes: string | null, stillStaged: readonly string[]): void => {
  const full: string = path.join(dir, MARKER);
  if (priorBytes === null) {
    if (existsSync(full)) {
      throw new Error(label + ": marker file created by failed run");
    }
  } else {
    const raw: string = readFileSync(full, "utf8");
    if (raw !== priorBytes) {
      throw new Error(label + ": marker bytes changed: " + JSON.stringify(raw) + " expected " + JSON.stringify(priorBytes));
    }
  }
  const staged: string[] = stagedPaths(dir);
  if (staged.includes(MARKER)) {
    throw new Error(label + ": marker staged after failure");
  }
  for (const p of stillStaged) {
    if (!staged.includes(p)) {
      throw new Error(label + ": checkout change " + p + " not left staged: " + staged.slice(0, 10).join(", "));
    }
  }
};

const assertHead = (label: string, dir: string, sha: string): void => {
  if (git(dir, ["rev-parse", "HEAD"]) !== sha) {
    throw new Error(label + ": HEAD moved");
  }
};

const plantRejectingPreCommit = (dir: string): void => {
  const hook: string = ".git/hooks/pre-commit";
  writeFile(dir, hook, "#!/bin/sh\nexit 1\n");
  chmodSync(path.join(dir, hook), 0o755);
};

const assertMarkerCommitted = (dir: string, release: string, label: string): void => {
  const committed: string = git(dir, ["show", "HEAD:" + MARKER]);
  if (committed !== release) {
    throw new Error(label + ": marker not in update commit: " + JSON.stringify(committed));
  }
};

// (a) bun install failure, prior marker: invalid incoming package.json.
{
  const pair = setupPair({ frameworkUpdate: BAD_PKG });
  const dir: string = pair.consumerDir;
  const run = runRunner(dir, []);
  assertRunFailed("install-fail-marker", run);
  assertMarkerState("install-fail-marker", dir, pair.oldReleaseSha + NL, ["docs/keep.md", "package.json"]);
  assertHead("install-fail-marker", dir, pair.pre);
  cleanupPair(pair);
  process.stdout.write("install-fail-marker-ok\n");
}

// (a) bun install failure, markerless adoption: no marker may appear.
{
  const pair = setupPair({ marker: "none", frameworkUpdate: BAD_PKG });
  const dir: string = pair.consumerDir;
  const run = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
  assertRunFailed("install-fail-markerless", run);
  assertMarkerState("install-fail-markerless", dir, null, ["docs/keep.md", "package.json"]);
  assertHead("install-fail-markerless", dir, pair.pre);
  cleanupPair(pair);
  process.stdout.write("install-fail-markerless-ok\n");
}

// (b) marker staging failure, prior marker: a planted .git/index.lock makes
// git add fail. Run 1 lands the release cleanly so run 2 has zero checkout
// operations and reaches the add; the marker is rolled back to the old SHA in
// the worktree to give run 2 work.
{
  const pair = setupPair({ frameworkUpdate: DOC_EDIT });
  const dir: string = pair.consumerDir;
  const first = runRunner(dir, []);
  if (first.exitCode !== 0) {
    throw new Error("stage-fail-marker setup run failed: " + (first.stdout + first.stderr).slice(0, 500));
  }
  const headAfterFirst: string = git(dir, ["rev-parse", "HEAD"]);
  const prior: string = pair.oldReleaseSha + NL;
  writeFile(dir, MARKER, prior);
  const lock: string = path.join(dir, ".git/index.lock");
  writeFile(dir, ".git/index.lock", "lock\n");
  const run = runRunner(dir, []);
  rmSync(lock, { force: true });
  assertRunFailed("stage-fail-marker", run);
  assertMarkerState("stage-fail-marker", dir, prior, []);
  assertHead("stage-fail-marker", dir, headAfterFirst);
  cleanupPair(pair);
  process.stdout.write("stage-fail-marker-ok\n");
}

// (b) marker staging failure, markerless: empty update so the release ref
// equals HEAD content, zero operations, straight to the marker write.
{
  const pair = setupPair({ marker: "none" });
  const dir: string = pair.consumerDir;
  const lock: string = path.join(dir, ".git/index.lock");
  writeFile(dir, ".git/index.lock", "lock\n");
  const run = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
  rmSync(lock, { force: true });
  assertRunFailed("stage-fail-markerless", run);
  assertMarkerState("stage-fail-markerless", dir, null, []);
  cleanupPair(pair);
  process.stdout.write("stage-fail-markerless-ok\n");
}

// (c) rejecting pre-commit hook, prior marker.
{
  const pair = setupPair({ frameworkUpdate: DOC_EDIT });
  const dir: string = pair.consumerDir;
  plantRejectingPreCommit(dir);
  const run = runRunner(dir, []);
  assertRunFailed("commit-fail-marker", run);
  assertMarkerState("commit-fail-marker", dir, pair.oldReleaseSha + NL, ["docs/keep.md"]);
  assertHead("commit-fail-marker", dir, pair.pre);
  cleanupPair(pair);
  process.stdout.write("commit-fail-marker-ok\n");
}

// (c) rejecting pre-commit hook, markerless adoption.
{
  const pair = setupPair({ marker: "none", frameworkUpdate: DOC_EDIT });
  const dir: string = pair.consumerDir;
  plantRejectingPreCommit(dir);
  const run = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
  assertRunFailed("commit-fail-markerless", run);
  assertMarkerState("commit-fail-markerless", dir, null, ["docs/keep.md"]);
  cleanupPair(pair);
  process.stdout.write("commit-fail-markerless-ok\n");
}

// Success control: clean update writes, stages, and commits the marker.
{
  const pair = setupPair({ frameworkUpdate: DOC_EDIT });
  const dir: string = pair.consumerDir;
  const release: string = pair.releaseSha as string;
  const run = runRunner(dir, []);
  if (run.exitCode !== 0) {
    throw new Error("clean update failed: " + (run.stdout + run.stderr).slice(0, 500));
  }
  assertMarker(dir, release);
  assertMarkerCommitted(dir, release, "clean-update");
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("clean-update-ok\n");
}

// Success control: markerless adoption commits the marker.
{
  const pair = setupPair({ marker: "none", frameworkUpdate: DOC_EDIT });
  const dir: string = pair.consumerDir;
  const release: string = pair.releaseSha as string;
  const run = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
  if (run.exitCode !== 0) {
    throw new Error("markerless adoption failed: " + (run.stdout + run.stderr).slice(0, 500));
  }
  assertMarker(dir, release);
  assertMarkerCommitted(dir, release, "markerless-adoption");
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("markerless-adoption-ok\n");
}

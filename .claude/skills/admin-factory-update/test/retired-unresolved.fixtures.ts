#!/usr/bin/env bun
// Retired unresolved + dirty + preview (brief 3, 4, 5, 7). R0 ships
// shared/matched.md and README.md; R1 drops both. The consumer is stamped
// at R1 while holding the R0 tree plus consumer-authored files.
// - --check previews remove: matched.md and unresolved-retired: lines for
//   every kept candidate, writing nothing.
// - A dirty matched candidate refuses dirty before any write.
// - Unmatched candidates (edited shipped path, consumer-only path) stay
//   clean or dirty, and --overwrite cannot remove them.
// - README.md is shared, not a retired candidate, so it survives as a
//   skipped seed even though a shipped tuple exists.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import {
  assertCommitDelta,
  assertTreeUnchanged,
  cleanupPair,
  git,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const MATCHED: string = "shared/matched.md";
const MATCHED_BYTES: string = "shipped then dropped, verbatim at HEAD\n";
const EDITED: string = "shared/edited.md";
const EDITED_SHIPPED: string = "shipped in R0, dropped in R1\n";
const EDITED_BYTES: string = "consumer edited before R1 dropped it\n";
const ONLY: string = "consumer-only/note.md";
const ONLY_BYTES: string = "exists only in consumer history\n";
const README_BYTES: string = "# Fixture\n\nshipped seed, dropped in R1\n";

// A: --check preview names every removal and every kept candidate, then
// the real run enacts exactly that.
{
  const pair = setupPair({
    marker: "release",
    frameworkBase: { [MATCHED]: MATCHED_BYTES, [EDITED]: EDITED_SHIPPED, "README.md": README_BYTES },
    frameworkUpdate: {
      [MATCHED]: null,
      [EDITED]: null,
      "README.md": null,
    },
    consumerExtraFiles: { [EDITED]: EDITED_BYTES, [ONLY]: ONLY_BYTES },
  });
  const dir = pair.consumerDir;
  const r1 = pair.releaseSha as string;

  const beforeCheck = snapshotInventory(dir);
  const check = runRunnerWithGenesis(dir, ["--check", r1], pair.oldReleaseSha);
  if (check.exitCode !== 0) {
    throw new Error("check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 500) + " err=" + check.stderr.slice(0, 500));
  }
  const lines: string[] = check.stdout.split(NL);
  if (!lines.includes("remove: " + MATCHED)) {
    throw new Error("check missing removal line: " + JSON.stringify(check.stdout.slice(0, 500)));
  }
  if (!lines.includes("unresolved-retired: " + EDITED)) {
    throw new Error("check missing unresolved-retired line: " + JSON.stringify(check.stdout.slice(0, 500)));
  }
  if (lines.includes("unresolved-retired: " + ONLY) || lines.some((line: string): boolean => line.includes(ONLY))) {
    throw new Error("check classified never-shipped consumer path: " + JSON.stringify(check.stdout));
  }
  if (lines.some((line: string): boolean => line.includes("README.md") && !line.startsWith("shared:"))) {
    throw new Error("check named shared README.md as a retired candidate: " + JSON.stringify(check.stdout));
  }
  assertTreeUnchanged(dir, beforeCheck, pair.pre);
  assertCommitDelta(dir, pair.pre, 0);

  const run = runRunnerWithGenesis(dir, [r1], pair.oldReleaseSha);
  if (run.exitCode !== 0) {
    throw new Error("run failed: exit=" + String(run.exitCode) + " out=" + run.stdout.slice(0, 500) + " err=" + run.stderr.slice(0, 500));
  }
  if (existsSync(path.join(dir, MATCHED))) {
    throw new Error("matched candidate still present");
  }
  for (const [rel, want] of [[EDITED, EDITED_BYTES], [ONLY, ONLY_BYTES], ["README.md", README_BYTES]] as Array<[string, string]>) {
    const got: string = readFileSync(path.join(dir, rel), "utf8");
    if (got !== want) {
      throw new Error(rel + " changed: " + JSON.stringify(got));
    }
  }
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("unresolved-kept-ok" + NL);
}

// B: dirty matched candidate stops the update with the dirty refusal
// before anything is written; dirty unmatched candidates are left alone
// and survive even under --overwrite.
{
  const pair = setupPair({
    marker: "release",
    frameworkBase: { [MATCHED]: MATCHED_BYTES, [EDITED]: EDITED_SHIPPED },
    frameworkUpdate: { [MATCHED]: null, [EDITED]: null },
    consumerExtraFiles: { [EDITED]: EDITED_BYTES },
  });
  const dir = pair.consumerDir;
  const r1 = pair.releaseSha as string;

  const dirtyMatched: string = "uncommitted consumer edit\n";
  const dirtyUnmatched: string = "uncommitted edit on unmatched candidate\n";
  writeFile(dir, MATCHED, dirtyMatched);
  writeFile(dir, EDITED, dirtyUnmatched);
  const dirtyHead: string = git(dir, ["rev-parse", "HEAD"]);
  const beforeDirty = snapshotInventory(dir);

  const refused = runRunnerWithGenesis(dir, [r1], pair.oldReleaseSha);
  if (refused.exitCode !== 1) {
    throw new Error("expected dirty refusal exit 1, got " + String(refused.exitCode) + " out=" + refused.stdout.slice(0, 500));
  }
  if (!refused.stderr.split(NL).includes("refusal: " + MATCHED + " dirty")) {
    throw new Error("dirty refusal missing: " + JSON.stringify(refused.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, beforeDirty, dirtyHead);

  // Clean the matched path; the dirty unmatched file stays dirty and stays.
  git(dir, ["restore", "--source=HEAD", "--worktree", "--", MATCHED]);
  const beforeClean = snapshotInventory(dir);
  const run = runRunnerWithGenesis(dir, [r1], pair.oldReleaseSha);
  if (run.exitCode !== 0) {
    throw new Error("run failed: exit=" + String(run.exitCode) + " out=" + run.stdout.slice(0, 500) + " err=" + run.stderr.slice(0, 500));
  }
  if (existsSync(path.join(dir, MATCHED))) {
    throw new Error("matched candidate still present after clean run");
  }
  if (readFileSync(path.join(dir, EDITED), "utf8") !== dirtyUnmatched) {
    throw new Error("dirty unmatched candidate touched");
  }

  // --overwrite on a rerun removes nothing unmatched: EDITED is not an op.
  const forced = runRunnerWithGenesis(dir, ["--overwrite", r1], pair.oldReleaseSha);
  if (forced.exitCode !== 0) {
    throw new Error("overwrite rerun failed: exit=" + String(forced.exitCode) + " out=" + forced.stdout.slice(0, 500) + " err=" + forced.stderr.slice(0, 500));
  }
  if (readFileSync(path.join(dir, EDITED), "utf8") !== dirtyUnmatched) {
    throw new Error("--overwrite touched unmatched candidate");
  }
  const diff = snapshotInventory(dir);
  for (const rel of Object.keys(beforeClean)) {
    if (rel !== MATCHED && diff[rel] !== beforeClean[rel]) {
      throw new Error("overwrite rerun changed " + rel);
    }
  }
  cleanupPair(pair);
  process.stdout.write("dirty-refusal-and-overwrite-ok" + NL);
}

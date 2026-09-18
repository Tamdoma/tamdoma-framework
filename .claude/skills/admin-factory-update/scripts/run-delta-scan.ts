#!/usr/bin/env bun

// Thin CLI over delta-scan.ts (forward kept for one release).
// Captures the real change set with a two-tree `git diff <pre> <post> --name-only`
// (robust to the `--allow-unrelated-histories -X theirs` seam that the merge
// stage uses, where a commit-range log is ambiguous).

import { execFileSync } from "node:child_process";
import { classifyDelta } from "./delta-scan";

const captureChangeSet = (pre: string, post: string): string[] => {
  const stdout = execFileSync(
    "git",
    ["diff", `${pre}`, `${post}`, "--name-only"],
    { encoding: "utf8" },
  );
  return stdout.split("\n").filter((line) => line.trim().length > 0);
};

if (import.meta.main) {
  const pre = process.argv[2];
  const post = process.argv[3];
  if (pre === undefined || post === undefined) {
    throw new Error(
      "usage: run-delta-scan.ts <pre_merge_sha> <post_merge_sha>",
    );
  }
  const changedPaths = captureChangeSet(pre, post);
  const result = classifyDelta(changedPaths, `${pre}..${post}`);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

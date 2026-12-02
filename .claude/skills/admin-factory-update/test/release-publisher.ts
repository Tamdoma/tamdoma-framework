#!/usr/bin/env bun
// Delegates the release tree to the shared builder in
// scripts/release-build.ts (the builder the workflow publish step runs) and
// writes the result to the local refs/heads/release. The ref write stays
// here: it is local state, not part of the tree transform.

import { execFileSync } from "node:child_process";

import { buildReleaseCommit } from "../scripts/release-build";

const NL: string = String.fromCharCode(10);

export const publishRelease = (frameworkRepoDir: string, opts?: { drops?: readonly string[] }): string => {
  const release: string = buildReleaseCommit({ repoDir: frameworkRepoDir, ref: "HEAD", previousRef: "refs/heads/release", drops: opts?.drops });
  execFileSync("git", ["-C", frameworkRepoDir, "update-ref", "refs/heads/release", release], { stdio: ["ignore", "pipe", "pipe"] });
  return release;
};

if (import.meta.main) {
  const dir = process.argv[2];
  if (dir === undefined) {
    throw new Error("usage: release-publisher.ts <framework-repo-dir>");
  }
  process.stdout.write(publishRelease(dir) + NL);
}

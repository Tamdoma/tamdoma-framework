#!/usr/bin/env bun
// Builds the local release ref exactly as .github/workflows/release-branch.yml:
// read-tree main tree, remove issues from the index, write-tree, commit-tree
// with the previous release plus main as parents, update refs/heads/release.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const BOT_NAME = "github-actions[bot]";
const BOT_EMAIL = "41898282+github-actions[bot]@users.noreply.github.com";

export const publishRelease = (frameworkRepoDir: string, opts?: { drops?: readonly string[] }): string => {
  const drops: readonly string[] = opts === undefined || opts.drops === undefined ? ["issues"] : opts.drops;
  const run = (args: readonly string[], env: NodeJS.ProcessEnv): string =>
    execFileSync("git", args as string[], { cwd: frameworkRepoDir, encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const mainSha = run(["rev-parse", "main"], process.env);
  let prev: string | null = null;
  try {
    const found = run(["rev-parse", "-q", "--verify", "refs/heads/release"], process.env);
    prev = found.length > 0 ? found : null;
  } catch {
    prev = null;
  }
  const indexDir = mkdtempSync(path.join(tmpdir(), "release-index-"));
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    GIT_INDEX_FILE: path.join(indexDir, "index"),
    GIT_AUTHOR_NAME: BOT_NAME,
    GIT_AUTHOR_EMAIL: BOT_EMAIL,
    GIT_COMMITTER_NAME: BOT_NAME,
    GIT_COMMITTER_EMAIL: BOT_EMAIL,
  };
  try {
    run(["read-tree", mainSha + "^{tree}"], env);
    run(["rm", "-rq", "--cached", "--ignore-unmatch", "--", ...drops], env);
    const tree = run(["write-tree"], env);
    if (prev !== null) {
      const prevTree = run(["rev-parse", prev + "^{tree}"], process.env);
      if (prevTree === tree) {
        return prev;
      }
    }
    const parents: string[] = prev === null ? ["-p", mainSha] : ["-p", prev, "-p", mainSha];
    const commit = run(["commit-tree", tree].concat(parents, ["-m", "release: main " + mainSha + " without issues/"]), env);
    run(["update-ref", "refs/heads/release", commit], process.env);
    return commit;
  } finally {
    rmSync(indexDir, { recursive: true, force: true });
  }
};

if (import.meta.main) {
  const dir = process.argv[2];
  if (dir === undefined) {
    throw new Error("usage: release-publisher.ts <framework-repo-dir>");
  }
  process.stdout.write(publishRelease(dir) + String.fromCharCode(10));
}

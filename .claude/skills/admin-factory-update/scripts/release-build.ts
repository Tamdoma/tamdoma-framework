#!/usr/bin/env bun
// The single definition of what a framework release drops and the whole body
// of the publish step (plan D1, D2): read-tree <ref>, remove RELEASE_DROPS
// from a temp index, rewrite package.json when the scoreboard is dropped,
// write-tree, commit-tree with [previous release, ref] as parents in that
// order, and push the result to origin/release from the CLI.
// Node builtins and git only: the Actions job installs no packages.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const NL: string = String.fromCharCode(10);

export const RELEASE_DROPS: readonly string[] = ["issues", ".github/workflows/release-branch.yml", ".claude/skills/admin-factory-update/test/framework-history", ".claude/scoreboard"];

const BOT_NAME: string = "github-actions[bot]";
const BOT_EMAIL: string = "41898282+github-actions[bot]@users.noreply.github.com";
const NOOP_LINE: string = "release already matches main without issues/";
const RELEASE_REF: string = "origin/release";

export type BuildReleaseOpts = { repoDir: string; ref: string; previousRef: string | null; drops?: readonly string[] };

const git = (repoDir: string, args: readonly string[], env: NodeJS.ProcessEnv): string => {
  try {
    return execFileSync("git", ["-C", repoDir].concat(args), { encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"] }).trim();
  } catch (error) {
    const stderr: string = String((error as { stderr?: string | Buffer | null }).stderr ?? "").trim();
    throw new Error("git " + args.join(" ") + " failed: " + stderr);
  }
};

// `git rev-parse -q --verify` exits 1 for an absent ref: the one probe here
// whose failure is a value, not an error.
const refOrNull = (repoDir: string, ref: string, env: NodeJS.ProcessEnv): string | null => {
  try {
    const sha: string = execFileSync("git", ["-C", repoDir, "rev-parse", "-q", "--verify", ref], { encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"] }).trim();
    return sha.length > 0 ? sha : null;
  } catch (error) {
    if ((error as { status?: number | null }).status === 1) {
      return null;
    }
    throw error;
  }
};

// A dropped .claude/scoreboard takes its verification references with it:
// the test:stop-census script key and its token in framework:verify:cheap are
// removed from the index copy of package.json before write-tree. The rewrite
// works on the index (the working tree is not the release tree); an absent
// key or token is a no-op.
const dropScoreboardRefs = (repoDir: string, env: NodeJS.ProcessEnv, indexDir: string): void => {
  const entry: string = git(repoDir, ["ls-files", "-s", "--", "package.json"], env);
  if (entry.length === 0) {
    return;
  }
  const parts: string[] = entry.split(" ");
  const mode: string = parts[0] as string;
  const blobSha: string = parts[1] as string;
  const pkg: Record<string, unknown> = JSON.parse(git(repoDir, ["cat-file", "blob", blobSha], env)) as Record<string, unknown>;
  const scripts: unknown = pkg["scripts"];
  if (typeof scripts !== "object" || scripts === null || Array.isArray(scripts)) {
    return;
  }
  const map: Record<string, unknown> = scripts as Record<string, unknown>;
  let changed: boolean = false;
  if (Object.prototype.hasOwnProperty.call(map, "test:stop-census")) {
    delete map["test:stop-census"];
    changed = true;
  }
  const cheap: unknown = map["framework:verify:cheap"];
  if (typeof cheap === "string" && cheap.split(" ").includes("test:stop-census")) {
    map["framework:verify:cheap"] = cheap.split(" ").filter((token: string): boolean => token !== "test:stop-census").join(" ");
    changed = true;
  }
  if (!changed) {
    return;
  }
  const rewritten: string = path.join(indexDir, "package.json");
  writeFileSync(rewritten, JSON.stringify(pkg, null, 2) + NL, "utf8");
  const newSha: string = git(repoDir, ["hash-object", "-w", rewritten], env);
  git(repoDir, ["update-index", "--cacheinfo", mode + "," + newSha + ",package.json"], env);
};

// Returns the existing release commit untouched when the stripped tree already
// matches it, so a push of main with no drop-list change moves nothing.
export const buildReleaseCommit = (opts: BuildReleaseOpts): string => {
  const drops: readonly string[] = opts.drops ?? RELEASE_DROPS;
  const prev: string | null = opts.previousRef === null ? null : refOrNull(opts.repoDir, opts.previousRef, process.env);
  const refSha: string = git(opts.repoDir, ["rev-parse", "--verify", opts.ref], process.env);
  const indexDir: string = mkdtempSync(path.join(tmpdir(), "release-build-"));
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    GIT_INDEX_FILE: path.join(indexDir, "index"),
    GIT_AUTHOR_NAME: BOT_NAME,
    GIT_AUTHOR_EMAIL: BOT_EMAIL,
    GIT_COMMITTER_NAME: BOT_NAME,
    GIT_COMMITTER_EMAIL: BOT_EMAIL,
  };
  try {
    git(opts.repoDir, ["read-tree", opts.ref + "^{tree}"], env);
    if (drops.length > 0) {
      git(opts.repoDir, ["rm", "-rq", "--cached", "--ignore-unmatch", "--"].concat(drops), env);
    }
    if (drops.includes(".claude/scoreboard")) {
      dropScoreboardRefs(opts.repoDir, env, indexDir);
    }
    const tree: string = git(opts.repoDir, ["write-tree"], env);
    if (prev !== null && git(opts.repoDir, ["rev-parse", prev + "^{tree}"], process.env) === tree) {
      return prev;
    }
    const parents: readonly string[] = prev === null ? [] : ["-p", prev];
    const args: readonly string[] = ["commit-tree", tree].concat(parents, ["-p", refSha, "-m", "release: main " + refSha + " without issues/"]);
    return git(opts.repoDir, args, env);
  } finally {
    rmSync(indexDir, { recursive: true, force: true });
  }
};

if (import.meta.main) {
  const sha: string = (process.env.GITHUB_SHA ?? "").trim();
  if (sha.length === 0) {
    process.stderr.write("usage: GITHUB_SHA=<commit> bun .claude/skills/admin-factory-update/scripts/release-build.ts" + NL);
    process.exit(1);
  }
  const repoDir: string = process.cwd();
  const prev: string | null = refOrNull(repoDir, RELEASE_REF, process.env);
  const commit: string = buildReleaseCommit({ repoDir, ref: sha, previousRef: RELEASE_REF });
  if (commit === prev) {
    process.stdout.write(NOOP_LINE + NL);
  } else {
    git(repoDir, ["push", "origin", commit + ":refs/heads/release"], process.env);
    process.stdout.write(commit + NL);
  }
}

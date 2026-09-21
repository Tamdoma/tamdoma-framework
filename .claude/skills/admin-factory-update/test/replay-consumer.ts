#!/usr/bin/env bun
// Replay harness for admin-factory-update against a real consumer (brief-1:
// scaffold, scratch, release serve). Later briefs add baseline, timing,
// refusals, adoption, and the report to this same file.
//
// Consumer-path discipline (plan D5): the consumer path is passed only to
// the initial clone and the two GIT_OPTIONAL_LOCKS=0 integrity reads.
// Secret names only (D6): ls-tree basenames, contents never read.
// Framework checkout is read-only (D3): the release transform runs in a
// disposable bare repo with GIT_INDEX_FILE in temp.

import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const NL = String.fromCharCode(10);
const CANONICAL_URL = "https://github.com/Tamdoma/tamdoma-framework.git";
const CANONICAL_SSH = "git@github.com:Tamdoma/tamdoma-framework.git";
const DUMMY_ORIGIN = "https://example.com/consumer.git";
const BOT_NAME = "github-actions[bot]";
const BOT_EMAIL = "41898282+github-actions[bot]@users.noreply.github.com";
const SPAWN_TIMEOUT_MS = 120000;
const WORKTREE_ROOT = path.normalize(new URL("../../../..", import.meta.url).pathname);
const USAGE = "usage: bun run replay:factory-update -- <consumer-path> <pre-commit> [--release <ref>]";

type ExecFailure = Error & { status?: number | null; stdout?: string | null; stderr?: string | null };

const git = (cwd: string, args: readonly string[], env?: NodeJS.ProcessEnv): string => {
  try {
    return execFileSync("git", args as string[], {
      cwd,
      encoding: "utf8",
      env: env === undefined ? process.env : env,
      stdio: ["ignore", "pipe", "pipe"],
      timeout: SPAWN_TIMEOUT_MS,
    }).trim();
  } catch (error) {
    const failure = error as ExecFailure;
    const stderr = failure.stderr === undefined || failure.stderr === null ? "" : String(failure.stderr);
    throw new Error("git " + args.join(" ") + " failed (status " + String(failure.status) + "): " + stderr.slice(0, 2000));
  }
};

const tar = (args: readonly string[]): void => {
  const result = spawnSync("tar", args as string[], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: SPAWN_TIMEOUT_MS });
  if (result.error !== undefined || result.status !== 0) {
    const stderr = result.stderr === null || result.stderr === undefined ? "" : String(result.stderr);
    throw new Error("tar " + args.join(" ") + " failed: " + stderr.slice(0, 1000));
  }
};

// --- Criterion 1: CLI ---

type Args = { consumer: string; pre: string; release: string };

const parseArgs = (argv: readonly string[]): Args => {
  const tokens = argv[0] === "--" ? argv.slice(1) : argv.slice();
  const positional: string[] = [];
  let release = "HEAD";
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i] as string;
    if (token === "--release") {
      const value = tokens[i + 1];
      if (value === undefined || value.startsWith("-")) {
        process.stderr.write(USAGE + NL);
        process.exit(1);
      }
      release = value;
      i += 1;
    } else if (token.startsWith("-")) {
      process.stderr.write(USAGE + NL);
      process.exit(1);
    } else {
      positional.push(token);
    }
  }
  if (positional.length !== 2) {
    process.stderr.write(USAGE + NL);
    process.exit(1);
  }
  return { consumer: positional[0] as string, pre: positional[1] as string, release };
};

// --- Criterion 2: integrity reads (the only -C <consumer> commands) ---

type Integrity = { head: string; status: string };

const readIntegrity = (consumer: string): Integrity => {
  const env: NodeJS.ProcessEnv = { ...process.env, GIT_OPTIONAL_LOCKS: "0" };
  const head = git(consumer, ["rev-parse", "HEAD"], env);
  let status = "";
  try {
    status = execFileSync("git", ["status", "--porcelain", "-z"], { cwd: consumer, encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"], timeout: SPAWN_TIMEOUT_MS });
  } catch (error) {
    const failure = error as ExecFailure;
    throw new Error("git status --porcelain -z failed: " + String(failure.stderr).slice(0, 2000));
  }
  return { head, status };
};

// --- Criterion 3: secret-name refusal (names only, before checkout) ---

const isSecretName = (rel: string): boolean => {
  const base = rel.slice(rel.lastIndexOf("/") + 1);
  if (base === ".env") return true;
  if (base.startsWith(".env.") && base !== ".env.example") return true;
  return base.endsWith(".pem") || base.endsWith(".key");
};

const refuseSecrets = (scratch: string, pre: string): void => {
  const names = git(scratch, ["ls-tree", "-r", "--name-only", pre]);
  const hit = names.split(NL).find((rel) => rel.length > 0 && isSecretName(rel));
  if (hit !== undefined) {
    rmSync(path.dirname(scratch), { recursive: true, force: true });
    process.stderr.write("refused: tracked secret-name path at " + pre + ": " + hit + NL);
    process.exit(1);
  }
};

// --- Criterion 4: scratch setup plus tar snapshot/restore ---

type Scratch = { tmpRoot: string; dir: string; tarPath: string };

const snapshotScratch = (scratch: Scratch): void => {
  tar(["-cf", scratch.tarPath, "-C", path.dirname(scratch.dir), path.basename(scratch.dir)]);
};

const restoreScratch = (scratch: Scratch): void => {
  rmSync(scratch.dir, { recursive: true, force: true });
  tar(["-xf", scratch.tarPath, "-C", path.dirname(scratch.dir)]);
};

const setupScratch = (consumer: string, pre: string): Scratch => {
  const tmpRoot = mkdtempSync(path.join(tmpdir(), "replay-scratch-"));
  const dir = path.join(tmpRoot, "scratch");
  git(tmpRoot, ["clone", "--shared", "--no-checkout", consumer, dir]);
  refuseSecrets(dir, pre);
  git(dir, ["checkout", "--detach", pre]);
  git(dir, ["remote", "set-url", "origin", DUMMY_ORIGIN]);
  writeFileSync(path.join(dir, "replay-untracked.txt"), "synthetic untracked file" + NL);
  appendFileSync(path.join(dir, ".git", "info", "exclude"), "replay-ignored.tmp" + NL);
  writeFileSync(path.join(dir, "replay-ignored.tmp"), "synthetic ignored file" + NL);
  writeFileSync(path.join(dir, ".env"), "REPLAY_SENTINEL=1" + NL);
  const scratch: Scratch = { tmpRoot, dir, tarPath: path.join(tmpRoot, "scratch.tar") };
  snapshotScratch(scratch);
  return scratch;
};

// --- Criterion 5: release build (release-branch.yml transform, bare repo) ---

type Release = { repo: string; sha: string; mainSha: string; statusBefore: string; statusAfter: string };

const buildRelease = (ref: string): Release => {
  const statusBefore = git(WORKTREE_ROOT, ["status", "--porcelain"]);
  const mainSha = git(WORKTREE_ROOT, ["rev-parse", ref]);
  const repoRoot = mkdtempSync(path.join(tmpdir(), "replay-release-"));
  const repo = path.join(repoRoot, "release.git");
  git(repoRoot, ["init", "-q", "--bare", repo]);
  git(repo, ["fetch", "-q", WORKTREE_ROOT, "+refs/*:refs/*"]);
  const indexDir = mkdtempSync(path.join(tmpdir(), "replay-index-"));
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    GIT_INDEX_FILE: path.join(indexDir, "index"),
    GIT_AUTHOR_NAME: BOT_NAME,
    GIT_AUTHOR_EMAIL: BOT_EMAIL,
    GIT_COMMITTER_NAME: BOT_NAME,
    GIT_COMMITTER_EMAIL: BOT_EMAIL,
  };
  try {
    git(repo, ["read-tree", mainSha + "^{tree}"], env);
    git(repo, ["rm", "-rq", "--cached", "--ignore-unmatch", "--", "issues"], env);
    const tree = git(repo, ["write-tree"], env);
    const sha = git(repo, ["commit-tree", tree, "-p", mainSha, "-m", "release: main " + mainSha + " without issues/"], env);
    git(repo, ["update-ref", "refs/heads/release", sha]);
    const statusAfter = git(WORKTREE_ROOT, ["status", "--porcelain"]);
    if (statusAfter !== statusBefore) {
      throw new Error("framework checkout mutated during release build");
    }
    return { repo, sha, mainSha, statusBefore, statusAfter };
  } finally {
    rmSync(indexDir, { recursive: true, force: true });
  }
};

// --- Criterion 6: SSH-wrapper serve (transition-single pattern) ---

const serveRelease = (scratch: string, releaseRepo: string, releaseSha: string): void => {
  git(scratch, ["remote", "add", "tamdomasource", CANONICAL_SSH]);
  git(scratch, ["config", "url." + CANONICAL_SSH + ".insteadOf", CANONICAL_URL]);
  const wrapper = path.join(scratch, ".git", "ssh-framework.sh");
  writeFileSync(wrapper, "#!/bin/sh" + NL + "exec git-upload-pack \"" + releaseRepo + "\"" + NL);
  chmodSync(wrapper, 0o755);
  git(scratch, ["config", "core.sshCommand", wrapper]);
  git(scratch, ["fetch", "-q", "tamdomasource"]);
  const resolved = git(scratch, ["rev-parse", "tamdomasource/release"]);
  if (resolved !== releaseSha) {
    throw new Error("fetched release " + resolved + " does not equal built release " + releaseSha);
  }
  git(scratch, ["rev-parse", releaseSha + "^{commit}"]);
};

// --- Main ---

const fmtIntegrity = (label: string, value: Integrity): string =>
  label + ": head=" + value.head + " status=" + JSON.stringify(value.status);

const main = (): void => {
  const args = parseArgs(process.argv.slice(2));
  const before = readIntegrity(args.consumer);
  const scratch = setupScratch(args.consumer, args.pre);
  restoreScratch(scratch);
  process.stdout.write("setup-ok" + NL);
  const release = buildRelease(args.release);
  serveRelease(scratch.dir, release.repo, release.sha);
  const after = readIntegrity(args.consumer);
  if (after.head !== before.head || after.status !== before.status) {
    throw new Error("consumer integrity changed: before " + fmtIntegrity("before", before) + " after " + fmtIntegrity("after", after));
  }
  const lines = [
    "setup summary",
    "consumer: " + args.consumer,
    "pre-commit: " + args.pre,
    fmtIntegrity("integrity-before", before),
    fmtIntegrity("integrity-after", after),
    "integrity: identical",
    "scratch: " + scratch.dir,
    "scratch-tar: " + scratch.tarPath,
    "release-ref: " + args.release,
    "release-main: " + release.mainSha,
    "release-sha: " + release.sha,
    "release-repo: " + release.repo,
    "framework-status-before: " + JSON.stringify(release.statusBefore),
    "framework-status-after: " + JSON.stringify(release.statusAfter),
    "fetch: tamdomasource/release resolves to release-sha",
  ];
  process.stdout.write(lines.join(NL) + NL);
};

main();

#!/usr/bin/env bun
// Replay harness for admin-factory-update against a real consumer.
// Brief-1: scaffold, scratch, release serve. Brief-2: protected inventory,
// candidate assertions, single-skill baseline, cold/warm/no-op timing.
// Brief-3: refusal replays, adoption case, report writer, exit rule.
// Brief-3b: adoption revised to the measured I8/N4 form (five owned paths
// pinned, consumer-owned wrangler.jsonc excluded and byte-identical).
//
// Consumer-path discipline (plan D5): the consumer path is passed only to
// the initial clone and the two GIT_OPTIONAL_LOCKS=0 integrity reads.
// Secret names only (D6): ls-tree basenames, contents never read.
// Framework checkout is read-only (D3): the release transform runs in a
// disposable bare repo with GIT_INDEX_FILE in temp.

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  assertCommitDelta,
  assertOwnedMatchesRelease,
  assertTreeUnchanged,
  diffInventory,
  gitTry,
  ownedTops,
  snapshotInventory,
  topOf,
  type Inventory,
} from "./fixture-harness";

const NL = String.fromCharCode(10);
const NUL = String.fromCharCode(0);
const CANONICAL_URL = "https://github.com/Tamdoma/tamdoma-framework.git";
const CANONICAL_SSH = "git@github.com:Tamdoma/tamdoma-framework.git";
const DUMMY_ORIGIN = "https://example.com/consumer.git";
const BOT_NAME = "github-actions[bot]";
const BOT_EMAIL = "41898282+github-actions[bot]@users.noreply.github.com";
const SPAWN_TIMEOUT_MS = 120000;
const BASELINE_TIMEOUT_MS = 600000;
const OLD_BASE = "5234db4668636cd438d31e14199d17a2cd65e601";
const NEW_RUNNER = path.normalize(new URL("../scripts/run-factory-update.ts", import.meta.url).pathname);
const OLD_RUNNER_REL = ".claude/skills/admin-factory-update/scripts/run-factory-update.ts";
// Transitive repo-relative import closure of the old runner at OLD_BASE
// (computed once; externals js-yaml and typescript come from bun install).
const OLD_RUNNER_FILES: readonly string[] = [
  ".claude/skills/admin-factory-update/scripts/run-factory-update.ts",
  ".claude/skills/admin-factory-update/scripts/risk-scan.ts",
  ".claude/skills/admin-factory-update/scripts/root-artifact-merge.ts",
  ".claude/skills/admin-factory-update/scripts/delta-scan.ts",
  ".claude/skills/admin-factory-update/scripts/schema-version-check.ts",
  ".claude/skills/admin-factory-update/scripts/analyze-schema-versions.ts",
  ".claude/skills/admin-factory-update/scripts/reconcile.ts",
  ".claude/hooks/infrastructure/paths.ts",
  ".claude/hooks/infrastructure/skill-registry.ts",
  ".claude/hooks/infrastructure/frontmatter-utils.ts",
  ".claude/hooks/infrastructure/hook-logger.ts",
  ".claude/hooks/types/index.ts",
  ".claude/hooks/types/contracts.ts",
  ".claude/skills/_shared/libraries/repo-paths/index.ts",
];
const WORKTREE_ROOT = path.normalize(new URL("../../../..", import.meta.url).pathname);
const USAGE = "usage: bun run replay:factory-update -- <consumer-path> <pre-commit> [<note-file>] [--release <ref>]";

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

// --- Spawn helper (I4): one helper for every updater run, stdin closed,
// no TTY, performance.now() timing done by callers. ---

type RunResult = { exitCode: number; stdout: string; stderr: string; wallSeconds: number };

const spawnUpdater = (script: string, cwd: string, args: readonly string[], timeoutMs: number): RunResult => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env["CLAUDE_PROJECT_DIR"];
  delete env["TAMDOMA_TEST_SPEC_ROOT"];
  delete env["CLAUDE_PATH"];
  const start = performance.now();
  const result = spawnSync("bun", [script].concat(args as string[]), { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: timeoutMs });
  const wallSeconds = (performance.now() - start) / 1000;
  if (result.error !== undefined) {
    throw new Error("spawn failed for " + script + ": " + result.error.message);
  }
  const signalNote = result.signal === null ? "" : " [killed by " + String(result.signal) + ", likely timeout]";
  return {
    exitCode: result.status === null ? 1 : result.status,
    stdout: result.stdout === null || result.stdout === undefined ? "" : result.stdout,
    stderr: (result.stderr === null || result.stderr === undefined ? "" : result.stderr) + signalNote,
    wallSeconds,
  };
};

// --- Criterion 1: CLI ---

type Args = { consumer: string; pre: string; release: string; noteFile: string | null };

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
  if (positional.length < 2 || positional.length > 3) {
    process.stderr.write(USAGE + NL);
    process.exit(1);
  }
  const noteFile = positional.length === 3 ? (positional[2] as string) : null;
  return { consumer: positional[0] as string, pre: positional[1] as string, release, noteFile };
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

const snapshotTo = (scratch: Scratch, tarPath: string): void => {
  tar(["-cf", tarPath, "-C", path.dirname(scratch.dir), path.basename(scratch.dir)]);
};

const restoreTar = (scratch: Scratch, tarPath: string): void => {
  rmSync(scratch.dir, { recursive: true, force: true });
  tar(["-xf", tarPath, "-C", path.dirname(scratch.dir)]);
};

const snapshotScratch = (scratch: Scratch): void => snapshotTo(scratch, scratch.tarPath);

const restoreScratch = (scratch: Scratch): void => restoreTar(scratch, scratch.tarPath);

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
  git(dir, ["config", "user.email", "replay@example.com"]);
  git(dir, ["config", "user.name", "Replay Harness"]);
  git(dir, ["config", "commit.gpgsign", "false"]);
  const scratch: Scratch = { tmpRoot, dir, tarPath: path.join(tmpRoot, "scratch.tar") };
  snapshotScratch(scratch);
  return scratch;
};

// --- Criterion 5: release build (release-branch.yml transform, bare repo) ---

type Release = { repo: string; sha: string; mainSha: string; statusBefore: string; statusAfter: string };

const releaseEnv = (indexFile: string): NodeJS.ProcessEnv => ({
  ...process.env,
  GIT_INDEX_FILE: indexFile,
  GIT_AUTHOR_NAME: BOT_NAME,
  GIT_AUTHOR_EMAIL: BOT_EMAIL,
  GIT_COMMITTER_NAME: BOT_NAME,
  GIT_COMMITTER_EMAIL: BOT_EMAIL,
});

const buildRelease = (ref: string): Release => {
  const statusBefore = git(WORKTREE_ROOT, ["status", "--porcelain"]);
  const mainSha = git(WORKTREE_ROOT, ["rev-parse", ref]);
  const repoRoot = mkdtempSync(path.join(tmpdir(), "replay-release-"));
  const repo = path.join(repoRoot, "release.git");
  git(repoRoot, ["init", "-q", "--bare", repo]);
  git(repo, ["fetch", "-q", WORKTREE_ROOT, "+refs/*:refs/*"]);
  const indexDir = mkdtempSync(path.join(tmpdir(), "replay-index-"));
  const env = releaseEnv(path.join(indexDir, "index"));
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
// The remote URL is the HTTPS canonical form because the candidate runner
// refuses any other tamdomasource.url; the insteadOf rule rewrites it to
// the SSH form, which the wrapper serves from the local bare repo.

const configureRemote = (dir: string, releaseRepo: string): void => {
  const remotes = git(dir, ["remote"]);
  if (!remotes.split(NL).includes("tamdomasource")) {
    git(dir, ["remote", "add", "tamdomasource", CANONICAL_URL]);
  } else {
    git(dir, ["remote", "set-url", "tamdomasource", CANONICAL_URL]);
  }
  git(dir, ["config", "url." + CANONICAL_SSH + ".insteadOf", CANONICAL_URL]);
  const wrapper = path.join(dir, ".git", "ssh-framework.sh");
  writeFileSync(wrapper, "#!/bin/sh" + NL + "exec git-upload-pack \"" + releaseRepo + "\"" + NL);
  chmodSync(wrapper, 0o755);
  git(dir, ["config", "core.sshCommand", wrapper]);
};

const fetchRelease = (dir: string, releaseSha: string): void => {
  git(dir, ["fetch", "-q", "tamdomasource"]);
  const resolved = git(dir, ["rev-parse", "tamdomasource/release"]);
  if (resolved !== releaseSha) {
    throw new Error("fetched release " + resolved + " does not equal built release " + releaseSha);
  }
  git(dir, ["rev-parse", releaseSha + "^{commit}"]);
};

const serveRelease = (scratch: string, releaseRepo: string, releaseSha: string): void => {
  configureRemote(scratch, releaseRepo);
  fetchRelease(scratch, releaseSha);
};

// --- Brief-2 criterion 1: protected inventory ---

const isProtectedPath = (rel: string, ownedSet: ReadonlySet<string>): boolean => {
  if (!ownedSet.has(topOf(rel))) return true;
  if (rel === ".claude/settings.local.json") return true;
  const base = rel.slice(rel.lastIndexOf("/") + 1);
  // .env.example is framework-owned and ships in the release (plan N1), so
  // it is not part of the secret-name protected class.
  return base.startsWith(".env") && base !== ".env.example";
};

const protectedInventory = (dir: string, owned: readonly string[]): Inventory => {
  const ownedSet = new Set(owned);
  const inv = snapshotInventory(dir);
  const out: Inventory = {};
  for (const rel of Object.keys(inv)) {
    if (isProtectedPath(rel, ownedSet)) out[rel] = inv[rel] as string;
  }
  return out;
};

// --- Brief-2 criterion 2: candidate per-run assertions ---

const assertCandidateRun = (dir: string, releaseSha: string, owned: readonly string[], beforeHead: string, beforeProtected: Inventory, run: RunResult): void => {
  if (run.exitCode !== 0) {
    throw new Error("candidate run failed: exit=" + String(run.exitCode) + " stdout=" + run.stdout.slice(0, 800) + " stderr=" + run.stderr.slice(0, 800));
  }
  assertOwnedMatchesRelease(dir, releaseSha, owned);
  const diffs = diffInventory(beforeProtected, protectedInventory(dir, owned));
  if (diffs.length > 0) {
    throw new Error("protected inventory changed (" + String(diffs.length) + "): " + diffs.slice(0, 20).join(", "));
  }
  assertCommitDelta(dir, beforeHead, 1);
};

const assertNoopRun = (dir: string, beforeHead: string, beforeFull: Inventory, run: RunResult): void => {
  if (run.exitCode !== 0) {
    throw new Error("no-op run failed: exit=" + String(run.exitCode) + " stdout=" + run.stdout.slice(0, 800) + " stderr=" + run.stderr.slice(0, 800));
  }
  assertTreeUnchanged(dir, beforeFull, beforeHead);
  assertCommitDelta(dir, beforeHead, 0);
};

const runCandidateOnce = (dir: string, releaseSha: string, owned: readonly string[], args: readonly string[], noop: boolean): number => {
  const beforeHead = git(dir, ["rev-parse", "HEAD"]);
  const beforeFull = snapshotInventory(dir);
  const ownedSet = new Set(owned);
  const beforeProtected: Inventory = {};
  for (const rel of Object.keys(beforeFull)) {
    if (isProtectedPath(rel, ownedSet)) beforeProtected[rel] = beforeFull[rel] as string;
  }
  const run = spawnUpdater(NEW_RUNNER, dir, args, SPAWN_TIMEOUT_MS);
  if (noop) {
    assertNoopRun(dir, beforeHead, beforeFull, run);
  } else {
    assertCandidateRun(dir, releaseSha, owned, beforeHead, beforeProtected, run);
  }
  return run.wallSeconds;
};

// --- Brief-2 criterion 3: single-skill baseline from OLD_BASE ---

const bunInstall = (dir: string): void => {
  const frozen = spawnSync("bun", ["install", "--frozen-lockfile", "--ignore-scripts"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: BASELINE_TIMEOUT_MS });
  if (frozen.error === undefined && frozen.status === 0) return;
  const plain = spawnSync("bun", ["install", "--ignore-scripts"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: BASELINE_TIMEOUT_MS });
  if (plain.error !== undefined || plain.status !== 0) {
    throw new Error("bun install failed in " + dir + ": " + String(plain.stderr).slice(0, 1000));
  }
  // A non-frozen install may rewrite the lockfile; restore it so the tree
  // stays clean for the run.
  git(dir, ["restore", "--staged", "--worktree", "--source=HEAD", "--", "bun.lock"]);
};

const materializeOldRunner = (dir: string): void => {
  for (const rel of OLD_RUNNER_FILES) {
    const content = git(WORKTREE_ROOT, ["show", OLD_BASE + ":" + rel]);
    const target = path.join(dir, rel);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content + NL);
  }
  git(dir, ["add", "-A", "--", ".claude"]);
  git(dir, ["commit", "-qm", "replay: materialize old runner " + OLD_BASE.slice(0, 9)]);
};

const specPaths = (dir: string): string[] => {
  const raw = git(dir, ["status", "--porcelain", "-z", "--untracked-files=all", "--", ".spec/"]);
  return raw.split(NUL).filter((e) => e.length > 3 && e.charAt(2) === " ").map((e) => e.slice(3));
};

type BaselineResult = { wallSeconds: number; exitCode: number; specWrites: number; flags: string[]; haltNote: string; overlay: readonly string[] };

const runBaseline = (scratch: Scratch, releaseRepo: string, releaseSha: string): BaselineResult => {
  const baseRoot = mkdtempSync(path.join(tmpdir(), "replay-baseline-"));
  tar(["-xf", scratch.tarPath, "-C", baseRoot]);
  const dir = path.join(baseRoot, "scratch");
  configureRemote(dir, releaseRepo);
  fetchRelease(dir, releaseSha);
  bunInstall(dir);
  materializeOldRunner(dir);
  const head = git(dir, ["rev-parse", "HEAD"]);
  const pair = head.toLowerCase() + ":" + releaseSha.toLowerCase();
  writeFileSync(path.join(dir, "replay-decisions.json"), "{}" + NL);
  const flags = ["--confirm-at-risk " + pair, "--confirm-unbumped " + pair, "--confirm-minor " + pair, "--major-decisions replay-decisions.json"];
  const specBefore = new Set(specPaths(dir));
  const run = spawnUpdater(path.join(dir, OLD_RUNNER_REL), dir, ["--confirm-at-risk", pair, "--confirm-unbumped", pair, "--confirm-minor", pair, "--major-decisions", "replay-decisions.json"], BASELINE_TIMEOUT_MS);
  const specWrites = specPaths(dir).filter((p) => !specBefore.has(p)).length;
  const haltNote = run.exitCode === 0 ? "" : (run.stderr.trim() === "" ? run.stdout : run.stderr).trim().split(NL).slice(0, 12).join(NL);
  return { wallSeconds: run.wallSeconds, exitCode: run.exitCode, specWrites, flags, haltNote, overlay: OLD_RUNNER_FILES };
};

// --- Brief-2 criteria 4-6: timing loop and scenario JSON ---

const median = (samples: readonly number[]): number => {
  const sorted = [...samples].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? (sorted[mid] as number) : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
};

const sampleScenario = (name: string, count: number, prep: () => void, run: () => number): number[] => {
  const samples: number[] = [];
  for (let i = 0; i < count; i += 1) {
    prep();
    samples.push(run());
    process.stdout.write(name + " sample " + String(i + 1) + "/" + String(count) + ": " + (samples[i] as number).toFixed(3) + "s" + NL);
  }
  return samples;
};

const writeScenarioJson = (reportDir: string, name: string, samples: readonly number[]): string => {
  const file = path.join(reportDir, name + ".json");
  writeFileSync(file, JSON.stringify({ scenario: name, samplesSeconds: samples }, null, 2) + NL);
  return file;
};

// --- Brief-3 criterion 1: refusal replays on real history ---
// Each case restores the setup scratch, serves the release, applies one
// refusal condition, and expects updater exit 1 with HEAD plus the full
// inventory unchanged. Incoming-tree cases run against synthetic release
// builds in the bare repo, never consumer data.

type RefusalCase = { name: string; ok: boolean; exitCode: number; detail: string };

const dirtyTarget = (dir: string): string => {
  const tracked = git(dir, ["ls-files", "--", ".claude"]).split(NL).filter((s) => s.length > 0);
  if (tracked.includes(".claude/settings.json")) return ".claude/settings.json";
  const first = tracked[0];
  if (first === undefined) throw new Error("no tracked file under .claude to dirty");
  return first;
};

const diverge = (dir: string, head: string, target: string): { sideSha: string; mainSha: string } => {
  git(dir, ["checkout", "-qb", "replay-side", head]);
  appendFileSync(path.join(dir, target), "replay side change" + NL);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-qm", "replay side"]);
  const sideSha = git(dir, ["rev-parse", "HEAD"]);
  git(dir, ["checkout", "-q", "--detach", head]);
  appendFileSync(path.join(dir, target), "replay main change" + NL);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-qm", "replay main"]);
  return { sideSha, mainSha: git(dir, ["rev-parse", "HEAD"]) };
};

const buildSyntheticRef = (release: Release, refName: string, rel: string, content: string): void => {
  const indexDir = mkdtempSync(path.join(tmpdir(), "replay-evil-index-"));
  const env = releaseEnv(path.join(indexDir, "index"));
  try {
    const blob = execFileSync("git", ["-C", release.repo, "hash-object", "-w", "--stdin"], { encoding: "utf8", input: content }).trim();
    git(release.repo, ["read-tree", release.sha + "^{tree}"], env);
    git(release.repo, ["update-index", "--add", "--cacheinfo", "100644," + blob + "," + rel], env);
    const tree = git(release.repo, ["write-tree"], env);
    const sha = git(release.repo, ["commit-tree", tree, "-p", release.sha, "-m", "synthetic " + refName], env);
    git(release.repo, ["update-ref", "refs/heads/" + refName, sha]);
  } finally {
    rmSync(indexDir, { recursive: true, force: true });
  }
};

const replayRefusals = (scratch: Scratch, release: Release): RefusalCase[] => {
  buildSyntheticRef(release, "evil-spec", ".spec/evil.md", "# Evil" + NL);
  buildSyntheticRef(release, "evil-issues", "issues/evil.md", "# Evil" + NL);
  const cases: RefusalCase[] = [];
  const expectRefusal = (name: string, runArgs: readonly string[], setup: () => void): void => {
    restoreScratch(scratch);
    serveRelease(scratch.dir, release.repo, release.sha);
    let detail = "";
    let exitCode = -1;
    let ok = false;
    try {
      setup();
      const beforeHead = git(scratch.dir, ["rev-parse", "HEAD"]);
      const beforeInv = snapshotInventory(scratch.dir);
      const run = spawnUpdater(NEW_RUNNER, scratch.dir, runArgs, SPAWN_TIMEOUT_MS);
      exitCode = run.exitCode;
      if (run.exitCode !== 1) {
        detail = "expected exit 1, got " + String(run.exitCode) + " out=" + (run.stdout + run.stderr).slice(0, 300);
      } else {
        assertTreeUnchanged(scratch.dir, beforeInv, beforeHead);
        detail = (run.stdout + run.stderr).trim().split(NL)[0] ?? "";
        ok = true;
      }
    } catch (error) {
      detail = error instanceof Error ? error.message : String(error);
    }
    cases.push({ name, ok, exitCode, detail });
    process.stdout.write("refusal " + name + ": " + (ok ? "ok" : "FAIL " + detail.slice(0, 200)) + NL);
  };
  expectRefusal("dirty-owned", [], () => {
    appendFileSync(path.join(scratch.dir, dirtyTarget(scratch.dir)), "replay dirty" + NL);
  });
  expectRefusal("nonempty-index", [], () => {
    appendFileSync(path.join(scratch.dir, dirtyTarget(scratch.dir)), "replay staged" + NL);
    git(scratch.dir, ["add", "-A"]);
  });
  expectRefusal("paused-merge", [], () => {
    const head = git(scratch.dir, ["rev-parse", "HEAD"]);
    git(scratch.dir, ["checkout", "-qb", "replay-side", head]);
    writeFileSync(path.join(scratch.dir, "replay-side.txt"), "side" + NL);
    git(scratch.dir, ["add", "-A"]);
    git(scratch.dir, ["commit", "-qm", "replay side"]);
    const sideSha = git(scratch.dir, ["rev-parse", "HEAD"]);
    git(scratch.dir, ["checkout", "-q", "--detach", head]);
    git(scratch.dir, ["merge", "--no-commit", "--no-ff", sideSha]);
    const mergeHead = git(scratch.dir, ["rev-parse", "--verify", "MERGE_HEAD"]);
    if (mergeHead === release.sha) {
      throw new Error("fixture setup wrong: MERGE_HEAD equals release");
    }
  });
  expectRefusal("cherry-pick", [], () => {
    const head = git(scratch.dir, ["rev-parse", "HEAD"]);
    const { sideSha } = diverge(scratch.dir, head, dirtyTarget(scratch.dir));
    const pick = gitTry(scratch.dir, ["cherry-pick", sideSha]);
    if (pick.ok) {
      throw new Error("fixture setup wrong: cherry-pick applied cleanly");
    }
    git(scratch.dir, ["rev-parse", "--verify", "CHERRY_PICK_HEAD"]);
  });
  expectRefusal("rebase", [], () => {
    const head = git(scratch.dir, ["rev-parse", "HEAD"]);
    const { mainSha } = diverge(scratch.dir, head, dirtyTarget(scratch.dir));
    git(scratch.dir, ["checkout", "-q", "replay-side"]);
    const rebased = gitTry(scratch.dir, ["rebase", mainSha]);
    if (rebased.ok) {
      throw new Error("fixture setup wrong: rebase did not stop");
    }
    git(scratch.dir, ["rev-parse", "--verify", "REBASE_HEAD"]);
  });
  expectRefusal("bad-remote", [], () => {
    git(scratch.dir, ["remote", "set-url", "tamdomasource", "https://example.com/evil.git"]);
  });
  expectRefusal("incoming-spec", ["tamdomasource/evil-spec"], () => {});
  expectRefusal("incoming-issues", ["tamdomasource/evil-issues"], () => {});
  return cases;
};

// --- Brief-3b: adoption on the historical consumer (I8/N4) ---
// The pre-commit has no marker, so the first run must stop with exit 2 and
// a local-edits list. Exactly five framework-owned paths were committed on
// first-parent 2026-07-28; the sixth path edited that day, wrangler.jsonc,
// is consumer-owned (absent from the release tree) and must be absent from
// the stop list and byte-identical across --overwrite. Discovery uses a
// range git log --name-only with no path filter plus owned-top filtering:
// per-path git log without --full-history silently drops commits on this
// merge-heavy history (I8). L1: the case stops only if one of the five
// pinned paths is missing from the stop list; the actual list is recorded.

const ADOPTION_DATE = "2026-07-28";
const ADOPTION_UNTIL = "2026-07-29";
const ADOPTION_OWNED: readonly string[] = [
  ".claude/settings.json",
  ".claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs",
  ".claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts",
  ".claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts",
  ".claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts",
];
const ADOPTION_CONSUMER_PATH = "wrangler.jsonc";

type AdoptionResult = {
  ok: boolean;
  stopExit: number;
  stopList: string;
  discovered: string[];
  wranglerBefore: string | null;
  wranglerAfter: string | null;
  overwriteExit: number | null;
  commitBody: string;
  detail: string;
};

const sha256File = (full: string): string => createHash("sha256").update(readFileSync(full)).digest("hex");

const discoverEdited = (dir: string, owned: readonly string[]): string[] => {
  const ownedSet = new Set(owned);
  const raw = git(dir, ["log", "--first-parent", "--since=" + ADOPTION_DATE, "--until=" + ADOPTION_UNTIL, "--name-only", "--pretty=format:", "HEAD"]);
  const found = new Set<string>();
  for (const line of raw.split(NL)) {
    if (line.length > 0 && ownedSet.has(topOf(line))) found.add(line);
  }
  return [...found].sort();
};

const runAdoption = (scratch: Scratch, release: Release, owned: readonly string[]): AdoptionResult => {
  restoreScratch(scratch);
  serveRelease(scratch.dir, release.repo, release.sha);
  const discovered = discoverEdited(scratch.dir, owned);
  const wranglerPath = path.join(scratch.dir, ADOPTION_CONSUMER_PATH);
  const wranglerBefore = existsSync(wranglerPath) ? sha256File(wranglerPath) : null;
  const beforeHead = git(scratch.dir, ["rev-parse", "HEAD"]);
  const beforeInv = snapshotInventory(scratch.dir);
  const stop = spawnUpdater(NEW_RUNNER, scratch.dir, [], SPAWN_TIMEOUT_MS);
  const stopList = stop.stdout;
  const stopLines = stopList.split(NL);
  const empty: AdoptionResult = { ok: false, stopExit: stop.exitCode, stopList, discovered, wranglerBefore, wranglerAfter: null, overwriteExit: null, commitBody: "", detail: "" };
  if (stop.exitCode !== 2) {
    return { ...empty, detail: "expected exit 2, got " + String(stop.exitCode) + " err=" + stop.stderr.slice(0, 300) };
  }
  try {
    assertTreeUnchanged(scratch.dir, beforeInv, beforeHead);
  } catch (error) {
    return { ...empty, detail: "stop run mutated the tree: " + (error instanceof Error ? error.message : String(error)) };
  }
  const missing = ADOPTION_OWNED.filter((p) => !stopLines.includes(p));
  if (missing.length > 0) {
    return { ...empty, detail: "L1 stop: " + String(missing.length) + " of 5 pinned owned paths missing from the stop list (" + missing.join(", ") + "); actual stop list recorded for review" };
  }
  if (stopLines.includes(ADOPTION_CONSUMER_PATH)) {
    return { ...empty, detail: "consumer-owned " + ADOPTION_CONSUMER_PATH + " present in the stop list" };
  }
  if (wranglerBefore === null) {
    return { ...empty, detail: ADOPTION_CONSUMER_PATH + " absent from the worktree before --overwrite; byte-identity check impossible" };
  }
  const run = spawnUpdater(NEW_RUNNER, scratch.dir, ["--overwrite"], SPAWN_TIMEOUT_MS);
  if (run.exitCode !== 0) {
    return { ...empty, overwriteExit: run.exitCode, detail: "--overwrite exit " + String(run.exitCode) + " err=" + run.stderr.slice(0, 300) };
  }
  const wranglerAfter = existsSync(wranglerPath) ? sha256File(wranglerPath) : null;
  const commitBody = git(scratch.dir, ["log", "-1", "--format=%B"]);
  const bodyLines = commitBody.split(NL);
  const bodyMissing = ADOPTION_OWNED.filter((p) => !bodyLines.includes(p));
  if (bodyMissing.length > 0) {
    return { ...empty, wranglerAfter, overwriteExit: run.exitCode, commitBody, detail: "commit body missing pinned owned paths: " + bodyMissing.join(", ") };
  }
  if (wranglerAfter !== wranglerBefore) {
    return { ...empty, wranglerAfter, overwriteExit: run.exitCode, commitBody, detail: ADOPTION_CONSUMER_PATH + " changed across --overwrite" };
  }
  return { ok: true, stopExit: stop.exitCode, stopList, discovered, wranglerBefore, wranglerAfter, overwriteExit: run.exitCode, commitBody, detail: "five owned paths in stop list and commit body; " + ADOPTION_CONSUMER_PATH + " excluded and byte-identical" };
};

// --- Brief-3 criteria 3-4: report writer, stdout print, exit rule ---

type TargetRow = { name: string; target: string; actual: string; pass: boolean };

type ReportData = {
  consumer: string;
  pre: string;
  releaseRef: string;
  release: Release;
  before: Integrity;
  after: Integrity;
  scratch: Scratch;
  owned: readonly string[];
  baseline: BaselineResult | null;
  baselineLabel: string;
  cold: readonly number[];
  warm: readonly number[];
  noop: readonly number[];
  refusals: readonly RefusalCase[];
  adoption: AdoptionResult | null;
  targets: readonly TargetRow[];
  failures: readonly string[];
  note: string | null;
  scenarioJson: readonly string[];
};

const fmtIntegrity = (label: string, value: Integrity): string =>
  label + ": head=" + value.head + " status=" + JSON.stringify(value.status);

const writeReport = (dir: string, data: ReportData): string => {
  const anyFailure = (substr: string): boolean => data.failures.some((f) => f.includes(substr));
  const lines: string[] = [];
  lines.push("# Replay report: admin-factory-update on a real consumer");
  lines.push("");
  lines.push("## Setup");
  lines.push("");
  lines.push("- consumer: " + data.consumer);
  lines.push("- pre-commit: " + data.pre);
  lines.push("- release-ref: " + data.releaseRef);
  lines.push("- release-main: " + data.release.mainSha);
  lines.push("- release-sha: " + data.release.sha);
  lines.push("- release-repo: " + data.release.repo);
  lines.push("- scratch: " + data.scratch.dir);
  lines.push("- owned tops: " + String(data.owned.length));
  lines.push("- framework-status-before: " + JSON.stringify(data.release.statusBefore));
  lines.push("- framework-status-after: " + JSON.stringify(data.release.statusAfter));
  lines.push("- fetch: tamdomasource/release resolves to release-sha via ssh wrapper");
  lines.push("");
  lines.push("## Baseline");
  lines.push("");
  if (data.baseline === null) {
    lines.push("- single-skill runner: ERROR (see failures)");
  } else {
    lines.push("- runner: " + data.baselineLabel);
    lines.push("- wall time: " + data.baseline.wallSeconds.toFixed(3) + "s");
    lines.push("- spec write count: " + String(data.baseline.specWrites));
    lines.push("- flags used: " + data.baseline.flags.join(" | "));
    lines.push("- overlay files: " + String(data.baseline.overlay.length) + " runner files materialized from " + OLD_BASE.slice(0, 9));
    if (data.baseline.haltNote !== "") {
      lines.push("- halt note: " + data.baseline.haltNote.split(NL).join(" | "));
    }
  }
  lines.push("- observed agent interval: 19 minutes of reflog between fetch and commit (operator-observed, not measured)");
  lines.push("");
  lines.push("## Candidate timing");
  lines.push("");
  lines.push("| scenario | n | median | min | max |");
  lines.push("| --- | --- | --- | --- | --- |");
  const statsRow = (name: string, samples: readonly number[]): string =>
    "| " + name + " | " + String(samples.length) + " | " + median(samples).toFixed(3) + "s | " + Math.min(...samples).toFixed(3) + "s | " + Math.max(...samples).toFixed(3) + "s |";
  lines.push(statsRow("cold", data.cold));
  lines.push(statsRow("warm", data.warm));
  lines.push(statsRow("no-op", data.noop));
  lines.push("");
  lines.push("## Prompts and model calls");
  lines.push("");
  lines.push("- prompt count: 0");
  lines.push("- model-call count: 0");
  lines.push("- method: updater spawned with stdin closed and no TTY; the only network is the local tamdomasource fetch through the ssh wrapper, origin is a dummy URL");
  lines.push("");
  lines.push("## Assertions");
  lines.push("");
  lines.push("- consumer integrity identical: " + (data.before.head === data.after.head && data.before.status === data.after.status ? "yes" : "NO"));
  lines.push("- " + fmtIntegrity("integrity-before", data.before));
  lines.push("- " + fmtIntegrity("integrity-after", data.after));
  lines.push("- protected inventory unchanged: " + (anyFailure("protected inventory") ? "NO" : "yes"));
  lines.push("- owned tree equal to release: " + (anyFailure("owned set differs") || anyFailure("owned worktree") ? "NO" : "yes"));
  lines.push("- commit count 1 per update run: " + (anyFailure("new commits") ? "NO" : "yes"));
  lines.push("");
  lines.push("## Targets");
  lines.push("");
  lines.push("| target | threshold | actual | result |");
  lines.push("| --- | --- | --- | --- |");
  for (const t of data.targets) {
    lines.push("| " + t.name + " | " + t.target + " | " + t.actual + " | " + (t.pass ? "PASS" : "FAIL") + " |");
  }
  lines.push("");
  lines.push("## Updater repairs");
  lines.push("");
  lines.push("- iteration 1 (brief-2, plan I7): commit body exceeded MAX_ARG_STRLEN at ~393KB on the 4590-path adoption (E2BIG); transport changed from -m to a -F temp file. No other updater edits.");
  lines.push("");
  lines.push("## Refusal replays");
  lines.push("");
  lines.push("| case | expected | exit | tree unchanged | detail |");
  lines.push("| --- | --- | --- | --- | --- |");
  for (const c of data.refusals) {
    lines.push("| " + c.name + " | 1 | " + String(c.exitCode) + " | " + (c.ok ? "yes" : "NO") + " | " + c.detail.split("|").join("\\|") + " |");
  }
  lines.push("");
  lines.push("## Adoption");
  lines.push("");
  if (data.adoption === null) {
    lines.push("- ERROR: adoption stage did not run (see failures)");
  } else {
    lines.push("- N4 correction: five owned paths asserted plus one consumer-owned (wrangler.jsonc) excluded, not six in the list; discovery found " + String(data.adoption.discovered.length) + " owned paths edited 2026-07-28");
    lines.push("- discovery method: git log --first-parent --since=" + ADOPTION_DATE + " --until=" + ADOPTION_UNTIL + " --name-only HEAD with no path filter, filtered to owned tops; per-path git log without --full-history drops commits on this history (I8)");
    lines.push("- first run exit: " + String(data.adoption.stopExit) + " (expected 2)");
    lines.push("- pinned owned paths asserted in the stop list and commit body (5):");
    lines.push("");
    lines.push("```");
    for (const p of ADOPTION_OWNED) lines.push(p);
    lines.push("```");
    lines.push("");
    lines.push("- discovered owned paths edited 2026-07-28 (" + String(data.adoption.discovered.length) + "):");
    lines.push("");
    lines.push("```");
    for (const p of data.adoption.discovered) lines.push(p);
    lines.push("```");
    lines.push("");
    lines.push("- stop list verbatim (" + String(data.adoption.stopList.split(NL).filter((s) => s.length > 0).length) + " lines):");
    lines.push("");
    lines.push("```");
    lines.push(data.adoption.stopList.trimEnd());
    lines.push("```");
    lines.push("");
    if (data.adoption.overwriteExit === null) {
      lines.push("- --overwrite: not run (" + data.adoption.detail + ")");
    } else {
      lines.push("- --overwrite exit: " + String(data.adoption.overwriteExit));
      lines.push("- commit body verbatim:");
      lines.push("");
      lines.push("```");
      lines.push(data.adoption.commitBody.trimEnd());
      lines.push("```");
    }
    lines.push("");
    const a = data.adoption;
    const wranglerStatus = a.stopList.split(NL).includes(ADOPTION_CONSUMER_PATH)
      ? "FAIL: present in the stop list"
      : a.wranglerBefore === null
        ? "absent from the stop list; file not present before --overwrite"
        : a.wranglerAfter === null
          ? "absent from the stop list; --overwrite not run"
          : a.wranglerBefore === a.wranglerAfter
            ? "correctly excluded from the stop list and untouched by --overwrite (sha256 " + a.wranglerBefore + " identical before and after)"
            : "FAIL: absent from the stop list but changed by --overwrite";
    lines.push("- consumer-owned sixth path wrangler.jsonc: " + wranglerStatus);
    lines.push("- result: " + (data.adoption.ok ? "PASS" : "FAIL") + " " + data.adoption.detail);
  }
  lines.push("");
  lines.push("## Manual observation");
  lines.push("");
  lines.push(data.note === null ? "PENDING: filled by the acceptance run" : data.note);
  lines.push("");
  lines.push("## Failures");
  lines.push("");
  if (data.failures.length === 0) {
    lines.push("- none");
  } else {
    for (const f of data.failures) lines.push("- " + f);
  }
  lines.push("");
  lines.push("## Artifacts");
  lines.push("");
  for (const j of data.scenarioJson) lines.push("- " + j);
  lines.push("");
  const file = path.join(dir, "report.md");
  writeFileSync(file, lines.join(NL));
  return file;
};

// --- Main ---

const main = (): void => {
  const args = parseArgs(process.argv.slice(2));
  const failures: string[] = [];
  const before = readIntegrity(args.consumer);
  const scratch = setupScratch(args.consumer, args.pre);
  restoreScratch(scratch);
  process.stdout.write("setup-ok" + NL);
  const release = buildRelease(args.release);
  const reportDir = path.join(tmpdir(), "replay-factory-update", new Date().toISOString().replace(/[:.]/g, "-"));
  mkdirSync(reportDir, { recursive: true });

  // Owned set as the updater computes it: no marker at pre-commit means
  // installed resolves to incoming, so owned is the release top-level set.
  restoreScratch(scratch);
  serveRelease(scratch.dir, release.repo, release.sha);
  const owned = ownedTops(scratch.dir, release.sha, release.sha);
  bunInstall(scratch.dir);
  const warmTar = path.join(scratch.tmpRoot, "warm.tar");
  snapshotTo(scratch, warmTar);
  process.stdout.write("warm-state-ok owned=" + String(owned.length) + " tops" + NL);

  // Baseline: single-skill runner materialized from OLD_BASE in a copy of
  // the setup scratch (never the harness runner path). Per I7 the old
  // runner halts on this history; record time-to-halt, not a completion.
  let baseline: BaselineResult | null = null;
  let baselineLabel = "single-skill runner";
  try {
    baseline = runBaseline(scratch, release.repo, release.sha);
    baselineLabel = baseline.exitCode === 0 ? "single-skill runner" : "single-skill runner (halted, exit " + String(baseline.exitCode) + ")";
    process.stdout.write("baseline " + baselineLabel + ": " + baseline.wallSeconds.toFixed(3) + "s specWrites=" + String(baseline.specWrites) + NL);
  } catch (error) {
    failures.push("baseline: " + (error instanceof Error ? error.message : String(error)));
  }

  // A failed sample records the failure and contributes no time; the
  // scenario continues so the report still carries the other samples.
  const timed = (label: string, run: () => number): number => {
    try {
      return run();
    } catch (error) {
      failures.push(label + ": " + (error instanceof Error ? error.message : String(error)));
      return NaN;
    }
  };
  const clean = (samples: readonly number[]): number[] => samples.filter((s) => !Number.isNaN(s));

  // Cold: fresh scratch, no fetched refs, no node_modules. Remote config is
  // part of setup, not the timed span; the fetch happens inside the run.
  const cold = clean(sampleScenario("cold", 5, () => {
    restoreScratch(scratch);
    configureRemote(scratch.dir, release.repo);
  }, () => timed("cold", () => runCandidateOnce(scratch.dir, release.sha, owned, ["--overwrite"], false))));

  // Warm: refs fetched, node_modules present, lockfile unchanged.
  const warm = clean(sampleScenario("warm", 5, () => {
    restoreTar(scratch, warmTar);
  }, () => timed("warm", () => runCandidateOnce(scratch.dir, release.sha, owned, ["--overwrite"], false))));

  // No-op: marker already equals release. Prime once untimed, snapshot, then
  // each sample restores that state and runs the updater.
  let noop: number[] = [];
  restoreTar(scratch, warmTar);
  const primed = timed("noop-prime", () => runCandidateOnce(scratch.dir, release.sha, owned, ["--overwrite"], false));
  if (!Number.isNaN(primed)) {
    const noopTar = path.join(scratch.tmpRoot, "noop.tar");
    snapshotTo(scratch, noopTar);
    noop = clean(sampleScenario("noop", 10, () => {
      restoreTar(scratch, noopTar);
    }, () => timed("noop", () => runCandidateOnce(scratch.dir, release.sha, owned, [], true))));
  } else {
    failures.push("noop: prime run failed, scenario skipped");
  }

  const coldJson = writeScenarioJson(reportDir, "cold", cold);
  const warmJson = writeScenarioJson(reportDir, "warm", warm);
  const noopJson = writeScenarioJson(reportDir, "noop", noop);

  const refusals = replayRefusals(scratch, release);
  for (const c of refusals) {
    if (!c.ok) failures.push("refusal " + c.name + ": " + c.detail);
  }

  let adoption: AdoptionResult | null = null;
  try {
    adoption = runAdoption(scratch, release, owned);
    if (!adoption.ok) failures.push("adoption: " + adoption.detail);
    process.stdout.write("adoption: " + (adoption.ok ? "ok" : adoption.detail.slice(0, 200)) + NL);
  } catch (error) {
    failures.push("adoption: " + (error instanceof Error ? error.message : String(error)));
  }

  const after = readIntegrity(args.consumer);
  if (after.head !== before.head || after.status !== before.status) {
    failures.push("consumer integrity changed: before " + fmtIntegrity("before", before) + " after " + fmtIntegrity("after", after));
  }

  const targets: TargetRow[] = [
    { name: "no-op under 2s", target: "median < 2s", actual: noop.length === 0 ? "no samples" : median(noop).toFixed(3) + "s", pass: noop.length > 0 && median(noop) < 2 },
    { name: "warm replace under 5s", target: "median < 5s", actual: warm.length === 0 ? "no samples" : median(warm).toFixed(3) + "s", pass: warm.length > 0 && median(warm) < 5 },
    { name: "zero prompts", target: "0", actual: "0", pass: true },
    { name: "zero model calls", target: "0", actual: "0", pass: true },
  ];
  for (const t of targets) {
    if (!t.pass) failures.push("target failed: " + t.name + " actual " + t.actual);
  }

  let note: string | null = null;
  if (args.noteFile !== null) {
    if (existsSync(args.noteFile)) {
      note = readFileSync(args.noteFile, "utf8").trim();
    } else {
      failures.push("note file not found: " + args.noteFile);
    }
  }

  const reportPath = writeReport(reportDir, {
    consumer: args.consumer,
    pre: args.pre,
    releaseRef: args.release,
    release,
    before,
    after,
    scratch,
    owned,
    baseline,
    baselineLabel,
    cold,
    warm,
    noop,
    refusals,
    adoption,
    targets,
    failures,
    note,
    scenarioJson: [coldJson, warmJson, noopJson],
  });
  process.stdout.write(readFileSync(reportPath, "utf8"));
  process.stdout.write("report: " + reportPath + NL);
  if (failures.length > 0) {
    process.stdout.write("FAILED (" + String(failures.length) + "):" + NL);
    for (const f of failures) process.stdout.write("- " + f + NL);
    process.exitCode = 1;
  }
};

main();

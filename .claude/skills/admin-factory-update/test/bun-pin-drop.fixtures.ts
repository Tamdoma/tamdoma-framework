#!/usr/bin/env bun
// drop-bun-pin criterion 3: a consumer at the recorded published release
// 16d679d841 (release for main 07d7438ba6), installed with --ignore-scripts
// so its node_modules holds the placeholder bun.exe and no ffmpeg binary,
// is updated by the live runner to a release built from the leaf head. The
// dropped bun package disappears from node_modules and node_modules/.bin,
// ffmpeg-static's trusted install script delivers its binary, and
// `bun run framework:update --check` starts and exits 0 on system bun.
// Real npm registry and binary downloads; free, no identity (design F1).

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  CANONICAL_URL,
  DUMMY_ORIGIN,
  MARKER,
  assertCommitDelta,
  assertMarker,
  assertOwnedMatchesRelease,
  git,
  ownedFiles,
  publishRelease,
  runRunnerWithGenesis,
  WORKTREE_ROOT,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
// The recorded published release: the broken starting state the consumer
// updates from. Pinned, not discovered: a fresh clone holds the object
// (full object store copy) but no refs/remotes/origin/release — remote-
// tracking refs are not cloned, so resolving the caller's origin/release
// fails outside a worktree that fetched it (B's F1).
const PUBLISHED_RELEASE: string = "16d679d841006c0f235cd8fa9ad7a153f105e2e9";
const RELEASE_GENESIS: string = "b8026b2b444f4c860851be637ad91b706f0a4ac7";
const SPAWN_TIMEOUT_MS: number = 600000;

const tmpRoot: string = mkdtempSync(path.join(tmpdir(), "bun-pin-drop-"));
const frameworkDir: string = path.join(tmpRoot, "framework");
const consumerDir: string = path.join(tmpRoot, "consumer");

const spawn = (cmd: readonly string[], cwd: string): { exitCode: number; stdout: string; stderr: string } => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env["CLAUDE_PROJECT_DIR"];
  delete env["TAMDOMA_TEST_SPEC_ROOT"];
  delete env["CLAUDE_PATH"];
  const r = spawnSync(cmd[0] as string, cmd.slice(1), { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: SPAWN_TIMEOUT_MS });
  if (r.error !== undefined) {
    throw new Error("spawn failed for " + (cmd[0] as string) + ": " + r.error.message);
  }
  return {
    exitCode: r.status === null ? 1 : r.status,
    stdout: r.stdout === null || r.stdout === undefined ? "" : String(r.stdout),
    stderr: r.stderr === null || r.stderr === undefined ? "" : String(r.stderr),
  };
};

// Framework clone of the live worktree: the old release chain ends at the
// published release on origin/release; a local release ref carries it as
// publishRelease's chain parent.
git(tmpRoot, ["clone", "-q", WORKTREE_ROOT, frameworkDir]);
git(frameworkDir, ["config", "user.email", "fixtures@example.com"]);
git(frameworkDir, ["config", "user.name", "Fixture Runner"]);
git(frameworkDir, ["config", "commit.gpgsign", "false"]);
// A fresh clone carries every object of the worktree but no remote-
// tracking refs; the recorded release commit is present by SHA. A shallow
// clone lacks it and fails loudly here with a named error.
if (git(frameworkDir, ["cat-file", "-t", PUBLISHED_RELEASE]) !== "commit") {
  throw new Error("published release object missing from this clone (shallow checkout?): " + PUBLISHED_RELEASE);
}
const publishedRelease: string = PUBLISHED_RELEASE;
git(frameworkDir, ["update-ref", "refs/heads/release", publishedRelease]);
// publishRelease builds refs/heads/release from local branch main: point
// main at the cloned leaf head (the clone checks out the worktree branch).
git(frameworkDir, ["checkout", "-qB", "main", "HEAD"]);
const leafRelease: string = publishRelease(frameworkDir);
if (leafRelease === publishedRelease) {
  throw new Error("fixture setup wrong: leaf release equals the published release (leaf head carries no change over the published release)");
}

// Consumer at the published release, marker tracked as an updater commit,
// broken-state install with --ignore-scripts.
git(tmpRoot, ["clone", "-q", frameworkDir, consumerDir]);
git(consumerDir, ["checkout", "-q", "--detach", publishedRelease]);
git(consumerDir, ["config", "user.email", "fixtures@example.com"]);
git(consumerDir, ["config", "user.name", "Fixture Runner"]);
git(consumerDir, ["config", "commit.gpgsign", "false"]);
git(consumerDir, ["remote", "remove", "origin"]);
git(consumerDir, ["remote", "add", "tamdomasource", CANONICAL_URL]);
git(consumerDir, ["config", "url." + frameworkDir + ".insteadOf", CANONICAL_URL]);
git(consumerDir, ["remote", "add", "origin", DUMMY_ORIGIN]);
writeFileSync(path.join(consumerDir, MARKER), publishedRelease + NL);
git(consumerDir, ["add", "--", MARKER]);
git(consumerDir, ["commit", "-qm", "framework: update to release " + publishedRelease + " (install marker)"]);
const pre: string = git(consumerDir, ["rev-parse", "HEAD"]);

const installed = spawn(["bun", "install", "--frozen-lockfile", "--ignore-scripts"], consumerDir);
if (installed.exitCode !== 0) {
  throw new Error("broken-state install failed: " + installed.stderr.slice(0, 1000));
}
const bunExe: string = path.join(consumerDir, "node_modules/bun/bin/bun.exe");
const ffmpegBin: string = path.join(consumerDir, "node_modules/ffmpeg-static/ffmpeg");
if (!existsSync(path.join(consumerDir, "node_modules/bun")) || !existsSync(bunExe)) {
  throw new Error("fixture setup wrong: bun package not installed before the update");
}
const placeholder = spawnSync(bunExe, ["--version"], { cwd: consumerDir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: SPAWN_TIMEOUT_MS });
if (placeholder.error === undefined && placeholder.status === 0) {
  throw new Error("fixture setup wrong: bun.exe is a real binary before the update, expected the placeholder");
}
if (!existsSync(path.join(consumerDir, "node_modules/.bin/bun"))) {
  throw new Error("fixture setup wrong: .bin/bun missing before the update");
}
if (existsSync(ffmpegBin)) {
  throw new Error("fixture setup wrong: ffmpeg binary present before the update");
}
git(consumerDir, ["fetch", "-q", "tamdomasource"]);

// The update rebuilds node_modules under the leaf lock.
const owned: string[] = ownedFiles(consumerDir, publishedRelease, leafRelease);
const updated = runRunnerWithGenesis(consumerDir, [], RELEASE_GENESIS);
if (updated.exitCode !== 0) {
  throw new Error("update run failed: exit=" + String(updated.exitCode) + " err=" + updated.stderr.slice(0, 1000));
}
// Criterion: the dropped bun package is gone from node_modules and .bin.
if (existsSync(path.join(consumerDir, "node_modules/bun")) || existsSync(path.join(consumerDir, "node_modules/.bin/bun"))) {
  throw new Error("dropped bun package still installed after the update");
}
// Criterion: ffmpeg-static's trusted install script ran.
if (!existsSync(ffmpegBin)) {
  throw new Error("ffmpeg-static binary missing after the update");
}
// Criterion: bun run resolves system bun and the check starts and exits 0.
const check = spawn(["bun", "run", "framework:update", "--", "--check"], consumerDir);
if (check.exitCode !== 0) {
  throw new Error("bun run framework:update --check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 500) + " err=" + check.stderr.slice(0, 800));
}
assertOwnedMatchesRelease(consumerDir, leafRelease, owned);
assertMarker(consumerDir, leafRelease);
assertCommitDelta(consumerDir, pre, 1);
rmSync(tmpRoot, { recursive: true, force: true });
process.stdout.write("bun-pin-drop-ok\n");

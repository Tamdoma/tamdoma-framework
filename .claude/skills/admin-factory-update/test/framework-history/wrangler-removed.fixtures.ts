#!/usr/bin/env bun
// pages-wrangler-home done-criterion 2: the #590 workaround state — the
// installed release and the consumer HEAD both declare wrangler 4.54.0,
// the incoming release does not. `framework:update --check` exits 0 and
// its `shared: package.json` line lists dep.wrangler under removed=.
//
// Live-clone shape (project-wrangler.fixtures.ts): the consumer pins the
// release built from PIN_COMMIT (the #590 pin commit), so installed ==
// HEAD == wrangler 4.54.0, and the incoming leaf release drops the name.
// --check previews without staging, so no install runs.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  CANONICAL_URL,
  DUMMY_ORIGIN,
  MARKER,
  WORKTREE_ROOT,
  cloneSharedFramework,
  git,
  publishFixtureRelease,
  publishRelease,
  requirePinned,
} from "../fixture-harness";

const NL = String.fromCharCode(10);
const GENESIS_RUNNER = path.join(WORKTREE_ROOT, ".claude/skills/admin-factory-update/test/run-with-genesis.ts");
const PIN_COMMIT = "9646c4ba8899e8a835f230d962b3fe9d0ac4b6dc";
const SPAWN_TIMEOUT_MS = 600000;

const tmpRoot = mkdtempSync(path.join(tmpdir(), "wrangler-removed-"));
const frameworkDir = path.join(tmpRoot, "framework");
const consumerDir = path.join(tmpRoot, "consumer");

const spawn = (cmd: readonly string[], cwd: string): { exitCode: number; stdout: string; stderr: string } => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env["CLAUDE_PROJECT_DIR"];
  delete env["TAMDOMA_TEST_SPEC_ROOT"];
  delete env["CLAUDE_PATH"];
  delete env["TAMDOMA_WRANGLER_ROOT"];
  // The preview lists every changed release path before the shared package.json line.
  const r = spawnSync(cmd[0] as string, cmd.slice(1), { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: SPAWN_TIMEOUT_MS, maxBuffer: Infinity });
  if (r.error !== undefined) {
    throw new Error("spawn failed for " + cmd.join(" ") + ": " + r.error.message);
  }
  return {
    exitCode: r.status === null ? 1 : r.status,
    stdout: r.stdout === null || r.stdout === undefined ? "" : String(r.stdout),
    stderr: r.stderr === null || r.stderr === undefined ? "" : String(r.stderr),
  };
};

// Framework clone at the leaf head. The installed release is built from
// the #590 pin commit so the consumer's release and HEAD both carry
// wrangler 4.54.0; the incoming release publishes the leaf head, which
// drops the root devDependencies.wrangler.
cloneSharedFramework(frameworkDir, "HEAD");
requirePinned(frameworkDir, [PIN_COMMIT]);
// buildReleaseCommit reads refs/heads/main, not the checkout; a checked-out
// branch refuses update, so detach first, move main to the pin commit for
// the old release, then back to the leaf head for the incoming release.
const leafHead = git(frameworkDir, ["rev-parse", "main"]);
git(frameworkDir, ["checkout", "-q", "--detach", PIN_COMMIT]);
git(frameworkDir, ["update-ref", "refs/heads/main", PIN_COMMIT]);
const oldReleaseSha = publishRelease(frameworkDir);
git(frameworkDir, ["update-ref", "refs/heads/main", leafHead]);
git(frameworkDir, ["checkout", "-q", "main"]);
const leafRelease = publishFixtureRelease(frameworkDir);

// Consumer at the pin release: checkout the release tree, marker it as
// the installed release, commit. HEAD and installed both hold wrangler
// 4.54.0 — the workaround state this fixture reproduces.
git(tmpRoot, ["clone", "-q", "--shared", frameworkDir, consumerDir]);
git(consumerDir, ["checkout", "-q", "--detach", oldReleaseSha]);
git(consumerDir, ["config", "user.email", "fixtures@example.com"]);
git(consumerDir, ["config", "user.name", "Fixture Runner"]);
git(consumerDir, ["config", "commit.gpgsign", "false"]);
git(consumerDir, ["remote", "remove", "origin"]);
git(consumerDir, ["remote", "add", "tamdomasource", CANONICAL_URL]);
git(consumerDir, ["config", "url." + frameworkDir + ".insteadOf", CANONICAL_URL]);
git(consumerDir, ["remote", "add", "origin", DUMMY_ORIGIN]);
git(consumerDir, ["fetch", "-q", "tamdomasource"]);

const markerPath = path.join(consumerDir, MARKER);
mkdirSync(path.dirname(markerPath), { recursive: true });
writeFileSync(markerPath, oldReleaseSha + NL);
git(consumerDir, ["add", "--", MARKER]);
git(consumerDir, ["commit", "-qm", "framework: update to release " + oldReleaseSha + " (install marker)"]);

const check = spawn(["bun", GENESIS_RUNNER, "--genesis", PIN_COMMIT, "--check"], consumerDir);
if (check.exitCode !== 0) {
  throw new Error("--check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 500) + " err=" + check.stderr.slice(0, 800));
}
const pkgLine = check.stdout.split(NL).find((line) => line.startsWith("shared: package.json ")) ?? "";
if (!pkgLine.includes("removed=dep.wrangler")) {
  throw new Error("--check package.json line does not list dep.wrangler under removed=: " + JSON.stringify(pkgLine));
}
process.stdout.write("wrangler-removed-ok release=" + leafRelease + NL);
rmSync(tmpRoot, { recursive: true, force: true });

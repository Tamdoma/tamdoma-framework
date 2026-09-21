#!/usr/bin/env bun
// Single-skill consumer from framework commit 5234db466: the old updater runs
// from the old checkout, halts after its merge, and the new script completes
// through the abort exception.
// NOTE: the live runner path is resolved locally in this file; the harness
// runner constant is never imported here (plan C5).

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  CANONICAL_URL,
  DUMMY_ORIGIN,
  SEED_LINE,
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  assertOwnedMatchesRelease,
  assertTreeUnchanged,
  git,
  mergeHeadOf,
  ownedTops,
  publishRelease,
  snapshotInventory,
} from "./fixture-harness";

const NL = String.fromCharCode(10);
const LIVE_ROOT = path.normalize(new URL("../../../..", import.meta.url).pathname);
const NEW_RUNNER = path.join(LIVE_ROOT, ".claude/skills/admin-factory-update/scripts/run-factory-update.ts");
const OLD_BASE = "5234db4668636cd438d31e14199d17a2cd65e601";
const CANONICAL_SSH = "git@github.com:Tamdoma/tamdoma-framework.git";

const tmpRoot = mkdtempSync(path.join(tmpdir(), "factory-transition-"));
const frameworkDir = path.join(tmpRoot, "framework");
const consumerDir = path.join(tmpRoot, "consumer");

const spawnBun = (script: string, cwd: string, args: readonly string[]): { exitCode: number; stdout: string; stderr: string } => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env["CLAUDE_PROJECT_DIR"];
  delete env["TAMDOMA_TEST_SPEC_ROOT"];
  delete env["CLAUDE_PATH"];
  const result = spawnSync("bun", [script].concat(args as string[]), { cwd, env, encoding: "utf8", timeout: 600000 });
  if (result.error !== undefined) {
    throw new Error("spawn failed: " + result.error.message);
  }
  return {
    exitCode: result.status === null ? 1 : result.status,
    stdout: result.stdout === null || result.stdout === undefined ? "" : String(result.stdout),
    stderr: result.stderr === null || result.stderr === undefined ? "" : String(result.stderr),
  };
};

// Framework at the old base, advanced with an unbumped schema change.
git(tmpRoot, ["clone", "-q", LIVE_ROOT, frameworkDir]);
git(frameworkDir, ["checkout", "-q", "-B", "main", OLD_BASE]);
git(frameworkDir, ["config", "user.email", "fixtures@example.com"]);
git(frameworkDir, ["config", "user.name", "Fixture Runner"]);
git(frameworkDir, ["config", "commit.gpgsign", "false"]);
const schemaRel = ".claude/schemas/config.schema.yaml";
const schemaOld = readFileSync(path.join(frameworkDir, schemaRel), "utf8");
if (!schemaOld.includes('version: "1.0.0"')) {
  throw new Error("fixture setup wrong: base schema version moved");
}
writeFileSync(path.join(frameworkDir, schemaRel), schemaOld.replace("Validates config.md frontmatter", "Validates config.md frontmatter (transition edit)"));
git(frameworkDir, ["add", "-A"]);
git(frameworkDir, ["commit", "-qm", "framework transition release"]);
const releaseSha = publishRelease(frameworkDir);

// Consumer from the old base with old dependencies installed for the old run.
mkdirSync(path.dirname(consumerDir), { recursive: true });
git(path.dirname(consumerDir), ["clone", "-q", frameworkDir, consumerDir]);
git(consumerDir, ["reset", "--hard", "-q", OLD_BASE]);
git(consumerDir, ["config", "user.email", "fixtures@example.com"]);
git(consumerDir, ["config", "user.name", "Fixture Runner"]);
git(consumerDir, ["config", "commit.gpgsign", "false"]);
git(consumerDir, ["remote", "remove", "origin"]);
// The old runner resolves insteadOf when reading the remote URL, so it needs
// the SSH canonical form plus an ssh wrapper; the new runner needs the exact
// HTTPS form. Configure for the old run first, switch before the new run.
git(consumerDir, ["remote", "add", "tamdomasource", CANONICAL_SSH]);
git(consumerDir, ["config", "url." + CANONICAL_SSH + ".insteadOf", CANONICAL_URL]);
const wrapper = path.join(consumerDir, ".git", "ssh-framework.sh");
writeFileSync(wrapper, "#!/bin/sh" + NL + "exec git-upload-pack \"" + frameworkDir + "\"" + NL);
chmodSync(wrapper, 0o755);
git(consumerDir, ["config", "core.sshCommand", wrapper]);
git(consumerDir, ["remote", "add", "origin", DUMMY_ORIGIN]);
git(consumerDir, ["fetch", "-q", "tamdomasource"]);
const preOld = git(consumerDir, ["rev-parse", "HEAD"]);
const beforeOld = snapshotInventory(consumerDir);
const installed = spawnSync("bun", ["install", "--ignore-scripts"], { cwd: consumerDir, encoding: "utf8", timeout: 600000 });
if ((installed.status === null ? 1 : installed.status) !== 0) {
  throw new Error("old-dependency install failed: " + String(installed.stderr).slice(0, 500));
}

// Start the old process from the old checkout: it merges, then halts on the
// unbumped schema with the merge paused.
const oldRunner = path.join(consumerDir, ".claude/skills/admin-factory-update/scripts/run-factory-update.ts");
const oldRun = spawnBun(oldRunner, consumerDir, []);
if (oldRun.exitCode !== 2) {
  throw new Error("old run exit=" + String(oldRun.exitCode) + " stdout=" + oldRun.stdout.slice(0, 800) + " stderr=" + oldRun.stderr.slice(0, 800));
}
const oldJson = JSON.parse(oldRun.stdout) as { halt?: { key?: string } };
if (oldJson.halt === undefined || oldJson.halt.key !== "unbumped-schema") {
  throw new Error("old run halt key wrong: " + oldRun.stdout.slice(0, 500));
}
const paused = mergeHeadOf(consumerDir);
if (paused === null || paused !== releaseSha.toLowerCase()) {
  throw new Error("MERGE_HEAD " + String(paused) + " does not equal release " + releaseSha);
}
process.stdout.write("old-halted-ok\n");

// Back to a scratch consumer: the new script proves dependency-freedom.
rmSync(path.join(consumerDir, "node_modules"), { recursive: true, force: true });
if (existsSync(path.join(consumerDir, "node_modules"))) {
  throw new Error("node_modules still present");
}
// Switch the remote to the HTTPS canonical form the new runner requires.
git(consumerDir, ["remote", "set-url", "tamdomasource", CANONICAL_URL]);
git(consumerDir, ["config", "--unset", "core.sshCommand"]);
git(consumerDir, ["config", "--unset", "url." + CANONICAL_SSH + ".insteadOf"]);
git(consumerDir, ["config", "url." + frameworkDir + ".insteadOf", CANONICAL_URL]);
git(consumerDir, ["fetch", "-q", "tamdomasource"]);

// New script without flags: aborts the release merge, then stops on the
// first-adoption comparison with the seed-issue list.
const stopped = spawnBun(NEW_RUNNER, consumerDir, []);
if (stopped.exitCode !== 2) {
  throw new Error("expected stop exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500));
}
if (!stopped.stdout.includes(SEED_LINE)) {
  throw new Error("stop output missing seed line: " + JSON.stringify(stopped.stdout.slice(0, 500)));
}
if (mergeHeadOf(consumerDir) !== null) {
  throw new Error("abort exception did not clear MERGE_HEAD");
}
assertTreeUnchanged(consumerDir, beforeOld, preOld);
process.stdout.write("abort-stop-ok\n");

// New script with --overwrite completes the adoption.
const owned = ownedTops(consumerDir, releaseSha, releaseSha);
const done = spawnBun(NEW_RUNNER, consumerDir, ["--overwrite"]);
if (done.exitCode !== 0) {
  throw new Error("overwrite run failed: exit=" + String(done.exitCode) + " err=" + done.stderr.slice(0, 800));
}
assertOutsideOwnedUnchanged(beforeOld, snapshotInventory(consumerDir), owned);
assertOwnedMatchesRelease(consumerDir, releaseSha, owned);
assertMarker(consumerDir, releaseSha);
assertCommitDelta(consumerDir, preOld, 1);
const subject = git(consumerDir, ["log", "-1", "--format=%s"]);
if (!subject.startsWith("framework: update to release " + releaseSha)) {
  throw new Error("unexpected subject: " + subject);
}
rmSync(tmpRoot, { recursive: true, force: true });
process.stdout.write("transition-single-ok\n");

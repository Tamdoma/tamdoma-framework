#!/usr/bin/env bun
// Five-skill consumer from framework commit fe45d4f07: the old chain starts
// from the old checkout, the new script completes the adoption, and the
// legacy forward now completes through the new runner.
// NOTE: the live runner path is resolved locally in this file; the harness
// runner constant is never imported here (plan C5).

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  CANONICAL_URL,
  DUMMY_ORIGIN,
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  assertOwnedMatchesRelease,
  assertTreeUnchanged,
  git,
  ownedFiles,
  publishRelease,
  snapshotInventory,
} from "./fixture-harness";
import { fileURLToPath } from "node:url";

const NL = String.fromCharCode(10);
const LIVE_ROOT = path.normalize(fileURLToPath(new URL("../../../..", import.meta.url)));
const GENESIS_RUNNER = path.join(LIVE_ROOT, ".claude/skills/admin-factory-update/test/run-with-genesis.ts");
const OLD_BASE = "fe45d4f0798d447d30f6fa5098c018f02c595d56";
const FORWARD_LINE = "Framework update complete. Every remaining step of this legacy skill is superseded; stop here.";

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

// Framework at the old base; the release overlays the live updater tree.
git(tmpRoot, ["clone", "-q", LIVE_ROOT, frameworkDir]);
git(frameworkDir, ["checkout", "-q", "-B", "main", OLD_BASE]);
git(frameworkDir, ["config", "user.email", "fixtures@example.com"]);
git(frameworkDir, ["config", "user.name", "Fixture Runner"]);
git(frameworkDir, ["config", "commit.gpgsign", "false"]);
const liveFactory = path.join(LIVE_ROOT, ".claude/skills/admin-factory-update");
const fwFactory = path.join(frameworkDir, ".claude/skills/admin-factory-update");
rmSync(fwFactory, { recursive: true, force: true });
cpSync(liveFactory, fwFactory, { recursive: true });
cpSync(
  path.join(LIVE_ROOT, ".claude/skills/admin-schema-sync/SKILL.md"),
  path.join(frameworkDir, ".claude/skills/admin-schema-sync/SKILL.md"),
);
cpSync(
  path.join(LIVE_ROOT, ".claude/skills/admin-apply-framework-update/SKILL.md"),
  path.join(frameworkDir, ".claude/skills/admin-apply-framework-update/SKILL.md"),
);
cpSync(
  path.join(LIVE_ROOT, ".claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts"),
  path.join(frameworkDir, ".claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts"),
);
// New-shape release: the framework .gitignore carries its marker block
// (D3); the consumer's old-shape copy adopts it on the first run.
const giRel = ".gitignore";
const giPath = path.join(frameworkDir, giRel);
const giOld = readFileSync(giPath, "utf8");
const giHead = giOld.endsWith(NL) ? giOld : giOld + NL;
writeFileSync(giPath, "# >>> tamdoma-framework >>>" + NL + giHead + "# <<< tamdoma-framework <<<" + NL);
git(frameworkDir, ["add", "-A"]);
git(frameworkDir, ["commit", "-qm", "framework transition release"]);
const releaseSha = publishRelease(frameworkDir);

// Scratch consumer from the old base: no node_modules anywhere below.
mkdirSync(path.dirname(consumerDir), { recursive: true });
git(path.dirname(consumerDir), ["clone", "-q", frameworkDir, consumerDir]);
git(consumerDir, ["reset", "--hard", "-q", OLD_BASE]);
git(consumerDir, ["config", "user.email", "fixtures@example.com"]);
git(consumerDir, ["config", "user.name", "Fixture Runner"]);
git(consumerDir, ["config", "commit.gpgsign", "false"]);
git(consumerDir, ["remote", "remove", "origin"]);
git(consumerDir, ["remote", "add", "tamdomasource", CANONICAL_URL]);
git(consumerDir, ["config", "url." + frameworkDir + ".insteadOf", CANONICAL_URL]);
git(consumerDir, ["remote", "add", "origin", DUMMY_ORIGIN]);
git(consumerDir, ["fetch", "-q", "tamdomasource"]);
const pre = git(consumerDir, ["rev-parse", "HEAD"]);
const before = snapshotInventory(consumerDir);
if (existsSync(path.join(consumerDir, "node_modules"))) {
  throw new Error("scratch consumer must not contain node_modules");
}

// Start the old chain from the old checkout: the standalone delta-scan works.
const oldDelta = path.join(consumerDir, ".claude/skills/admin-factory-update/scripts/run-delta-scan.ts");
const deltaRun = spawnBun(oldDelta, consumerDir, [pre, pre]);
if (deltaRun.exitCode !== 0) {
  throw new Error("old delta-scan exit=" + String(deltaRun.exitCode) + " err=" + deltaRun.stderr.slice(0, 500));
}
process.stdout.write("old-delta-ok\n");

// The old merge forward cannot run without installed dependencies.
const oldForward = path.join(consumerDir, ".claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts");
const forwardAttempt = spawnBun(oldForward, consumerDir, []);
if (forwardAttempt.exitCode === 0) {
  throw new Error("old forward unexpectedly succeeded");
}
assertTreeUnchanged(consumerDir, before, pre);
process.stdout.write("old-forward-blocked-ok\n");

// New script through the genesis entry completes the first adoption.
const owned = ownedFiles(consumerDir, releaseSha, releaseSha);
// The adopted .gitignore legitimately differs from release bytes, so it
// joins only the outside-unchanged owned list, not the release match.
const ownedPlusShared = owned.concat([".gitignore"]);
const done = spawnBun(GENESIS_RUNNER, consumerDir, ["--genesis", OLD_BASE]);
if (done.exitCode !== 0) {
  throw new Error("adoption run failed: exit=" + String(done.exitCode) + " out=" + done.stdout.slice(0, 500) + " err=" + done.stderr.slice(0, 800));
}
// The retired rule removes verbatim shipped files absent from the live
// tree; run-delta-scan.ts shipped at the old base and exists nowhere now,
// and release-workflow-strip dropped release-branch.yml from releases, so
// both removals are the allowed outside-owned changes.
const afterAdopt = snapshotInventory(consumerDir);
if (afterAdopt[".claude/skills/admin-factory-update/scripts/run-delta-scan.ts"] !== undefined) {
  throw new Error("retired run-delta-scan.ts survived adoption");
}
if (afterAdopt[".github/workflows/release-branch.yml"] !== undefined) {
  throw new Error("retired release-branch.yml survived adoption");
}
const ownedPlusRetired = ownedPlusShared.concat([
  ".claude/skills/admin-factory-update/scripts/run-delta-scan.ts",
  ".github/workflows/release-branch.yml",
]);
assertOutsideOwnedUnchanged(before, afterAdopt, ownedPlusRetired);
assertOwnedMatchesRelease(consumerDir, releaseSha, owned);
assertMarker(consumerDir, releaseSha);
assertCommitDelta(consumerDir, pre, 1);
const adopted = git(consumerDir, ["rev-parse", "HEAD"]);
process.stdout.write("adopted-ok\n");

// The consumer's forward now completes through the new runner.
const newForward = path.join(consumerDir, ".claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts");
const forwardRun = spawnBun(newForward, consumerDir, []);
if (forwardRun.exitCode !== 0) {
  throw new Error("forward exit=" + String(forwardRun.exitCode) + " err=" + forwardRun.stderr.slice(0, 500));
}
if (!forwardRun.stdout.includes(FORWARD_LINE)) {
  throw new Error("forward output missing completion line: " + JSON.stringify(forwardRun.stdout.slice(0, 400)));
}
assertCommitDelta(consumerDir, adopted, 0);
process.stdout.write("forward-ok\n");

// Markerless adoption never removes (plan D4): the old run-delta-scan.ts
// stays behind as consumer state, so the deleted-entry fail-safe step is
// gone rather than asserted.
rmSync(tmpRoot, { recursive: true, force: true });
process.stdout.write("transition-five-ok\n");

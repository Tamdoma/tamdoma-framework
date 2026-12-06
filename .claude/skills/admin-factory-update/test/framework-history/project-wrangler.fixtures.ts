#!/usr/bin/env bun
// pages-wrangler-home done-criteria 1, 4 and the scratch half of 6.
//
// C1: a markerless root site at OLD_BASE (an installed tree without
// wrangler) carrying its own devDependencies.wrangler ^4.125.0 updates to
// the leaf release — exit 0 with the site's own spec kept (before this
// leaf: exit 1 on the dep.wrangler owned-name refusal, issue #692).
//
// C4 (rewritten by wrangler-self-install): the same consumer's first pages
// preflight after the update installs the tool folder from the shipped
// manifest and lock with no operator step — `assertWranglerVersion` exits
// 0, the install line names the folder and the pinned version, and
// node_modules/.bin/wrangler --version reports the real 4.54.0 pin under a
// wrangler-free PATH; the site's own node_modules/wrangler/bin/wrangler.js
// is byte-identical across the update; a second `framework:update --check`
// exits 0.
//
// C6 scratch: a clone of the leaf head with the tool folder's
// node_modules installed passes `skills:scan` and `lint`.
//
// Shape follows the prior project-wrangler fixture: clone the live tree,
// publish a release with the real builder, seed a consumer at OLD_BASE,
// adopt via the genesis entry, probe the tool binary under env -i.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { CANONICAL_URL, DUMMY_ORIGIN, SPAWN_TIMEOUT_MS, WORKTREE_ROOT, cloneSharedFramework, git, publishOldStyleFixtureRelease, requirePinned } from "../fixture-harness";

const NL = String.fromCharCode(10);
const GENESIS_RUNNER = path.join(WORKTREE_ROOT, ".claude/skills/admin-factory-update/test/run-with-genesis.ts");
const RUNNER = path.join(WORKTREE_ROOT, ".claude/skills/admin-factory-update/scripts/run-factory-update.ts");
const OLD_BASE = "5234db4668636cd438d31e14199d17a2cd65e601";
const TOOL_REL = path.join(".claude", "tools", "pages-wrangler");
const SITE_WRANGLER_REL = path.join("node_modules", "wrangler", "bin", "wrangler.js");
const tmpRoot = mkdtempSync(path.join(tmpdir(), "pages-wrangler-home-"));
const frameworkDir = path.join(tmpRoot, "framework");
const consumerDir = path.join(tmpRoot, "consumer");

const spawnBun = (argv: readonly string[], cwd: string, extraEnv: Record<string, string> = {}): { exitCode: number; stdout: string; stderr: string } => {
  const env: NodeJS.ProcessEnv = { ...process.env, ...extraEnv };
  delete env["CLAUDE_PROJECT_DIR"];
  delete env["TAMDOMA_TEST_SPEC_ROOT"];
  delete env["CLAUDE_PATH"];
  delete env["TAMDOMA_WRANGLER_ROOT"];
  const result = spawnSync(argv[0] as string, argv.slice(1), { cwd, env, encoding: "utf8", timeout: SPAWN_TIMEOUT_MS });
  if (result.error !== undefined) {
    throw new Error("spawn failed for " + argv.join(" ") + ": " + result.error.message);
  }
  return {
    exitCode: result.status === null ? 1 : result.status,
    stdout: result.stdout === null || result.stdout === undefined ? "" : String(result.stdout),
    stderr: result.stderr === null || result.stderr === undefined ? "" : String(result.stderr),
  };
};

// PATH holds bun and node but no wrangler anywhere: the binary under test
// is the only resolution candidate.
const wranglerlessPath = ["/usr/bin", path.dirname(process.execPath), path.dirname(Bun.which("node") ?? "/usr/bin/node")]
  .filter((dir, index, dirs) => dirs.indexOf(dir) === index)
  .join(path.delimiter);

// Framework clone at the leaf head; the release holds the real manifest,
// lockfile and the new .claude/tools/pages-wrangler package.
cloneSharedFramework(frameworkDir, "HEAD");
requirePinned(frameworkDir, [OLD_BASE]);
const releaseSha = publishOldStyleFixtureRelease(frameworkDir);

// Consumer at the old base (no wrangler in the installed tree), then the
// workaround state: the site declares its own wrangler range, installs it
// (real registry) and commits. No marker: the genesis walk adopts it.
git(tmpRoot, ["clone", "-q", "--shared", frameworkDir, consumerDir]);
git(consumerDir, ["reset", "--hard", "-q", OLD_BASE]);
git(consumerDir, ["config", "user.email", "fixtures@example.com"]);
git(consumerDir, ["config", "user.name", "Fixture Runner"]);
git(consumerDir, ["config", "commit.gpgsign", "false"]);
git(consumerDir, ["remote", "remove", "origin"]);
git(consumerDir, ["remote", "add", "tamdomasource", CANONICAL_URL]);
git(consumerDir, ["config", "url." + frameworkDir + ".insteadOf", CANONICAL_URL]);
git(consumerDir, ["remote", "add", "origin", DUMMY_ORIGIN]);

const consumerPkgPath = path.join(consumerDir, "package.json");
const consumerPkg = JSON.parse(readFileSync(consumerPkgPath, "utf8")) as { devDependencies: Record<string, string> };
consumerPkg.devDependencies["wrangler"] = "^4.125.0";
writeFileSync(consumerPkgPath, JSON.stringify(consumerPkg, null, 2) + NL);
const seedInstall = spawnBun(["bun", "install"], consumerDir);
if (seedInstall.exitCode !== 0) {
  throw new Error("consumer seed install failed: " + seedInstall.stderr.slice(0, 1000));
}
const siteBinBefore = path.join(consumerDir, SITE_WRANGLER_REL);
if (!existsSync(siteBinBefore)) {
  throw new Error("fixture setup wrong: site wrangler not installed before the update");
}
const siteBinHashBefore = createHash("sha256").update(readFileSync(siteBinBefore)).digest("hex");
git(consumerDir, ["add", "-A"]);
git(consumerDir, ["commit", "-qm", "consumer declares its own wrangler range"]);
git(consumerDir, ["fetch", "-q", "tamdomasource"]);

// Criterion 1: the update exits 0 and the site's own wrangler spec is kept.
const done = spawnBun(["bun", GENESIS_RUNNER, "--genesis", OLD_BASE], consumerDir);
if (done.exitCode !== 0) {
  throw new Error("update run failed: exit=" + String(done.exitCode) + " out=" + done.stdout.slice(0, 500) + " err=" + done.stderr.slice(0, 800));
}
const updatedPkg = JSON.parse(readFileSync(consumerPkgPath, "utf8")) as { devDependencies: Record<string, string> };
if (updatedPkg.devDependencies["wrangler"] !== "^4.125.0") {
  throw new Error("site wrangler spec changed by the update: " + JSON.stringify(updatedPkg.devDependencies["wrangler"]));
}
process.stdout.write("consumer-updated-ok release=" + releaseSha + NL);

// Criterion 4a (rewritten by wrangler-self-install): the updated consumer's
// tool folder holds the shipped package.json and bun.lock but no
// node_modules. The first pages preflight installs from them itself and
// passes: the probe imports the consumer's own updated libraries, bound by
// CLAUDE_PROJECT_DIR, and must exit 0 after printing the install line that
// names the folder and the pinned version. The hand-run install of the old
// 4b is gone: the self-install is the one real registry install of the tool
// folder.
const toolDirAbs = path.join(consumerDir, TOOL_REL);
if (!existsSync(path.join(toolDirAbs, "package.json"))) {
  throw new Error("updated consumer missing the tool folder manifest");
}
if (!existsSync(path.join(toolDirAbs, "bun.lock"))) {
  throw new Error("updated consumer missing the tool folder lockfile");
}
if (existsSync(path.join(toolDirAbs, "node_modules"))) {
  throw new Error("fixture setup wrong: tool node_modules present before the preflight");
}
const probeScript =
  'const { assertWranglerVersion } = await import("./.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts");\n' +
  'await assertWranglerVersion("4.54.0");\n';
const preflight = spawnBun(["bun", "-e", probeScript], consumerDir, { CLAUDE_PROJECT_DIR: consumerDir });
if (preflight.exitCode !== 0) {
  throw new Error("preflight failed to self-install and pass: exit=" + String(preflight.exitCode) + " out=" + preflight.stdout.slice(0, 500) + " err=" + preflight.stderr.slice(0, 800));
}
const installLine = "installing wrangler 4.54.0 into " + toolDirAbs;
if (!preflight.stdout.includes(installLine) && !preflight.stderr.includes(installLine)) {
  throw new Error("preflight passed without the install line " + JSON.stringify(installLine) + ": " + (preflight.stdout + preflight.stderr).slice(0, 800));
}
const toolBin = path.join(toolDirAbs, "node_modules", ".bin", "wrangler");
if (!existsSync(toolBin)) {
  throw new Error("self-install produced no node_modules/.bin/wrangler");
}
const version = spawnSync("/usr/bin/env", ["-i", "PATH=" + wranglerlessPath, toolBin, "--version"], { encoding: "utf8", timeout: SPAWN_TIMEOUT_MS });
if ((version.status === null ? 1 : version.status) !== 0 || !(version.stdout ?? "").includes("4.54.0")) {
  throw new Error(
    "tool wrangler probe failed: exit=" + String(version.status) +
      " stdout=" + String(version.stdout).slice(0, 200) +
      " stderr=" + String(version.stderr).slice(0, 400),
  );
}

// Criterion 4c: the site's own wrangler is byte-identical across the update.
const siteBinHashAfter = createHash("sha256").update(readFileSync(path.join(consumerDir, SITE_WRANGLER_REL))).digest("hex");
if (siteBinHashAfter !== siteBinHashBefore) {
  throw new Error("site wrangler binary changed across the update");
}

// Criterion 4d: a second --check exits 0 with the tool binary still present.
const check = spawnBun(["bun", RUNNER, "--check"], consumerDir);
if (check.exitCode !== 0) {
  throw new Error("second framework:update --check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 500) + " err=" + check.stderr.slice(0, 800));
}
if (!existsSync(toolBin)) {
  throw new Error("tool binary missing after the second --check");
}
process.stdout.write("tool-preflight-recovery-ok version=4.54.0" + NL);
// The scratch half below reads the framework clone only, so the consumer
// and its installs go before the scratch installs are added.
rmSync(consumerDir, { recursive: true, force: true });

// Criterion 6 scratch half: root install, tool install, scan and lint all
// exit 0 on a clone carrying the tool folder's node_modules.
const scratchInstall = spawnBun(["bun", "install", "--frozen-lockfile", "--backend=copyfile"], frameworkDir);
if (scratchInstall.exitCode !== 0) {
  throw new Error("scratch root install failed: " + scratchInstall.stderr.slice(0, 1000));
}
const scratchTool = spawnBun(["bun", "install", "--frozen-lockfile", "--cwd", path.join(frameworkDir, TOOL_REL)], frameworkDir);
if (scratchTool.exitCode !== 0) {
  throw new Error("scratch tool install failed: " + scratchTool.stderr.slice(0, 1000));
}
for (const script of ["skills:scan", "lint"]) {
  const ran = spawnBun(["bun", "run", script], frameworkDir);
  if (ran.exitCode !== 0) {
    throw new Error("bun run " + script + " failed in the scratch copy: exit=" + String(ran.exitCode) + " out=" + ran.stdout.slice(0, 500) + " err=" + ran.stderr.slice(0, 800));
  }
}
rmSync(tmpRoot, { recursive: true, force: true });
process.stdout.write("pages-wrangler-home-ok" + NL);

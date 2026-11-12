#!/usr/bin/env bun
// project-wrangler done-criterion 6: a consumer updated by the updater to a
// release holding this leaf's head — with the real root package.json and
// bun.lock — gains node_modules/.bin/wrangler, and it prints the pinned
// 4.54.0 with a PATH holding no global wrangler.
//
// Shape follows transition-single.fixtures.ts: clone the live tree, publish
// a release with the real builder, seed a consumer at OLD_BASE, adopt via
// the genesis entry (the updater's own runInstall lands node_modules), then
// probe the binary under env -i.

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { CANONICAL_URL, DUMMY_ORIGIN, git, publishRelease } from "./fixture-harness";
import { fileURLToPath } from "node:url";

const NL = String.fromCharCode(10);
const LIVE_ROOT = path.normalize(fileURLToPath(new URL("../../../..", import.meta.url)));
const GENESIS_RUNNER = path.join(LIVE_ROOT, ".claude/skills/admin-factory-update/test/run-with-genesis.ts");
const OLD_BASE = "5234db4668636cd438d31e14199d17a2cd65e601";
const CANONICAL_SSH = "git@github.com:Tamdoma/tamdoma-framework.git";

const tmpRoot = mkdtempSync(path.join(tmpdir(), "project-wrangler-"));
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

// Framework clone at the leaf head; the release holds the real manifest and
// lockfile, including the wrangler devDependency this leaf adds.
git(tmpRoot, ["clone", "-q", LIVE_ROOT, frameworkDir]);
git(frameworkDir, ["checkout", "-q", "-B", "main", "HEAD"]);
git(frameworkDir, ["config", "user.email", "fixtures@example.com"]);
git(frameworkDir, ["config", "user.name", "Fixture Runner"]);
git(frameworkDir, ["config", "commit.gpgsign", "false"]);
const releaseSha = publishRelease(frameworkDir);

// Consumer at the old base; no pre-install — the updater's own install step
// materializes node_modules from the merged manifest and lockfile.
git(tmpRoot, ["clone", "-q", frameworkDir, consumerDir]);
git(consumerDir, ["reset", "--hard", "-q", OLD_BASE]);
git(consumerDir, ["config", "user.email", "fixtures@example.com"]);
git(consumerDir, ["config", "user.name", "Fixture Runner"]);
git(consumerDir, ["config", "commit.gpgsign", "false"]);
git(consumerDir, ["remote", "remove", "origin"]);
git(consumerDir, ["remote", "add", "tamdomasource", CANONICAL_URL]);
git(consumerDir, ["config", "url." + frameworkDir + ".insteadOf", CANONICAL_URL]);
git(consumerDir, ["remote", "add", "origin", DUMMY_ORIGIN]);
git(consumerDir, ["fetch", "-q", "tamdomasource"]);

const done = spawnBun(GENESIS_RUNNER, consumerDir, ["--genesis", OLD_BASE]);
if (done.exitCode !== 0) {
  throw new Error("update run failed: exit=" + String(done.exitCode) + " out=" + done.stdout.slice(0, 500) + " err=" + done.stderr.slice(0, 800));
}
process.stdout.write("consumer-updated-ok release=" + releaseSha + NL);

const wranglerBin = path.join(consumerDir, "node_modules", ".bin", "wrangler");
if (!existsSync(wranglerBin)) {
  throw new Error("updated consumer has no node_modules/.bin/wrangler");
}

// PATH holds bun and node but no wrangler anywhere: the binary itself is the
// only resolution candidate.
const strippedPath = ["/usr/bin", path.dirname(process.execPath), path.dirname(Bun.which("node") ?? "/usr/bin/node")]
  .filter((dir, index, dirs) => dirs.indexOf(dir) === index)
  .join(path.delimiter);
const probe = spawnSync("/usr/bin/env", ["-i", "PATH=" + strippedPath, wranglerBin, "--version"], { encoding: "utf8" });
if ((probe.status === null ? 1 : probe.status) !== 0 || !(probe.stdout ?? "").includes("4.54.0")) {
  throw new Error(
    "consumer wrangler probe failed: exit=" + String(probe.status) +
      " stdout=" + String(probe.stdout).slice(0, 200) +
      " stderr=" + String(probe.stderr).slice(0, 400),
  );
}
rmSync(tmpRoot, { recursive: true, force: true });
process.stdout.write("project-wrangler-ok version=4.54.0" + NL);

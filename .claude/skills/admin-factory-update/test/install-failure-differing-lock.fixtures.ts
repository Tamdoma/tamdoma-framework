#!/usr/bin/env bun
// updater-install criterion 4, differing-lock case: an update to a release
// whose bun.lock differs fails its install, exits 1 with the recovery
// line, keeps the old marker SHA and leaves no node_modules behind. After
// the printed recovery command the next run installs again and completes.

import {
  assertCommitDelta,
  assertMarker,
  assertOwnedMatchesRelease,
  cleanupPair,
  git,
  gitTry,
  ownedFiles,
  runRunnerWithGenesis,
  setupPair,
} from "./fixture-harness";
import { genRegistryManifest, startRegistry } from "./root-registry";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const NL = String.fromCharCode(10);
const POSTINSTALL = "bun -e 'require(\"node:fs\").writeFileSync(\"postinstall-ran\",\"1\")'";
const RECOVERY_LINE = "git diff --cached --name-only -z | git --literal-pathspecs restore --source=HEAD --staged --worktree --pathspec-from-file=- --pathspec-file-nul";

{
  const reg = await startRegistry(
    { "postinstall-dep": ["1.0.0"], "legacy-bin": ["1.0.0"] },
    {
      "postinstall-dep": { scripts: { postinstall: POSTINSTALL } },
      "legacy-bin": { bin: { "legacy-bin": "cli.js" } },
    },
  );
  const oldPair = genRegistryManifest(
    {
      name: "fixture-framework",
      private: true,
      type: "commonjs",
      engines: { bun: ">=1.3.4" },
      dependencies: { "postinstall-dep": "1.0.0", "legacy-bin": "1.0.0" },
      trustedDependencies: ["postinstall-dep"],
    },
    reg.url,
  );
  const newPair = genRegistryManifest(
    {
      name: "fixture-framework",
      private: true,
      type: "commonjs",
      engines: { bun: ">=1.3.4" },
      dependencies: { "postinstall-dep": "1.0.0" },
      trustedDependencies: ["postinstall-dep"],
    },
    reg.url,
  );
  if (oldPair.lock === newPair.lock) {
    throw new Error("fixture setup wrong: locks identical");
  }
  const pair = setupPair({
    frameworkBase: { "package.json": oldPair.pkg, "bun.lock": oldPair.lock },
    frameworkUpdate: { "package.json": newPair.pkg, "bun.lock": newPair.lock },
    consumerExtraFiles: { ".npmrc": "registry=" + reg.url + NL },
  });
  const release2 = pair.releaseSha as string;

  // The consumer's installed state at the old release, then node_modules
  // is removed so the update's install must fetch, and the tarball the new
  // lock needs goes 404: the install fails under old and new code alike.
  const direct = spawnSync("bun", ["install", "--frozen-lockfile", "--ignore-scripts"], { cwd: pair.consumerDir, encoding: "utf8", timeout: 120000 });
  if (direct.status !== 0) {
    throw new Error("fixture setup wrong: direct install failed: " + String(direct.stderr ?? "").slice(0, 500));
  }
  rmSync(path.join(pair.consumerDir, "node_modules"), { recursive: true, force: true });
  await reg.drop("postinstall-dep");
  const coldCache = mkdtempSync(path.join(tmpdir(), "install-cold-"));
  const failed = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha, { env: { BUN_INSTALL_CACHE_DIR: coldCache } });
  rmSync(coldCache, { recursive: true, force: true });
  if (failed.exitCode !== 1) {
    throw new Error("expected exit 1, got " + String(failed.exitCode) + " out=" + failed.stdout.slice(0, 500));
  }
  if (!failed.stdout.includes(RECOVERY_LINE)) {
    throw new Error("output missing recovery line: " + JSON.stringify(failed.stdout.slice(0, 500)));
  }
  assertMarker(pair.consumerDir, pair.oldReleaseSha);
  if (git(pair.consumerDir, ["rev-parse", "HEAD"]) !== pair.pre) {
    throw new Error("failed run committed");
  }
  const stagedNow = gitTry(pair.consumerDir, ["diff", "--cached", "--quiet"]);
  if (stagedNow.ok) {
    throw new Error("fixture setup wrong: nothing staged after failed run");
  }
  if (existsSync(path.join(pair.consumerDir, "node_modules"))) {
    throw new Error("node_modules left behind after failed install");
  }

  // Printed recovery restores the staged manifest and lock; with the
  // tarball served again, the rerun's install succeeds.
  const staged = execFileSync("git", ["diff", "--cached", "--name-only", "-z"], { cwd: pair.consumerDir, encoding: "utf8" });
  execFileSync("git", ["--literal-pathspecs", "restore", "--source=HEAD", "--staged", "--worktree", "--pathspec-from-file=-", "--pathspec-file-nul"], { cwd: pair.consumerDir, input: staged });
  await reg.add({ "postinstall-dep": ["1.0.0"] });
  const markerFile = path.join(pair.consumerDir, "node_modules/postinstall-dep/postinstall-ran");
  const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release2);
  const retried = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha);
  if (retried.exitCode !== 0) {
    throw new Error("rerun after recovery failed: exit=" + String(retried.exitCode) + " err=" + retried.stderr.slice(0, 500));
  }
  if (!existsSync(markerFile)) {
    throw new Error("rerun did not install: postinstall-ran absent after differing-lock update");
  }
  if (existsSync(path.join(pair.consumerDir, "node_modules/legacy-bin"))) {
    throw new Error("dropped package still present after rerun");
  }
  assertOwnedMatchesRelease(pair.consumerDir, release2, owned);
  assertMarker(pair.consumerDir, release2);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  reg.stop();
  cleanupPair(pair);
  process.stdout.write("install-failure-differing-lock-ok\n");
}

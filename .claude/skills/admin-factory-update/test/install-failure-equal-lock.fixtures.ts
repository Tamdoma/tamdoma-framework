#!/usr/bin/env bun
// updater-install criterion 4, equal-lock case: an update whose staged
// bun.lock equals HEAD's installs because node_modules is absent. The
// install fails, the runner exits 1 with the recovery line, the marker
// keeps the old SHA and node_modules is gone (a failed bun install leaves
// an empty directory behind). After the printed recovery command the next
// run installs again and completes.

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

const runRecovery = (consumerDir: string): void => {
  const staged = execFileSync("git", ["diff", "--cached", "--name-only", "-z"], { cwd: consumerDir, encoding: "utf8" });
  execFileSync("git", ["--literal-pathspecs", "restore", "--source=HEAD", "--staged", "--worktree", "--pathspec-from-file=-", "--pathspec-file-nul"], { cwd: consumerDir, input: staged });
};

{
  const reg = await startRegistry(
    { "postinstall-dep": ["1.0.0"] },
    { "postinstall-dep": { scripts: { postinstall: POSTINSTALL } } },
  );
  const deps = genRegistryManifest(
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
  // Two docs-only releases: the consumer tracks release1, the update
  // targets release2. Identical package.json and bun.lock between them.
  const pair = setupPair({
    frameworkBase: { "package.json": deps.pkg, "bun.lock": deps.lock },
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nDocs-only change.\n" },
    consumerExtraFiles: { ".npmrc": "registry=" + reg.url + NL },
  });
  const release1 = pair.oldReleaseSha;
  const release2 = pair.releaseSha as string;
  {
    const lockDiff = gitTry(pair.frameworkDir, ["diff", "--quiet", release1, release2, "--", "bun.lock"]);
    if (!lockDiff.ok) {
      throw new Error("fixture setup wrong: bun.lock differs between releases");
    }
    const pkgDiff = gitTry(pair.frameworkDir, ["diff", "--quiet", release1, release2, "--", "package.json"]);
    if (!pkgDiff.ok) {
      throw new Error("fixture setup wrong: package.json differs between releases");
    }
  }
  // Populate then remove node_modules so the update's install runs only
  // because node_modules is absent.
  const direct = spawnSync("bun", ["install", "--frozen-lockfile", "--ignore-scripts"], { cwd: pair.consumerDir, encoding: "utf8", timeout: 120000 });
  if (direct.status !== 0) {
    throw new Error("fixture setup wrong: direct install failed: " + String(direct.stderr ?? "").slice(0, 500));
  }
  rmSync(path.join(pair.consumerDir, "node_modules"), { recursive: true, force: true });

  // The install fails: the registry serves packuments but 404s every
  // tarball the lock names, against a cold cache.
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
  assertMarker(pair.consumerDir, release1);
  if (git(pair.consumerDir, ["rev-parse", "HEAD"]) !== pair.pre) {
    throw new Error("failed run committed");
  }
  const stagedNow = gitTry(pair.consumerDir, ["diff", "--cached", "--quiet"]);
  if (stagedNow.ok) {
    throw new Error("fixture setup wrong: nothing staged after failed run");
  }
  // node_modules must be gone after the failed install; an empty leftover
  // directory makes the next run skip the install it needs.
  if (existsSync(path.join(pair.consumerDir, "node_modules"))) {
    throw new Error("node_modules left behind after failed install");
  }

  // Printed recovery restores the staged files; the registry serves the
  // tarball again, so the rerun's install succeeds.
  runRecovery(pair.consumerDir);
  await reg.add({ "postinstall-dep": ["1.0.0"] });
  const markerFile = path.join(pair.consumerDir, "node_modules/postinstall-dep/postinstall-ran");
  const owned = ownedFiles(pair.consumerDir, release1, release2);
  const retried = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha);
  if (retried.exitCode !== 0) {
    throw new Error("rerun after recovery failed: exit=" + String(retried.exitCode) + " err=" + retried.stderr.slice(0, 500));
  }
  if (!existsSync(markerFile)) {
    throw new Error("rerun did not install: postinstall-ran absent after equal-lock update");
  }
  assertOwnedMatchesRelease(pair.consumerDir, release2, owned);
  assertMarker(pair.consumerDir, release2);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  reg.stop();
  cleanupPair(pair);
  process.stdout.write("install-failure-equal-lock-ok\n");
}

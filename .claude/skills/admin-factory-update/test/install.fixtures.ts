#!/usr/bin/env bun
// Install triggers and install failure recovery. Deps come from the
// in-thread Worker registry (root-registry.ts): merged manifests refuse
// file:/link:/workspace:/git specs, so every shipped pair installs
// against a local packument server. Each registry stays up for the whole
// runRunner call set of its case, then stop()s.

import {
  assertCommitDelta,
  assertMarker,
  assertOwnedMatchesRelease,
  assertTreeUnchanged,
  cleanupPair,
  git,
  gitTry,
  ownedFiles,
  publishRelease,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";
import { genRegistryPair, startRegistry } from "./root-registry";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const NL = String.fromCharCode(10);

const installedVersion = (consumerDir: string, dep: string): string => {
  const raw = readFileSync(path.join(consumerDir, "node_modules", dep, "package.json"), "utf8");
  return (JSON.parse(raw) as { version: string }).version;
};

// bun.lock changed triggers install even with node_modules present.
{
  const reg = await startRegistry({ "left-pad": ["1.0.0"], "right-pad": ["2.0.0"] });
  const left = genRegistryPair("left-pad", "1.0.0", reg.url);
  const right = genRegistryPair("right-pad", "2.0.0", reg.url);
  if (left.lock === right.lock) {
    throw new Error("fixture setup wrong: locks identical");
  }
  const pair = setupPair({
    frameworkBase: {
      "package.json": left.pkg,
      "bun.lock": left.lock,
    },
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
    consumerExtraFiles: { ".npmrc": "registry=" + reg.url + NL },
  });
  const release1 = pair.releaseSha as string;
  const first = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha);
  if (first.exitCode !== 0) {
    throw new Error("first run failed: exit=" + String(first.exitCode) + " err=" + first.stderr.slice(0, 500));
  }
  if (installedVersion(pair.consumerDir, "left-pad") !== "1.0.0") {
    throw new Error("first install did not land left-pad");
  }
  // Advance the framework to a new release with a different dep pair.
  writeFile(pair.frameworkDir, "package.json", right.pkg);
  writeFile(pair.frameworkDir, "bun.lock", right.lock);
  git(pair.frameworkDir, ["add", "-A"]);
  git(pair.frameworkDir, ["commit", "-m", "framework lock change"]);
  const release2 = publishRelease(pair.frameworkDir);
  git(pair.consumerDir, ["fetch", "-q", "tamdomasource"]);
  const lockDiff = gitTry(pair.frameworkDir, ["diff", "--quiet", release1, release2, "--", "bun.lock"]);
  if (lockDiff.ok) {
    throw new Error("fixture setup wrong: lock did not change between releases");
  }
  if (!existsSync(path.join(pair.consumerDir, "node_modules"))) {
    throw new Error("fixture setup wrong: node_modules missing before second run");
  }
  const owned = ownedFiles(pair.consumerDir, release1, release2);
  const second = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha);
  if (second.exitCode !== 0) {
    throw new Error("second run failed: exit=" + String(second.exitCode) + " err=" + second.stderr.slice(0, 500));
  }
  // Install re-ran on the lock trigger alone: the new dep landed.
  if (installedVersion(pair.consumerDir, "right-pad") !== "2.0.0") {
    throw new Error("lock trigger did not reinstall: right-pad missing or wrong version");
  }
  assertOwnedMatchesRelease(pair.consumerDir, release2, owned);
  assertMarker(pair.consumerDir, release2);
  assertCommitDelta(pair.consumerDir, pair.pre, 2);
  reg.stop();
  cleanupPair(pair);
  process.stdout.write("lock-change-ok\n");
}

// A consumer-edited bun.lock is not a local edit: merged deps equal the
// incoming release's, so the incoming lock bytes win, the run exits 0 on
// the first try, and the frozen install lands the incoming pair.
{
  const reg = await startRegistry({ "left-pad": ["1.0.0"], "right-pad": ["2.0.0"], "mid-pad": ["3.0.0"] });
  const left = genRegistryPair("left-pad", "1.0.0", reg.url);
  const right = genRegistryPair("right-pad", "2.0.0", reg.url);
  const mid = genRegistryPair("mid-pad", "3.0.0", reg.url);
  const pair = setupPair({
    frameworkBase: {
      "package.json": left.pkg,
      "bun.lock": left.lock,
    },
    frameworkUpdate: {
      "package.json": right.pkg,
      "bun.lock": right.lock,
    },
    consumerExtraFiles: { "bun.lock": mid.lock, ".npmrc": "registry=" + reg.url + NL },
  });
  const release = pair.releaseSha as string;
  const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
  const done = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha);
  if (done.exitCode !== 0) {
    throw new Error("consumer-lock run failed: exit=" + String(done.exitCode) + " out=" + done.stdout.slice(0, 500) + " err=" + done.stderr.slice(0, 500));
  }
  const lock: string = readFileSync(path.join(pair.consumerDir, "bun.lock"), "utf8");
  if (lock !== right.lock) {
    throw new Error("incoming lock did not win over the consumer lock edit");
  }
  if (installedVersion(pair.consumerDir, "right-pad") !== "2.0.0") {
    throw new Error("run did not install incoming pair");
  }
  assertOwnedMatchesRelease(pair.consumerDir, release, owned);
  assertMarker(pair.consumerDir, release);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  reg.stop();
  cleanupPair(pair);
  process.stdout.write("overwrite-lock-ok\n");
}

// Install failure leaves the printed recoverable state. The staged
// build finishes the incoming lock cleanly (it is consistent with the
// release manifest), so the failure happens inside runInstall: the
// registry stops after the pair is built and the install sees an empty
// cache, so the frozen install cannot fetch the tarball.
{
  const reg = await startRegistry({ "recovery-dep": ["1.0.0"] });
  const right = genRegistryPair("recovery-dep", "1.0.0", reg.url);
  const pair = setupPair({
    frameworkUpdate: { "package.json": right.pkg, "bun.lock": right.lock },
    consumerExtraFiles: { ".npmrc": "registry=" + reg.url + NL },
  });
  reg.stop();
  const coldCache: string = mkdtempSync(path.join(tmpdir(), "install-cold-"));
  const before = snapshotInventory(pair.consumerDir);
  const result = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha, { env: { BUN_INSTALL_CACHE_DIR: coldCache } });
  rmSync(coldCache, { recursive: true, force: true });
  if (result.exitCode !== 1) {
    throw new Error("expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (result.stdout !== "") {
    throw new Error("failed install: non-empty stdout: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  const recoveryLine = "git diff --cached --name-only -z | git --literal-pathspecs restore --source=HEAD --staged --worktree --pathspec-from-file=- --pathspec-file-nul";
  if (!result.stderr.includes(recoveryLine)) {
    throw new Error("output missing recovery line: " + JSON.stringify(result.stderr.slice(0, 500)));
  }
  // The marker is protected: checkout never touches it, so the old SHA stays.
  assertMarker(pair.consumerDir, pair.oldReleaseSha);
  const headNow = git(pair.consumerDir, ["rev-parse", "HEAD"]);
  if (headNow !== pair.pre) {
    throw new Error("failed run committed");
  }
  // The printed recovery restores the tree: feed the staged-path list to the
  // literal-pathspec restore.
  const staged = execFileSync("git", ["diff", "--cached", "--name-only", "-z"], { cwd: pair.consumerDir, encoding: "utf8" });
  execFileSync("git", ["--literal-pathspecs", "restore", "--source=HEAD", "--staged", "--worktree", "--pathspec-from-file=-", "--pathspec-file-nul"], { cwd: pair.consumerDir, input: staged });
  assertMarker(pair.consumerDir, pair.oldReleaseSha);
  const indexClean = gitTry(pair.consumerDir, ["diff", "--cached", "--quiet"]);
  if (!indexClean.ok) {
    throw new Error("index not clean after recovery");
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  cleanupPair(pair);
  process.stdout.write("install-failure-ok\n");
}


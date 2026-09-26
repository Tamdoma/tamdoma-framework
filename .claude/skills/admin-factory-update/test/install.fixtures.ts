#!/usr/bin/env bun
// Install triggers and install failure recovery.

import {
  SEED_LINE,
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
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const NL = String.fromCharCode(10);

// Generate a valid package.json plus bun.lock pair for one file: dependency.
// Hermetic: file: deps install offline.
const genPair = (dep: string, version: string): { pkg: string; lock: string; vendorPkg: string } => {
  const dir = mkdtempSync(path.join(tmpdir(), "lockgen-"));
  const vendorPkg = JSON.stringify({ name: dep, version, main: "index.js" }) + NL;
  writeFile(dir, "vendor/" + dep + "/package.json", vendorPkg);
  writeFile(dir, "vendor/" + dep + "/index.js", "module.exports={};" + NL);
  const pkg = JSON.stringify({ name: "fixture-framework", private: true, dependencies: { [dep]: "file:./vendor/" + dep } }, null, 2) + NL;
  writeFile(dir, "package.json", pkg);
  execFileSync("bun", ["install", "--ignore-scripts"], { cwd: dir, stdio: ["ignore", "pipe", "pipe"] });
  const lock = readFileSync(path.join(dir, "bun.lock"), "utf8");
  rmSync(dir, { recursive: true, force: true });
  return { pkg, lock, vendorPkg };
};

const installedVersion = (consumerDir: string, dep: string): string => {
  const raw = readFileSync(path.join(consumerDir, "node_modules", dep, "package.json"), "utf8");
  return (JSON.parse(raw) as { version: string }).version;
};

// bun.lock changed triggers install even with node_modules present.
{
  const left = genPair("left-pad", "1.0.0");
  const right = genPair("right-pad", "2.0.0");
  if (left.lock === right.lock) {
    throw new Error("fixture setup wrong: locks identical");
  }
  const pair = setupPair({
    frameworkBase: {
      "package.json": left.pkg,
      "bun.lock": left.lock,
      "vendor/left-pad/package.json": left.vendorPkg,
      "vendor/left-pad/index.js": "module.exports={};" + NL,
    },
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
  });
  const release1 = pair.releaseSha as string;
  const first = runRunner(pair.consumerDir, []);
  if (first.exitCode !== 0) {
    throw new Error("first run failed: exit=" + String(first.exitCode) + " err=" + first.stderr.slice(0, 500));
  }
  if (installedVersion(pair.consumerDir, "left-pad") !== "1.0.0") {
    throw new Error("first install did not land left-pad");
  }
  // Advance the framework to a new release with a different lock.
  writeFile(pair.frameworkDir, "package.json", right.pkg);
  writeFile(pair.frameworkDir, "bun.lock", right.lock);
  writeFile(pair.frameworkDir, "vendor/right-pad/package.json", right.vendorPkg);
  writeFile(pair.frameworkDir, "vendor/right-pad/index.js", "module.exports={};" + NL);
  rmSync(path.join(pair.frameworkDir, "vendor/left-pad"), { recursive: true, force: true });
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
  const second = runRunner(pair.consumerDir, []);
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
  cleanupPair(pair);
  process.stdout.write("lock-change-ok\n");
}

// --overwrite of a locally changed bun.lock triggers install on the incoming pair.
{
  const left = genPair("left-pad", "1.0.0");
  const right = genPair("right-pad", "2.0.0");
  const mid = genPair("mid-pad", "3.0.0");
  const pair = setupPair({
    frameworkBase: {
      "package.json": left.pkg,
      "bun.lock": left.lock,
      "vendor/left-pad/package.json": left.vendorPkg,
      "vendor/left-pad/index.js": "module.exports={};" + NL,
    },
    frameworkUpdate: {
      "package.json": right.pkg,
      "bun.lock": right.lock,
      "vendor/right-pad/package.json": right.vendorPkg,
      "vendor/right-pad/index.js": "module.exports={};" + NL,
      "vendor/left-pad": null,
    },
    consumerExtraFiles: { "bun.lock": mid.lock },
  });
  const release = pair.releaseSha as string;
  const before = snapshotInventory(pair.consumerDir);
  const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
  const stopped = runRunner(pair.consumerDir, []);
  if (stopped.exitCode !== 2) {
    throw new Error("expected stop exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500));
  }
  if (!stopped.stdout.includes("bun.lock") || !stopped.stdout.includes(SEED_LINE)) {
    throw new Error("stop output missing lock path or seed line: " + JSON.stringify(stopped.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  const done = runRunner(pair.consumerDir, ["--overwrite"]);
  if (done.exitCode !== 0) {
    throw new Error("overwrite run failed: exit=" + String(done.exitCode) + " err=" + done.stderr.slice(0, 500));
  }
  if (installedVersion(pair.consumerDir, "right-pad") !== "2.0.0") {
    throw new Error("overwrite did not install incoming pair");
  }
  assertOwnedMatchesRelease(pair.consumerDir, release, owned);
  assertMarker(pair.consumerDir, release);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("overwrite-lock-ok\n");
}

// Install failure leaves the printed recoverable state.
{
  const pair = setupPair({ frameworkUpdate: { "bun.lock": "not a lockfile\n" } });
  const before = snapshotInventory(pair.consumerDir);
  const result = runRunner(pair.consumerDir, []);
  if (result.exitCode !== 1) {
    throw new Error("expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  const recoveryLine = "git diff --cached --name-only -z | git --literal-pathspecs restore --source=HEAD --staged --worktree --pathspec-from-file=- --pathspec-file-nul";
  if (!result.stdout.includes(recoveryLine)) {
    throw new Error("output missing recovery line: " + JSON.stringify(result.stdout.slice(0, 500)));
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

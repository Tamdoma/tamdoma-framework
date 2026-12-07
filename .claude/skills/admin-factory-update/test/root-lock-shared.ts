// Shared helpers for the root-lock fixture files split out of the original
// single root-lock.fixtures.ts: the lock policy scenarios were split so the
// parallel fixture runner spreads them across children instead of chaining
// fourteen serial bun installs in one process.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  git,
  gitTry,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";
import { genRegistryManifest, genRegistryPair, startRegistry } from "./root-registry";

export const NL: string = String.fromCharCode(10);

export const baseManifest = (extra: Record<string, unknown>): Record<string, unknown> =>
  ({ name: "fixture-framework", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, ...extra });

export const installedVersion = (dir: string, dep: string): string =>
  (JSON.parse(readFileSync(path.join(dir, "node_modules", dep, "package.json"), "utf8")) as { version: string }).version;

// Consumer CI oracle: the committed lock must survive the consumer's own
// check, bun install --lockfile-only then git diff --exit-code -- bun.lock.
export const ciOracle = (dir: string, tag: string): void => {
  const lockOnly = spawnSync("bun", ["install", "--lockfile-only"], { cwd: dir, encoding: "utf8", timeout: 60000 });
  if (lockOnly.status !== 0) {
    throw new Error(tag + " oracle install failed: " + (lockOnly.stderr ?? "").slice(0, 1000));
  }
  const diff = gitTry(dir, ["diff", "--exit-code", "--", "bun.lock"]);
  if (!diff.ok) {
    throw new Error(tag + " committed lock fails the CI oracle: bun install --lockfile-only rewrote bun.lock");
  }
};

// The lock's trustedDependencies block content, for name membership checks.
export const trustBlock = (lock: string): string => {
  const match = lock.match(/"trustedDependencies":\s*\[([\s\S]*?)\]/);
  return match === null ? "" : (match[1] as string);
};

// Case A (A10 + criterion 3): script-only release, consumer carries an
// extra dep, a complete consistent HEAD lock and installed node_modules.

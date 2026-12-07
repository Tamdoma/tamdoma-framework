#!/usr/bin/env bun
// lock-staged-always criterion cases split from root-lock.fixtures.ts: the
// keep and incoming rules' CI oracle proofs, pin provenance, offline keep,
// staged failure on a non-rebuild rule, and the same-release no-op exit
// ahead of staging. Shared helpers live in root-lock-shared.ts.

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
import { NL, baseManifest, ciOracle, installedVersion, trustBlock } from "./root-lock-shared";

// --- lock-staged-always cases -----------------------------------------
// Criterion cases for the staged-finish lock policy. Each case isolates
// one done-criterion: the keep and incoming rules' CI oracle proofs
// (red on the base), pin provenance, offline keep, staged failure on a
// non-rebuild rule, and the same-release no-op exit ahead of staging.

const criteriaFailures: string[] = [];

// Case J (criterion 1): the release adds a trustedDependencies name that
// is a dependency in the manifest, while the dependency maps and the
// framework lock are unchanged between releases (keep rule). The merged
// manifest gains the trust name, so the staged finish rewrites the lock's
// trust block and the CI oracle stays clean.
{
  const tag: string = "lock-trust-keep";
  const reg = await startRegistry({ "left-pad": ["1.0.0"] });
  try {
    const installed = genRegistryManifest(baseManifest({ scripts: { build: "echo old" }, dependencies: { "left-pad": "1.0.0" } }), reg.url);
    const incomingPkg: string = JSON.stringify(
      { ...JSON.parse(installed.pkg) as Record<string, unknown>, trustedDependencies: ["left-pad"] },
      null,
      2,
    ) + NL;
    const pair = setupPair({
      frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
      frameworkUpdate: { "package.json": incomingPkg },
      consumerExtraFiles: { ".npmrc": "registry=" + reg.url + NL },
    });
    const dir: string = pair.consumerDir;
    try {
      const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
      if (result.exitCode !== 0) {
        throw new Error("run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
      }
      const lock: string = readFileSync(path.join(dir, "bun.lock"), "utf8");
      if (!trustBlock(lock).includes('"left-pad"')) {
        throw new Error("committed lock trust block lacks left-pad: " + trustBlock(lock).slice(0, 200));
      }
      ciOracle(dir, tag);
      assertMarker(dir, pair.releaseSha as string);
      assertCommitDelta(dir, pair.pre, 1);
      process.stdout.write("lock-trust-keep-ok" + NL);
    } finally {
      cleanupPair(pair);
    }
  } catch (error) {
    criteriaFailures.push(tag + ": " + (error instanceof Error ? error.message : String(error)));
  } finally {
    reg.stop();
  }
}

// Case K (criterion 2): the consumer trusts a dependency name the release
// does not, with dependency maps equal to the release's (incoming rule).
// The staged finish over the incoming seed records the union of trust
// names and the CI oracle stays clean.
{
  const tag: string = "lock-trust-union";
  const reg = await startRegistry({ "left-pad": ["1.0.0"], sharp: ["3.0.0"] });
  try {
    const installed = genRegistryManifest(baseManifest({ dependencies: { "left-pad": "1.0.0", sharp: "3.0.0" } }), reg.url);
    const incoming = genRegistryManifest(
      baseManifest({ dependencies: { "left-pad": "1.0.0", sharp: "3.0.0" }, trustedDependencies: ["left-pad"] }),
      reg.url,
    );
    if (installed.lock === incoming.lock) {
      throw new Error("fixture setup wrong: incoming lock must differ from the installed lock");
    }
    const consumer = genRegistryManifest(
      { name: "consumer-app", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, dependencies: { "left-pad": "1.0.0", sharp: "3.0.0" }, trustedDependencies: ["sharp"] },
      reg.url,
    );
    const pair = setupPair({
      frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
      frameworkUpdate: { "package.json": incoming.pkg, "bun.lock": incoming.lock },
      consumerExtraFiles: { "package.json": consumer.pkg, "bun.lock": consumer.lock, ".npmrc": "registry=" + reg.url + NL },
    });
    const dir: string = pair.consumerDir;
    try {
      const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
      if (result.exitCode !== 0) {
        throw new Error("run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
      }
      const lock: string = readFileSync(path.join(dir, "bun.lock"), "utf8");
      const block: string = trustBlock(lock);
      if (!block.includes('"sharp"') || !block.includes('"left-pad"')) {
        throw new Error("committed lock trust block missing union names: " + block.slice(0, 200));
      }
      ciOracle(dir, tag);
      assertMarker(dir, pair.releaseSha as string);
      assertCommitDelta(dir, pair.pre, 1);
      process.stdout.write("lock-trust-union-ok" + NL);
    } finally {
      cleanupPair(pair);
    }
  } catch (error) {
    criteriaFailures.push(tag + ": " + (error instanceof Error ? error.message : String(error)));
  } finally {
    reg.stop();
  }
}

// Case L (criterion 4, keep seed): a consumer-only dependency retains its
// HEAD resolution on a keep-rule update even when a newer version
// satisfying its manifest range is available. The consumer lock is
// generated before the registry gains sharp 3.1.0.
{
  const tag: string = "lock-keep-retains-pin";
  const reg = await startRegistry({ "left-pad": ["1.0.0"], sharp: ["3.0.0"] });
  try {
    const installed = genRegistryManifest(baseManifest({ scripts: { build: "echo old" }, dependencies: { "left-pad": "1.0.0" } }), reg.url);
    const consumer = genRegistryManifest(
      { name: "consumer-app", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, scripts: { build: "echo old" }, dependencies: { "left-pad": "1.0.0", sharp: "^3.0.0" } },
      reg.url,
    );
    await reg.add({ sharp: ["3.1.0"] });
    const incomingPkg: string = JSON.stringify({ ...JSON.parse(installed.pkg) as Record<string, unknown>, scripts: { build: "echo new" } }, null, 2) + NL;
    const pair = setupPair({
      frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
      frameworkUpdate: { "package.json": incomingPkg },
      consumerExtraFiles: { "package.json": consumer.pkg, "bun.lock": consumer.lock, ".npmrc": "registry=" + reg.url + NL },
    });
    const dir: string = pair.consumerDir;
    try {
      const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
      if (result.exitCode !== 0) {
        throw new Error("run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
      }
      const lock: string = readFileSync(path.join(dir, "bun.lock"), "utf8");
      if (!lock.includes("sharp@3.0.0")) {
        throw new Error("keep-rule seed did not retain the consumer pin: expected sharp@3.0.0");
      }
      ciOracle(dir, tag);
      assertMarker(dir, pair.releaseSha as string);
      assertCommitDelta(dir, pair.pre, 1);
      process.stdout.write("lock-keep-retains-pin-ok" + NL);
    } finally {
      cleanupPair(pair);
    }
  } catch (error) {
    criteriaFailures.push(tag + ": " + (error instanceof Error ? error.message : String(error)));
  } finally {
    reg.stop();
  }
}

// Case M (criterion 4, pin advance): a release that changes a dependency
// pin still advances that pin in the committed lock. The consumer
// manifest equals the release manifest, so the merged manifest takes the
// new pin through the incoming rule.
{
  const tag: string = "lock-pin-advance";
  const reg = await startRegistry({ "left-pad": ["1.0.0", "2.0.0"] });
  try {
    const installed = genRegistryManifest(baseManifest({ dependencies: { "left-pad": "1.0.0" } }), reg.url);
    const incoming = genRegistryManifest(baseManifest({ dependencies: { "left-pad": "2.0.0" } }), reg.url);
    const pair = setupPair({
      frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
      frameworkUpdate: { "package.json": incoming.pkg, "bun.lock": incoming.lock },
      consumerExtraFiles: { ".npmrc": "registry=" + reg.url + NL },
    });
    const dir: string = pair.consumerDir;
    try {
      const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
      if (result.exitCode !== 0) {
        throw new Error("run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
      }
      const lock: string = readFileSync(path.join(dir, "bun.lock"), "utf8");
      if (!lock.includes("left-pad@2.0.0")) {
        throw new Error("committed lock did not advance the pin: expected left-pad@2.0.0");
      }
      ciOracle(dir, tag);
      assertMarker(dir, pair.releaseSha as string);
      assertCommitDelta(dir, pair.pre, 1);
      process.stdout.write("lock-pin-advance-ok" + NL);
    } finally {
      cleanupPair(pair);
    }
  } catch (error) {
    criteriaFailures.push(tag + ": " + (error instanceof Error ? error.message : String(error)));
  } finally {
    reg.stop();
  }
}

// Case N (criterion 6, keep rule): a staged bun failure on the keep rule
// exits 1 with bun's stderr and leaves tree, index and marker untouched.
// The consumer's stale HEAD lock plus a dead registry makes the staged
// build fail once it runs.
{
  const tag: string = "lock-keep-staged-failure";
  const reg = await startRegistry({ "left-pad": ["1.0.0"] });
  try {
    const installed = genRegistryManifest(baseManifest({ dependencies: { "left-pad": "1.0.0" } }), reg.url);
    const consumerPkg: string = JSON.stringify(
      { name: "consumer-app", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, dependencies: { "left-pad": "1.0.0", sharp: "9.9.9" } },
      null,
      2,
    ) + NL;
    const pair = setupPair({
      frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
      frameworkUpdate: { "docs/keep.md": "# Docs\n\nUpstream changed.\n" },
      consumerExtraFiles: { "package.json": consumerPkg, "bun.lock": installed.lock, ".npmrc": "registry=http://127.0.0.1:1/" + NL },
    });
    const dir: string = pair.consumerDir;
    try {
      const before = snapshotInventory(dir);
      const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
      if (result.exitCode !== 1) {
        throw new Error("expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
      }
      if (!result.stderr.includes("sharp")) {
        throw new Error("output lacks bun stderr detail: " + JSON.stringify(result.stderr.slice(0, 800)));
      }
      assertTreeUnchanged(dir, before, pair.pre);
      assertMarker(dir, pair.oldReleaseSha);
      assertCommitDelta(dir, pair.pre, 0);
      process.stdout.write("lock-keep-staged-failure-ok" + NL);
    } finally {
      cleanupPair(pair);
    }
  } catch (error) {
    criteriaFailures.push(tag + ": " + (error instanceof Error ? error.message : String(error)));
  } finally {
    reg.stop();
  }
}

// Case O (criterion 5): a same-release rerun prints "Already at
// <release>, nothing to do." without running a staged bun lock build.
// The stale HEAD lock and dead registry would make any staged build fail,
// so exit 0 proves the no-op exit stays ahead of staging.
{
  const tag: string = "lock-same-release-noop";
  const reg = await startRegistry({ "left-pad": ["1.0.0"] });
  try {
    const installed = genRegistryManifest(baseManifest({ dependencies: { "left-pad": "1.0.0" } }), reg.url);
    const consumerPkg: string = JSON.stringify(
      { name: "consumer-app", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, dependencies: { "left-pad": "1.0.0", sharp: "9.9.9" } },
      null,
      2,
    ) + NL;
    const pair = setupPair({
      marker: "release",
      frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
      consumerExtraFiles: { "package.json": consumerPkg, "bun.lock": installed.lock, ".npmrc": "registry=http://127.0.0.1:1/" + NL },
    });
    const dir: string = pair.consumerDir;
    try {
      const before = snapshotInventory(dir);
      const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
      if (result.exitCode !== 0) {
        throw new Error("same-release rerun failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
      }
      if (!result.stdout.includes("Already at " + (pair.releaseSha as string) + ", nothing to do.")) {
        throw new Error("same-release rerun missing the no-op line: " + JSON.stringify(result.stdout.slice(0, 400)));
      }
      assertTreeUnchanged(dir, before, pair.pre);
      assertMarker(dir, pair.oldReleaseSha);
      assertCommitDelta(dir, pair.pre, 0);
      process.stdout.write("lock-same-release-noop-ok" + NL);
    } finally {
      cleanupPair(pair);
    }
  } catch (error) {
    criteriaFailures.push(tag + ": " + (error instanceof Error ? error.message : String(error)));
  } finally {
    reg.stop();
  }
}

if (criteriaFailures.length > 0) {
  throw new Error("criterion cases failed (" + String(criteriaFailures.length) + "):" + NL + criteriaFailures.join(NL));
}

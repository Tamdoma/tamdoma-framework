#!/usr/bin/env bun
// bun.lock policy (A10-A11, lock-staged-always): every planned lock
// result is finished by the staged bun build over the merged manifest and
// the rule's seed (HEAD's lock on the keep rule, the incoming lock on the
// incoming and rebuild rules); bytes equal to HEAD's lock land unchanged.
// The keep rule survives a stopped registry with an empty cache, the CI
// oracle (bun install --lockfile-only + git diff --exit-code) judges the
// committed lock, and the refused paths (missing registry dep, file:
// spec, engines.bun outside the running Bun) hold. The fifteen scenarios
// are independent fixture/repo pairs, so they run concurrently inside
// this one file: with the parallel fixture runner the file's own wall is
// the runner's critical path, and criterion 5 forbids splitting it into
// a second fixtures file.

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

const criteriaFailures: string[] = [];
type CaseOutcome = { tag: string; error: string | null };
const pending: Array<Promise<CaseOutcome>> = [];
// Every scenario starts on invocation and settles into the pending list;
// failures are collected and thrown together after all cases settle, the
// same verdict shape the serial file produced.
const CASE = (tag: string, fn: () => Promise<void>): void => {
  pending.push(
    fn().then(
      (): CaseOutcome => ({ tag, error: null }),
      (error): CaseOutcome => ({ tag, error: error instanceof Error ? (error.stack ?? error.message) : String(error) }),
    ),
  );
};

CASE("lock-kept", async (): Promise<void> => {
    const reg = await startRegistry({ "left-pad": ["1.0.0"], sharp: ["3.0.0"] });
    const installed = genRegistryManifest(baseManifest({ scripts: { build: "echo old" }, dependencies: { "left-pad": "1.0.0" } }), reg.url);
    const consumer = genRegistryManifest(
      { name: "consumer-app", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, scripts: { build: "echo old" }, dependencies: { "left-pad": "1.0.0", sharp: "3.0.0" } },
      reg.url,
    );
    const incomingPkg: string = JSON.stringify({ ...JSON.parse(installed.pkg) as Record<string, unknown>, scripts: { build: "echo new" } }, null, 2) + NL;
    const pair = setupPair({
      frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
      frameworkUpdate: { "package.json": incomingPkg },
      consumerExtraFiles: { "package.json": consumer.pkg, "bun.lock": consumer.lock, ".npmrc": "registry=" + reg.url + NL },
    });
    const dir: string = pair.consumerDir;
    if (installed.lock === consumer.lock) {
      throw new Error("fixture setup wrong: HEAD lock must differ from the installed lock");
    }
    // Pre-install against the live registry so node_modules exists; the
    // registry configuration is then left alone and the server stopped.
    const pre = spawnSync("bun", ["install", "--frozen-lockfile", "--ignore-scripts"], { cwd: dir, encoding: "utf8", timeout: 60000 });
    if (pre.status !== 0) {
      throw new Error("pre-install failed: " + (pre.stderr ?? "").slice(0, 1000));
    }
    reg.stop();
    const coldCache: string = mkdtempSync(path.join(tmpdir(), "reg-cold-"));
    const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha, { env: { BUN_INSTALL_CACHE_DIR: coldCache } });
    rmSync(coldCache, { recursive: true, force: true });
    if (result.exitCode !== 0) {
      throw new Error("lock-kept run failed with registry stopped and empty cache: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
    }
    const lock: string = readFileSync(path.join(dir, "bun.lock"), "utf8");
    if (lock !== consumer.lock) {
      throw new Error("lock-kept did not keep HEAD lock bytes");
    }
    const body: string = git(dir, ["log", "-1", "--format=%B"]);
    if (body.includes("Built bun.lock")) {
      throw new Error("lock-kept commit body claims a rebuild: " + body.slice(0, 300));
    }
    ciOracle(dir, "lock-kept");
    assertMarker(dir, pair.releaseSha as string);
    assertCommitDelta(dir, pair.pre, 1);
    cleanupPair(pair);
    process.stdout.write("lock-kept-ok" + NL);
});

CASE("lock-incoming", async (): Promise<void> => {
    const reg = await startRegistry({ "left-pad": ["1.0.0"] });
    const installed = genRegistryManifest(baseManifest({ scripts: { build: "echo old" }, dependencies: { "left-pad": "^1.0.0" } }), reg.url);
    await reg.add({ "left-pad": ["1.1.0"] });
    const incoming = genRegistryManifest(baseManifest({ scripts: { build: "echo new" }, dependencies: { "left-pad": "^1.0.0" } }), reg.url);
    if (installed.lock === incoming.lock) {
      throw new Error("fixture setup wrong: incoming lock must differ from the installed lock");
    }
    const pair = setupPair({
      frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
      frameworkUpdate: { "package.json": incoming.pkg, "bun.lock": incoming.lock },
      consumerExtraFiles: { ".npmrc": "registry=" + reg.url + NL },
    });
    const dir: string = pair.consumerDir;
    const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
    if (result.exitCode !== 0) {
      throw new Error("lock-incoming run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
    }
    const lock: string = readFileSync(path.join(dir, "bun.lock"), "utf8");
    if (lock !== incoming.lock) {
      throw new Error("lock-incoming did not write the incoming lock bytes");
    }
    if (installedVersion(dir, "left-pad") !== "1.1.0") {
      throw new Error("incoming lock did not install left-pad 1.1.0");
    }
    assertMarker(dir, pair.releaseSha as string);
    assertCommitDelta(dir, pair.pre, 1);
    reg.stop();
    cleanupPair(pair);
    process.stdout.write("lock-incoming-ok" + NL);
});

CASE("lock-rebuilt", async (): Promise<void> => {
    const reg = await startRegistry({ sharp: ["3.0.0"], newdep: ["2.0.0"], "left-pad": ["1.0.0"] });
    const installed = genRegistryManifest(baseManifest({ scripts: { build: "echo old" }, dependencies: { "left-pad": "1.0.0" } }), reg.url);
    const incoming = genRegistryManifest(baseManifest({ scripts: { build: "echo new" }, dependencies: { "left-pad": "1.0.0", newdep: "2.0.0" } }), reg.url);
    const consumer = genRegistryManifest(
      baseManifest({ name: "consumer-app", scripts: { build: "echo old" }, dependencies: { "left-pad": "1.0.0", sharp: "3.0.0" } }),
      reg.url,
    );
    const pair = setupPair({
      frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
      frameworkUpdate: { "package.json": incoming.pkg, "bun.lock": incoming.lock },
      consumerExtraFiles: { "package.json": consumer.pkg, "bun.lock": consumer.lock, ".npmrc": "registry=" + reg.url + NL },
    });
    const dir: string = pair.consumerDir;
    const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
    if (result.exitCode !== 0) {
      throw new Error("lock-rebuilt run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
    }
    const rebuilt: string = readFileSync(path.join(dir, "bun.lock"), "utf8");
    if (!rebuilt.includes("sharp") || !rebuilt.includes("newdep")) {
      throw new Error("rebuilt lock missing merged deps: " + rebuilt.slice(0, 500));
    }
    const frozen = spawnSync("bun", ["install", "--frozen-lockfile", "--ignore-scripts"], { cwd: dir, encoding: "utf8", timeout: 60000 });
    if (frozen.status !== 0) {
      throw new Error("rebuilt lock fails frozen install: " + (frozen.stderr ?? "").slice(0, 1000));
    }
    const body: string = git(dir, ["log", "-1", "--format=%B"]);
    if (!body.includes("Built bun.lock with bun " + Bun.version)) {
      throw new Error("commit body missing build line: " + JSON.stringify(body.slice(0, 300)));
    }
    assertMarker(dir, pair.releaseSha as string);
    assertCommitDelta(dir, pair.pre, 1);
    reg.stop();
    cleanupPair(pair);
    process.stdout.write("lock-rebuilt-ok" + NL);
});

CASE("lock-missing-dep", async (): Promise<void> => {
    const reg = await startRegistry({ sharp: ["3.0.0"], newdep: ["2.0.0"] });
    const incoming = genRegistryManifest(baseManifest({ dependencies: { newdep: "2.0.0" } }), reg.url);
    const filler = genRegistryManifest(baseManifest({ name: "consumer-app", dependencies: { sharp: "3.0.0" } }), reg.url);
    const consumerPkg: string = JSON.stringify(
      { name: "consumer-app", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, dependencies: { sharp: "9.9.9" } },
      null,
      2,
    ) + NL;
    const pair = setupPair({
      frameworkUpdate: { "package.json": incoming.pkg, "bun.lock": incoming.lock },
      consumerExtraFiles: { "package.json": consumerPkg, "bun.lock": filler.lock, ".npmrc": "registry=" + reg.url + NL },
    });
    const dir: string = pair.consumerDir;
    const before = snapshotInventory(dir);
    const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
    if (result.exitCode !== 1) {
      throw new Error("missing-dep run: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
    }
    const combined: string = result.stderr;
    if (!combined.includes("sharp")) {
      throw new Error("missing-dep output lacks bun stderr detail: " + JSON.stringify(combined.slice(0, 800)));
    }
    assertTreeUnchanged(dir, before, pair.pre);
    assertMarker(dir, pair.oldReleaseSha);
    reg.stop();
    cleanupPair(pair);
    process.stdout.write("lock-missing-dep-ok" + NL);
});

CASE("lock-file-spec", async (): Promise<void> => {
    const incomingPkg: string = JSON.stringify(baseManifest({ scripts: { build: "echo new" } }), null, 2) + NL;
    const consumerPkg: string = JSON.stringify(
      baseManifest({ name: "consumer-app", dependencies: { localdep: "file:./vendor/localdep" } }),
      null,
      2,
    ) + NL;
    const pair = setupPair({
      frameworkUpdate: { "package.json": incomingPkg },
      consumerExtraFiles: {
        "package.json": consumerPkg,
        "vendor/localdep/package.json": JSON.stringify({ name: "localdep", version: "1.0.0" }) + NL,
        "vendor/localdep/index.js": "module.exports = {};" + NL,
      },
    });
    const dir: string = pair.consumerDir;
    const before = snapshotInventory(dir);
    const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
    if (result.exitCode !== 1) {
      throw new Error("file: spec run: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
    }
    if (!result.stderr.includes("file:./vendor/localdep")) {
      throw new Error("file: refusal did not name the spec: " + JSON.stringify(result.stderr.slice(0, 500)));
    }
    assertTreeUnchanged(dir, before, pair.pre);
    assertMarker(dir, pair.oldReleaseSha);
    cleanupPair(pair);
    process.stdout.write("lock-file-spec-ok" + NL);
});

CASE("lock-engines", async (): Promise<void> => {
    const reg = await startRegistry({ "left-pad": ["1.0.0"] });
    const installed = genRegistryPair("left-pad", "1.0.0", reg.url);
    const incoming = genRegistryManifest(baseManifest({ dependencies: { "left-pad": "1.0.0" } }), reg.url);
    const incomingPkg: string = JSON.stringify({ ...JSON.parse(incoming.pkg) as Record<string, unknown>, engines: { bun: ">=999.0.0" } }, null, 2) + NL;
    const pair = setupPair({
      frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
      frameworkUpdate: { "package.json": incomingPkg, "bun.lock": incoming.lock },
    });
    const dir: string = pair.consumerDir;
    const before = snapshotInventory(dir);
    const result = runRunner(dir, []);
    if (result.exitCode !== 1) {
      throw new Error("engines run: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
    }
    if (!result.stderr.includes("engines.bun")) {
      throw new Error("engines refusal missing detail: " + JSON.stringify(result.stdout.slice(0, 500)));
    }
    assertTreeUnchanged(dir, before, pair.pre);
    assertMarker(dir, pair.oldReleaseSha);
    reg.stop();
    cleanupPair(pair);
    process.stdout.write("lock-engines-ok" + NL);
});

CASE("lock-engines-no-lock", async (): Promise<void> => {
    const incomingPkg: string = JSON.stringify({ ...baseManifest({}), engines: { bun: ">=999.0.0" } }, null, 2) + NL;
    const pair = setupPair({
      frameworkUpdate: { "package.json": incomingPkg },
    });
    const dir: string = pair.consumerDir;
    const before = snapshotInventory(dir);
    const result = runRunner(dir, []);
    if (result.exitCode !== 1) {
      throw new Error("no-lock engines run: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
    }
    if (!result.stderr.includes("engines.bun")) {
      throw new Error("no-lock engines refusal missing detail: " + JSON.stringify(result.stdout.slice(0, 500)));
    }
    const forced = runRunner(dir, ["--overwrite"]);
    if (forced.exitCode !== 1) {
      throw new Error("no-lock engines --overwrite: expected exit 1, got " + String(forced.exitCode) + " out=" + forced.stdout.slice(0, 500));
    }
    assertTreeUnchanged(dir, before, pair.pre);
    assertMarker(dir, pair.oldReleaseSha);
    cleanupPair(pair);
    process.stdout.write("lock-engines-no-lock-ok" + NL);
});

CASE("lock-adding-divergent", async (): Promise<void> => {
    const reg = await startRegistry({ "left-pad": ["1.0.0"], sharp: ["3.0.0"] });
    const installed = genRegistryManifest(baseManifest({ dependencies: { "left-pad": "1.0.0" } }), reg.url);
    const consumer = genRegistryManifest(
      baseManifest({ dependencies: { "left-pad": "1.0.0", sharp: "3.0.0" } }),
      reg.url,
    );
    const pair = setupPair({
      frameworkBase: { "package.json": installed.pkg },
      frameworkUpdate: { "bun.lock": consumer.lock },
      consumerExtraFiles: { "package.json": consumer.pkg, "bun.lock": consumer.lock, ".npmrc": "registry=" + reg.url + NL },
    });
    const dir: string = pair.consumerDir;
    const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
    if (result.exitCode !== 0) {
      throw new Error("lock-adding divergent run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
    }
    const body: string = git(dir, ["log", "-1", "--format=%B"]);
    if (body.includes("Built bun.lock")) {
      throw new Error("lock-adding divergent commit body claims a rebuild though the lock is unchanged: " + JSON.stringify(body.slice(0, 300)));
    }
    const lock: string = readFileSync(path.join(dir, "bun.lock"), "utf8");
    if (!lock.includes("left-pad") || !lock.includes("sharp")) {
      throw new Error("lock-adding divergent result lock missing deps: " + lock.slice(0, 300));
    }
    assertMarker(dir, pair.releaseSha as string);
    assertCommitDelta(dir, pair.pre, 1);
    reg.stop();
    cleanupPair(pair);
    process.stdout.write("lock-adding-divergent-ok" + NL);
});

CASE("lock-adding-anchor", async (): Promise<void> => {
    const reg = await startRegistry({ "left-pad": ["1.0.0"] });
    const installed = genRegistryPair("left-pad", "1.0.0", reg.url);
    const pair = setupPair({
      frameworkBase: { "package.json": installed.pkg },
      frameworkUpdate: { "bun.lock": installed.lock },
      consumerExtraFiles: { ".npmrc": "registry=" + reg.url + NL },
    });
    const dir: string = pair.consumerDir;
    const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
    if (result.exitCode !== 0) {
      throw new Error("lock-adding anchor run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
    }
    const lock: string = readFileSync(path.join(dir, "bun.lock"), "utf8");
    if (lock !== installed.lock) {
      throw new Error("lock-adding anchor did not write the incoming lock bytes");
    }
    if (installedVersion(dir, "left-pad") !== "1.0.0") {
      throw new Error("lock-adding anchor did not install left-pad 1.0.0");
    }
    assertMarker(dir, pair.releaseSha as string);
    assertCommitDelta(dir, pair.pre, 1);
    reg.stop();
    cleanupPair(pair);
    process.stdout.write("lock-adding-anchor-ok" + NL);
});

CASE("lock-trust-keep", async (): Promise<void> => {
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
});

CASE("lock-trust-union", async (): Promise<void> => {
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
});

CASE("lock-keep-retains-pin", async (): Promise<void> => {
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
});

CASE("lock-pin-advance", async (): Promise<void> => {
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
});

CASE("lock-keep-staged-failure", async (): Promise<void> => {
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
});

CASE("lock-same-release-noop", async (): Promise<void> => {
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
});

for (const outcome of await Promise.all(pending)) {
  if (outcome.error !== null) {
    criteriaFailures.push(outcome.tag + ": " + outcome.error.split("\n")[0]);
  }
}
if (criteriaFailures.length > 0) {
  throw new Error("criterion cases failed (" + String(criteriaFailures.length) + "):" + NL + criteriaFailures.join(NL));
}

#!/usr/bin/env bun
// bun.lock policy (A10-A11): lock-kept with dead-registry proof of no
// staging, incoming lock bytes taken, staging rebuild accepted by a frozen
// install, and the refused paths (missing registry dep, file: spec,
// engines.bun outside the running Bun).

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
  runRunner,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";
import { genRegistryManifest, genRegistryPair, startRegistry } from "./root-registry";

const NL: string = String.fromCharCode(10);

const baseManifest = (extra: Record<string, unknown>): Record<string, unknown> =>
  ({ name: "fixture-framework", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, ...extra });

const installedVersion = (dir: string, dep: string): string =>
  (JSON.parse(readFileSync(path.join(dir, "node_modules", dep, "package.json"), "utf8")) as { version: string }).version;

// Smoke (criterion 1): the registry serves a packument plus tarball over
// Bun.serve and genRegistryPair makes a pair a frozen install accepts.
{
  const reg = await startRegistry({ "left-pad": ["1.0.0"] });
  const pair = genRegistryPair("left-pad", "1.0.0", reg.url);
  const dir: string = mkdtempSync(path.join(tmpdir(), "registry-smoke-"));
  writeFile(dir, "package.json", pair.pkg);
  writeFile(dir, "bun.lock", pair.lock);
  writeFile(dir, ".npmrc", "registry=" + reg.url + NL);
  const check = spawnSync("bun", ["install", "--frozen-lockfile", "--ignore-scripts"], { cwd: dir, encoding: "utf8", timeout: 60000 });
  if (check.status !== 0) {
    throw new Error("smoke frozen install failed: " + (check.stderr ?? "").slice(0, 1000));
  }
  if (!existsSync(path.join(dir, "node_modules", "left-pad", "package.json"))) {
    throw new Error("smoke install did not link left-pad");
  }
  rmSync(dir, { recursive: true, force: true });
  reg.stop();
  process.stdout.write("registry-smoke-ok" + NL);
}

// Case A (A10): script-only release, consumer carries an extra dep. The
// consumer is pre-installed, then .npmrc points at a dead port: the run
// must keep HEAD lock bytes with no staging and no install.
{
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
  // Pre-install against the live registry, then kill it for the update.
  const pre = spawnSync("bun", ["install", "--frozen-lockfile", "--ignore-scripts"], { cwd: dir, encoding: "utf8", timeout: 60000 });
  if (pre.status !== 0) {
    throw new Error("pre-install failed: " + (pre.stderr ?? "").slice(0, 1000));
  }
  reg.stop();
  writeFile(dir, ".npmrc", "registry=http://127.0.0.1:1/" + NL);
  const coldCache: string = mkdtempSync(path.join(tmpdir(), "reg-cold-"));
  const result = runRunner(dir, [], { env: { BUN_INSTALL_CACHE_DIR: coldCache } });
  rmSync(coldCache, { recursive: true, force: true });
  if (result.exitCode !== 0) {
    throw new Error("lock-kept run failed (staging would hit the dead registry): exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const lock: string = readFileSync(path.join(dir, "bun.lock"), "utf8");
  if (lock !== consumer.lock) {
    throw new Error("lock-kept did not keep HEAD lock bytes");
  }
  const body: string = git(dir, ["log", "-1", "--format=%B"]);
  if (body.includes("Built bun.lock")) {
    throw new Error("lock-kept commit body claims a rebuild: " + body.slice(0, 300));
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("lock-kept-ok" + NL);
}

// Case B (A10): script-only release, consumer without extra deps takes the
// incoming lock bytes. The incoming lock pins a version resolution that
// only exists after the registry gains 1.1.0.
{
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
  const result = runRunner(dir, []);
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
}

// Case C (A11): consumer extra dep plus a release dep change forces the
// staging rebuild. The committed lock passes a fresh frozen install and
// the commit body names the building Bun version.
{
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
  const result = runRunner(dir, []);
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
}

// Case D (A11): the merged manifest needs a spec the registry lacks. The
// staging build fails, exit 1 carries bun's stderr, and tree/index/marker
// stay untouched.
{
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
  const result = runRunner(dir, []);
  if (result.exitCode !== 1) {
    throw new Error("missing-dep run: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  const combined: string = result.stdout + result.stderr;
  if (!combined.includes("sharp")) {
    throw new Error("missing-dep output lacks bun stderr detail: " + JSON.stringify(combined.slice(0, 800)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  assertMarker(dir, pair.oldReleaseSha);
  reg.stop();
  cleanupPair(pair);
  process.stdout.write("lock-missing-dep-ok" + NL);
}

// Case E (A11): a consumer-owned dep with a file: spec survives the key
// merge, then the merged-manifest scan refuses pre-write naming the spec.
{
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
  const result = runRunner(dir, []);
  if (result.exitCode !== 1) {
    throw new Error("file: spec run: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stdout.includes("file:./vendor/localdep")) {
    throw new Error("file: refusal did not name the spec: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  assertMarker(dir, pair.oldReleaseSha);
  cleanupPair(pair);
  process.stdout.write("lock-file-spec-ok" + NL);
}

// Case F (A11): incoming engines.bun outside the running Bun refuses
// exit 1 pre-write, unconditionally.
{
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
  if (!result.stdout.includes("engines.bun")) {
    throw new Error("engines refusal missing detail: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  assertMarker(dir, pair.oldReleaseSha);
  reg.stop();
  cleanupPair(pair);
  process.stdout.write("lock-engines-ok" + NL);
}


// Case G (R2): no bun.lock anywhere. The incoming engines.bun range check
// is unconditional, so the run refuses exit 1 with and without
// --overwrite instead of applying the release.
{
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
  if (!result.stdout.includes("engines.bun")) {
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
}

// Case H (R3): marked run whose installed release shipped no lock. The
// consumer added a registry dep plus a committed generated lock, and the
// incoming release ships exactly those lock bytes. Rule 1 equality must
// treat installed-absent vs incoming-present as unequal, so the merged
// manifest rebuilds: exit 0 and "Built bun.lock" in the commit body.
{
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
  const result = runRunner(dir, []);
  if (result.exitCode !== 0) {
    throw new Error("lock-adding divergent run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const body: string = git(dir, ["log", "-1", "--format=%B"]);
  if (!body.includes("Built bun.lock with bun " + Bun.version)) {
    throw new Error("lock-adding divergent commit body missing build line: " + JSON.stringify(body.slice(0, 300)));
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
}

// Case I (R3 anchor): a plain consumer on a lockless installed release
// takes the incoming lock bytes via rule 2 when the release adds a lock.
{
  const reg = await startRegistry({ "left-pad": ["1.0.0"] });
  const installed = genRegistryPair("left-pad", "1.0.0", reg.url);
  const pair = setupPair({
    frameworkBase: { "package.json": installed.pkg },
    frameworkUpdate: { "bun.lock": installed.lock },
    consumerExtraFiles: { ".npmrc": "registry=" + reg.url + NL },
  });
  const dir: string = pair.consumerDir;
  const result = runRunner(dir, []);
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
}

#!/usr/bin/env bun
// package.json key merge, happy paths (A6, A8): consumer script and dep
// survive a release that changes a framework script, adds and retires
// deps, and a dep group move is one move or one stop.

import { readFileSync } from "node:fs";
import path from "node:path";

import {
  SEED_LINE,
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  git,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";
import { genRegistryManifest, startRegistry } from "./root-registry";

const NL: string = String.fromCharCode(10);

const manifest = (extra: Record<string, unknown>): Record<string, unknown> =>
  ({ name: "fixture-framework", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, ...extra });

const readPkg = (dir: string): Record<string, unknown> => JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")) as Record<string, unknown>;

const installedVersion = (dir: string, dep: string): string =>
  (JSON.parse(readFileSync(path.join(dir, "node_modules", dep, "package.json"), "utf8")) as { version: string }).version;

// Case A6: consumer script deploy + dep sharp survive a release that
// changes a framework script, adds a dep and retires one. The merged
// manifest differs from both locks, so the lock is rebuilt in staging.
{
  const reg = await startRegistry({ "left-pad": ["1.0.0"], sharp: ["3.0.0"], newdep: ["2.0.0"], retireme: ["1.0.0"] });
  const installed = genRegistryManifest(manifest({ scripts: { build: "echo old" }, dependencies: { "left-pad": "1.0.0", retireme: "1.0.0" } }), reg.url);
  const incoming = genRegistryManifest(manifest({ scripts: { build: "echo new" }, dependencies: { "left-pad": "1.0.0", newdep: "2.0.0" } }), reg.url);
  const consumer = genRegistryManifest(
    manifest({ name: "consumer-app", scripts: { build: "echo old", deploy: "deploy-cmd" }, dependencies: { "left-pad": "1.0.0", retireme: "1.0.0", sharp: "3.0.0" } }),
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
    throw new Error("A6 run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const pkg = readPkg(dir);
  const scripts = pkg.scripts as Record<string, string>;
  const deps = pkg.dependencies as Record<string, string>;
  if (scripts.build !== "echo new") {
    throw new Error("A6 changed script did not take incoming: " + JSON.stringify(scripts));
  }
  if (scripts.deploy !== "deploy-cmd") {
    throw new Error("A6 consumer script lost: " + JSON.stringify(scripts));
  }
  if (deps.sharp !== "3.0.0" || deps["left-pad"] !== "1.0.0" || deps.newdep !== "2.0.0") {
    throw new Error("A6 merged deps wrong: " + JSON.stringify(deps));
  }
  if ("retireme" in deps) {
    throw new Error("A6 retired dep still present: " + JSON.stringify(deps));
  }
  const lock: string = readFileSync(path.join(dir, "bun.lock"), "utf8");
  if (!lock.includes("sharp") || !lock.includes("newdep") || lock.includes("retireme")) {
    throw new Error("A6 rebuilt lock wrong: " + lock.slice(0, 500));
  }
  if (installedVersion(dir, "newdep") !== "2.0.0" || installedVersion(dir, "sharp") !== "3.0.0") {
    throw new Error("A6 install did not land merged deps");
  }
  const body: string = git(dir, ["log", "-1", "--format=%B"]);
  if (!body.includes("Built bun.lock with bun " + Bun.version)) {
    throw new Error("A6 commit body missing build line: " + JSON.stringify(body.slice(0, 300)));
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  reg.stop();
  cleanupPair(pair);
  process.stdout.write("package-keep-ok" + NL);
}

// Case A8a: a framework dep moves dependencies -> devDependencies while
// the consumer kept its value. One move, exit 0, incoming lock taken.
{
  const reg = await startRegistry({ movedep: ["1.0.0"] });
  const installed = genRegistryManifest(manifest({ dependencies: { movedep: "1.0.0" } }), reg.url);
  const incoming = genRegistryManifest(manifest({ devDependencies: { movedep: "1.0.0" } }), reg.url);
  const pair = setupPair({
    frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
    frameworkUpdate: { "package.json": incoming.pkg, "bun.lock": incoming.lock },
    consumerExtraFiles: { ".npmrc": "registry=" + reg.url + NL },
  });
  const dir: string = pair.consumerDir;
  const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
  if (result.exitCode !== 0) {
    throw new Error("group move run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const pkg = readPkg(dir);
  const deps = (pkg.dependencies ?? {}) as Record<string, string>;
  const devDeps = (pkg.devDependencies ?? {}) as Record<string, string>;
  if ("movedep" in deps) {
    throw new Error("group move left the dep in dependencies: " + JSON.stringify(deps));
  }
  if (devDeps.movedep !== "1.0.0") {
    throw new Error("group move did not land in devDependencies: " + JSON.stringify(devDeps));
  }
  const lock: string = readFileSync(path.join(dir, "bun.lock"), "utf8");
  if (lock !== incoming.lock) {
    throw new Error("group move did not take incoming lock bytes");
  }
  if (installedVersion(dir, "movedep") !== "1.0.0") {
    throw new Error("group move install did not land movedep");
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  reg.stop();
  cleanupPair(pair);
  process.stdout.write("package-group-move-ok" + NL);
}

// Case A8b: same move, but the consumer changed the spec. The run stops
// exit 2 listing package.json dep.movedep.
{
  const reg = await startRegistry({ movedep: ["1.0.0"] });
  const installed = genRegistryManifest(manifest({ dependencies: { movedep: "1.0.0" } }), reg.url);
  const incoming = genRegistryManifest(manifest({ devDependencies: { movedep: "1.0.0" } }), reg.url);
  const consumer = genRegistryManifest(manifest({ name: "consumer-app", dependencies: { movedep: "^1.0.0" } }), reg.url);
  const pair = setupPair({
    frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
    frameworkUpdate: { "package.json": incoming.pkg, "bun.lock": incoming.lock },
    consumerExtraFiles: { "package.json": consumer.pkg, "bun.lock": consumer.lock, ".npmrc": "registry=" + reg.url + NL },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const stopped = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
  if (stopped.exitCode !== 2) {
    throw new Error("changed-version move: expected exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500) + " err=" + stopped.stderr.slice(0, 500));
  }
  if (!stopped.stderr.includes("package.json dep.movedep") || !stopped.stderr.includes(SEED_LINE)) {
    throw new Error("changed-version stop missing key line: " + JSON.stringify(stopped.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  assertMarker(dir, pair.oldReleaseSha);
  reg.stop();
  cleanupPair(pair);
  process.stdout.write("package-group-move-stop-ok" + NL);
}

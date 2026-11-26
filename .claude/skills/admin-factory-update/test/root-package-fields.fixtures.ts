#!/usr/bin/env bun
// package.json field policy plus shared-path drops (A9, A13): consumer
// fields survive a field-changing release, consumer-set type/engines and
// an incoming manifest missing them refuse exit 1, and a release that
// drops package.json or bun.lock refuses exit 1.

import { readFileSync } from "node:fs";
import path from "node:path";

import {
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";
import { genRegistryPair, startRegistry } from "./root-registry";

const NL: string = String.fromCharCode(10);

const manifestText = (extra: Record<string, unknown>): string =>
  JSON.stringify({ name: "fixture-framework", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, ...extra }, null, 2) + NL;

const readPkg = (dir: string): Record<string, unknown> => JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")) as Record<string, unknown>;

// Case A9a: the release changes name/version and adds a script plus a new
// top-level field. The merge writes a new file, but consumer-owned fields
// keep their literal values.
{
  const installed: string = manifestText({ scripts: { build: "echo old" } });
  const incoming: string = manifestText({ name: "framework-v2", version: "2.0.0", license: "MIT", scripts: { build: "echo new", lint: "bun lint" }, packageManager: "bun@1.4.2" });
  const consumer: string = JSON.stringify(
    { name: "consumer-app", version: "9.9.9", description: "consumer thing", private: false, license: "Apache-2.0", type: "commonjs", engines: { bun: ">=1.3.4" }, scripts: { build: "echo old" } },
    null,
    2,
  ) + NL;
  const pair = setupPair({
    frameworkBase: { "package.json": installed },
    frameworkUpdate: { "package.json": incoming },
    consumerExtraFiles: { "package.json": consumer },
  });
  const dir: string = pair.consumerDir;
  const result = runRunner(dir, []);
  if (result.exitCode !== 0) {
    throw new Error("field preserve run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const pkg = readPkg(dir);
  const want: Record<string, unknown> = {
    name: "consumer-app",
    version: "9.9.9",
    description: "consumer thing",
    private: false,
    license: "Apache-2.0",
    type: "commonjs",
  };
  for (const k of Object.keys(want)) {
    if (JSON.stringify(pkg[k]) !== JSON.stringify(want[k])) {
      throw new Error("consumer field " + k + " changed: " + JSON.stringify(pkg[k]));
    }
  }
  const scripts = (pkg.scripts ?? {}) as Record<string, string>;
  if (scripts.build !== "echo new" || scripts.lint !== "bun lint") {
    throw new Error("incoming script change missing: " + JSON.stringify(scripts));
  }
  if (pkg.packageManager !== "bun@1.4.2") {
    throw new Error("incoming-only field not added: " + JSON.stringify(pkg.packageManager));
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("package-fields-preserved-ok" + NL);
}

// Case A9b: consumer-set type and engines differ from both installed and
// incoming. Refuses exit 1 before any write, with and without --overwrite.
{
  const installed: string = manifestText({});
  const incoming: string = manifestText({ scripts: { build: "echo new" } });
  const consumer: string = JSON.stringify(
    { name: "consumer-app", private: true, type: "module", engines: { bun: ">=9.9.9" } },
    null,
    2,
  ) + NL;
  const pair = setupPair({
    frameworkBase: { "package.json": installed },
    frameworkUpdate: { "package.json": incoming },
    consumerExtraFiles: { "package.json": consumer },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const plain = runRunner(dir, []);
  if (plain.exitCode !== 1) {
    throw new Error("consumer type/engines: expected exit 1, got " + String(plain.exitCode) + " out=" + plain.stdout.slice(0, 500));
  }
  if (!plain.stderr.includes("type") || !plain.stderr.includes("engines")) {
    throw new Error("type/engines refusal missing detail: " + JSON.stringify(plain.stderr.slice(0, 500)));
  }
  const forced = runRunner(dir, ["--overwrite"]);
  if (forced.exitCode !== 1) {
    throw new Error("consumer type/engines --overwrite: expected exit 1, got " + String(forced.exitCode));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  assertMarker(dir, pair.oldReleaseSha);
  cleanupPair(pair);
  process.stdout.write("package-fields-refused-ok" + NL);
}

// Case A9c: consumer type/engines equal the installed values, so the
// incoming constraint update is taken.
{
  const installed: string = manifestText({});
  const incoming: string = manifestText({ type: "module", engines: { bun: ">=1.4.0" } });
  const pair = setupPair({
    frameworkBase: { "package.json": installed },
    frameworkUpdate: { "package.json": incoming },
  });
  const dir: string = pair.consumerDir;
  const result = runRunner(dir, []);
  if (result.exitCode !== 0) {
    throw new Error("installed-equal fields run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  const pkg = readPkg(dir);
  if (pkg.type !== "module" || JSON.stringify(pkg.engines) !== JSON.stringify({ bun: ">=1.4.0" })) {
    throw new Error("installed-equal fields did not take incoming: " + JSON.stringify({ type: pkg.type, engines: pkg.engines }));
  }
  assertMarker(dir, pair.releaseSha as string);
  cleanupPair(pair);
  process.stdout.write("package-fields-equal-ok" + NL);
}

// Case A9d: the incoming manifest lacks type and engines entirely. The
// runtime-field rule refuses exit 1 pre-write.
{
  const installed: string = manifestText({});
  const incoming: string = JSON.stringify({ name: "fixture-framework", private: true, scripts: { build: "echo new" } }, null, 2) + NL;
  const pair = setupPair({
    frameworkBase: { "package.json": installed },
    frameworkUpdate: { "package.json": incoming },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const result = runRunner(dir, []);
  if (result.exitCode !== 1) {
    throw new Error("missing type/engines: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes("type") || !result.stderr.includes("engines")) {
    throw new Error("missing-fields refusal missing detail: " + JSON.stringify(result.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  assertMarker(dir, pair.oldReleaseSha);
  cleanupPair(pair);
  process.stdout.write("package-fields-missing-ok" + NL);
}

// Case A13a: the release drops package.json while the installed release
// carried it. Refuses exit 1 pre-write.
{
  const pair = setupPair({
    frameworkUpdate: { "package.json": null },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const result = runRunner(dir, []);
  if (result.exitCode !== 1) {
    throw new Error("dropped package.json: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes("package.json")) {
    throw new Error("dropped package.json refusal did not name the path: " + JSON.stringify(result.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  assertMarker(dir, pair.oldReleaseSha);
  cleanupPair(pair);
  process.stdout.write("package-drop-ok" + NL);
}

// Case A13b: the release drops bun.lock while the installed release
// carried it. Refuses exit 1 pre-write.
{
  const reg = await startRegistry({ "left-pad": ["1.0.0"] });
  const installed = genRegistryPair("left-pad", "1.0.0", reg.url);
  const pair = setupPair({
    frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
    frameworkUpdate: { "bun.lock": null },
    consumerExtraFiles: { ".npmrc": "registry=" + reg.url + NL },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
  if (result.exitCode !== 1) {
    throw new Error("dropped bun.lock: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes("bun.lock")) {
    throw new Error("dropped bun.lock refusal did not name the path: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  assertMarker(dir, pair.oldReleaseSha);
  reg.stop();
  cleanupPair(pair);
  process.stdout.write("lock-drop-ok" + NL);
}

// Case A9e: trustedDependencies is a name list. A consumer list survives as
// an array and an incoming-only name is appended.
{
  const installed: string = manifestText({ trustedDependencies: ["ffmpeg-static"] });
  const incoming: string = manifestText({ trustedDependencies: ["ffmpeg-static", "ffprobe-static"] });
  const consumer: string = manifestText({ trustedDependencies: ["ffmpeg-static", "esbuild"] });
  const pair = setupPair({
    frameworkBase: { "package.json": installed },
    frameworkUpdate: { "package.json": incoming },
    consumerExtraFiles: { "package.json": consumer },
  });
  const dir: string = pair.consumerDir;
  const result = runRunner(dir, []);
  if (result.exitCode !== 0) {
    throw new Error("trusted list run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const trusted: unknown = readPkg(dir).trustedDependencies;
  if (JSON.stringify(trusted) !== JSON.stringify(["ffmpeg-static", "esbuild", "ffprobe-static"])) {
    throw new Error("trustedDependencies not merged as a list: " + JSON.stringify(trusted));
  }
  cleanupPair(pair);
  process.stdout.write("package-trusted-list-ok" + NL);
}

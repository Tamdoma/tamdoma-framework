#!/usr/bin/env bun
// Owned-name refusal, markerless (A15): consumer root package.json values
// that never shipped on names the release declares print the shared
// ownership reason per key — dep. keys name the dependency routes, a
// scripts. key names the script routes — each exiting 1 with the tree
// untouched.

import { existsSync, rmSync } from "node:fs";
import path from "node:path";

import {
  DEP_ROUTES,
  MARKER,
  OWNED_NAME,
  SCRIPT_ROUTES,
  assertTreeUnchanged,
  git,
  publishRelease,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);

const pkgText = (build: string, dependencies: Record<string, string>, extraScripts: Record<string, string> = {}): string =>
  JSON.stringify(
    { name: "fixture-framework", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, scripts: { build, ...extraScripts }, dependencies },
    null,
    2,
  ) + NL;

const DEPS_V0: Record<string, string> = { "left-pad": "1.0.0" };
const DEPS_V2: Record<string, string> = { "left-pad": "1.0.0", astro: "^7.3.3", "@astrojs/sitemap": "^3.7.4" };
const PKG_V0: string = pkgText("b0", DEPS_V0, { legacy: "old" });
const PKG_V1: string = pkgText("b1", DEPS_V0, { legacy: "old" });
const PKG_V2: string = pkgText("b2", DEPS_V2, { release: "r1" });

const consumerPkg = (scripts: Record<string, string>, dependencies: Record<string, string>): string =>
  JSON.stringify(
    { name: "consumer-app", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, scripts, dependencies },
    null,
    2,
  ) + NL;

// v0 = installed clone, v1 + v2 = manual framework commits with their own
// release refs so shipped history spans three releases.
const genChain = (consumer: Record<string, string | null>): { dir: string; tmpRoot: string; pre: string; releaseSha: string; oldReleaseSha: string } => {
  const pair = setupPair({
    marker: "none",
    frameworkBase: { "package.json": PKG_V0 },
    frameworkUpdate: { "package.json": PKG_V1 },
    consumerExtraFiles: consumer,
  });
  for (const [rel, c] of [["package.json", PKG_V2]] as const) {
    writeFile(pair.frameworkDir, rel, c);
  }
  git(pair.frameworkDir, ["add", "-f", "-A"]);
  git(pair.frameworkDir, ["commit", "-m", "framework v2"]);
  const releaseSha: string = publishRelease(pair.frameworkDir);
  git(pair.consumerDir, ["fetch", "-q", "tamdomasource"]);
  return { dir: pair.consumerDir, tmpRoot: pair.tmpRoot, pre: pair.pre, releaseSha, oldReleaseSha: pair.oldReleaseSha };
};

const refusalLines = (stdout: string): string[] => stdout.split(NL).filter((l) => l.startsWith("refusal:"));

const assertReason = (label: string, line: string | undefined, key: string, routes: string): void => {
  if (line === undefined || !line.startsWith("refusal: package.json " + key + " ") || !line.includes(OWNED_NAME) || !line.includes(routes)) {
    throw new Error(label + " refusal missing key, ownership or routes: " + JSON.stringify(line));
  }
};

// Case 1: two never-shipped consumer dependency values on release names —
// one refusal line each, naming the key, the ownership and the dep routes.
{
  const chain = genChain({
    "package.json": consumerPkg({ build: "b1", legacy: "old" }, { "left-pad": "1.0.0", astro: "^5.7.0", "@astrojs/sitemap": "^3.3.0" }),
  });
  const dir: string = chain.dir;
  const before = snapshotInventory(dir);
  const result = runRunnerWithGenesis(dir, [], chain.oldReleaseSha);
  if (result.exitCode !== 1) {
    throw new Error("markerless dep names: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  const lines: string[] = refusalLines(result.stdout);
  if (lines.length !== 2) {
    throw new Error("expected one refusal per owned dep name, got " + JSON.stringify(lines));
  }
  assertReason("dep.@astrojs/sitemap", lines[0], "dep.@astrojs/sitemap", DEP_ROUTES);
  assertReason("dep.astro", lines[1], "dep.astro", DEP_ROUTES);
  assertTreeUnchanged(dir, before, chain.pre);
  if (existsSync(path.join(dir, MARKER))) {
    throw new Error("refusal wrote the marker");
  }
  rmSync(chain.tmpRoot, { recursive: true, force: true });
  process.stdout.write("markerless-owned-dep-names-ok" + NL);
}

// Case 2: a never-shipped consumer value on a script name the release
// declares prints the same ownership text with the script routes.
{
  const chain = genChain({
    "package.json": consumerPkg({ build: "rogue", legacy: "old" }, { "left-pad": "1.0.0" }),
  });
  const dir: string = chain.dir;
  const before = snapshotInventory(dir);
  const result = runRunnerWithGenesis(dir, [], chain.oldReleaseSha);
  if (result.exitCode !== 1) {
    throw new Error("markerless script name: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  const lines: string[] = refusalLines(result.stdout);
  if (lines.length !== 1) {
    throw new Error("expected one refusal for the owned script name, got " + JSON.stringify(lines));
  }
  assertReason("scripts.build", lines[0], "scripts.build", SCRIPT_ROUTES);
  assertTreeUnchanged(dir, before, chain.pre);
  if (existsSync(path.join(dir, MARKER))) {
    throw new Error("refusal wrote the marker");
  }
  rmSync(chain.tmpRoot, { recursive: true, force: true });
  process.stdout.write("markerless-owned-script-name-ok" + NL);
}

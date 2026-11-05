#!/usr/bin/env bun
// Markerless shared roots (A12): a no-marker consumer three releases
// behind gets an older-release-equal CLAUDE.md block replaced byte-exact,
// an older-release-equal script takes incoming, consumer-only script and
// dep stay, an incoming-only name is added, an older-than-incoming key is
// kept, and a never-shipped block plus a never-shipped key value each
// refuse exit 1.

import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

import {
  MARKER,
  OWNED_NAME,
  SCRIPT_ROUTES,
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  git,
  publishRelease,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";
import { genRegistryManifest, startRegistry } from "./root-registry";

const NL: string = String.fromCharCode(10);
const claude = (version: string, inner: string): string =>
  "<!-- TAMDOMA-FRAMEWORK " + version + " -->" + NL + inner + "<!-- /TAMDOMA-FRAMEWORK -->" + NL;
const GITIGNORE_V2: string = "# >>> tamdoma-framework >>>" + NL + ".spec/" + NL + "node_modules/" + NL + "dist/" + NL + "# <<< tamdoma-framework <<<" + NL;

const pkgText = (build: string, extraScripts: Record<string, string>): string =>
  JSON.stringify(
    { name: "fixture-framework", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, scripts: { build, ...extraScripts }, dependencies: { "left-pad": "1.0.0" } },
    null,
    2,
  ) + NL;

const CLAUDE_V0: string = claude("v0.0.1", "alpha" + NL);
const CLAUDE_V1: string = claude("v0.0.2", "beta" + NL);
const CLAUDE_V2: string = claude("v0.0.3", "gamma" + NL);
const PKG_V0: string = pkgText("b0", { legacy: "old" });
const PKG_V1: string = pkgText("b1", { legacy: "old" });
const PKG_V2: string = pkgText("b2", { release: "r1" });
const CONSUMER_CLAUDE: string = "# Consumer top" + NL + NL + CLAUDE_V0 + "# Consumer bottom" + NL;
const consumerPkg = (build: string): string =>
  JSON.stringify(
    { name: "consumer-app", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, scripts: { build, legacy: "old", conly: "mine" }, dependencies: { "left-pad": "1.0.0", conlydep: "2.0.0" } },
    null,
  2,
  ) + NL;

// v0 = installed clone, v1 + v2 = manual framework commits with their own
// release refs so shipped history spans three releases.
const genChain = (consumer: Record<string, string | null>): { dir: string; tmpRoot: string; pre: string; releaseSha: string; oldReleaseSha: string } => {
  const pair = setupPair({
    marker: "none",
    frameworkBase: { "CLAUDE.md": CLAUDE_V0, "package.json": PKG_V0 },
    frameworkUpdate: { "CLAUDE.md": CLAUDE_V1, "package.json": PKG_V1 },
    consumerExtraFiles: consumer,
  });
  for (const [rel, c] of [["CLAUDE.md", CLAUDE_V2], ["package.json", PKG_V2], [".gitignore", GITIGNORE_V2]] as const) {
    writeFile(pair.frameworkDir, rel, c);
  }
  git(pair.frameworkDir, ["add", "-f", "-A"]);
  git(pair.frameworkDir, ["commit", "-m", "framework v2"]);
  const releaseSha: string = publishRelease(pair.frameworkDir);
  git(pair.consumerDir, ["fetch", "-q", "tamdomasource"]);
  return { dir: pair.consumerDir, tmpRoot: pair.tmpRoot, pre: pair.pre, releaseSha, oldReleaseSha: pair.oldReleaseSha };
};

// Success mix: every shared rule lands in one consumer.
{
  const reg = await startRegistry({ "left-pad": ["1.0.0"], conlydep: ["2.0.0"] });
  const consumerManifest: string = consumerPkg("b1");
  const lockPair = genRegistryManifest(JSON.parse(consumerManifest) as Record<string, unknown>, reg.url);
  const chain = genChain({
    "CLAUDE.md": CONSUMER_CLAUDE,
    ".gitignore": "# >>> tamdoma-framework >>>" + NL + ".spec/" + NL + "node_modules/" + NL + "# <<< tamdoma-framework <<<" + NL + "consumer-rule" + NL,
    "package.json": consumerManifest,
    "bun.lock": lockPair.lock,
    ".npmrc": "registry=" + reg.url + NL,
  });
  const dir: string = chain.dir;
  const result = runRunnerWithGenesis(dir, [], chain.oldReleaseSha);
  if (result.exitCode !== 0) {
    throw new Error("markerless shared run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const wantClaude: string = "# Consumer top" + NL + NL + CLAUDE_V2 + "# Consumer bottom" + NL;
  const gotClaude: string = readFileSync(path.join(dir, "CLAUDE.md"), "utf8");
  if (gotClaude !== wantClaude) {
    throw new Error("older-release-equal block not replaced byte-exact: " + JSON.stringify(gotClaude));
  }
  const wantIgnore: string = GITIGNORE_V2 + "consumer-rule" + NL;
  const gotIgnore: string = readFileSync(path.join(dir, ".gitignore"), "utf8");
  if (gotIgnore !== wantIgnore) {
    throw new Error("older-release-equal .gitignore block not replaced: " + JSON.stringify(gotIgnore));
  }
  const pkg = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")) as { name: string; scripts: Record<string, string>; dependencies: Record<string, string> };
  if (pkg.name !== "consumer-app") {
    throw new Error("consumer name lost: " + pkg.name);
  }
  if (pkg.scripts.build !== "b2") {
    throw new Error("older-release-equal script did not take incoming: " + JSON.stringify(pkg.scripts));
  }
  if (pkg.scripts.legacy !== "old") {
    throw new Error("older-than-incoming key not kept: " + JSON.stringify(pkg.scripts));
  }
  if (pkg.scripts.conly !== "mine") {
    throw new Error("consumer-only script not kept: " + JSON.stringify(pkg.scripts));
  }
  if (pkg.scripts.release !== "r1") {
    throw new Error("incoming-only script not added: " + JSON.stringify(pkg.scripts));
  }
  if (pkg.dependencies.conlydep !== "2.0.0" || pkg.dependencies["left-pad"] !== "1.0.0") {
    throw new Error("dependency merge wrong: " + JSON.stringify(pkg.dependencies));
  }
  const lock: string = readFileSync(path.join(dir, "bun.lock"), "utf8");
  if (lock !== lockPair.lock) {
    throw new Error("consumer lock not kept");
  }
  assertMarker(dir, chain.releaseSha);
  assertCommitDelta(dir, chain.pre, 1);
  reg.stop();
  rmSync(chain.tmpRoot, { recursive: true, force: true });
  process.stdout.write("markerless-shared-mix-ok" + NL);
}

// Never-shipped CLAUDE.md block refuses exit 1.
{
  const chain = genChain({
    "CLAUDE.md": "# Consumer top" + NL + NL + claude("v9.9.9", "rogue" + NL) + "# Consumer bottom" + NL,
    "package.json": consumerPkg("b1"),
  });
  const dir: string = chain.dir;
  const before = snapshotInventory(dir);
  const result = runRunnerWithGenesis(dir, [], chain.oldReleaseSha);
  if (result.exitCode !== 1) {
    throw new Error("never-shipped block: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stdout.includes("CLAUDE.md")) {
    throw new Error("never-shipped block refusal did not name CLAUDE.md: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, chain.pre);
  if (existsSync(path.join(dir, MARKER))) {
    throw new Error("refusal wrote the marker");
  }
  assertCommitDelta(dir, chain.pre, 0);
  rmSync(chain.tmpRoot, { recursive: true, force: true });
  process.stdout.write("markerless-block-refused-ok" + NL);
}

// A framework-claimed script with a never-shipped consumer value refuses
// exit 1.
{
  const chain = genChain({
    "CLAUDE.md": CONSUMER_CLAUDE,
    "package.json": consumerPkg("rogue"),
  });
  const dir: string = chain.dir;
  const before = snapshotInventory(dir);
  const result = runRunnerWithGenesis(dir, [], chain.oldReleaseSha);
  if (result.exitCode !== 1) {
    throw new Error("never-shipped key: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stdout.includes("scripts.build")) {
    throw new Error("never-shipped key refusal did not name scripts.build: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  const keyLine: string | undefined = result.stdout.split(NL).filter((l) => l.startsWith("refusal:"))[0];
  if (keyLine === undefined || !keyLine.startsWith("refusal: package.json scripts.build ") || !keyLine.includes(OWNED_NAME) || !keyLine.includes(SCRIPT_ROUTES)) {
    throw new Error("never-shipped key refusal missing key, ownership or routes: " + JSON.stringify(keyLine));
  }
  assertTreeUnchanged(dir, before, chain.pre);
  if (existsSync(path.join(dir, MARKER))) {
    throw new Error("refusal wrote the marker");
  }
  assertCommitDelta(dir, chain.pre, 0);
  rmSync(chain.tmpRoot, { recursive: true, force: true });
  process.stdout.write("markerless-key-refused-ok" + NL);
}

// Verbatim shipped files (F1, R7): a consumer holding a byte-identical
// copy of an older release's CLAUDE.md (v0) and package.json (v1) is
// adopted, not refused. Dependency-free manifests keep the run offline.
const verbatimPkg = (build: string): string =>
  JSON.stringify({ name: "fixture-framework", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, scripts: { build } }, null, 2) + NL;
const VPKG_V0: string = verbatimPkg("b0");
const VPKG_V1: string = verbatimPkg("b1");
const VPKG_V2: string = verbatimPkg("b2");
{
  const pair = setupPair({
    marker: "none",
    frameworkBase: { "CLAUDE.md": CLAUDE_V0, "package.json": VPKG_V0 },
    frameworkUpdate: { "CLAUDE.md": CLAUDE_V1, "package.json": VPKG_V1 },
    consumerExtraFiles: { "package.json": VPKG_V1 },
  });
  writeFile(pair.frameworkDir, "CLAUDE.md", CLAUDE_V2);
  writeFile(pair.frameworkDir, "package.json", VPKG_V2);
  git(pair.frameworkDir, ["add", "-f", "-A"]);
  git(pair.frameworkDir, ["commit", "-m", "framework v2"]);
  const releaseSha: string = publishRelease(pair.frameworkDir);
  git(pair.consumerDir, ["fetch", "-q", "tamdomasource"]);
  const dir: string = pair.consumerDir;
  const result = runRunnerWithGenesis(dir, [], pair.oldReleaseSha);
  if (result.exitCode !== 0) {
    throw new Error("markerless verbatim run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const gotClaude: string = readFileSync(path.join(dir, "CLAUDE.md"), "utf8");
  if (gotClaude !== CLAUDE_V2) {
    throw new Error("verbatim block not replaced byte-exact: " + JSON.stringify(gotClaude));
  }
  const pkg = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")) as { scripts: Record<string, string> };
  if (pkg.scripts.build !== "b2") {
    throw new Error("verbatim script did not take incoming: " + JSON.stringify(pkg.scripts));
  }
  assertMarker(dir, releaseSha);
  assertCommitDelta(dir, pair.pre, 1);
  rmSync(pair.tmpRoot, { recursive: true, force: true });
  process.stdout.write("markerless-verbatim-ok" + NL);
}

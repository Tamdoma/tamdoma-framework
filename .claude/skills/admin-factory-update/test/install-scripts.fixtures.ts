#!/usr/bin/env bun
// updater-install criteria 1, 2 and 3: an update across a lock change
// finishes trusted packages' install scripts and drops packages the new
// lock no longer names; an update whose lock is unchanged runs no install.
// The consumer's first install is a direct `bun install --ignore-scripts`
// (the state the bug produced, setup per design), then the worktree runner
// performs the update.

import {
  RUNNER_PATH,
  assertCommitDelta,
  assertMarker,
  assertOwnedMatchesRelease,
  cleanupPair,
  git,
  ownedFiles,
  publishRelease,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  writeFile,
} from "./fixture-harness";
import { genRegistryManifest, startRegistry } from "./root-registry";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const NL = String.fromCharCode(10);
const POSTINSTALL = "bun -e 'require(\"node:fs\").writeFileSync(\"postinstall-ran\",\"1\")'";

const installDirect = (consumerDir: string, args: readonly string[]): void => {
  const r = spawnSync("bun", args as string[], { cwd: consumerDir, encoding: "utf8", timeout: 120000 });
  if (r.status !== 0) {
    throw new Error("direct bun install failed: " + String(r.stderr ?? "").slice(0, 1000));
  }
};

{
  const reg = await startRegistry(
    { "postinstall-dep": ["1.0.0"], "legacy-bin": ["1.0.0"] },
    {
      "postinstall-dep": { scripts: { postinstall: POSTINSTALL } },
      "legacy-bin": { bin: { "legacy-bin": "cli.js" } },
    },
  );
  const oldPair = genRegistryManifest(
    {
      name: "fixture-framework",
      private: true,
      type: "commonjs",
      engines: { bun: ">=1.3.4" },
      dependencies: { "postinstall-dep": "1.0.0", "legacy-bin": "1.0.0" },
      trustedDependencies: ["postinstall-dep"],
    },
    reg.url,
  );
  const newPair = genRegistryManifest(
    {
      name: "fixture-framework",
      private: true,
      type: "commonjs",
      engines: { bun: ">=1.3.4" },
      dependencies: { "postinstall-dep": "1.0.0" },
      trustedDependencies: ["postinstall-dep"],
    },
    reg.url,
  );
  if (oldPair.lock === newPair.lock) {
    throw new Error("fixture setup wrong: locks identical");
  }
  const pair = setupPair({
    frameworkBase: { "package.json": oldPair.pkg, "bun.lock": oldPair.lock },
    frameworkUpdate: { "package.json": newPair.pkg, "bun.lock": newPair.lock },
    consumerExtraFiles: { ".npmrc": "registry=" + reg.url + NL },
  });
  const release2 = pair.releaseSha as string;
  const markerFile = path.join(pair.consumerDir, "node_modules/postinstall-dep/postinstall-ran");
  const legacyPkg = path.join(pair.consumerDir, "node_modules/legacy-bin");
  const legacyBin = path.join(pair.consumerDir, "node_modules/.bin/legacy-bin");

  // The real broken state: installed at the old release with
  // --ignore-scripts, so the trusted package's script output is absent
  // and the dropped package is still linked.
  installDirect(pair.consumerDir, ["install", "--frozen-lockfile", "--ignore-scripts"]);
  if (existsSync(markerFile)) {
    throw new Error("fixture setup wrong: postinstall-ran present before the update");
  }
  if (!existsSync(legacyPkg) || !existsSync(legacyBin)) {
    throw new Error("fixture setup wrong: legacy-bin not installed before the update");
  }
  const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release2);
  const updated = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha);
  if (updated.exitCode !== 0) {
    throw new Error("update run failed: exit=" + String(updated.exitCode) + " err=" + updated.stderr.slice(0, 500));
  }
  // Criterion 1: the trusted package's install-script output now exists.
  if (!existsSync(markerFile)) {
    throw new Error("trusted package install script did not run: postinstall-ran absent after update");
  }
  // Criterion 2: the dropped package is gone from node_modules and .bin.
  if (existsSync(legacyPkg)) {
    throw new Error("dropped package still present in node_modules");
  }
  if (existsSync(legacyBin)) {
    throw new Error("dropped package still linked in node_modules/.bin");
  }
  assertOwnedMatchesRelease(pair.consumerDir, release2, owned);
  assertMarker(pair.consumerDir, release2);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);

  // Criterion 3: a docs-only release carries an identical bun.lock, so
  // the update runs no install. postinstall-ran is deleted first, so any
  // install (scripts on) recreates it; the sentinel dies only if
  // node_modules is removed.
  writeFile(pair.frameworkDir, "docs/keep.md", "# Docs\n\nDocs-only change.\n");
  git(pair.frameworkDir, ["add", "-A"]);
  git(pair.frameworkDir, ["commit", "-m", "framework docs only"]);
  const release3 = publishRelease(pair.frameworkDir);
  git(pair.consumerDir, ["fetch", "-q", "tamdomasource"]);
  const sentinel = path.join(pair.consumerDir, "node_modules/.updater-install-sentinel");
  rmSync(markerFile, { force: true });
  writeFileSync(sentinel, "x");
  const owned3 = ownedFiles(pair.consumerDir, release2, release3);
  const noop = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha);
  if (noop.exitCode !== 0) {
    throw new Error("equal-lock update failed: exit=" + String(noop.exitCode) + " err=" + noop.stderr.slice(0, 500));
  }
  if (existsSync(markerFile)) {
    throw new Error("install ran on an equal-lock update: postinstall-ran recreated");
  }
  if (!existsSync(sentinel)) {
    throw new Error("node_modules was removed on an equal-lock update");
  }
  if (existsSync(legacyBin)) {
    throw new Error("equal-lock update restored a dropped package link");
  }
  assertOwnedMatchesRelease(pair.consumerDir, release3, owned3);
  assertMarker(pair.consumerDir, release3);
  assertCommitDelta(pair.consumerDir, pair.pre, 2);
  reg.stop();
  cleanupPair(pair);
  process.stdout.write("install-scripts-ok\n");
}

// F5 regression case: the consumer's root package.json carries a
// postinstall that reads the caller's stdin. The install must forward it:
// with the probe line piped in the script passes and the update completes;
// the previous repair's default piped stdin gave the script EOF, failing
// an update the input was meant to allow.
{
  const probeScript = 'bun -e \'let d="";process.stdin.on("data",(c)=>d+=c);process.stdin.on("end",()=>process.exit(d.includes("stdin-probe-line")?0:1));setTimeout(()=>process.exit(2),5000);process.stdin.resume()\'';
  const pkg: string = JSON.stringify({
    name: "fixture-framework",
    private: true,
    type: "commonjs",
    engines: { bun: ">=1.3.4" },
    scripts: { postinstall: probeScript },
  }, null, 2) + NL;
  const pair = setupPair({
    frameworkBase: { "package.json": pkg },
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nStdin-probe docs change.\n" },
  });
  const release = pair.releaseSha as string;
  // The consumer's root package.json already equals the release's, so the
  // shared merge is clean and the update completes with one commit.
  const updated = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha, { input: "stdin-probe-line\n" });
  if (updated.exitCode !== 0) {
    throw new Error("stdin-forwarding update failed: exit=" + String(updated.exitCode) + " out=" + updated.stdout.slice(0, 500) + " err=" + updated.stderr.slice(0, 500));
  }
  assertMarker(pair.consumerDir, release);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("install-stdin-forwarding-ok\n");
}


// F6 regression case: a delegated run whose install fails must preserve
// diagnostics the older-generation child emitted only on stdout. The
// release ships the pre-pipe runner generation: failBoth mirrors failure
// text to both streams and bun install inherits, so the postinstall's
// stdout-only diagnosis and the mirrored failBoth line both reach the
// parent's captured stdout. The parent must forward the unique line once
// on stderr, keep exactly one copy of the mirrored line, and keep its own
// stdout empty.
{
  const runnerText: string = readFileSync(RUNNER_PATH, "utf8");
  const rootFilesText: string = readFileSync(new URL("../scripts/root-files.ts", import.meta.url), "utf8");
  const reservedText: string = readFileSync(new URL("../scripts/reserved-dev-paths.ts", import.meta.url), "utf8");
  const doubled: string = runnerText.replace(
    "function failBoth(message: string, code: number): never {\n  process.stderr.write(message + NL);",
    "function failBoth(message: string, code: number): never {\n  process.stdout.write(message + NL);\n  process.stderr.write(message + NL);",
  );
  // Restore the pre-pipe runInstall body: inherit-only spawn, no capture
  // and no re-emit lines, matching the generation the defect came from.
  const legacy: string = doubled
    .replace(
      'const result: SpawnSyncReturns<string> = spawnSync("bun", ["install", "--frozen-lockfile"], {\n    cwd: cwd,\n    stdio: ["inherit", "pipe", "pipe"],\n    encoding: "utf8",\n    maxBuffer: GIT_MAX_BUFFER\n  });',
      'const result = spawnSync("bun", ["install", "--frozen-lockfile"], {\n    cwd: cwd,\n    stdio: "inherit",\n    encoding: "utf8"\n  });',
    )
    .replace(
      '  if (code !== 0) {\n    process.stderr.write(result.stdout);\n    process.stderr.write(result.stderr);\n    rmSync(nm, { recursive: true, force: true });',
      '  if (code !== 0) {\n    rmSync(nm, { recursive: true, force: true });',
    )
    .replace(
      '  // Success-path install output goes to stderr alone: stdout is exit-0\n  // result lines only, so install noise can never strand on stdout when a\n  // later step fails (harness-owns-empty-stdout).\n  process.stderr.write(result.stdout);\n  process.stderr.write(result.stderr);\n};\nconst writeMarker',
      '};\nconst writeMarker',
    );
  const reverts: boolean = legacy.includes('stdio: "inherit",\n    encoding: "utf8"\n  });')
    && !legacy.includes("process.stderr.write(result.stderr);")
    && legacy.includes("process.stdout.write(message + NL);")
    && legacy !== runnerText;
  if (!reverts) {
    throw new Error("fixture setup wrong: legacy runner variants not applied");
  }
  // The diagnosis must not appear in the echoed command line, so the
  // script lives in a file the framework ships; an inline -e text would
  // echo the diagnostic onto stderr and make the count assertion vacuous.
  const diagScript = "bun asset-check.ts";
  const pkg: string = JSON.stringify({
    name: "fixture-framework",
    private: true,
    type: "commonjs",
    engines: { bun: ">=1.3.4" },
    scripts: { postinstall: diagScript },
  }, null, 2) + NL;
  const pair = setupPair({
    frameworkBase: {
      "package.json": pkg,
      "asset-check.ts": 'process.stdout.write("Cannot build assets: generated input missing\\n");\nprocess.exit(1);\n',
    },
    frameworkUpdate: {
      [".claude/skills/admin-factory-update/scripts/run-factory-update.ts"]: legacy + NL + "// release-runner legacy install variant" + NL,
      ".claude/skills/admin-factory-update/scripts/root-files.ts": rootFilesText,
      ".claude/skills/admin-factory-update/scripts/reserved-dev-paths.ts": reservedText,
      "docs/keep.md": "# Docs\n\nDelegated-install docs change.\n",
    },
  });
  const release = pair.releaseSha as string;
  const failed = runRunner(pair.consumerDir, [release]);
  if (failed.exitCode !== 1) {
    throw new Error("delegated install failure: expected exit 1, got " + String(failed.exitCode) + " out=" + failed.stdout.slice(0, 500) + " err=" + failed.stderr.slice(0, 500));
  }
  const diag = "Cannot build assets: generated input missing";
  const diagCopies = failed.stderr.split(diag).length - 1;
  if (diagCopies !== 1) {
    throw new Error("delegated install failure: diagnostic line count " + String(diagCopies) + " on stderr: " + JSON.stringify(failed.stderr.slice(0, 800)));
  }
  const mirrored = "bun install failed (exit 1)";
  const mirrorCopies = failed.stderr.split(mirrored).length - 1;
  if (mirrorCopies !== 1) {
    throw new Error("delegated install failure: mirrored failure line count " + String(mirrorCopies) + " on stderr: " + JSON.stringify(failed.stderr.slice(0, 800)));
  }
  if (!failed.stderr.includes("git diff --cached --name-only -z")) {
    throw new Error("delegated install failure: stderr missing recovery text: " + JSON.stringify(failed.stderr.slice(0, 800)));
  }
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("install-delegated-diag-ok\n");
}

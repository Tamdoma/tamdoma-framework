#!/usr/bin/env bun
// Shared worktree checks (A5, D7): an untracked .mcp.json and an ignored
// README.md absent from HEAD are left byte-identical and unstaged;
// a symlink over the tracked .gitignore and an uncommitted edit outside
// the CLAUDE.md block each refuse exit 1, with and without --overwrite,
// leaving tree, index and marker unchanged. A bun.lock result marked for
// staged finishing counts as a write path, so a dirty bun.lock refuses
// before bun can rewrite it.

import { appendFileSync, lstatSync, readFileSync, readlinkSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";

import {
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  gitTry,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";
import { genRegistryPair, startRegistry } from "./root-registry";

const NL: string = String.fromCharCode(10);
const GITIGNORE_NEW: string = "# >>> tamdoma-framework >>>" + NL + ".spec/" + NL + "node_modules/" + NL + "dist/" + NL + "# <<< tamdoma-framework <<<" + NL;
const CLAUDE_OLD: string = "<!-- TAMDOMA-FRAMEWORK v2.0.0 -->" + NL + "framework v0" + NL + "<!-- /TAMDOMA-FRAMEWORK -->" + NL;
const CLAUDE_NEW: string = "<!-- TAMDOMA-FRAMEWORK v2.0.1 -->" + NL + "framework v1" + NL + "<!-- /TAMDOMA-FRAMEWORK -->" + NL;

const tracked = (dir: string, rel: string): boolean => gitTry(dir, ["ls-files", "--error-unmatch", "--", rel]).ok;

// Case A: seeds the incoming release would create exist on disk already
// (untracked and ignored). Both run modes leave them byte-identical and
// unstaged.
const seedCase = (args: readonly string[], tag: string): void => {
  const plantedMcp: string = "{ consumer mcp }" + NL;
  const plantedReadme: string = "# Consumer readme" + NL;
  const pair = setupPair({
    frameworkBase: { ".mcp.json": null, "README.md": null },
    frameworkUpdate: { ".mcp.json": "{ incoming mcp }" + NL, "README.md": "# Incoming readme" + NL },
  });
  const dir: string = pair.consumerDir;
  writeFile(dir, ".mcp.json", plantedMcp);
  writeFile(dir, "README.md", plantedReadme);
  appendFileSync(path.join(dir, ".git", "info", "exclude"), "README.md" + NL);
  const result = runRunner(dir, args);
  if (result.exitCode !== 0) {
    throw new Error("seed-on-disk (" + tag + ") failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  if (readFileSync(path.join(dir, ".mcp.json"), "utf8") !== plantedMcp) {
    throw new Error("seed-on-disk (" + tag + ") rewrote untracked .mcp.json");
  }
  if (readFileSync(path.join(dir, "README.md"), "utf8") !== plantedReadme) {
    throw new Error("seed-on-disk (" + tag + ") rewrote ignored README.md");
  }
  if (tracked(dir, ".mcp.json") || tracked(dir, "README.md")) {
    throw new Error("seed-on-disk (" + tag + ") staged a consumer seed file");
  }
  const status = gitTry(dir, ["status", "--porcelain=v1", "--ignored"]);
  const mcpLine: string | undefined = status.stdout.split(NL).find((l: string): boolean => l.endsWith(".mcp.json"));
  const readmeLine: string | undefined = status.stdout.split(NL).find((l: string): boolean => l.endsWith("README.md"));
  if (mcpLine === undefined || !mcpLine.startsWith("?? ")) {
    throw new Error("seed-on-disk (" + tag + ") .mcp.json not left untracked: " + JSON.stringify(status.stdout.slice(0, 400)));
  }
  if (readmeLine === undefined || !readmeLine.startsWith("!! ")) {
    throw new Error("seed-on-disk (" + tag + ") README.md not left ignored: " + JSON.stringify(status.stdout.slice(0, 400)));
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
};
seedCase([], "plain");
process.stdout.write("worktree-seed-on-disk-ok" + NL);
seedCase(["--overwrite"], "overwrite");
process.stdout.write("worktree-seed-on-disk-overwrite-ok" + NL);

// Case B: a symlink replacing the tracked .gitignore refuses exit 1,
// before any write, with and without --overwrite.
for (const args of [[], ["--overwrite"]]) {
  const pair = setupPair({
    frameworkUpdate: { ".gitignore": GITIGNORE_NEW },
  });
  const dir: string = pair.consumerDir;
  rmSync(path.join(dir, ".gitignore"), { force: true });
  symlinkSync("CLAUDE.md", path.join(dir, ".gitignore"));
  const before = snapshotInventory(dir);
  const result = runRunner(dir, args);
  if (result.exitCode !== 1) {
    throw new Error("symlink .gitignore (" + args.join(" ") + "): expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes(".gitignore")) {
    throw new Error("symlink .gitignore refusal did not name the path: " + JSON.stringify(result.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  const st = lstatSync(path.join(dir, ".gitignore"));
  if (!st.isSymbolicLink() || readlinkSync(path.join(dir, ".gitignore")) !== "CLAUDE.md") {
    throw new Error("symlink .gitignore (" + args.join(" ") + ") lost the planted symlink");
  }
  assertMarker(dir, pair.oldReleaseSha);
  assertCommitDelta(dir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("worktree-symlink-" + (args.length === 0 ? "plain" : "overwrite") + "-ok" + NL);
}

// Case C: an uncommitted edit outside the CLAUDE.md block refuses exit 1
// (dirty at a write path), with and without --overwrite.
for (const args of [[], ["--overwrite"]]) {
  const pair = setupPair({
    frameworkBase: { "CLAUDE.md": CLAUDE_OLD },
    frameworkUpdate: { "CLAUDE.md": CLAUDE_NEW },
  });
  const dir: string = pair.consumerDir;
  const planted: string = CLAUDE_OLD + "# Consumer section" + NL;
  writeFile(dir, "CLAUDE.md", CLAUDE_OLD);
  appendFileSync(path.join(dir, "CLAUDE.md"), "# Consumer section" + NL);
  const before = snapshotInventory(dir);
  const result = runRunner(dir, args);
  if (result.exitCode !== 1) {
    throw new Error("dirty CLAUDE.md (" + args.join(" ") + "): expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes("CLAUDE.md")) {
    throw new Error("dirty CLAUDE.md refusal did not name the path: " + JSON.stringify(result.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  if (readFileSync(path.join(dir, "CLAUDE.md"), "utf8") !== planted) {
    throw new Error("dirty CLAUDE.md (" + args.join(" ") + ") changed on disk");
  }
  assertMarker(dir, pair.oldReleaseSha);
  assertCommitDelta(dir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("worktree-dirty-claude-" + (args.length === 0 ? "plain" : "overwrite") + "-ok" + NL);
}

// Case D: a bun.lock result marked for staged finishing counts as a write
// path, so a dirty bun.lock refuses exit 1 before the staged build can
// rewrite it, with and without --overwrite.
for (const args of [[], ["--overwrite"]]) {
  const reg = await startRegistry({ "left-pad": ["1.0.0"] });
  const installed = genRegistryPair("left-pad", "1.0.0", reg.url);
  const pair = setupPair({
    frameworkBase: { "package.json": installed.pkg, "bun.lock": installed.lock },
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nUpstream changed.\n" },
    consumerExtraFiles: { "bun.lock": installed.lock, ".npmrc": "registry=" + reg.url + NL },
  });
  const dir: string = pair.consumerDir;
  const planted: string = installed.lock + "# consumer edit" + NL;
  writeFile(dir, "bun.lock", planted);
  const before = snapshotInventory(dir);
  const result = runRunnerWithGenesis(dir, args, pair.oldReleaseSha);
  if (result.exitCode !== 1) {
    throw new Error("dirty bun.lock (" + args.join(" ") + "): expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes("bun.lock")) {
    throw new Error("dirty bun.lock refusal did not name the path: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  if (readFileSync(path.join(dir, "bun.lock"), "utf8") !== planted) {
    throw new Error("dirty bun.lock (" + args.join(" ") + ") changed on disk");
  }
  assertMarker(dir, pair.oldReleaseSha);
  assertCommitDelta(dir, pair.pre, 0);
  reg.stop();
  cleanupPair(pair);
  process.stdout.write("worktree-dirty-lock-" + (args.length === 0 ? "plain" : "overwrite") + "-ok" + NL);
}

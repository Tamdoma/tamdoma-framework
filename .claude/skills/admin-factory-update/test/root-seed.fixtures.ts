#!/usr/bin/env bun
// Seed-once policy (A4, R4): consumer .mcp.json and README.md survive a
// release changing both byte-identical, a seed absent from HEAD and disk
// is created, a dropped README.md stays in place, and --check reports
// seed-skipped for the kept file.

import { readFileSync } from "node:fs";
import path from "node:path";

import {
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  gitTry,
  runRunner,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const MCP_OLD: string = JSON.stringify({ mcpServers: { alpha: { command: "alpha" }, beta: { command: "beta", args: ["-x"] } } }, null, 2) + NL;
const MCP_NEW: string = JSON.stringify({ mcpServers: { alpha: { command: "alpha2" }, beta: { command: "beta2" } } }, null, 2) + NL;
const README_OLD: string = "# Old readme" + NL;
const README_NEW: string = "# New readme" + NL;

// Case A (A4, R4): the release changes both seeds; the consumer files are
// kept byte-identical. --check names seed-skipped for the kept .mcp.json.
{
  const pair = setupPair({
    frameworkBase: { ".mcp.json": MCP_OLD, "README.md": README_OLD },
    frameworkUpdate: { ".mcp.json": MCP_NEW, "README.md": README_NEW },
    consumerExtraFiles: { ".mcp.json": MCP_OLD, "README.md": "# Consumer readme" + NL },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const check = runRunner(dir, ["--check"]);
  if (check.exitCode !== 0) {
    throw new Error("seed --check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 500));
  }
  if (!check.stdout.includes("shared: .mcp.json seed-skipped")) {
    throw new Error("--check missing .mcp.json seed-skipped line: " + JSON.stringify(check.stdout.slice(0, 800)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  const result = runRunner(dir, []);
  if (result.exitCode !== 0) {
    throw new Error("seed keep run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const mcp: string = readFileSync(path.join(dir, ".mcp.json"), "utf8");
  if (mcp !== MCP_OLD) {
    throw new Error("consumer .mcp.json not kept byte-identical: " + JSON.stringify(mcp));
  }
  const readme: string = readFileSync(path.join(dir, "README.md"), "utf8");
  if (readme !== "# Consumer readme" + NL) {
    throw new Error("consumer README.md not kept byte-identical: " + JSON.stringify(readme));
  }
  const status = gitTry(dir, ["status", "--porcelain"]);
  if (status.stdout.trim().length !== 0) {
    throw new Error("seed keep left a dirty tree: " + status.stdout.slice(0, 300));
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("seed-kept-ok" + NL);
}

// Case B (A4): seeds absent from HEAD and disk are created from the
// incoming bytes.
{
  const pair = setupPair({
    frameworkBase: { ".mcp.json": null, "README.md": null },
    frameworkUpdate: { ".mcp.json": MCP_NEW, "README.md": README_NEW },
  });
  const dir: string = pair.consumerDir;
  const check = runRunner(dir, ["--check"]);
  if (!check.stdout.includes("shared: .mcp.json seed-created") || !check.stdout.includes("shared: README.md seed-created")) {
    throw new Error("--check missing seed-created lines: " + JSON.stringify(check.stdout.slice(0, 800)));
  }
  const result = runRunner(dir, []);
  if (result.exitCode !== 0) {
    throw new Error("seed create run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  if (readFileSync(path.join(dir, ".mcp.json"), "utf8") !== MCP_NEW) {
    throw new Error("seed-created .mcp.json bytes differ");
  }
  if (readFileSync(path.join(dir, "README.md"), "utf8") !== README_NEW) {
    throw new Error("seed-created README.md bytes differ");
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("seed-created-ok" + NL);
}

// Case C (A4, R4): the release drops README.md; the consumer file stays
// byte-identical and --check reports seed-skipped for the ignored
// retirement.
{
  const pair = setupPair({
    frameworkBase: { ".mcp.json": MCP_OLD, "README.md": README_OLD },
    frameworkUpdate: { "README.md": null },
    consumerExtraFiles: { "README.md": "# Consumer readme" + NL },
  });
  const dir: string = pair.consumerDir;
  const check = runRunner(dir, ["--check"]);
  if (!check.stdout.includes("shared: README.md seed-skipped")) {
    throw new Error("--check missing README.md seed-skipped line: " + JSON.stringify(check.stdout.slice(0, 800)));
  }
  const result = runRunner(dir, []);
  if (result.exitCode !== 0) {
    throw new Error("seed drop run failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  if (readFileSync(path.join(dir, "README.md"), "utf8") !== "# Consumer readme" + NL) {
    throw new Error("dropped README.md was not left byte-identical");
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("seed-drop-kept-ok" + NL);
}

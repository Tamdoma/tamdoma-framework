#!/usr/bin/env bun
// Owned-name refusal, marker-backed (A15): a consumer value on a name the
// incoming release newly declares prints the same ownership reason as the
// markerless case — dep routes for a dep. key, script routes for a
// scripts. key — exit 1 with and without --overwrite, consumer value kept.

import { readFileSync } from "node:fs";
import path from "node:path";

import {
  DEP_ROUTES,
  OWNED_NAME,
  SCRIPT_ROUTES,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  runRunner,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);

const manifestText = (extra: Record<string, unknown>): string =>
  JSON.stringify({ name: "fixture-framework", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, ...extra }, null, 2) + NL;

const readPkg = (dir: string): Record<string, unknown> => JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")) as Record<string, unknown>;

const refusalLines = (stdout: string): string[] => stdout.split(NL).filter((l) => l.startsWith("refusal:"));

const assertReason = (label: string, line: string | undefined, key: string, routes: string): void => {
  if (line === undefined || !line.startsWith("refusal: package.json " + key + " ") || !line.includes(OWNED_NAME) || !line.includes(routes)) {
    throw new Error(label + " refusal missing key, ownership or routes: " + JSON.stringify(line));
  }
};

// Case 1: consumer declares astro while the incoming release newly claims
// the name. Same reason text as the markerless case; --overwrite keeps
// the refusal.
{
  const installed: string = manifestText({});
  const incoming: string = manifestText({ dependencies: { astro: "^7.3.3" } });
  const consumer: string = manifestText({ name: "consumer-app", dependencies: { astro: "^5.7.0" } });
  const pair = setupPair({
    frameworkBase: { "package.json": installed },
    frameworkUpdate: { "package.json": incoming },
    consumerExtraFiles: { "package.json": consumer },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const plain = runRunner(dir, []);
  if (plain.exitCode !== 1) {
    throw new Error("owned dep name: expected exit 1, got " + String(plain.exitCode) + " out=" + plain.stdout.slice(0, 500));
  }
  const lines: string[] = refusalLines(plain.stdout);
  if (lines.length !== 1) {
    throw new Error("expected one refusal for the owned dep name, got " + JSON.stringify(lines));
  }
  assertReason("dep.astro", lines[0], "dep.astro", DEP_ROUTES);
  const forced = runRunner(dir, ["--overwrite"]);
  if (forced.exitCode !== 1) {
    throw new Error("owned dep name --overwrite: expected exit 1, got " + String(forced.exitCode) + " out=" + forced.stdout.slice(0, 500));
  }
  const deps = (readPkg(dir).dependencies ?? {}) as Record<string, string>;
  if (deps.astro !== "^5.7.0") {
    throw new Error("consumer dep value changed after refusal: " + JSON.stringify(deps));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  assertMarker(dir, pair.oldReleaseSha);
  cleanupPair(pair);
  process.stdout.write("marker-backed-owned-dep-name-ok" + NL);
}

// Case 2: same shape on a scripts name — the script routes print.
{
  const installed: string = manifestText({});
  const incoming: string = manifestText({ scripts: { lint: "fw-lint" } });
  const consumer: string = manifestText({ name: "consumer-app", scripts: { lint: "consumer-lint" } });
  const pair = setupPair({
    frameworkBase: { "package.json": installed },
    frameworkUpdate: { "package.json": incoming },
    consumerExtraFiles: { "package.json": consumer },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const plain = runRunner(dir, []);
  if (plain.exitCode !== 1) {
    throw new Error("owned script name: expected exit 1, got " + String(plain.exitCode) + " out=" + plain.stdout.slice(0, 500));
  }
  const lines: string[] = refusalLines(plain.stdout);
  if (lines.length !== 1) {
    throw new Error("expected one refusal for the owned script name, got " + JSON.stringify(lines));
  }
  assertReason("scripts.lint", lines[0], "scripts.lint", SCRIPT_ROUTES);
  const forced = runRunner(dir, ["--overwrite"]);
  if (forced.exitCode !== 1) {
    throw new Error("owned script name --overwrite: expected exit 1, got " + String(forced.exitCode) + " out=" + forced.stdout.slice(0, 500));
  }
  const scripts = (readPkg(dir).scripts ?? {}) as Record<string, string>;
  if (scripts.lint !== "consumer-lint") {
    throw new Error("consumer script value changed after refusal: " + JSON.stringify(scripts));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  assertMarker(dir, pair.oldReleaseSha);
  cleanupPair(pair);
  process.stdout.write("marker-backed-owned-script-name-ok" + NL);
}

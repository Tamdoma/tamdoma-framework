#!/usr/bin/env bun
// File-level ownership: consumer files inside owned directories survive a
// release that changes a framework file in each of those directories, and a
// --check run on an identical pair lists only the framework writes.

import {
  assertCommitDelta,
  assertMarker,
  assertOutsideOwnedUnchanged,
  assertOwnedMatchesRelease,
  cleanupPair,
  ownedFiles,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";
import { readFileSync } from "node:fs";
import path from "node:path";

const NL = String.fromCharCode(10);
const MINE: Record<string, string> = {
  ".claude/skills/mine/SKILL.md": "# Mine" + NL + "Consumer skill." + NL,
  ".claude/workspaces/mine/x.md": "# X" + NL + "Consumer workspace file." + NL,
  ".github/workflows/deploy.yml": "name: deploy" + NL + "on: manual" + NL,
  "integrations/letters/x.md": "# Letters" + NL + "Consumer integration." + NL,
  "shared/mine.ts": "export const mine = 1;" + NL,
};
const OPTS = {
  frameworkBase: {
    ".claude/skills/mine/fw.md": "# Framework skill file v1" + NL,
    ".claude/workspaces/mine/fw.md": "# Framework workspace file v1" + NL,
    ".github/workflows/build.yml": "name: build v1" + NL,
    "integrations/letters/fw.md": "# Framework letters v1" + NL,
    "shared/fw.ts": "export const fw = 1;" + NL,
  },
  frameworkUpdate: {
    ".claude/skills/mine/fw.md": "# Framework skill file v2" + NL,
    ".claude/workspaces/mine/fw.md": "# Framework workspace file v2" + NL,
    ".github/workflows/build.yml": "name: build v2" + NL,
    "integrations/letters/fw.md": "# Framework letters v2" + NL,
    "shared/fw.ts": "export const fw = 2;" + NL,
  },
  consumerExtraFiles: MINE,
};

// The update writes one framework file beside each consumer file.
{
  const pair = setupPair(OPTS);
  const release = pair.releaseSha as string;
  const before = snapshotInventory(pair.consumerDir);
  const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release);
  const result = runRunnerWithGenesis(pair.consumerDir, [], pair.oldReleaseSha);
  if (result.exitCode !== 0) {
    throw new Error("run failed: exit=" + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
  }
  const after = snapshotInventory(pair.consumerDir);
  for (const rel of Object.keys(MINE)) {
    const got = readFileSync(path.join(pair.consumerDir, rel), "utf8");
    if (got !== MINE[rel]) {
      throw new Error("consumer file changed: " + rel + " -> " + JSON.stringify(got));
    }
    if (owned.includes(rel)) {
      throw new Error("consumer file entered owned set: " + rel);
    }
  }
  assertOutsideOwnedUnchanged(before, after, owned);
  assertOwnedMatchesRelease(pair.consumerDir, release, owned);
  assertMarker(pair.consumerDir, release);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("ownership-survive-ok" + NL);
}

// --check on an identical pair lists the five framework writes and no mine path.
{
  const pair = setupPair(OPTS);
  const check = runRunnerWithGenesis(pair.consumerDir, ["--check"], pair.oldReleaseSha);
  if (check.exitCode !== 0) {
    throw new Error("check failed: exit=" + String(check.exitCode) + " err=" + check.stderr.slice(0, 500));
  }
  for (const fw of Object.keys(OPTS.frameworkUpdate)) {
    if (!check.stdout.includes("write: " + fw + NL) && !check.stdout.endsWith("write: " + fw)) {
      throw new Error("check output missing write " + fw + ": " + JSON.stringify(check.stdout));
    }
  }
  for (const rel of Object.keys(MINE)) {
    const bad: RegExp = new RegExp("^" + "(?:write|remove|local-edit|shared): " + rel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "( |$)", "m");
    if (bad.test(check.stdout)) {
      throw new Error("check output operates on consumer path " + rel + ": " + JSON.stringify(check.stdout));
    }
    if (check.stdout.includes("unresolved-retired: " + rel)) {
      throw new Error("check classified never-shipped consumer path " + rel + " as retired: " + JSON.stringify(check.stdout));
    }
  }
  cleanupPair(pair);
  process.stdout.write("ownership-check-ok" + NL);
}

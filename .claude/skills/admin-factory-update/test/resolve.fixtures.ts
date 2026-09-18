#!/usr/bin/env bun

import { readFileSync, existsSync, rmSync } from "node:fs";
import path from "node:path";
import { cleanupPair, git, haltOf, outcomeOf, reportOf, runRunner, setupPair, skillMd } from "./fixture-harness";

let passed = 0;
const assert = (condition: boolean, message: string): void => {
  if (!condition) { throw new Error(`FAIL: ${message}`); }
  passed += 1;
};

// 1. Missing release ref halts with the push instruction.
const p1 = setupPair({ publishRelease: false });
const r1 = runRunner(p1.consumerDir, []);
assert(r1.exitCode === 2, `release-missing run exits 2, got ${r1.exitCode}: ${r1.stderr.slice(0, 300)}`);
const h1 = haltOf(r1);
assert(h1.key === "release-missing", "missing release halts with key release-missing");
assert(h1.stage === "resolve", "release-missing halt is at stage resolve");
assert(h1.evidence["ref"] === "tamdomasource/release", "halt names the missing ref");
assert(String(h1.evidence["instruction"]).includes("Push framework main"), "halt evidence carries the push instruction");
assert(h1.recovery.includes("Push framework main"), "halt recovery carries the push instruction");
assert(git(p1.consumerDir, ["rev-parse", "HEAD"]) === p1.pre, "release-missing halt commits nothing");
cleanupPair(p1);

// 2+3. Ancestor + report -> noop; ancestor + no report -> report-only.
const p = setupPair({ frameworkUpdate: { ".claude/skills/dev-extra/SKILL.md": skillMd("dev-extra") } });
const first = runRunner(p.consumerDir, []);
assert(first.exitCode === 0, `first update exits 0, got ${first.exitCode}: ${first.stderr.slice(0, 300)}`);
assert(outcomeOf(first) === "done", "first update completes");
const mergedHead = git(p.consumerDir, ["rev-parse", "HEAD"]);
const reportRel = String(reportOf(first)["report_path"]);
const reportAbs = path.join(p.consumerDir, reportRel);
assert(existsSync(reportAbs), `report exists at ${reportRel}`);
assert(readFileSync(reportAbs, "utf8").includes(p.releaseSha as string), "report names the upstream SHA");

const second = runRunner(p.consumerDir, []);
assert(second.exitCode === 0, "second run exits 0");
assert(outcomeOf(second) === "noop", "upstream ancestor with report is a noop");
assert(String(reportOf(second)["reason"]).includes("report exists"), "noop reason names the existing report");
assert(git(p.consumerDir, ["rev-parse", "HEAD"]) === mergedHead, "noop commits nothing");

rmSync(reportAbs);
assert(!existsSync(reportAbs), "report deleted for the report-only path");
const third = runRunner(p.consumerDir, []);
assert(third.exitCode === 0, `report-only run exits 0, got ${third.exitCode}: ${third.stderr.slice(0, 500)}`);
assert(outcomeOf(third) === "done", "report-only run completes");
assert(reportOf(third)["mode"] === "report-only", "report-only mode is reported");
assert(git(p.consumerDir, ["rev-parse", "HEAD"]) === mergedHead, "report-only commits nothing");
assert(existsSync(reportAbs), "report-only regenerates the missing report");
cleanupPair(p);

console.log(`admin-factory-update resolve fixtures: ${passed} assertions passed`);

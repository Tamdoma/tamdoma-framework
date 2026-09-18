#!/usr/bin/env bun

import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { blueprintMd, cleanupPair, dormantFm, git, haltOf, mergeHeadOf, outcomeOf, reportOf, runRunner, setupPair, skillMd, stateMd, writeFile, writeScript } from "./fixture-harness";

let passed = 0;
const assert = (condition: boolean, message: string): void => {
  if (!condition) { throw new Error(`FAIL: ${message}`); }
  passed += 1;
};

const OLD_SKILL = "dev-old-skill";
const NEW_SKILL = "dev-new-skill";
const BLUEPRINT = ".claude/workspaces/testpkg/blueprints/test-bp.md";

const repairPair = () => setupPair({
  frameworkBase: {
    [".claude/skills/" + OLD_SKILL + "/SKILL.md"]: skillMd(OLD_SKILL),
    [BLUEPRINT]: blueprintMd([{ name: "discovery", skill: OLD_SKILL }, { name: "build", skill: "dev-other" }]),
  },
  frameworkUpdate: {
    [".claude/skills/" + OLD_SKILL + "/SKILL.md"]: null,
    [".claude/skills/" + NEW_SKILL + "/SKILL.md"]: skillMd(NEW_SKILL),
  },
  consumerWorkspaces: [{
    name: "website",
    content: stateMd(dormantFm({}), "## Progress\n\nOwner: " + OLD_SKILL + " drove discovery.\n\n## Remaining Phases\n\n| Phase | Notes |\n|-------|-------|\n| build |  |\n"),
  }],
});

// 1. Failing commit restores runtime writes and leaves the merge paused.
const p1 = repairPair();
const stateRel = ".spec/workspaces/website/orchestrator/state.md";
const stateAbs = path.join(p1.consumerDir, stateRel);
const beforeCommit = readFileSync(stateAbs, "utf8");
assert(beforeCommit.includes(OLD_SKILL), "state starts with the stale reference");
writeScript(p1.consumerDir, ".git/hooks/pre-commit", "#!/bin/sh\necho sabotage >&2\nexit 1\n");
const r1 = runRunner(p1.consumerDir, []);
assert(r1.exitCode === 2, "sabotaged commit exits 2");
const h1 = haltOf(r1);
assert(h1.key === "commit-failed", "failing commit halts commit-failed");
assert(h1.stage === "commit", "commit-failed halt is at stage commit");
assert(readFileSync(stateAbs, "utf8") === beforeCommit, "commit failure restores the runtime snapshot");
assert(git(p1.consumerDir, ["rev-parse", "HEAD"]) === p1.pre, "commit failure commits nothing");
assert(mergeHeadOf(p1.consumerDir) === (p1.releaseSha as string).toLowerCase(), "commit failure leaves the merge paused");
// Documented recovery: remove the sabotage, abort, rerun fresh.
rmSync(path.join(p1.consumerDir, ".git/hooks/pre-commit"));
git(p1.consumerDir, ["merge", "--abort"]);
assert(readFileSync(stateAbs, "utf8") === beforeCommit, "abort keeps the restored state");
const r1b = runRunner(p1.consumerDir, []);
assert(r1b.exitCode === 0, `recovery run exits 0, got ${r1b.exitCode}: ${r1b.stderr.slice(0, 400)}`);
assert(outcomeOf(r1b) === "done", "recovery run completes");
assert(readFileSync(stateAbs, "utf8").includes(NEW_SKILL), "recovery run applies the repair");
cleanupPair(p1);

// 2. Report-write failure after commit -> committed-report-failed; rerun writes only the report.
const p2 = setupPair({});
const logDir = path.join(p2.consumerDir, ".spec/administration/logs/admin-factory-update");
mkdirSync(path.dirname(logDir), { recursive: true });
writeFile(p2.consumerDir, ".spec/administration/logs/admin-factory-update", "not a directory\n");
const r2 = runRunner(p2.consumerDir, []);
assert(r2.exitCode === 3, `report failure exits 3, got ${r2.exitCode}: ${r2.stderr.slice(0, 300)}`);
assert(outcomeOf(r2) === "committed-report-failed", "post-commit report failure reports committed-report-failed");
assert(haltOf(r2).key === "report-failed", "post-commit halt key is report-failed");
const mergedHead = git(p2.consumerDir, ["rev-parse", "HEAD"]);
assert(mergedHead !== p2.pre, "report failure happens after the commit");
const parents2 = git(p2.consumerDir, ["rev-list", "--parents", "-n", "1", "HEAD"]).split(" ");
assert(parents2[1] === p2.pre && parents2[2] === (p2.releaseSha as string).toLowerCase(), "failed-report commit is still the pre/upstream merge");
assert(mergeHeadOf(p2.consumerDir) === null, "committed merge clears MERGE_HEAD");
rmSync(logDir);
mkdirSync(logDir, { recursive: true });
const r2b = runRunner(p2.consumerDir, []);
assert(r2b.exitCode === 0, `report-only rerun exits 0, got ${r2b.exitCode}: ${r2b.stderr.slice(0, 400)}`);
assert(outcomeOf(r2b) === "done", "report-only rerun completes");
assert(reportOf(r2b)["mode"] === "report-only", "rerun reports report-only mode");
assert(git(p2.consumerDir, ["rev-parse", "HEAD"]) === mergedHead, "report-only rerun adds no second commit");
const rep2 = readFileSync(path.join(p2.consumerDir, String(reportOf(r2b)["report_path"])), "utf8");
assert(existsSync(path.join(p2.consumerDir, String(reportOf(r2b)["report_path"]))), "rerun writes the missing report");
assert(rep2.includes("Reconcile log: none"), "rerun writes only the report, no reconcile log");
cleanupPair(p2);

console.log(`admin-factory-update apply-commit-report fixtures: ${passed} assertions passed`);

#!/usr/bin/env bun

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { blueprintMd, cleanupPair, dormantFm, git, haltOf, mergeHeadOf, outcomeOf, reportOf, runRunner, setupPair, skillMd, stateMd, writeScript } from "./fixture-harness";

let passed = 0;
const assert = (condition: boolean, message: string): void => {
  if (!condition) { throw new Error(`FAIL: ${message}`); }
  passed += 1;
};

const OLD_SKILL = "dev-old-skill";
const NEW_SKILL = "dev-new-skill";
const OLD_PATH = ".claude/skills/" + OLD_SKILL + "/SKILL.md";
const NEW_PATH = ".claude/skills/" + NEW_SKILL + "/SKILL.md";
const BLUEPRINT = ".claude/workspaces/testpkg/blueprints/test-bp.md";

const renamePair = (workspaces: Array<{ name: string; content: string }>, blueprintUpdate?: Record<string, string | null>) => setupPair({
  frameworkBase: {
    [OLD_PATH]: skillMd(OLD_SKILL),
    [BLUEPRINT]: blueprintMd([{ name: "discovery", skill: OLD_SKILL }, { name: "build", skill: "dev-other" }, { name: "review", skill: "dev-other" }]),
  },
  frameworkUpdate: { [OLD_PATH]: null, [NEW_PATH]: skillMd(NEW_SKILL), ...(blueprintUpdate === undefined ? {} : blueprintUpdate) },
  consumerWorkspaces: workspaces,
});

const statePathOf = (dir: string, name: string): string => path.join(dir, ".spec/workspaces", name, "orchestrator/state.md");

const fmLinesOf = (content: string): string[] => {
  const lines = content.split("\n");
  const start = lines.indexOf("---");
  const end = lines.indexOf("---", start + 1);
  return lines.slice(start + 1, end);
};

// 1. Live workspace + stale ref -> reconcile-blocked, no write, no commit.
const liveState = stateMd(dormantFm({ workflow_state: "phase_active" }), "## Progress\n\nOwner: " + OLD_SKILL + " is mid-flight.\n");
const p1 = renamePair([{ name: "website", content: liveState }]);
const liveBefore = readFileSync(statePathOf(p1.consumerDir, "website"), "utf8");
const r1 = runRunner(p1.consumerDir, []);
assert(r1.exitCode === 2, "live-stale run exits 2");
const h1 = haltOf(r1);
assert(h1.key === "reconcile-blocked", "live + stale halts reconcile-blocked");
assert(h1.stage === "gates", "reconcile halt is at stage gates");
assert((h1.evidence["blockers"] as Array<{ workspace: string }>).length === 1, "halt names one blocker");
assert((h1.evidence["blockers"] as Array<{ workspace: string }>)[0].workspace === "website", "halt names the live workspace");
assert(readFileSync(statePathOf(p1.consumerDir, "website"), "utf8") === liveBefore, "blocked run writes no state");
assert(git(p1.consumerDir, ["rev-parse", "HEAD"]) === p1.pre, "blocked run commits nothing");
assert(mergeHeadOf(p1.consumerDir) === (p1.releaseSha as string).toLowerCase(), "blocked run leaves a paused merge");
cleanupPair(p1);

// 2. Workspace going live between plan and apply -> changed-under-us.
const p2state = stateMd(dormantFm({}), "## Progress\n\nOwner: " + OLD_SKILL + " drove discovery.\n\n## Remaining Phases\n\n| Phase | Notes |\n|-------|-------|\n| build |  |\n| review |  |\n");
const p2 = renamePair([{ name: "website", content: p2state }]);
const p2statePath = statePathOf(p2.consumerDir, "website");
const p2before = readFileSync(p2statePath, "utf8");
const shimDir = path.join(p2.tmpRoot, "shim");
const realGit = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
const countFile = path.join(p2.tmpRoot, "write-tree-count");
writeScript(shimDir, "git", [
  "#!/bin/sh",
  "if [ \"$1\" = \"write-tree\" ]; then",
  "  count=$(cat \"$SHIM_COUNT_FILE\" 2>/dev/null || echo 0)",
  "  count=$((count + 1))",
  "  printf \"%s\" \"$count\" > \"$SHIM_COUNT_FILE\"",
  "  if [ \"$count\" -eq 2 ]; then",
  "    printf \"\\n# flipped-live\\n\" >> \"$SHIM_STATE_FILE\"",
  "  fi",
  "fi",
  "exec \"$SHIM_REAL_GIT\" \"$@\"",
  "",
].join("\n"));
const r2 = runRunner(p2.consumerDir, [], { env: { PATH: shimDir + ":" + String(process.env["PATH"]), SHIM_COUNT_FILE: countFile, SHIM_STATE_FILE: p2statePath, SHIM_REAL_GIT: realGit } });
assert(r2.exitCode === 2, `mid-run change exits 2, got ${r2.exitCode}: ${r2.stdout.slice(0, 300)}`);
assert(haltOf(r2).key === "changed-under-us", "mid-run workspace change halts changed-under-us");
assert(readFileSync(countFile, "utf8") === "2", "shim observed exactly the candidate + apply write-tree calls");
const p2after = readFileSync(p2statePath, "utf8");
assert(p2after === p2before + "\n# flipped-live\n", "changed-under-us applies no repair write");
assert(p2after.includes(OLD_SKILL), "unrepaired stale reference is untouched");
assert(git(p2.consumerDir, ["rev-parse", "HEAD"]) === p2.pre, "changed-under-us commits nothing");
assert(mergeHeadOf(p2.consumerDir) === (p2.releaseSha as string).toLowerCase(), "changed-under-us leaves a paused merge");
cleanupPair(p2);

// 3. Completed workspace is untouched and never blocks.
const doneState = stateMd(dormantFm({ workflow_state: "completed" }), "## Progress\n\nShipped with " + OLD_SKILL + ".\n");
const p3 = renamePair([{ name: "website", content: doneState }]);
const doneBefore = readFileSync(statePathOf(p3.consumerDir, "website"), "utf8");
const r3 = runRunner(p3.consumerDir, []);
assert(r3.exitCode === 0, `completed run exits 0, got ${r3.exitCode}: ${r3.stderr.slice(0, 300)}`);
assert(outcomeOf(r3) === "done", "completed workspace lets the update finish");
assert(readFileSync(statePathOf(p3.consumerDir, "website"), "utf8") === doneBefore, "completed workspace is byte-identical");
assert((reportOf(r3)["reconciliation"] as { completed: number }).completed === 1, "report counts the completed workspace");
cleanupPair(p3);

// 4. Dormant + renamed skill + renumbered blueprint -> renames, rebuilt table, allowlisted frontmatter.
const p4body = "## Progress\n\nOwner: " + OLD_SKILL + " drove discovery.\n\n## Remaining Phases\n\n| Phase | Notes |\n|-------|-------|\n| build |  |\n| review | needs care |\n";
const p4 = renamePair([{ name: "website", content: stateMd(dormantFm({}), p4body) }], {
  [BLUEPRINT]: blueprintMd([{ name: "discovery", skill: NEW_SKILL }, { name: "implement", skill: "dev-other" }, { name: "review", skill: "dev-other" }]),
});
const p4before = readFileSync(statePathOf(p4.consumerDir, "website"), "utf8");
const r4 = runRunner(p4.consumerDir, []);
assert(r4.exitCode === 0, `repair run exits 0, got ${r4.exitCode}: ${r4.stderr.slice(0, 400)}`);
assert(outcomeOf(r4) === "done", "repair run completes");
const p4after = readFileSync(statePathOf(p4.consumerDir, "website"), "utf8");
assert(p4after.includes(NEW_SKILL), "repair substitutes the new skill name");
assert(!p4after.includes(OLD_SKILL), "repair removes the old skill name");
assert(p4after.includes("| implement |"), "remaining-phases table gains the renumbered phase");
assert(p4after.includes("| review | needs care |"), "remaining-phases table carries annotations");
assert(!p4after.includes("| build |"), "remaining-phases table drops the old phase name");
const oldFm = fmLinesOf(p4before);
const newFm = fmLinesOf(p4after);
assert(newFm.length === oldFm.length + 2, "frontmatter gains exactly two fields");
assert(JSON.stringify(newFm.slice(0, oldFm.length)) === JSON.stringify(oldFm), "every other frontmatter line is byte-identical");
assert(newFm[oldFm.length].indexOf("last_updated:") === 0, "added field is last_updated");
assert(newFm[oldFm.length + 1].indexOf("framework_update_applied:") === 0, "added field is framework_update_applied");
assert((reportOf(r4)["reconciliation"] as { repaired: number }).repaired === 1, "report counts the repaired workspace");
cleanupPair(p4);

// 5. Removed skill reference -> MANUAL ATTENTION, no write, update still completes.
const GONE = "dev-gone";
const p5 = setupPair({
  frameworkBase: { [".claude/skills/" + GONE + "/SKILL.md"]: skillMd(GONE) },
  frameworkUpdate: { [".claude/skills/" + GONE + "/SKILL.md"]: null },
  consumerWorkspaces: [{ name: "website", content: stateMd(dormantFm({}), "## Progress\n\nNotes mention " + GONE + " in passing.\n") }],
});
const goneBefore = readFileSync(statePathOf(p5.consumerDir, "website"), "utf8");
const r5 = runRunner(p5.consumerDir, []);
assert(r5.exitCode === 0, `manual-attention run exits 0, got ${r5.exitCode}: ${r5.stderr.slice(0, 400)}`);
assert(outcomeOf(r5) === "done", "manual-attention run completes");
assert(readFileSync(statePathOf(p5.consumerDir, "website"), "utf8") === goneBefore, "manual-attention workspace is never written");
assert((reportOf(r5)["reconciliation"] as { manual_attention: number }).manual_attention === 1, "report counts manual attention");
const rep5 = readFileSync(path.join(p5.consumerDir, String(reportOf(r5)["report_path"])), "utf8");
assert(rep5.includes("MANUAL ATTENTION website"), "report rows the MANUAL ATTENTION workspace");
cleanupPair(p5);

console.log(`admin-factory-update reconcile-runner fixtures: ${passed} assertions passed`);

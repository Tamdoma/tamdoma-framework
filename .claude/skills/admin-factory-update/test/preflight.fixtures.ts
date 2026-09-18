#!/usr/bin/env bun

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cleanupPair, git, haltOf, mergeHeadOf, outcomeOf, publishRelease, runRunner, setupPair, skillMd, writeFile } from "./fixture-harness";

let passed = 0;
const assert = (condition: boolean, message: string): void => {
  if (!condition) { throw new Error(`FAIL: ${message}`); }
  passed += 1;
};

const appendTree = (dir: string, rel: string, text: string): void => {
  const target = path.join(dir, rel);
  writeFileSync(target, readFileSync(target, "utf8") + text);
};

const sharedOld = skillMd("dev-shared");
const overlapPair = () => setupPair({
  frameworkBase: { ".claude/skills/dev-shared/SKILL.md": sharedOld },
  frameworkUpdate: { ".claude/skills/dev-shared/SKILL.md": sharedOld + "# upstream tweak\n" },
  consumerExtraFiles: { ".claude/skills/dev-shared/SKILL.md": sharedOld + "# consumer tweak\n" },
});

// 1. Unstaged edit to a protected root -> dirty.
const p1 = setupPair({});
appendTree(p1.consumerDir, "package.json", " ");
const r1 = runRunner(p1.consumerDir, []);
assert(r1.exitCode === 2, "dirty root exits 2");
const h1 = haltOf(r1);
assert(h1.key === "dirty", "unstaged protected-root edit halts dirty");
assert(h1.stage === "preflight", "dirty halt is at stage preflight");
assert((h1.evidence["dirty_paths"] as string[]).indexOf("package.json") >= 0, "dirty evidence names package.json");
assert(git(p1.consumerDir, ["rev-parse", "HEAD"]) === p1.pre, "dirty halt commits nothing");
assert(mergeHeadOf(p1.consumerDir) === null, "dirty halt starts no merge");
cleanupPair(p1);

// 2. Unstaged edit to a tracked issues file -> dirty.
const p2 = setupPair({});
appendTree(p2.consumerDir, "issues/consumer-note.md", "More notes.\n");
const r2 = runRunner(p2.consumerDir, []);
assert(r2.exitCode === 2, "dirty issues file exits 2");
const h2 = haltOf(r2);
assert(h2.key === "dirty", "unstaged issues edit halts dirty");
assert((h2.evidence["dirty_paths"] as string[]).indexOf("issues/consumer-note.md") >= 0, "dirty evidence names the issues file");
assert((h2.evidence["unstaged"] as string[]).indexOf("issues/consumer-note.md") >= 0, "dirty evidence marks it unstaged");
cleanupPair(p2);

// 3. Staged edit under .claude/ -> dirty.
const p3 = setupPair({});
appendTree(p3.consumerDir, ".claude/workflow/orchestrator.md", "\nStaged tweak.\n");
git(p3.consumerDir, ["add", ".claude/workflow/orchestrator.md"]);
const r3 = runRunner(p3.consumerDir, []);
assert(r3.exitCode === 2, "staged .claude edit exits 2");
const h3 = haltOf(r3);
assert(h3.key === "dirty", "staged .claude edit halts dirty");
assert((h3.evidence["staged"] as string[]).indexOf(".claude/workflow/orchestrator.md") >= 0, "dirty evidence marks it staged");
cleanupPair(p3);

// 4. Mutable overlap (untracked .claude file that upstream adds) -> mutable-overlap.
const p4 = setupPair({ frameworkUpdate: { ".claude/skills/dev-brand-new/SKILL.md": skillMd("dev-brand-new") } });
const localBytes = "# Local draft, never committed.\n";
writeFile(p4.consumerDir, ".claude/skills/dev-brand-new/SKILL.md", localBytes);
const r4 = runRunner(p4.consumerDir, []);
assert(r4.exitCode === 2, "mutable overlap exits 2");
const h4 = haltOf(r4);
assert(h4.key === "mutable-overlap", "untracked overlap halts mutable-overlap");
assert((h4.evidence["untracked_at_risk_paths"] as string[]).indexOf(".claude/skills/dev-brand-new/SKILL.md") >= 0, "mutable evidence names the untracked path");
assert(mergeHeadOf(p4.consumerDir) === null, "mutable halt starts no merge");
assert(readFileSync(path.join(p4.consumerDir, ".claude/skills/dev-brand-new/SKILL.md"), "utf8") === localBytes, "mutable halt preserves local bytes");
cleanupPair(p4);

// 5. Committed-only overlap -> at-risk once, then --confirm-at-risk proceeds.
const p5 = overlapPair();
const r5 = runRunner(p5.consumerDir, []);
assert(r5.exitCode === 2, "at-risk run exits 2");
const h5 = haltOf(r5);
assert(h5.key === "at-risk", "committed overlap halts at-risk");
assert(h5.evidence["pre"] === p5.pre, "at-risk evidence binds pre");
assert(h5.evidence["upstream"] === p5.releaseSha, "at-risk evidence binds upstream");
assert((h5.evidence["committed_at_risk_paths"] as string[]).indexOf(".claude/skills/dev-shared/SKILL.md") >= 0, "at-risk evidence names the path");
assert(String(h5.evidence["rerun"]).includes("--confirm-at-risk " + p5.pre + ":" + p5.releaseSha), "at-risk rerun carries the exact pair");
assert(mergeHeadOf(p5.consumerDir) === null, "at-risk halt starts no merge");
const r5b = runRunner(p5.consumerDir, ["--confirm-at-risk", p5.pre + ":" + p5.releaseSha]);
assert(r5b.exitCode === 0, `confirmed at-risk run exits 0, got ${r5b.exitCode}: ${r5b.stderr.slice(0, 300)}`);
assert(outcomeOf(r5b) === "done", "confirmed at-risk run completes");
const parents5 = git(p5.consumerDir, ["rev-list", "--parents", "-n", "1", "HEAD"]).split(" ");
assert(parents5[1] === p5.pre && parents5[2] === (p5.releaseSha as string).toLowerCase(), "confirmed merge parents are pre and upstream");
cleanupPair(p5);

// 6. Remote moved after analysis: the stale pair is rejected, the fresh pair merges the analyzed SHA.
const p6 = overlapPair();
const r6 = runRunner(p6.consumerDir, []);
assert(haltOf(r6).key === "at-risk", "moved-remote run halts at-risk first");
assert(haltOf(r6).evidence["upstream"] === p6.releaseSha, "first halt binds the first release");
writeFile(p6.frameworkDir, ".claude/skills/dev-extra/SKILL.md", skillMd("dev-extra"));
git(p6.frameworkDir, ["add", "-A"]);
git(p6.frameworkDir, ["commit", "-m", "framework newer"]);
const r2sha = publishRelease(p6.frameworkDir);
assert(r2sha !== p6.releaseSha, "republish moves the release ref");
const r6b = runRunner(p6.consumerDir, ["--confirm-at-risk", p6.pre + ":" + p6.releaseSha]);
assert(r6b.exitCode === 2, "stale pair exits 2");
assert(haltOf(r6b).key === "at-risk", "stale pair halts at-risk again");
assert(haltOf(r6b).evidence["upstream"] === r2sha, "second halt binds the moved release");
assert(git(p6.consumerDir, ["rev-parse", "HEAD"]) === p6.pre, "stale pair commits nothing");
const r6c = runRunner(p6.consumerDir, ["--confirm-at-risk", p6.pre + ":" + r2sha]);
assert(r6c.exitCode === 0, `fresh pair exits 0, got ${r6c.exitCode}: ${r6c.stderr.slice(0, 300)}`);
const parents6 = git(p6.consumerDir, ["rev-list", "--parents", "-n", "1", "HEAD"]).split(" ");
assert(parents6[2] === r2sha.toLowerCase(), "fresh merge takes the analyzed SHA only");
cleanupPair(p6);

// 7. No merge base -> not-determined.
const p7 = setupPair({ unrelated: true });
const r7 = runRunner(p7.consumerDir, []);
assert(r7.exitCode === 2, "unrelated histories exit 2");
const h7 = haltOf(r7);
assert(h7.key === "not-determined", "no merge base halts not-determined");
assert(h7.stage === "preflight", "not-determined halt is at stage preflight");
assert(git(p7.consumerDir, ["rev-parse", "HEAD"]) === p7.pre, "not-determined halt commits nothing");
cleanupPair(p7);

console.log(`admin-factory-update preflight fixtures: ${passed} assertions passed`);

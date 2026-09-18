#!/usr/bin/env bun

import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { cleanupPair, git, haltOf, mergeHeadOf, outcomeOf, publishRelease, reportOf, runRunner, setupPair, schemaYaml, skillMd, writeFile } from "./fixture-harness";

let passed = 0;
const assert = (condition: boolean, message: string): void => {
  if (!condition) { throw new Error(`FAIL: ${message}`); }
  passed += 1;
};

const WIDGET = ".claude/schemas/widget.yaml";
const GADGET = ".claude/schemas/gadget.yaml";
const pairOf = (update: Record<string, string | null>) => setupPair({
  frameworkBase: { [WIDGET]: schemaYaml("1.0.0", "original"), [GADGET]: schemaYaml("1.0.0", "original") },
  frameworkUpdate: update,
});
const parentsOfHead = (dir: string): string[] => git(dir, ["rev-list", "--parents", "-n", "1", "HEAD"]).split(" ");

// 1. Unbumped schema change halts; --confirm-unbumped proceeds.
const p1 = pairOf({ [WIDGET]: schemaYaml("1.0.0", "changed") });
const r1 = runRunner(p1.consumerDir, []);
assert(r1.exitCode === 2, "unbumped run exits 2");
const h1 = haltOf(r1);
assert(h1.key === "unbumped-schema", "unbumped change halts unbumped-schema");
assert(h1.stage === "gates", "unbumped halt is at stage gates");
assert((h1.evidence["unbumped_paths"] as string[]).indexOf(WIDGET) >= 0, "unbumped evidence names the schema");
assert(String(h1.evidence["rerun"]).includes("--confirm-unbumped " + p1.pre + ":" + p1.releaseSha), "unbumped rerun carries the pair");
assert(mergeHeadOf(p1.consumerDir) === (p1.releaseSha as string).toLowerCase(), "unbumped halt leaves a paused merge");
const r1b = runRunner(p1.consumerDir, ["--confirm-unbumped", p1.pre + ":" + p1.releaseSha]);
assert(r1b.exitCode === 0, `confirmed unbumped run exits 0, got ${r1b.exitCode}: ${r1b.stderr.slice(0, 400)}`);
assert(outcomeOf(r1b) === "done", "confirmed unbumped run completes");
assert(reportOf(r1b)["mode"] === "resume", "confirmed run reports resume mode");
const rep1 = readFileSync(path.join(p1.consumerDir, String(reportOf(r1b)["report_path"])), "utf8");
assert(rep1.includes("Schema unbumped: " + WIDGET), "report records the unbumped schema");
cleanupPair(p1);

// 2. Minor bump halts; --confirm-minor proceeds.
const p2 = pairOf({ [GADGET]: schemaYaml("1.1.0", "changed") });
const r2 = runRunner(p2.consumerDir, []);
assert(r2.exitCode === 2, "minor run exits 2");
const h2 = haltOf(r2);
assert(h2.key === "minor-schema", "minor bump halts minor-schema");
assert((h2.evidence["minor_paths"] as string[]).indexOf(GADGET) >= 0, "minor evidence names the schema");
assert(String(h2.evidence["rerun"]).includes("--confirm-minor " + p2.pre + ":" + p2.releaseSha), "minor rerun carries the pair");
assert(mergeHeadOf(p2.consumerDir) === (p2.releaseSha as string).toLowerCase(), "minor halt leaves a paused merge");
const r2b = runRunner(p2.consumerDir, ["--confirm-minor", p2.pre + ":" + p2.releaseSha]);
assert(r2b.exitCode === 0, `confirmed minor run exits 0, got ${r2b.exitCode}: ${r2b.stderr.slice(0, 400)}`);
assert(outcomeOf(r2b) === "done", "confirmed minor run completes");
const rep2 = readFileSync(path.join(p2.consumerDir, String(reportOf(r2b)["report_path"])), "utf8");
assert(rep2.includes("Schema minor: " + GADGET), "report records the minor schema");
cleanupPair(p2);

// 3. Major bump halts; --major-decisions proceeds.
const p3 = pairOf({ [GADGET]: schemaYaml("2.0.0", "changed") });
const r3 = runRunner(p3.consumerDir, []);
assert(r3.exitCode === 2, "major run exits 2");
const h3 = haltOf(r3);
assert(h3.key === "major-schema", "major bump halts major-schema");
assert((h3.evidence["major_paths"] as string[]).indexOf(GADGET) >= 0, "major evidence names the schema");
assert(String(h3.evidence["rerun"]).includes("--major-decisions"), "major rerun names the decisions flag");
assert(mergeHeadOf(p3.consumerDir) === (p3.releaseSha as string).toLowerCase(), "major halt leaves a paused merge");
const decisionsDir = mkdtempSync(path.join(tmpdir(), "major-"));
const decisionsPath = path.join(decisionsDir, "decisions.json");
writeFileSync(decisionsPath, JSON.stringify({ migration: "accept-new-shape" }));
// Decisions alone cannot resume: the paused-merge binding needs a SHA pair flag.
const r3b = runRunner(p3.consumerDir, ["--major-decisions", decisionsPath]);
assert(r3b.exitCode === 2, "decisions-only resume exits 2");
assert(haltOf(r3b).key === "paused-merge", "decisions-only resume halts paused-merge for binding");
assert(mergeHeadOf(p3.consumerDir) === (p3.releaseSha as string).toLowerCase(), "binding halt keeps the paused merge");
const r3c = runRunner(p3.consumerDir, ["--major-decisions", decisionsPath, "--confirm-at-risk", p3.pre + ":" + p3.releaseSha]);
assert(r3c.exitCode === 0, `decided major run exits 0, got ${r3c.exitCode}: ${r3c.stderr.slice(0, 400)}`);
assert(outcomeOf(r3c) === "done", "decided major run completes");
const rep3 = readFileSync(path.join(p3.consumerDir, String(reportOf(r3c)["report_path"])), "utf8");
assert(rep3.includes("accept-new-shape"), "report records the major decisions");
assert(rep3.includes("Schema major: " + GADGET), "report records the major schema");
cleanupPair(p3);

// 4. Two successive halts with the remote moving between reruns: the paused merge pins R1.
const p4 = pairOf({ [WIDGET]: schemaYaml("1.0.0", "changed"), [GADGET]: schemaYaml("1.1.0", "changed") });
const r1sha = p4.releaseSha as string;
const r4a = runRunner(p4.consumerDir, []);
assert(haltOf(r4a).key === "unbumped-schema", "first gate halt is unbumped-schema");
writeFile(p4.frameworkDir, ".claude/skills/dev-extra/SKILL.md", skillMd("dev-extra"));
git(p4.frameworkDir, ["add", "-A"]);
git(p4.frameworkDir, ["commit", "-m", "framework r2"]);
const r2sha = publishRelease(p4.frameworkDir);
assert(r2sha !== r1sha, "remote moves to R2 before the first rerun");
const r4b = runRunner(p4.consumerDir, ["--confirm-unbumped", p4.pre + ":" + r1sha]);
assert(r4b.exitCode === 2, "first rerun halts again");
assert(haltOf(r4b).key === "minor-schema", "first rerun halts minor-schema");
assert(mergeHeadOf(p4.consumerDir) === r1sha.toLowerCase(), "paused merge still pins R1");
writeFile(p4.frameworkDir, ".claude/skills/dev-more/SKILL.md", skillMd("dev-more"));
git(p4.frameworkDir, ["add", "-A"]);
git(p4.frameworkDir, ["commit", "-m", "framework r3"]);
const r3sha = publishRelease(p4.frameworkDir);
assert(r3sha !== r2sha, "remote moves to R3 before the second rerun");
const r4c = runRunner(p4.consumerDir, ["--confirm-unbumped", p4.pre + ":" + r1sha, "--confirm-minor", p4.pre + ":" + r1sha]);
assert(r4c.exitCode === 0, `second rerun exits 0, got ${r4c.exitCode}: ${r4c.stderr.slice(0, 400)}`);
assert(outcomeOf(r4c) === "done", "second rerun completes");
const parents4 = parentsOfHead(p4.consumerDir);
assert(parents4[1] === p4.pre && parents4[2] === r1sha.toLowerCase(), "pinned merge parents are pre and R1");
assert(reportOf(r4c)["upstream_sha"] === r1sha, "pinned report names R1, not the moved remote");
cleanupPair(p4);

console.log(`admin-factory-update gates fixtures: ${passed} assertions passed`);

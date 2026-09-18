#!/usr/bin/env bun

import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { cleanupPair, git, haltOf, mergeHeadOf, outcomeOf, runRunner, setupPair, schemaYaml, skillMd, writeFile } from "./fixture-harness";

let passed = 0;
const assert = (condition: boolean, message: string): void => {
  if (!condition) { throw new Error(`FAIL: ${message}`); }
  passed += 1;
};

const parentsOfHead = (dir: string): string[] => git(dir, ["rev-list", "--parents", "-n", "1", "HEAD"]).split(" ");

const snapshotIssues = (dir: string): Record<string, string> => {
  const root = path.join(dir, "issues");
  if (!existsSync(root)) { return {}; }
  const out: Record<string, string> = {};
  for (const name of readdirSync(root)) {
    out[name] = readFileSync(path.join(root, name), "utf8");
  }
  return out;
};

// 1a. A clean update commits a two-parent merge of pre and upstream.
const p1a = setupPair({ frameworkUpdate: { ".claude/skills/dev-extra/SKILL.md": skillMd("dev-extra") } });
const r1a = runRunner(p1a.consumerDir, []);
assert(r1a.exitCode === 0, `clean update exits 0, got ${r1a.exitCode}: ${r1a.stderr.slice(0, 300)}`);
assert(outcomeOf(r1a) === "done", "clean update completes");
const parents1a = parentsOfHead(p1a.consumerDir);
assert(parents1a[1] === p1a.pre && parents1a[2] === (p1a.releaseSha as string).toLowerCase(), "clean merge parents are pre and upstream");
assert(existsSync(path.join(p1a.consumerDir, ".claude/skills/dev-extra/SKILL.md")), "clean merge carries the upstream file");
cleanupPair(p1a);

// 1b. A gate halt leaves a paused merge; the confirmed rerun commits it.
const schemaOld = schemaYaml("1.0.0", "original");
const p1b = setupPair({
  frameworkBase: { ".claude/schemas/widget.yaml": schemaOld },
  frameworkUpdate: { ".claude/schemas/widget.yaml": schemaYaml("1.0.0", "changed") },
});
const r1b = runRunner(p1b.consumerDir, []);
assert(r1b.exitCode === 2, "unbumped run halts");
assert(haltOf(r1b).key === "unbumped-schema", "clean update with unbumped schema pauses at the gate");
assert(mergeHeadOf(p1b.consumerDir) === (p1b.releaseSha as string).toLowerCase(), "paused merge pins the upstream SHA");
const r1c = runRunner(p1b.consumerDir, ["--confirm-unbumped", p1b.pre + ":" + p1b.releaseSha]);
assert(r1c.exitCode === 0, `resumed merge exits 0, got ${r1c.exitCode}: ${r1c.stderr.slice(0, 400)}`);
assert(outcomeOf(r1c) === "done", "resumed merge completes");
const parents1b = parentsOfHead(p1b.consumerDir);
assert(parents1b[1] === p1b.pre && parents1b[2] === (p1b.releaseSha as string).toLowerCase(), "resumed merge parents are pre and upstream");
assert(mergeHeadOf(p1b.consumerDir) === null, "committed merge clears MERGE_HEAD");
cleanupPair(p1b);

// 2a. Incoming tracked path vs ignored local file -> ignored-collision before
// merge, local bytes preserved. The runner pre-checks because git merge
// --no-overwrite-ignore silently overwrites ignored paths.
const ignoredRel = ".claude/local-only.txt";
const p2a = setupPair({ ignoredPaths: [ignoredRel], frameworkUpdate: { [ignoredRel]: "upstream bytes\n" } });
const ignoredBytes = "local ignored bytes\n";
writeFile(p2a.consumerDir, ignoredRel, ignoredBytes);
const r2a = runRunner(p2a.consumerDir, []);
assert(r2a.exitCode === 2, "ignored collision exits 2");
const h2a = haltOf(r2a);
assert(h2a.key === "ignored-collision", "tracked-vs-ignored collision halts ignored-collision");
assert(h2a.stage === "merge", "ignored-collision halt is at stage merge");
assert(readFileSync(path.join(p2a.consumerDir, ignoredRel), "utf8") === ignoredBytes, "ignored-collision preserves ignored local bytes");
assert(git(p2a.consumerDir, ["rev-parse", "HEAD"]) === p2a.pre, "ignored-collision commits nothing");
assert(mergeHeadOf(p2a.consumerDir) === null, "ignored-collision starts no merge");
cleanupPair(p2a);

// 2b. Incoming tracked path vs untracked non-ignored local file ->
// ignored-collision via git's own refusal, bytes preserved.
const collidingRel = "docs/notes.md";
const p2 = setupPair({ frameworkUpdate: { [collidingRel]: "# Upstream notes.\n" } });
const localBytes = "# Local notes.\n";
writeFile(p2.consumerDir, collidingRel, localBytes);
const r2 = runRunner(p2.consumerDir, []);
assert(r2.exitCode === 2, "untracked collision exits 2");
const h2 = haltOf(r2);
assert(h2.key === "ignored-collision", "tracked-vs-untracked collision halts ignored-collision");
assert(h2.stage === "merge", "ignored-collision halt is at stage merge");
assert(readFileSync(path.join(p2.consumerDir, collidingRel), "utf8") === localBytes, "ignored-collision preserves local bytes");
assert(git(p2.consumerDir, ["rev-parse", "HEAD"]) === p2.pre, "ignored-collision commits nothing");
assert(mergeHeadOf(p2.consumerDir) === null, "ignored-collision starts no merge");
cleanupPair(p2);

// 3. Consumer issues tree is byte-identical post-update; upstream issues never land.
const p3 = setupPair({ frameworkUpdate: { "issues/upstream-note.md": "# Upstream issue.\n" } });
const beforeIssues = snapshotIssues(p3.consumerDir);
assert(Object.keys(beforeIssues).length === 2, "consumer starts with two tracked issues files");
const r3 = runRunner(p3.consumerDir, []);
assert(r3.exitCode === 0, `issues update exits 0, got ${r3.exitCode}: ${r3.stderr.slice(0, 300)}`);
const afterIssues = snapshotIssues(p3.consumerDir);
assert(JSON.stringify(Object.keys(afterIssues).sort()) === JSON.stringify(Object.keys(beforeIssues).sort()), "issues file set is unchanged");
for (const name of Object.keys(beforeIssues)) {
  assert(afterIssues[name] === beforeIssues[name], `issues file ${name} is byte-identical`);
}
assert(!existsSync(path.join(p3.consumerDir, "issues/upstream-note.md")), "upstream issues addition never lands");
cleanupPair(p3);

// 4a. No tracked issues at all updates cleanly.
const p4a = setupPair({ consumerIssues: "none" });
assert(!existsSync(path.join(p4a.consumerDir, "issues")), "consumer starts with no issues tree");
const r4a = runRunner(p4a.consumerDir, []);
assert(r4a.exitCode === 0, `issues-free update exits 0, got ${r4a.exitCode}: ${r4a.stderr.slice(0, 300)}`);
assert(outcomeOf(r4a) === "done", "issues-free update completes");
cleanupPair(p4a);

// 4b. Only untracked issues files updates cleanly and leaves them alone.
const p4b = setupPair({ consumerIssues: "untracked" });
const scratchRel = "issues/scratch.md";
const scratchBytes = readFileSync(path.join(p4b.consumerDir, scratchRel), "utf8");
const r4b = runRunner(p4b.consumerDir, []);
assert(r4b.exitCode === 0, `untracked-issues update exits 0, got ${r4b.exitCode}: ${r4b.stderr.slice(0, 300)}`);
assert(outcomeOf(r4b) === "done", "untracked-issues update completes");
assert(readFileSync(path.join(p4b.consumerDir, scratchRel), "utf8") === scratchBytes, "untracked issues file untouched");
cleanupPair(p4b);

console.log(`admin-factory-update merge-candidate fixtures: ${passed} assertions passed`);

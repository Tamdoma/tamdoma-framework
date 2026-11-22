#!/usr/bin/env bun
// release-strays: the two strays shipped in ec649c713 leave the tracked
// tree and every release built from it, and .gitignore's framework block
// ignores their path classes so a broad add cannot stage them again.
// Criterion 1 (strays-untracked): HEAD tracks neither stray path and the
// release tree buildReleaseCommit writes from HEAD contains neither.
// Criterion 2 (block-ignores): a real file at each class (a root
// <id>/scratchpad/... file, any __pycache__/ file) is ignored by a rule
// inside the marker block consumers receive.
// Criterion 3 (export-tool-runs): export-tool.py still runs from source
// once its __pycache__ cache is gone.

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { buildReleaseCommit } from "../scripts/release-build";
import { GITIGNORE_MARKERS, splitBlock } from "../scripts/root-files";
import { cloneShared, git, gitTry, WORKTREE_ROOT, writeFile } from "./fixture-harness";

const NL = String.fromCharCode(10);

const STRAY_SCRATCHPAD = "773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/proj/probe-fork-done.txt";
const STRAY_PYC = ".claude/skills/admin-emdash-fleet/scripts/__pycache__/export-tool.cpython-314.pyc";
const EXPORT_TOOL = ".claude/skills/admin-emdash-fleet/scripts/export-tool.py";
const RAW_SQL = ".claude/skills/admin-emdash-fleet/test/fixtures/export-raw.sql";

// Parallel tests copy and snapshot this checkout, so the release commit and
// the ignore probes are written to a --shared clone, which copies no objects.
const scratchRoot: string = mkdtempSync(path.join(tmpdir(), "release-strays-"));
const cloneDir: string = path.join(scratchRoot, "framework");
cloneShared(WORKTREE_ROOT, cloneDir);

const failures: string[] = [];

const section = (name: string, fn: () => void): void => {
  try {
    fn();
    process.stdout.write("PASS " + name + NL);
  } catch (error) {
    const message: string = error instanceof Error ? error.message : String(error);
    failures.push(name + ": " + message);
    process.stdout.write("FAIL " + name + ": " + message.slice(0, 300) + NL);
  }
};

const assert = (cond: boolean, message: string): void => {
  if (!cond) {
    throw new Error(message);
  }
};

// --- Criterion 1: untracked in HEAD, absent from the built release tree ---

const straysUntracked = (): void => {
  for (const stray of [STRAY_SCRATCHPAD, STRAY_PYC]) {
    const tracked = git(WORKTREE_ROOT, ["ls-files", "--", stray]);
    assert(tracked === "", "still tracked in HEAD: " + stray);
  }
  const head = git(WORKTREE_ROOT, ["rev-parse", "HEAD"]);
  const release = buildReleaseCommit({ repoDir: cloneDir, ref: head, previousRef: null });
  for (const stray of [STRAY_SCRATCHPAD, STRAY_PYC]) {
    const present = gitTry(cloneDir, ["cat-file", "-e", release + ":" + stray]);
    assert(!present.ok, "release tree still ships " + stray);
  }
};

// --- Criterion 2: both classes ignored by rules inside the marker block ---

const ignoreText: string = readFileSync(path.join(WORKTREE_ROOT, ".gitignore"), "utf8");
const split = splitBlock(ignoreText, GITIGNORE_MARKERS);
assert(split.kind === "block", ".gitignore has no tamdoma-framework block: " + (split.kind === "malformed" ? split.reason : split.kind));
const blockStartLine = ignoreText.slice(0, ignoreText.indexOf(split.block)).split(NL).length;
const blockLines = split.block.split(NL);
const blockEndLine = blockStartLine + blockLines.length - 1;

type IgnoreHit = { source: string; line: number; pattern: string };

const ignoreHitFor = (rel: string): IgnoreHit => {
  const hit = gitTry(cloneDir, ["check-ignore", "-v", "--", rel]);
  assert(hit.ok, rel + " is not ignored: " + hit.stderr.slice(0, 200));
  // <source>:<linenum>:<pattern>\t<pathname> — pattern stops at the tab.
  const fields = hit.stdout.trim().split(/[:\t]/);
  const source = fields[0] ?? "";
  const line = Number(fields[1]);
  const pattern = fields[2] ?? "";
  return { source, line, pattern };
};

const assertBlockRule = (rel: string, wantPattern: string): void => {
  const hit = ignoreHitFor(rel);
  assert(hit.source === ".gitignore", rel + " ignored by " + hit.source + ", not the shipped .gitignore");
  assert(hit.pattern === wantPattern, rel + " matched unexpected pattern " + JSON.stringify(hit.pattern));
  assert(hit.line >= blockStartLine && hit.line <= blockEndLine,
    wantPattern + " sits at .gitignore:" + String(hit.line) + " outside the framework block " + String(blockStartLine) + "-" + String(blockEndLine));
};

const blockIgnores = (): void => {
  const scratchProbe = "probe-cls/scratchpad/proj/probe.txt";
  const pycProbe = "probe-dir/__pycache__/m.cpython-314.pyc";
  writeFile(cloneDir, ".gitignore", ignoreText);
  writeFile(cloneDir, scratchProbe, "probe\n");
  writeFile(cloneDir, pycProbe, "probe\n");
  assertBlockRule(scratchProbe, "/*/scratchpad/");
  assertBlockRule(pycProbe, "__pycache__/");
  assertBlockRule(STRAY_SCRATCHPAD, "/*/scratchpad/");
  assertBlockRule(STRAY_PYC, "__pycache__/");
  for (const dir of ["probe-cls", "probe-dir"]) {
    const candidates = git(cloneDir, ["ls-files", "--others", "--exclude-standard", "--", dir]);
    assert(candidates === "", "broad add would still stage under " + dir + ": " + candidates);
  }
};

// --- Criterion 3: export-tool.py runs from source ---

const exportToolRuns = (): void => {
  const dir = mkdtempSync(path.join(tmpdir(), "export-tool-run-"));
  try {
    const out = path.join(dir, "reordered.sql");
    const run = spawnSync("python3", [EXPORT_TOOL, "reorder", RAW_SQL, out], { cwd: WORKTREE_ROOT, encoding: "utf8" });
    assert(run.status === 0, "export-tool.py reorder exited " + String(run.status) + ": " + String(run.stderr).slice(0, 300));
    assert(existsSync(out) && readFileSync(out, "utf8").length > 0, "export-tool.py wrote no output");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

section("strays-untracked", straysUntracked);
section("block-ignores", blockIgnores);
section("export-tool-runs", exportToolRuns);
rmSync(scratchRoot, { recursive: true, force: true });

if (failures.length > 0) {
  process.stdout.write("FAILED (" + String(failures.length) + "):" + NL);
  for (const f of failures) process.stdout.write("- " + f + NL);
  throw new Error(String(failures.length) + " section(s) failed");
}
process.stdout.write("release-strays-ok\n");

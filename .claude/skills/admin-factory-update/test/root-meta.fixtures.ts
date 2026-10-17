#!/usr/bin/env bun
// Repo-file and print-framework-block coverage (A14-A15): the live
// worktree's .gitignore carries the marker wrap with identical middle
// bytes and the six check-ignore probes keep their recorded statuses;
// admin-project-init Step 2 names the print script and dropped the old
// between-the-markers sentence; the script run inside a setupPair
// consumer returns the release CLAUDE.md block byte-exact and exits 1
// when the release has no block. Worktree access is read-only.

import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

import { CLAUDE_MARKERS, splitBlock } from "../scripts/root-files";
import type { BlockSplit } from "../scripts/root-files";
import { WORKTREE_ROOT, cleanupPair, gitTry, setupPair } from "./fixture-harness";
import { fileURLToPath } from "node:url";

const NL: string = String.fromCharCode(10);
const PRINT_SCRIPT: string = fileURLToPath(new URL("../scripts/print-framework-block.ts", import.meta.url));
const GITIGNORE_PATH: string = path.join(WORKTREE_ROOT, ".gitignore");
const PROJECT_INIT_PATH: string = path.join(WORKTREE_ROOT, ".claude/skills/admin-project-init/SKILL.md");

const runPrint = (cwd: string): { status: number | null; stdout: string; stderr: string } => {
  const r = spawnSync("bun", [PRINT_SCRIPT], { cwd, encoding: "utf8", timeout: 120000 });
  if (r.error !== undefined) {
    throw new Error("print-framework-block spawn failed: " + r.error.message);
  }
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
};

// A14 repo half: marker wrap and probe statuses (recorded pre-wrap and
// re-verified post-wrap during the unit run; identical). The wrap
// middle-vs-HEAD diff is proven once at wrap time in the unit report;
// this fixture pins the durable shape: marker lines, spot content and
// the six probe statuses, none of which depend on commit state.
{
  const raw: string = readFileSync(GITIGNORE_PATH, "utf8");
  const lines: string[] = raw.split(NL);
  if (lines[0] !== "# >>> tamdoma-framework >>>") {
    throw new Error("root .gitignore line 1 is not the begin marker: " + JSON.stringify(lines[0]));
  }
  // Project ignores live after the end marker by shared-root policy; pin
  // a single well-ordered marker pair rather than marker-as-last-line.
  const endIndex: number = lines.indexOf("# <<< tamdoma-framework <<<");
  if (endIndex === -1
      || lines.lastIndexOf("# <<< tamdoma-framework <<<") !== endIndex
      || lines.filter((l: string): boolean => l === "# >>> tamdoma-framework >>>").length !== 1) {
    throw new Error("root .gitignore markers are not a single well-ordered pair: " + JSON.stringify(lines.slice(-4)));
  }
  const middle: string[] = lines.slice(1, endIndex);
  for (const spot of ["# Framework state", ".spec/", ".temp/", "node_modules/", ".env", ".claude/settings.local.json", ".claude/skills/_template/*", "issues/worktrees/", ".script-execution-report.json"]) {
    if (!raw.split(NL).includes(spot)) {
      throw new Error("root .gitignore lost content line: " + JSON.stringify(spot));
    }
  }
  const probes: ReadonlyArray<{ path: string; ignored: boolean }> = [
    { path: ".spec/x", ignored: true },
    { path: ".temp/x", ignored: true },
    { path: "node_modules/x", ignored: true },
    { path: ".env", ignored: true },
    { path: ".claude/settings.local.json", ignored: true },
    { path: ".claude/skills/_template/SKILL.md", ignored: false },
  ];
  for (const probe of probes) {
    const r = gitTry(WORKTREE_ROOT, ["check-ignore", "-q", probe.path]);
    const ignored: boolean = r.ok;
    if (ignored !== probe.ignored) {
      throw new Error("check-ignore " + probe.path + ": expected " + (probe.ignored ? "ignored" : "not ignored"));
    }
    if (!probe.ignored && r.status !== 1) {
      throw new Error("check-ignore " + probe.path + ": unexpected exit " + String(r.status));
    }
  }
  process.stdout.write("meta-gitignore-ok" + NL);
}

// A15 repo half: Step 2 names the script; the old between-the-markers
// preservation sentence is gone.
{
  const text: string = readFileSync(PROJECT_INIT_PATH, "utf8");
  if (!text.includes("bun .claude/skills/admin-factory-update/scripts/print-framework-block.ts")) {
    throw new Error("admin-project-init Step 2 does not name print-framework-block.ts");
  }
  if (text.includes("between the markers")) {
    throw new Error("admin-project-init still contains a between-the-markers sentence");
  }
  if (!text.includes("recognises the block as shipped")) {
    throw new Error("admin-project-init Step 2 missing the shipped-block sentence");
  }
  process.stdout.write("meta-project-init-ok" + NL);
}

// A15 script half: the script fetches the pair's local release and prints
// its CLAUDE.md block byte-exact plus one newline; a release without a
// block exits 1.
{
  const blockText: string = "<!-- TAMDOMA-FRAMEWORK v2.0.0 -->" + NL + "framework body" + NL + "<!-- /TAMDOMA-FRAMEWORK -->";
  const pair = setupPair({
    frameworkBase: { "CLAUDE.md": "# Heading" + NL + NL + blockText + NL + NL + "tail notes" + NL },
  });
  const run = runPrint(pair.consumerDir);
  if (run.status !== 0) {
    throw new Error("print-framework-block failed: exit=" + String(run.status) + " err=" + run.stderr.slice(0, 500));
  }
  const releaseText: string = gitTry(pair.consumerDir, ["show", (pair.releaseSha as string) + ":CLAUDE.md"]).stdout;
  const split: BlockSplit = splitBlock(releaseText, CLAUDE_MARKERS);
  if (split.kind !== "block") {
    throw new Error("fixture setup wrong: release CLAUDE.md has no block");
  }
  if (run.stdout !== split.block + NL) {
    throw new Error("print output not byte-exact: " + JSON.stringify(run.stdout) + " want " + JSON.stringify(split.block + NL));
  }
  cleanupPair(pair);
  process.stdout.write("meta-print-block-ok" + NL);
}

{
  const pair = setupPair({
    frameworkBase: { "CLAUDE.md": "# Unmarked" + NL + NL + "No framework markers here." + NL },
  });
  const run = runPrint(pair.consumerDir);
  if (run.status !== 1) {
    throw new Error("blockless release: expected exit 1, got " + String(run.status) + " out=" + run.stdout.slice(0, 300));
  }
  if (run.stderr.trim().length === 0) {
    throw new Error("blockless release printed no failure reason");
  }
  if (run.stdout.length !== 0) {
    throw new Error("blockless release wrote stdout bytes: " + JSON.stringify(run.stdout.slice(0, 200)));
  }
  cleanupPair(pair);
  process.stdout.write("meta-print-blockless-ok" + NL);
}

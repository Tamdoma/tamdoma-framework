#!/usr/bin/env bun

// Deterministic post-merge delta-scan front-gate for admin-factory-update.
// Pure classification of a two-tree merge delta into structural categories,
// plus a thin CLI wrapper that captures the real change set with a two-tree
// `git diff <pre> <post> --name-only` (robust to the `--allow-unrelated-histories
// -X theirs` seam that admin-fetchmerge uses, where a commit-range log is ambiguous).

import { execFileSync } from "node:child_process";

export type DeltaCategory =
  | "skill"
  | "blueprint"
  | "schema"
  | "orchestrator"
  | "dependency-map";

export type ClassifiedPath = {
  path: string;
  category: DeltaCategory;
};

export type DeltaScanResult = {
  merge_range: string | null;
  changed_paths: string[];
  classified: ClassifiedPath[];
  structural: boolean;
  schema_changed: boolean;
};

type StructuralMatcher = {
  category: DeltaCategory;
  test: (path: string) => boolean;
};

// Forward-slash-normalized matchers. The set mirrors the reconciliation owner's
// own structural-delta detection table so the front-gate and the owner agree on
// what "structural" means.
export const STRUCTURAL_MATCHERS: readonly StructuralMatcher[] = [
  { category: "skill", test: (p) => p.startsWith(".claude/skills/") },
  {
    category: "blueprint",
    test: (p) => /^\.claude\/workspaces\/[^/]+\/blueprints\/.+\.md$/.test(p),
  },
  { category: "schema", test: (p) => p.startsWith(".claude/schemas/") },
  {
    category: "orchestrator",
    test: (p) =>
      p === ".claude/workflow/orchestrator.md" ||
      p.startsWith(".claude/workflow/orchestrator/"),
  },
  {
    category: "dependency-map",
    test: (p) => p === ".claude/workflow/skill-dependencies.yaml",
  },
];

const normalize = (path: string): string => path.replace(/\\/g, "/").trim();

export const classifyPath = (path: string): DeltaCategory | null => {
  const normalized = normalize(path);
  for (const matcher of STRUCTURAL_MATCHERS) {
    if (matcher.test(normalized)) return matcher.category;
  }
  return null;
};

// Pure: classify an already-captured change set. Fixtures drive this directly
// with injected path lists, so the gate is verifiable without a git tree.
export const classifyDelta = (
  changedPaths: readonly string[],
  mergeRange: string | null = null,
): DeltaScanResult => {
  const changed_paths = changedPaths.map(normalize).filter((p) => p.length > 0);
  const classified: ClassifiedPath[] = [];
  for (const path of changed_paths) {
    const category = classifyPath(path);
    if (category !== null) classified.push({ path, category });
  }
  return {
    merge_range: mergeRange,
    changed_paths,
    classified,
    structural: classified.length > 0,
    schema_changed: classified.some((entry) => entry.category === "schema"),
  };
};

const captureChangeSet = (pre: string, post: string): string[] => {
  const stdout = execFileSync(
    "git",
    ["diff", `${pre}`, `${post}`, "--name-only"],
    { encoding: "utf8" },
  );
  return stdout.split("\n").filter((line) => line.trim().length > 0);
};

if (import.meta.main) {
  const pre = process.argv[2];
  const post = process.argv[3];
  if (pre === undefined || post === undefined) {
    throw new Error(
      "usage: run-delta-scan.ts <pre_merge_sha> <post_merge_sha>",
    );
  }
  const changedPaths = captureChangeSet(pre, post);
  const result = classifyDelta(changedPaths, `${pre}..${post}`);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

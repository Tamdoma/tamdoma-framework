#!/usr/bin/env bun

import path from "node:path";
import { resolveInRepo } from "../../../hooks/infrastructure/paths";
import {
  applyDeterministicRenames,
  classifyLiveness,
  enumerateWorkspaceStates,
  findStaleSkillReferences,
  parseStateFrontmatter,
  phantomPhases,
  resolveHandoffPaths,
  reconcileSet,
  reconcileWorkspace,
  reindexPhase,
  UnparseableStateError,
  type RenameMap,
  type WorkspaceInput,
} from "../scripts/run-reconcile";

let passed = 0;
const assert = (condition: boolean, message: string): void => {
  if (!condition) throw new Error(`FAIL: ${message}`);
  passed += 1;
};

const renameMap = (): RenameMap => ({
  deterministic: new Map([["arch-create-local-business-ia", "arch-create-ia"]]),
  ambiguous: new Set<string>(["write-merged-thing"]),
  removed: new Set<string>(["test-removed-skill"]),
});

const stateMd = (frontmatter: string, body: string): string => `---\n${frontmatter}\n---\n${body}`;

const dormantFm = [
  "mode: blueprint",
  "workspace: website",
  "blueprint: local-business-website",
  "workflow_state: ready",
  "phase: information-architecture",
  "current_phase_index: 2",
  "active_agent: null",
  "blocked: false",
].join("\n");

const input = (overrides: Partial<WorkspaceInput> & { content: string; workspace: string }): WorkspaceInput => ({
  statePath: `.spec/workspaces/${overrides.workspace}/orchestrator/state.md`,
  rootSelected: false,
  pendingHandoffs: false,
  ...overrides,
});

// --- Liveness classification matrix ----------------------------------------
for (const live of ["phase_active", "phase_review", "blocked", "awaiting_operator_resume"]) {
  assert(
    classifyLiveness({ workflow_state: live }, { rootSelected: false, pendingHandoffs: false }) === "live",
    `${live} is live`,
  );
}
assert(
  classifyLiveness({ workflow_state: "ready" }, { rootSelected: false, pendingHandoffs: false }) === "dormant",
  "ready is dormant",
);
assert(
  classifyLiveness({ workflow_state: "completed" }, { rootSelected: false, pendingHandoffs: false }) === "completed",
  "completed is completed",
);
assert(
  classifyLiveness({ workflow_state: "ready" }, { rootSelected: true, pendingHandoffs: false }) === "live",
  "root-selected workspace is live",
);
assert(
  classifyLiveness({ workflow_state: "ready" }, { rootSelected: false, pendingHandoffs: true }) === "live",
  "pending handoffs make a workspace live",
);
assert(
  classifyLiveness({ workflow_state: "ready", active_agent: "arch-create-ia" }, { rootSelected: false, pendingHandoffs: false }) === "live",
  "active_agent makes a workspace live",
);

// --- Underreach: dormant + deterministic stale ref → repaired --------------
const repaired = reconcileWorkspace(
  input({
    workspace: "website",
    content: stateMd(dormantFm, "## Progress\n\n| info | arch-create-local-business-ia | Complete |\n"),
  }),
  renameMap(),
);
assert(repaired.kind === "repaired", "dormant + deterministic stale ref is repaired");
if (repaired.kind === "repaired") {
  assert(repaired.new_content.includes("arch-create-ia"), "repair substitutes the new skill name");
  assert(!/arch-create-local-business-ia/.test(repaired.new_content), "repair removes the old skill name");
  // Overreach guard: protected frontmatter fields preserved verbatim.
  assert(repaired.new_content.includes("current_phase_index: 2"), "current_phase_index preserved");
  assert(repaired.new_content.includes("phase: information-architecture"), "phase preserved");
}

// --- CRLF state.md is valid, not unparseable (Windows default line endings) -
const crlfContent = stateMd(dormantFm, "| info | arch-create-local-business-ia | Complete |\n").replace(/\n/g, "\r\n");
const crlfRepaired = reconcileWorkspace(input({ workspace: "website", content: crlfContent }), renameMap());
assert(crlfRepaired.kind === "repaired", "CRLF state.md parses and repairs (does not HALT)");
if (crlfRepaired.kind === "repaired") {
  assert(crlfRepaired.new_content.includes("current_phase_index: 2"), "CRLF repair preserves protected frontmatter");
}

// --- Underreach ambiguous: dormant + removed/ambiguous ref → MANUAL ---------
const ambiguous = reconcileWorkspace(
  input({
    workspace: "website",
    content: stateMd(dormantFm, "Uses test-removed-skill in a completed note.\n"),
  }),
  renameMap(),
);
assert(ambiguous.kind === "manual_attention", "dormant + removed-skill ref routes to manual attention");

// --- Live + stale ref → hard_block, no mutation ----------------------------
const liveFm = dormantFm.replace("workflow_state: ready", "workflow_state: phase_active");
const hardBlock = reconcileWorkspace(
  input({
    workspace: "website",
    content: stateMd(liveFm, "| info | arch-create-local-business-ia | In progress |\n"),
  }),
  renameMap(),
);
assert(hardBlock.kind === "hard_block", "live + stale ref hard-blocks");
if (hardBlock.kind === "hard_block") {
  assert(hardBlock.instruction.length > 0, "hard block carries an explicit instruction");
}

// --- Overreach: completed workspace untouched even with stale ref ----------
const completedFm = dormantFm.replace("workflow_state: ready", "workflow_state: completed");
const completed = reconcileWorkspace(
  input({
    workspace: "website",
    content: stateMd(completedFm, "| info | arch-create-local-business-ia | Complete |\n"),
  }),
  renameMap(),
);
assert(completed.kind === "completed", "completed workspace is left untouched");

// --- Clean: no stale refs --------------------------------------------------
const clean = reconcileWorkspace(
  input({ workspace: "website", content: stateMd(dormantFm, "Nothing stale here.\n") }),
  renameMap(),
);
assert(clean.kind === "clean", "workspace with no stale refs is clean");

// --- Unparseable state → HALT (throws), never silently classified ----------
let threw = false;
try {
  reconcileWorkspace(input({ workspace: "broken", content: "no frontmatter here\n" }), renameMap());
} catch (error) {
  threw = error instanceof UnparseableStateError;
}
assert(threw, "unparseable state throws UnparseableStateError");

let threwBadYaml = false;
try {
  parseStateFrontmatter("---\n: : bad\n\tindent\n---\nbody\n", ".spec/x/state.md");
} catch (error) {
  threwBadYaml = error instanceof UnparseableStateError;
}
assert(threwBadYaml, "malformed YAML frontmatter throws UnparseableStateError");

// --- Stale-reference detection separates deterministic from ambiguous ------
const stale = findStaleSkillReferences(
  "arch-create-local-business-ia and test-removed-skill both appear",
  renameMap(),
);
assert(stale.deterministic.length === 1, "deterministic stale ref detected");
assert(stale.ambiguous.length === 1, "ambiguous/removed stale ref detected");

// Token boundary: a longer skill name is not a false-positive substring match.
const noFalse = findStaleSkillReferences("arch-create-local-business-ia-extended only", renameMap());
assert(noFalse.deterministic.length === 0, "longer skill token does not false-match");

// applyDeterministicRenames leaves unrelated text intact.
assert(
  applyDeterministicRenames("keep me", new Map([["arch-create-local-business-ia", "arch-create-ia"]])) === "keep me",
  "rename leaves unrelated text intact",
);

// --- Phase re-index & phantom detection ------------------------------------
const reindex = reindexPhase(["a", "b", "c"], "b");
assert(reindex.kind === "ok" && reindex.new_index === 1, "re-index anchors on phase name");
if (reindex.kind === "ok") assert(reindex.remaining.join(",") === "c", "remaining tail computed");
const reindexMissing = reindexPhase(["a", "b"], "zzz");
assert(reindexMissing.kind === "manual_attention", "absent phase routes to manual attention");
assert(phantomPhases(["b", "gone"], ["a", "b", "c"]).join(",") === "gone", "phantom phase detected");

// --- Set-aware multi-workspace pass ----------------------------------------
const buckets = reconcileSet(
  [
    input({ workspace: "website", content: stateMd(dormantFm, "arch-create-local-business-ia\n") }),
    input({ workspace: "shop", content: stateMd(completedFm, "arch-create-local-business-ia\n") }),
    input({ workspace: "blog", content: stateMd(liveFm, "arch-create-local-business-ia\n") }),
  ],
  renameMap(),
);
assert(buckets.repaired.length === 1, "set pass: one repaired");
assert(buckets.completed.length === 1, "set pass: one completed untouched");
assert(buckets.hard_block.length === 1, "set pass: one hard blocked");

// --- Missing/non-directory workspaces_root HALTs, never a silent empty report -
let threwMissingRoot = false;
try {
  enumerateWorkspaceStates("./__definitely_missing_workspaces_root__");
} catch (error) {
  threwMissingRoot = error instanceof Error && error.message.startsWith("HALT: INVALID_INPUT");
}
assert(threwMissingRoot, "missing workspaces_root throws HALT: INVALID_INPUT (no silent empty success)");

let threwNonDirRoot = false;
try {
  enumerateWorkspaceStates(import.meta.path);
} catch (error) {
  threwNonDirRoot = error instanceof Error && error.message.startsWith("HALT: INVALID_INPUT");
}
assert(threwNonDirRoot, "non-directory workspaces_root throws HALT: INVALID_INPUT");

// --- Structural proxy: handoff repo-root paths resolve before fs consumers --
const resolvedHandoffPaths = resolveHandoffPaths({
  $schema: "handoff-v1",
  inputs: {
    pre_merge_sha: "pre",
    post_merge_sha: "post",
    workspaces_root: "/.spec/workspaces/",
  },
  outputs: { log_path: "/.spec/admin/logs/reconcile.md" },
});
assert(
  path.resolve(resolvedHandoffPaths.workspacesRoot) === resolveInRepo(".spec", "workspaces"),
  "handoff workspaces_root resolves under repo root",
);
assert(
  resolvedHandoffPaths.workspacesRoot !== path.resolve("/.spec/workspaces"),
  "handoff workspaces_root is not drive-root absolute",
);
assert(
  resolvedHandoffPaths.logPath === resolveInRepo(".spec", "admin", "logs", "reconcile.md"),
  "handoff log_path resolves under repo root",
);
assert(
  resolvedHandoffPaths.logPath !== path.resolve("/.spec/admin/logs/reconcile.md"),
  "handoff log_path is not drive-root absolute",
);

console.log(`admin-apply-framework-update reconcile fixtures: ${passed} assertions passed`);

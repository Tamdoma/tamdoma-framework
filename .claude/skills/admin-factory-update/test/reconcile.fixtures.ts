#!/usr/bin/env bun

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { TEST_SPEC_ROOT_ENV, resolveInRepo } from "../../../hooks/infrastructure/paths";
import {
  applyDeterministicRenames,
  assertDeclaredLogPath,
  assertShaEndpoints,
  classifyLiveness,
  enumerateWorkspaceStates,
  expectedLogPath,
  extractLogDate,
  findRangeCollision,
  findStaleSkillReferences,
  parseStateFrontmatter,
  planLegacyMigration,
  phantomPhases,
  resolveHandoffPaths,
  reconcileSet,
  reconcileWorkspace,
  reconcileLogBasename,
  reindexPhase,
  renderLog,
  logAlreadyExistsHalt,
  UnparseableStateError,
  buildRenameMapFromDiff,
  buildPhaseRenames,
  rebuildRemainingPhases,
  applyFrontmatterFields,
  planReconciliation,
  applyReconciliationPlan,
  finalizeReconcileLog,
  type RenameMap,
  type WorkspaceInput,
} from "../scripts/reconcile";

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
  ...overrides,
});

// --- Liveness classification matrix ----------------------------------------
for (const live of ["phase_active", "phase_review", "blocked"]) {
  const result = classifyLiveness({ workflow_state: live });
  assert(result.kind === "live", `${live} is live`);
  if (result.kind === "live") {
    assert(
      result.blocked_by.field === "workflow_state" && result.blocked_by.value === live,
      `${live} blocks via workflow_state`,
    );
  }
}
assert(
  classifyLiveness({ workflow_state: "awaiting_operator_resume" }).kind === "dormant",
  "awaiting_operator_resume is dormant",
);
assert(
  classifyLiveness({ workflow_state: "ready" }).kind === "dormant",
  "ready is dormant",
);
assert(
  classifyLiveness({ workflow_state: "completed" }).kind === "completed",
  "completed is completed",
);
const agentLive = classifyLiveness({ workflow_state: "ready", active_agent: "arch-create-ia" });
assert(agentLive.kind === "live", "active_agent makes a workspace live");
if (agentLive.kind === "live") {
  assert(
    agentLive.blocked_by.field === "active_agent" && agentLive.blocked_by.value === "arch-create-ia",
    "active_agent blocks via its value",
  );
}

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
  assert(
    hardBlock.blocked_by.field === "workflow_state" && hardBlock.blocked_by.value === "phase_active",
    "hard block names the blocking field and value",
  );
  assert(
    hardBlock.instruction.includes("workflow_state = phase_active"),
    "hard-block instruction names the blocking field and value",
  );
}
const agentHardBlock = reconcileWorkspace(
  input({
    workspace: "website",
    content: stateMd(
      dormantFm.replace("active_agent: null", "active_agent: arch-create-ia"),
      "| info | arch-create-local-business-ia | In progress |\n",
    ),
  }),
  renameMap(),
);
assert(agentHardBlock.kind === "hard_block", "active_agent + stale ref hard-blocks");
if (agentHardBlock.kind === "hard_block") {
  assert(
    agentHardBlock.blocked_by.field === "active_agent" && agentHardBlock.blocked_by.value === "arch-create-ia",
    "active_agent hard block names the blocking field and value",
  );
  assert(
    agentHardBlock.instruction.includes("active_agent = arch-create-ia"),
    "active_agent hard-block instruction names the blocking field and value",
  );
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
    pre_merge_sha: "aaaaaaaaaaaa",
    post_merge_sha: "bbbbbbbbbbbb",
    workspaces_root: "/.spec/workspaces/",
  },
  outputs: { log_path: "/.spec/administration/logs/admin-factory-update/2026-07-24-reconcile-aaaaaaaaaaaa-bbbbbbbbbbbb.md" },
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
  resolvedHandoffPaths.logPath === resolveInRepo(".spec", "administration", "logs", "admin-factory-update", "2026-07-24-reconcile-aaaaaaaaaaaa-bbbbbbbbbbbb.md"),
  "handoff log_path resolves under repo root",
);
assert(
  resolvedHandoffPaths.logPath !== path.resolve("/.spec/administration/logs/admin-factory-update/2026-07-24-reconcile-aaaaaaaaaaaa-bbbbbbbbbbbb.md"),
  "handoff log_path is not drive-root absolute",
);

// --- Reconciliation log provenance ----------------------------------------
const pre = "ABCDEF1234567890";
const post = "123456ABCDEF7890";
const normalized = assertShaEndpoints(pre, post);
const liveBasename = reconcileLogBasename({ date: "2026-07-24", ...normalized, dryRun: false, noMutations: false });
const otherRange = reconcileLogBasename({ date: "2026-07-24", preSha: normalized.preSha, postSha: "ffffffffffff", dryRun: false, noMutations: false });
const nextDay = reconcileLogBasename({ date: "2026-07-25", ...normalized, dryRun: false, noMutations: false });
const rehearsal = reconcileLogBasename({ date: "2026-07-24", ...normalized, dryRun: true, noMutations: false });
assert(liveBasename !== otherRange, "same-day different ranges produce distinct basenames");
assert(findRangeCollision([nextDay], liveBasename) === nextDay, "same range collides across dates");
assert(findRangeCollision([rehearsal], liveBasename) === null, "rehearsal does not collide with live");
assert(findRangeCollision([rehearsal], reconcileLogBasename({ date: "2026-07-25", ...normalized, dryRun: true, noMutations: false })) === rehearsal, "rehearsals collide across dates");
assert(findRangeCollision(["2026-07-24-reconcile.md"], liveBasename) === null, "legacy basename does not match range identity");
assert(normalized.preSha === pre.toLowerCase(), "SHA endpoints normalize to lowercase");

const noMutBasename = reconcileLogBasename({ date: "2026-07-24", ...normalized, dryRun: false, noMutations: true });
const noMutNextDay = reconcileLogBasename({ date: "2026-07-25", ...normalized, dryRun: false, noMutations: true });
assert(noMutBasename.endsWith("-no-mutations.md"), "no-mutations basename carries the suffix");
assert(findRangeCollision([liveBasename], noMutBasename) === null, "mutation log does not collide with a no-mutations log for the same range");
assert(findRangeCollision([noMutBasename], liveBasename) === null, "no-mutations log does not collide with a mutation log for the same range");
assert(findRangeCollision([noMutNextDay], noMutBasename) === noMutNextDay, "no-mutations logs collide across dates");
const suffixedMigration = planLegacyMigration(["2026-07-24-reconcile-abcdef123456-123456abcdef-no-mutations.md"], []);
assert(suffixedMigration.moves.length === 0, "legacy migration does not move a suffixed identity");
assert(suffixedMigration.blocked.length === 0, "legacy migration does not list a suffixed identity as unmigrated");

for (const invalid of ["short", "not-hex-value", "abcdef12345g"]) {
  let invalidSha = false;
  try {
    assertShaEndpoints(invalid, post);
  } catch (error) {
    invalidSha = error instanceof Error && error.message.startsWith("HALT: INVALID_INPUT");
  }
  assert(invalidSha, `invalid SHA ${invalid} HALTs`);
}

const expected = expectedLogPath({ date: "2026-07-24", ...normalized, dryRun: false, noMutations: false });
assert(extractLogDate(path.basename(expected)) === "2026-07-24", "factory date is extracted from the basename");
assertDeclaredLogPath(expected, expected);
let destinationMismatch = false;
try {
  assertDeclaredLogPath(resolveInRepo(".spec", "admin", "logs", liveBasename), expected);
} catch (error) {
  destinationMismatch = error instanceof Error && error.message.startsWith("HALT: LOG_DESTINATION_MISMATCH");
}
assert(destinationMismatch, "non-canonical directory HALTs");
let canonicalDateOnlyMismatch = false;
try {
  assertDeclaredLogPath(
    resolveInRepo(".spec", "administration", "logs", "admin-factory-update", "2026-07-24-reconcile.md"),
    expected,
  );
} catch (error) {
  canonicalDateOnlyMismatch = error instanceof Error && error.message.startsWith("HALT: LOG_DESTINATION_MISMATCH");
}
assert(canonicalDateOnlyMismatch, "canonical date-only declaration HALTs on full expected-path comparison");
let dateOnlyMismatch = false;
try {
  extractLogDate("reconcile.md");
} catch (error) {
  dateOnlyMismatch = error instanceof Error && error.message.startsWith("HALT: LOG_DESTINATION_MISMATCH");
}
assert(dateOnlyMismatch, "date-less stem HALTs");

const migration = planLegacyMigration(["old.md", "blocked.md"], ["blocked.md"]);
assert(migration.moves.map((move) => move.basename).join() === "old.md", "migration plans unoccupied move");
assert(migration.blocked.map((blocked) => blocked.basename).join() === "blocked.md", "migration records occupied destination");
assert(planLegacyMigration([], []).moves.length === 0, "empty legacy list is a no-op");
assert(planLegacyMigration(["old.md"], ["old.md"]).moves.length === 0, "already-migrated tree is idempotent");

const dryHandoff = {
  $schema: "handoff-v1" as const,
  inputs: {
    pre_merge_sha: normalized.preSha,
    post_merge_sha: normalized.postSha,
    workspaces_root: "/.spec/workspaces/",
    dry_run: true,
  },
  outputs: { log_path: expected },
};
const rendered = renderLog({ handoff: dryHandoff, buckets, date: "2026-07-24", dryRun: true, migration });
assert(rendered.includes("created: 2026-07-24"), "rendered date matches filename date");
assert(rendered.includes("mode: dry-run") && rendered.includes("status: rehearsal"), "rehearsal identifies its mode and status");
assert(rendered.includes("## Would Repair") && rendered.includes("## Would Migrate Legacy Logs"), "rehearsal uses would-be headings");
assert(!logAlreadyExistsHalt({ existingPath: expected, ...normalized, appliedMutations: [] }).message.includes("mutations already applied"), "preflight collision makes no mutation claim");
assert(logAlreadyExistsHalt({ existingPath: expected, ...normalized, appliedMutations: ["repaired website"] }).message.includes("mutations already applied"), "racing collision discloses applied mutations");

// --- End-to-end: awaiting_operator_resume + pending handoff + root sentinel
// selects it → still dormant → repaired (subprocess, criterion 2) ------------
{
  const tmp = mkdtempSync(path.join(tmpdir(), "reconcile-liveness-"));
  try {
    const workspaceDir = path.join(tmp, "workspaces", "parked", "orchestrator");
    mkdirSync(path.join(workspaceDir, "handoffs"), { recursive: true });
    const statePath = path.join(workspaceDir, "state.md");
    writeFileSync(
      statePath,
      stateMd(
        [
          "mode: blueprint",
          "workspace: parked",
          "blueprint: local-business-website",
          "workflow_state: awaiting_operator_resume",
          "phase: information-architecture",
          "current_phase_index: 2",
          "active_agent: null",
        ].join("\n"),
        "## Progress\n\n| info | arch-create-local-business-ia | Complete |\n",
      ),
    );
    writeFileSync(path.join(workspaceDir, "handoffs", "next.json"), "{}\n");
    mkdirSync(path.join(tmp, "orchestrator"), { recursive: true });
    writeFileSync(path.join(tmp, "orchestrator", "state.md"), "---\nworkspace: parked\n---\n");

    const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    const declaredLogPath = `/.spec/administration/logs/admin-factory-update/${path.basename(
      expectedLogPath({ date: "2026-07-24", preSha: head, postSha: head, dryRun: false, noMutations: false }),
    )}`;
    const handoffPath = path.join(tmp, "handoff.json");
    writeFileSync(
      handoffPath,
      JSON.stringify({
        $schema: "handoff-v1",
        inputs: {
          pre_merge_sha: head,
          post_merge_sha: head,
          workspaces_root: "/.spec/workspaces/",
          skill_renames: [{ old: "arch-create-local-business-ia", new: "arch-create-ia" }],
          root_workspace: "parked",
        },
        outputs: { log_path: declaredLogPath },
      }),
    );

    const reconcileScriptPath = resolveInRepo(
      ".claude", "skills", "admin-factory-update", "scripts", "reconcile.ts",
    );
    const stdout = execFileSync("bun", [reconcileScriptPath, handoffPath], {
      encoding: "utf8",
      env: { ...process.env, [TEST_SPEC_ROOT_ENV]: tmp },
    });
    assert(stdout.includes("DONE"), "subprocess reconcile completes with DONE");

    const repairedState = readFileSync(statePath, "utf8");
    assert(repairedState.includes("arch-create-ia"), "subprocess repairs the stale skill reference");
    assert(
      repairedState.includes("workflow_state: awaiting_operator_resume"),
      "subprocess preserves workflow_state frontmatter",
    );
    const logPath = path.join(
      tmp, "administration", "logs", "admin-factory-update", path.basename(declaredLogPath),
    );
    assert(existsSync(logPath), "subprocess writes the reconciliation log under the test spec root");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// --- End-to-end: a live workspace hard-blocks and the run logs under the
// -no-mutations identity; after parking, the same range re-runs, repairs, and
// writes the mutation log beside it (subprocess, criteria 2-3) ---------------
{
  const tmp = mkdtempSync(path.join(tmpdir(), "reconcile-log-retry-"));
  try {
    const workspaceDir = path.join(tmp, "workspaces", "parked", "orchestrator");
    mkdirSync(workspaceDir, { recursive: true });
    const statePath = path.join(workspaceDir, "state.md");
    const liveState = stateMd(
      [
        "mode: blueprint",
        "workspace: parked",
        "blueprint: local-business-website",
        "workflow_state: phase_active",
        "phase: information-architecture",
        "current_phase_index: 2",
        "active_agent: null",
      ].join("\n"),
      "## Progress\n\n| info | arch-create-local-business-ia | In progress |\n",
    );
    writeFileSync(statePath, liveState);

    const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    const canonicalDir = path.join(tmp, "administration", "logs", "admin-factory-update");
    const mutationBasename = path.basename(
      expectedLogPath({ date: "2026-07-24", preSha: head, postSha: head, dryRun: false, noMutations: false }),
    );
    const noMutationsBasename = path.basename(
      expectedLogPath({ date: "2026-07-24", preSha: head, postSha: head, dryRun: false, noMutations: true }),
    );
    const declaredLogPath = `/.spec/administration/logs/admin-factory-update/${mutationBasename}`;
    const handoffPath = path.join(tmp, "handoff.json");
    writeFileSync(
      handoffPath,
      JSON.stringify({
        $schema: "handoff-v1",
        inputs: {
          pre_merge_sha: head,
          post_merge_sha: head,
          workspaces_root: "/.spec/workspaces/",
          skill_renames: [{ old: "arch-create-local-business-ia", new: "arch-create-ia" }],
        },
        outputs: { log_path: declaredLogPath },
      }),
    );

    // A suffixed log for the same range already sits in the legacy dir under a
    // different date: the migration must neither move it nor collide on it.
    const legacyDir = path.join(tmp, "admin", "logs", "admin-factory-update");
    mkdirSync(legacyDir, { recursive: true });
    const legacySuffixed = reconcileLogBasename({
      date: "2026-07-23", preSha: head, postSha: head, dryRun: false, noMutations: true,
    });
    writeFileSync(path.join(legacyDir, legacySuffixed), "legacy no-mutations log\n");

    const reconcileScriptPath = resolveInRepo(
      ".claude", "skills", "admin-factory-update", "scripts", "reconcile.ts",
    );
    const runEnv = { ...process.env, [TEST_SPEC_ROOT_ENV]: tmp };
    const run1 = execFileSync("bun", [reconcileScriptPath, handoffPath], { encoding: "utf8", env: runEnv });
    assert(run1.includes("DONE"), "hard-blocked run completes with DONE");
    assert(
      readFileSync(statePath, "utf8").includes("arch-create-local-business-ia"),
      "hard-blocked run never mutates the live workspace",
    );
    assert(
      existsSync(path.join(canonicalDir, noMutationsBasename)),
      "no-mutations run writes the suffixed log",
    );
    assert(
      !existsSync(path.join(canonicalDir, mutationBasename)),
      "no-mutations run leaves the mutation log slot free",
    );
    assert(
      existsSync(path.join(legacyDir, legacySuffixed)),
      "legacy migration does not move a suffixed identity",
    );
    assert(
      !existsSync(path.join(canonicalDir, legacySuffixed)),
      "suffixed identity is absent from the canonical dir",
    );

    writeFileSync(
      statePath,
      liveState.replace("workflow_state: phase_active", "workflow_state: awaiting_operator_resume"),
    );
    const run2 = execFileSync("bun", [reconcileScriptPath, handoffPath], { encoding: "utf8", env: runEnv });
    assert(run2.includes("DONE"), "re-run of the same range completes with DONE");
    assert(
      readFileSync(statePath, "utf8").includes("arch-create-ia"),
      "re-run repairs the stale skill reference",
    );
    assert(
      existsSync(path.join(canonicalDir, noMutationsBasename))
        && existsSync(path.join(canonicalDir, mutationBasename))
        && noMutationsBasename !== mutationBasename,
      "both logs exist with distinct names",
    );

    // --- Fixture B: a second mutation run on the same range halts and leaves
    // the first mutation log byte-identical (criterion 4) -------------------
    writeFileSync(
      statePath,
      liveState.replace("workflow_state: phase_active", "workflow_state: awaiting_operator_resume"),
    );
    const mutationLogPath = path.join(canonicalDir, mutationBasename);
    const mutationBytes = readFileSync(mutationLogPath);
    let halted = false;
    try {
      execFileSync("bun", [reconcileScriptPath, handoffPath], { encoding: "utf8", env: runEnv });
    } catch (error) {
      const failure = error as { message?: string; stderr?: string };
      halted = String(failure.message).includes("HALT: LOG_ALREADY_EXISTS")
        || String(failure.stderr).includes("HALT: LOG_ALREADY_EXISTS");
    }
    assert(halted, "second mutation run on the same range halts with LOG_ALREADY_EXISTS");
    assert(
      readFileSync(mutationLogPath).equals(mutationBytes),
      "halt leaves the first mutation log byte-identical",
    );
    assert(
      readFileSync(statePath, "utf8").includes("arch-create-local-business-ia"),
      "halt precedes mutation: stale ref remains",
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// --- 3a buildRenameMapFromDiff: R->deterministic, D->removed, other->ambiguous ---
{
  const repo = mkdtempSync(path.join(tmpdir(), "reconcile-renamemap-"));
  try {
    const git = (args: readonly string[]): string => execFileSync("git", [...args], { cwd: repo, encoding: "utf8" }).trim();
    git(["init", "-b", "main"]);
    git(["config", "user.email", "fixture@example.com"]);
    git(["config", "user.name", "Fixture"]);
    const skillFile = (name: string, content: string): void => {
      const dir = path.join(repo, ".claude", "skills", name);
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, "SKILL.md"), content);
    };
    skillFile("old-skill", "# Old\n\nshared content v1\n");
    skillFile("gone-skill", "# Gone\n");
    skillFile("keep-skill", "# Keep\n");
    skillFile("messy-skill", "# Messy\n");
    const messyExtra = path.join(repo, ".claude", "skills", "messy-skill", "extra.md");
    writeFileSync(messyExtra, "extra v1\n");
    git(["add", "-A"]);
    git(["commit", "-m", "pre"]);
    const pre = git(["rev-parse", "HEAD"]);
    execFileSync("git", ["mv", ".claude/skills/old-skill", ".claude/skills/new-skill"], { cwd: repo });
    rmSync(path.join(repo, ".claude", "skills", "gone-skill"), { recursive: true, force: true });
    git(["add", "-A"]);
    rmSync(path.join(repo, ".claude", "skills", "messy-skill", "SKILL.md"), { force: true });
    writeFileSync(messyExtra, "extra v2 modified\n");
    skillFile("brand-new", "# Brand new\n");
    git(["add", "-A"]);
    git(["commit", "-m", "post"]);
    const post = git(["rev-parse", "HEAD"]);
    const map = buildRenameMapFromDiff(repo, pre, post);
    assert(map.deterministic.get("old-skill") === "new-skill", "R entry becomes deterministic old->new");
    assert(map.removed.has("gone-skill"), "D without R becomes removed");
    assert(!map.deterministic.has("gone-skill"), "removed name is not deterministic");
    assert(map.ambiguous.has("messy-skill"), "D plus other ref to same name becomes ambiguous");
    assert(!map.removed.has("messy-skill"), "ambiguous name leaves removed set");
    assert(!map.deterministic.has("keep-skill") && !map.removed.has("keep-skill") && !map.ambiguous.has("keep-skill"), "untouched skill appears nowhere");
    assert(!map.deterministic.has("brand-new") && !map.removed.has("brand-new") && !map.ambiguous.has("brand-new"), "added skill appears nowhere");
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
}

// --- 3b buildPhaseRenames: same-index same-skill -> rename, else ambiguous ---
{
  const simple = buildPhaseRenames(
    [{ name: "a", skill: "s1" }, { name: "b", skill: "s2" }],
    [{ name: "a", skill: "s1" }, { name: "b2", skill: "s2" }],
  );
  assert(simple.renames.get("b") === "b2", "same slot same skill renames");
  assert(simple.ambiguous.length === 0, "clean rename has no ambiguous");
  const skillMismatch = buildPhaseRenames(
    [{ name: "b", skill: "s2" }],
    [{ name: "b2", skill: "s3" }],
  );
  assert(skillMismatch.renames.size === 0, "skill mismatch yields no rename");
  assert(skillMismatch.ambiguous.includes("b"), "skill mismatch is ambiguous");
  const addition = buildPhaseRenames(
    [{ name: "a", skill: "s1" }],
    [{ name: "a", skill: "s1" }, { name: "b", skill: "s2" }],
  );
  assert(addition.renames.size === 0 && addition.ambiguous.length === 0, "pure addition is neither rename nor ambiguous");
  const removal = buildPhaseRenames(
    [{ name: "a", skill: "s1" }, { name: "b", skill: "s2" }],
    [{ name: "a", skill: "s1" }],
  );
  assert(removal.ambiguous.includes("b"), "removal without replacement is ambiguous");
}

// --- 3c rebuildRemainingPhases: anchor, remap, tail, annotations, phantoms ---
{
  const ok = rebuildRemainingPhases(
    { current_phase_index: 0, phase: "a", remaining: [{ name: "b", annotation: "Previously skipped" }, { name: "ghost" }] },
    [{ name: "a", skill: "s1" }, { name: "b2", skill: "s2" }, { name: "c", skill: "s3" }],
    new Map([["b", "b2"]]),
  );
  assert(ok.kind === "ok", "matching anchor rebuilds");
  if (ok.kind === "ok") {
    assert(ok.remaining.map((r) => r.name).join(",") === "b2,c", "remaining is blueprint tail in order");
    assert(ok.remaining[0].annotation === "Previously skipped", "annotation carries through rename");
    assert(ok.phantoms.includes("ghost"), "old name outside blueprint logs as phantom");
  }
  const remapped = rebuildRemainingPhases(
    { current_phase_index: 0, phase: "b", remaining: [] },
    [{ name: "a", skill: "s1" }, { name: "b", skill: "s2" }, { name: "c", skill: "s3" }],
    new Map(),
  );
  assert(remapped.kind === "ok", "name remap recovers from index mismatch");
  if (remapped.kind === "ok") {
    assert(remapped.remaining.map((r) => r.name).join(",") === "c", "remapped tail starts after resolved index");
  }
  const blocked = rebuildRemainingPhases(
    { current_phase_index: 0, phase: "zzz", remaining: [] },
    [{ name: "a", skill: "s1" }, { name: "b", skill: "s2" }],
    new Map(),
  );
  assert(blocked.kind === "block", "unresolvable index/name mismatch blocks");
  const noAnchor = rebuildRemainingPhases(
    { current_phase_index: null, phase: null, remaining: [] },
    [{ name: "a", skill: "s1" }],
    new Map(),
  );
  assert(noAnchor.kind === "manual_attention", "null anchor needs manual attention");
}

// --- 3d applyFrontmatterFields: allowlisted writes, other lines byte-identical ---
{
  const raw = ["mode: blueprint", "workspace: website", "last_updated: null", "phase: info"].join("\n");
  const out = applyFrontmatterFields(raw, { last_updated: "2026-09-18T00:00:00.000Z", framework_update_applied: "2026-09-18T00:00:00.000Z" });
  assert(out.includes("last_updated: 2026-09-18T00:00:00.000Z"), "last_updated replaced");
  assert(out.includes("framework_update_applied: 2026-09-18T00:00:00.000Z"), "framework_update_applied added");
  for (const line of ["mode: blueprint", "workspace: website", "phase: info"]) {
    assert(out.split("\n").includes(line), `untouched line byte-identical: ${line}`);
  }
  const nested = [
    "mode: blueprint",
    "phase: b",
    "phase_reset:",
    "  id: reset-1",
    "  phases_remaining:",
    "    - a",
    "    - b",
    "revision: null",
    "last_updated: null",
  ].join("\n");
  const nestedOut = applyFrontmatterFields(nested, { phase_reset: { phases_remaining: ["b2", "c"] } });
  assert(nestedOut.includes("    - b2") && nestedOut.includes("    - c"), "nested phases_remaining replaced");
  assert(!nestedOut.split("\n").includes("    - a"), "old nested entry removed");
  for (const line of ["mode: blueprint", "phase: b", "  id: reset-1", "revision: null", "last_updated: null"]) {
    assert(nestedOut.split("\n").includes(line), `nested untouched line byte-identical: ${line}`);
  }
}

// --- 3e/3f planReconciliation + applyReconciliationPlan: blockers, hashes, writes ---
{
  const mkRepo = (): { cwd: string; pre: string; post: string; workspacesRoot: string } => {
    const cwd = mkdtempSync(path.join(tmpdir(), "reconcile-plan-"));
    const git = (args: readonly string[]): string => execFileSync("git", [...args], { cwd, encoding: "utf8" }).trim();
    git(["init", "-b", "main"]);
    git(["config", "user.email", "fixture@example.com"]);
    git(["config", "user.name", "Fixture"]);
    const skillDir = path.join(cwd, ".claude", "skills", "old-skill");
    mkdirSync(skillDir, { recursive: true });
    writeFileSync(path.join(skillDir, "SKILL.md"), "# Old\n\nshared\n");
    const bpDir = path.join(cwd, ".claude", "workspaces", "pkg", "blueprints");
    mkdirSync(bpDir, { recursive: true });
    const bp = (names: Array<{ name: string; skill: string }>): string => `---\nname: bp\nphases:\n${names.map((p) => `  - name: ${p.name}\n    skill: ${p.skill}`).join("\n")}\n---\n\n# Bp\n`;
    writeFileSync(path.join(bpDir, "bp.md"), bp([{ name: "a", skill: "s1" }, { name: "b", skill: "s2" }]));
    git(["add", "-A"]);
    git(["commit", "-m", "pre"]);
    const pre = git(["rev-parse", "HEAD"]);
    execFileSync("git", ["mv", ".claude/skills/old-skill", ".claude/skills/new-skill"], { cwd });
    writeFileSync(path.join(bpDir, "bp.md"), bp([{ name: "a", skill: "s1" }, { name: "b2", skill: "s2" }]));
    git(["add", "-A"]);
    git(["commit", "-m", "post"]);
    const post = git(["rev-parse", "HEAD"]);
    const workspacesRoot = path.join(cwd, ".spec", "workspaces");
    mkdirSync(workspacesRoot, { recursive: true });
    return { cwd, pre, post, workspacesRoot };
  };
  const mkState = (fm: string, body: string): string => `---\n${fm}\n---\n${body}`;
  const baseFm = (over: string[]): string => ["mode: blueprint", "workspace: website", "blueprint: bp", "workflow_state: ready", "phase: a", "current_phase_index: 0", "active_agent: null", "blocked: false", "last_updated: null", ...over].join("\n");
  // repaired case
  {
    const { cwd, pre, post, workspacesRoot } = mkRepo();
    try {
      const wsDir = path.join(workspacesRoot, "website", "orchestrator");
      mkdirSync(wsDir, { recursive: true });
      const statePath = path.join(wsDir, "state.md");
      writeFileSync(statePath, mkState(baseFm([]), "Uses old-skill here.\n\n## Remaining Phases\n\n| Phase | Notes |\n|-------|-------|\n| b | Previously skipped |\n"));
      const before = readFileSync(statePath);
      const res = planReconciliation(cwd, pre, post, workspacesRoot);
      assert(res.blockers.length === 0, "repaired set has no blockers");
      assert(res.manualAttention.length === 0, "repaired set has no manual attention");
      assert(res.plan.length === 1 && res.plan[0].outcome === "repaired", "dormant stale plans a repair");
      assert(res.plan[0].writes !== undefined, "repair carries writes");
      const hash = res.fileHashes.get(statePath);
      assert(typeof hash === "string" && /^[0-9a-f]{64}$/.test(hash), "file hash is sha256 hex");
      assert(res.plan[0].writes?.newContent.includes("new-skill") === true, "planned write renames skill");
      assert(res.plan[0].writes?.newContent.includes("b2") === true, "planned write rebuilds remaining tail");
      applyReconciliationPlan(res.plan);
      const after = readFileSync(statePath, "utf8");
      assert(after.includes("new-skill") && !after.includes("old-skill"), "apply performs body rename");
      assert(after.includes("framework_update_applied:"), "apply stamps framework_update_applied");
      assert(!before.equals(readFileSync(statePath)), "apply changes repaired file bytes");
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }
  // live + stale -> blocker, no write
  {
    const { cwd, pre, post, workspacesRoot } = mkRepo();
    try {
      const wsDir = path.join(workspacesRoot, "livews", "orchestrator");
      mkdirSync(wsDir, { recursive: true });
      const statePath = path.join(wsDir, "state.md");
      const fm = baseFm([]).replace("workflow_state: ready", "workflow_state: phase_active").replace("workspace: website", "workspace: livews");
      writeFileSync(statePath, mkState(fm, "Uses old-skill.\n"));
      const before = readFileSync(statePath);
      const res = planReconciliation(cwd, pre, post, workspacesRoot);
      assert(res.blockers.length === 1, "live stale blocks");
      assert(res.fileHashes.has(statePath), "blocker file still hashed");
      applyReconciliationPlan(res.plan);
      assert(readFileSync(statePath).equals(before), "blocker plan writes nothing");
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }
  // unparseable -> blocker
  {
    const { cwd, pre, post, workspacesRoot } = mkRepo();
    try {
      const wsDir = path.join(workspacesRoot, "broken", "orchestrator");
      mkdirSync(wsDir, { recursive: true });
      writeFileSync(path.join(wsDir, "state.md"), "no frontmatter\n");
      const res = planReconciliation(cwd, pre, post, workspacesRoot);
      assert(res.blockers.length === 1, "unparseable state blocks");
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }
  // completed untouched even with stale ref
  {
    const { cwd, pre, post, workspacesRoot } = mkRepo();
    try {
      const wsDir = path.join(workspacesRoot, "donews", "orchestrator");
      mkdirSync(wsDir, { recursive: true });
      const statePath = path.join(wsDir, "state.md");
      const fm = baseFm([]).replace("workflow_state: ready", "workflow_state: completed").replace("workspace: website", "workspace: donews");
      writeFileSync(statePath, mkState(fm, "Uses old-skill.\n"));
      const before = readFileSync(statePath);
      const res = planReconciliation(cwd, pre, post, workspacesRoot);
      assert(res.blockers.length === 0, "completed never blocks");
      assert(res.plan[0]?.outcome === "completed" && res.plan[0]?.writes === undefined, "completed carries no write");
      applyReconciliationPlan([{ workspace: "donews", statePath, outcome: "completed", writes: { statePath, newContent: "MUST NOT WRITE" } }]);
      assert(readFileSync(statePath).equals(before), "completed never opened for writing");
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }
  // reset block that would empty -> blocker
  {
    const { cwd, pre, post, workspacesRoot } = mkRepo();
    try {
      const wsDir = path.join(workspacesRoot, "resetws", "orchestrator");
      mkdirSync(wsDir, { recursive: true });
      const statePath = path.join(wsDir, "state.md");
      const fm = baseFm(["phase_reset:", "  id: r1", "  phases_remaining:", "    - ghost-only"]).replace("workspace: website", "workspace: resetws");
      writeFileSync(statePath, mkState(fm, "Uses old-skill.\n"));
      const res = planReconciliation(cwd, pre, post, workspacesRoot);
      assert(res.blockers.length === 1, "emptying reset block blocks");
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }
}

// --- 3g finalizeReconcileLog: exclusive create under admin-factory-update ---
{
  const tmp = mkdtempSync(path.join(tmpdir(), "reconcile-finalize-"));
  const prev = process.env[TEST_SPEC_ROOT_ENV];
  process.env[TEST_SPEC_ROOT_ENV] = tmp;
  try {
    const pre = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
    const post = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
    const handoff = { $schema: "handoff-v1", inputs: { pre_merge_sha: pre, post_merge_sha: post, workspaces_root: "/.spec/workspaces/" }, outputs: { log_path: "/x" } } as never;
    const buckets = { repaired: [], hard_block: [], manual_attention: [], clean: [], completed: [] };
    const writePath = finalizeReconcileLog({ handoff, buckets, date: "2026-09-18", migration: { moves: [], blocked: [] }, appliedMutations: ["repaired website"] });
    assert(writePath.includes(path.join("administration", "logs", "admin-factory-update")), "log roots at admin-factory-update");
    assert(path.basename(writePath).includes("-reconcile-"), "log basename carries -reconcile-");
    assert(existsSync(writePath), "finalize creates the log");
    assert(readFileSync(writePath, "utf8").includes("skill: admin-factory-update"), "log frontmatter names new skill");
    let threw = false;
    try {
      finalizeReconcileLog({ handoff, buckets, date: "2026-09-18", migration: { moves: [], blocked: [] }, appliedMutations: ["repaired website"] });
    } catch (error) {
      threw = error instanceof Error && error.message.includes("HALT: LOG_ALREADY_EXISTS");
    }
    assert(threw, "second finalize on same range halts exclusive");
  } finally {
    if (prev === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
    else process.env[TEST_SPEC_ROOT_ENV] = prev;
    rmSync(tmp, { recursive: true, force: true });
  }
}

console.log(`admin-factory-update reconcile fixtures: ${passed} assertions passed`);

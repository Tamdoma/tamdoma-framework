#!/usr/bin/env bun

// Deterministic, set-aware reconciliation core for admin-factory-update.
//
// Boundary: this core owns the safety-critical deterministic operations that run
// automatically over the whole workspace set — typed liveness classification,
// stale-reference detection, and allowlisted repair (body renames +
// remaining-phases table; frontmatter writes limited to last_updated,
// framework_update_applied, phase_reset.phases_remaining,
// revision.phases_remaining). Rename pairing and phase renames are derived
// deterministically from the merge diff and blueprint arrays; anything not an
// unambiguous 1:1 is routed to MANUAL ATTENTION rather than guessed here.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { resolveRepoPathField, rootSpecPath } from "../../../hooks/infrastructure/paths";
import { PREFIX_TO_CATEGORY } from "../../../hooks/infrastructure/skill-registry";

// --- Types -----------------------------------------------------------------

export type BlockingField = { field: "active_agent" | "workflow_state"; value: string };
export type LivenessResult =
  | { kind: "live"; blocked_by: BlockingField }
  | { kind: "dormant" }
  | { kind: "completed" };

export type WorkspaceStateFrontmatter = {
  workflow_state?: string | null;
  phase?: string | null;
  current_phase_index?: number | null;
  active_agent?: string | null;
  blueprint?: string | null;
  workspace?: string | null;
  mode?: string | null;
  last_updated?: string | null;
  framework_update_applied?: string | null;
  phase_reset?: { id?: string; phases_remaining?: string[] } | null;
  revision?: { id?: string; phases_remaining?: string[] } | null;
};

export type PhaseDef = { name: string; skill: string };
export type RemainingPhase = { name: string; annotation?: string };
export type RebuildState = {
  current_phase_index: number | null;
  phase: string | null;
  remaining: RemainingPhase[];
};
export type RebuildResult =
  | { kind: "ok"; remaining: RemainingPhase[]; phantoms: string[] }
  | { kind: "manual_attention"; reason: string }
  | { kind: "block"; reason: string };
export type PhaseRenameResult = {
  renames: Map<string, string>;
  ambiguous: string[];
};
export type FrontmatterFieldUpdates = {
  last_updated?: string;
  framework_update_applied?: string;
  phase_reset?: { phases_remaining: string[] };
  revision?: { phases_remaining: string[] };
};
export type ReconcilePlan = {
  workspace: string;
  statePath: string;
  outcome: "repaired" | "clean" | "completed" | "manual_attention";
  writes?: { statePath: string; newContent: string };
  renames?: Array<{ old: string; new: string }>;
  phantoms?: string[];
};
export type ReconcileBlocker = {
  workspace: string;
  statePath: string;
  kind: "live_stale" | "unparseable" | "index_mismatch" | "invariant";
  reason: string;
};
export type ReconcileManualAttention = {
  workspace: string;
  statePath: string;
  reason: string;
  ambiguous: string[];
};
export type PlanReconciliationResult = {
  plan: ReconcilePlan[];
  blockers: ReconcileBlocker[];
  manualAttention: ReconcileManualAttention[];
  fileHashes: Map<string, string>;
};

export type RenameMap = {
  deterministic: Map<string, string>;
  ambiguous: Set<string>;
  removed: Set<string>;
};

export type WorkspaceOutcome =
  | { kind: "clean"; workspace: string }
  | { kind: "completed"; workspace: string }
  | {
      kind: "repaired";
      workspace: string;
      renames: Array<{ old: string; new: string }>;
      new_content: string;
    }
  | { kind: "hard_block"; workspace: string; stale: string[]; blocked_by: BlockingField; instruction: string }
  | { kind: "manual_attention"; workspace: string; ambiguous: string[] };

export type ReconcileBuckets = {
  repaired: WorkspaceOutcome[];
  hard_block: WorkspaceOutcome[];
  manual_attention: WorkspaceOutcome[];
  clean: WorkspaceOutcome[];
  completed: WorkspaceOutcome[];
};

export type ReindexResult =
  | { kind: "ok"; new_index: number; remaining: string[] }
  | { kind: "manual_attention"; reason: string };

export type LegacyMigrationPlan = {
  moves: Array<{ basename: string }>;
  blocked: Array<{ basename: string; reason: string }>;
};

// --- Errors ----------------------------------------------------------------

export class UnparseableStateError extends Error {
  constructor(
    readonly statePath: string,
    readonly detail: string,
  ) {
    super(`UNPARSEABLE_STATE: ${statePath}: ${detail}`);
    this.name = "UnparseableStateError";
  }
}

// --- Frontmatter parsing ---------------------------------------------------

const LIVE_WORKFLOW_STATES: ReadonlySet<string> = new Set([
  "phase_active",
  "phase_review",
  "blocked",
]);

export const splitFrontmatter = (
  content: string,
  statePath: string,
): { frontmatterRaw: string; body: string } => {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(content);
  if (match === null) {
    throw new UnparseableStateError(statePath, "no YAML frontmatter block");
  }
  return { frontmatterRaw: match[1], body: content.slice(match[0].length) };
};

export const parseStateFrontmatter = (
  content: string,
  statePath: string,
): WorkspaceStateFrontmatter => {
  const { frontmatterRaw } = splitFrontmatter(content, statePath);
  let parsed: unknown;
  try {
    parsed = yaml.load(frontmatterRaw);
  } catch (error) {
    throw new UnparseableStateError(
      statePath,
      `YAML parse error: ${(error as Error).message}`,
    );
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new UnparseableStateError(statePath, "frontmatter is not a mapping");
  }
  return parsed as WorkspaceStateFrontmatter;
};

// --- Liveness classification ----------------------------------------------

export const classifyLiveness = (state: WorkspaceStateFrontmatter): LivenessResult => {
  const workflowState = state.workflow_state;
  if (workflowState === "completed") return { kind: "completed" };
  if (state.active_agent != null && String(state.active_agent) !== "null") {
    return { kind: "live", blocked_by: { field: "active_agent", value: String(state.active_agent) } };
  }
  if (typeof workflowState === "string" && LIVE_WORKFLOW_STATES.has(workflowState)) {
    return { kind: "live", blocked_by: { field: "workflow_state", value: workflowState } };
  }
  return { kind: "dormant" };
};

// --- Stale-reference detection & allowlisted repair ------------------------

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const tokenRegex = (name: string): RegExp =>
  new RegExp(`(?<![\\w-])${escapeRegex(name)}(?![\\w-])`, "g");

const isReferenced = (text: string, name: string): boolean =>
  tokenRegex(name).test(text);

export const findStaleSkillReferences = (
  body: string,
  renameMap: RenameMap,
): { deterministic: string[]; ambiguous: string[] } => {
  const deterministic: string[] = [];
  for (const oldName of renameMap.deterministic.keys()) {
    if (isReferenced(body, oldName)) deterministic.push(oldName);
  }
  const ambiguous: string[] = [];
  for (const oldName of [...renameMap.ambiguous, ...renameMap.removed]) {
    if (isReferenced(body, oldName)) ambiguous.push(oldName);
  }
  return { deterministic, ambiguous };
};

// Repair is body-only: the protected frontmatter (phase, current_phase_index,
// deliverables/resume/checkpoint state, active_agent) is preserved verbatim.
export const applyDeterministicRenames = (
  body: string,
  deterministic: ReadonlyMap<string, string>,
): string => {
  let out = body;
  for (const [oldName, newName] of deterministic) {
    out = out.replace(tokenRegex(oldName), newName);
  }
  return out;
};

// --- Phase re-indexing & phantom detection ---------------------------------

export const reindexPhase = (
  newPhaseNames: readonly string[],
  currentPhaseName: string | null,
): ReindexResult => {
  if (currentPhaseName === null) {
    return { kind: "manual_attention", reason: "state has no current phase name to anchor re-indexing" };
  }
  const newIndex = newPhaseNames.indexOf(currentPhaseName);
  if (newIndex < 0) {
    return {
      kind: "manual_attention",
      reason: `current phase "${currentPhaseName}" is absent from the updated blueprint`,
    };
  }
  return { kind: "ok", new_index: newIndex, remaining: newPhaseNames.slice(newIndex + 1) };
};

export const phantomPhases = (
  stateRemaining: readonly string[],
  newPhaseNames: readonly string[],
): string[] => stateRemaining.filter((name) => !newPhaseNames.includes(name));

// --- Per-workspace reconciliation ------------------------------------------

export type WorkspaceInput = {
  workspace: string;
  statePath: string;
  content: string;
};

const hardBlockInstruction = (blockedBy: BlockingField): string =>
  `Live workspace carries stale framework-contract references after a structural merge: ` +
  `${blockedBy.field} = ${blockedBy.value} marks it live under classifyLiveness ` +
  `(active_agent set, or workflow_state in {phase_active, phase_review, blocked}). ` +
  `Resolve the active phase (park or complete it), then re-run admin-factory-update; ` +
  `reconciliation will not mutate a live workspace.`;

export const reconcileWorkspace = (
  input: WorkspaceInput,
  renameMap: RenameMap,
): WorkspaceOutcome => {
  const state = parseStateFrontmatter(input.content, input.statePath);
  const liveness = classifyLiveness(state);
  if (liveness.kind === "completed") {
    return { kind: "completed", workspace: input.workspace };
  }

  const { frontmatterRaw, body } = splitFrontmatter(input.content, input.statePath);
  const stale = findStaleSkillReferences(body, renameMap);
  if (stale.deterministic.length === 0 && stale.ambiguous.length === 0) {
    return { kind: "clean", workspace: input.workspace };
  }

  if (liveness.kind === "live") {
    const blockedBy = liveness.blocked_by;
    return {
      kind: "hard_block",
      workspace: input.workspace,
      stale: [...stale.deterministic, ...stale.ambiguous],
      blocked_by: blockedBy,
      instruction: hardBlockInstruction(blockedBy),
    };
  }

  // dormant
  if (stale.ambiguous.length > 0) {
    return { kind: "manual_attention", workspace: input.workspace, ambiguous: stale.ambiguous };
  }
  const repairedBody = applyDeterministicRenames(body, renameMap.deterministic);
  return {
    kind: "repaired",
    workspace: input.workspace,
    renames: stale.deterministic.map((oldName) => ({
      old: oldName,
      new: renameMap.deterministic.get(oldName) as string,
    })),
    new_content: `---\n${frontmatterRaw}\n---\n${repairedBody}`,
  };
};

export const reconcileSet = (
  workspaces: readonly WorkspaceInput[],
  renameMap: RenameMap,
): ReconcileBuckets => {
  const buckets: ReconcileBuckets = {
    repaired: [],
    hard_block: [],
    manual_attention: [],
    clean: [],
    completed: [],
  };
  for (const workspace of workspaces) {
    // An unparseable state throws and HALTs the whole run — never silently
    // classified, never bucketed as live.
    const outcome = reconcileWorkspace(workspace, renameMap);
    buckets[outcome.kind].push(outcome);
  }
  return buckets;
};

// --- CLI wrapper -----------------------------------------------------------

export type ReconcileHandoff = {
  $schema: "handoff-v1";
  inputs: {
    pre_merge_sha: string;
    post_merge_sha: string;
    workspaces_root: string;
    skill_renames?: Array<{ old: string; new: string }>;
    ambiguous_renames?: string[];
    removed_skills?: string[];
    root_workspace?: string | null;
    dry_run?: boolean;
  };
  outputs: { log_path: string };
};

export const resolveHandoffPaths = (
  handoff: ReconcileHandoff,
): { workspacesRoot: string; logPath: string } => ({
  workspacesRoot: resolveRepoPathField(handoff.inputs.workspaces_root),
  logPath: resolveRepoPathField(handoff.outputs.log_path),
});

const RECONCILE_SKILL = "admin-factory-update";
const SHA_ENDPOINT = /^[0-9a-fA-F]{12,40}$/;

export const assertShaEndpoints = (
  preSha: string,
  postSha: string,
): { preSha: string; postSha: string } => {
  for (const [field, value] of [["pre_merge_sha", preSha], ["post_merge_sha", postSha]] as const) {
    if (!SHA_ENDPOINT.test(value)) {
      throw new Error(`HALT: INVALID_INPUT: ${field} must be 12-40 hexadecimal characters: ${value}`);
    }
  }
  return { preSha: preSha.toLowerCase(), postSha: postSha.toLowerCase() };
};

const rangeKey = (preSha: string, postSha: string): string =>
  `${preSha.slice(0, 12)}-${postSha.slice(0, 12)}`;

const NO_MUTATIONS_SUFFIX = "-no-mutations";

export const reconcileLogBasename = (input: {
  date: string;
  preSha: string;
  postSha: string;
  dryRun: boolean;
  noMutations: boolean;
}): string =>
  `${input.date}-reconcile-${rangeKey(input.preSha, input.postSha)}${input.dryRun ? "-rehearsal" : ""}${input.noMutations ? NO_MUTATIONS_SUFFIX : ""}.md`;

export const extractLogDate = (declaredBasename: string): string => {
  const match = /^(\d{4}-\d{2}-\d{2})-/.exec(declaredBasename);
  if (match === null) {
    throw new Error(`HALT: LOG_DESTINATION_MISMATCH: log basename lacks YYYY-MM-DD prefix: ${declaredBasename}`);
  }
  return match[1];
};

export const expectedLogPath = (input: {
  date: string;
  preSha: string;
  postSha: string;
  dryRun: boolean;
  noMutations: boolean;
}): string => {
  const prefix = RECONCILE_SKILL.split("-", 1)[0];
  return rootSpecPath(
    PREFIX_TO_CATEGORY[prefix],
    "logs",
    RECONCILE_SKILL,
    reconcileLogBasename(input),
  );
};

export const assertDeclaredLogPath = (declared: string, expected: string): void => {
  if (declared !== expected) {
    throw new Error(`HALT: LOG_DESTINATION_MISMATCH: declared ${declared}; expected ${expected}`);
  }
};

const logIdentity = (basename: string): string | null => {
  const match = /^\d{4}-\d{2}-\d{2}-(.+)$/.exec(basename);
  return match === null ? null : match[1];
};

export const findRangeCollision = (
  existingBasenames: readonly string[],
  candidateBasename: string,
): string | null => {
  const candidateIdentity = logIdentity(candidateBasename);
  return existingBasenames.find((basename) => logIdentity(basename) === candidateIdentity) ?? null;
};

export const logAlreadyExistsHalt = (input: {
  existingPath: string;
  preSha: string;
  postSha: string;
  appliedMutations: readonly string[];
}): Error => new Error(
  `HALT: LOG_ALREADY_EXISTS: ${input.existingPath}; merge range ${input.preSha}..${input.postSha}; attempted write refused` +
    (input.appliedMutations.length === 0 ? "" : `; mutations already applied: ${input.appliedMutations.join(", ")}`),
);

export const planLegacyMigration = (
  legacyBasenames: readonly string[],
  canonicalBasenames: readonly string[],
): LegacyMigrationPlan => {
  const canonical = new Set(canonicalBasenames);
  const migratable = legacyBasenames.filter(
    (basename) => !(logIdentity(basename)?.endsWith(`${NO_MUTATIONS_SUFFIX}.md`) ?? false),
  );
  return migratable.reduce<LegacyMigrationPlan>(
    (plan, basename) => canonical.has(basename)
      ? { ...plan, blocked: [...plan.blocked, { basename, reason: "destination already exists" }] }
      : { ...plan, moves: [...plan.moves, { basename }] },
    { moves: [], blocked: [] },
  );
};

const skillNameFromDiffPath = (diffPath: string): string | null => {
  const match = /^\.claude\/skills\/([^/]+)\/SKILL\.md$/.exec(diffPath.replace(/\\/g, "/"));
  return match === null ? match : match[1];
};

const deletedSkillsFromDiff = (cwd: string, pre: string, post: string): string[] => {
  const stdout = execFileSync(
    "git",
    ["diff", "--name-status", pre, post, "--", ".claude/skills/"],
    { cwd, encoding: "utf8" },
  );
  const deleted: string[] = [];
  for (const line of stdout.split("\n")) {
    const [status, diffPath] = line.split("\t");
    if (status === "D" && diffPath !== undefined) {
      const name = skillNameFromDiffPath(diffPath);
      if (name !== null) deleted.push(name);
    }
  }
  return deleted;
};

const skillDirFromDiffPath = (diffPath: string): string | null => {
  const match = /^\.claude\/skills\/([^/]+)(?:\/|$)/.exec(diffPath.replace(/\\/g, "/"));
  return match === null ? null : match[1];
};

export const buildRenameMapFromDiff = (
  cwd: string,
  preRef: string,
  postRef: string,
): RenameMap => {
  const stdout = execFileSync(
    "git",
    ["diff", "-M", "--name-status", preRef, postRef, "--", ".claude/skills/"],
    { cwd, encoding: "utf8" },
  );
  const renamePairs: Array<{ old: string; new: string }> = [];
  const deletedCandidates: string[] = [];
  const otherRefs: string[] = [];
  for (const line of stdout.split("\n")) {
    if (line.trim().length === 0) continue;
    const parts = line.split("\t");
    const status = parts[0] ?? "";
    if (status.startsWith("R")) {
      const oldPath = parts[1];
      const newPath = parts[2];
      if (oldPath === undefined || newPath === undefined) continue;
      const oldName = skillNameFromDiffPath(oldPath);
      const newName = skillNameFromDiffPath(newPath);
      if (oldName !== null && newName !== null && oldName !== newName) {
        renamePairs.push({ old: oldName, new: newName });
      } else {
        const oldDir = skillDirFromDiffPath(oldPath);
        const newDir = skillDirFromDiffPath(newPath);
        if (oldDir !== null) otherRefs.push(oldDir);
        if (newDir !== null) otherRefs.push(newDir);
      }
    } else if (status === "D") {
      const diffPath = parts[1];
      if (diffPath === undefined) continue;
      const name = skillNameFromDiffPath(diffPath);
      if (name !== null) deletedCandidates.push(name);
    } else {
      const diffPath = parts[1];
      if (diffPath === undefined) continue;
      const dir = skillDirFromDiffPath(diffPath);
      if (dir !== null) otherRefs.push(dir);
    }
  }
  const oldCounts = new Map<string, number>();
  const newCounts = new Map<string, number>();
  for (const pair of renamePairs) {
    oldCounts.set(pair.old, (oldCounts.get(pair.old) ?? 0) + 1);
    newCounts.set(pair.new, (newCounts.get(pair.new) ?? 0) + 1);
  }
  const deterministic = new Map<string, string>();
  const ambiguous = new Set<string>();
  for (const pair of renamePairs) {
    if (oldCounts.get(pair.old) === 1 && newCounts.get(pair.new) === 1) {
      if (!deterministic.has(pair.old) && !ambiguous.has(pair.old)) {
        deterministic.set(pair.old, pair.new);
      }
    } else {
      ambiguous.add(pair.old);
    }
  }
  const removed = new Set<string>();
  for (const name of deletedCandidates) {
    if (!deterministic.has(name) && !ambiguous.has(name)) {
      removed.add(name);
    }
  }
  const otherSet = new Set(otherRefs);
  for (const name of [...removed]) {
    if (otherSet.has(name)) {
      removed.delete(name);
      ambiguous.add(name);
    }
  }
  return { deterministic, ambiguous, removed };
};

const buildRenameMap = (
  cwd: string,
  handoff: ReconcileHandoff,
  pre: string,
  post: string,
): RenameMap => {
  const deterministic = new Map<string, string>();
  for (const pair of handoff.inputs.skill_renames ?? []) {
    deterministic.set(pair.old, pair.new);
  }
  const ambiguous = new Set<string>(handoff.inputs.ambiguous_renames ?? []);
  const removed = new Set<string>(handoff.inputs.removed_skills ?? []);
  const diffMap = buildRenameMapFromDiff(cwd, pre, post);
  for (const [oldName, newName] of diffMap.deterministic) {
    if (!deterministic.has(oldName) && !ambiguous.has(oldName) && !removed.has(oldName)) {
      deterministic.set(oldName, newName);
    }
  }
  for (const name of diffMap.ambiguous) {
    if (!deterministic.has(name)) {
      ambiguous.add(name);
    }
  }
  // Cross-check git for deleted skills the model did not explicitly pair, so a
  // phantom reference is never missed.
  for (const deletedName of deletedSkillsFromDiff(cwd, pre, post)) {
    if (!deterministic.has(deletedName) && !ambiguous.has(deletedName)) {
      removed.add(deletedName);
    }
  }
  for (const name of diffMap.removed) {
    if (!deterministic.has(name) && !ambiguous.has(name)) {
      removed.add(name);
    }
  }
  return { deterministic, ambiguous, removed };
};

export const enumerateWorkspaceStates = (
  workspacesRoot: string,
): Array<{ workspace: string; statePath: string }> => {
  if (!existsSync(workspacesRoot) || !statSync(workspacesRoot).isDirectory()) {
    throw new Error(`HALT: INVALID_INPUT: workspaces_root is not a directory: ${workspacesRoot}`);
  }
  const entries: Array<{ workspace: string; statePath: string }> = [];
  for (const name of readdirSync(workspacesRoot)) {
    const statePath = path.join(workspacesRoot, name, "orchestrator", "state.md");
    if (existsSync(statePath)) entries.push({ workspace: name, statePath });
  }
  return entries;
};

const renderMigrationSections = (
  dryRun: boolean,
  migration: LegacyMigrationPlan,
): string[] => [
  "",
  `## ${dryRun ? "Would Migrate" : "Migrated"} Legacy Logs (${migration.moves.length})`,
  ...migration.moves.map((move) =>
    `- /.spec/admin/logs/${RECONCILE_SKILL}/${move.basename} -> /.spec/${PREFIX_TO_CATEGORY.admin}/logs/${RECONCILE_SKILL}/${move.basename}`
  ),
  "",
  `## Unmigrated Legacy Logs (${migration.blocked.length})`,
  ...migration.blocked.map((blocked) =>
    `- source: /.spec/admin/logs/${RECONCILE_SKILL}/${blocked.basename}; destination: /.spec/${PREFIX_TO_CATEGORY.admin}/logs/${RECONCILE_SKILL}/${blocked.basename}; reason: ${blocked.reason}`
  ),
];

const logFrontmatter = (date: string, dryRun: boolean): string[] => dryRun
  ? ["---", `created: ${date}`, `skill: ${RECONCILE_SKILL}`, "mode: dry-run", "status: rehearsal", "---"]
  : ["---", `created: ${date}`, `skill: ${RECONCILE_SKILL}`, "mode: live", "status: complete", "---"];

const repairHeading = (dryRun: boolean, count: number): string => dryRun
  ? `## Would Repair (${count})`
  : `## Repaired (${count})`;

export const renderLog = (input: {
  handoff: ReconcileHandoff;
  buckets: ReconcileBuckets;
  date: string;
  dryRun: boolean;
  migration: LegacyMigrationPlan;
}): string => {
  const { handoff, buckets, date, dryRun, migration } = input;
  const lines: string[] = [
    ...logFrontmatter(date, dryRun),
    "",
    "# Framework Reconciliation Log",
    "",
    `Merge range: ${handoff.inputs.pre_merge_sha}..${handoff.inputs.post_merge_sha}`,
    "",
    repairHeading(dryRun, buckets.repaired.length),
  ];
  for (const outcome of buckets.repaired) {
    if (outcome.kind !== "repaired") continue;
    const renames = outcome.renames.map((r) => `${r.old} -> ${r.new}`).join(", ");
    lines.push(`- ${outcome.workspace}: ${renames}`);
  }
  lines.push("", `## Hard Block (${buckets.hard_block.length})`);
  for (const outcome of buckets.hard_block) {
    if (outcome.kind !== "hard_block") continue;
    lines.push(`- ${outcome.workspace}: stale ${outcome.stale.join(", ")} — blocked by ${outcome.blocked_by.field}=${outcome.blocked_by.value} — ${outcome.instruction}`);
  }
  lines.push("", `## Manual Attention (${buckets.manual_attention.length})`);
  for (const outcome of buckets.manual_attention) {
    if (outcome.kind !== "manual_attention") continue;
    lines.push(`- ${outcome.workspace}: ambiguous ${outcome.ambiguous.join(", ")}`);
  }
  lines.push(...renderMigrationSections(dryRun, migration));
  lines.push(
    "",
    `## Untouched`,
    `- completed: ${buckets.completed.map((o) => o.workspace).join(", ") || "none"}`,
    `- clean: ${buckets.clean.map((o) => o.workspace).join(", ") || "none"}`,
    "",
  );
  return lines.join("\n");
};

type LogPreflight = {
  normalizedShas: { preSha: string; postSha: string };
  dryRun: boolean;
  date: string;
  canonicalDir: string;
  legacyDir: string;
  migration: LegacyMigrationPlan;
};

const readMarkdownBasenames = (directory: string): string[] => existsSync(directory)
  ? readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => entry.name)
  : [];

const assertNoRangeCollision = (input: {
  basenames: readonly string[];
  candidateBasename: string;
  directory: string;
  normalizedShas: { preSha: string; postSha: string };
}): void => {
  const collision = findRangeCollision(input.basenames, input.candidateBasename);
  if (collision !== null) {
    throw logAlreadyExistsHalt({
      existingPath: path.join(input.directory, collision),
      ...input.normalizedShas,
      appliedMutations: [],
    });
  }
};

const prepareLogPreflight = (handoff: ReconcileHandoff, logPath: string): LogPreflight => {
  const normalizedShas = assertShaEndpoints(handoff.inputs.pre_merge_sha, handoff.inputs.post_merge_sha);
  const dryRun = handoff.inputs.dry_run === true;
  const date = extractLogDate(path.basename(logPath));
  const expectedPath = expectedLogPath({ date, ...normalizedShas, dryRun, noMutations: false });
  assertDeclaredLogPath(logPath, expectedPath);
  const canonicalDir = path.dirname(expectedPath);
  const legacyDir = rootSpecPath("admin", "logs", RECONCILE_SKILL);
  const canonicalBasenames = readMarkdownBasenames(canonicalDir);
  const legacyBasenames = readMarkdownBasenames(legacyDir);
  const candidateBasename = path.basename(expectedPath);
  assertNoRangeCollision({ basenames: canonicalBasenames, candidateBasename, directory: canonicalDir, normalizedShas });
  assertNoRangeCollision({ basenames: legacyBasenames, candidateBasename, directory: legacyDir, normalizedShas });
  return {
    normalizedShas,
    dryRun,
    date,
    canonicalDir,
    legacyDir,
    migration: planLegacyMigration(legacyBasenames, canonicalBasenames),
  };
};

export const buildPhaseRenames = (
  oldPhases: readonly PhaseDef[],
  newPhases: readonly PhaseDef[],
): PhaseRenameResult => {
  const newNames = new Set(newPhases.map((p) => p.name));
  const oldNames = new Set(oldPhases.map((p) => p.name));
  const candidates: Array<{ old: string; new: string }> = [];
  const ambiguous: string[] = [];
  for (let i = 0; i < oldPhases.length; i++) {
    const old = oldPhases[i];
    if (newNames.has(old.name)) continue;
    const slot = newPhases[i];
    if (slot !== undefined && !oldNames.has(slot.name) && slot.skill === old.skill) {
      candidates.push({ old: old.name, new: slot.name });
    } else {
      ambiguous.push(old.name);
    }
  }
  const newCounts = new Map<string, number>();
  for (const c of candidates) {
    newCounts.set(c.new, (newCounts.get(c.new) ?? 0) + 1);
  }
  const renames = new Map<string, string>();
  for (const c of candidates) {
    if (newCounts.get(c.new) === 1) {
      renames.set(c.old, c.new);
    } else {
      ambiguous.push(c.old);
    }
  }
  return { renames, ambiguous };
};

export const rebuildRemainingPhases = (
  state: RebuildState,
  blueprintPhases: readonly PhaseDef[],
  phaseRenames: ReadonlyMap<string, string>,
): RebuildResult => {
  const blueprintNames = blueprintPhases.map((p) => p.name);
  const index = state.current_phase_index;
  const phaseName = state.phase;
  let resolvedIndex: number | null = null;
  if (index !== null && Number.isInteger(index) && index >= 0 && index < blueprintNames.length) {
    if (phaseName === null || blueprintNames[index] === phaseName) {
      resolvedIndex = index;
    }
  }
  if (resolvedIndex === null && phaseName !== null) {
    const remapped = blueprintNames.indexOf(phaseName);
    if (remapped >= 0) resolvedIndex = remapped;
  }
  if (resolvedIndex === null) {
    if (index === null && phaseName === null) {
      return { kind: "manual_attention", reason: "state has no current_phase_index or phase to anchor remaining-phases rebuild" };
    }
    return { kind: "block", reason: `phase index/name mismatch cannot be resolved (index=${String(index)}, phase=${String(phaseName)})` };
  }
  const tail = blueprintNames.slice(resolvedIndex + 1);
  const annotationByRenamed = new Map<string, string>();
  for (const entry of state.remaining) {
    if (entry.annotation !== undefined && entry.annotation.length > 0) {
      const renamed = phaseRenames.get(entry.name) ?? entry.name;
      if (!annotationByRenamed.has(renamed)) annotationByRenamed.set(renamed, entry.annotation);
    }
  }
  const remaining: RemainingPhase[] = tail.map((name) => {
    const annotation = annotationByRenamed.get(name);
    return annotation === undefined ? { name } : { name, annotation };
  });
  const blueprintSet = new Set(blueprintNames);
  const phantoms: string[] = [];
  for (const entry of state.remaining) {
    const renamed = phaseRenames.get(entry.name) ?? entry.name;
    if (!blueprintSet.has(renamed) && !phantoms.includes(renamed)) phantoms.push(renamed);
  }
  return { kind: "ok", remaining, phantoms };
};

export const applyFrontmatterFields = (
  frontmatterRaw: string,
  fields: FrontmatterFieldUpdates,
): string => {
  const lines = frontmatterRaw.split("\n");
  const replaceTopLevel = (field: string, value: string): void => {
    const idx = lines.findIndex((line) => new RegExp(`^${field}:\\s*.*$`).test(line.replace(/\r$/, "")));
    const newLine = `${field}: ${value}`;
    if (idx >= 0) lines[idx] = newLine;
    else lines.push(newLine);
  };
  if (fields.last_updated !== undefined) replaceTopLevel("last_updated", fields.last_updated);
  if (fields.framework_update_applied !== undefined) replaceTopLevel("framework_update_applied", fields.framework_update_applied);
  const replaceNestedList = (block: string, newItems: string[]): void => {
    const blockIdx = lines.findIndex((line) => new RegExp(`^${block}:\\s*(.*)$`).test(line.replace(/\r$/, "")));
    if (blockIdx < 0) throw new Error(`HALT: INVALID_STATE: ${block} block missing for phases_remaining update`);
    const blockLine = lines[blockIdx].replace(/\r$/, "");
    const inlineValue = new RegExp(`^${block}:\\s*(.*)$`).exec(blockLine)?.[1]?.trim() ?? "";
    if (inlineValue === "null") throw new Error(`HALT: INVALID_STATE: ${block} is null for phases_remaining update`);
    if (inlineValue !== "" && !inlineValue.startsWith("#")) throw new Error(`HALT: INVALID_STATE: ${block} is not a mapping for phases_remaining update`);
    let listKeyIdx = -1;
    let listKeyIndent = "";
    for (let i = blockIdx + 1; i < lines.length; i++) {
      const raw = lines[i].replace(/\r$/, "");
      if (/^[^\s#]/.test(raw)) break;
      const m = /^(\s*)phases_remaining:\s*(.*)$/.exec(raw);
      if (m !== null) {
        listKeyIdx = i;
        listKeyIndent = m[1];
        break;
      }
    }
    if (listKeyIdx < 0) throw new Error(`HALT: INVALID_STATE: ${block}.phases_remaining missing`);
    const listKeyLine = lines[listKeyIdx].replace(/\r$/, "");
    const listInline = /^(\s*)phases_remaining:\s*(.*)$/.exec(listKeyLine)?.[2]?.trim() ?? "";
    let itemsStart = listKeyIdx + 1;
    let itemsEnd = itemsStart;
    let itemIndent = `${listKeyIndent}  `;
    for (let i = itemsStart; i < lines.length; i++) {
      const raw = lines[i].replace(/\r$/, "");
      if (/^[^\s#]/.test(raw)) break;
      const itemMatch = new RegExp(`^(${listKeyIndent}\\s+)-\\s+.*$`).exec(raw);
      if (itemMatch !== null) {
        if (i === itemsStart) itemIndent = itemMatch[1];
        itemsEnd = i + 1;
        continue;
      }
      const sameIndentKey = new RegExp(`^${listKeyIndent}[^\\s]`).test(raw);
      if (sameIndentKey) break;
      break;
    }
    const newListLines = newItems.map((name) => `${itemIndent}- ${name}`);
    if (listInline !== "" && !listInline.startsWith("#")) {
      lines[listKeyIdx] = `${listKeyIndent}phases_remaining:`;
      lines.splice(itemsStart, itemsEnd - itemsStart, ...newListLines);
    } else {
      lines.splice(itemsStart, itemsEnd - itemsStart, ...newListLines);
    }
  };
  if (fields.phase_reset !== undefined) replaceNestedList("phase_reset", fields.phase_reset.phases_remaining);
  if (fields.revision !== undefined) replaceNestedList("revision", fields.revision.phases_remaining);
  return lines.join("\n");
};

const sha256Hex = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

const parseBlueprintPhases = (content: string, blueprintPath: string): PhaseDef[] => {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(content);
  if (match === null) throw new Error(`HALT: INVALID_BLUEPRINT: ${blueprintPath}: no YAML frontmatter block`);
  let parsed: unknown;
  try {
    parsed = yaml.load(match[1]);
  } catch (error) {
    throw new Error(`HALT: INVALID_BLUEPRINT: ${blueprintPath}: YAML parse error: ${(error as Error).message}`);
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`HALT: INVALID_BLUEPRINT: ${blueprintPath}: frontmatter is not a mapping`);
  }
  const phases = (parsed as { phases?: unknown }).phases;
  if (!Array.isArray(phases)) throw new Error(`HALT: INVALID_BLUEPRINT: ${blueprintPath}: phases is not an array`);
  return phases.map((entry, idx): PhaseDef => {
    if (entry === null || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`HALT: INVALID_BLUEPRINT: ${blueprintPath}: phases[${idx}] is not a mapping`);
    }
    const rec = entry as { name?: unknown; skill?: unknown };
    if (typeof rec.name !== "string" || typeof rec.skill !== "string") {
      throw new Error(`HALT: INVALID_BLUEPRINT: ${blueprintPath}: phases[${idx}] lacks string name/skill`);
    }
    return { name: rec.name, skill: rec.skill };
  });
};

const findBlueprintFile = (cwd: string, blueprintName: string): string | null => {
  const workspacesDir = path.join(cwd, ".claude", "workspaces");
  if (!existsSync(workspacesDir) || !statSync(workspacesDir).isDirectory()) return null;
  for (const pkg of readdirSync(workspacesDir)) {
    const candidate = path.join(workspacesDir, pkg, "blueprints", `${blueprintName}.md`);
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
};

const readBlueprintAtRef = (cwd: string, ref: string, blueprintRelPath: string): string | null => {
  try {
    return execFileSync("git", ["show", `${ref}:${blueprintRelPath}`], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch {
    return null;
  }
};

const parseRemainingFromBody = (body: string): RemainingPhase[] => {
  const lines = body.split("\n");
  const headingIdx = lines.findIndex((line) => /^##\s+Remaining Phases\s*$/.test(line.replace(/\r$/, "").trim()));
  if (headingIdx < 0) return [];
  const remaining: RemainingPhase[] = [];
  for (let i = headingIdx + 1; i < lines.length; i++) {
    const raw = lines[i].replace(/\r$/, "");
    if (/^##\s+/.test(raw)) break;
    const tableMatch = /^\s*\|\s*([^|]+?)\s*\|\s*([^|]*?)\s*\|\s*$/.exec(raw);
    if (tableMatch !== null) {
      const name = tableMatch[1].trim();
      const annotation = tableMatch[2].trim();
      if (/^-+$/.test(name.replace(/\s/g, ""))) continue;
      if (name.toLowerCase() === "phase" && annotation.toLowerCase() === "notes") continue;
      if (name.length === 0) continue;
      remaining.push(annotation.length === 0 ? { name } : { name, annotation });
      continue;
    }
    const listMatch = /^\s*-\s+(.+?)\s*$/.exec(raw);
    if (listMatch !== null) {
      const content = listMatch[1].trim();
      if (content.length === 0) continue;
      const emParts = content.split(/\s+\u2014\s+/);
      if (emParts.length === 2) remaining.push({ name: emParts[0].trim(), annotation: emParts[1].trim() });
      else remaining.push({ name: content });
      continue;
    }
  }
  return remaining;
};

const renderRemainingTable = (remaining: readonly RemainingPhase[]): string[] => [
  "## Remaining Phases",
  "",
  "| Phase | Notes |",
  "|-------|-------|",
  ...remaining.map((entry) => entry.annotation === undefined || entry.annotation.length === 0 ? `| ${entry.name} |  |` : `| ${entry.name} | ${entry.annotation} |`),
];

const replaceRemainingTable = (body: string, newRemaining: readonly RemainingPhase[]): string => {
  const newSection = renderRemainingTable(newRemaining).join("\n");
  const lines = body.split("\n");
  const headingIdx = lines.findIndex((line) => /^##\s+Remaining Phases\s*$/.test(line.replace(/\r$/, "").trim()));
  if (headingIdx < 0) {
    const trimmedEnd = body.endsWith("\n") ? body : `${body}\n`;
    const sep = trimmedEnd.endsWith("\n\n") ? "" : "\n";
    return `${trimmedEnd}${sep}${newSection}\n`;
  }
  let endIdx = lines.length;
  for (let i = headingIdx + 1; i < lines.length; i++) {
    if (/^##\s+/.test(lines[i].replace(/\r$/, ""))) {
      endIdx = i;
      break;
    }
  }
  const before = lines.slice(0, headingIdx);
  const after = lines.slice(endIdx);
  return [...before, ...newSection.split("\n"), ...after].join("\n");
};

export const planReconciliation = (
  cwd: string,
  preRef: string,
  postRef: string,
  workspacesRoot: string,
): PlanReconciliationResult => {
  const renameMap = buildRenameMapFromDiff(cwd, preRef, postRef);
  const entries = enumerateWorkspaceStates(workspacesRoot);
  const plan: ReconcilePlan[] = [];
  const blockers: ReconcileBlocker[] = [];
  const manualAttention: ReconcileManualAttention[] = [];
  const fileHashes = new Map<string, string>();
  const now = new Date().toISOString();
  for (const { workspace, statePath } of entries) {
    const rawBytes = readFileSync(statePath);
    fileHashes.set(statePath, sha256Hex(rawBytes));
    const content = rawBytes.toString("utf8");
    let frontmatter: WorkspaceStateFrontmatter;
    try {
      frontmatter = parseStateFrontmatter(content, statePath);
    } catch (error) {
      if (error instanceof UnparseableStateError) {
        blockers.push({ workspace, statePath, kind: "unparseable", reason: error.message });
        continue;
      }
      throw error;
    }
    const liveness = classifyLiveness(frontmatter);
    if (liveness.kind === "completed") {
      plan.push({ workspace, statePath, outcome: "completed" });
      continue;
    }
    const { frontmatterRaw, body } = splitFrontmatter(content, statePath);
    const stale = findStaleSkillReferences(body, renameMap);
    const hasStale = stale.deterministic.length > 0 || stale.ambiguous.length > 0;
    if (liveness.kind === "live" && hasStale) {
      const blockedBy = liveness.blocked_by;
      blockers.push({ workspace, statePath, kind: "live_stale", reason: `live workspace carries stale references (${[...stale.deterministic, ...stale.ambiguous].join(", ")}) blocked by ${blockedBy.field}=${blockedBy.value}; ${hardBlockInstruction(blockedBy)}` });
      continue;
    }
    if (stale.ambiguous.length > 0) {
      manualAttention.push({ workspace, statePath, reason: `dormant workspace references ambiguous or removed skills: ${stale.ambiguous.join(", ")}`, ambiguous: [...stale.ambiguous] });
      plan.push({ workspace, statePath, outcome: "manual_attention" });
      continue;
    }
    if (stale.deterministic.length === 0) {
      plan.push({ workspace, statePath, outcome: "clean" });
      continue;
    }
    const repairedBodyStep1 = applyDeterministicRenames(body, renameMap.deterministic);
    const renames = stale.deterministic.map((oldName) => ({ old: oldName, new: renameMap.deterministic.get(oldName) as string }));
    const blueprintName = frontmatter.blueprint ?? null;
    if (blueprintName === null || blueprintName === "") {
      const newFrontmatterRaw = applyFrontmatterFields(frontmatterRaw, { last_updated: now, framework_update_applied: now });
      const newContent = `---\n${newFrontmatterRaw}\n---\n${repairedBodyStep1}`;
      plan.push({ workspace, statePath, outcome: "repaired", writes: { statePath, newContent }, renames, phantoms: [] });
      continue;
    }
    const blueprintAbsPath = findBlueprintFile(cwd, blueprintName);
    if (blueprintAbsPath === null) {
      manualAttention.push({ workspace, statePath, reason: `cannot resolve blueprint "${blueprintName}" under .claude/workspaces/*/blueprints/`, ambiguous: [] });
      plan.push({ workspace, statePath, outcome: "manual_attention" });
      continue;
    }
    let newPhases: PhaseDef[];
    try {
      newPhases = parseBlueprintPhases(readFileSync(blueprintAbsPath, "utf8"), blueprintAbsPath);
    } catch (error) {
      blockers.push({ workspace, statePath, kind: "index_mismatch", reason: `cannot parse new blueprint "${blueprintName}": ${(error as Error).message}` });
      continue;
    }
    const blueprintRelPath = path.relative(cwd, blueprintAbsPath).replace(/\\/g, "/");
    const oldContent = readBlueprintAtRef(cwd, preRef, blueprintRelPath);
    let oldPhases: PhaseDef[] = [];
    if (oldContent !== null) {
      try {
        oldPhases = parseBlueprintPhases(oldContent, `${preRef}:${blueprintRelPath}`);
      } catch {
        oldPhases = [];
      }
    }
    const phaseRenames = buildPhaseRenames(oldPhases, newPhases).renames;
    const oldRemaining = parseRemainingFromBody(body);
    const rebuild = rebuildRemainingPhases({ current_phase_index: frontmatter.current_phase_index ?? null, phase: frontmatter.phase ?? null, remaining: oldRemaining }, newPhases, phaseRenames);
    if (rebuild.kind === "manual_attention") {
      manualAttention.push({ workspace, statePath, reason: rebuild.reason, ambiguous: [] });
      plan.push({ workspace, statePath, outcome: "manual_attention" });
      continue;
    }
    if (rebuild.kind === "block") {
      blockers.push({ workspace, statePath, kind: "index_mismatch", reason: rebuild.reason });
      continue;
    }
    const blueprintNameSet = new Set(newPhases.map((p) => p.name));
    const currentPhase = frontmatter.phase ?? null;
    const frontmatterUpdates: FrontmatterFieldUpdates = { last_updated: now, framework_update_applied: now };
    const checkBlock = (blockName: "phase_reset" | "revision", block: { phases_remaining?: string[] } | null | undefined): ReconcileBlocker | null => {
      if (block === null || block === undefined) return null;
      const original = Array.isArray(block.phases_remaining) ? block.phases_remaining : [];
      const renamed = original.map((name) => phaseRenames.get(name) ?? name);
      const filtered = renamed.filter((name) => blueprintNameSet.has(name));
      if (filtered.length === 0) {
        return { workspace, statePath, kind: "invariant", reason: `active ${blockName} block would become invalid after reconciliation \u2014 phases_remaining would empty (was [${original.join(", ")}]); orchestrator must resolve (close the block or re-map phases)` };
      }
      if (currentPhase !== null && original.includes(currentPhase)) {
        const renamedCurrent = phaseRenames.get(currentPhase) ?? currentPhase;
        if (!filtered.includes(renamedCurrent) && !filtered.includes(currentPhase)) {
          return { workspace, statePath, kind: "invariant", reason: `active ${blockName} block would become invalid after reconciliation \u2014 current phase "${currentPhase}" would drop from phases_remaining (was [${original.join(", ")}], would be [${filtered.join(", ")}]); orchestrator must resolve` };
        }
      }
      if (blockName === "phase_reset") frontmatterUpdates.phase_reset = { phases_remaining: filtered };
      else frontmatterUpdates.revision = { phases_remaining: filtered };
      return null;
    };
    const resetBlocker = checkBlock("phase_reset", frontmatter.phase_reset);
    if (resetBlocker !== null) {
      blockers.push(resetBlocker);
      continue;
    }
    const revisionBlocker = checkBlock("revision", frontmatter.revision);
    if (revisionBlocker !== null) {
      blockers.push(revisionBlocker);
      continue;
    }
    let newFrontmatterRaw: string;
    try {
      newFrontmatterRaw = applyFrontmatterFields(frontmatterRaw, frontmatterUpdates);
    } catch (error) {
      blockers.push({ workspace, statePath, kind: "invariant", reason: `frontmatter update failed: ${(error as Error).message}` });
      continue;
    }
    const repairedBodyStep2 = replaceRemainingTable(repairedBodyStep1, rebuild.remaining);
    const newContent = `---\n${newFrontmatterRaw}\n---\n${repairedBodyStep2}`;
    plan.push({ workspace, statePath, outcome: "repaired", writes: { statePath, newContent }, renames, phantoms: rebuild.phantoms });
  }
  return { plan, blockers, manualAttention, fileHashes };
};

export const applyReconciliationPlan = (plan: readonly ReconcilePlan[]): void => {
  for (const entry of plan) {
    if (entry.outcome !== "repaired") continue;
    if (entry.writes === undefined) continue;
    writeFileSync(entry.writes.statePath, entry.writes.newContent, "utf8");
  }
};

export const finalizeReconcileLog = (input: {
  handoff: ReconcileHandoff;
  buckets: ReconcileBuckets;
  date: string;
  migration: LegacyMigrationPlan;
  appliedMutations: readonly string[];
}): string => {
  const normalizedShas = assertShaEndpoints(input.handoff.inputs.pre_merge_sha, input.handoff.inputs.post_merge_sha);
  const dryRun = input.handoff.inputs.dry_run === true;
  const writePath = expectedLogPath({ date: input.date, ...normalizedShas, dryRun, noMutations: !dryRun && input.appliedMutations.length === 0 });
  mkdirSync(path.dirname(writePath), { recursive: true });
  const content = renderLog({ handoff: input.handoff, buckets: input.buckets, date: input.date, dryRun, migration: input.migration });
  try {
    writeFileSync(writePath, content, { flag: "wx" });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      throw logAlreadyExistsHalt({ existingPath: writePath, ...normalizedShas, appliedMutations: input.appliedMutations });
    }
    throw error;
  }
  return writePath;
};

if (import.meta.main) {
  const handoffPath = process.argv[2];
  if (handoffPath === undefined) throw new Error("HALT: MISSING_INPUT: [handoff_path]");
  const handoff = JSON.parse(readFileSync(handoffPath, "utf8")) as ReconcileHandoff;
  if (handoff.$schema !== "handoff-v1") throw new Error("HALT: INVALID_HANDOFF: expected handoff-v1");

  const { workspacesRoot, logPath } = resolveHandoffPaths(handoff);
  const preflight = prepareLogPreflight(handoff, logPath);
  const renameMap = buildRenameMap(process.cwd(), handoff, preflight.normalizedShas.preSha, preflight.normalizedShas.postSha);

  const inputs: WorkspaceInput[] = enumerateWorkspaceStates(workspacesRoot).map((entry) => ({
    workspace: entry.workspace,
    statePath: entry.statePath,
    content: readFileSync(entry.statePath, "utf8"),
  }));

  const buckets = reconcileSet(inputs, renameMap);

  mkdirSync(preflight.canonicalDir, { recursive: true });
  const appliedMutations: string[] = [];
  if (!preflight.dryRun) {
    for (const move of preflight.migration.moves) {
      renameSync(path.join(preflight.legacyDir, move.basename), path.join(preflight.canonicalDir, move.basename));
      appliedMutations.push(`migrated ${move.basename}`);
    }
    const repairPlan: ReconcilePlan[] = [];
    for (const outcome of buckets.repaired) {
      if (outcome.kind !== "repaired") continue;
      const entry = inputs.find((input) => input.workspace === outcome.workspace);
      if (entry === undefined) throw new Error(`repaired workspace ${outcome.workspace} has no input`);
      repairPlan.push({
        workspace: outcome.workspace,
        statePath: entry.statePath,
        outcome: "repaired",
        writes: { statePath: entry.statePath, newContent: outcome.new_content },
        renames: outcome.renames,
      });
    }
    applyReconciliationPlan(repairPlan);
    for (const entry of repairPlan) {
      appliedMutations.push(`repaired ${entry.workspace}`);
    }
  }
  const writePath = finalizeReconcileLog({
    handoff,
    buckets,
    date: preflight.date,
    migration: preflight.migration,
    appliedMutations,
  });
  process.stdout.write(`DONE\nLog: ${writePath}\n`);
}

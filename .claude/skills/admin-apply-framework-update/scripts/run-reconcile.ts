#!/usr/bin/env bun

// Deterministic, set-aware reconciliation core for admin-apply-framework-update.
//
// Boundary: this core owns the safety-critical deterministic operations that run
// automatically over the whole workspace set — typed liveness classification,
// stale-reference detection, and allowlisted repair (body only; protected
// frontmatter is never mutated). It also exports the pure `reindexPhase` and
// `phantomPhases` helpers the owner's Step 5 uses when rebuilding a repaired
// workspace's remaining-phases table from its blueprint. The judgmental old->new
// rename *pairing* and per-workspace blueprint resolution are driven by the
// owner's Step 2/4 model step; any pairing that is not an unambiguous 1:1 is
// routed to MANUAL ATTENTION rather than guessed here.

import { execFileSync } from "node:child_process";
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

type ReconcileHandoff = {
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

const RECONCILE_SKILL = "admin-apply-framework-update";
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

const deletedSkillsFromDiff = (pre: string, post: string): string[] => {
  const stdout = execFileSync(
    "git",
    ["diff", "--name-status", pre, post, "--", ".claude/skills/"],
    { encoding: "utf8" },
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

const buildRenameMap = (handoff: ReconcileHandoff, pre: string, post: string): RenameMap => {
  const deterministic = new Map<string, string>();
  for (const pair of handoff.inputs.skill_renames ?? []) {
    deterministic.set(pair.old, pair.new);
  }
  const ambiguous = new Set<string>(handoff.inputs.ambiguous_renames ?? []);
  // Cross-check git for deleted skills the model did not explicitly pair, so a
  // phantom reference is never missed.
  const removed = new Set<string>(handoff.inputs.removed_skills ?? []);
  for (const deletedName of deletedSkillsFromDiff(pre, post)) {
    if (!deterministic.has(deletedName) && !ambiguous.has(deletedName)) {
      removed.add(deletedName);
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
  ? ["---", `created: ${date}`, "skill: admin-apply-framework-update", "mode: dry-run", "status: rehearsal", "---"]
  : ["---", `created: ${date}`, "skill: admin-apply-framework-update", "mode: live", "status: complete", "---"];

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

if (import.meta.main) {
  const handoffPath = process.argv[2];
  if (handoffPath === undefined) throw new Error("HALT: MISSING_INPUT: [handoff_path]");
  const handoff = JSON.parse(readFileSync(handoffPath, "utf8")) as ReconcileHandoff;
  if (handoff.$schema !== "handoff-v1") throw new Error("HALT: INVALID_HANDOFF: expected handoff-v1");

  const { workspacesRoot, logPath } = resolveHandoffPaths(handoff);
  const preflight = prepareLogPreflight(handoff, logPath);
  const renameMap = buildRenameMap(handoff, preflight.normalizedShas.preSha, preflight.normalizedShas.postSha);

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
    for (const outcome of buckets.repaired) {
      if (outcome.kind !== "repaired") continue;
      const entry = inputs.find((input) => input.workspace === outcome.workspace);
      if (entry === undefined) throw new Error(`repaired workspace ${outcome.workspace} has no input`);
      writeFileSync(entry.statePath, outcome.new_content);
      appliedMutations.push(`repaired ${outcome.workspace}`);
    }
  }
  const writePath = expectedLogPath({
    date: preflight.date,
    ...preflight.normalizedShas,
    dryRun: preflight.dryRun,
    noMutations: !preflight.dryRun && appliedMutations.length === 0,
  });
  try {
    writeFileSync(writePath, renderLog({
      handoff,
      buckets,
      date: preflight.date,
      dryRun: preflight.dryRun,
      migration: preflight.migration,
    }), { flag: "wx" });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      throw logAlreadyExistsHalt({ existingPath: writePath, ...preflight.normalizedShas, appliedMutations });
    }
    throw error;
  }
  process.stdout.write(`DONE\nLog: ${writePath}\n`);
}

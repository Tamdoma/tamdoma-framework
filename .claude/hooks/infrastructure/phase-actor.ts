/**
 * PHASE ACTOR RESOLVER
 *
 * Determines who should perform the current workflow phase:
 * - "user"   — human must act (skill: manual + checkpoint: true)
 * - "system" — orchestrator handles it (skill: manual + checkpoint: false)
 * - "skill"  — a named skill handles it
 *
 * Used by:
 * - user-phase-gate rule (blocks Agent/Skill spawns during user phases)
 * - validate-orchestrator-work (blocks /.spec/shared/business/ writes during user phases)
 *
 * Unavailable state remains fail-open. Invalid extension selections are returned
 * as typed failures so callers can block without demoting the error.
 */

import * as fs from 'fs';
import { extractFrontmatter, isFrontmatterError, normalizeNewlines } from './frontmatter-utils';
import { emitFrontmatterParseWarning } from './hook-logger';
import { readBlueprint } from './blueprint-resolution';
import {
  readExtensionRegistry,
  type ExtensionDefinition,
  type ExtensionRegistryFinding,
  type ExtensionRegistryResult
} from './extension-registry';
import { repoRoot, resetWorkspaceCache, resolveInClaude, specPath } from './paths';
import { resetRepoRootCache, setRepoRootOverride } from '../../skills/_shared/libraries/repo-paths';

// ============================================================================
// Types
// ============================================================================

export type PhaseActor = 'user' | 'system' | 'skill';

export type WorkspaceWorkflowState =
  | 'not_started'
  | 'initializing'
  | 'ready'
  | 'phase_active'
  | 'phase_review'
  | 'blocked'
  | 'failed'
  | 'completed'
  | 'awaiting_operator_resume';

export interface ParsedPhase {
  name: string;
  skill: string;
  checkpoint: boolean;
  actor: PhaseActor | null;  // explicit actor field, null if not set
  scope: string | null;
  parallelizable: boolean;   // true when blueprint phase has parallelizable: true
  parallel_with: string | null;  // name of another phase to run concurrently (cohort)
  inputs?: Record<string, unknown>; // optional handoff inputs for this phase
  route?: string;            // optional routes: map key selecting this phase's subroutines
  repairs_with?: string;     // optional batch skill that repairs this gate's findings
  reviews_with?: string;     // optional review skill that reviews this gate's repaired copy
  reviews_route?: string;    // optional route the reviews_with skill resolves inside this phase
  browser_packs?: string[];  // optional browser pack ids the phase may invoke
  invokes_blueprint?: string; // optional package-qualified blueprint call target
  approval_required?: boolean; // true when blueprint marks the phase approval-only
  approval_skill?: string; // optional skill that owns this checkpoint's approval
}

/**
 * A phase slot groups parallel-with phases into a single execution unit.
 * Most slots contain 1 phase; parallel-with cohorts contain 2+.
 */
export interface PhaseSlot {
  index: number;           // slot index (0-based)
  phases: ParsedPhase[];   // phases in this slot
  phaseIndices: number[];  // original indices in the flat phases array
}

export interface PhaseActorResult {
  actor: PhaseActor;
  phase: string;
  phaseIndex: number;
  blueprint: string;
  reason: string;
}

export interface BlueprintExtensionPoint {
  afterPhase: string;
  extensionIds: string[];
}

export interface WorkspaceStateSnapshot {
  path: string;
  mode: string | null;
  workflowState: WorkspaceWorkflowState | null;
  blueprint: string | null;
  phase: string | null;
  currentPhaseIndex: number | null;
  phaseEnteredAt: number | null;
  blueprintBindings: Record<string, string>;
  selectedExtensionIds: string[];
}

const WORKSPACE_WORKFLOW_STATES: ReadonlySet<string> = new Set([
  'not_started',
  'initializing',
  'ready',
  'phase_active',
  'phase_review',
  'blocked',
  'failed',
  'completed',
  'awaiting_operator_resume'
]);

function workspaceWorkflowState(value: unknown): WorkspaceWorkflowState | null {
  return typeof value === 'string' && WORKSPACE_WORKFLOW_STATES.has(value)
    ? value as WorkspaceWorkflowState
    : null;
}

export interface InvalidSelectionFailure {
  extensionId: string;
  reason: 'not-offered' | 'not-in-registry' | 'invalid-manifest' | 'phase-conflict';
  findings: ExtensionRegistryFinding[];
  flags?: ('parallelizable' | 'repairs_with')[];
}

export type EffectivePhasesResult =
  | {
      status: 'resolved';
      blueprint: string;
      phases: ParsedPhase[];
      selectionFingerprint: string;
    }
  | {
      status: 'unavailable';
      reason: 'missing-state' | 'non-blueprint-mode' | 'unreadable-blueprint';
    }
  | {
      status: 'invalid-selection';
      blueprint: string;
      failures: InvalidSelectionFailure[];
    };

export type EffectivePhaseSnapshotResult =
  | {
      kind: 'snapshot';
      snapshot: WorkspaceStateSnapshot;
      content: string;
      resolution: EffectivePhasesResult;
    }
  | {
      kind: 'missing-state';
      resolution: Extract<EffectivePhasesResult, { status: 'unavailable' }>;
    };

export type ActivePhaseSkillResolution =
  | { status: 'resolved'; value: ActivePhaseSkill | null }
  | Extract<EffectivePhasesResult, { status: 'unavailable' | 'invalid-selection' }>;

export type PhaseActorResolution =
  | { status: 'resolved'; value: PhaseActorResult | null }
  | Extract<EffectivePhasesResult, { status: 'unavailable' | 'invalid-selection' }>;

export function formatInvalidSelection(
  failure: Extract<EffectivePhasesResult, { status: 'invalid-selection' }>
): string {
  const details = failure.failures.map((item) => {
    if (item.reason === 'phase-conflict') {
      return `${item.extensionId} (phase-conflict: declares parallelizable and repairs_with)`;
    }
    const findings = item.findings
      .map((finding) => `${finding.file}:${finding.field}: ${finding.reason}`)
      .join('; ');
    return findings
      ? `${item.extensionId} (${item.reason}: ${findings})`
      : `${item.extensionId} (${item.reason})`;
  });
  return `Invalid extension selection for blueprint "${failure.blueprint}": ${details.join(', ')}`;
}

// ============================================================================
// Phase Parsing
// ============================================================================

/**
 * Resolve actor for a parsed phase block.
 *
 * Inference logic (backwards-compatible):
 * 1. Explicit actor field -> use it
 * 2. skill: manual + checkpoint: true -> user
 * 3. skill: manual + checkpoint: false -> system
 * 4. Any named skill -> skill
 */
export function resolvePhaseActor(phase: ParsedPhase): PhaseActor {
  if (phase.actor) {
    return phase.actor;
  }

  if (phase.skill === 'manual') {
    return phase.checkpoint ? 'user' : 'system';
  }

  return 'skill';
}

/**
 * Named-phase admission: a handoff naming phase X may dispatch the phase's
 * own skill, the phase's repairs_with batch skill or the phase's
 * reviews_with review skill. repairs_with/reviews_with never widen
 * skill-only or scope-only inference; they only admit the named phase.
 */
export function phaseAdmitsSkill(phase: ParsedPhase, skill: string): boolean {
  const normalized = skill.toLowerCase();
  return normalized !== ''
    && (phase.skill === normalized
      || (phase.repairs_with?.toLowerCase() ?? null) === normalized
      || (phase.reviews_with?.toLowerCase() ?? null) === normalized);
}

/**
 * The phase's route belongs to the phase's own skill, the reviews_route to
 * the reviews_with skill: a repairs_with batch skill resolving the gate
 * phase reads no route from it.
 */
export function phaseRouteForSkill(phase: ParsedPhase, skill: string): string | undefined {
  const normalized = skill.toLowerCase();
  return (phase.reviews_with?.toLowerCase() ?? null) === normalized
    ? phase.reviews_route
    : phase.skill === normalized
      ? phase.route
      : undefined;
}

/**
 * Refusal fragment naming every skill a phase admits, for
 * skill-not-admitted diagnostics.
 */
export function formatPhaseSkillRefusal(phase: ParsedPhase): string {
  return [
    phase.skill,
    ...(phase.repairs_with ? [`(repairs_with ${phase.repairs_with})`] : []),
    ...(phase.reviews_with ? [`(reviews_with ${phase.reviews_with})`] : [])
  ].join(' ');
}

/**
 * Parse phases from blueprint frontmatter content.
 * Follows the exact parsing pattern from checkpoint-gate.ts.
 */
function readBlueprintFrontmatter(blueprintName: string): Record<string, unknown> | null {
  const blueprint = readBlueprint(blueprintName);
  if (!blueprint) {
    return null;
  }

  const frontmatter = extractFrontmatter(blueprint.content);
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    return null;
  }

  return frontmatter;
}

interface PhaseIdentity {
  name: string;
  skill: string;
}

function phaseIdentity(phase: Record<string, unknown>): PhaseIdentity | null {
  if (typeof phase.name !== 'string' || typeof phase.skill !== 'string') {
    return null;
  }
  return { name: phase.name, skill: phase.skill.toLowerCase() };
}

function normalizedActor(value: unknown): PhaseActor | null {
  if (typeof value !== 'string') {
    return null;
  }
  const actor = value.toLowerCase();
  return ['user', 'system', 'skill'].includes(actor) ? actor as PhaseActor : null;
}

function stringValues(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function optionalValues(values: string[]): string[] | undefined {
  return values.length > 0 ? values : undefined;
}

function nullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function normalizedInputs(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }
  const inputs = value as Record<string, unknown>;
  return Object.keys(inputs).length > 0 ? inputs : undefined;
}

function stringBindings(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
  );
}

function normalizePhase(phase: Record<string, unknown>): ParsedPhase | null {
  const identity = phaseIdentity(phase);
  if (!identity) {
    return null;
  }

  const browserPacks = stringValues(phase.browser_packs);

  return {
    ...identity,
    checkpoint: phase.checkpoint === true,
    actor: normalizedActor(phase.actor),
    scope: nullableString(phase.scope),
    parallelizable: phase.parallelizable === true,
    parallel_with: nullableString(phase['parallel-with']),
    inputs: normalizedInputs(phase.inputs),
    route: optionalString(phase.route),
    repairs_with: optionalString(phase.repairs_with)?.toLowerCase(),
    reviews_with: optionalString(phase.reviews_with)?.toLowerCase(),
    reviews_route: optionalString(phase.reviews_route),
    browser_packs: optionalValues(browserPacks),
    invokes_blueprint: optionalString(phase.invokes_blueprint),
    approval_required: phase.approval_required === true,
    approval_skill: optionalString(phase.approval_skill)
  };
}

function parseExtensionPoints(frontmatter: Record<string, unknown>): BlueprintExtensionPoint[] {
  if (!Array.isArray(frontmatter.extension_points)) {
    return [];
  }

  return frontmatter.extension_points.flatMap((item): BlueprintExtensionPoint[] => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return [];
    }
    const point = item as Record<string, unknown>;
    if (typeof point.after_phase !== 'string' || !Array.isArray(point.extension_ids)) {
      return [];
    }
    return [{
      afterPhase: point.after_phase,
      extensionIds: point.extension_ids.filter((id): id is string => typeof id === 'string')
    }];
  });
}

function parseBlueprintDefinition(blueprintName: string): {
  phases: ParsedPhase[];
  extensionPoints: BlueprintExtensionPoint[];
} | null {
  const frontmatter = readBlueprintFrontmatter(blueprintName);
  if (!frontmatter || !Array.isArray(frontmatter.phases)) {
    return null;
  }

  const phases = frontmatter.phases.flatMap((item): ParsedPhase[] => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return [];
    }
    const normalized = normalizePhase(item as Record<string, unknown>);
    return normalized ? [normalized] : [];
  });

  return phases.length > 0
    ? { phases, extensionPoints: parseExtensionPoints(frontmatter) }
    : null;
}

export function parseBlueprintPhases(blueprintName: string): ParsedPhase[] | null {
  return parseBlueprintDefinition(blueprintName)?.phases ?? null;
}

export function parseBlueprintBindings(blueprintName: string): string[] {
  const frontmatter = readBlueprintFrontmatter(blueprintName);
  return frontmatter ? stringValues(frontmatter.bindings) : [];
}

export const PROJECT_BINDING_VALUE_PATTERN: RegExp = /^[a-z][a-z0-9-]*$/;

export function parseBlueprintProjectBinding(blueprintName: string): string | null {
  const frontmatter = readBlueprintFrontmatter(blueprintName);
  const value = frontmatter?.project_binding;
  return typeof value === 'string' ? value : null;
}

export function parseBlueprintEntryPhases(blueprintName: string): string[] {
  const frontmatter = readBlueprintFrontmatter(blueprintName);
  return frontmatter ? stringValues(frontmatter.entry_phases) : [];
}

export type BlueprintEntryIndexResult =
  | { status: 'resolved'; phase: ParsedPhase; phaseIndex: number }
  | { status: 'unavailable' }
  | { status: 'undeclared' }
  | { status: 'absent' };

/**
 * Resolve the index a blueprint entry should start at: 0 by default, or the
 * declared entry phase's index when atPhase is given. 'unavailable' means the
 * phase list could not be read, 'undeclared' means atPhase is not in
 * entry_phases, and 'absent' means a declared entry phase is missing from the
 * phase list.
 */
export function resolveBlueprintEntryIndex(blueprintName: string, atPhase: string | null): BlueprintEntryIndexResult {
  const phases = parseBlueprintPhases(blueprintName);
  if (!phases || phases.length === 0) {
    return { status: 'unavailable' };
  }
  if (atPhase === null) {
    return { status: 'resolved', phase: phases[0], phaseIndex: 0 };
  }
  if (!parseBlueprintEntryPhases(blueprintName).includes(atPhase)) {
    return { status: 'undeclared' };
  }
  const phaseIndex = phases.findIndex((phase) => phase.name === atPhase);
  if (phaseIndex < 0) {
    return { status: 'absent' };
  }
  return { status: 'resolved', phase: phases[phaseIndex], phaseIndex };
}

function selectionFailures(
  extensionPoints: BlueprintExtensionPoint[],
  selectedExtensionIds: string[],
  registry: ExtensionRegistryResult
): InvalidSelectionFailure[] {
  const offeredIds = new Set(extensionPoints.flatMap((point) => point.extensionIds));
  const definitions = new Map(registry.extensions.map((extension) => [extension.id, extension]));

  return selectedExtensionIds.flatMap((extensionId): InvalidSelectionFailure[] => {
    if (!offeredIds.has(extensionId)) {
      return [{ extensionId, reason: 'not-offered', findings: [] }];
    }
    if (definitions.has(extensionId)) {
      return [];
    }
    const findings = registry.findings.filter((finding) => finding.extension_id === extensionId);
    return [{
      extensionId,
      reason: findings.length > 0 ? 'invalid-manifest' : 'not-in-registry',
      findings
    }];
  });
}

export interface EffectivePhaseCompositionInput {
  blueprint: string;
  baselinePhases: ParsedPhase[];
  extensionPoints: BlueprintExtensionPoint[];
  selectedExtensionIds: string[];
  registry: ExtensionRegistryResult;
}

export function composeEffectivePhases(input: EffectivePhaseCompositionInput): EffectivePhasesResult {
  const { blueprint, baselinePhases, extensionPoints, selectedExtensionIds, registry } = input;
  const failures = selectionFailures(extensionPoints, selectedExtensionIds, registry);
  if (failures.length > 0) {
    return { status: 'invalid-selection', blueprint, failures };
  }

  const selected = new Set(selectedExtensionIds);
  const definitions = new Map<string, ExtensionDefinition>(
    registry.extensions.map((extension) => [extension.id, extension])
  );
  const phases = baselinePhases.flatMap((phase): ParsedPhase[] => {
    const inserted = extensionPoints
      .filter((point) => point.afterPhase === phase.name)
      .flatMap((point) => point.extensionIds)
      .filter((extensionId) => selected.has(extensionId))
      .flatMap((extensionId) => definitions.get(extensionId)!.manifest.phases)
      .map((extensionPhase) => normalizePhase(extensionPhase as unknown as Record<string, unknown>) as ParsedPhase);
    return [phase, ...inserted];
  });

  const conflicts = phases
    .filter((phase) => phase.parallelizable === true && phase.repairs_with !== undefined)
    .map((phase): InvalidSelectionFailure => ({
      extensionId: phase.name,
      reason: 'phase-conflict',
      flags: ['parallelizable', 'repairs_with'],
      findings: []
    }));
  if (conflicts.length > 0) {
    return { status: 'invalid-selection', blueprint, failures: conflicts };
  }

  return {
    status: 'resolved',
    blueprint,
    phases,
    selectionFingerprint: JSON.stringify(selectedExtensionIds)
  };
}

export function parseWorkspaceStateSnapshot(content: string, statePath: string): WorkspaceStateSnapshot | null {
  const frontmatter = extractFrontmatter(normalizeNewlines(content));
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    emitFrontmatterParseWarning(
      statePath,
      frontmatter ? frontmatter._error : 'missing frontmatter fence'
    );
    return null;
  }

  return {
    path: statePath,
    mode: typeof frontmatter.mode === 'string' ? frontmatter.mode : null,
    workflowState: workspaceWorkflowState(frontmatter.workflow_state),
    blueprint: typeof frontmatter.blueprint === 'string'
      ? frontmatter.blueprint
      : typeof frontmatter.schema === 'string' ? frontmatter.schema : null,
    phase: typeof frontmatter.phase === 'string' ? frontmatter.phase : null,
    currentPhaseIndex: typeof frontmatter.current_phase_index === 'number'
      ? frontmatter.current_phase_index
      : null,
    phaseEnteredAt: typeof frontmatter.phase_entered_at === 'number' && Number.isFinite(frontmatter.phase_entered_at)
      ? frontmatter.phase_entered_at
      : null,
    blueprintBindings: stringBindings(frontmatter.blueprint_bindings),
    selectedExtensionIds: Array.isArray(frontmatter.selected_extension_ids)
      ? frontmatter.selected_extension_ids.filter((id): id is string => typeof id === 'string')
      : []
  };
}

export interface EffectivePhaseReadOptions {
  repoRoot?: string;
}

/**
 * Run a read while CLAUDE_PROJECT_DIR points at an explicit repo root.
 * Blueprint and extension-registry lookups derive from the repo-root cache;
 * spec-root reads are unaffected (they follow TAMDOMA_TEST_SPEC_ROOT or the
 * repo root). Caches are reset on entry and exit so no override leaks.
 */
function withRepoRootOverride<T>(root: string, read: () => T): T {
  // Explicit root binding, not CLAUDE_PROJECT_DIR juggling: the env/cwd
  // checkout guard treats ambient env as suspect but a named { repoRoot }
  // option as deliberate, and a child spawned mid-read keeps the ambient env.
  resetRepoRootCache();
  setRepoRootOverride(root);
  resetWorkspaceCache();
  try {
    return read();
  } finally {
    resetRepoRootCache();
    resetWorkspaceCache();
  }
}

export function readEffectivePhaseSnapshot(opts?: EffectivePhaseReadOptions): EffectivePhaseSnapshotResult {
  if (opts?.repoRoot) {
    return withRepoRootOverride(opts.repoRoot, () => readEffectivePhaseSnapshot());
  }
  const statePath = specPath('orchestrator', 'state.md');
  if (!fs.existsSync(statePath)) {
    return {
      kind: 'missing-state',
      resolution: { status: 'unavailable', reason: 'missing-state' }
    };
  }
  const content = normalizeNewlines(fs.readFileSync(statePath, 'utf8'));
  const snapshot = parseWorkspaceStateSnapshot(content, statePath);
  if (!snapshot) {
    return {
      kind: 'missing-state',
      resolution: { status: 'unavailable', reason: 'missing-state' }
    };
  }
  return { kind: 'snapshot', snapshot, content, resolution: parseEffectivePhases(snapshot) };
}

export function parseEffectivePhases(snapshot: WorkspaceStateSnapshot): EffectivePhasesResult {
  if (snapshot.mode !== 'blueprint' || !snapshot.blueprint) {
    return { status: 'unavailable', reason: 'non-blueprint-mode' };
  }

  const definition = parseBlueprintDefinition(snapshot.blueprint);
  if (!definition) {
    return { status: 'unavailable', reason: 'unreadable-blueprint' };
  }

  return composeEffectivePhases({
    blueprint: snapshot.blueprint,
    baselinePhases: definition.phases,
    extensionPoints: definition.extensionPoints,
    selectedExtensionIds: snapshot.selectedExtensionIds,
    registry: readExtensionRegistry(repoRoot())
  });
}

export function readEffectivePhases(opts?: EffectivePhaseReadOptions): EffectivePhasesResult {
  return readEffectivePhaseSnapshot(opts).resolution;
}

export function parseAllSelectablePhases(blueprintName: string): EffectivePhasesResult {
  const definition = parseBlueprintDefinition(blueprintName);
  if (!definition) {
    return { status: 'unavailable', reason: 'unreadable-blueprint' };
  }
  const selectedExtensionIds = [...new Set(
    definition.extensionPoints.flatMap((point) => point.extensionIds)
  )];
  return composeEffectivePhases({
    blueprint: blueprintName,
    baselinePhases: definition.phases,
    extensionPoints: definition.extensionPoints,
    selectedExtensionIds,
    registry: readExtensionRegistry(repoRoot())
  });
}

/**
 * Group phases into execution slots. Phases linked by parallel-with share a slot.
 * Single-phase slots are the common case; cohort slots contain 2+ phases.
 */
export function computePhaseSlots(phases: ParsedPhase[]): PhaseSlot[] {
  const slots: PhaseSlot[] = [];
  const assigned = new Set<number>();

  for (let i = 0; i < phases.length; i++) {
    if (assigned.has(i)) continue;

    const phase = phases[i];
    const slot: PhaseSlot = { index: slots.length, phases: [phase], phaseIndices: [i] };
    assigned.add(i);

    // Collect parallel-with siblings (bidirectional linking)
    for (let j = 0; j < phases.length; j++) {
      if (j === i || assigned.has(j)) continue;
      if (
        (phase.parallel_with && phases[j].name === phase.parallel_with) ||
        (phases[j].parallel_with && phases[j].parallel_with === phase.name)
      ) {
        slot.phases.push(phases[j]);
        slot.phaseIndices.push(j);
        assigned.add(j);
      }
    }

    slots.push(slot);
  }

  return slots;
}

/**
 * Find which slot a phase belongs to, by its flat-array index.
 */
export function getSlotForPhaseIndex(slots: PhaseSlot[], phaseIndex: number): PhaseSlot | null {
  return slots.find(s => s.phaseIndices.includes(phaseIndex)) ?? null;
}

/**
 * Parse the version field from a blueprint's frontmatter.
 */
export function parseBlueprintVersion(blueprintName: string): string | null {
  const frontmatter = readBlueprintFrontmatter(blueprintName);
  if (!frontmatter || !frontmatter.version) {
    return null;
  }

  return String(frontmatter.version);
}

// ============================================================================
// Active Phase Skill Resolution
// ============================================================================

export interface ActivePhaseSkill {
  skill: string;
  phase: string;
  phaseIndex: number;
  blueprint: string;
  scope: string | null;
}

// Cache for getActivePhaseSkill() — reduces hot-path I/O
let phaseSkillCache: { key: string; result: ActivePhaseSkill | null; at: number } | null = null;
const PHASE_SKILL_CACHE_TTL_MS = 2000;

export function invalidatePhaseSkillCache(): void {
  phaseSkillCache = null;
}

/**
 * Check whether a skill exists in the registry (or legacy skill layout).
 */
function hasRegisteredSkill(skillName: string): boolean {
  const normalized = (skillName || '').toLowerCase();
  if (!normalized) return false;

  try {
    const { getSkillByName } = require('./skill-registry') as typeof import('./skill-registry');
    if (typeof getSkillByName === 'function') {
      return Boolean(getSkillByName(normalized));
    }
  } catch {
    // Fall back to direct filesystem checks below.
  }

  const flatPath = resolveInClaude(normalized);
  if (fs.existsSync(flatPath)) return true;

  const categories = ['architecture', 'meta', 'design', 'development', 'writing', 'broadcasting', 'testing'];
  return categories.some((category) => {
    const skillPath = resolveInClaude(category, normalized);
    return fs.existsSync(skillPath);
  });
}

function isDispatchableSnapshotPhase(
  phase: ParsedPhase | undefined,
  snapshot: WorkspaceStateSnapshot
): phase is ParsedPhase {
  if (!phase) {
    return false;
  }
  return (!snapshot.phase || snapshot.phase === phase.name) &&
    phase.skill !== 'manual' &&
    hasRegisteredSkill(phase.skill);
}

/**
 * Get the active blueprint phase skill (if any).
 *
 * Returns the skill mapped to the current effective phase. Legitimately
 * unavailable context preserves the fail-open contract; invalid extension
 * selections remain distinguishable for callers that must block.
 */
export function getActivePhaseSkill(): ActivePhaseSkillResolution {
  const phaseRead = readEffectivePhaseSnapshot();
  if (phaseRead.kind === 'missing-state') {
    return phaseRead.resolution;
  }
  const { snapshot, resolution } = phaseRead;
  if (resolution.status !== 'resolved') {
    return resolution;
  }
  if (snapshot.currentPhaseIndex === null) {
    return { status: 'resolved', value: null };
  }

  const cacheKey = `${snapshot.path}:${resolution.blueprint}:${snapshot.currentPhaseIndex}:${resolution.selectionFingerprint}`;
  if (phaseSkillCache && phaseSkillCache.key === cacheKey &&
      (Date.now() - phaseSkillCache.at) < PHASE_SKILL_CACHE_TTL_MS) {
    return { status: 'resolved', value: phaseSkillCache.result };
  }

  const currentPhase = resolution.phases[snapshot.currentPhaseIndex];
  if (!isDispatchableSnapshotPhase(currentPhase, snapshot)) {
    phaseSkillCache = { key: cacheKey, result: null, at: Date.now() };
    return { status: 'resolved', value: null };
  }

  const value: ActivePhaseSkill = {
    skill: currentPhase.skill,
    phase: currentPhase.name,
    phaseIndex: snapshot.currentPhaseIndex,
    blueprint: resolution.blueprint,
    scope: currentPhase.scope,
  };
  phaseSkillCache = { key: cacheKey, result: value, at: Date.now() };
  return { status: 'resolved', value };
}

// ============================================================================
// Current Phase Resolution
// ============================================================================

/**
 * Get the actor for the current workflow phase.
 *
 * Reads state.md to find current_phase_index and blueprint,
 * then resolves the actor for that phase.
 *
 * Returns unavailable (fail-open) if:
 * - state.md doesn't exist
 * - Not in blueprint mode
 * - Blueprint unreadable
 * - current_phase_index missing
 */
export function getCurrentPhaseActor(): PhaseActorResolution {
  const phaseRead = readEffectivePhaseSnapshot();
  if (phaseRead.kind === 'missing-state') {
    return phaseRead.resolution;
  }
  const { snapshot, resolution } = phaseRead;
  if (resolution.status !== 'resolved') {
    return resolution;
  }
  if (snapshot.currentPhaseIndex === null) {
    return { status: 'resolved', value: null };
  }

  const currentPhase = resolution.phases[snapshot.currentPhaseIndex];
  if (!currentPhase || (snapshot.phase && snapshot.phase !== currentPhase.name)) {
    return { status: 'resolved', value: null };
  }

  const actor = resolvePhaseActor(currentPhase);
  return {
    status: 'resolved',
    value: {
      actor,
      phase: currentPhase.name,
      phaseIndex: snapshot.currentPhaseIndex,
      blueprint: resolution.blueprint,
      reason: currentPhase.actor
        ? `explicit actor: ${actor}`
        : `inferred from skill=${currentPhase.skill}, checkpoint=${currentPhase.checkpoint}`,
    }
  };
}

/**
 * PHASE SEQUENCE VALIDATOR
 *
 * Ensures orchestrator executes blueprint phases in declared order.
 * Applies structured handoff-derived phase targeting for Agent spawns.
 */

import * as fs from 'fs';
import * as path from 'path';
import { resolveInRepo, specPath } from '../infrastructure/paths';
import { emit, emitFrontmatterParseWarning } from '../infrastructure/hook-logger';
import { extractFrontmatter as extractSharedFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { contextFromHandoff, readLogFacts } from '../infrastructure/log-facts';
import {
  computePhaseSlots,
  formatInvalidSelection,
  formatPhaseSkillRefusal,
  getSlotForPhaseIndex,
  parseBlueprintVersion,
  parseEffectivePhases,
  parseWorkspaceStateSnapshot,
  phaseAdmitsSkill
} from '../infrastructure/phase-actor';
import type { ParsedPhase, PhaseSlot, WorkspaceWorkflowState } from '../infrastructure/phase-actor';
import type { ParsedHandoff } from '../types';

interface StateFileResult {
  path: string;
  content: string;
}

interface BlueprintPhase {
  name: string;
  skill: string;
  scope?: string | null;
}

interface RevisionBlock {
  id: string;
  items: string[];
  phases_remaining: string[];
  [key: string]: unknown;
}

interface PhaseResetBlock {
  id: string;
  phases_remaining: string[];
  [key: string]: unknown;
}

interface StateFrontmatter {
  blueprint?: string;
  blueprint_version?: string;
  schema?: string;
  phase?: string;
  active_skill?: string;
  current_phase_index?: number;
  workflow_state?: string;
  revision?: RevisionBlock | null;
  phase_reset?: PhaseResetBlock | null;
  [key: string]: unknown;
}

interface PhaseValidationResult {
  allowed: boolean;
  message: string;
}

export interface PhaseSequenceRequest {
  skillName?: string | null;
  blueprintName?: string | null;
  phaseName?: string | null;
  scope?: string | null;
  workItems?: string[] | null;
  deltaItemsInScope?: string[] | null;
  pageToWrite?: string | string[] | null;
  skippedPhases?: string[] | null;
}

export type CanonicalPhaseTargetResolution =
  | {
      kind: 'resolved';
      blueprint: string;
      phase: ParsedPhase;
      phaseIndex: number;
    }
  | {
      kind: 'direct';
      blueprint: null;
      reason: 'no-state' | 'direct-mode' | 'no-target';
    }
  | {
      kind: 'outside-blueprint';
      blueprint: string;
      reason: 'skill-not-in-blueprint';
    }
  | {
      kind: 'unresolved';
      blueprint: string | null;
      reason: 'state-unreadable' | 'state-unparseable' | 'blueprint-state-missing' | 'blueprint-unloadable' | 'invalid-extension-selection' | 'blueprint-mismatch' | 'unknown-phase' | 'phase-skill-mismatch' | 'unknown-scope' | 'ambiguous-skill';
      message: string;
    };

export interface CanonicalPhaseTargetContext {
  target: CanonicalPhaseTargetResolution;
  workflowState: WorkspaceWorkflowState | null;
}

class CanonicalStateReadError extends Error {
  readonly statePath: string;

  constructor(statePath: string, cause: unknown) {
    const causeMessage = cause instanceof Error ? cause.message : String(cause);
    super(`Could not read canonical runtime state at ${statePath}: ${causeMessage}`);
    this.name = 'CanonicalStateReadError';
    this.statePath = statePath;
  }
}


function readStateFile(statePath: string): StateFileResult {
  try {
    return {
      path: statePath,
      content: fs.readFileSync(statePath, 'utf8')
    };
  } catch (error) {
    throw new CanonicalStateReadError(statePath, error);
  }
}

export function findStateFile(): StateFileResult | null {
  const envStatePath = process.env.TAMDOMA_STATE_PATH;
  if (envStatePath && fs.existsSync(envStatePath)) {
    return readStateFile(envStatePath);
  }

  const statePath = specPath('orchestrator', 'state.md');
  if (!fs.existsSync(statePath)) {
    return null;
  }

  return readStateFile(statePath);
}

function extractFrontmatter(content: string, statePath: string): StateFrontmatter | null {
  const frontmatter = extractSharedFrontmatter(content);
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    emitFrontmatterParseWarning(
      statePath,
      frontmatter ? frontmatter._error : 'missing frontmatter fence'
    );
    return null;
  }
  return frontmatter as StateFrontmatter;
}

function normalizeScopedItems(value: string | string[] | null | undefined): string[] {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? [trimmed] : [];
  }

  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function matchesRevisionItem(candidate: string, revisionItem: string): boolean {
  const left = candidate.trim().toLowerCase();
  const right = revisionItem.trim().toLowerCase();
  return left === right || left.includes(right) || right.includes(left);
}

function getCurrentPhaseIndex(state: StateFrontmatter, phases: BlueprintPhase[]): number {
  if (typeof state.current_phase_index === 'number') {
    return state.current_phase_index;
  }

  if (state.phase) {
    const index = phases.findIndex((phase) => phase.name === state.phase);
    if (index >= 0) {
      return index;
    }
  }

  if (state.active_skill) {
    const index = phases.findIndex((phase) => phase.skill === state.active_skill);
    if (index >= 0) {
      return index;
    }
  }

  return -1;
}

function resolveMissingCanonicalBlueprint(
  request: PhaseSequenceRequest,
  reason: 'no-state' | 'direct-mode'
): CanonicalPhaseTargetResolution {
  if (request.blueprintName || request.phaseName) {
    return {
      kind: 'unresolved',
      blueprint: null,
      reason: 'blueprint-state-missing',
      message: reason === 'no-state'
        ? 'Handoff claims a blueprint phase but canonical runtime state is absent'
        : 'Handoff claims a blueprint phase but canonical runtime state is in Direct mode'
    };
  }
  return { kind: 'direct', blueprint: null, reason };
}

function unresolvedTarget(
  blueprint: string,
  reason: Extract<CanonicalPhaseTargetResolution, { kind: 'unresolved' }>['reason'],
  message: string
): CanonicalPhaseTargetResolution {
  return { kind: 'unresolved', blueprint, reason, message };
}

interface NamedPhaseRequest {
  phases: ParsedPhase[];
  blueprintName: string;
  requestedPhaseName: string;
  requestedSkill: string | null;
}

function resolveNamedPhase(request: NamedPhaseRequest): CanonicalPhaseTargetResolution {
  const { phases, blueprintName, requestedPhaseName, requestedSkill } = request;
  const phaseIndex = phases.findIndex((phase) => phase.name === requestedPhaseName);
  if (phaseIndex < 0) {
    return unresolvedTarget(blueprintName, 'unknown-phase', `Unknown phase "${requestedPhaseName}"`);
  }
  const phase = phases[phaseIndex];
  return requestedSkill && !phaseAdmitsSkill(phase, requestedSkill)
    ? unresolvedTarget(
        blueprintName,
        'phase-skill-mismatch',
        `Phase "${requestedPhaseName}" uses ${formatPhaseSkillRefusal(phase)}, not ${requestedSkill}`
      )
    : { kind: 'resolved', blueprint: blueprintName, phase, phaseIndex };
}

interface ScopedPhaseRequest {
  phases: ParsedPhase[];
  blueprintName: string;
  requestedScope: string;
  requestedSkill: string;
}

function resolveScopedPhase(request: ScopedPhaseRequest): CanonicalPhaseTargetResolution {
  const { phases, blueprintName, requestedScope, requestedSkill } = request;
  const phaseIndex = phases.findIndex((phase) =>
    phase.skill === requestedSkill && (phase.scope || '').toLowerCase() === requestedScope
  );
  return phaseIndex >= 0
    ? { kind: 'resolved', blueprint: blueprintName, phase: phases[phaseIndex], phaseIndex }
    : unresolvedTarget(
        blueprintName,
        'unknown-scope',
        `Unknown scope "${requestedScope}" for skill ${requestedSkill}`
      );
}

function resolveSkillPhase(
  phases: ParsedPhase[],
  blueprintName: string,
  requestedSkill: string
): CanonicalPhaseTargetResolution {
  const matches = phases.filter((phase) => phase.skill === requestedSkill);
  if (matches.length === 0) {
    return { kind: 'outside-blueprint', blueprint: blueprintName, reason: 'skill-not-in-blueprint' };
  }
  if (matches.length > 1) {
    return unresolvedTarget(
      blueprintName,
      'ambiguous-skill',
      `Skill ${requestedSkill} appears in ${matches.length} phases (${matches.map((phase) => phase.name).join(', ')}). Add phase or scope to disambiguate.`
    );
  }
  const phaseIndex = phases.indexOf(matches[0]);
  return { kind: 'resolved', blueprint: blueprintName, phase: matches[0], phaseIndex };
}

interface CanonicalTargetOutcome {
  target: CanonicalPhaseTargetResolution;
  phases: ParsedPhase[] | null;
  workflowState: WorkspaceWorkflowState | null;
}

function blueprintNamesEquivalent(requested: string, active: string): boolean {
  return requested === active
    || (!requested.includes('/') && active.endsWith(`/${requested}`))
    || (!active.includes('/') && requested.endsWith(`/${active}`));
}

/**
 * Scan orchestrator handoffs for one whose log proves the current phase DONE.
 * DONE means the handoff's outputs.log_path resolves, exists, is non-empty,
 * and its facts outcome is DONE or PARTIAL with no residue coverage.
 * Existential: the first qualifying handoff wins; unparseable files are
 * skipped.
 */
function currentPhaseDoneLogPath(state: StateFrontmatter, phases: ParsedPhase[]): string | null {
  const currentIndex = getCurrentPhaseIndex(state, phases);
  const currentPhase = state.phase ?? (currentIndex >= 0 ? phases[currentIndex]?.name : undefined);
  const blueprintName = state.blueprint ?? state.schema;
  if (!currentPhase || !blueprintName) {
    return null;
  }

  const handoffsDir = specPath('orchestrator', 'handoffs');
  let entries: string[];
  try {
    entries = fs.readdirSync(handoffsDir);
  } catch {
    return null;
  }

  for (const entry of entries) {
    if (!entry.endsWith('.json')) {
      continue;
    }
    let handoff: ParsedHandoff;
    try {
      handoff = JSON.parse(fs.readFileSync(path.join(handoffsDir, entry), 'utf8')) as ParsedHandoff;
    } catch {
      continue;
    }
    if (handoff.phase !== currentPhase) {
      continue;
    }
    if (!handoff.blueprint || !blueprintNamesEquivalent(handoff.blueprint, blueprintName)) {
      continue;
    }
    const logPathField = handoff.outputs?.log_path;
    if (typeof logPathField !== 'string' || !logPathField) {
      continue;
    }
    const logPath = resolveInRepo(logPathField.replace(/^\/+/, ''));
    try {
      if (fs.statSync(logPath).size === 0) {
        continue;
      }
      const facts = readLogFacts(logPath, contextFromHandoff(handoff, handoff.skill));
      if (facts.outcome !== 'FAILED' && facts.coverage.kind !== 'residue') {
        return logPath;
      }
    } catch {
      continue;
    }
  }
  return null;
}

function resolveRequestedTarget(
  phases: ParsedPhase[],
  blueprintName: string,
  request: PhaseSequenceRequest
): CanonicalPhaseTargetResolution {
  const requestedSkill = request.skillName?.toLowerCase() ?? null;
  const requestedPhaseName = request.phaseName ?? null;
  const requestedScope = request.scope?.toLowerCase() ?? null;
  if (requestedPhaseName) {
    return resolveNamedPhase({ phases, blueprintName, requestedPhaseName, requestedSkill });
  }
  if (requestedScope && requestedSkill) {
    return resolveScopedPhase({ phases, blueprintName, requestedScope, requestedSkill });
  }
  return requestedSkill
    ? resolveSkillPhase(phases, blueprintName, requestedSkill)
    : { kind: 'direct', blueprint: null, reason: 'no-target' };
}

function resolvePhaseTargetFromState(
  state: StateFrontmatter,
  stateFile: StateFileResult,
  request: PhaseSequenceRequest
): CanonicalTargetOutcome {
  const snapshot = parseWorkspaceStateSnapshot(stateFile.content, stateFile.path);
  const workflowState = snapshot?.workflowState ?? null;
  const blueprintName = state.blueprint ?? state.schema ?? null;
  if (!blueprintName) {
    return { target: resolveMissingCanonicalBlueprint(request, 'direct-mode'), phases: null, workflowState };
  }
  if (request.blueprintName && !blueprintNamesEquivalent(request.blueprintName, blueprintName)) {
    return {
      target: unresolvedTarget(
        blueprintName,
        'blueprint-mismatch',
        `Handoff blueprint "${request.blueprintName}" does not match active blueprint "${blueprintName}"`
      ),
      phases: null,
      workflowState
    };
  }
  if (!snapshot) {
    return {
      target: unresolvedTarget(blueprintName, 'state-unparseable', 'Could not parse canonical runtime state'),
      phases: null,
      workflowState
    };
  }
  const effective = parseEffectivePhases(snapshot);
  if (effective.status === 'invalid-selection') {
    return {
      target: unresolvedTarget(blueprintName, 'invalid-extension-selection', formatInvalidSelection(effective)),
      phases: null,
      workflowState
    };
  }
  if (effective.status === 'unavailable') {
    return {
      target: unresolvedTarget(blueprintName, 'blueprint-unloadable', `Could not load blueprint phases for ${blueprintName}`),
      phases: null,
      workflowState
    };
  }
  const phases = effective.phases;
  return { target: resolveRequestedTarget(phases, blueprintName, request), phases, workflowState };
}

export function resolveCanonicalPhaseTargetContext(request: PhaseSequenceRequest): CanonicalPhaseTargetContext {
  let stateFile: StateFileResult | null;
  try {
    stateFile = findStateFile();
  } catch (error) {
    if (!(error instanceof CanonicalStateReadError)) {
      throw error;
    }
    return {
      target: {
        kind: 'unresolved',
        blueprint: null,
        reason: 'state-unreadable',
        message: error.message
      },
      workflowState: null
    };
  }
  if (!stateFile) {
    return { target: resolveMissingCanonicalBlueprint(request, 'no-state'), workflowState: null };
  }
  const state = extractFrontmatter(stateFile.content, stateFile.path);
  return state
    ? resolvePhaseTargetFromState(state, stateFile, request)
    : {
        target: {
          kind: 'unresolved',
          blueprint: null,
          reason: 'state-unparseable',
          message: 'Could not parse canonical runtime state'
        },
        workflowState: null
      };
}

export function resolveCanonicalPhaseTarget(request: PhaseSequenceRequest): CanonicalPhaseTargetResolution {
  return resolveCanonicalPhaseTargetContext(request).target;
}

function checkRevisionScope(state: StateFrontmatter, request: PhaseSequenceRequest): PhaseValidationResult | null {
  if (state.phase_reset) {
    return null;
  }

  const revision = state.revision;
  if (!revision || !Array.isArray(revision.items) || revision.items.length === 0) {
    return null;
  }
  if (!Array.isArray(revision.phases_remaining)) {
    return null;
  }

  const currentPhase = state.phase;
  if (!currentPhase || !revision.phases_remaining.includes(currentPhase)) {
    return null;
  }

  const scopedItems = [
    ...normalizeScopedItems(request.workItems),
    ...normalizeScopedItems(request.deltaItemsInScope),
    ...normalizeScopedItems(request.pageToWrite)
  ];
  const hasOverlap = revision.items.some((item) =>
    scopedItems.some((candidate) => matchesRevisionItem(candidate, item))
  );

  if (hasOverlap) {
    return null;
  }

  emit('BLOCK', 'revision-scope', 'Handoff does not reference any revision items', {
    revisionId: revision.id,
    revisionItems: revision.items,
    currentPhase
  });
  return {
    allowed: false,
    message: `[tamdoma][BLOCK][revision-scope] Handoff must reference revision items [${revision.items.join(', ')}] during active revision ${revision.id}`
  };
}

function checkPhaseResetInvariants(state: StateFrontmatter): PhaseValidationResult | null {
  const reset = state.phase_reset;
  if (!reset) {
    return null;
  }

  if (state.revision) {
    emit('BLOCK', 'phase-reset-invariant', 'Both phase_reset and revision are active - mutual exclusivity violated', {
      resetId: reset.id,
      revisionId: state.revision.id
    });
    return {
      allowed: false,
      message: '[tamdoma][BLOCK][phase-reset-invariant] Both phase_reset and revision are active - set revision: null before spawning during a phase reset'
    };
  }

  if (!Array.isArray(reset.phases_remaining) || reset.phases_remaining.length === 0) {
    emit('BLOCK', 'phase-reset-invariant', 'phase_reset.phases_remaining is missing or empty', {
      resetId: reset.id
    });
    return {
      allowed: false,
      message: '[tamdoma][BLOCK][phase-reset-invariant] phase_reset.phases_remaining is missing or empty - set phase_reset: null if reset is complete'
    };
  }

  return null;
}

function readValidationState(): StateFileResult | CanonicalStateReadError | null {
  try {
    return findStateFile();
  } catch (error) {
    if (error instanceof CanonicalStateReadError) {
      return error;
    }
    throw error;
  }
}

function missingStateResult(request: PhaseSequenceRequest): PhaseValidationResult {
  const target = resolveMissingCanonicalBlueprint(request, 'no-state');
  if (target.kind !== 'unresolved') {
    return { allowed: true, message: 'No state file found - not in Blueprint mode' };
  }
  emit('BLOCK', 'phase-sequence', target.message, {
    skill: request.skillName || undefined,
    phase: request.phaseName || undefined,
    reason: target.reason
  });
  return { allowed: false, message: `[tamdoma][BLOCK][phase-sequence] ${target.message}` };
}

function unresolvedTargetResult(
  target: Extract<CanonicalPhaseTargetResolution, { kind: 'unresolved' }>,
  request: PhaseSequenceRequest
): PhaseValidationResult {
  emit('BLOCK', 'phase-sequence', target.message, {
    blueprint: target.blueprint,
    skill: request.skillName || undefined,
    phase: request.phaseName || undefined,
    scope: request.scope || undefined,
    reason: target.reason
  });
  return { allowed: false, message: `[tamdoma][BLOCK][phase-sequence] ${target.message}` };
}

function warnBlueprintVersion(state: StateFrontmatter, blueprintName: string): void {
  const blueprintVersion = parseBlueprintVersion(blueprintName);
  if (state.blueprint_version && blueprintVersion && state.blueprint_version !== blueprintVersion) {
    emit('WARN', 'blueprint-version', 'Blueprint version mismatch - blueprint may have changed since workflow started', {
      stateVersion: state.blueprint_version,
      blueprintVersion,
      blueprint: blueprintName
    });
  }
}

interface PhaseSlotPosition {
  phases: ParsedPhase[];
  slots: PhaseSlot[];
  blueprintName: string;
  requestedPhaseIndex: number;
  expectedNextIndex: number;
  expectedSlotIndex: number;
  requestedSlotIndex: number;
  skippedPhases: string[];
  hasDoneLog: boolean;
}

function validateSlotPosition(position: PhaseSlotPosition): PhaseValidationResult {
  const { phases, slots, blueprintName, requestedPhaseIndex, expectedNextIndex, expectedSlotIndex, requestedSlotIndex, skippedPhases, hasDoneLog } = position;
  if (requestedSlotIndex === expectedSlotIndex) {
    return {
      allowed: true,
      message: `Valid: Executing phase ${requestedPhaseIndex + 1} (${phases[requestedPhaseIndex].name})`
    };
  }
  if (requestedSlotIndex < expectedSlotIndex) {
    return {
      allowed: true,
      message: `Valid: Returning to phase ${requestedPhaseIndex + 1} (${phases[requestedPhaseIndex].name})`
    };
  }
  const skippedCount = requestedSlotIndex - expectedSlotIndex;
  const expectedName = expectedNextIndex >= 0 ? phases[expectedNextIndex]?.name : phases[0]?.name;
  const recorded = new Set(skippedPhases);
  const requiredNames = new Set<string>();
  for (const slot of slots) {
    if (slot.index > expectedSlotIndex && slot.index < requestedSlotIndex) {
      for (const phase of slot.phases) {
        requiredNames.add(phase.name);
      }
    }
  }
  if (!hasDoneLog) {
    const expectedSlot = slots.find((slot) => slot.index === expectedSlotIndex);
    if (expectedSlot) {
      for (const phase of expectedSlot.phases) {
        requiredNames.add(phase.name);
      }
    }
  }
  const stale = skippedPhases.filter((name) => !requiredNames.has(name));
  if (stale.length > 0) {
    emit('WARN', 'phase-skip-record', 'skippedPhases entries outside the required set', {
      blueprint: blueprintName,
      attempted: phases[requestedPhaseIndex].name,
      stale,
      required: [...requiredNames]
    });
  }
  const uncovered = [...requiredNames].filter((name) => !recorded.has(name));
  if (uncovered.length === 0) {
    emit('INFO', 'phase-skip-record', 'Forward jump allowed on recorded phase skips', {
      blueprint: blueprintName,
      attempted: phases[requestedPhaseIndex].name,
      recordedSkips: skippedPhases
    });
    return {
      allowed: true,
      message: `Valid: Advancing to phase ${requestedPhaseIndex + 1} (${phases[requestedPhaseIndex].name}) with recorded skips: ${skippedPhases.join(', ')}`
    };
  }
  emit('BLOCK', 'phase-sequence', 'Skipped phases in blueprint sequence', {
    blueprint: blueprintName,
    attempted: phases[requestedPhaseIndex].name,
    expected: expectedName || 'unknown',
    skipped: skippedCount,
    uncovered
  });
  return {
    allowed: false,
    message: `[tamdoma][BLOCK][phase-sequence] Skipped ${skippedCount} phase(s); expected ${expectedName || 'first phase'}; uncovered: ${uncovered.join(', ')}`
  };
}

function validateResolvedTarget(
  state: StateFrontmatter,
  request: PhaseSequenceRequest,
  target: Extract<CanonicalPhaseTargetResolution, { kind: 'resolved' }>,
  phases: ParsedPhase[]
): PhaseValidationResult {
  warnBlueprintVersion(state, target.blueprint);
  if (state.phase && typeof state.current_phase_index === 'number') {
    const savedIndex = state.current_phase_index;
    const indexedName = phases[savedIndex]?.name;
    if (indexedName !== state.phase) {
      const message = 'Saved phase "' + state.phase + '" does not match current_phase_index ' + savedIndex +
        ' (' + (indexedName ? '"' + indexedName + '"' : 'out of range') + ') in blueprint ' + target.blueprint +
        '; run .claude/workflow/scripts/reconcile-phase.ts to realign the saved phase';
      emit('BLOCK', 'phase-sequence', message, {
        blueprint: target.blueprint,
        phase: state.phase,
        current_phase_index: savedIndex,
        indexedPhase: indexedName ?? null
      });
      return { allowed: false, message: '[tamdoma][BLOCK][phase-sequence] ' + message };
    }
  }
  const expectedNextIndex = getCurrentPhaseIndex(state, phases) - 1 + 1;
  const slots = computePhaseSlots(phases);
  const expectedSlot = expectedNextIndex < phases.length
    ? getSlotForPhaseIndex(slots, expectedNextIndex)
    : null;
  const requestedSlot = getSlotForPhaseIndex(slots, target.phaseIndex);
  const expectedSlotIndex = expectedSlot?.index ?? expectedNextIndex;
  const requestedSlotIndex = requestedSlot?.index ?? target.phaseIndex;
  const skippedPhases = request.skippedPhases ?? [];
  const doneLogPath = requestedSlotIndex > expectedSlotIndex
    ? currentPhaseDoneLogPath(state, phases)
    : null;
  if (requestedSlotIndex === expectedSlotIndex + 1) {
    if (doneLogPath) {
      emit('INFO', 'phase-sequence-done-log', 'Next slot allowed: DONE log exists for current phase', {
        blueprint: target.blueprint,
        phase: state.phase,
        requestedPhase: phases[target.phaseIndex].name,
        logPath: doneLogPath
      });
      return {
        allowed: true,
        message: `Valid: Advancing to phase ${target.phaseIndex + 1} (${phases[target.phaseIndex].name}) on DONE log evidence`
      };
    }
    const currentPhaseName = state.phase ?? phases[expectedNextIndex]?.name;
    if (currentPhaseName && skippedPhases.includes(currentPhaseName)) {
      emit('INFO', 'phase-skip-record', 'Next slot allowed: current phase recorded as skipped', {
        blueprint: target.blueprint,
        phase: currentPhaseName,
        requestedPhase: phases[target.phaseIndex].name
      });
      return {
        allowed: true,
        message: `Valid: Advancing to phase ${target.phaseIndex + 1} (${phases[target.phaseIndex].name}) with recorded skip of ${currentPhaseName}`
      };
    }
  }
  return validateSlotPosition({
    phases,
    slots,
    blueprintName: target.blueprint,
    requestedPhaseIndex: target.phaseIndex,
    expectedNextIndex,
    expectedSlotIndex,
    requestedSlotIndex,
    skippedPhases,
    hasDoneLog: doneLogPath !== null
  });
}

export function validatePhaseSequence(request: PhaseSequenceRequest): PhaseValidationResult {
  const stateFile = readValidationState();
  if (stateFile instanceof CanonicalStateReadError) {
    emit('BLOCK', 'phase-sequence-state', stateFile.message, { statePath: stateFile.statePath });
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][phase-sequence-state] ${stateFile.message}`
    };
  }
  if (!stateFile) {
    return missingStateResult(request);
  }
  const state = extractFrontmatter(stateFile.content, stateFile.path);
  if (!state) {
    return { allowed: true, message: 'Could not parse state file' };
  }
  const resetBlock = checkPhaseResetInvariants(state);
  if (resetBlock) {
    return resetBlock;
  }
  const revisionBlock = checkRevisionScope(state, request);
  if (revisionBlock) {
    return revisionBlock;
  }
  const outcome = resolvePhaseTargetFromState(state, stateFile, request);
  const target = outcome.target;
  if (target.kind === 'direct') {
    return { allowed: true, message: 'No blueprint detected - Direct mode' };
  }
  if (target.kind === 'outside-blueprint') {
    return { allowed: true, message: `Skill ${request.skillName?.toLowerCase()} not in blueprint phases` };
  }
  if (target.kind === 'unresolved') {
    return unresolvedTargetResult(target, request);
  }
  return validateResolvedTarget(state, request, target, outcome.phases!);
}

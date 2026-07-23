/**
 * PHASE SEQUENCE VALIDATOR
 *
 * Ensures orchestrator executes blueprint phases in declared order.
 * Applies structured handoff-derived phase targeting for Agent spawns.
 */

import * as fs from 'fs';
import { specPath } from '../infrastructure/paths';
import { emit } from '../infrastructure/hook-logger';
import { normalizeNewlines } from '../infrastructure/frontmatter-utils';
import {
  computePhaseSlots,
  formatInvalidSelection,
  getSlotForPhaseIndex,
  parseBlueprintVersion,
  parseEffectivePhases,
  parseWorkspaceStateSnapshot
} from '../infrastructure/phase-actor';
import type { ParsedPhase, WorkspaceWorkflowState } from '../infrastructure/phase-actor';
let yaml: { load: (str: string) => unknown } | null = null;
try {
  yaml = require('js-yaml');
} catch {
  yaml = {
    load(content: string): Record<string, unknown> {
      const result: Record<string, unknown> = {};
      const lines = content.split('\n');
      for (const line of lines) {
        const match = line.match(/^([^:]+):\s*(.*)$/);
        if (!match) {
          continue;
        }
        let value: unknown = match[2].trim();
        if (value === 'true') value = true;
        else if (value === 'false') value = false;
        else if (value === 'null' || value === '') value = null;
        result[match[1].trim()] = value;
      }
      return result;
    }
  };
}

interface StateFileResult {
  path: string;
  content: string;
}

interface BlueprintPhase {
  name: string;
  skill: string;
  scope?: string | null;
  subroutines?: string[];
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
  subroutine?: string | null;
  workItems?: string[] | null;
  deltaItemsInScope?: string[] | null;
  pageToWrite?: string | string[] | null;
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


const FRONTMATTER_PATTERN = /^---\n([\s\S]*?)\n---/;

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

function extractFrontmatter(content: string): StateFrontmatter | null {
  const normalized = normalizeNewlines(content);
  const match = normalized.match(FRONTMATTER_PATTERN);
  if (!match) {
    return null;
  }

  try {
    return yaml!.load(match[1]) as StateFrontmatter;
  } catch {
    return null;
  }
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
    const index = state.current_phase_index;

    if (state.phase && index >= 0 && index < phases.length && phases[index].name !== state.phase) {
      const remappedIndex = phases.findIndex((phase) => phase.name === state.phase);
      if (remappedIndex >= 0) {
        emit('WARN', 'phase-migration', 'Stale phase index remapped via phase name', {
          staleIndex: index,
          phaseName: state.phase,
          remappedIndex
        });
        return remappedIndex;
      }

      emit('WARN', 'phase-migration', 'Stale phase index and name remap failed - fail closed', {
        staleIndex: index,
        phaseName: state.phase
      });
      return -1;
    }

    return index;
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
  return requestedSkill && phase.skill !== requestedSkill
    ? unresolvedTarget(
        blueprintName,
        'phase-skill-mismatch',
        `Phase "${requestedPhaseName}" uses ${phase.skill}, not ${requestedSkill}`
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
  const state = extractFrontmatter(stateFile.content);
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

function warnUnknownSubroutine(
  target: Extract<CanonicalPhaseTargetResolution, { kind: 'resolved' }>,
  requestedSubroutine: string | null
): void {
  if (requestedSubroutine && Array.isArray(target.phase.subroutines) && !target.phase.subroutines.includes(requestedSubroutine)) {
    emit('WARN', 'subroutine-unknown', 'Subroutine not declared in phase', {
      phase: target.phase.name,
      subroutine: requestedSubroutine,
      available: target.phase.subroutines
    });
  }
}

interface PhaseSlotPosition {
  phases: ParsedPhase[];
  blueprintName: string;
  requestedPhaseIndex: number;
  expectedNextIndex: number;
  expectedSlotIndex: number;
  requestedSlotIndex: number;
}

function validateSlotPosition(position: PhaseSlotPosition): PhaseValidationResult {
  const { phases, blueprintName, requestedPhaseIndex, expectedNextIndex, expectedSlotIndex, requestedSlotIndex } = position;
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
  emit('BLOCK', 'phase-sequence', 'Skipped phases in blueprint sequence', {
    blueprint: blueprintName,
    attempted: phases[requestedPhaseIndex].name,
    expected: expectedName || 'unknown',
    skipped: skippedCount
  });
  return {
    allowed: false,
    message: `[tamdoma][BLOCK][phase-sequence] Skipped ${skippedCount} phase(s); expected ${expectedName || 'first phase'}`
  };
}

function validateResolvedTarget(
  state: StateFrontmatter,
  request: PhaseSequenceRequest,
  target: Extract<CanonicalPhaseTargetResolution, { kind: 'resolved' }>,
  phases: ParsedPhase[]
): PhaseValidationResult {
  warnBlueprintVersion(state, target.blueprint);
  warnUnknownSubroutine(target, request.subroutine || null);
  const expectedNextIndex = getCurrentPhaseIndex(state, phases) - 1 + 1;
  const slots = computePhaseSlots(phases);
  const expectedSlot = expectedNextIndex < phases.length
    ? getSlotForPhaseIndex(slots, expectedNextIndex)
    : null;
  const requestedSlot = getSlotForPhaseIndex(slots, target.phaseIndex);
  return validateSlotPosition({
    phases,
    blueprintName: target.blueprint,
    requestedPhaseIndex: target.phaseIndex,
    expectedNextIndex,
    expectedSlotIndex: expectedSlot?.index ?? expectedNextIndex,
    requestedSlotIndex: requestedSlot?.index ?? target.phaseIndex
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
  const state = extractFrontmatter(stateFile.content);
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

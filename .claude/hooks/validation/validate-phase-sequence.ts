/**
 * PHASE SEQUENCE VALIDATOR
 *
 * Ensures orchestrator executes blueprint phases in declared order.
 * Applies structured handoff-derived phase targeting for Task spawns.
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
  parseWorkspaceStateSnapshot,
  type ParsedPhase
} from '../infrastructure/phase-actor';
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
  phaseName?: string | null;
  scope?: string | null;
  subroutine?: string | null;
  workItems?: string[] | null;
  deltaItemsInScope?: string[] | null;
  pageToWrite?: string | string[] | null;
}


const FRONTMATTER_PATTERN = /^---\n([\s\S]*?)\n---/;

export function findStateFile(): StateFileResult | null {
  const envStatePath = process.env.TAMDOMA_STATE_PATH;
  if (envStatePath && fs.existsSync(envStatePath)) {
    try {
      return {
        path: envStatePath,
        content: fs.readFileSync(envStatePath, 'utf8')
      };
    } catch {
      // Fall through.
    }
  }

  const statePath = specPath('orchestrator', 'state.md');
  if (!fs.existsSync(statePath)) {
    return null;
  }

  try {
    return {
      path: statePath,
      content: fs.readFileSync(statePath, 'utf8')
    };
  } catch {
    return null;
  }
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

function getCurrentPhaseIndex(state: StateFrontmatter, phases: ParsedPhase[]): number {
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

type ValidationStateResult =
  | { kind: 'ready'; stateFile: StateFileResult; state: StateFrontmatter }
  | { kind: 'result'; result: PhaseValidationResult };

interface PhaseSequenceContext {
  state: StateFrontmatter;
  blueprintName: string;
  phases: ParsedPhase[];
}

type PhaseContextResult =
  | { kind: 'ready'; context: PhaseSequenceContext }
  | { kind: 'result'; result: PhaseValidationResult };

type PhaseIndexResult =
  | { kind: 'index'; index: number }
  | { kind: 'result'; result: PhaseValidationResult };

function loadValidationState(request: PhaseSequenceRequest): ValidationStateResult {
  const stateFile = findStateFile();
  if (!stateFile) {
    return { kind: 'result', result: { allowed: true, message: 'No state file found - not in Blueprint mode' } };
  }
  const state = extractFrontmatter(stateFile.content);
  if (!state) {
    return { kind: 'result', result: { allowed: true, message: 'Could not parse state file' } };
  }
  const resetBlock = checkPhaseResetInvariants(state);
  if (resetBlock) {
    return { kind: 'result', result: resetBlock };
  }
  const revisionBlock = checkRevisionScope(state, request);
  return revisionBlock
    ? { kind: 'result', result: revisionBlock }
    : { kind: 'ready', stateFile, state };
}

function loadPhaseSequenceContext(stateFile: StateFileResult, state: StateFrontmatter): PhaseContextResult {
  if (!state.blueprint && !state.schema) {
    return { kind: 'result', result: { allowed: true, message: 'No blueprint detected - Direct mode' } };
  }
  const snapshot = parseWorkspaceStateSnapshot(stateFile.content, stateFile.path);
  if (!snapshot) {
    return { kind: 'result', result: { allowed: true, message: 'Could not parse state file' } };
  }
  const resolution = parseEffectivePhases(snapshot);
  if (resolution.status === 'invalid-selection') {
    const message = formatInvalidSelection(resolution);
    emit('BLOCK', 'phase-sequence', message, {
      blueprint: resolution.blueprint,
      failures: resolution.failures
    });
    return {
      kind: 'result',
      result: { allowed: false, message: `[tamdoma][BLOCK][phase-sequence] ${message}` }
    };
  }
  if (resolution.status === 'unavailable') {
    return { kind: 'result', result: { allowed: true, message: 'Could not load blueprint phases' } };
  }
  const blueprintVersion = parseBlueprintVersion(resolution.blueprint);
  if (state.blueprint_version && blueprintVersion && state.blueprint_version !== blueprintVersion) {
    emit('WARN', 'blueprint-version', 'Blueprint version mismatch - blueprint may have changed since workflow started', {
      stateVersion: state.blueprint_version,
      blueprintVersion,
      blueprint: resolution.blueprint
    });
  }
  return {
    kind: 'ready',
    context: { state, blueprintName: resolution.blueprint, phases: resolution.phases }
  };
}

function resolveNamedPhaseRequest(
  request: PhaseSequenceRequest,
  context: PhaseSequenceContext,
  requestedSkill: string | null
): PhaseIndexResult {
  const phaseName = request.phaseName!;
  const index = context.phases.findIndex((phase) => phase.name === phaseName);
  if (index < 0) {
    emit('BLOCK', 'phase-sequence', 'Phase request references unknown phase', {
      phaseName,
      blueprint: context.blueprintName
    });
    return { kind: 'result', result: { allowed: false, message: `[tamdoma][BLOCK][phase-sequence] Unknown phase "${phaseName}"` } };
  }
  if (requestedSkill && context.phases[index].skill !== requestedSkill) {
    emit('BLOCK', 'phase-sequence', 'Skill does not match declared phase', {
      phase: phaseName,
      expectedSkill: context.phases[index].skill,
      actualSkill: requestedSkill
    });
    return {
      kind: 'result',
      result: { allowed: false, message: `[tamdoma][BLOCK][phase-sequence] Phase "${phaseName}" uses ${context.phases[index].skill}, not ${requestedSkill}` }
    };
  }
  const subroutine = request.subroutine;
  const phase = context.phases[index];
  if (subroutine && Array.isArray(phase.subroutines) && !phase.subroutines.includes(subroutine)) {
    emit('WARN', 'subroutine-unknown', 'Subroutine not declared in phase', {
      phase: phase.name,
      subroutine,
      available: phase.subroutines
    });
  }
  return { kind: 'index', index };
}

function resolveScopedPhaseRequest(
  context: PhaseSequenceContext,
  requestedSkill: string,
  requestedScope: string
): PhaseIndexResult {
  const index = context.phases.findIndex((phase) =>
    phase.skill === requestedSkill && (phase.scope || '').toLowerCase() === requestedScope
  );
  if (index >= 0) {
    return { kind: 'index', index };
  }
  emit('BLOCK', 'phase-sequence', 'Scope request references unknown phase for skill', {
    scope: requestedScope,
    skill: requestedSkill,
    blueprint: context.blueprintName
  });
  return {
    kind: 'result',
    result: { allowed: false, message: `[tamdoma][BLOCK][phase-sequence] Unknown scope “${requestedScope}” for skill ${requestedSkill}` }
  };
}

function resolveSkillPhaseRequest(context: PhaseSequenceContext, requestedSkill: string): PhaseIndexResult {
  const matches = context.phases.filter((phase) => phase.skill === requestedSkill);
  if (matches.length === 0) {
    return { kind: 'result', result: { allowed: true, message: `Skill ${requestedSkill} not in blueprint phases` } };
  }
  if (matches.length > 1) {
    emit('BLOCK', 'phase-sequence', 'Duplicate skill requires phase or scope disambiguation', {
      blueprint: context.blueprintName,
      skill: requestedSkill,
      phases: matches.map((phase) => phase.name)
    });
    return {
      kind: 'result',
      result: {
        allowed: false,
        message: `[tamdoma][BLOCK][phase-sequence] Skill ${requestedSkill} appears in ${matches.length} phases (${matches.map((phase) => phase.name).join(', ')}). Add phase or scope to disambiguate.`
      }
    };
  }
  return { kind: 'index', index: context.phases.indexOf(matches[0]) };
}

function resolveRequestedPhase(request: PhaseSequenceRequest, context: PhaseSequenceContext): PhaseIndexResult {
  const requestedSkill = request.skillName?.toLowerCase() || null;
  if (request.phaseName) {
    return resolveNamedPhaseRequest(request, context, requestedSkill);
  }
  const requestedScope = request.scope?.toLowerCase() || null;
  if (requestedScope && requestedSkill) {
    return resolveScopedPhaseRequest(context, requestedSkill, requestedScope);
  }
  return requestedSkill
    ? resolveSkillPhaseRequest(context, requestedSkill)
    : { kind: 'result', result: { allowed: true, message: 'No handoff-derived phase target provided' } };
}

function validateSlotOrder(context: PhaseSequenceContext, requestedPhaseIndex: number): PhaseValidationResult {
  const statePhaseIndex = getCurrentPhaseIndex(context.state, context.phases);
  const expectedNextIndex = statePhaseIndex;
  const slots = computePhaseSlots(context.phases);
  const expectedSlot = expectedNextIndex < context.phases.length
    ? getSlotForPhaseIndex(slots, expectedNextIndex)
    : null;
  const requestedSlot = getSlotForPhaseIndex(slots, requestedPhaseIndex);
  const expectedSlotIdx = expectedSlot?.index ?? expectedNextIndex;
  const requestedSlotIdx = requestedSlot?.index ?? requestedPhaseIndex;
  if (requestedSlotIdx === expectedSlotIdx) {
    return { allowed: true, message: `Valid: Executing phase ${requestedPhaseIndex + 1} (${context.phases[requestedPhaseIndex].name})` };
  }
  if (requestedSlotIdx < expectedSlotIdx) {
    return { allowed: true, message: `Valid: Returning to phase ${requestedPhaseIndex + 1} (${context.phases[requestedPhaseIndex].name})` };
  }
  if (requestedSlotIdx > expectedSlotIdx) {
    const skippedCount = requestedSlotIdx - expectedSlotIdx;
    const expectedName = expectedNextIndex >= 0 ? context.phases[expectedNextIndex]?.name : context.phases[0]?.name;
    emit('BLOCK', 'phase-sequence', 'Skipped phases in blueprint sequence', {
      blueprint: context.blueprintName,
      attempted: context.phases[requestedPhaseIndex].name,
      expected: expectedName || 'unknown',
      skipped: skippedCount
    });
    return { allowed: false, message: `[tamdoma][BLOCK][phase-sequence] Skipped ${skippedCount} phase(s); expected ${expectedName || 'first phase'}` };
  }
  emit('BLOCK', 'phase-sequence', 'Phase not reachable yet', {
    attempted: context.phases[requestedPhaseIndex].name,
    current: context.phases[expectedNextIndex]?.name || 'unknown'
  });
  return { allowed: false, message: `[tamdoma][BLOCK][phase-sequence] Cannot execute phase "${context.phases[requestedPhaseIndex].name}" yet` };
}

export function validatePhaseSequence(request: PhaseSequenceRequest): PhaseValidationResult {
  const stateResult = loadValidationState(request);
  if (stateResult.kind === 'result') {
    return stateResult.result;
  }
  const contextResult = loadPhaseSequenceContext(stateResult.stateFile, stateResult.state);
  if (contextResult.kind === 'result') {
    return contextResult.result;
  }
  const phaseResult = resolveRequestedPhase(request, contextResult.context);
  return phaseResult.kind === 'result'
    ? phaseResult.result
    : validateSlotOrder(contextResult.context, phaseResult.index);
}

/**
 * PHASE ACTOR RESOLVER
 *
 * Determines who should perform the current workflow phase:
 * - "user"   — human must act (skill: manual + checkpoint: true)
 * - "system" — orchestrator handles it (skill: manual + checkpoint: false)
 * - "skill"  — a named skill handles it
 *
 * Used by:
 * - user-phase-gate rule (blocks Task/Skill spawns during user phases)
 * - validate-orchestrator-work (blocks /.spec/shared/business/ writes during user phases)
 *
 * Fail-open: returns null if state.md missing, not in blueprint mode, or blueprint unreadable.
 */

import * as fs from 'fs';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError, normalizeNewlines } from './frontmatter-utils';
import { readBlueprint } from './blueprint-resolution';
import { repoRoot, resolveInClaude, specPath } from './paths';

// ============================================================================
// Types
// ============================================================================

export type PhaseActor = 'user' | 'system' | 'skill';

export interface ParsedPhase {
  name: string;
  skill: string;
  checkpoint: boolean;
  actor: PhaseActor | null;  // explicit actor field, null if not set
  scope: string | null;
  parallelizable: boolean;   // true when blueprint phase has parallelizable: true
  parallel_with: string | null;  // name of another phase to run concurrently (cohort)
  inputs?: Record<string, unknown>; // optional handoff inputs for this phase
  subroutines?: string[];    // optional callable subroutines for this phase
  browser_packs?: string[];  // optional browser pack ids the phase may invoke
  invokes_blueprint?: string; // optional package-qualified blueprint call target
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
  // 1. Explicit actor takes precedence
  if (phase.actor) {
    return phase.actor;
  }

  // 2-3. Manual skill: infer from checkpoint
  if (phase.skill === 'manual') {
    return phase.checkpoint ? 'user' : 'system';
  }

  // 4. Named skill
  return 'skill';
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

  return frontmatter as Record<string, unknown>;
}

export function parseBlueprintPhases(blueprintName: string): ParsedPhase[] | null {
  const frontmatter = readBlueprintFrontmatter(blueprintName);
  if (!frontmatter) {
    return null;
  }

  const rawPhases = frontmatter.phases;
  if (!Array.isArray(rawPhases)) {
    return null;
  }

  const validActors: PhaseActor[] = ['user', 'system', 'skill'];
  const phases: ParsedPhase[] = [];

  for (const item of rawPhases) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      continue;
    }

    const phase = item as Record<string, unknown>;
    if (typeof phase.name !== 'string' || typeof phase.skill !== 'string') {
      continue;
    }

    const actorValue = typeof phase.actor === 'string' ? phase.actor.toLowerCase() : null;
    const subroutines = Array.isArray(phase.subroutines)
      ? phase.subroutines.filter((value): value is string => typeof value === 'string')
      : [];
    const browserPacks = Array.isArray(phase.browser_packs)
      ? phase.browser_packs.filter((value): value is string => typeof value === 'string')
      : [];
    const inputs = phase.inputs && typeof phase.inputs === 'object' && !Array.isArray(phase.inputs)
      ? phase.inputs as Record<string, unknown>
      : {};

    phases.push({
      name: phase.name,
      skill: phase.skill.toLowerCase(),
      checkpoint: phase.checkpoint === true,
      actor: actorValue && validActors.includes(actorValue as PhaseActor)
        ? actorValue as PhaseActor
        : null,
      scope: typeof phase.scope === 'string' ? phase.scope : null,
      parallelizable: phase.parallelizable === true,
      parallel_with: typeof phase['parallel-with'] === 'string' ? phase['parallel-with'] : null,
      inputs: Object.keys(inputs).length > 0 ? inputs : undefined,
      subroutines: subroutines.length > 0 ? subroutines : undefined,
      browser_packs: browserPacks.length > 0 ? browserPacks : undefined,
      invokes_blueprint: typeof phase.invokes_blueprint === 'string' ? phase.invokes_blueprint : undefined
    });
  }

  return phases.length > 0 ? phases : null;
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
const PHASE_SKILL_CACHE_TTL = 2000; // 2 seconds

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
    const { getSkillByName } = require('./skill-registry');
    if (typeof getSkillByName === 'function') {
      return Boolean(getSkillByName(normalized));
    }
  } catch {
    // Fall back to direct filesystem checks below.
  }

  const flatPath = resolveInClaude(normalized);
  if (fs.existsSync(flatPath)) return true;

  const categories = ['architecture', 'meta', 'design', 'development', 'writing', 'broadcasting', 'testing', 'improvement'];
  return categories.some((category) => {
    const skillPath = resolveInClaude(category, normalized);
    return fs.existsSync(skillPath);
  });
}

/**
 * Get the active blueprint phase skill (if any).
 *
 * Returns the skill mapped to the current phase in the blueprint.
 * Returns null for manual phases, missing state, non-blueprint mode,
 * or phase name inconsistency (fail closed on mismatch).
 */
export function getActivePhaseSkill(): ActivePhaseSkill | null {
  try {
    const statePath = specPath('orchestrator', 'state.md');
    if (!fs.existsSync(statePath)) return null;

    const stateContent = normalizeNewlines(fs.readFileSync(statePath, 'utf8'));
    const stateFmMatch = stateContent.match(/^---\n([\s\S]*?)\n---/);
    if (!stateFmMatch) return null;

    const stateFm = stateFmMatch[1];

    const modeMatch = stateFm.match(/mode:\s*(\S+)/);
    if (!modeMatch || modeMatch[1] !== 'blueprint') return null;

    const blueprintMatch = stateFm.match(/blueprint:\s*(\S+)/);
    if (!blueprintMatch) return null;
    const blueprintName = blueprintMatch[1];

    const indexMatch = stateFm.match(/current_phase_index:\s*(\d+)/);
    if (!indexMatch) return null;
    const currentPhaseIndex = parseInt(indexMatch[1], 10);

    // Check cache
    const cacheKey = `${statePath}:${blueprintName}:${currentPhaseIndex}`;
    if (phaseSkillCache && phaseSkillCache.key === cacheKey &&
        (Date.now() - phaseSkillCache.at) < PHASE_SKILL_CACHE_TTL) {
      return phaseSkillCache.result;
    }

    const phases = parseBlueprintPhases(blueprintName);
    if (!phases || currentPhaseIndex >= phases.length) {
      phaseSkillCache = { key: cacheKey, result: null, at: Date.now() };
      return null;
    }

    const currentPhase = phases[currentPhaseIndex];

    // Fail closed: verify phase name from state.md matches blueprint index
    const phaseMatch = stateFm.match(/phase:\s*(\S+)/);
    if (phaseMatch && phaseMatch[1] !== currentPhase.name) {
      phaseSkillCache = { key: cacheKey, result: null, at: Date.now() };
      return null;
    }

    // Manual phases don't map to a skill
    if (currentPhase.skill === 'manual') {
      phaseSkillCache = { key: cacheKey, result: null, at: Date.now() };
      return null;
    }

    // Fail closed if blueprint references a skill that does not exist.
    if (!hasRegisteredSkill(currentPhase.skill)) {
      phaseSkillCache = { key: cacheKey, result: null, at: Date.now() };
      return null;
    }

    const result: ActivePhaseSkill = {
      skill: currentPhase.skill,
      phase: currentPhase.name,
      phaseIndex: currentPhaseIndex,
      blueprint: blueprintName,
      scope: currentPhase.scope,
    };

    phaseSkillCache = { key: cacheKey, result, at: Date.now() };
    return result;
  } catch {
    return null;
  }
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
 * Returns null (fail-open) if:
 * - state.md doesn't exist
 * - Not in blueprint mode
 * - Blueprint unreadable
 * - current_phase_index missing
 */
export function getCurrentPhaseActor(): PhaseActorResult | null {
  try {
    const statePath = specPath('orchestrator', 'state.md');
    if (!fs.existsSync(statePath)) {
      return null;
    }

    const stateContent = normalizeNewlines(fs.readFileSync(statePath, 'utf8'));
    const stateFmMatch = stateContent.match(/^---\n([\s\S]*?)\n---/);
    if (!stateFmMatch) {
      return null;
    }

    const stateFm = stateFmMatch[1];

    // Must be in blueprint mode
    const modeMatch = stateFm.match(/mode:\s*(\S+)/);
    if (!modeMatch || modeMatch[1] !== 'blueprint') {
      return null;
    }

    // Need blueprint name
    const blueprintMatch = stateFm.match(/blueprint:\s*(\S+)/);
    if (!blueprintMatch) {
      return null;
    }
    const blueprintName = blueprintMatch[1];

    // Need current_phase_index
    const indexMatch = stateFm.match(/current_phase_index:\s*(\d+)/);
    if (!indexMatch) {
      return null;
    }
    const currentPhaseIndex = parseInt(indexMatch[1], 10);

    // Parse blueprint phases
    const phases = parseBlueprintPhases(blueprintName);
    if (!phases || currentPhaseIndex >= phases.length) {
      return null;
    }

    const currentPhase = phases[currentPhaseIndex];
    const actor = resolvePhaseActor(currentPhase);

    return {
      actor,
      phase: currentPhase.name,
      phaseIndex: currentPhaseIndex,
      blueprint: blueprintName,
      reason: currentPhase.actor
        ? `explicit actor: ${actor}`
        : `inferred from skill=${currentPhase.skill}, checkpoint=${currentPhase.checkpoint}`,
    };
  } catch {
    return null;
  }
}

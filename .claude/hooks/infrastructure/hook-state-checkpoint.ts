/**
 * HOOK STATE CHECKPOINT
 *
 * Checkpoint gate lifecycle with state.md pending_checkpoint synchronization,
 * plus deterministic phase advancement. Private module behind the
 * './hook-state' facade.
 */

import * as fs from 'fs';
import { normalizeNewlines } from './frontmatter-utils';
import { emitGitCommitSignal, enqueueGitSignal } from './git-signals';
import { parseBlueprintPhases, computePhaseSlots, getSlotForPhaseIndex } from './phase-actor';
import { readHookState, writeHookState, getStateMdPath } from './hook-state-core';
import type { CheckpointGateState } from './hook-state-core';


// ============================================================================
// CHECKPOINT GATE STATE (Post-Phase Checkpoint Enforcement)
// ============================================================================

/**
 * Sync pending_checkpoint in state.md with checkpoint_gate
 * This provides resume UI coherence - state.md reflects hook-state gate
 */
function syncPendingCheckpointToStateMd(gate: CheckpointGateState | null, status?: string): void {
  try {
    const stateMdPath = getStateMdPath();
    if (!fs.existsSync(stateMdPath)) return;

    let content = fs.readFileSync(stateMdPath, 'utf8');
    // Normalize line endings for consistent parsing
    content = normalizeNewlines(content);

    // Extract frontmatter
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
    if (!frontmatterMatch) return;

    const frontmatter = frontmatterMatch[1];
    const afterFrontmatter = content.slice(frontmatterMatch[0].length);

    if (gate === null) {
      // Clear pending_checkpoint - remove the YAML block if present
      const pendingCheckpointPattern = /\n## Pending Checkpoint[\s\S]*?```yaml\n# Remove this block.*?```/;
      if (pendingCheckpointPattern.test(afterFrontmatter)) {
        const newAfter = afterFrontmatter.replace(pendingCheckpointPattern,
          '\n## Pending Checkpoint\n\nNone - checkpoint resolved.');
        content = `---\n${frontmatter}\n---${newAfter}`;
        fs.writeFileSync(stateMdPath, content);
      }
    } else {
      // Set pending_checkpoint
      const timestamp = new Date().toISOString();
      const pendingYaml = `\`\`\`yaml
# Remove this block when checkpoint is resolved
pending_checkpoint:
  type: post_phase
  severity: standard
  phase: ${gate.phase}
  status: ${status || gate.status}
  context: "Checkpoint for phase ${gate.phase} (skill: ${gate.skill})"
  deliverables: []
  asked_at: ${timestamp}
  resolved_at: null
\`\`\``;

      // Replace existing pending checkpoint section or append
      const pendingSection = `\n## Pending Checkpoint\n\n${pendingYaml}`;
      const pendingPattern = /\n## Pending Checkpoint[\s\S]*?(?=\n## |$)/;

      if (pendingPattern.test(afterFrontmatter)) {
        const newAfter = afterFrontmatter.replace(pendingPattern, pendingSection);
        content = `---\n${frontmatter}\n---${newAfter}`;
      } else {
        // Append before Next Action or at end
        const nextActionPattern = /\n## Next Action/;
        if (nextActionPattern.test(afterFrontmatter)) {
          const newAfter = afterFrontmatter.replace(nextActionPattern, `${pendingSection}\n\n## Next Action`);
          content = `---\n${frontmatter}\n---${newAfter}`;
        }
      }
      fs.writeFileSync(stateMdPath, content);
    }
  } catch (e: any) {
    // Non-fatal: state.md sync is for UX, hook-state is authoritative
    // Use stdout to avoid "hook error" label
    console.log(`[hook-state] pending_checkpoint sync warning: ${e.message}`);
  }
}

/**
 * Set checkpoint gate after a phase with checkpoint:true completes
 * Forces orchestrator to wait for explicit user approval before next phase
 * NO TTL - checkpoint gates persist until user resolves
 */
export function setCheckpointGate({ blueprint, phase, phaseIndex, skill, scope }: {
  blueprint: string;
  phase: string;
  phaseIndex: number;
  skill: string;
  scope?: string;
}): void {
  const state = readHookState();
  state.checkpoint_gate = {
    blueprint,
    phase,
    phaseIndex,
    skill,
    scope: scope || null,  // For duplicate-skill disambiguation
    status: 'awaiting_user', // awaiting_user | reviewing | changes_requested | approved | stopped
    createdAt: Date.now(),
    resolvedAt: null,
    override: null  // Set by UserPromptSubmit when user explicitly overrides
  };
  writeHookState(state);

  // Sync to state.md for resume UI coherence
  syncPendingCheckpointToStateMd(state.checkpoint_gate);
}

/**
 * Get current checkpoint gate state (no TTL - persists until resolved)
 */
export function getCheckpointGate(): CheckpointGateState | null {
  const state = readHookState();
  return state.checkpoint_gate || null;
}

/**
 * Update checkpoint gate status based on user action
 */
export function resolveCheckpointGate({ action }: {
  action: string;
}): CheckpointGateState | null {
  const state = readHookState();
  const gate = state.checkpoint_gate;

  if (!gate) return null;

  const actionMap: Record<string, string> = {
    'approve': 'approved',
    'review': 'reviewing',
    'changes': 'changes_requested',
    'stop': 'stopped'
  };

  gate.status = actionMap[action] || gate.status;
  gate.resolvedAt = Date.now();

  // Only clear gate on approval - other states keep it active
  if (action === 'approve') {
    delete state.checkpoint_gate;
    // Sync to state.md - clear pending_checkpoint
    syncPendingCheckpointToStateMd(null);

    // Git: emit commit signal for checkpoint phase completion + merge if final
    try {
      emitGitCommitSignal({ phase: gate.phase, skill: gate.skill, blueprint: gate.blueprint });

      // Check if this is the final phase — if so, enqueue merge
      const phases = parseBlueprintPhases(gate.blueprint);
      if (phases && gate.phaseIndex + 1 >= phases.length) {
        enqueueGitSignal({ action: 'merge', blueprint: gate.blueprint });
      }
    } catch (gitE) {
      // Non-fatal: git signal emission should never block checkpoint resolution
      console.log(`[hook-state] Git signal warning: ${(gitE as Error).message}`);
    }

    // Deterministic phase advancement: advance frontmatter now that checkpoint is approved
    advancePhase();
  } else {
    state.checkpoint_gate = gate;
    // Sync to state.md - update status
    syncPendingCheckpointToStateMd(gate, actionMap[action]);
  }

  writeHookState(state);
  return gate;
}

/**
 * Clear checkpoint gate (force clear, e.g., for override flows)
 */
export function clearCheckpointGate(): void {
  const state = readHookState();
  delete state.checkpoint_gate;
  writeHookState(state);

  // Sync to state.md - clear pending_checkpoint
  syncPendingCheckpointToStateMd(null);
}

/**
 * Set checkpoint override from explicit user command
 * ONLY accept overrides from UserPromptSubmit, not from Task prompts
 */
export function setCheckpointOverride(overrideType: string): CheckpointGateState | null {
  const state = readHookState();
  if (!state.checkpoint_gate) return null;

  state.checkpoint_gate.override = overrideType;
  state.checkpoint_gate.overrideAt = Date.now();
  writeHookState(state);
  return state.checkpoint_gate;
}

/**
 * Resume from stopped checkpoint state
 * Clears the stopped status and allows workflow to continue
 */
export function resumeCheckpoint(): { resumed: boolean } | null {
  const state = readHookState();
  if (!state.checkpoint_gate) return null;

  if (state.checkpoint_gate.status === 'stopped') {
    // Clear the gate entirely on resume
    delete state.checkpoint_gate;
    writeHookState(state);

    // Sync to state.md - clear pending_checkpoint
    syncPendingCheckpointToStateMd(null);

    return { resumed: true };
  }
  return null;
}

// ============================================================================
// DETERMINISTIC PHASE ADVANCEMENT
// ============================================================================

/**
 * Advance state.md frontmatter to the next phase after completion.
 *
 * Idempotency: only advances if state.phase matches phases[current_phase_index].name.
 * If they disagree (already advanced, or index is stale), returns null (no-op).
 *
 * Called from:
 * - resolveCheckpointGate('approve') — checkpoint phases (7/11 in current blueprint)
 * - posttool hooks — non-checkpoint phases (3/11 in current blueprint)
 */
export function advancePhase(): { advanced: boolean; from: string; to: string } | null {
  const stateMdPath = getStateMdPath();
  if (!fs.existsSync(stateMdPath)) return null;

  const content = normalizeNewlines(fs.readFileSync(stateMdPath, 'utf8'));
  const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) return null;

  const fm = fmMatch[1];
  const mode = fm.match(/mode:\s*(\S+)/)?.[1];
  const blueprint = fm.match(/blueprint:\s*(\S+)/)?.[1];
  const phase = fm.match(/phase:\s*(\S+)/)?.[1];
  const indexStr = fm.match(/current_phase_index:\s*(\d+)/)?.[1];
  if (mode !== 'blueprint' || !blueprint || !phase || !indexStr) return null;

  const phases = parseBlueprintPhases(blueprint);
  if (!phases) return null;

  const idx = parseInt(indexStr, 10);

  // Idempotency: current phase must be in valid range
  if (idx >= phases.length) return null;

  // Slot-aware advancement: skip past all cohort members to the next slot
  const slots = computePhaseSlots(phases);
  const currentSlot = getSlotForPhaseIndex(slots, idx);

  // Verify current phase is in this slot
  if (!currentSlot || phases[idx].name !== phase) return null;

  // Advance to the first phase of the next slot
  const nextSlot = slots.find((s: { index: number }) => s.index === currentSlot.index + 1);
  const nextIdx = nextSlot ? Math.min(...(nextSlot as { phaseIndices: number[] }).phaseIndices) : phases.length;
  const nextPhase = nextIdx < phases.length ? phases[nextIdx].name : 'completed';

  // Atomic: update all fields in one frontmatter rewrite
  let newFm = fm
    .replace(/current_phase_index:\s*\d+/, `current_phase_index: ${nextIdx}`)
    .replace(/phase:\s*\S+/, `phase: ${nextPhase}`);
  if (/active_skill:/.test(newFm)) {
    newFm = newFm.replace(/active_skill:\s*\S*/, 'active_skill:');
  }

  const newContent = content.replace(fmMatch[0], `---\n${newFm}\n---`);
  fs.writeFileSync(stateMdPath, newContent, 'utf8');

  return { advanced: true, from: phase, to: nextPhase };
}

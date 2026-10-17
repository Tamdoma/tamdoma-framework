import type { ParsedHandoff } from '../types';
import { emit } from '../infrastructure/hook-logger';
import { loadGitConfig } from '../infrastructure/git-config';
import { buildDeclaredOutputAuthority, openDeclaredOutputWindow, handoffUnitIds } from '../infrastructure/hook-state';
import { normalizeRepoRelative as normalizePath } from '../infrastructure/paths';
import { captureStepBaseline } from '../infrastructure/step-commit';
import { readEffectivePhaseSnapshot } from '../infrastructure/phase-actor';
import type { WorkIdentity } from '../infrastructure/hook-state-core';

export { buildDeclaredOutputAuthority } from '../infrastructure/hook-state';

export interface DispatchIdentityInput {
  sessionId: string | null;
  toolUseId?: string | undefined;
  skillName: string;
  callerAgentId?: string | undefined;
  callerTranscriptPath?: string | undefined;
}

// The attempt's work identity, fixed at admission from the handoff bytes and
// the live phase snapshot: skill, handoff path, blueprint phase, phase entry
// time and the walk's bindings. A blueprint handoff admitted outside a
// resolved walk carries nulls for the walk fields, so identity equality still
// discriminates the same handoff path across walks.
function workIdentityFor(normalizedHandoffPath: string, handoff: ParsedHandoff, skillName: string): WorkIdentity {
  const read = readEffectivePhaseSnapshot();
  const snapshot = read.kind === 'snapshot' ? read.snapshot : null;
  const blueprintMode = handoff.mode === 'blueprint';
  return {
    skill: skillName,
    handoff_path: normalizedHandoffPath,
    blueprint: blueprintMode && snapshot !== null ? snapshot.blueprint : null,
    bindings: blueprintMode && snapshot !== null ? { ...snapshot.blueprintBindings } : {},
    phase: blueprintMode && typeof handoff.phase === 'string' ? handoff.phase : null,
    phase_entered_at: blueprintMode && snapshot !== null ? snapshot.phaseEnteredAt : null,
    units: handoffUnitIds(handoff).sort()
  };
}

export function openDeclaredOutputAuthority(
  handoffPath: string,
  handoff: ParsedHandoff,
  identity?: DispatchIdentityInput
): void {
  try {
    // Baseline capture runs before the state mutation: git subprocesses stay
    // outside the strict lock. Skipped entirely when git automation is off.
    const normalized = normalizePath(handoffPath);
    const baseline = identity !== undefined && loadGitConfig().enabled
      ? captureStepBaseline(handoff)
      : undefined;
    openDeclaredOutputWindow(
      normalized,
      buildDeclaredOutputAuthority(handoffPath, handoff),
      Date.now(),
      identity ? {
        session_id: identity.sessionId ?? '',
        skill: identity.skillName,
        log_path: typeof handoff.outputs?.log_path === 'string' ? handoff.outputs.log_path : '',
        tool_use_id: identity.toolUseId,
        caller_agent_id: identity.callerAgentId,
        caller_transcript_path: identity.callerTranscriptPath,
        baseline,
        work_identity: workIdentityFor(normalized, handoff, identity.skillName)
      } : undefined
    );
  } catch (error) {
    emit('ERROR', 'declared-output-window', 'Could not open declared-output window; blocking Skill dispatch', {
      handoff_path: handoffPath,
      error: (error as Error).message
    });
    throw error;
  }
}

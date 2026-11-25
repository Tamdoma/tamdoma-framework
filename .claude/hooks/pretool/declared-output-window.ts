import type { ParsedHandoff } from '../types';
import { emit } from '../infrastructure/hook-logger';
import { loadGitConfig } from '../infrastructure/git-config';
import { buildDeclaredOutputAuthority, openDeclaredOutputWindow, handoffUnitIds, callingTranscriptPath } from '../infrastructure/hook-state';
import { stampAdmissionPosition, stampTranscriptPosition } from '../infrastructure/transcript-position';
import { normalizeRepoRelative as normalizePath } from '../infrastructure/paths';
import { normalizeBatchScratchDir } from '../infrastructure/path-security';
import { captureStepBaseline } from '../infrastructure/step-commit';
import { resolveStepOutputs } from '../infrastructure/step-baseline';
import { readEffectivePhaseSnapshot } from '../infrastructure/phase-actor';
import type { SkillDispatch, WorkIdentity } from '../infrastructure/hook-state-core';

export { buildDeclaredOutputAuthority } from '../infrastructure/hook-state';

export interface DispatchIdentityInput {
  sessionId: string | null;
  toolUseId?: string | undefined;
  skillName: string;
  callerAgentId?: string | undefined;
  callerTranscriptPath?: string | undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// The attempt's work identity, fixed at admission from the handoff bytes and
// the live phase snapshot: skill, handoff path, blueprint phase, phase entry
// time and the walk's bindings, plus the handoff facts (id, worker skill,
// mode, route, manifest path, unit-dispatch flag, resolved step outputs) the
// close reads when the handoff file is gone. A blueprint handoff admitted
// outside a resolved walk carries nulls for the walk fields, so identity
// equality still discriminates the same handoff path across walks.
function workIdentityFor(normalizedHandoffPath: string, handoff: ParsedHandoff, skillName: string): WorkIdentity {
  const read = readEffectivePhaseSnapshot();
  const snapshot = read.kind === 'snapshot' ? read.snapshot : null;
  const blueprintMode = handoff.mode === 'blueprint';
  const work = handoff.work;
  const manifestPath = handoff.inputs?.manifest_path;
  const scratchDir: string | undefined = handoff.outputs?.scratch_dir;
  return {
    skill: skillName,
    handoff_path: normalizedHandoffPath,
    blueprint: blueprintMode && snapshot !== null ? snapshot.blueprint : null,
    bindings: blueprintMode && snapshot !== null ? { ...snapshot.blueprintBindings } : {},
    phase: blueprintMode && typeof handoff.phase === 'string' ? handoff.phase : null,
    phase_entered_at: blueprintMode && snapshot !== null ? snapshot.phaseEnteredAt : null,
    units: handoffUnitIds(handoff).sort(),
    handoff_id: typeof handoff.id === 'string' ? handoff.id : undefined,
    worker_skill: handoff.skill,
    mode: handoff.mode === 'blueprint' || handoff.mode === 'direct' ? handoff.mode : undefined,
    route: typeof handoff.route === 'string' ? handoff.route : undefined,
    manifest_path: typeof manifestPath === 'string' ? manifestPath : undefined,
    unit_dispatch: isRecord(work) && Array.isArray(work.items) && work.items.length > 0 && typeof manifestPath === 'string',
    step_outputs: resolveStepOutputs(handoff),
    scratch_dir: scratchDir === undefined ? undefined : normalizeBatchScratchDir(scratchDir) ?? undefined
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
    // The admission stamp: the resolved calling transcript and its size now
    // (the tool_use line just landed), stamped outside the lock. Null when
    // the path is unreadable; unavailable when none resolves at all.
    const resolvedTranscript = identity !== undefined
      ? callingTranscriptPath(
        { session_id: identity.sessionId ?? '', caller_agent_id: identity.callerAgentId, caller_transcript_path: identity.callerTranscriptPath } as SkillDispatch,
        {})
      : null;
    const admissionStamp = resolvedTranscript === null
      ? null
      : (identity !== undefined && identity.toolUseId !== undefined
          ? stampAdmissionPosition(resolvedTranscript, identity.toolUseId)
          : stampTranscriptPosition(resolvedTranscript));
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
        transcript_path: resolvedTranscript,
        admission_position: admissionStamp,
        transcript_unavailable: resolvedTranscript === null || admissionStamp === null,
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

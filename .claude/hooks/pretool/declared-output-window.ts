import type { ParsedHandoff } from '../types';
import { emit } from '../infrastructure/hook-logger';
import { loadGitConfig } from '../infrastructure/git-config';
import { buildDeclaredOutputAuthority, openDeclaredOutputWindow } from '../infrastructure/hook-state';
import { normalizeRepoRelative as normalizePath } from '../infrastructure/paths';
import { captureStepBaseline } from '../infrastructure/step-commit';

export { buildDeclaredOutputAuthority } from '../infrastructure/hook-state';

export interface DispatchIdentityInput {
  sessionId: string | null;
  toolUseId?: string | undefined;
  skillName: string;
  callerAgentId?: string | undefined;
  callerTranscriptPath?: string | undefined;
}

export function openDeclaredOutputAuthority(
  handoffPath: string,
  handoff: ParsedHandoff,
  identity?: DispatchIdentityInput
): void {
  try {
    // Baseline capture runs before the state mutation: git subprocesses stay
    // outside the strict lock. Skipped entirely when git automation is off.
    const baseline = identity !== undefined && loadGitConfig().enabled
      ? captureStepBaseline(handoff)
      : undefined;
    openDeclaredOutputWindow(
      normalizePath(handoffPath),
      buildDeclaredOutputAuthority(handoffPath, handoff),
      Date.now(),
      identity ? {
        session_id: identity.sessionId ?? '',
        skill: identity.skillName,
        log_path: typeof handoff.outputs?.log_path === 'string' ? handoff.outputs.log_path : '',
        tool_use_id: identity.toolUseId,
        caller_agent_id: identity.callerAgentId,
        caller_transcript_path: identity.callerTranscriptPath,
        baseline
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

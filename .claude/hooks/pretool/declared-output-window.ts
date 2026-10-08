import type { ParsedHandoff } from '../types';
import { emit } from '../infrastructure/hook-logger';
import { buildDeclaredOutputAuthority, openDeclaredOutputWindow } from '../infrastructure/hook-state';
import { normalizeRepoRelative as normalizePath } from '../infrastructure/paths';

export { buildDeclaredOutputAuthority } from '../infrastructure/hook-state';

export interface DispatchIdentityInput {
  sessionId: string | null;
  toolUseId?: string | undefined;
  skillName: string;
}

export function openDeclaredOutputAuthority(
  handoffPath: string,
  handoff: ParsedHandoff,
  identity?: DispatchIdentityInput
): void {
  try {
    openDeclaredOutputWindow(
      normalizePath(handoffPath),
      buildDeclaredOutputAuthority(handoffPath, handoff),
      Date.now(),
      identity ? {
        session_id: identity.sessionId ?? '',
        skill: identity.skillName,
        log_path: typeof handoff.outputs?.log_path === 'string' ? handoff.outputs.log_path : '',
        tool_use_id: identity.toolUseId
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

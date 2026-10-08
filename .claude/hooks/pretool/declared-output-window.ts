import type { ParsedHandoff } from '../types';
import { emit } from '../infrastructure/hook-logger';
import { openDeclaredOutputWindow } from '../infrastructure/hook-state';
import { normalizeRepoRelative as normalizePath } from '../infrastructure/paths';

type DeclaredOutputHandoff = ParsedHandoff;

interface DeclaredOutputAuthority {
  handoff_path: string;
  exact_paths: string[];
  directory_roots: string[];
  business_paths: string[];
}

function normalizeDirectoryRoot(filePath: string): string {
  return normalizePath(filePath).replace(/\/+$/, '');
}

export function buildDeclaredOutputAuthority(
  handoffPath: string,
  handoff: DeclaredOutputHandoff
): DeclaredOutputAuthority {
  const exactPaths = [handoff.outputs.log_path]
    .filter((value): value is string => typeof value === 'string')
    .map(normalizePath);
  const directoryRoots = typeof handoff.outputs.deliverable_dir === 'string'
    ? [normalizeDirectoryRoot(handoff.outputs.deliverable_dir)]
    : [];

  return {
    handoff_path: handoffPath,
    exact_paths: exactPaths,
    directory_roots: directoryRoots,
    business_paths: (handoff.outputs.business_paths ?? []).map(normalizePath)
  };
}

export interface DispatchIdentityInput {
  sessionId: string | null;
  toolUseId?: string | undefined;
  skillName: string;
}

export function openDeclaredOutputAuthority(
  handoffPath: string,
  handoff: DeclaredOutputHandoff,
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

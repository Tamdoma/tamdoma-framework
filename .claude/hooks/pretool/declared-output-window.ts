import type { ParsedHandoff } from '../types';
import { emit } from '../infrastructure/hook-logger';
import { openDeclaredOutputWindow } from '../infrastructure/hook-state';
import { normalizeRepoRelative as normalizePath } from '../infrastructure/paths';

type DeclaredOutputHandoff = ParsedHandoff;

interface DeclaredOutputAuthority {
  handoff_path: string;
  exact_paths: string[];
  directory_roots: string[];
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
    directory_roots: directoryRoots
  };
}

export function openDeclaredOutputAuthority(
  handoffPath: string,
  handoff: DeclaredOutputHandoff
): void {
  try {
    openDeclaredOutputWindow(
      normalizePath(handoffPath),
      buildDeclaredOutputAuthority(handoffPath, handoff)
    );
  } catch (error) {
    emit('ERROR', 'declared-output-window', 'Could not open declared-output window; blocking Skill dispatch', {
      handoff_path: handoffPath,
      error: (error as Error).message
    });
    throw error;
  }
}

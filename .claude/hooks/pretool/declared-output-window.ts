import * as path from 'path';
import type { ParsedHandoff } from '../types';
import type { HandoffObject } from '../types/contracts';
import { emit } from '../infrastructure/hook-logger';
import { openDeclaredOutputWindow } from '../infrastructure/hook-state';
import { activeManifestEntries, resolveEffectiveInputManifest } from '../validation/validate-handoff-schema';
import { normalizeRepoRelative as normalizePath } from '../infrastructure/paths';

interface DeclaredOutputHandoff extends ParsedHandoff {
  verified_inputs?: string[];
}

interface DeclaredOutputAuthority {
  handoff_path: string;
  exact_paths: string[];
  directory_roots: string[];
}

function normalizeDirectoryRoot(filePath: string): string {
  return normalizePath(filePath).replace(/\/+$/, '');
}

function resolveQualifiedRunRoot(handoff: DeclaredOutputHandoff): string | null {
  if (handoff.outputs.deliverable_dir) return null;

  const runPath = handoff.inputs.run_path;
  if (typeof runPath !== 'string') return null;
  if (!handoff.verified_inputs?.includes('run_path')) return null;

  const deliverablePath = handoff.outputs.deliverable_path;
  if (typeof deliverablePath !== 'string') return null;

  const manifestHandoff = handoff as unknown as HandoffObject;
  const manifest = resolveEffectiveInputManifest(manifestHandoff);
  if (!manifest) return null;

  const runPathDeclared = activeManifestEntries(manifestHandoff, manifest).some(
    (entry) => entry.key === 'run_path' && entry.type === 'path'
  );
  if (!runPathDeclared) return null;

  const normalizedRunPath = normalizeDirectoryRoot(runPath);
  const normalizedDeliverablePath = normalizePath(deliverablePath);
  return normalizedRunPath === path.posix.dirname(normalizedDeliverablePath)
    ? normalizedRunPath
    : null;
}

export function buildDeclaredOutputAuthority(
  handoffPath: string,
  handoff: DeclaredOutputHandoff
): DeclaredOutputAuthority {
  const exactPaths = [handoff.outputs.log_path, handoff.outputs.deliverable_path]
    .filter((value): value is string => typeof value === 'string')
    .map(normalizePath);
  const directoryRoots = typeof handoff.outputs.deliverable_dir === 'string'
    ? [normalizeDirectoryRoot(handoff.outputs.deliverable_dir)]
    : [];
  const qualifiedRunRoot = resolveQualifiedRunRoot(handoff);
  if (qualifiedRunRoot) directoryRoots.push(qualifiedRunRoot);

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
    emit('ERROR', 'declared-output-window', 'Could not open declared-output window; blocking Agent dispatch', {
      handoff_path: handoffPath,
      error: (error as Error).message
    });
    throw error;
  }
}

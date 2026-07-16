import * as path from 'path';
import type { ParsedHandoff } from '../types';
import type { HandoffObject } from '../types/contracts';
import { emit } from '../infrastructure/hook-logger';
import { openDeclaredOutputWindow } from '../infrastructure/hook-state';
import { activeManifestEntries, resolveEffectiveInputManifest } from '../validation/validate-handoff-schema';
import { normalizePath } from '../validation/validate-orchestrator-work';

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
  const manifestHandoff = handoff as unknown as HandoffObject;
  const manifest = resolveEffectiveInputManifest(manifestHandoff);
  const runPath = handoff.inputs.run_path;
  const deliverablePath = handoff.outputs.deliverable_path;
  const runPathDeclared = manifest
    ? activeManifestEntries(manifestHandoff, manifest).some(
      (entry) => entry.key === 'run_path' && entry.type === 'path'
    )
    : false;
  const normalizedRunPath = typeof runPath === 'string' ? normalizeDirectoryRoot(runPath) : null;
  const normalizedDeliverablePath = typeof deliverablePath === 'string'
    ? normalizePath(deliverablePath)
    : null;

  if (
    !handoff.outputs.deliverable_dir
    && runPathDeclared
    && normalizedRunPath
    && handoff.verified_inputs?.includes('run_path')
    && normalizedDeliverablePath
    && normalizedRunPath === path.posix.dirname(normalizedDeliverablePath)
  ) {
    directoryRoots.push(normalizedRunPath);
  }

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
    emit('ERROR', 'declared-output-window', 'Could not open declared-output window; blocking Task dispatch', {
      handoff_path: handoffPath,
      error: (error as Error).message
    });
    throw error;
  }
}

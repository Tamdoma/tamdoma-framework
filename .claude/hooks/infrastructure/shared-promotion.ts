import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { emit } from './hook-logger';
import {
  activeWorkspace,
  normalizePath,
  repoRoot,
  resolveInRepo,
  sharedDeliverablePath,
  workspaceSpecRelative
} from './paths';
import { parseHandoffFile } from './handoff';
import { getSkillByName } from './skill-registry';
import {
  declaredOutputShape,
  loadSubroutineOutputsWritten,
  normalizeDeclaredOutputPath,
  outputPathSatisfiesDeclaredPath,
  substituteTemplateSegments
} from './subroutine-registry';
import { collectObligations, obligationSatisfied } from './deliverable-verification';
import { resolveHandoffRouteEntries } from './handoff-route';
import type { OutputsWrittenEntry } from './subroutine-registry';
import type { ParsedHandoff } from '../types';

export type OutputOwnership = 'workspace' | 'shared';
export type OwnershipSource = 'subroutine' | 'subroutine-conflict' | 'skill-manifest' | 'default';

interface OwnershipResolution {
  ownership: OutputOwnership;
  source: OwnershipSource;
}

interface CanonicalDeliverableRoots {
  category: string;
  name: string;
  localRootRelative: string;
  sharedRootRelative: string;
  localRootPath: string;
  sharedRootPath: string;
}

export interface PromotionResult {
  attempted: boolean;
  promoted: boolean;
  alreadyPromoted: boolean;
  localRootRelative?: string;
  sharedRootRelative?: string;
  sharedRootPath?: string;
  error?: string;
}

function normalizeOwnership(value: unknown): OutputOwnership | null {
  return value === 'workspace' || value === 'shared' ? value : null;
}

function getPrimaryDeliverablePath(handoff: ParsedHandoff | null | undefined): string | null {
  if (!handoff?.outputs) return null;
  if (typeof handoff.outputs.deliverable_dir === 'string' && handoff.outputs.deliverable_dir.trim() !== '') {
    return handoff.outputs.deliverable_dir;
  }
  return null;
}

function matchSubroutineOwnership(handoff: ParsedHandoff, outputsWritten: OutputsWrittenEntry[]): OutputOwnership | null {
  const targetPath = getPrimaryDeliverablePath(handoff);
  if (!targetPath || outputsWritten.length === 0) {
    return null;
  }

  const ownedEntries = outputsWritten.filter((entry) => normalizeOwnership(entry.ownership) !== null);

  for (const entry of ownedEntries) {
    if (typeof entry.path !== 'string' || entry.path.trim() === '') continue;
    const resolvedTemplate = substituteTemplateSegments(entry.path, handoff.inputs);
    const shape = declaredOutputShape(entry.path);

    if (outputPathSatisfiesDeclaredPath(resolvedTemplate, shape, targetPath)) {
      return normalizeOwnership(entry.ownership);
    }
  }

  if (ownedEntries.length === 1) {
    return normalizeOwnership(ownedEntries[0].ownership);
  }

  const distinct = new Set(
    ownedEntries
      .map((entry) => normalizeOwnership(entry.ownership))
      .filter((value): value is OutputOwnership => value !== null)
  );

  return distinct.size === 1 ? Array.from(distinct)[0] : null;
}

export function resolveEffectiveOwnership(
  handoff: ParsedHandoff,
  skillNameOverride?: string
): OwnershipResolution {
  const skillName = (skillNameOverride || handoff.skill || '').toLowerCase();
  const subroutineEntries = resolveHandoffRouteEntries(handoff, skillName).entries;

  if (skillName && subroutineEntries.length > 0) {
    const subroutineOwnerships = subroutineEntries
      .map((entry) => matchSubroutineOwnership(handoff, loadSubroutineOutputsWritten(skillName, entry)))
      .filter((ownership): ownership is OutputOwnership => ownership !== null);
    const distinctOwnerships = new Set(subroutineOwnerships);

    if (distinctOwnerships.size > 1) {
      return { ownership: 'workspace', source: 'subroutine-conflict' };
    }

    if (distinctOwnerships.size === 1) {
      return { ownership: Array.from(distinctOwnerships)[0], source: 'subroutine' };
    }
  }

  if (skillName) {
    const skillInfo = getSkillByName(skillName);
    if (skillInfo?.outputScope === 'shared') {
      return { ownership: 'shared', source: 'skill-manifest' };
    }
  }

  return { ownership: 'workspace', source: 'default' };
}

export function prepareHandoffOwnershipForExecution(
  inputPath: string,
  skillNameOverride?: string
): { handoff: ParsedHandoff; fullPath: string } | null {
  const parsed = parseHandoffFile(inputPath);
  if (!parsed) return null;

  const { handoff, fullPath } = parsed;
  if (!handoff.outputs) {
    return parsed;
  }

  const resolved = resolveEffectiveOwnership(handoff, skillNameOverride);
  if (resolved.source === 'subroutine-conflict') {
    emit(
      'WARN',
      'cross-entry-ownership-conflict',
      'Selected subroutines declare conflicting output ownership; handoff ownership was not changed',
      {
        handoff: normalizePath(inputPath)
      }
    );
    return parsed;
  }

  emit(
    'INFO',
    'handoff-ownership-resolved',
    `Resolved handoff output ownership as ${resolved.ownership} from ${resolved.source}`,
    {
      handoff: normalizePath(inputPath),
      ownership: resolved.ownership,
      source: resolved.source
    }
  );

  return { handoff, fullPath };
}

export function deriveSharedDeliverableRoots(deliverablePath: string): CanonicalDeliverableRoots | null {
  const workspace = activeWorkspace();
  if (!workspace) {
    return null;
  }

  const normalized = normalizePath(deliverablePath).replace(/^\/+/, '').replace(/\/+$/, '');
  const workspaceRoot = workspaceSpecRelative();
  const prefix = `${workspaceRoot}/deliverables/`;
  if (!normalized.startsWith(prefix)) {
    return null;
  }

  const remainder = normalized.slice(prefix.length);
  const segments = remainder.split('/').filter(Boolean);
  if (segments.length < 2) {
    return null;
  }

  const [category, name] = segments;
  const localRootRelative = `${workspaceRoot}/deliverables/${category}/${name}`;
  const sharedRootRelative = normalizePath(
    path.relative(repoRoot(), sharedDeliverablePath(category, name))
  ).replace(/\/+$/, '');

  return {
    category,
    name,
    localRootRelative,
    sharedRootRelative,
    localRootPath: resolveInRepo(localRootRelative),
    sharedRootPath: resolveInRepo(sharedRootRelative)
  };
}

interface PromotionRecord {
  originalPath: string;
}

/**
 * Read the promotion record at a shared root. Returns null when the record is
 * missing or does not parse as a mapping; a parsed record exposes the raw
 * original_path string (empty when the field is absent or non-string).
 */
function readPromotionRecord(sharedRootPath: string): PromotionRecord | null {
  const recordPath = path.join(sharedRootPath, 'promotion.yaml');
  if (!fs.existsSync(recordPath)) {
    return null;
  }

  try {
    const parsed = yaml.load(fs.readFileSync(recordPath, 'utf8'));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return null;
    }
    const originalPath = (parsed as Record<string, unknown>).original_path;
    return { originalPath: typeof originalPath === 'string' ? originalPath : '' };
  } catch {
    return null;
  }
}

/**
 * Canonical local/shared roots for a deliverable path, but only when a
 * promotion record at the shared root names this local root. Callers use
 * this as the read-only probe that backs the verifier's shared-root remap;
 * a missing, unparsable, or foreign record yields null.
 */
export function validatedPromotionRoots(
  deliverablePath: string
): { localRootRelative: string; sharedRootRelative: string } | null {
  const roots = deriveSharedDeliverableRoots(deliverablePath);
  if (!roots) {
    return null;
  }

  const record = readPromotionRecord(roots.sharedRootPath);
  if (!record?.originalPath) {
    return null;
  }

  return normalizeDeclaredOutputPath(record.originalPath) === normalizeDeclaredOutputPath(roots.localRootRelative)
    ? { localRootRelative: roots.localRootRelative, sharedRootRelative: roots.sharedRootRelative }
    : null;
}

function writePromotionMetadata(localRootPath: string, localRootRelative: string): void {
  const workspace = activeWorkspace() || '';
  const promotionYaml = [
    'promoted_from: ' + workspace,
    'promoted_at: ' + new Date().toISOString(),
    'promoted_by: shared-promotion-automation',
    'artifact_kind: directory',
    'original_path: ' + normalizePath(localRootRelative).replace(/\/+$/, '') + '/',
    'consumers: []',
    ''
  ].join('\n');
  fs.writeFileSync(path.join(localRootPath, 'promotion.yaml'), promotionYaml, 'utf8');
}

function writeForwardingMarker(localRootPath: string, sharedRootRelative: string): void {
  fs.mkdirSync(localRootPath, { recursive: true });
  fs.writeFileSync(
    path.join(localRootPath, 'promoted-to.txt'),
    `promoted-to: ${normalizePath(sharedRootRelative).replace(/\/+$/, '')}/\n`,
    'utf8'
  );
}

function ensureSharedPromotion(roots: CanonicalDeliverableRoots): Error | null {
  if (!fs.existsSync(roots.localRootPath)) {
    return new Error(`Local deliverable root not found: ${roots.localRootRelative}`);
  }

  if (fs.existsSync(roots.sharedRootPath)) {
    return new Error(`Shared deliverable root already exists: ${roots.sharedRootRelative}`);
  }

  if (!fs.existsSync(path.join(roots.localRootPath, 'promotion.yaml'))) {
    writePromotionMetadata(roots.localRootPath, roots.localRootRelative);
  }
  fs.mkdirSync(path.dirname(roots.sharedRootPath), { recursive: true });
  fs.renameSync(roots.localRootPath, roots.sharedRootPath);
  writeForwardingMarker(roots.localRootPath, roots.sharedRootRelative);

  return null;
}

export function promoteSharedDeliverableForHandoff(inputPath: string, logPath?: string): PromotionResult {
  const parsed = parseHandoffFile(inputPath);
  if (!parsed) {
    return { attempted: false, promoted: false, alreadyPromoted: false, error: `Could not read handoff: ${inputPath}` };
  }

  const handoff = parsed.handoff;
  if (resolveEffectiveOwnership(handoff).ownership !== 'shared') {
    return { attempted: false, promoted: false, alreadyPromoted: false };
  }

  const deliverablePath = getPrimaryDeliverablePath(handoff);
  if (!deliverablePath) {
    return { attempted: true, promoted: false, alreadyPromoted: false, error: 'Shared ownership requires a primary deliverable path or directory' };
  }

  const roots = deriveSharedDeliverableRoots(deliverablePath);
  if (!roots) {
    return {
      attempted: true,
      promoted: false,
      alreadyPromoted: false,
      error: `Non-canonical shared deliverable path: ${deliverablePath}`
    };
  }

  if (fs.existsSync(roots.sharedRootPath)) {
    const record = readPromotionRecord(roots.sharedRootPath);
    if (record === null) {
      return {
        attempted: true,
        promoted: false,
        alreadyPromoted: false,
        localRootRelative: roots.localRootRelative,
        sharedRootRelative: roots.sharedRootRelative,
        sharedRootPath: roots.sharedRootPath,
        error: 'Shared deliverable root exists without a readable promotion record: '
          + roots.sharedRootRelative + ' (local root: ' + roots.localRootRelative + ')'
      };
    }
    if (normalizeDeclaredOutputPath(record.originalPath) !== normalizeDeclaredOutputPath(roots.localRootRelative)) {
      return {
        attempted: true,
        promoted: false,
        alreadyPromoted: false,
        localRootRelative: roots.localRootRelative,
        sharedRootRelative: roots.sharedRootRelative,
        sharedRootPath: roots.sharedRootPath,
        error: 'Shared deliverable record names a different origin: '
          + roots.sharedRootRelative + ' (local root: ' + roots.localRootRelative + ')'
      };
    }

    const missingArtifacts = collectObligations(logPath ?? null, handoff, (handoff.skill || '').toLowerCase())
      .obligations
      .filter((obligation) => !obligationSatisfied(
        obligation,
        { localRootRelative: roots.localRootRelative, sharedRootRelative: roots.sharedRootRelative }
      ));
    if (missingArtifacts.length > 0) {
      return {
        attempted: true,
        promoted: false,
        alreadyPromoted: false,
        localRootRelative: roots.localRootRelative,
        sharedRootRelative: roots.sharedRootRelative,
        sharedRootPath: roots.sharedRootPath,
        error: 'Shared deliverable is missing required artifacts under ' + roots.sharedRootRelative
          + ': ' + missingArtifacts.map((obligation) => obligation.path).join(', ')
      };
    }

    writeForwardingMarker(roots.localRootPath, roots.sharedRootRelative);
    return {
      attempted: true,
      promoted: false,
      alreadyPromoted: true,
      localRootRelative: roots.localRootRelative,
      sharedRootRelative: roots.sharedRootRelative,
      sharedRootPath: roots.sharedRootPath
    };
  }

  const promotionError = ensureSharedPromotion(roots);
  if (promotionError) {
    emit(
      'WARN',
      'shared-promotion-failed',
      `Shared promotion failed for ${roots.localRootRelative}: ${promotionError.message}`,
      {
        handoff: normalizePath(inputPath),
        local_root: roots.localRootRelative,
        shared_root: roots.sharedRootRelative
      }
    );
    return {
      attempted: true,
      promoted: false,
      alreadyPromoted: false,
      localRootRelative: roots.localRootRelative,
      sharedRootRelative: roots.sharedRootRelative,
      sharedRootPath: roots.sharedRootPath,
      error: promotionError.message
    };
  }

  emit(
    'INFO',
    'shared-promotion-complete',
    `Promoted shared deliverable ${roots.localRootRelative} -> ${roots.sharedRootRelative}`,
    {
      handoff: normalizePath(inputPath),
      local_root: roots.localRootRelative,
      shared_root: roots.sharedRootRelative
    }
  );

  return {
    attempted: true,
    promoted: true,
    alreadyPromoted: false,
    localRootRelative: roots.localRootRelative,
    sharedRootRelative: roots.sharedRootRelative,
    sharedRootPath: roots.sharedRootPath
  };
}

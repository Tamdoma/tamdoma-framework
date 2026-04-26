import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { emit } from './hook-logger';
import { extractFrontmatter, isFrontmatterError } from './frontmatter-utils';
import {
  activeWorkspace,
  normalizePath,
  repoRoot,
  resolveInClaude,
  resolveInRepo,
  sharedDeliverablePath,
  workspaceSpecRelative
} from './paths';
import { parseHandoffFile } from './handoff';
import { getSkillByName } from './skill-registry';
import { getCanonicalSubroutines } from './subroutine-registry';
import type { ParsedHandoff } from '../types';

export type OutputOwnership = 'workspace' | 'shared';
export type OwnershipSource = 'subroutine' | 'subroutine-conflict' | 'skill' | 'skill-manifest' | 'default';

interface OutputsWrittenEntry {
  path?: unknown;
  ownership?: unknown;
  description?: unknown;
}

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

interface PromotionResult {
  attempted: boolean;
  promoted: boolean;
  alreadyPromoted: boolean;
  localRootRelative?: string;
  sharedRootRelative?: string;
  error?: string;
}

function normalizeOwnership(value: unknown): OutputOwnership | null {
  if (value === 'workspace' || value === 'shared') {
    return value;
  }
  return null;
}

function getPrimaryDeliverablePath(handoff: ParsedHandoff | null | undefined): string | null {
  if (!handoff?.outputs) return null;
  if (typeof handoff.outputs.deliverable_dir === 'string' && handoff.outputs.deliverable_dir.trim() !== '') {
    return handoff.outputs.deliverable_dir;
  }
  if (typeof handoff.outputs.deliverable_path === 'string' && handoff.outputs.deliverable_path.trim() !== '') {
    return handoff.outputs.deliverable_path;
  }
  return null;
}

function substituteTemplateSegments(templatePath: string, handoff: ParsedHandoff): string {
  return templatePath.replace(/\[([^\]]+)\]/g, (match: string, rawKey: string) => {
    const key = rawKey.trim();
    const value = handoff.inputs?.[key];
    return typeof value === 'string' && value.trim() !== '' ? value : match;
  });
}

function loadSubroutineOutputsWritten(skillName: string, subroutineId: string): OutputsWrittenEntry[] {
  const subroutinePath = resolveInClaude('skills', skillName, 'subroutines', `${subroutineId}.md`);
  if (!fs.existsSync(subroutinePath)) {
    return [];
  }

  try {
    const content = fs.readFileSync(subroutinePath, 'utf8');
    const fm = extractFrontmatter(content);
    if (!fm || isFrontmatterError(fm)) {
      return [];
    }
    return Array.isArray(fm.outputs_written) ? fm.outputs_written as OutputsWrittenEntry[] : [];
  } catch {
    return [];
  }
}

function matchSubroutineOwnership(handoff: ParsedHandoff, outputsWritten: OutputsWrittenEntry[]): OutputOwnership | null {
  const targetPath = getPrimaryDeliverablePath(handoff);
  if (!targetPath || outputsWritten.length === 0) {
    return null;
  }

  const normalizedTarget = normalizePath(targetPath).replace(/\/+$/, '');
  const ownedEntries = outputsWritten.filter((entry) => normalizeOwnership(entry.ownership) !== null);

  for (const entry of ownedEntries) {
    if (typeof entry.path !== 'string' || entry.path.trim() === '') continue;
    const resolvedTemplate = substituteTemplateSegments(entry.path, handoff);
    const normalizedTemplate = normalizePath(resolvedTemplate).replace(/\/+$/, '');
    if (!normalizedTemplate) continue;

    if (normalizedTarget === normalizedTemplate || normalizedTarget.startsWith(`${normalizedTemplate}/`)) {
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
  const subroutineEntries = getCanonicalSubroutines(handoff).entries;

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

  const skillOwnership = normalizeOwnership(handoff.outputs?.ownership);
  if (skillOwnership) {
    return { ownership: skillOwnership, source: 'skill' };
  }

  if (skillName) {
    const skillInfo = getSkillByName(skillName);
    if (skillInfo?.outputScope === 'shared') {
      return { ownership: 'shared', source: 'skill-manifest' };
    }
  }

  return { ownership: 'workspace', source: 'default' };
}

function writeHandoffFile(fullPath: string, handoff: ParsedHandoff): void {
  fs.writeFileSync(fullPath, `${JSON.stringify(handoff, null, 2)}\n`, 'utf8');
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

  const prior = normalizeOwnership(handoff.outputs.ownership);
  handoff.outputs.ownership = resolved.ownership;

  if (prior !== resolved.ownership) {
    writeHandoffFile(fullPath, handoff);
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

function readPromotedMarker(localRootPath: string): string | null {
  const markerPath = path.join(localRootPath, 'promoted-to.txt');
  if (!fs.existsSync(markerPath)) {
    return null;
  }

  const content = fs.readFileSync(markerPath, 'utf8').trim();
  if (!content.startsWith('promoted-to:')) {
    return null;
  }

  return normalizePath(content.slice('promoted-to:'.length)).replace(/^\/+/, '').replace(/\/+$/, '');
}

function isGitTracked(relativePath: string): boolean {
  const result = spawnSync('git', ['ls-files', '--', relativePath], {
    cwd: repoRoot(),
    stdio: ['ignore', 'pipe', 'ignore']
  });
  return result.status === 0 && Boolean(result.stdout?.toString().trim());
}

function runGit(args: string[]): Error | null {
  const result = spawnSync('git', args, {
    cwd: repoRoot(),
    stdio: ['ignore', 'pipe', 'pipe']
  });

  if (result.status === 0) {
    return null;
  }

  const message = `${result.stderr?.toString() || result.stdout?.toString() || 'git command failed'}`.trim();
  return new Error(message || 'git command failed');
}

function writePromotionMetadata(sharedRootPath: string, localRootRelative: string): void {
  const workspace = activeWorkspace() || '';
  const promotionYaml = [
    `promoted_from: ${workspace}`,
    `promoted_at: ${new Date().toISOString()}`,
    'promoted_by: shared-promotion-automation',
    'artifact_kind: directory',
    `original_path: ${normalizePath(localRootRelative).replace(/\/+$/, '')}/`,
    'consumers: []',
    ''
  ].join('\n');
  fs.writeFileSync(path.join(sharedRootPath, 'promotion.yaml'), promotionYaml, 'utf8');
}

function writeForwardingMarker(localRootPath: string, sharedRootRelative: string): void {
  fs.mkdirSync(localRootPath, { recursive: true });
  fs.writeFileSync(
    path.join(localRootPath, 'promoted-to.txt'),
    `promoted-to: ${normalizePath(sharedRootRelative).replace(/\/+$/, '')}/\n`,
    'utf8'
  );
}

function ensureSharedPromotion(localRootRelative: string, sharedRootRelative: string): Error | null {
  const localRootPath = resolveInRepo(localRootRelative);
  const sharedRootPath = resolveInRepo(sharedRootRelative);

  if (!fs.existsSync(localRootPath)) {
    return new Error(`Local deliverable root not found: ${localRootRelative}`);
  }

  if (fs.existsSync(sharedRootPath)) {
    return new Error(`Shared deliverable already exists without a forwarding marker: ${sharedRootRelative}`);
  }

  fs.mkdirSync(path.dirname(sharedRootPath), { recursive: true });

  if (isGitTracked(localRootRelative)) {
    const gitMoveError = runGit(['mv', localRootRelative, sharedRootRelative]);
    if (gitMoveError) {
      return gitMoveError;
    }
  } else {
    fs.renameSync(localRootPath, sharedRootPath);
  }

  writePromotionMetadata(sharedRootPath, localRootRelative);
  writeForwardingMarker(localRootPath, sharedRootRelative);

  const gitAddError = runGit(['add', '-A', '--', localRootRelative, sharedRootRelative]);
  if (gitAddError) {
    return gitAddError;
  }

  return null;
}

export function promoteSharedDeliverableForHandoff(inputPath: string): PromotionResult {
  const parsed = parseHandoffFile(inputPath);
  if (!parsed) {
    return { attempted: false, promoted: false, alreadyPromoted: false, error: `Could not read handoff: ${inputPath}` };
  }

  const handoff = parsed.handoff;
  if (handoff.outputs?.ownership !== 'shared') {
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

  const promotedMarker = readPromotedMarker(roots.localRootPath);
  if (promotedMarker === roots.sharedRootRelative && fs.existsSync(roots.sharedRootPath)) {
    return {
      attempted: true,
      promoted: false,
      alreadyPromoted: true,
      localRootRelative: roots.localRootRelative,
      sharedRootRelative: roots.sharedRootRelative
    };
  }

  if (fs.existsSync(roots.sharedRootPath) && !fs.existsSync(roots.localRootPath)) {
    return {
      attempted: true,
      promoted: false,
      alreadyPromoted: true,
      localRootRelative: roots.localRootRelative,
      sharedRootRelative: roots.sharedRootRelative
    };
  }

  const promotionError = ensureSharedPromotion(roots.localRootRelative, roots.sharedRootRelative);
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
    sharedRootRelative: roots.sharedRootRelative
  };
}

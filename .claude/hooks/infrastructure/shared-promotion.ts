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
import { collectObligations, obligationSatisfied, outputRootsOf, resolveRepoRelativePath } from './deliverable-verification';
import type { DeclaredObligation } from './deliverable-verification';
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
  // The handoff's deliverable path below the promotion root ('' when the
  // deliverable is the root itself), with its resolved local/shared subtree.
  rel: string;
  localRootRelative: string;
  sharedRootRelative: string;
  localRootPath: string;
  sharedRootPath: string;
  localSubtreePath: string;
  sharedSubtreePath: string;
}

export interface PromotionResult {
  attempted: boolean;
  promoted: boolean;
  alreadyPromoted: boolean;
  localRootRelative?: string;
  sharedRootRelative?: string;
  sharedRootPath?: string;
  // Set only when the refusal was over a shared root holding no
  // promotion.yaml at all; posttool then names the archive recovery.
  unrecordedRoot?: boolean;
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

function parseDeliverableSegments(
  normalized: string,
  prefix: string
): { category: string; name: string; rel: string } | null {
  if (!normalized.startsWith(prefix)) {
    return null;
  }
  const segments = normalized.slice(prefix.length).split('/').filter(Boolean);
  if (segments.length < 2) {
    return null;
  }
  const [category, name] = segments;
  return { category, name, rel: segments.slice(2).join('/') };
}

function canonicalDeliverableRoots(
  category: string,
  name: string,
  rel: string,
  localRootRelative: string
): CanonicalDeliverableRoots {
  const sharedRootRelative = normalizePath(
    path.relative(repoRoot(), sharedDeliverablePath(category, name))
  ).replace(/\/+$/, '');
  const localRootPath = resolveInRepo(localRootRelative);
  const sharedRootPath = resolveInRepo(sharedRootRelative);
  return {
    category,
    name,
    rel,
    localRootRelative,
    sharedRootRelative,
    localRootPath,
    sharedRootPath,
    localSubtreePath: rel === '' ? localRootPath : path.join(localRootPath, rel),
    sharedSubtreePath: rel === '' ? sharedRootPath : path.join(sharedRootPath, rel)
  };
}

export function deriveSharedDeliverableRoots(deliverablePath: string): CanonicalDeliverableRoots | null {
  if (!activeWorkspace()) {
    return null;
  }

  const normalized = normalizePath(deliverablePath).replace(/^\/+/, '').replace(/\/+$/, '');
  const workspaceRoot = workspaceSpecRelative();
  const parsed = parseDeliverableSegments(normalized, `${workspaceRoot}/deliverables/`);
  if (!parsed) {
    return null;
  }

  return canonicalDeliverableRoots(
    parsed.category,
    parsed.name,
    parsed.rel,
    `${workspaceRoot}/deliverables/${parsed.category}/${parsed.name}`
  );
}

/**
 * Canonical roots for a handoff naming the shared deliverable root (or a
 * folder under it) directly: the same local/shared pair
 * deriveSharedDeliverableRoots builds for the workspace spelling, parsed
 * from the shared spelling. Only promotion reads this; derivation for
 * verification and archive stays local-only. Null when no workspace is
 * active or the path is not a shared deliverable path.
 */
function deriveSharedDeclarationRoots(deliverablePath: string): CanonicalDeliverableRoots | null {
  if (!activeWorkspace()) {
    return null;
  }

  const normalized = normalizePath(deliverablePath).replace(/^\/+/, '').replace(/\/+$/, '');
  const parsed = parseDeliverableSegments(normalized, '.spec/shared/deliverables/');
  if (!parsed) {
    return null;
  }

  return canonicalDeliverableRoots(
    parsed.category,
    parsed.name,
    parsed.rel,
    `${workspaceSpecRelative()}/deliverables/${parsed.category}/${parsed.name}`
  );
}

interface PromotionRecord {
  originalPath: string;
}

export type SharedRecordState = 'absent' | 'unreadable' | 'present';

/**
 * Read the promotion record at a shared root, distinguishing an absent
 * promotion.yaml from one that exists but does not parse as a mapping.
 * 'absent' means no record file; 'unreadable' means the file exists but is
 * not a parseable mapping; 'present' parses to a record exposing the raw
 * original_path string (empty when the field is absent or non-string).
 */
export function sharedPromotionRecordState(sharedRootPath: string): { state: SharedRecordState; record: PromotionRecord | null } {
  const recordPath = path.join(sharedRootPath, 'promotion.yaml');
  if (!fs.existsSync(recordPath)) {
    return { state: 'absent', record: null };
  }

  try {
    const parsed = yaml.load(fs.readFileSync(recordPath, 'utf8'));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { state: 'unreadable', record: null };
    }
    const originalPath = (parsed as Record<string, unknown>).original_path;
    return { state: 'present', record: { originalPath: typeof originalPath === 'string' ? originalPath : '' } };
  } catch {
    return { state: 'unreadable', record: null };
  }
}

/**
 * Read the promotion record at a shared root. Returns null when the record is
 * missing or does not parse as a mapping; a parsed record exposes the raw
 * original_path string (empty when the field is absent or non-string).
 */
function readPromotionRecord(sharedRootPath: string): PromotionRecord | null {
  return sharedPromotionRecordState(sharedRootPath).record;
}

/**
 * The one "local holds output" rule shared by verification and promotion:
 * the handoff's local <root>/<rel> is a directory with at least one entry.
 * Root bookkeeping files are excluded only when the deliverable is the root
 * itself (rel === ''); a nested subtree holding a file named promotion.yaml
 * or promoted-to.txt is payload. An absent or empty local subtree returns
 * false, so a halted re-run keeps the shared-root remap and repair path.
 */
function localSubtreeHoldsOutput(roots: CanonicalDeliverableRoots): boolean {
  let entries: string[];
  try {
    entries = fs.readdirSync(roots.localSubtreePath);
  } catch {
    return false;
  }
  if (roots.rel === '') {
    entries = entries.filter((entry) => entry !== 'promotion.yaml' && entry !== 'promoted-to.txt');
  }
  return entries.length > 0;
}

/**
 * Every local-root entry outside <rel> other than the root bookkeeping
 * files: root entries other than the first <rel> segment, promotion.yaml and
 * promoted-to.txt, and at each deeper ancestor level every entry other than
 * the next segment. Empty when <rel> is '' (then the whole root is payload).
 */
function localEntriesOutsideRel(roots: CanonicalDeliverableRoots): string[] {
  const strays: string[] = [];
  let ancestor = roots.localRootPath;
  for (const [index, segment] of roots.rel.split('/').filter(Boolean).entries()) {
    if (!fs.existsSync(ancestor)) break;
    for (const entry of fs.readdirSync(ancestor)) {
      if (entry === segment) continue;
      if (index === 0 && (entry === 'promotion.yaml' || entry === 'promoted-to.txt')) continue;
      strays.push(path.relative(roots.localRootPath, path.join(ancestor, entry)));
    }
    ancestor = path.join(ancestor, segment);
  }
  return strays;
}

/**
 * True when the shared root's promotion record names this local root; false
 * on a missing, unparsable or foreign record. The conflict emit uses this
 * probe so a same-origin record is never reported as a record mismatch.
 */
export function sharedRecordMatches(roots: CanonicalDeliverableRoots): boolean {
  const record = readPromotionRecord(roots.sharedRootPath);
  return record !== null
    && normalizeDeclaredOutputPath(record.originalPath) === normalizeDeclaredOutputPath(roots.localRootRelative);
}

/**
 * Canonical local/shared roots for a deliverable path, but only when a
 * promotion record at the shared root names this local root AND the local
 * subtree holds no new output. Callers use this as the read-only probe that
 * backs the verifier's shared-root remap; a re-run with fresh local output
 * yields null so verification reads the local files.
 */
export function validatedPromotionRoots(
  deliverablePath: string
): { localRootRelative: string; sharedRootRelative: string } | null {
  const roots = deriveSharedDeliverableRoots(deliverablePath);
  if (!roots || localSubtreeHoldsOutput(roots)) {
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

/**
 * An obligation counts for a shared declaration only when a candidate
 * resolved as verification resolves it (the bare path and each output
 * root joined to it) lies under the shared root, so a same-named file at
 * the repo root never satisfies a relative declared output.
 */
function sharedObligationSatisfied(
  obligation: DeclaredObligation,
  roots: CanonicalDeliverableRoots,
  extraRoots: string[]
): boolean {
  const normalized = normalizeDeclaredOutputPath(obligation.path);
  const candidates = [normalized, ...extraRoots.map((root) => `${normalizeDeclaredOutputPath(root)}/${normalized}`)];
  for (const candidate of candidates) {
    const resolved = resolveRepoRelativePath(candidate);
    if (resolved !== roots.sharedRootPath && !resolved.startsWith(roots.sharedRootPath + path.sep)) {
      continue;
    }
    if (!fs.existsSync(resolved)) {
      continue;
    }
    if (!obligation.directory || fs.statSync(resolved).isDirectory()) {
      return true;
    }
  }
  return false;
}

/**
 * Finish a handoff that already names the shared root: an edit in place,
 * never a move. Returns already promoted only when the shared root
 * exists, its record names this workspace's local root, the local root
 * holds no payload or strays, and every obligation is present under the
 * shared root; every other state refuses with its reason and moves
 * nothing, repairs no marker and offers no archive recovery.
 */
function finishSharedDeclaration(
  logPath: string | undefined,
  handoff: ParsedHandoff,
  roots: CanonicalDeliverableRoots
): PromotionResult {
  const refusal = (error: string): PromotionResult => ({
    attempted: true,
    promoted: false,
    alreadyPromoted: false,
    localRootRelative: roots.localRootRelative,
    sharedRootRelative: roots.sharedRootRelative,
    sharedRootPath: roots.sharedRootPath,
    error
  });
  const bothRoots = ': ' + roots.sharedRootRelative + ' (local root: ' + roots.localRootRelative + ')';

  if (!fs.existsSync(roots.sharedRootPath)) {
    return refusal('Shared deliverable root not found' + bothRoots);
  }

  const record = sharedPromotionRecordState(roots.sharedRootPath).record;
  if (record === null) {
    return refusal('Shared deliverable root exists without a readable promotion record' + bothRoots);
  }
  if (normalizeDeclaredOutputPath(record.originalPath) !== normalizeDeclaredOutputPath(roots.localRootRelative)) {
    return refusal('Shared deliverable record names a different origin' + bothRoots);
  }

  const strays = localEntriesOutsideRel(roots);
  if (strays.length > 0) {
    return refusal(
      'Local deliverable root holds entries outside ' + roots.localRootRelative + '/' + roots.rel
      + ': ' + strays.join(', ') + ' (shared root: ' + roots.sharedRootRelative + ')'
    );
  }
  if (localSubtreeHoldsOutput(roots)) {
    return refusal('Local deliverable root holds output beside the shared edit' + bothRoots);
  }

  const missingArtifacts = collectObligations(logPath ?? null, handoff, (handoff.skill || '').toLowerCase())
    .obligations
    .filter((obligation) => !sharedObligationSatisfied(obligation, roots, outputRootsOf(handoff)));
  if (missingArtifacts.length > 0) {
    return refusal(
      'Shared deliverable is missing required artifacts under ' + roots.sharedRootRelative
      + ' (local root: ' + roots.localRootRelative + '): '
      + missingArtifacts.map((obligation) => obligation.path).join(', ')
    );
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
  // The marker is local bookkeeping and never reaches shared; it can still
  // sit in the local root when a cut-off replays through this path.
  fs.rmSync(path.join(roots.localRootPath, 'promoted-to.txt'), { force: true });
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

  const sharedDeclarationRoots = deriveSharedDeclarationRoots(deliverablePath);
  if (sharedDeclarationRoots) {
    return finishSharedDeclaration(logPath, handoff, sharedDeclarationRoots);
  }

  const roots = deriveSharedDeliverableRoots(deliverablePath);
  if (!roots) {
    const normalized = normalizePath(deliverablePath).replace(/^\/+/, '').replace(/\/+$/, '');
    const sharedParsed = parseDeliverableSegments(normalized, '.spec/shared/deliverables/');
    if (sharedParsed) {
      const sharedRootRelative = `.spec/shared/deliverables/${sharedParsed.category}/${sharedParsed.name}`;
      return {
        attempted: true,
        promoted: false,
        alreadyPromoted: false,
        sharedRootRelative,
        error: `Shared deliverable has no active workspace: ${sharedRootRelative}`
      };
    }
    return {
      attempted: true,
      promoted: false,
      alreadyPromoted: false,
      error: `Non-canonical shared deliverable path: ${deliverablePath}`
    };
  }

  if (fs.existsSync(roots.sharedRootPath)) {
    const recordState = sharedPromotionRecordState(roots.sharedRootPath);
    if (recordState.record === null) {
      const recordless = 'Shared deliverable root exists without a readable promotion record: '
        + roots.sharedRootRelative + ' (local root: ' + roots.localRootRelative + ')';
      // Only a root holding no promotion.yaml names the archive recovery;
      // a present-but-unreadable record keeps the bare refusal so nobody
      // archives a root that still carries a record file.
      if (recordState.state === 'absent') {
        return {
          attempted: true,
          promoted: false,
          alreadyPromoted: false,
          localRootRelative: roots.localRootRelative,
          sharedRootRelative: roots.sharedRootRelative,
          sharedRootPath: roots.sharedRootPath,
          unrecordedRoot: true,
          error: recordless
            + ' Recover: bun .claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff ' + inputPath
            + ' (archives every pack under the root; the recheck then promotes the local output)'
        };
      }
      return {
        attempted: true,
        promoted: false,
        alreadyPromoted: false,
        localRootRelative: roots.localRootRelative,
        sharedRootRelative: roots.sharedRootRelative,
        sharedRootPath: roots.sharedRootPath,
        error: recordless
      };
    }
    const record = recordState.record;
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

    const strays = localEntriesOutsideRel(roots);
    if (strays.length > 0) {
      return {
        attempted: true,
        promoted: false,
        alreadyPromoted: false,
        localRootRelative: roots.localRootRelative,
        sharedRootRelative: roots.sharedRootRelative,
        sharedRootPath: roots.sharedRootPath,
        error: 'Local deliverable root holds entries outside ' + roots.localRootRelative + '/' + roots.rel
          + ': ' + strays.join(', ')
      };
    }

    if (localSubtreeHoldsOutput(roots)) {
      if (roots.rel === '') {
        // Root-level replace: carry the shared record (with its consumers)
        // into the local root, drop the stale marker, remove the shared
        // root, then let the first-promotion path below rename the whole
        // local root. Every cut-off lands on an existing path: before the
        // removal this branch re-enters; after it the local record is kept
        // and renamed; after the rename the marker repair runs.
        fs.copyFileSync(
          path.join(roots.sharedRootPath, 'promotion.yaml'),
          path.join(roots.localRootPath, 'promotion.yaml')
        );
        fs.rmSync(path.join(roots.localRootPath, 'promoted-to.txt'), { force: true });
        fs.rmSync(roots.sharedRootPath, { recursive: true, force: true });
      } else {
        // Subtree replace: remove shared <rel> and move local <rel> into
        // its place, keeping sibling folders and the root promotion.yaml.
        // A cut-off between the two steps leaves shared <rel> absent and
        // local <rel> whole, and this branch finishes it on recheck.
        fs.rmSync(roots.sharedSubtreePath, { recursive: true, force: true });
        fs.mkdirSync(path.dirname(roots.sharedSubtreePath), { recursive: true });
        fs.renameSync(roots.localSubtreePath, roots.sharedSubtreePath);
        writeForwardingMarker(roots.localRootPath, roots.sharedRootRelative);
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
    } else {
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

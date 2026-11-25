/**
 * STEP BASELINE — Ownership diff for step commits
 *
 * Pure module (no hook-state imports): declared-root resolution, root
 * intersection, admission baseline capture, the freeze-time diff, and the
 * terminal output snapshot a blocked attempt leaves for a later retry's
 * ownership transfer. State mutation lives in step-commit.ts; this module
 * does the git and file reads.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import { execFileSync } from 'child_process';
import { posix } from 'node:path';
import { normalizeRepoRelative, repoRoot, resolveDeclaredArtifact } from './paths';
import type { ParsedHandoff } from '../types';
import type { FrozenStepFile, SkillDispatch, StepBaseline, StepBaselineEntry, TerminalOutputSnapshot } from './hook-state-core';
import { load as loadYaml } from 'js-yaml';
import { resolveHandoffRouteEntries, type HandoffRouteCarrier } from './handoff-route';
import { loadSubroutineOutputsWrittenResult, substituteTemplateSegments } from './subroutine-registry';

const GIT_TIMEOUT_MS = 2_000;

// .spec/ or .temp/ rooted outputs are never committed by design.
export const BLOCKLIST_PATTERNS: RegExp[] = [
  /^\.spec\//,
  /^\.temp\//,
  /^\.claude\/\.env$/,
  /\.token$/,
  /^node_modules\//,
  /\.hook-state\.json/
];

export function isBlocklisted(path: string): boolean {
  return BLOCKLIST_PATTERNS.some(pat => pat.test(path));
}

// Literal pathspec: keeps glob metacharacters ('[', '*') in declared output
// filenames from over-matching sibling paths in git status/add/commit.
export function literal(path: string): string {
  return ':(literal)' + path;
}

// Normalize, blocklist, and dedupe declared output paths. Trailing slashes are
// stripped after the blocklist test so root-level blocks still apply.
export function normalizeDeclared(paths: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of paths) {
    if (typeof raw !== 'string') continue;
    const normalized = normalizeRepoRelative(raw);
    if (!normalized || normalized === '.' || isBlocklisted(normalized)) continue;
    const p = normalized.replace(/\/+$/, '');
    if (!p || seen.has(p)) continue;
    seen.add(p);
    out.push(p);
  }
  return out;
}

type UnitLaneShape = {
  outputRoot: string;
  manifestDir: string;
  // Every manifest unit's identity and its work-item parent's absolute
  // repo-relative form, so a handoff item can ask whether any unit outside
  // its own dispatch shares the directory it writes in.
  units: Array<{ unitId: string; parent: string }>;
};

// The lane's shape read from the unit manifest: the output root as a
// repo-relative path plus every unit's identity and parent directory.
// Unreadable or absent manifests yield null and no widening happens —
// ownership coverage never guesses.
function unitLaneShape(manifestPath: string): UnitLaneShape | null {
  try {
    const abs = resolveDeclaredArtifact(manifestPath);
    if (abs === '' || !fs.existsSync(abs)) return null;
    const parsed = loadYaml(fs.readFileSync(abs, 'utf8')) as {
      output_dir?: unknown;
      units?: unknown;
    } | null;
    if (parsed === null || typeof parsed !== 'object') return null;
    const manifestDir = posix.dirname(normalizeRepoRelative(manifestPath));
    const raw = parsed.output_dir;
    const key = typeof raw === 'string' ? raw : '';
    const outputRoot = key === ''
      ? manifestDir
      : key.startsWith('/')
        ? normalizeRepoRelative(key)
        : posix.normalize(posix.join(manifestDir, key));
    const flat = outputRoot === manifestDir;
    const units = (Array.isArray(parsed.units) ? parsed.units as Array<{ unit_id?: unknown; path?: unknown }> : [])
      .filter((unit) => typeof unit === 'object' && unit !== null && typeof unit.path === 'string' && unit.path !== '')
      .map((unit) => {
        const unitPath = posix.normalize(String(unit.path));
        const joined = flat
          ? posix.normalize(posix.join(manifestDir, unitPath))
          : posix.normalize(posix.join(outputRoot, unitPath));
        return {
          unitId: typeof unit.unit_id === 'string' ? unit.unit_id : '',
          parent: posix.dirname(joined),
        };
      });
    return { outputRoot, manifestDir, units };
  } catch {
    return null;
  }
}

/**
 * Declared outputs of a handoff: work.items[].output_path || path when the
 * array is non-empty — a unit dispatch's item widens to its parent
 * directory wherever that directory is the unit's own rather than the
 * lane's shared output_dir root, so package files written beside the work
 * item carry admission-provable ownership — else outputs.deliverable_dir,
 * plus the route's outputs_written declarations. log_path is never
 * included. Returned paths are normalized and blocklist-filtered, so a
 * handoff rooted under .spec/ or .temp/ resolves to []. Never throws on
 * malformed handoff shapes.
 */
export function resolveStepOutputs(handoff: ParsedHandoff | null): string[] {
  if (handoff === null || typeof handoff !== 'object') {
    return [];
  }
  const declared: string[] = [];
  const work = handoff.work;
  if (typeof work === 'object' && work !== null) {
    const items = (work as { items?: unknown }).items;
    if (Array.isArray(items) && items.length > 0) {
      // A unit dispatch declares its work items as files while the unit
      // writes package files beside them (the design package's fonts next
      // to its manifest.json). Ownership can only ever be proven at
      // admission, so the scan roots widen to the item's parent directory —
      // but only where that directory is the unit's own: a unit whose path
      // sits directly in the lane's shared output_dir root keeps its file
      // root, because parallel handoffs splitting one lane share that root
      // and file-level ownership is what keeps their commits isolated.
      const inputs = handoff.inputs;
      const manifestPath = typeof inputs === 'object' && inputs !== null
        ? (inputs as { manifest_path?: unknown }).manifest_path
        : undefined;
      const lane = typeof manifestPath === 'string'
        ? unitLaneShape(manifestPath)
        : null;
      const ownUnitIds = new Set(
        items
          .filter((item) => typeof item === 'object' && item !== null)
          .map((item) => (item as { unit_id?: unknown }).unit_id)
          .filter((unitId): unitId is string => typeof unitId === 'string' && unitId !== ''),
      );
      for (const item of items) {
        if (typeof item !== 'object' || item === null) {
          continue;
        }
        const entry = item as { output_path?: unknown; path?: unknown; unit_id?: unknown };
        const value = typeof entry.output_path === 'string' && entry.output_path !== ''
          ? entry.output_path
          : entry.path;
        if (typeof value === 'string' && value !== '') {
          if (lane === null || typeof entry.unit_id !== 'string' || entry.unit_id === '') {
            declared.push(value);
            continue;
          }
          // The item widens to its parent directory only where that
          // directory is exclusively this dispatch's: no unit outside the
          // handoff's own items shares it. The design package's per-site
          // trees are exclusive, so the fonts beside manifest.json carry
          // admission-provable ownership; parallel page batches share their
          // nested parent across handoffs, so they keep file roots and the
          // overlap machinery never sees an intersection.
          const parent = posix.dirname(normalizeRepoRelative(value));
          const shared = lane.units.some(
            (unit) => unit.parent === parent && !ownUnitIds.has(unit.unitId),
          );
          declared.push(
            !shared && parent !== lane.outputRoot && parent !== '.' ? parent : value,
          );
        }
      }
    }
  }
  if (declared.length === 0) {
    const dir = handoff.outputs?.deliverable_dir;
    if (typeof dir === 'string' && dir !== '') {
      declared.push(dir);
    }
  }
  // Route-declared written paths join the same roots: the admission
  // baseline records their pre-phase state so the freeze diff commits only
  // what this dispatch changed since admission. A conditional declaration
  // left alone (a project-authored robots override) stays unmoved and
  // unclaimed.
  declared.push(...routeWrittenPaths(handoff));
  return normalizeDeclared(declared);
}

// Substituted outputs_written paths for the handoff's resolved route, in
// declaration order. Unresolved templates and unreadable declarations drop
// out; deliverable-verification surfaces those as unknowns at completion.
function routeWrittenPaths(handoff: ParsedHandoff): string[] {
  // Phase resolution matches blueprint names by string identity; a
  // non-string blueprint is malformed input this boundary drops rather
  // than resolves — resolveStepOutputs never throws on malformed
  // handoff shapes.
  if (handoff.blueprint !== undefined && handoff.blueprint !== null && typeof handoff.blueprint !== 'string') {
    return [];
  }
  const skillName = typeof handoff.skill === 'string' ? handoff.skill : '';
  const { entries } = resolveHandoffRouteEntries(handoff as HandoffRouteCarrier, skillName);
  const inputs = handoff.inputs !== null && typeof handoff.inputs === 'object' && !Array.isArray(handoff.inputs)
    ? handoff.inputs as Record<string, unknown>
    : null;
  const paths: string[] = [];
  for (const entry of entries) {
    const result = loadSubroutineOutputsWrittenResult(skillName, entry);
    if (result.status !== 'present') {
      continue;
    }
    for (const declared of result.entries) {
      if (typeof declared.path !== 'string' || declared.path.trim() === '') {
        continue;
      }
      const substituted = substituteTemplateSegments(declared.path, inputs);
      if (!/\[[^\]]+\]/.test(substituted)) {
        paths.push(substituted);
      }
    }
  }
  return paths;
}

// ============================================================================
// Commit sources
// ============================================================================

export interface StepCommitSources {
  files: FrozenStepFile[];
  unproven: { roots: string[]; reason: string }[];
}

// The record's commit candidacy: its frozen list, or holds naming why no
// list proves ownership. declaredRootsFallback derives a legacy record's
// roots (resolveStepOutputs on the stored handoff) when the baseline — the
// authoritative roots — is absent.
export function commitSourcesFor(record: SkillDispatch | null | undefined, declaredRootsFallback: string[]): StepCommitSources {
  if (record === null || record === undefined) {
    return { files: [], unproven: [{ roots: declaredRootsFallback, reason: 'baseline-missing' }] };
  }
  if (record.baseline === undefined || record.baseline.error !== undefined) {
    return { files: record.frozen ?? [], unproven: [{ roots: record.baseline?.roots ?? declaredRootsFallback, reason: 'baseline-missing' }] };
  }
  if (record.frozen_error !== undefined) {
    return { files: [], unproven: [{ roots: record.baseline.roots, reason: 'freeze failed: ' + record.frozen_error }] };
  }
  if (record.frozen === undefined) {
    return { files: [], unproven: [{ roots: record.baseline.roots, reason: 'outputs never frozen' }] };
  }
  return { files: record.frozen, unproven: [] };
}

// ============================================================================
// Roots
// ============================================================================

/**
 * Intersection roots between two declared-root sets: for each intersecting
 * pair (equal, ancestor, or descendant) the deeper, most specific root.
 * Deduped in order of first appearance.
 */
export function intersectRoots(a: string[], b: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const ra of a) {
    for (const rb of b) {
      const deeper = ra === rb
        ? ra
        : rb.startsWith(ra + '/') ? rb
        : ra.startsWith(rb + '/') ? ra
        : null;
      if (deeper !== null && !seen.has(deeper)) {
        seen.add(deeper);
        out.push(deeper);
      }
    }
  }
  return out;
}

export function isUnderRoots(path: string, roots: string[]): boolean {
  return roots.some(root => path === root || path.startsWith(root + '/'));
}

// ============================================================================
// Content reads
// ============================================================================

/**
 * sha256 of a declared artifact's current worktree bytes, resolved the same
 * way skill-completion hashes artifacts. null when absent or unreadable.
 */
export function sha256Artifact(declared: string): string | null {
  try {
    const abs = resolveDeclaredArtifact(declared);
    if (abs === '' || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      return null;
    }
    return crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
  } catch {
    return null;
  }
}

/**
 * Terminal output snapshot: the bytes a terminal-stop completer sees under
 * the declared roots, captured the same way the admission baseline scans
 * them (git status -uall under literal pathspecs, sha256Artifact per
 * reported path). An errored or empty-root scan records error so the
 * attempt is never an eligible claimant for a retry's ownership transfer.
 */
export function captureTerminalSnapshot(roots: string[]): TerminalOutputSnapshot {
  const snapshot: TerminalOutputSnapshot = { at: Date.now(), entries: {} };
  if (roots.length === 0) {
    snapshot.error = 'no declared roots';
    return snapshot;
  }
  const status = gitStatusDetailed(roots.map(literal));
  if (!status.ok) {
    snapshot.error = status.error ?? 'git status failed';
    return snapshot;
  }
  for (const entry of status.entries) {
    if (isBlocklisted(entry.path)) {
      continue;
    }
    snapshot.entries[entry.path] = entry.status === 'deleted' ? null : sha256Artifact(entry.path);
  }
  return snapshot;
}

// ============================================================================
// Baseline capture
// ============================================================================

interface PorcelainStatus {
  path: string;
  status: StepBaselineEntry['status'];
}

// "XY <path>" or "XY <old> -> <new>" → path + baseline status kind. '??' is
// untracked; worktree-side D means deleted; everything else is dirty-tracked.
function parsePorcelainLine(line: string): PorcelainStatus | null {
  const xy = line.slice(0, 2);
  let p = line.slice(3);
  const arrow = p.indexOf(' -> ');
  if (arrow !== -1) {
    p = p.slice(arrow + 4);
  }
  if (p.startsWith('"')) {
    try {
      p = JSON.parse(p) as string;
    } catch {
      p = p.slice(1, -1);
    }
  }
  const rel = normalizeRepoRelative(p);
  if (!rel) {
    return null;
  }
  const status: StepBaselineEntry['status'] = xy === '??' ? 'untracked' : xy[1] === 'D' ? 'deleted' : 'dirty-tracked';
  return { path: rel, status };
}

// git status --porcelain -uall with per-line status kinds under the given
// pathspecs. Local to this module: git-ops' gitStatusPorcelain returns paths
// only, and baseline capture needs the status kind for each path.
function gitStatusDetailed(pathspecs: string[]): { ok: boolean; entries: PorcelainStatus[]; error?: string } {
  try {
    const output = execFileSync('git', ['status', '--porcelain', '-uall', '--', ...pathspecs], {
      cwd: repoRoot(),
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout: GIT_TIMEOUT_MS
    });
    const entries = output
      .split('\n')
      .filter(Boolean)
      .map(parsePorcelainLine)
      .filter((e): e is PorcelainStatus => e !== null);
    return { ok: true, entries };
  } catch (e) {
    const err = e as Error & { stderr?: string };
    return { ok: false, entries: [], error: err.stderr?.trim() || err.message };
  }
}

/**
 * Admission baseline over the handoff's declared roots: git status
 * --porcelain -uall under literal pathspecs records only non-clean paths —
 * '??' → untracked, ' D' → deleted, anything else → dirty-tracked — with a
 * content hash (null when the file has no bytes to read). Never throws: git
 * or read failure lands on baseline.error and the dispatch is still admitted.
 */
export function captureStepBaseline(handoff: ParsedHandoff): StepBaseline {
  const baseline: StepBaseline = { roots: resolveStepOutputs(handoff), captured_at: Date.now(), entries: {} };
  if (baseline.roots.length === 0) {
    return baseline;
  }
  const status = gitStatusDetailed(baseline.roots.map(literal));
  if (!status.ok) {
    baseline.error = status.error ?? 'git status failed';
    return baseline;
  }
  for (const entry of status.entries) {
    if (isBlocklisted(entry.path)) {
      continue;
    }
    const sha256 = entry.status === 'deleted' ? null : readBaselineBytes(entry.path, baseline);
    baseline.entries[entry.path] = { status: entry.status, sha256 };
  }
  return baseline;
}

// Baseline content hash; a read failure degrades to baseline.error with the
// path's sha256 left null.
function readBaselineBytes(path: string, baseline: StepBaseline): string | null {
  try {
    const abs = resolveDeclaredArtifact(path);
    if (abs === '' || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      return null;
    }
    return crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
  } catch (e) {
    baseline.error = `read ${path}: ${e instanceof Error ? e.message : String(e)}`;
    return null;
  }
}

// ============================================================================
// Freeze diff
// ============================================================================

/**
 * Freeze-time diff over the paths git status reports under the baseline
 * roots:
 * - not in baseline.entries (clean-tracked or absent at capture) → 'commit'
 *   with the current hash (null when deleted: a deletion candidate).
 * - in baseline.entries with identical bytes → dropped (unmoved).
 * - in baseline.entries with different bytes → 'hold', 'changed since
 *   baseline: <status>'.
 * - any surviving entry under overlapRoots → 'hold', 'overlapping dispatch'.
 * Pure: bytes come from readContent so the diff carries no I/O of its own.
 */
export function classifyFrozen(
  baseline: StepBaseline,
  changedPaths: string[],
  overlapRoots: string[],
  readContent: (path: string) => string | null
): FrozenStepFile[] {
  const seen = new Set<string>();
  const frozen: FrozenStepFile[] = [];
  for (const p of changedPaths) {
    if (isBlocklisted(p) || seen.has(p)) {
      continue;
    }
    seen.add(p);
    const entry = baseline.entries[p];
    const current = readContent(p);
    let file: FrozenStepFile | null = null;
    if (entry === undefined) {
      file = { path: p, sha256: current, state: 'commit' };
    } else if (entry.sha256 !== current) {
      file = { path: p, sha256: current, state: 'hold', reason: `changed since baseline: ${entry.status}` };
    }
    if (file !== null) {
      frozen.push(applyOverlap(file, overlapRoots));
    }
  }
  return frozen;
}

function applyOverlap(file: FrozenStepFile, overlapRoots: string[]): FrozenStepFile {
  return isUnderRoots(file.path, overlapRoots)
    ? { path: file.path, sha256: file.sha256, state: 'hold', reason: 'overlapping dispatch' }
    : file;
}

// Stamp overlap holds onto a classified list. Pure and idempotent; run inside
// the state mutation with the record's live overlap_roots.
export function applyOverlapHolds(files: FrozenStepFile[], overlapRoots: string[]): FrozenStepFile[] {
  return files.map(file => applyOverlap(file, overlapRoots));
}

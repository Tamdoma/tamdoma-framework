/**
 * Photo intake approval gate (photo-intake-optimizer leaf, plan D6-D9).
 *
 * Consulted by approveCheckpoint before the info-gathering gate clears in the
 * four blueprints with that phase. Refuses missing/stale/failed results and
 * unsupported uploads with open triage problems; passes current results,
 * explicit no-photo results, and operator-accepted residue.
 */
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { applyTriageProblems, triageProblemId } from '../infrastructure/hook-state-core';
import type { HookStateData } from '../infrastructure/hook-state-core';
import {
  buildTriageProblems,
  readResidueFreshness,
  residueDisposition,
  type LeftoverInput
} from '../infrastructure/residue-triage';
import { repoRoot } from '../infrastructure/paths';

export const PHOTO_INTAKE_PHASE = 'info-gathering';
export const PHOTO_INTAKE_BLUEPRINTS: ReadonlySet<string> = new Set([
  'local-business-website',
  'national-brand-website',
  'ecommerce-website',
  'advertising-landing-page'
]);
export const PHOTO_INTAKE_OBLIGATION = 'photo-intake-convert';
export const PHOTO_SIZE_OBLIGATION = 'photo-intake-size';
/** Longest-side floor (px) for an approved photo derivative: under it the
 * gate asks for the full-size original (undersized-photo-hold leaf, plan D1).
 * Matches the optimizer's `width: 1920` resize bound, which passes sources
 * under it through unresized, so the derivative's longest side equals the
 * source's. Logo entries are exempt at any size. */
export const PHOTO_MIN_LONGEST_SIDE_PX = 1920;

export type PhotoIntakeGateResult = { approved: true } | { approved: false; message: string };

type OptimizerApi = {
  RECIPE_VERSION: string;
  SOURCE_PHOTOS_REL: string;
  MANAGED_PHOTOS_REL: string;
  PHOTO_MAP_REL: string;
  classifySourceExt(ext: string): 'eligible' | 'unsupported' | 'ignored';
  isLogoPath(sourceRel: string): boolean;
};

// Untyped lazy require: photo-intake-optimizer sits under
// skills/_shared/scripts, outside the hooks tsconfig's checked set
// (context-delivery.ts precedent). Lazy so approvals in other phases never
// load sharp.
let optimizerApi: OptimizerApi | null = null;
function optimizer(): OptimizerApi {
  if (optimizerApi === null) {
    optimizerApi = require('../../skills/_shared/scripts/photo-intake-optimizer') as OptimizerApi;
  }
  return optimizerApi;
}

interface MapEntry {
  source_path: string;
  source_hash: string;
  output_path: string;
  output_hash: string;
  width: number;
  height: number;
  kind: 'photo' | 'logo';
}

interface MapExcluded {
  source_path: string;
  reason: string;
  action: string;
}

interface ParsedMap {
  recipe_version: string;
  entries: MapEntry[];
  excluded: MapExcluded[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isMapEntry = (value: unknown): value is MapEntry => {
  if (!isRecord(value)) return false;
  return typeof value.source_path === 'string' && typeof value.source_hash === 'string'
    && typeof value.output_path === 'string' && typeof value.output_hash === 'string'
    && typeof value.width === 'number' && typeof value.height === 'number'
    && (value.kind === 'photo' || value.kind === 'logo');
};

const isMapExcluded = (value: unknown): value is MapExcluded => {
  if (!isRecord(value)) return false;
  return typeof value.source_path === 'string' && typeof value.reason === 'string' && typeof value.action === 'string';
};

const parseMap = (raw: unknown): ParsedMap | null => {
  if (!isRecord(raw)) return null;
  if (typeof raw.recipe_version !== 'string') return null;
  if (!Array.isArray(raw.entries) || !raw.entries.every(isMapEntry)) return null;
  if (!Array.isArray(raw.excluded) || !raw.excluded.every(isMapExcluded)) return null;
  return { recipe_version: raw.recipe_version, entries: raw.entries, excluded: raw.excluded };
};

const sha256File = (absolute: string): string | null => {
  try {
    if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) return null;
    return createHash('sha256').update(fs.readFileSync(absolute)).digest('hex');
  } catch {
    return null;
  }
};

const toPosix = (p: string): string => p.split(path.sep).join('/');

const walkSourceFiles = (sourceDir: string, root: string): string[] => {
  const out: string[] = [];
  if (!fs.existsSync(sourceDir)) return out;
  const walk = (dir: string): void => {
    for (const name of fs.readdirSync(dir)) {
      const abs = path.join(dir, name);
      if (fs.statSync(abs).isDirectory()) walk(abs);
      else out.push(abs);
    }
  };
  walk(sourceDir);
  return out
    .map((abs) => toPosix(path.relative(root, abs)))
    .filter((rel) => !path.posix.basename(rel).startsWith('.'))
    .sort();
};

const sizeLeftoversFor = (map: ParsedMap, root: string): LeftoverInput[] =>
  map.entries
    .filter((entry) => entry.kind === 'photo' && Math.max(entry.width, entry.height) < PHOTO_MIN_LONGEST_SIDE_PX)
    .map((entry) => ({
      location: entry.source_path,
      obligation: PHOTO_SIZE_OBLIGATION,
      effect: `photo ${entry.source_path} is ${entry.width}x${entry.height}, under the ${PHOTO_MIN_LONGEST_SIDE_PX}px floor; approval holds until the operator supplies the full-size original or answers proceed to use it as is`,
      evidence: `${entry.width}x${entry.height} longest side below ${PHOTO_MIN_LONGEST_SIDE_PX}px; fix: rerun intake with the full-size original`,
      // Empty uncertainty keeps the recommendation at "fix": publishing a
      // photo that small blurs at display size, so asking for the original
      // is the default.
      uncertainty: '',
      evidence_revision: sha256File(path.join(root, entry.source_path)) ?? 'missing'
    }));

const leftoversFor = (map: ParsedMap, root: string): LeftoverInput[] =>
  map.excluded.map((excl) => ({
    location: excl.source_path,
    obligation: PHOTO_INTAKE_OBLIGATION,
    effect: `photo ${excl.source_path} has no managed derivative; approval holds until the operator answers`,
    evidence: `${excl.reason}; fix: ${excl.action}`,
    // Empty uncertainty keeps the recommendation at "fix": dropping supplied
    // photography is never proven harmless.
    uncertainty: '',
    evidence_revision: sha256File(path.join(root, excl.source_path)) ?? 'missing'
  }));

/**
 * Evaluate the photo intake gate against live bytes and the given hook state.
 * Syncs one triage problem per excluded upload into the state draft (answers
 * preserved) and reads each disposition. Pure apart from the draft sync.
 */
export function evaluatePhotoIntakeGate(state: HookStateData): PhotoIntakeGateResult {
  const api = optimizer();
  const root = repoRoot();
  const mapPath = path.join(root, api.PHOTO_MAP_REL);
  if (!fs.existsSync(mapPath)) {
    return {
      approved: false,
      message: `photo intake result missing: ${api.PHOTO_MAP_REL} not found; run the photo intake optimizer before approving info-gathering`
    };
  }
  let map: ParsedMap | null;
  try {
    map = parseMap(JSON.parse(fs.readFileSync(mapPath, 'utf8')) as unknown);
  } catch {
    map = null;
  }
  if (map === null) {
    return {
      approved: false,
      message: `photo intake result failed: ${api.PHOTO_MAP_REL} is not a valid photo map; rerun the photo intake optimizer`
    };
  }
  if (map.recipe_version !== api.RECIPE_VERSION) {
    return {
      approved: false,
      message: `photo intake result stale: recipe version ${map.recipe_version} does not match current ${api.RECIPE_VERSION}; rerun the photo intake optimizer`
    };
  }
  for (const entry of map.entries) {
    const sourceSha = sha256File(path.join(root, entry.source_path));
    if (sourceSha === null) {
      return {
        approved: false,
        message: `photo intake result stale: membership changed, ${entry.source_path} is gone; rerun the photo intake optimizer`
      };
    }
    if (sourceSha !== entry.source_hash) {
      return {
        approved: false,
        message: `photo intake result stale: source hash mismatch for ${entry.source_path}; rerun the photo intake optimizer`
      };
    }
    const outputSha = sha256File(path.join(root, entry.output_path));
    if (outputSha !== entry.output_hash) {
      return {
        approved: false,
        message: `photo intake result stale: output hash mismatch for ${entry.output_path}; rerun the photo intake optimizer`
      };
    }
  }
  const outputs: Set<string> = new Set(map.entries.map((entry) => entry.output_path));
  const unlistedOutput: string | undefined = walkSourceFiles(path.join(root, api.MANAGED_PHOTOS_REL), root)
    .find((rel) => !outputs.has(rel));
  if (unlistedOutput !== undefined) {
    return {
      approved: false,
      message: `photo intake result stale: output membership changed, unlisted file ${unlistedOutput}; rerun the photo intake optimizer`
    };
  }
  for (const excl of map.excluded) {
    if (!fs.existsSync(path.join(root, excl.source_path))) {
      return {
        approved: false,
        message: `photo intake result stale: membership changed, ${excl.source_path} is gone; rerun the photo intake optimizer`
      };
    }
  }
  const known = new Set([...map.entries.map((e) => e.source_path), ...map.excluded.map((e) => e.source_path)]);
  for (const rel of walkSourceFiles(path.join(root, api.SOURCE_PHOTOS_REL), root)) {
    if (known.has(rel)) continue;
    if (api.isLogoPath(rel)) {
      return {
        approved: false,
        message: `photo intake result stale: membership changed, new file ${rel}; rerun the photo intake optimizer`
      };
    }
    if (api.classifySourceExt(path.posix.extname(rel).slice(1)) !== 'ignored') {
      return {
        approved: false,
        message: `photo intake result stale: membership changed, new file ${rel}; rerun the photo intake optimizer`
      };
    }
  }
  if (map.entries.length === 0 && map.excluded.length === 0) {
    return { approved: true };
  }
  const leftovers = [...leftoversFor(map, root), ...sizeLeftoversFor(map, root)];
  applyTriageProblems(state, buildTriageProblems(
    { leftovers, gateFindings: [], unrunChecks: [], hardBreaks: [] },
    { phase: PHOTO_INTAKE_PHASE }
  ));
  const fresh = readResidueFreshness();
  const holds: string[] = [];
  for (const leftover of leftovers) {
    const id = triageProblemId('leftover', leftover.location, leftover.obligation, leftover.evidence_revision);
    const disposition = residueDisposition(state, id, fresh);
    if (disposition.status === 'open' || disposition.status === 'fix') {
      holds.push(`${leftover.location} (${leftover.evidence})`);
    }
  }
  if (holds.length > 0) {
    return {
      approved: false,
      message: `photo intake holds approval until the operator answers fix or proceed: ${holds.join('; ')}`
    };
  }
  return { approved: true };
}

/**
 * Video intake approval gate (video-intake-optimizer leaf, plan D11-D12).
 *
 * Consulted by approveCheckpoint before the info-gathering gate clears in the
 * four blueprints with that phase, beside the photo gate. Refuses
 * missing/stale/failed video-map results and routes every unresolved hold to
 * residue triage; passes current results, explicit no-video results, and
 * operator-accepted residue.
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
import type { VideoUseDecl, ListeningReviewDecl, HoldCandidate } from '../../skills/_shared/scripts/video-intake-optimizer';
import type { PhotoMap } from '../../skills/_shared/scripts/photo-intake-optimizer';
import { PHOTO_INTAKE_BLUEPRINTS, PHOTO_INTAKE_PHASE } from './validate-photo-intake';

export const VIDEO_INTAKE_PHASE = PHOTO_INTAKE_PHASE;
export const VIDEO_INTAKE_BLUEPRINTS = PHOTO_INTAKE_BLUEPRINTS;
export const VIDEO_INTAKE_OBLIGATION = 'video-intake-convert';

export type VideoIntakeGateResult = { approved: true } | { approved: false; message: string };

type OptimizerApi = {
  RECIPE_VERSION: string;
  VIDEO_USES_REL: string;
  SOURCE_VIDEOS_REL: string;
  MANAGED_VIDEOS_REL: string;
  VIDEO_MAP_REL: string;
  readUses: (usesPath: string) => VideoUseDecl[];
};

// Untyped lazy require: video-intake-optimizer sits under
// skills/_shared/scripts, outside the hooks tsconfig's checked set
// (validate-photo-intake.ts precedent). Lazy so approvals in other phases
// never load the media pipeline.
let optimizerApi: OptimizerApi | null = null;
function optimizer(): OptimizerApi {
  if (optimizerApi === null) {
    optimizerApi = require('../../skills/_shared/scripts/video-intake-optimizer') as OptimizerApi;
  }
  return optimizerApi;
}

interface MapCaption {
  path: string;
  hash: string;
  language: string;
  label: string;
}

interface MapUse {
  use_id: string;
  role: string;
  text_alternative: string;
  listening_review?: ListeningReviewDecl;
  source_path: string;
  source_hash: string;
  output_path: string;
  output_hash: string;
  poster: string;
  captions: MapCaption[];
}

type MapHoldCandidate = HoldCandidate;

interface MapHold {
  use_id: string;
  reason: string;
  remedy: string;
  candidate?: MapHoldCandidate;
}

interface ParsedMap {
  recipe_version: string;
  uses: MapUse[];
  holds: MapHold[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isMapCaption = (value: unknown): value is MapCaption =>
  isRecord(value) && typeof value.path === 'string' && typeof value.hash === 'string'
    && typeof value.language === 'string' && typeof value.label === 'string';

const isMapUse = (value: unknown): value is MapUse => {
  if (!isRecord(value)) return false;
  return typeof value.use_id === 'string' && typeof value.source_path === 'string'
    && typeof value.role === 'string' && typeof value.text_alternative === 'string'
    && typeof value.source_hash === 'string' && typeof value.output_path === 'string'
    && typeof value.output_hash === 'string' && typeof value.poster === 'string'
    && Array.isArray(value.captions) && value.captions.every(isMapCaption);
};

const isMapHoldCandidate = (value: unknown): value is MapHoldCandidate =>
  isRecord(value) && typeof value.output_path === 'string'
    && typeof value.output_hash === 'string'
    && Array.isArray(value.captions) && value.captions.every((caption: unknown) =>
      isRecord(caption) && typeof caption.path === 'string' && typeof caption.hash === 'string')
    && (value.poster === undefined || typeof value.poster === 'string');

const isMapHold = (value: unknown): value is MapHold =>
  isRecord(value) && typeof value.use_id === 'string'
    && typeof value.reason === 'string' && typeof value.remedy === 'string'
    && (value.candidate === undefined || isMapHoldCandidate(value.candidate));

const parseMap = (raw: unknown): ParsedMap | null => {
  if (!isRecord(raw)) return null;
  if (typeof raw.recipe_version !== 'string') return null;
  if (!Array.isArray(raw.uses) || !raw.uses.every(isMapUse)) return null;
  if (!Array.isArray(raw.holds) || !raw.holds.every(isMapHold)) return null;
  return { recipe_version: raw.recipe_version, uses: raw.uses, holds: raw.holds };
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

const walkFiles = (dir: string, root: string): string[] => {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  const walk = (d: string): void => {
    for (const name of fs.readdirSync(d)) {
      const abs = path.join(d, name);
      if (fs.statSync(abs).isDirectory()) walk(abs);
      else out.push(abs);
    }
  };
  walk(dir);
  return out
    .map((abs) => toPosix(path.relative(root, abs)))
    .filter((rel) => !path.posix.basename(rel).startsWith('.'))
    .sort();
};

/** A hold names a declared use_id or, for undeclared sources, the source
 * path itself; the source path anchors the evidence revision. */
const holdSourcePath = (hold: MapHold, declared: Map<string, VideoUseDecl>): string => {
  const decl = declared.get(hold.use_id);
  return decl !== undefined && decl.source_path !== '' ? decl.source_path : hold.use_id;
};

const leftoversFor = (map: ParsedMap, root: string, declared: Map<string, VideoUseDecl>): LeftoverInput[] =>
  map.holds.map((hold) => ({
    // The location is the artifact path itself (the declared source, or the
    // use_id for undeclared holds where it already is the path), matching
    // the leftover contract: artifact currency evaluates the bytes there,
    // and an acceptance of this exact revision reads accepted and can be
    // refused on drift. A use-id label is not a file, so artifact currency
    // could never read accepted against it. The obligation carries the use
    // identity because the shared source path cannot: two uses of one source
    // would otherwise collapse into one complaint and one acceptance.
    location: holdSourcePath(hold, declared),
    obligation: `${VIDEO_INTAKE_OBLIGATION}:${hold.use_id}`,
    effect: `video use ${hold.use_id} has no managed derivative; approval holds until the operator answers`,
    evidence: `${hold.reason}; fix: ${hold.remedy}`,
    // Empty uncertainty keeps the recommendation at "fix": dropping supplied
    // video is never proven harmless.
    uncertainty: '',
    evidence_revision: sha256File(path.join(root, holdSourcePath(hold, declared))) ?? 'missing'
  }));

/**
 * Evaluate the video intake gate against live bytes and the given hook state.
 * Syncs one triage problem per map hold into the state draft (answers
 * preserved) and reads each disposition. Pure apart from the draft sync.
 */
export function evaluateVideoIntakeGate(state: HookStateData): VideoIntakeGateResult {
  const api = optimizer();
  const { PHOTO_MAP_REL, resolveMappedOutput } = require('../../skills/_shared/scripts/photo-intake-optimizer') as typeof import('../../skills/_shared/scripts/photo-intake-optimizer');
  const root = repoRoot();
  const mapPath = path.join(root, api.VIDEO_MAP_REL);
  if (!fs.existsSync(mapPath)) {
    return {
      approved: false,
      message: `video intake result missing: ${api.VIDEO_MAP_REL} not found; run the video intake optimizer before approving info-gathering`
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
      message: `video intake result failed: ${api.VIDEO_MAP_REL} is not a valid video map; rerun the video intake optimizer`
    };
  }
  if (map.recipe_version !== api.RECIPE_VERSION) {
    return {
      approved: false,
      message: `video intake result stale: recipe version ${map.recipe_version} does not match current ${api.RECIPE_VERSION}; rerun the video intake optimizer`
    };
  }
  const declared: Map<string, VideoUseDecl> = new Map(api.readUses(path.join(root, api.VIDEO_USES_REL)).map((use: VideoUseDecl): [string, VideoUseDecl] => [use.use_id, use]));
  for (const entry of map.uses) {
    const sourceSha = sha256File(path.join(root, entry.source_path));
    if (sourceSha === null) {
      return {
        approved: false,
        message: `video intake result stale: membership changed, ${entry.source_path} is gone; rerun the video intake optimizer`
      };
    }
    if (sourceSha !== entry.source_hash) {
      return {
        approved: false,
        message: `video intake result stale: source hash mismatch for ${entry.source_path}; rerun the video intake optimizer`
      };
    }
    const outputSha = sha256File(path.join(root, entry.output_path));
    if (outputSha !== entry.output_hash) {
      return {
        approved: false,
        message: `video intake result stale: output hash mismatch for ${entry.output_path}; rerun the video intake optimizer`
      };
    }
    for (const caption of entry.captions) {
      const captionSha = sha256File(path.join(root, caption.path));
      if (captionSha !== caption.hash) {
        return {
          approved: false,
          message: `video intake result stale: caption hash mismatch for ${caption.path}; rerun the video intake optimizer`
        };
      }
    }
  }
  // A hold's retained candidate paths are listed files too (B-F4): the
  // reviewer reads those exact bytes while the hold stands, and a drifted
  // candidate hash is stale the same way a drifted output hash is.
  for (const hold of map.holds) {
    if (hold.candidate === undefined) continue;
    const candidateSha = sha256File(path.join(root, hold.candidate.output_path));
    if (candidateSha !== hold.candidate.output_hash) {
      return {
        approved: false,
        message: `video intake result stale: retained candidate hash mismatch for ${hold.candidate.output_path}; rerun the video intake optimizer`
      };
    }
    for (const cap of hold.candidate.captions) {
      if (sha256File(path.join(root, cap.path)) !== cap.hash) {
        return {
          approved: false,
          message: `video intake result stale: retained candidate caption hash mismatch for ${cap.path}; rerun the video intake optimizer`
        };
      }
    }
  }
  const listed: Set<string> = new Set(
    map.uses.flatMap((entry) => [entry.output_path, entry.poster, ...entry.captions.map((c) => c.path)])
  );
  for (const hold of map.holds) {
    if (hold.candidate === undefined) continue;
    listed.add(hold.candidate.output_path);
    for (const cap of hold.candidate.captions) listed.add(cap.path);
    if (hold.candidate.poster !== undefined) listed.add(hold.candidate.poster);
  }
  const unlistedOutput: string | undefined = walkFiles(path.join(root, api.MANAGED_VIDEOS_REL), root)
    .find((rel) => !listed.has(rel));
  if (unlistedOutput !== undefined) {
    return {
      approved: false,
      message: `video intake result stale: output membership changed, unlisted file ${unlistedOutput}; rerun the video intake optimizer`
    };
  }
  const mappedUseIds = new Set([...map.uses.map((e) => e.use_id), ...map.holds.map((h) => h.use_id)]);
  for (const useId of declared.keys()) {
    if (!mappedUseIds.has(useId)) {
      return {
        approved: false,
        message: `video intake result stale: declared use ${useId} is absent from the map; rerun the video intake optimizer`
      };
    }
  }
  for (const entry of map.uses) {
    const use: VideoUseDecl | undefined = declared.get(entry.use_id);
    if (use === undefined || use.source_path !== entry.source_path || use.role !== entry.role
      || use.text_alternative !== entry.text_alternative
      || JSON.stringify(use.listening_review) !== JSON.stringify(entry.listening_review)) {
      return { approved: false, message: `video intake result stale: declaration changed for ${entry.use_id}; rerun the video intake optimizer` };
    }
    if (use.captions.length !== entry.captions.length || use.captions.some((caption) => {
      const mapped: MapCaption | undefined = entry.captions.find((candidate) => candidate.language === caption.language && candidate.label === caption.label);
      return mapped === undefined || (caption.path !== '' && sha256File(path.join(root, caption.path)) !== mapped.hash);
    })) {
      return { approved: false, message: `video intake result stale: source captions changed for ${entry.use_id}; rerun the video intake optimizer` };
    }
    const photoMapPath: string = path.join(root, PHOTO_MAP_REL);
    const poster: string | null = use.poster === undefined
      ? (entry.poster.startsWith(api.MANAGED_VIDEOS_REL + '/') ? entry.poster : null)
      : (fs.existsSync(photoMapPath) ? resolveMappedOutput(JSON.parse(fs.readFileSync(photoMapPath, 'utf8')) as PhotoMap, path.posix.basename(use.poster)) : null);
    if (poster !== entry.poster) {
      return { approved: false, message: `video intake result stale: poster declaration changed for ${entry.use_id}; rerun the video intake optimizer` };
    }
  }
  const known = new Set([
    ...map.uses.map((e) => e.source_path),
    ...map.holds.map((h) => holdSourcePath(h, declared)),
    ...[...declared.values()].flatMap((d) => d.captions.map((caption) => caption.path))
  ]);
  for (const rel of walkFiles(path.join(root, api.SOURCE_VIDEOS_REL), root)) {
    if (!known.has(rel)) {
      return {
        approved: false,
        message: `video intake result stale: membership changed, new file ${rel}; rerun the video intake optimizer`
      };
    }
  }
  if (map.uses.length === 0 && map.holds.length === 0) {
    return { approved: true };
  }
  const leftovers = leftoversFor(map, root, declared);
  applyTriageProblems(state, buildTriageProblems(
    { leftovers, gateFindings: [], unrunChecks: [], hardBreaks: [] },
    { phase: VIDEO_INTAKE_PHASE }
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
      message: `video intake holds approval until the operator answers fix or proceed: ${holds.join('; ')}`
    };
  }
  return { approved: true };
}

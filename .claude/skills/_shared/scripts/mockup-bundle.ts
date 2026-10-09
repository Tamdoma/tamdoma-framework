/**
 * Mockup bundle module (mockup-asset-bundle leaf, plan D2/D3).
 *
 * stageMockupBundle copies the current managed photo pool (media/web/photos,
 * per photo-map.json) into a self-contained delivery tree under
 * <outputPath>/assets/photos/, then does the same for the video pool
 * (media/web/videos per video-map.json, into assets/videos/), plus
 * assets/provenance.json binding each staged file to its source and
 * derivative hash and a typed video_groups[] per video use. Files already
 * under assets/ when staging runs (prep's logo/font copies) join provenance
 * as kind 'asset' entries with source_path = delivered_path, so every
 * staged file is hash-bound. A stale pool first triggers one optimizer
 * rerun; failures propagate, staging never builds on a stale pool. A spec
 * root with no video-map.json is photo-only: video_groups stays empty and
 * the video optimizer never runs.
 *
 * resolveReviewedBundle is the bundle-to-build adapter: it reads the reviewed
 * bundle only, verifies every delivered file against its provenance hash, and
 * never re-resolves to the pool. Missing or corrupt bytes raise an Error
 * carrying MOCKUP_BUNDLE_DERIVATIVE_MISSING and the delivered_path.
 *
 * CLI: bun mockup-bundle.ts stage --spec-root <root> --output-path <dir>
 * prints a one-line JSON summary {staged, provenance_path, pool_revision}.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  RECIPE_VERSION,
  SOURCE_PHOTOS_REL,
  MANAGED_PHOTOS_REL,
  PHOTO_MAP_REL,
  classifySourceExt,
  isLogoPath,
  resolveMappedOutput,
  type PhotoMap
} from './photo-intake-optimizer';
import {
  RECIPE_VERSION as VIDEO_RECIPE_VERSION,
  SOURCE_VIDEOS_REL,
  MANAGED_VIDEOS_REL,
  VIDEO_MAP_REL,
  VIDEO_USES_REL,
  readUses,
  type HoldCandidate,
  type MapCaption,
  type VideoHold,
  type VideoMap,
  type VideoRole,
  type VideoUseDecl,
  type VideoUseEntry
} from './video-intake-optimizer';

export interface BundleFileEntry {
  delivered_path: string;
  source_path: string;
  derivative_hash: string;
  kind: string;
}

export interface VideoGroupFile {
  delivered_path: string;
  source_path: string;
  hash: string;
}

export interface VideoGroupCaption extends VideoGroupFile {
  srclang: string;
  label: string;
}

export interface VideoGroup {
  use_id: string;
  role: VideoRole;
  video: VideoGroupFile;
  poster: VideoGroupFile;
  captions: VideoGroupCaption[];
  text_alternative?: string;
}

export interface BundleResult {
  staged: number;
  provenance_path: string;
  pool_revision: string;
}

const OPTIMIZER_PATH = path.resolve(import.meta.dir, 'photo-intake-optimizer.ts');
const VIDEO_OPTIMIZER_PATH = path.resolve(import.meta.dir, 'video-intake-optimizer.ts');
const PROVENANCE_REL_POSIX = 'assets/provenance.json';
const DERIVATIVE_MISSING = 'MOCKUP_BUNDLE_DERIVATIVE_MISSING';

const sha256Hex = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');
const sha256File = (absolute: string): string | null => {
  if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) return null;
  return sha256Hex(fs.readFileSync(absolute));
};
const toPosix = (p: string): string => p.split(path.sep).join('/');

const walkRel = (dir: string, root: string): string[] => {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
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

// Same currency bar as validate-photo-intake.ts: exact source membership,
// source hashes, recipe version and verified output bytes. Read-only.
const readFreshMap = (root: string): PhotoMap | null => {
  let map: PhotoMap;
  try {
    map = JSON.parse(fs.readFileSync(path.join(root, PHOTO_MAP_REL), 'utf8')) as PhotoMap;
  } catch {
    return null;
  }
  if (map.recipe_version !== RECIPE_VERSION) return null;
  for (const entry of map.entries) {
    const sourceSha = sha256File(path.join(root, entry.source_path));
    if (sourceSha === null || sourceSha !== entry.source_hash) return null;
    if (sha256File(path.join(root, entry.output_path)) !== entry.output_hash) return null;
  }
  const listed = new Set(map.entries.map((e) => e.output_path));
  if (walkRel(path.join(root, MANAGED_PHOTOS_REL), root).some((rel) => !listed.has(rel))) return null;
  for (const excl of map.excluded) {
    if (!fs.existsSync(path.join(root, excl.source_path))) return null;
  }
  const known = new Set([...map.entries.map((e) => e.source_path), ...map.excluded.map((e) => e.source_path)]);
  for (const rel of walkRel(path.join(root, SOURCE_PHOTOS_REL), root)) {
    if (known.has(rel)) continue;
    if (!isLogoPath(rel) && classifySourceExt(path.posix.extname(rel).slice(1)) === 'ignored') continue;
    return null;
  }
  return map;
};

const runOptimizer = (root: string): void => {
  const run = spawnSync(process.execPath, [OPTIMIZER_PATH, '--spec-root', root], { encoding: 'utf8' });
  if (run.error) throw run.error;
  if (run.status !== 0) {
    throw new Error('photo intake optimizer failed (exit ' + run.status + '): ' + run.stderr.trim());
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isVideoRole = (value: unknown): value is VideoRole =>
  value === 'background' || value === 'content' || value === 'uncertain';

const isMapCaption = (value: unknown): value is MapCaption =>
  isRecord(value) && typeof value.path === 'string' && typeof value.hash === 'string'
    && typeof value.language === 'string' && typeof value.label === 'string';

// Same structural bar as validate-video-intake.ts parseMap: the fields the
// currency mirror and the staging loop read, nothing more.
const parseVideoMap = (raw: unknown): VideoMap | null => {
  if (!isRecord(raw) || typeof raw.recipe_version !== 'string' || typeof raw.revision !== 'string'
    || !Array.isArray(raw.uses) || !Array.isArray(raw.holds)) return null;
  for (const use of raw.uses) {
    if (!isRecord(use) || typeof use.use_id !== 'string' || !isVideoRole(use.role)
      || typeof use.text_alternative !== 'string' || typeof use.source_path !== 'string'
      || typeof use.source_hash !== 'string' || typeof use.output_path !== 'string'
      || typeof use.output_hash !== 'string' || typeof use.poster !== 'string'
      || !Array.isArray(use.captions) || !use.captions.every(isMapCaption)) return null;
  }
  for (const hold of raw.holds) {
    if (!isRecord(hold) || typeof hold.use_id !== 'string'
      || typeof hold.reason !== 'string' || typeof hold.remedy !== 'string') return null;
    const candidate = hold.candidate;
    if (candidate !== undefined
      && (!isRecord(candidate) || typeof candidate.output_path !== 'string'
        || typeof candidate.output_hash !== 'string'
        || !Array.isArray(candidate.captions)
        || !candidate.captions.every((cap: unknown) => isRecord(cap) && typeof cap.path === 'string' && typeof cap.hash === 'string')
        || (candidate.poster !== undefined && typeof candidate.poster !== 'string'))) return null;
  }
  return {
    revision: raw.revision,
    recipe_version: raw.recipe_version,
    uses: raw.uses as VideoUseEntry[],
    holds: raw.holds as VideoHold[]
  };
};

/** A hold names a declared use_id or, for undeclared sources, the source
 * path itself (same rule as validate-video-intake.ts). */
const videoHoldSourcePath = (hold: VideoHold, declared: Map<string, VideoUseDecl>): string => {
  const decl = declared.get(hold.use_id);
  return decl !== undefined && decl.source_path !== '' ? decl.source_path : hold.use_id;
};

// Same currency bar as validate-video-intake.ts: recipe version, use source
// and output/caption hashes, retained hold-candidate hashes, managed-tree
// membership, declared-use coverage, declaration drift and source
// membership. Read-only.
const readFreshVideoMap = (root: string): VideoMap | null => {
  const mapPath = path.join(root, VIDEO_MAP_REL);
  if (!fs.existsSync(mapPath)) return null;
  const map = parseVideoMap(JSON.parse(fs.readFileSync(mapPath, 'utf8')));
  if (map === null || map.recipe_version !== VIDEO_RECIPE_VERSION) return null;
  const declared = new Map(readUses(path.join(root, VIDEO_USES_REL)).map((use) => [use.use_id, use]));
  for (const entry of map.uses) {
    if (sha256File(path.join(root, entry.source_path)) !== entry.source_hash) return null;
    if (sha256File(path.join(root, entry.output_path)) !== entry.output_hash) return null;
    for (const caption of entry.captions) {
      if (sha256File(path.join(root, caption.path)) !== caption.hash) return null;
    }
  }
  for (const hold of map.holds) {
    const candidate: HoldCandidate | undefined = hold.candidate;
    if (candidate === undefined) continue;
    if (sha256File(path.join(root, candidate.output_path)) !== candidate.output_hash) return null;
    for (const cap of candidate.captions) {
      if (sha256File(path.join(root, cap.path)) !== cap.hash) return null;
    }
  }
  const listed = new Set(
    map.uses.flatMap((entry) => [entry.output_path, entry.poster, ...entry.captions.map((c) => c.path)])
  );
  for (const hold of map.holds) {
    if (hold.candidate === undefined) continue;
    listed.add(hold.candidate.output_path);
    for (const cap of hold.candidate.captions) listed.add(cap.path);
    if (hold.candidate.poster !== undefined) listed.add(hold.candidate.poster);
  }
  if (walkRel(path.join(root, MANAGED_VIDEOS_REL), root).some((rel) => !listed.has(rel))) return null;
  const mappedUseIds = new Set([...map.uses.map((e) => e.use_id), ...map.holds.map((h) => h.use_id)]);
  for (const useId of declared.keys()) {
    if (!mappedUseIds.has(useId)) return null;
  }
  const photoMapPath = path.join(root, PHOTO_MAP_REL);
  for (const entry of map.uses) {
    const decl = declared.get(entry.use_id);
    if (decl === undefined || decl.source_path !== entry.source_path || decl.role !== entry.role
      || decl.text_alternative !== entry.text_alternative
      || JSON.stringify(decl.listening_review) !== JSON.stringify(entry.listening_review)) return null;
    if (decl.captions.length !== entry.captions.length || decl.captions.some((caption) => {
      const mapped = entry.captions.find((candidate) => candidate.language === caption.language && candidate.label === caption.label);
      return mapped === undefined || (caption.path !== '' && sha256File(path.join(root, caption.path)) !== mapped.hash);
    })) return null;
    const poster = decl.poster === undefined
      ? (entry.poster.startsWith(MANAGED_VIDEOS_REL + '/') ? entry.poster : null)
      : (fs.existsSync(photoMapPath) ? resolveMappedOutput(JSON.parse(fs.readFileSync(photoMapPath, 'utf8')) as PhotoMap, path.posix.basename(decl.poster)) : null);
    if (poster !== entry.poster) return null;
  }
  const known = new Set([
    ...map.uses.map((e) => e.source_path),
    ...map.holds.map((h) => videoHoldSourcePath(h, declared)),
    ...[...declared.values()].flatMap((d) => d.captions.map((caption) => caption.path))
  ]);
  for (const rel of walkRel(path.join(root, SOURCE_VIDEOS_REL), root)) {
    if (!known.has(rel)) return null;
  }
  return map;
};

const runVideoOptimizer = (root: string): void => {
  const run = spawnSync(process.execPath, [VIDEO_OPTIMIZER_PATH, '--spec-root', root], { encoding: 'utf8' });
  if (run.error) throw run.error;
  if (run.status !== 0) {
    throw new Error('video intake optimizer failed (exit ' + run.status + '): ' + run.stderr.trim());
  }
};

/**
 * Stage the managed pool into a self-contained bundle at outputPath
 * (absolute or specRoot-relative). Every map entry lands under
 * assets/photos/ keeping its subdirectory shape below media/web/photos/;
 * logos keep original bytes and extension. Each staged file is re-hashed
 * against the map before provenance.json is written. provenance.json lists
 * map entries in map order, then every other file already under assets/
 * sorted by delivered_path as kind 'asset' (provenance.json itself excluded),
 * and re-running over a staged bundle reproduces the same file.
 */
export async function stageMockupBundle(specRoot: string, outputPath: string): Promise<BundleResult> {
  const root = path.resolve(specRoot);
  const bundleDir = path.isAbsolute(outputPath) ? outputPath : path.join(root, outputPath);
  let map = readFreshMap(root);
  if (map === null) {
    runOptimizer(root);
    map = readFreshMap(root);
    if (map === null) {
      throw new Error('photo intake optimizer succeeded but the pool is still not current: ' + PHOTO_MAP_REL);
    }
  }
  const files: BundleFileEntry[] = [];
  for (const entry of map.entries) {
    const under = path.posix.relative(MANAGED_PHOTOS_REL, toPosix(entry.output_path));
    if (under.startsWith('..') || path.posix.isAbsolute(under)) {
      throw new Error('map output_path escapes the managed pool: ' + entry.output_path);
    }
    const delivered = 'assets/photos/' + under;
    const destAbs = path.join(bundleDir, delivered);
    fs.mkdirSync(path.dirname(destAbs), { recursive: true });
    fs.copyFileSync(path.join(root, entry.output_path), destAbs);
    const stagedHash = sha256File(destAbs);
    if (stagedHash !== entry.output_hash) {
      throw new Error(DERIVATIVE_MISSING + ': staged file ' + delivered + ' hashes ' + stagedHash + ', expected ' + entry.output_hash);
    }
    files.push({ delivered_path: delivered, source_path: entry.source_path, derivative_hash: entry.output_hash, kind: entry.kind });
  }

  // Video pass after the photo pass: every video-map uses[] entry stages its
  // output, poster and captions under assets/videos/ keeping the managed-tree
  // subfolder shape below media/web/videos/ (the same rule as photos). An
  // absent video-map.json means a photo-only project: no optimizer runs and
  // video_groups stays empty. A stale map triggers exactly one rerun; a
  // still-stale result fails staging. holds[] stage no bytes.
  const videoGroups: VideoGroup[] = [];
  let videoMap: VideoMap | null = null;
  if (fs.existsSync(path.join(root, VIDEO_MAP_REL))) {
    videoMap = readFreshVideoMap(root);
    if (videoMap === null) {
      runVideoOptimizer(root);
      videoMap = readFreshVideoMap(root);
      if (videoMap === null) {
        throw new Error('video intake optimizer succeeded but the pool is still not current: ' + VIDEO_MAP_REL);
      }
    }
  }
  if (videoMap !== null) {
    // memberSourcePath is the provenance source the group member names (the
    // original video source for the video itself); sourceRel is the pool
    // path the bytes are staged from. Declared posters resolve into the
    // managed photo pool, so its subfolder shape is preserved the same way.
    const stagedMembers = new Map<string, { memberSourcePath: string; sourceRel: string; derivativeHash: string }>();
    const videoPoolRelative = (poolPath: string): string => {
      const posix = toPosix(poolPath);
      for (const managed of [MANAGED_VIDEOS_REL, MANAGED_PHOTOS_REL]) {
        const under = path.posix.relative(managed, posix);
        if (under !== '' && !under.startsWith('..') && !path.posix.isAbsolute(under)) return under;
      }
      throw new Error('map member path escapes the managed pools: ' + poolPath);
    };
    const stageVideoMember = (memberSourcePath: string, sourceRel: string, expectedHash: string | null, kind: string): VideoGroupFile => {
      const delivered = 'assets/videos/' + videoPoolRelative(sourceRel);
      const prior = stagedMembers.get(delivered);
      if (prior !== undefined) {
        const member: VideoGroupFile = { delivered_path: delivered, source_path: prior.memberSourcePath, hash: prior.derivativeHash };
        if (prior.sourceRel === sourceRel || sha256File(path.join(root, sourceRel)) === prior.derivativeHash) return member;
        throw new Error('delivered path ' + delivered + ' collides across video pool members');
      }
      const destAbs = path.join(bundleDir, delivered);
      fs.mkdirSync(path.dirname(destAbs), { recursive: true });
      fs.copyFileSync(path.join(root, sourceRel), destAbs);
      const stagedHash = sha256File(destAbs);
      if (expectedHash !== null && stagedHash !== expectedHash) {
        throw new Error(DERIVATIVE_MISSING + ': staged file ' + delivered + ' hashes ' + stagedHash + ', expected ' + expectedHash);
      }
      const derivativeHash = stagedHash ?? sha256Hex(fs.readFileSync(destAbs));
      stagedMembers.set(delivered, { memberSourcePath, sourceRel, derivativeHash });
      files.push({ delivered_path: delivered, source_path: memberSourcePath, derivative_hash: derivativeHash, kind });
      return { delivered_path: delivered, source_path: memberSourcePath, hash: derivativeHash };
    };
    for (const use of videoMap.uses) {
      const video = stageVideoMember(use.source_path, use.output_path, use.output_hash, 'video');
      const poster = stageVideoMember(use.poster, use.poster, null, 'video-poster');
      const captions = use.captions.map((caption) => ({
        ...stageVideoMember(caption.path, caption.path, caption.hash, 'video-caption'),
        srclang: caption.language,
        label: caption.label
      }));
      videoGroups.push({
        use_id: use.use_id,
        role: use.role,
        video,
        poster,
        captions,
        ...(use.text_alternative !== '' ? { text_alternative: use.text_alternative } : {})
      });
    }
  }
  // Files prep copied into assets/ before staging (brand logo, client fonts)
  // are delivered bytes too: bind each to its staged hash as kind 'asset'.
  // Entries already covered by the map (assets/photos/**) are skipped, so a
  // re-stage is idempotent.
  const covered = new Set(files.map((f) => f.delivered_path));
  for (const rel of walkRel(path.join(bundleDir, 'assets'), bundleDir)) {
    if (rel === PROVENANCE_REL_POSIX || covered.has(rel)) continue;
    files.push({ delivered_path: rel, source_path: rel, derivative_hash: sha256Hex(fs.readFileSync(path.join(bundleDir, rel))), kind: 'asset' });
  }
  const provenancePath = path.join(bundleDir, PROVENANCE_REL_POSIX);
  fs.mkdirSync(path.dirname(provenancePath), { recursive: true });
  fs.writeFileSync(provenancePath, JSON.stringify({ files, video_groups: videoGroups }, null, 2) + '\n', 'utf8');
  return { staged: files.length, provenance_path: provenancePath, pool_revision: map.revision };
}

const derivativeMissing = (detail: string): Error => new Error(DERIVATIVE_MISSING + ': ' + detail);

const isBundleEntry = (value: unknown): value is BundleFileEntry => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return typeof v.delivered_path === 'string' && typeof v.source_path === 'string'
    && typeof v.derivative_hash === 'string' && typeof v.kind === 'string';
};

const isVideoGroupFile = (value: unknown): value is VideoGroupFile =>
  isRecord(value) && typeof value.delivered_path === 'string'
    && typeof value.source_path === 'string' && typeof value.hash === 'string';

const isVideoGroupCaption = (value: unknown): value is VideoGroupCaption =>
  isRecord(value) && isVideoGroupFile(value)
    && typeof value.srclang === 'string' && typeof value.label === 'string';

const isVideoGroup = (value: unknown): value is VideoGroup =>
  isRecord(value) && typeof value.use_id === 'string' && isVideoRole(value.role)
    && isVideoGroupFile(value.video) && isVideoGroupFile(value.poster)
    && Array.isArray(value.captions) && value.captions.every(isVideoGroupCaption)
    && (value.text_alternative === undefined || typeof value.text_alternative === 'string');

/**
 * Return the reviewed bundle's entries with bytes read from bundleDir only.
 * Never touches the pool: a deleted or replaced pool file leaves the answer
 * unchanged. Missing files, hash mismatches and missing/malformed
 * assets/provenance.json throw MOCKUP_BUNDLE_DERIVATIVE_MISSING naming the
 * delivered_path (or provenance.json itself).
 */
export function resolveReviewedBundle(bundleDir: string): { files: (BundleFileEntry & { bytes: Buffer })[]; video_groups: VideoGroup[] } {
  const dir = path.resolve(bundleDir);
  const provenanceAbs = path.join(dir, PROVENANCE_REL_POSIX);
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(provenanceAbs, 'utf8'));
  } catch (err) {
    throw derivativeMissing(PROVENANCE_REL_POSIX + ': ' + (err as Error).message);
  }
  const entries = (parsed as { files?: unknown }).files;
  if (!Array.isArray(entries) || !entries.every(isBundleEntry)) {
    throw derivativeMissing(PROVENANCE_REL_POSIX + ': malformed provenance map');
  }
  const rawGroups = (parsed as { video_groups?: unknown }).video_groups;
  const videoGroups = rawGroups === undefined ? [] : rawGroups;
  if (!Array.isArray(videoGroups) || !videoGroups.every(isVideoGroup)) {
    throw derivativeMissing(PROVENANCE_REL_POSIX + ': malformed provenance map');
  }
  const verified = new Map<string, string>();
  const files = entries.map((entry) => {
    const abs = path.join(dir, entry.delivered_path);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      throw derivativeMissing(entry.delivered_path + ': not present in bundle ' + dir);
    }
    const bytes = fs.readFileSync(abs);
    const hash = sha256Hex(bytes);
    if (hash !== entry.derivative_hash) {
      throw derivativeMissing(entry.delivered_path + ': hashes ' + hash + ', expected ' + entry.derivative_hash);
    }
    verified.set(entry.delivered_path, hash);
    return { ...entry, bytes };
  });
  // Every group member is bound to a files[] entry: verify the recorded
  // member hash against the verified delivered bytes.
  const members = videoGroups.flatMap((group) => [
    group.video,
    group.poster,
    ...group.captions
  ]);
  for (const member of members) {
    if (verified.get(member.delivered_path) !== member.hash) {
      throw derivativeMissing(member.delivered_path + ': video_groups member is not bound to verified bundle bytes');
    }
  }
  return { files, video_groups: videoGroups };
}

const flagValue = (argv: string[], flag: string): string | null => {
  const at = argv.indexOf(flag);
  return at >= 0 && argv[at + 1] !== undefined && argv[at + 1] !== '' ? argv[at + 1] : null;
};

if (import.meta.main) {
  const argv = process.argv.slice(2);
  const specRoot = flagValue(argv, '--spec-root');
  const outputPath = flagValue(argv, '--output-path');
  if (argv[0] === 'stage' && specRoot !== null && outputPath !== null) {
    stageMockupBundle(specRoot, outputPath).then(
      (result) => console.log(JSON.stringify(result)),
      (err: unknown) => {
        console.error((err as Error).message);
        process.exitCode = 1;
      }
    );
  } else {
    console.error('usage: mockup-bundle.ts stage --spec-root <root> --output-path <dir>');
    process.exitCode = 1;
  }
}

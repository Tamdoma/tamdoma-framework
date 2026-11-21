#!/usr/bin/env bun
/**
 * site-media-publisher (site-media-publisher leaf, plan D1-D4).
 *
 * One publisher for the resolved media reference set: the reviewed mockup
 * bundle (via resolveReviewedBundle), assignment-manifest pool picks (via
 * photo-map.json), and the brand-assets lane. Raw uploads under
 * .spec/shared/business/media/{photos,videos}/ are never opened.
 *
 * Commands:
 *   map     compute the map and write <project>/public/site-media-map.json
 *   publish halt SITE_MEDIA_MAP_STALE when the committed map differs from a
 *           recompute, hash-verify every staged source byte, copy each
 *           destination once, rewrite the map, sweep only destinations it
 *           owns under the media root, then rewrite src/data JSON string
 *           values that name a mapped identity to the mapped url
 *   check   scan src astro/css/js/ts files for local URL literals and fail
 *           SITE_MEDIA_URL_UNPROVEN:<file>:<url> for each local asset URL
 *           absent from the committed map
 *
 * check/publish without a committed map fail SITE_MEDIA_MAP_MISSING. A
 * recorded derivative whose bytes are missing or hash-mismatched fails
 * SITE_MEDIA_DERIVATIVE_MISSING:<identity>; a verified byte set recorded
 * under an older pool revision publishes with a WARN, never the newer file.
 *
 * Usage:
 *   bun site-media-publisher.ts map|publish|check --project-path <root>
 *     --spec-root <spec> [--bundle-root <dir>] [--compositions <dir>]
 *     [--offer-slug <slug>] [--map-path <file>]
 */
import { createHash } from 'node:crypto';
import Ajv, { type ValidateFunction } from 'ajv';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { parseYamlObject, splitFrontmatter } from '../../../hooks/infrastructure/frontmatter-utils';
import sharp, { type Metadata } from 'sharp';
import {
  type BundleFileEntry,
  resolveReviewedBundle,
  type VideoGroup,
} from '../../_shared/scripts/mockup-bundle';
import {
  applyPhotoWebpEncode,
  BRAND_ENCODE_EXTS,
  MANAGED_PHOTOS_REL,
  PHOTO_MAP_REL,
  rasterEncodeGate,
  type PhotoMap,
} from '../../_shared/scripts/photo-intake-optimizer';

export interface SiteMediaEntry {
  source_hash: string;
  revision: string;
  url: string;
  kind: 'photo' | 'video' | 'brand' | 'asset';
  /** Probed pixel dimensions of the published photo bytes (EXIF orientation applied). */
  width?: number;
  height?: number;
  /** q80 WebP width candidates strictly below the photo width followed by
   * the published file itself at its width — the complete responsive list,
   * largest last. Omitted when the photo is narrower than every candidate
   * width. */
  candidates?: { url: string; width: number }[];
}

export interface SiteMediaCaption {
  url: string;
  srclang: string;
  label: string;
}

export interface SiteMediaVideoGroup {
  role: string;
  video: string;
  poster: string;
  captions: SiteMediaCaption[];
  text_alternative?: string;
}

export interface SiteMediaFile {
  url_path: string;
  identity: string;
  hash: string;
  source: 'bundle' | 'pool' | 'brand';
}

export interface SiteMediaMap {
  $schema: 'site-media-map-v1';
  revision: string;
  favicon_url: string | null;
  entries: Record<string, SiteMediaEntry>;
  video_groups: Record<string, SiteMediaVideoGroup>;
  files: SiteMediaFile[];
}

export interface PublisherInput {
  projectPath: string;
  specRoot: string;
  bundleRoot?: string;
  compositionsDir?: string;
  designSystem?: string;
  offerSlug?: string;
  mapPath?: string;
}

export interface CheckFinding {
  file: string;
  url: string;
}

export interface PublishResult {
  copied: string[];
  removed: string[];
  map_path: string;
  rewritten: { file: string; from: string; to: string }[];
  warnings: string[];
}

const MAP_FILENAME = 'site-media-map.json';
const ASSIGNMENT_MANIFEST_NAME = 'assignment-manifest.json';
const BRAND_ASSETS_REL = '.spec/shared/business/brand/assets';

const ERR_DERIVATIVE = 'SITE_MEDIA_DERIVATIVE_MISSING';
const ERR_PHOTO_UNREADABLE = 'SITE_MEDIA_PHOTO_UNREADABLE';
const ERR_MAP_MISSING = 'SITE_MEDIA_MAP_MISSING';
const ERR_MAP_STALE = 'SITE_MEDIA_MAP_STALE';
const ERR_NAME_COLLISION = 'SITE_MEDIA_NAME_COLLISION';
const ERR_URL_UNPROVEN = 'SITE_MEDIA_URL_UNPROVEN';
const ADAPTER_ERR = 'MOCKUP_BUNDLE_DERIVATIVE_MISSING';

const sha256Hex = (bytes: Buffer | string): string => createHash('sha256').update(bytes).digest('hex');
const toPosix = (p: string): string => p.split(path.sep).join('/');

// Canonical JSON: object keys sorted recursively so content comparison never
// trips on key order or whitespace.
const canonicalJson = (value: unknown): string => {
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  if (typeof value === 'object' && value !== null) {
    const record = value as Record<string, unknown>;
    return '{' + Object.keys(record).sort()
      .map((key) => JSON.stringify(key) + ':' + canonicalJson(record[key])).join(',') + '}';
  }
  return JSON.stringify(value);
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Files below dir as posix paths relative to root, dotfile basenames skipped. */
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

const derivativeMissing = (identity: string, detail: string): Error =>
  new Error(ERR_DERIVATIVE + ':' + identity + ' ' + detail);

const photoUnreadable = (identity: string, err: unknown): Error =>
  new Error(ERR_PHOTO_UNREADABLE + ':' + identity + ' ' + ((err as Error).message ?? String(err)));

// ---------------------------------------------------------------------------
// input lanes
// ---------------------------------------------------------------------------

interface AssignedImage {
  source_identity: string;
  derivative_hash: string;
  pool_revision: string;
}

interface ManifestSlot {
  assigned?: unknown;
}

const assignedImages = (compositionsDir: string | undefined): AssignedImage[] => {
  if (compositionsDir === undefined) return [];
  const file = path.join(compositionsDir, ASSIGNMENT_MANIFEST_NAME);
  if (!fs.existsSync(file)) return [];
  const data: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isRecord(data) || !Array.isArray(data.slots)) return [];
  return (data.slots as ManifestSlot[]).flatMap((slot): AssignedImage[] => {
    const a = isRecord(slot) ? slot.assigned : undefined;
    if (!isRecord(a) || typeof a.source_identity !== 'string'
      || typeof a.derivative_hash !== 'string' || typeof a.pool_revision !== 'string') return [];
    return [{ source_identity: a.source_identity, derivative_hash: a.derivative_hash, pool_revision: a.pool_revision }];
  });
};

const readPhotoMap = (specRoot: string): PhotoMap | null => {
  const file = path.join(specRoot, PHOTO_MAP_REL);
  if (!fs.existsSync(file)) return null;
  const data: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isRecord(data) || typeof data.revision !== 'string' || !Array.isArray(data.entries)) return null;
  return data as unknown as PhotoMap;
};

/** Bundle bytes are hash-verified by the adapter itself; its error is
 * rethrown under the publisher's own missing-derivative code. */
const loadBundle = (bundleRoot: string): { files: (BundleFileEntry & { bytes: Buffer })[]; video_groups: VideoGroup[] } => {
  try {
    return resolveReviewedBundle(bundleRoot);
  } catch (err) {
    const message = (err as Error).message;
    if (message.startsWith(ADAPTER_ERR + ':')) {
      throw new Error(ERR_DERIVATIVE + ':' + message.slice(ADAPTER_ERR.length + 1));
    }
    throw err;
  }
};

interface PlannedItem {
  identity: string;
  /** sha256 of the bytes that land at the destination (the encoded
   * derivative for encoded brand rasters). */
  hash: string;
  /** sha256 of the staged source bytes; equals hash for kept originals. */
  sourceHash: string;
  ext: string;
  rawUrlPath: string;
  source: 'bundle' | 'pool' | 'brand';
  kind: 'photo' | 'video' | 'brand' | 'asset';
  revision: string;
  /** photo-width-candidates: parent photo identity when this item is a
   * derived width candidate; absent for planned sources. */
  candidateOf?: string;
  /** Probed dimensions of the photo's published bytes (EXIF orientation applied). */
  width?: number;
  height?: number;
  /** Published bytes: the WebP derivative for encoded brand rasters, else
   * the staged source bytes. */
  bytes: Buffer;
}

/** brand-raster-webp D2/D4: a brand-lane raster encodes to WebP when its
 * extension is encodable, its basename is not a chrome/SEO name, it is not
 * the design-system-declared logo, and the shared frame gate finds it
 * single-frame. Returns the encoded bytes, or null for a kept original — an
 * unprobable raster stays byte cargo, never a plan failure. */
const encodeBrandRaster = async (
  identity: string,
  basename: string,
  ext: string,
  sourceBytes: Buffer,
  declared: ReadonlySet<string>,
): Promise<Buffer | null> => {
  if (!BRAND_ENCODE_EXTS.has(ext)) return null;
  if (CHROME_SEO_NAME.test(basename) || declared.has(identity)) return null;
  let meta: Metadata;
  try {
    meta = await sharp(sourceBytes).metadata();
  } catch {
    return null;
  }
  if (rasterEncodeGate(meta.format, sourceBytes, meta.pages) !== null) return null;
  try {
    return await applyPhotoWebpEncode(sharp(sourceBytes).rotate()).toBuffer();
  } catch {
    return null;
  }
};

/** photo-width-candidates D1-D3: every photo wider than a fixed width
 * emits a q80 WebP candidate at that width, encoded from the verified
 * source bytes (the same recipe as the intake pool). */
const CANDIDATE_WIDTHS: readonly number[] = [640, 1024];

/** Probe the photo's published bytes and derive its width candidates.
 * Any decode or encode failure is SITE_MEDIA_PHOTO_UNREADABLE — a verified
 * byte set that cannot be decoded is a broken source, never a publish. */
const derivePhotoItem = async (item: PlannedItem): Promise<PlannedItem[]> => {
  try {
    const meta: Metadata = await sharp(item.bytes).metadata();
    const rotated = meta.orientation !== undefined && meta.orientation >= 5 && meta.orientation <= 8;
    item.width = rotated ? meta.height : meta.width;
    item.height = rotated ? meta.width : meta.height;
    const stem = item.rawUrlPath.slice(0, item.rawUrlPath.length - path.posix.extname(item.rawUrlPath).length);
    const candidates: PlannedItem[] = [];
    for (const w of CANDIDATE_WIDTHS) {
      if (item.width === undefined || w >= item.width) continue;
      const bytes = await applyPhotoWebpEncode(sharp(item.bytes).rotate().resize({ width: w })).toBuffer();
      candidates.push({
        identity: item.identity + '#' + w + 'w',
        candidateOf: item.identity,
        hash: sha256Hex(bytes),
        sourceHash: sha256Hex(bytes),
        ext: '.webp',
        rawUrlPath: stem + '-' + w + 'w.webp',
        source: item.source,
        kind: 'photo',
        revision: item.revision,
        width: w,
        bytes,
      });
    }
    return candidates;
  } catch (err) {
    throw photoUnreadable(item.identity, err);
  }
};

interface MediaPlan {
  map: SiteMediaMap;
  items: PlannedItem[];
  urlOf: Map<string, string>;
  warnings: string[];
}

const sanitizeUseId = (useId: string): string => {
  const cleaned = useId.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned === '' ? 'video' : cleaned;
};

// Declared chrome/SEO dependency names (plan reference closure): these are in
// the reference set even when no page literal names them (favicon, logo, og).
const CHROME_SEO_NAME = /^(?:logo|favicon|og(?:-image)?)[\w.-]*\.[a-z0-9]+$/i;

const TEXT_LOGO = /^text logo$/i;
const validateBrandDeclaration: ValidateFunction<{ logo?: string | null }> = new Ajv().compile({
  type: 'object',
  properties: { logo: { type: ['string', 'null'] } },
});

/** Declared brand refs: the design-system deliverable records its logo path in
 * design-system.md frontmatter (`logo:`), a spec-rooted or spec-relative path,
 * or the "text logo" flag. File-path values are declared brand-lane members
 * regardless of basename (B-F7); the identity written back to site-chrome is
 * the recorded string minus its optional repo-root leading slash, matching the
 * spec-relative shape prepass emits. */
const declaredBrandRefs = (designSystem: string | undefined, specRoot: string, warnings: string[]): Set<string> => {
  const refs = new Set<string>();
  if (designSystem === undefined) return refs;
  const abs = path.resolve(designSystem);
  // Accept the deliverable dir or any file inside it (tokens.yaml); the logo
  // declaration lives in design-system.md's frontmatter.
  const file = fs.existsSync(abs) && fs.statSync(abs).isFile()
    ? (path.basename(abs) === 'design-system.md' ? abs : path.join(path.dirname(abs), 'design-system.md'))
    : path.join(abs, 'design-system.md');
  if (!fs.existsSync(file)) return refs;
  const text = fs.readFileSync(file, 'utf8');
  const frontmatter = splitFrontmatter(text);
  if (frontmatter === null) return refs;
  const declaration = parseYamlObject(frontmatter.frontmatter);
  if (!validateBrandDeclaration(declaration)) {
    throw new Error('SITE_MEDIA_LOGO_INVALID:' + file + ' ' + JSON.stringify(validateBrandDeclaration.errors));
  }
  const value: string | null | undefined = declaration.logo;
  if (value === undefined || value === null || value === '' || TEXT_LOGO.test(value)) return refs;
  const specRel = value.replace(/^\/+/, '');
  const resolved = path.resolve(specRoot, specRel);
  const under = toPosix(path.relative(specRoot, resolved));
  if (under.startsWith('..') || path.isAbsolute(under) || !fs.existsSync(resolved)) {
    warnings.push('SITE_MEDIA_LOGO_UNRESOLVED: design-system logo ' + value + ' resolves to no file under the spec root');
    return refs;
  }
  refs.add(under);
  return refs;
};

// Text surfaces inside a staged bundle whose literals enumerate asset refs:
// pages, any assets/ text file (css url(), js strings, svg hrefs), root html.
const REF_SCAN_EXTS: ReadonlySet<string> = new Set([
  '.html', '.htm', '.css', '.js', '.mjs', '.json', '.svg', '.xml', '.txt',
]);
const ASSETS_TOKEN = /assets\/[A-Za-z0-9][^\s'"`)\]>\\]*/g;
const REL_TOKEN = /(?:^|[\s'"`(=\[])(\.\.?\/[^\s'"`)\]>\\]+)/g;

/** Local assets/… references enumerated from the bundle's own text files.
 * Returns delivered_path forms ('assets/…'); relative refs resolve against
 * the referencing file's directory. */
const bundleReferences = (bundleRoot: string): Set<string> => {
  const root = path.resolve(bundleRoot);
  const refs = new Set<string>();
  for (const rel of walkRel(root, root)) {
    if (rel === 'assets/provenance.json') continue;
    if (!REF_SCAN_EXTS.has(path.posix.extname(rel).toLowerCase())) continue;
    const dir = path.posix.dirname(rel);
    const text = fs.readFileSync(path.join(root, rel), 'utf8');
    for (const match of text.matchAll(ASSETS_TOKEN)) {
      refs.add(match[0].split('#')[0].split('?')[0]);
    }
    for (const match of text.matchAll(REL_TOKEN)) {
      const resolved = path.posix.normalize(path.posix.join(dir, match[1].split('#')[0].split('?')[0]));
      if (resolved.startsWith('assets/')) refs.add(resolved);
    }
  }
  return refs;
};

/** abs expressed relative to root as a posix path, when it stays inside root; else null. */
const underRoot = (abs: string, root: string): string | null => {
  const under = toPosix(path.relative(root, abs));
  return under !== '' && !under.startsWith('..') && !path.isAbsolute(under) ? under : null;
};

/** media/photos/<rel> when path sits below prefix, else null. */
const underPrefix = (rel: string, prefix: string): string | null => {
  const under = path.posix.relative(prefix, rel);
  return under !== '' && !under.startsWith('..') && !path.posix.isAbsolute(under) ? under : null;
};

const collect = async (input: PublisherInput, mediaRoot: string): Promise<{ items: PlannedItem[]; groups: VideoGroup[]; warnings: string[] }> => {
  const specRoot = path.resolve(input.specRoot);
  const items: PlannedItem[] = [];
  const seen = new Set<string>();
  const warnings: string[] = [];
  const push = (item: PlannedItem): void => {
    if (seen.has(item.identity)) return;
    seen.add(item.identity);
    items.push(item);
  };
  let groups: VideoGroup[] = [];
  const bundleByPath = new Map<string, BundleFileEntry & { bytes: Buffer }>();
  const bundleRootAbs = input.bundleRoot !== undefined ? path.resolve(input.bundleRoot) : null;
  const declaredBrand = declaredBrandRefs(input.designSystem, specRoot, warnings);
  /** A reviewed assignment records its source_identity project-relative
   * ('/.spec/...' or '/public/...'); the publisher speaks the bundle's
   * contained delivered_path. First candidate landing on a provenance-bound
   * bundle path wins; anything else stays verbatim so the lookup fails by
   * name. No basename or hash joining. */
  const containedIdentity = (identity: string): string => {
    if (bundleRootAbs === null) return identity;
    if (bundleByPath.has(identity)) return identity;
    const rel = identity.replace(/^\/+/, '');
    for (const base of [specRoot, path.resolve(input.projectPath)]) {
      const under = underRoot(path.resolve(base, rel), bundleRootAbs);
      if (under !== null && bundleByPath.has(under)) return under;
    }
    return identity;
  };
  // Assignments are read before the bundle lane: a reviewed-bundle assignment
  // is itself a declared reference, so its delivered_path stays in closure.
  const assignments = assignedImages(input.compositionsDir !== undefined ? path.resolve(input.compositionsDir) : undefined);

  if (input.bundleRoot !== undefined) {
    const bundle = loadBundle(input.bundleRoot);
    groups = bundle.video_groups;
    for (const file of bundle.files) bundleByPath.set(file.delivered_path, file);
    const declaredBundle: ReadonlySet<string> = new Set([...declaredBrand].map(containedIdentity));
    const reviewedAssigned = new Set(
      assignments.filter((a) => a.pool_revision === 'reviewed').map((a) => containedIdentity(a.source_identity)),
    );
    const memberDest = new Map<string, string>();
    for (const group of groups) {
      const dir = mediaRoot + 'videos/' + sanitizeUseId(group.use_id) + '-' + group.video.hash.slice(0, 8) + '/';
      const members = [group.video, group.poster, ...group.captions];
      for (const member of members) {
        memberDest.set(member.delivered_path, dir + path.posix.basename(member.delivered_path));
      }
    }
    // Reference closure (plan D4 revised, B-F3): only provenance files a
    // bundle text file names, video group members, or declared chrome/SEO
    // basenames enter the set; unreferenced staged pool mirrors stay out.
    const referenced = bundleReferences(input.bundleRoot);
    for (const file of bundle.files) {
      const member = memberDest.get(file.delivered_path);
      const declared = CHROME_SEO_NAME.test(path.posix.basename(file.delivered_path));
      if (member === undefined && !declared && !referenced.has(file.delivered_path)
        && !reviewedAssigned.has(file.delivered_path)) continue;
      let rawUrlPath: string;
      let kind: PlannedItem['kind'];
      if (member !== undefined) {
        rawUrlPath = member;
        kind = 'video';
      } else {
        const photoRel = underPrefix(file.delivered_path, 'assets/photos');
        if (photoRel !== null) {
          rawUrlPath = mediaRoot + 'photos/' + photoRel;
          kind = file.kind === 'logo' ? 'asset' : 'photo';
        } else {
          rawUrlPath = mediaRoot + 'brand/' + path.posix.basename(file.delivered_path);
          kind = 'brand';
        }
      }
      const hash = sha256Hex(file.bytes);
      if (hash !== file.derivative_hash) throw derivativeMissing(file.delivered_path, 'bundle bytes hash ' + hash);
      const ext = path.posix.extname(file.delivered_path);
      const encoded = kind === 'brand'
        ? await encodeBrandRaster(file.delivered_path, path.posix.basename(file.delivered_path), ext.slice(1).toLowerCase(), file.bytes, declaredBundle)
        : null;
      if (encoded !== null) {
        rawUrlPath = rawUrlPath.slice(0, rawUrlPath.length - ext.length) + '.webp';
      }
      const item: PlannedItem = {
        identity: file.delivered_path,
        hash: encoded === null ? hash : sha256Hex(encoded),
        sourceHash: hash,
        ext: encoded === null ? ext : '.webp',
        rawUrlPath,
        source: 'bundle',
        kind,
        revision: 'reviewed',
        bytes: encoded ?? file.bytes,
      };
      push(item);
      if (kind === 'photo') for (const candidate of await derivePhotoItem(item)) push(candidate);
    }
  }

  const poolMap = readPhotoMap(specRoot);
  const poolBySource = new Map<string, PhotoMap['entries'][number]>();
  const poolByOutput = new Map<string, PhotoMap['entries'][number]>();
  if (poolMap !== null) {
    for (const entry of poolMap.entries) {
      poolBySource.set(entry.source_path, entry);
      poolByOutput.set(entry.output_path, entry);
    }
  }
  const reviewedBrandPaths: ReadonlySet<string> = new Set(
    assignments.filter((assigned) => assigned.pool_revision === 'reviewed'
      && !bundleByPath.has(containedIdentity(assigned.source_identity)))
      .map((assigned) => assigned.source_identity.replace(/^\/+/, '')),
  );
  const brandByPath = new Map<string, PlannedItem>();
  const brandDir = path.join(specRoot, BRAND_ASSETS_REL);
  for (const rel of walkRel(brandDir, specRoot)) {
    // Brand lane carries declared chrome/SEO assets only (B-F3): chrome/SEO
    // basenames plus any file the design-system deliverable declares by path
    // (B-F7 — declared names are arbitrary). A full directory mirror would
    // ship assets no page or chrome declares.
    // brand-raster-webp: encodable rasters join even without a chrome name
    // or declaration so client textures publish as WebP; the encode
    // predicate still keeps chrome/declared/animated/multipage originals.
    const ext = path.posix.extname(rel);
    if (!CHROME_SEO_NAME.test(path.posix.basename(rel)) && !declaredBrand.has(rel)
      && !BRAND_ENCODE_EXTS.has(ext.slice(1).toLowerCase()) && !reviewedBrandPaths.has(rel)) continue;
    const bytes = fs.readFileSync(path.join(specRoot, rel));
    const hash = sha256Hex(bytes);
    const encoded = await encodeBrandRaster(rel, path.posix.basename(rel), ext.slice(1).toLowerCase(), bytes, declaredBrand);
    const item: PlannedItem = {
      identity: rel,
      hash: encoded === null ? hash : sha256Hex(encoded),
      sourceHash: hash,
      ext: encoded === null ? ext : '.webp',
      rawUrlPath: encoded === null
        ? mediaRoot + 'brand/' + path.posix.basename(rel)
        : mediaRoot + 'brand/' + path.posix.basename(rel, ext) + '.webp',
      source: 'brand',
      kind: 'brand',
      revision: 'reviewed',
      bytes: encoded ?? bytes,
    };
    push(item);
    brandByPath.set(rel, item);
  }
  for (const assigned of assignments) {
    const identity = assigned.source_identity;
    if (assigned.pool_revision === 'reviewed') {
      const file = bundleByPath.get(containedIdentity(identity));
      if (file === undefined) {
        // reviewed-brand-publish: a reviewed fill outside the bundle resolves
        // through the brand lane by its exact path under
        // .spec/shared/business/brand/assets, the recorded hash checked
        // against the source bytes; the verbatim identity aliases the same
        // planned item and url. No basename or hash joining.
        const brand = brandByPath.get(identity.replace(/^\/+/, ''));
        if (brand !== undefined) {
          if (assigned.derivative_hash !== brand.sourceHash) {
            throw derivativeMissing(identity, 'recorded hash ' + assigned.derivative_hash + ' but brand source hashes ' + brand.sourceHash);
          }
          push({ ...brand, identity: assigned.source_identity });
          continue;
        }
        // recorded-photo-identity: after bundle and brand, a reviewed fill
        // naming a photo-map entry resolves through the record — stripped to
        // the no-slash form like the brand lane, the output_path kind checked
        // first so a path equal to both kinds pins output_hash. The recorded
        // hash must equal the record's hash for that path kind (the assigner
        // hashes the bytes at media_path: the derivative at output_path, or
        // the raw upload at source_path), and the bytes at output_path must
        // hash to output_hash for both kinds. The verbatim identity plans the
        // pool item shape under its own key.
        const rel = identity.replace(/^\/+/, '');
        const record = poolByOutput.get(rel) ?? poolBySource.get(rel);
        if (record !== undefined) {
          const kind: 'output' | 'source' = rel === record.output_path ? 'output' : 'source';
          const expected = kind === 'output' ? record.output_hash : record.source_hash;
          if (assigned.derivative_hash !== expected) {
            throw derivativeMissing(identity, 'recorded hash ' + assigned.derivative_hash + ' but photo-map ' + kind + '_hash ' + expected);
          }
          const outAbs = path.join(specRoot, record.output_path);
          let bytes: Buffer;
          try {
            bytes = fs.readFileSync(outAbs);
          } catch {
            throw derivativeMissing(identity, 'no bytes at ' + record.output_path);
          }
          const hash = sha256Hex(bytes);
          if (hash !== record.output_hash) {
            throw derivativeMissing(identity, 'output_hash ' + record.output_hash + ' but bytes at ' + record.output_path + ' hash ' + hash);
          }
          const relOut = underPrefix(toPosix(record.output_path), MANAGED_PHOTOS_REL);
          if (relOut === null) throw derivativeMissing(identity, 'output_path escapes the managed pool: ' + record.output_path);
          // push dedupes by identity: an identity shared with a pool pick
          // needs the pool item's own revision so both orders emit the same
          // canonical entry.
          const peer = assignments.find((a) => a.pool_revision !== 'reviewed' && a.source_identity === rel);
          const item: PlannedItem = {
            identity,
            hash,
            sourceHash: hash,
            ext: path.posix.extname(record.output_path),
            rawUrlPath: mediaRoot + 'photos/' + relOut,
            source: 'pool',
            kind: record.kind === 'logo' ? 'asset' : 'photo',
            revision: peer !== undefined ? peer.pool_revision : (poolMap as PhotoMap).revision,
            bytes,
          };
          push(item);
          if (item.kind === 'photo') for (const candidate of await derivePhotoItem(item)) push(candidate);
          continue;
        }
        throw derivativeMissing(identity, 'reviewed assignment is not in the reviewed bundle (or no --bundle-root was given)');
      }
      if (file.derivative_hash !== assigned.derivative_hash) {
        throw derivativeMissing(identity, 'recorded hash ' + assigned.derivative_hash + ' but bundle binds ' + file.derivative_hash);
      }
      // Entry key stays the verbatim identity (data rewrites and provenance
      // read it); the alias shares the delivered_path's destination. push's
      // seen makes it a no-op when the identity already is the delivered_path.
      const planned = items.find((i) => i.identity === file.delivered_path);
      if (planned !== undefined) push({ ...planned, identity: assigned.source_identity });
      continue; // the bundle lane already planned this delivered_path
    }
    const entry = poolBySource.get(identity);
    if (entry === undefined) throw derivativeMissing(identity, 'not in ' + PHOTO_MAP_REL);
    const outAbs = path.join(specRoot, entry.output_path);
    let bytes: Buffer;
    try {
      bytes = fs.readFileSync(outAbs);
    } catch {
      throw derivativeMissing(identity, 'no bytes at ' + entry.output_path);
    }
    const hash = sha256Hex(bytes);
    if (hash !== assigned.derivative_hash || entry.output_hash !== assigned.derivative_hash) {
      throw derivativeMissing(identity, 'recorded hash ' + assigned.derivative_hash + ' but ' + entry.output_path + ' hashes ' + hash);
    }
    if (poolMap !== null && assigned.pool_revision !== poolMap.revision) {
      warnings.push('WARN: ' + identity + ' recorded under pool revision ' + assigned.pool_revision
        + ' (current ' + poolMap.revision + '); publishing the recorded bytes');
    }
    const rel = underPrefix(toPosix(entry.output_path), MANAGED_PHOTOS_REL);
    if (rel === null) throw derivativeMissing(identity, 'output_path escapes the managed pool: ' + entry.output_path);
    const item: PlannedItem = {
      identity,
      hash,
      sourceHash: hash,
      ext: path.posix.extname(entry.output_path),
      rawUrlPath: mediaRoot + 'photos/' + rel,
      source: 'pool',
      kind: 'photo',
      revision: assigned.pool_revision,
      bytes,
    };
    push(item);
    for (const candidate of await derivePhotoItem(item)) push(candidate);
  }

  return { items, groups, warnings };
};

// ---------------------------------------------------------------------------
// map computation
// ---------------------------------------------------------------------------

/** Dedup on bytes+extension (first planned destination wins), then disambiguate
 * same-destination different-byte collisions with -<hash8> before the ext;
 * the first planned file keeps the plain name. */
const resolveDestinations = (items: PlannedItem[]): Map<string, string> => {
  const winners: PlannedItem[] = [];
  const dupes: [PlannedItem, PlannedItem][] = [];
  const byBytes = new Map<string, PlannedItem>();
  for (const item of items) {
    const prior = byBytes.get(item.hash + '|' + item.ext);
    if (prior !== undefined) {
      dupes.push([item, prior]);
      continue;
    }
    byBytes.set(item.hash + '|' + item.ext, item);
    winners.push(item);
  }
  const byDest = new Map<string, PlannedItem[]>();
  for (const winner of winners) {
    const group = byDest.get(winner.rawUrlPath);
    if (group === undefined) byDest.set(winner.rawUrlPath, [winner]);
    else group.push(winner);
  }
  const urlOf = new Map<string, string>();
  const allRaw = new Set(winners.map((w) => w.rawUrlPath));
  for (const [dest, group] of byDest) {
    // brand-raster-webp criterion 6: a .webp destination is one encoded
    // raster's name; a second claimant would overwrite it — name every
    // colliding source, never disambiguate silently.
    if (group.length > 1 && dest.endsWith('.webp')) {
      throw new Error(ERR_NAME_COLLISION + ':' + path.posix.basename(dest)
        + ' ' + group.map((g) => g.identity).join(' vs '));
    }
    for (const [index, item] of group.entries()) {
      if (index === 0) {
        urlOf.set(item.identity, dest);
        continue;
      }
      const ext = path.posix.extname(dest);
      const stem = dest.slice(0, dest.length - ext.length);
      const renamed = stem + '-' + item.hash.slice(0, 8) + ext;
      if (allRaw.has(renamed) || [...urlOf.values()].includes(renamed)) {
        throw new Error(ERR_NAME_COLLISION + ':' + path.posix.basename(dest));
      }
      urlOf.set(item.identity, renamed);
    }
  }
  for (const [item, winner] of dupes) {
    urlOf.set(item.identity, urlOf.get(winner.identity) as string);
  }
  return urlOf;
};

const planMedia = async (input: PublisherInput): Promise<MediaPlan> => {
  const mediaRoot = input.offerSlug !== undefined
    ? 'offers/' + input.offerSlug + '/media/'
    : 'media/';
  const { items, groups, warnings } = await collect(input, mediaRoot);
  const urlOf = resolveDestinations(items);

  const candidatesByParent = new Map<string, { url: string; width: number }[]>();
  for (const item of items) {
    if (item.candidateOf === undefined) continue;
    const list = candidatesByParent.get(item.candidateOf) ?? [];
    list.push({ url: '/' + (urlOf.get(item.identity) as string), width: item.width as number });
    candidatesByParent.set(item.candidateOf, list);
  }
  const candidatesByUrl = new Map<string, { url: string; width: number }[]>(
    [...candidatesByParent].map(([identity, list]) => ['/' + (urlOf.get(identity) as string), list]),
  );

  const entries: Record<string, SiteMediaEntry> = {};
  for (const item of items) {
    if (item.candidateOf !== undefined) continue;
    const url = '/' + (urlOf.get(item.identity) as string);
    // The list lists the derived smaller renditions then the published
    // file itself at its width (satellite site-dist precedent); a photo
    // with no smaller rendition carries no candidates at all.
    const derived = item.kind === 'photo' ? candidatesByUrl.get(url) : undefined;
    const candidates = derived !== undefined && derived.length > 0 && item.width !== undefined
      ? [...derived, { url, width: item.width }].sort((a, b) => a.width - b.width)
      : undefined;
    entries[item.identity] = {
      source_hash: item.sourceHash,
      revision: item.revision,
      url,
      kind: item.kind,
      ...(item.width !== undefined ? { width: item.width } : {}),
      ...(item.height !== undefined ? { height: item.height } : {}),
      ...(candidates !== undefined && candidates.length > 0 ? { candidates } : {}),
    };
  }

  const videoGroups: Record<string, SiteMediaVideoGroup> = {};
  for (const group of [...groups].sort((a, b) => (a.use_id < b.use_id ? -1 : 1))) {
    const memberUrl = (deliveredPath: string): string => '/' + (urlOf.get(deliveredPath) as string);
    entries[group.use_id] = {
      source_hash: group.video.hash,
      revision: 'reviewed',
      url: memberUrl(group.video.delivered_path),
      kind: 'video',
    };
    videoGroups[group.use_id] = {
      role: group.role,
      video: memberUrl(group.video.delivered_path),
      poster: memberUrl(group.poster.delivered_path),
      captions: group.captions.map((caption) => ({
        url: memberUrl(caption.delivered_path),
        srclang: caption.srclang,
        label: caption.label,
      })),
      ...(group.text_alternative !== undefined ? { text_alternative: group.text_alternative } : {}),
    };
  }

  const sortedEntries = Object.fromEntries(Object.keys(entries).sort().map((k) => [k, entries[k]]));
  const files: SiteMediaFile[] = [];
  const seenDest = new Set<string>();
  for (const item of items) {
    const dest = urlOf.get(item.identity) as string;
    if (seenDest.has(dest)) continue;
    seenDest.add(dest);
    files.push({ url_path: dest, identity: item.identity, hash: item.hash, source: item.source });
  }
  files.sort((a, b) => (a.url_path < b.url_path ? -1 : 1));

  const favicon = files.find((f) => /(^|\/)brand\/favicon\.[^/]+$/.test(f.url_path));
  const body = {
    entries: sortedEntries,
    video_groups: videoGroups,
    files,
    favicon_url: favicon === undefined ? null : '/' + favicon.url_path,
  };
  const map: SiteMediaMap = {
    $schema: 'site-media-map-v1',
    revision: sha256Hex(canonicalJson(body)),
    favicon_url: body.favicon_url,
    entries: sortedEntries,
    video_groups: videoGroups,
    files,
  };
  return { map, items, urlOf, warnings };
};

export async function computeMediaMap(input: PublisherInput): Promise<SiteMediaMap> {
  return (await planMedia(input)).map;
}

const serializeMap = (map: SiteMediaMap): string => JSON.stringify(map, null, 2) + '\n';

const mapPathOf = (input: PublisherInput): string =>
  input.mapPath !== undefined
    ? path.resolve(input.mapPath)
    : input.offerSlug !== undefined
      ? path.join(path.resolve(input.projectPath), 'public', 'offers', input.offerSlug, MAP_FILENAME)
      : path.join(path.resolve(input.projectPath), 'public', MAP_FILENAME);

// ---------------------------------------------------------------------------
// publish
// ---------------------------------------------------------------------------

const REWRITE_IMAGE_BASENAME = /^\/images\//;

/** Rewrite exact string values that name a known identity, plus /images/…
 * literals whose tail basename resolves to exactly one published file. */
const rewriteDataFiles = (
  projectPath: string,
  map: SiteMediaMap,
  offerSlug?: string,
): { file: string; from: string; to: string }[] => {
  // Offer-scoped publishes only rewrite the offer's own data root; shared
  // src/data stays read-only like every other offer lane.
  const dataDir = offerSlug !== undefined
    ? path.join(projectPath, 'src', 'offers', offerSlug, 'data')
    : path.join(projectPath, 'src', 'data');
  const rewritten: { file: string; from: string; to: string }[] = [];
  const identityToUrl = new Map<string, string>();
  for (const [identity, entry] of Object.entries(map.entries)) identityToUrl.set(identity, entry.url);
  const urlPaths = map.files.map((f) => f.url_path);
  const visit = (value: unknown, file: string): unknown => {
    if (Array.isArray(value)) return value.map((v) => visit(v, file));
    if (isRecord(value)) {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, visit(v, file)]));
    }
    if (typeof value !== 'string' || value === '') return value;
    // Repo-root-style values ("/​.spec/...") name the same identity as their
    // spec-relative form; both must rewrite.
    const direct = identityToUrl.get(value) ?? (value.startsWith('/') ? identityToUrl.get(value.slice(1)) : undefined);
    if (direct !== undefined) {
      rewritten.push({ file, from: value, to: direct });
      return direct;
    }
    if (REWRITE_IMAGE_BASENAME.test(value)) {
      const tail = path.posix.basename(value);
      const matches = urlPaths.filter((u) => path.posix.basename(u) === tail);
      if (matches.length === 1) {
        rewritten.push({ file, from: value, to: '/' + matches[0] });
        return '/' + matches[0];
      }
    }
    return value;
  };
  for (const rel of walkRel(dataDir, dataDir)) {
    if (!rel.endsWith('.json')) continue;
    const abs = path.join(dataDir, rel);
    const before = rewritten.length;
    const data = visit(JSON.parse(fs.readFileSync(abs, 'utf8')), rel);
    if (rewritten.length > before) fs.writeFileSync(abs, JSON.stringify(data, null, 2) + '\n', 'utf8');
  }
  return rewritten;
};

export async function publishMedia(input: PublisherInput): Promise<PublishResult> {
  const projectPath = path.resolve(input.projectPath);
  const plan = await planMedia(input);
  const mapFile = mapPathOf(input);
  if (!fs.existsSync(mapFile)) throw new Error(ERR_MAP_MISSING + ': ' + mapFile);
  const committed: unknown = JSON.parse(fs.readFileSync(mapFile, 'utf8'));
  if (canonicalJson(committed) !== canonicalJson(plan.map)) {
    throw new Error(ERR_MAP_STALE + ': committed map at ' + mapFile + ' differs from a recompute; rerun the map command');
  }

  const mediaRootRel = input.offerSlug !== undefined
    ? 'offers/' + input.offerSlug + '/media'
    : 'media';
  const publishedFile: string = mapFile + '.published.json';
  const validatePublished: ValidateFunction<string[]> = new Ajv().compile<string[]>({
    type: 'array',
    uniqueItems: true,
    items: {
      type: 'string',
      allOf: [
        { pattern: '^' + mediaRootRel + '/[^\\\\]+$' },
        { not: { pattern: '(^|/)\\.\\.?(/|$)' } },
      ],
    },
  });
  const previous: string[] = fs.existsSync(publishedFile)
    ? JSON.parse(fs.readFileSync(publishedFile, 'utf8')) as string[]
    : [];
  if (!validatePublished(previous)) {
    throw new Error('SITE_MEDIA_OWNERSHIP_INVALID:' + publishedFile + ' ' + JSON.stringify(validatePublished.errors));
  }
  const keep = new Set(plan.map.files.map((f) => f.url_path));
  const copied: string[] = [];
  for (const file of plan.map.files) {
    const abs = path.join(projectPath, 'public', file.url_path);
    if (fs.existsSync(abs) && sha256Hex(fs.readFileSync(abs)) === file.hash) continue;
    const item = plan.items.find((i) => i.identity === file.identity) as PlannedItem;
    if (sha256Hex(item.bytes) !== file.hash) throw derivativeMissing(file.identity, 'staged bytes no longer verify');
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, item.bytes);
    copied.push(file.url_path);
  }

  const removed: string[] = [];
  for (const urlPath of previous) {
    if (!keep.has(urlPath)) {
      fs.rmSync(path.join(projectPath, 'public', urlPath), { force: true });
      removed.push(urlPath);
    }
  }

  fs.mkdirSync(path.dirname(mapFile), { recursive: true });
  fs.writeFileSync(mapFile, serializeMap(plan.map), 'utf8');
  const rewritten = rewriteDataFiles(projectPath, plan.map, input.offerSlug);
  fs.writeFileSync(publishedFile, JSON.stringify([...keep].sort(), null, 2) + '\n', 'utf8');
  return { copied: copied.sort(), removed: removed.sort(), map_path: mapFile, rewritten, warnings: plan.warnings };
}

// ---------------------------------------------------------------------------
// check
// ---------------------------------------------------------------------------

const QUOTED = /['"`]([^'"`\n]+)['"`]/g;
const URL_FN = /url\(\s*['"`]?([^'"`)\s]+)['"`]?\s*\)/g;
const IMPORT_SPEC = /(?:import|export)\s[^'"`]*?from\s*['"`][^'"`]*['"`]|import\s*['"`][^'"`]*['"`]|import\s*\(\s*['"`][^'"`]*['"`]\s*\)/g;
const FILE_BASENAME = /^[\w-]+\.[a-z0-9]+$/;
const CODE_EXT = /\.(astro|tsx?|jsx)$/i;

/** file-like basename, never a bare name or code module. */
const isAssetLiteral = (lit: string): boolean =>
  (lit.includes('/') || lit.startsWith('.')) && FILE_BASENAME.test(path.posix.basename(lit));

const literalsOf = (text: string): string[] => {
  const stripped = text.replace(IMPORT_SPEC, ' ');
  const out: string[] = [];
  for (const match of stripped.matchAll(URL_FN)) out.push(match[1]);
  for (const match of stripped.matchAll(QUOTED)) out.push(match[1]);
  return out;
};

/**
 * Equivalence (contract §4):
 *  - 'assets/…' (or mockup-relative './…', '../…') is proven when it is a map
 *    entry identity;
 *  - '/media/…' or 'media/…' is proven when it equals a map url or url_path;
 *  - every other local non-route literal is SITE_MEDIA_URL_UNPROVEN.
 */
const provenance = (lit: string, urls: Set<string>, identities: Set<string>): 'skip' | 'proven' | 'unproven' => {
  let v = lit.trim();
  if (v === '' || v.includes(' ') || /^https?:\/\//.test(v) || v.startsWith('//') || v.startsWith('data:') || v.startsWith('#')) return 'skip';
  v = v.split('#')[0].split('?')[0];
  if (v === '' || !isAssetLiteral(v)) return 'skip';
  if (v.startsWith('/')) {
    if (!/^\/(?:media|images|assets)\/|^\/offers\/[^/]+\/(?:media|images|assets)\//.test(v)) return 'skip';
    return urls.has(v) ? 'proven' : 'unproven';
  }
  if (v.startsWith('./') || v.startsWith('../')) {
    // Relative refs only matter when they name a media lane: an assets/ or
    // media/ leak is an unrewritten mockup ref; ./fonts/, ./dep.js etc. are
    // site-owned paths the publisher does not govern.
    const inner = v.replace(/^(?:\.\.\/|\.\/)+/, '');
    if (inner.startsWith('assets/')) return identities.has(inner) ? 'proven' : 'unproven';
    if (inner.startsWith('media/') || inner.startsWith('images/')) {
      return urls.has(inner) || urls.has('/' + inner) || identities.has(inner) ? 'proven' : 'unproven';
    }
    return 'skip';
  }
  const first = v.split('/')[0];
  if (first.includes('.')) return 'skip'; // protocol-less host like cdn.example.com/a.png
  if (v.startsWith('assets/')) return identities.has(v) ? 'proven' : 'unproven';
  // a bare module path ('utils/format.ts') is not a URL literal
  if (CODE_EXT.test(v)) return 'skip';
  if (first === 'media' || first === 'images' || first === 'offers'
    || urls.has(v) || urls.has('/' + v) || identities.has(v) || identities.has('assets/' + v)) {
    return urls.has(v) || urls.has('/' + v) || identities.has(v) || identities.has('assets/' + v) ? 'proven' : 'unproven';
  }
  return 'skip'; // bare relative refs outside media lanes are site-owned
};

export function checkEmittedUrls(input: PublisherInput): CheckFinding[] {
  const projectPath = path.resolve(input.projectPath);
  const mapFile = mapPathOf(input);
  if (!fs.existsSync(mapFile)) throw new Error(ERR_MAP_MISSING + ': ' + mapFile);
  const map = JSON.parse(fs.readFileSync(mapFile, 'utf8')) as SiteMediaMap;
  const urls = new Set<string>();
  const identities = new Set<string>(Object.keys(map.entries));
  for (const entry of Object.values(map.entries)) urls.add(entry.url);
  for (const file of map.files) {
    urls.add('/' + file.url_path);
    urls.add(file.url_path);
  }
  const findings: CheckFinding[] = [];
  const seen = new Set<string>();
  const srcDir: string = input.offerSlug !== undefined
    ? path.join(projectPath, 'src', 'offers', input.offerSlug)
    : path.join(projectPath, 'src');
  for (const rel of walkRel(srcDir, projectPath)) {
    if (!/\.(astro|css|js|ts)$/.test(rel)) continue;
    if ((input.offerSlug === undefined && rel.startsWith('src/offers/')) || rel.includes('/06-images/')) continue;
    for (const lit of literalsOf(fs.readFileSync(path.join(projectPath, rel), 'utf8'))) {
      if (provenance(lit, urls, identities) !== 'unproven') continue;
      const key = rel + '|' + lit;
      if (seen.has(key)) continue;
      seen.add(key);
      findings.push({ file: rel, url: lit });
    }
  }
  return findings;
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const flagValue = (argv: string[], flag: string): string | undefined => {
  const at = argv.indexOf(flag);
  return at >= 0 && argv[at + 1] !== undefined && argv[at + 1] !== '' ? argv[at + 1] : undefined;
};

const USAGE = 'usage: site-media-publisher.ts map|publish|check --project-path <root> --spec-root <spec> '
  + '[--bundle-root <dir>] [--compositions <dir>] [--design-system <dir-or-design-system.md>] '
  + '[--offer-slug <slug>] [--map-path <file>]';

const parseInput = (argv: string[]): PublisherInput => ({
  projectPath: flagValue(argv, '--project-path') ?? '',
  specRoot: flagValue(argv, '--spec-root') ?? '',
  bundleRoot: flagValue(argv, '--bundle-root'),
  compositionsDir: flagValue(argv, '--compositions'),
  designSystem: flagValue(argv, '--design-system'),
  offerSlug: flagValue(argv, '--offer-slug'),
  mapPath: flagValue(argv, '--map-path'),
});

if (import.meta.main) {
  const argv = process.argv.slice(2);
  const command = argv[0];
  const input = parseInput(argv);
  const badUsage = input.projectPath === ''
    || (command !== 'check' && input.specRoot === '');
  if ((command !== 'map' && command !== 'publish' && command !== 'check') || badUsage) {
    console.error(USAGE);
    process.exitCode = 2;
  } else {
    try {
      if (command === 'map') {
        const plan = await planMedia(input);
        for (const warning of plan.warnings) console.error(warning);
        const mapFile = mapPathOf(input);
        fs.mkdirSync(path.dirname(mapFile), { recursive: true });
        fs.writeFileSync(mapFile, serializeMap(plan.map), 'utf8');
        console.log(JSON.stringify({ map_path: mapFile, revision: plan.map.revision }));
      } else if (command === 'publish') {
        const result = await publishMedia(input);
        for (const warning of result.warnings) console.error(warning);
        console.log(JSON.stringify(result));
      } else {
        const findings = checkEmittedUrls(input);
        for (const finding of findings) {
          console.error(ERR_URL_UNPROVEN + ':' + finding.file + ':' + finding.url);
        }
        console.log(JSON.stringify(findings));
        if (findings.length > 0) process.exitCode = 1;
      }
    } catch (err) {
      console.error((err as Error).message);
      process.exitCode = 1;
    }
  }
}

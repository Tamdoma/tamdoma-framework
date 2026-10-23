// Photo intake optimizer (photo-intake-optimizer leaf, plan D1-D5).
//
// Converts the eligible photo pool under .spec/shared/business/media/photos/
// to WebP derivatives under .spec/shared/business/media/web/photos/ plus a
// photo-map.json manifest, published as one completed revision via
// stage-then-swap. Originals are never modified.
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import sharp, { type Metadata, type OutputInfo, type Sharp } from 'sharp';

export const RECIPE_VERSION = '1';
export const SOURCE_PHOTOS_REL = '.spec/shared/business/media/photos';
export const MANAGED_PHOTOS_REL = '.spec/shared/business/media/web/photos';
export const PHOTO_MAP_REL = '.spec/shared/business/media/web/photo-map.json';

const PARTIAL_PREFIX = '.partial-';
const NEW_MAP_NAME = '.photo-map.json.new';

export const ELIGIBLE_EXTS: ReadonlySet<string> = new Set(['jpg', 'jpeg', 'png', 'tif', 'tiff', 'webp', 'avif']);

/** Extensions the brand lane encodes to WebP (brand-raster-webp D2): a
 * narrower set than ELIGIBLE_EXTS — already-web formats are never
 * re-encoded. Shared with site-media-publisher. */
export const BRAND_ENCODE_EXTS: ReadonlySet<string> = new Set(['png', 'jpg', 'jpeg', 'tif', 'tiff']);
// Image-like but unsupported: these hold approval via triage. Anything else
// (README, notes, dotfiles) is ignored silently.
export const UNSUPPORTED_IMAGE_EXTS: ReadonlySet<string> = new Set([
  'heic', 'heif', 'hif', 'gif', 'bmp', 'dib', 'svg', 'svgz', 'ico', 'cur',
  'psd', 'psb', 'tga', 'exr', 'hdr', 'jp2', 'jpx', 'j2k', 'pbm', 'pgm', 'ppm', 'pnm',
  'cr2', 'cr3', 'nef', 'nrw', 'arw', 'srf', 'sr2', 'dng', 'raf', 'orf', 'rw2', 'rwl', 'pef', 'srw', 'raw'
]);

export type PhotoKind = 'photo' | 'logo';

export interface PhotoEntry {
  source_path: string;
  source_hash: string;
  output_path: string;
  output_hash: string;
  width: number;
  height: number;
  bytes: number;
  kind: PhotoKind;
}

export interface ExcludedEntry {
  source_path: string;
  reason: string;
  action: string;
}

export interface PhotoMap {
  revision: string;
  recipe_version: string;
  entries: PhotoEntry[];
  excluded: ExcludedEntry[];
}

export interface PhotoIntakeResult {
  map: PhotoMap;
  converted: number;
  copied: number;
  excluded: number;
}

const sha256Hex = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');

const toPosix = (p: string): string => p.split(path.sep).join('/');

/** D3 (B-F1): deterministic unique output name per source path and content.
 * Content in the tag means a changed source lands under a new name, so the
 * previous revision's bytes stay readable with their old hashes until the
 * map switch flips. Rerun-stable: same path and bytes give the same name. */
export function outputRelPath(sourceRelPath: string, sourceBytes: Buffer): string {
  const dir = path.posix.dirname(sourceRelPath);
  const stem = path.posix.basename(sourceRelPath, path.posix.extname(sourceRelPath));
  const tag = sha256Hex(Buffer.concat([Buffer.from(sourceRelPath, 'utf8'), Buffer.from([0]), sourceBytes])).slice(0, 8);
  return `${dir}/${stem}-${tag}.webp`;
}

/** B-F1 logos: same content-derived naming as photos, but the original
 * extension and bytes are preserved (byte-identical copy, never converted).
 * A changed logo lands under a new name, so old logo bytes stay readable
 * until the map switch flips. */
export function logoOutputRelPath(sourceRelPath: string, sourceBytes: Buffer): string {
  const dir = path.posix.dirname(sourceRelPath);
  const stem = path.posix.basename(sourceRelPath, path.posix.extname(sourceRelPath));
  const ext = path.posix.extname(sourceRelPath).toLowerCase();
  const tag = sha256Hex(Buffer.concat([Buffer.from(sourceRelPath, 'utf8'), Buffer.from([0]), sourceBytes])).slice(0, 8);
  return `${dir}/${stem}-${tag}${ext}`;
}

const walkFiles = (dir: string): string[] => {
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const name of fs.readdirSync(d)) {
      const abs = path.join(d, name);
      if (fs.statSync(abs).isDirectory()) walk(abs);
      else out.push(abs);
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return out;
};

export type SourceClass = 'eligible' | 'unsupported' | 'ignored';

export function classifySourceExt(ext: string): SourceClass {
  const lower = ext.toLowerCase();
  if (ELIGIBLE_EXTS.has(lower)) return 'eligible';
  if (UNSUPPORTED_IMAGE_EXTS.has(lower)) return 'unsupported';
  return 'ignored';
}

export function isLogoPath(sourceRel: string): boolean {
  return sourceRel.split('/').includes('logos');
}

/** B-F2/D12: resolve a README-named original filename to its derivative.
 * Returns the entry's output_path on exactly one basename match, else null
 * (unknown or ambiguous names fall back to semantic search). */
export function resolveMappedOutput(map: PhotoMap, sourceBasename: string): string | null {
  const matches = map.entries.filter((e) => path.posix.basename(e.source_path) === sourceBasename);
  return matches.length === 1 ? matches[0].output_path : null;
}

const computeRevision = (entries: PhotoEntry[], excluded: ExcludedEntry[]): string => {
  const canonical = JSON.stringify({
    recipe_version: RECIPE_VERSION,
    entries: [...entries].sort((a, b) => (a.source_path < b.source_path ? -1 : 1)),
    excluded: [...excluded].sort((a, b) => (a.source_path < b.source_path ? -1 : 1))
  });
  return sha256Hex(Buffer.from(canonical, 'utf8')).slice(0, 16);
};

const hasPngAnimation = (bytes: Buffer): boolean => {
  for (let offset: number = 8; offset + 12 <= bytes.length; offset += bytes.readUInt32BE(offset) + 12) {
    const chunk: string = bytes.toString('ascii', offset + 4, offset + 8);
    if (chunk === 'acTL') return true;
    if (chunk === 'IDAT') return false;
  }
  return false;
};

/** The photo recipe's WebP encode settings (brand-raster-webp D1). Applied
 * at the end of each caller's pipeline: the photo pool resizes and converts
 * colorspace first, the brand lane encodes at source dimensions. */
export const applyPhotoWebpEncode = (pipe: Sharp): Sharp =>
  pipe.webp({ quality: 80, alphaQuality: 100 });

/** The single-frame gate shared by the photo pool's exclusion and the brand
 * lane's encode decision (brand-raster-webp D4): returns the exclusion
 * reason for animated or multipage rasters, null for a single frame. */
export const rasterEncodeGate = (format: string | undefined, bytes: Buffer, pages: number | undefined): string | null => {
  if (format === 'png' && hasPngAnimation(bytes)) return 'animated PNG';
  if ((pages ?? 1) > 1) return `multipage image (${pages} pages)`;
  return null;
};

// B-F1: publication is prepare-then-switch. New outputs land in the live
// tree under new names (temp file plus atomic rename each), so the previous
// revision stays fully readable until the single map rename flips the
// revision. Recovery is just temp-litter removal: every other state is
// either a complete revision or safely re-runnable.
function clearTempLitter(managedDir: string, newMapPath: string): void {
  fs.rmSync(newMapPath, { force: true });
  if (!fs.existsSync(managedDir)) return;
  const walk = (dir: string): void => {
    for (const name of fs.readdirSync(dir)) {
      const abs = path.join(dir, name);
      if (fs.statSync(abs).isDirectory()) {
        walk(abs);
      } else if (name.startsWith(PARTIAL_PREFIX)) {
        fs.rmSync(abs, { force: true });
      }
    }
  };
  walk(managedDir);
}

export async function runPhotoIntake(specRoot: string): Promise<PhotoIntakeResult> {
  const root = path.resolve(specRoot);
  const sourceDir = path.join(root, SOURCE_PHOTOS_REL);
  const webDir = path.join(root, '.spec/shared/business/media/web');
  const managedDir = path.join(root, MANAGED_PHOTOS_REL);
  const mapPath = path.join(root, PHOTO_MAP_REL);
  const newMapPath = path.join(webDir, NEW_MAP_NAME);

  clearTempLitter(managedDir, newMapPath);

  const entries: PhotoEntry[] = [];
  const excluded: ExcludedEntry[] = [];
  let converted = 0;
  let copied = 0;
  fs.mkdirSync(managedDir, { recursive: true });

  const absoluteSources = walkFiles(sourceDir)
    .map((abs) => toPosix(path.relative(root, abs)))
    .filter((rel) => path.posix.basename(rel).length > 0 && !path.posix.basename(rel).startsWith('.'))
    .sort();
  for (const sourceRel of absoluteSources) {
    const sourceAbs = path.join(root, sourceRel);
    const ext = path.posix.extname(sourceRel).slice(1).toLowerCase();
    if (isLogoPath(sourceRel)) {
      const logoBytes = fs.readFileSync(sourceAbs);
      const destRel = path.posix.join(
        MANAGED_PHOTOS_REL,
        path.posix.relative(SOURCE_PHOTOS_REL, path.posix.dirname(sourceRel)),
        path.posix.basename(logoOutputRelPath(sourceRel, logoBytes))
      );
      const destAbs = path.join(root, destRel);
      const tmpAbs = path.join(path.dirname(destAbs), PARTIAL_PREFIX + path.basename(destAbs));
      fs.mkdirSync(path.dirname(destAbs), { recursive: true });
      // Content-derived name: new bytes land beside old bytes during
      // prepare, so the old revision stays fully readable until the switch.
      fs.copyFileSync(sourceAbs, tmpAbs);
      fs.renameSync(tmpAbs, destAbs);
      const sourceBytes = logoBytes;
      const copiedBytes = fs.readFileSync(destAbs);
      let logoWidth = 0;
      let logoHeight = 0;
      try {
        const logoMeta = await sharp(sourceAbs).metadata();
        logoWidth = logoMeta.width ?? 0;
        logoHeight = logoMeta.height ?? 0;
      } catch {
        // Unprobable logo (e.g. svg): dims stay 0, bytes are still exact.
      }
      entries.push({
        source_path: sourceRel,
        source_hash: sha256Hex(sourceBytes),
        output_path: destRel,
        output_hash: sha256Hex(copiedBytes),
        width: logoWidth,
        height: logoHeight,
        bytes: copiedBytes.length,
        kind: 'logo'
      });
      copied += 1;
      continue;
    }
    const sourceClass = classifySourceExt(ext);
    if (sourceClass !== 'eligible') {
      if (sourceClass === 'unsupported') {
        excluded.push({ source_path: sourceRel, reason: `unsupported format .${ext}`, action: 'export as JPEG' });
      }
      continue;
    }
    const sourceBytes = fs.readFileSync(sourceAbs);
    let meta: Metadata;
    try {
      meta = await sharp(sourceAbs).metadata();
    } catch (err) {
      excluded.push({ source_path: sourceRel, reason: `unreadable: ${(err as Error).message}`, action: 'export as JPEG' });
      continue;
    }
    const gateReason = rasterEncodeGate(meta.format, sourceBytes, meta.pages);
    if (gateReason !== null) {
      excluded.push({ source_path: sourceRel, reason: gateReason, action: 'export as JPEG' });
      continue;
    }
    const destRel = path.posix.join(
      MANAGED_PHOTOS_REL,
      path.posix.relative(SOURCE_PHOTOS_REL, path.posix.dirname(sourceRel)),
      path.posix.basename(outputRelPath(sourceRel, sourceBytes))
    );
    const destAbs = path.join(root, destRel);
    const tmpAbs = path.join(path.dirname(destAbs), PARTIAL_PREFIX + path.basename(destAbs));
    fs.mkdirSync(path.dirname(destAbs), { recursive: true });
    let info: OutputInfo;
    try {
      info = await applyPhotoWebpEncode(
        sharp(sourceAbs)
          .rotate()
          .resize({ width: 1920, withoutEnlargement: true })
          .toColorspace('srgb'),
      )
        .toFile(tmpAbs);
      fs.renameSync(tmpAbs, destAbs);
    } catch (err) {
      excluded.push({ source_path: sourceRel, reason: `conversion failed: ${(err as Error).message}`, action: 'export as JPEG' });
      continue;
    }
    const outBytes = fs.readFileSync(destAbs);
    entries.push({
      source_path: sourceRel,
      source_hash: sha256Hex(sourceBytes),
      output_path: destRel,
      output_hash: sha256Hex(outBytes),
      width: info.width,
      height: info.height,
      bytes: info.size,
      kind: 'photo'
    });
    converted += 1;
  }

  entries.sort((a, b) => (a.source_path < b.source_path ? -1 : 1));
  excluded.sort((a, b) => (a.source_path < b.source_path ? -1 : 1));
  const map: PhotoMap = { revision: computeRevision(entries, excluded), recipe_version: RECIPE_VERSION, entries, excluded };
  fs.mkdirSync(webDir, { recursive: true });
  // The one completed-revision switch: a single atomic file rename. Readers
  // see the old complete map or the new complete map, never a mix.
  fs.writeFileSync(newMapPath, JSON.stringify(map, null, 2) + '\n', 'utf8');
  fs.renameSync(newMapPath, mapPath);
  // Retire outputs the new revision no longer lists, plus any temp litter.
  const listed = new Set(entries.map((e) => e.output_path));
  for (const abs of walkFiles(managedDir)) {
    const rel = toPosix(path.relative(root, abs));
    if (!listed.has(rel)) fs.rmSync(abs, { force: true });
  }

  return { map, converted, copied, excluded: excluded.length };
}

const parseSpecRoot = (argv: string[]): string => {
  const flag = argv.indexOf('--spec-root');
  if (flag >= 0 && argv[flag + 1] !== undefined && argv[flag + 1] !== '') return argv[flag + 1];
  return process.cwd();
};

if (import.meta.main) {
  runPhotoIntake(parseSpecRoot(process.argv.slice(2))).then(
    (summary) => {
      console.log(JSON.stringify({ revision: summary.map.revision, converted: summary.converted, copied: summary.copied, excluded: summary.excluded }));
    },
    (err: unknown) => {
      console.error(`photo-intake-optimizer failed: ${(err as Error).message}`);
      process.exitCode = 1;
    }
  );
}

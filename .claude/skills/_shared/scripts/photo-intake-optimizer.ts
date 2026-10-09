// Photo intake optimizer (photo-intake-optimizer leaf, plan D1-D5).
//
// Converts the eligible photo pool under .spec/shared/business/media/photos/
// to WebP derivatives under .spec/shared/business/media/web/photos/ plus a
// photo-map.json manifest, published as one completed revision via
// stage-then-swap. Originals are never modified.
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import sharp, { type Metadata, type OutputInfo } from 'sharp';

export const RECIPE_VERSION = '1';
export const SOURCE_PHOTOS_REL = '.spec/shared/business/media/photos';
export const MANAGED_PHOTOS_REL = '.spec/shared/business/media/web/photos';
export const PHOTO_MAP_REL = '.spec/shared/business/media/web/photo-map.json';

const STAGING_DIR_NAME = 'photos.staging';
const STAGING_MAP_NAME = 'photo-map.json.staging';
const PREV_DIR_NAME = 'photos.prev';

export const ELIGIBLE_EXTS: ReadonlySet<string> = new Set(['jpg', 'jpeg', 'png', 'tif', 'tiff', 'webp', 'avif']);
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

/** D3: deterministic unique output name per source path. */
export function outputRelPath(sourceRelPath: string): string {
  const dir = path.posix.dirname(sourceRelPath);
  const stem = path.posix.basename(sourceRelPath, path.posix.extname(sourceRelPath));
  const tag = sha256Hex(Buffer.from(sourceRelPath, 'utf8')).slice(0, 8);
  return `${dir}/${stem}-${tag}.webp`;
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

interface PublishPaths {
  managedDir: string;
  mapPath: string;
  stagingDir: string;
  stagingMapPath: string;
  prevDir: string;
  prevPhotosDir: string;
  prevMapPath: string;
}

// B-F1 recovery: a rerun first restores the previous completed revision to
// live (or completes an interrupted move-in) before converting anything, so
// a kill during conversion always leaves previous-complete live.
function recoverInterruptedRun(p: PublishPaths): void {
  const stagingMapExists = fs.existsSync(p.stagingMapPath);
  const stagingExists = fs.existsSync(p.stagingDir);
  const prevExists = fs.existsSync(p.prevDir);
  const liveMapExists = fs.existsSync(p.mapPath);
  if (stagingMapExists && !stagingExists && prevExists && !liveMapExists) {
    // Killed between tree swap-in and map swap-in: complete the publish.
    fs.renameSync(p.stagingMapPath, p.mapPath);
    fs.rmSync(p.prevDir, { recursive: true, force: true });
    return;
  }
  fs.rmSync(p.stagingDir, { recursive: true, force: true });
  fs.rmSync(p.stagingMapPath, { force: true });
  if (!fs.existsSync(p.managedDir) && fs.existsSync(p.prevPhotosDir)) {
    fs.renameSync(p.prevPhotosDir, p.managedDir);
  }
  if (!fs.existsSync(p.mapPath) && fs.existsSync(p.prevMapPath)) {
    fs.renameSync(p.prevMapPath, p.mapPath);
  }
  fs.rmSync(p.prevDir, { recursive: true, force: true });
}

export async function runPhotoIntake(specRoot: string): Promise<PhotoIntakeResult> {
  const root = path.resolve(specRoot);
  const sourceDir = path.join(root, SOURCE_PHOTOS_REL);
  const webDir = path.join(root, '.spec/shared/business/media/web');
  const managedDir = path.join(root, MANAGED_PHOTOS_REL);
  const mapPath = path.join(root, PHOTO_MAP_REL);
  const stagingDir = path.join(webDir, STAGING_DIR_NAME);
  const stagingMapPath = path.join(webDir, STAGING_MAP_NAME);
  const prevDir = path.join(webDir, PREV_DIR_NAME);
  const prevPhotosDir = path.join(prevDir, 'photos');
  const prevMapPath = path.join(prevDir, 'photo-map.json');

  recoverInterruptedRun({ managedDir, mapPath, stagingDir, stagingMapPath, prevDir, prevPhotosDir, prevMapPath });

  const entries: PhotoEntry[] = [];
  const excluded: ExcludedEntry[] = [];
  let converted = 0;
  let copied = 0;
  fs.mkdirSync(stagingDir, { recursive: true });

  const absoluteSources = walkFiles(sourceDir)
    .map((abs) => toPosix(path.relative(root, abs)))
    .filter((rel) => path.posix.basename(rel).length > 0 && !path.posix.basename(rel).startsWith('.'))
    .sort();
  for (const sourceRel of absoluteSources) {
    const sourceAbs = path.join(root, sourceRel);
    const ext = path.posix.extname(sourceRel).slice(1).toLowerCase();
    if (isLogoPath(sourceRel)) {
      const destRel = path.posix.join(MANAGED_PHOTOS_REL, path.posix.relative(SOURCE_PHOTOS_REL, sourceRel));
      const destAbs = path.join(stagingDir, path.relative(managedDir, path.join(root, destRel)));
      fs.mkdirSync(path.dirname(destAbs), { recursive: true });
      fs.copyFileSync(sourceAbs, destAbs);
      const sourceBytes = fs.readFileSync(sourceAbs);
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
    if (meta.format === 'png' && hasPngAnimation(sourceBytes)) {
      excluded.push({ source_path: sourceRel, reason: 'animated PNG', action: 'export as JPEG' });
      continue;
    }
    if ((meta.pages ?? 1) > 1) {
      excluded.push({ source_path: sourceRel, reason: `multipage image (${meta.pages} pages)`, action: 'export as JPEG' });
      continue;
    }
    const destRel = path.posix.join(
      MANAGED_PHOTOS_REL,
      path.posix.relative(SOURCE_PHOTOS_REL, path.posix.dirname(sourceRel)),
      path.posix.basename(outputRelPath(sourceRel))
    );
    const destAbs = path.join(stagingDir, path.relative(managedDir, path.join(root, destRel)));
    fs.mkdirSync(path.dirname(destAbs), { recursive: true });
    let info: OutputInfo;
    try {
      info = await sharp(sourceAbs)
        .rotate()
        .resize({ width: 1920, withoutEnlargement: true })
        .toColorspace('srgb')
        .webp({ quality: 80, alphaQuality: 100 })
        .toFile(destAbs);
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
  fs.writeFileSync(stagingMapPath, JSON.stringify(map, null, 2) + '\n', 'utf8');

  // B-F1: one completed-revision switch. The live tree and map move away to
  // a complete prev revision before the staged revision moves in, so the old
  // map is never live alongside a non-old tree. Every observable live state
  // is the previous complete revision (validator passes), a missing part
  // (validator refuses), or the new complete revision.
  fs.rmSync(prevDir, { recursive: true, force: true });
  fs.mkdirSync(prevDir, { recursive: true });
  if (fs.existsSync(managedDir)) fs.renameSync(managedDir, prevPhotosDir);
  if (fs.existsSync(mapPath)) fs.renameSync(mapPath, prevMapPath);
  fs.renameSync(stagingDir, managedDir);
  fs.renameSync(stagingMapPath, mapPath);
  fs.rmSync(prevDir, { recursive: true, force: true });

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

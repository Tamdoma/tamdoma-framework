/**
 * Mockup bundle module (mockup-asset-bundle leaf, plan D2/D3).
 *
 * stageMockupBundle copies the current managed photo pool (media/web/photos,
 * per photo-map.json) into a self-contained delivery tree under
 * <outputPath>/assets/photos/ plus assets/provenance.json binding each staged
 * file to its source and derivative hash. Files already under assets/ when
 * staging runs (prep's logo/font copies) join provenance as kind 'asset'
 * entries with source_path = delivered_path, so every staged file is
 * hash-bound. A stale pool first triggers one optimizer rerun; failures
 * propagate, staging never builds on a stale pool.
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
  type PhotoMap
} from './photo-intake-optimizer';

export interface BundleFileEntry {
  delivered_path: string;
  source_path: string;
  derivative_hash: string;
  kind: string;
}

export interface BundleResult {
  staged: number;
  provenance_path: string;
  pool_revision: string;
}

const OPTIMIZER_PATH = path.resolve(import.meta.dir, 'photo-intake-optimizer.ts');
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
  fs.writeFileSync(provenancePath, JSON.stringify({ files }, null, 2) + '\n', 'utf8');
  return { staged: files.length, provenance_path: provenancePath, pool_revision: map.revision };
}

const derivativeMissing = (detail: string): Error => new Error(DERIVATIVE_MISSING + ': ' + detail);

const isBundleEntry = (value: unknown): value is BundleFileEntry => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return typeof v.delivered_path === 'string' && typeof v.source_path === 'string'
    && typeof v.derivative_hash === 'string' && typeof v.kind === 'string';
};

/**
 * Return the reviewed bundle's entries with bytes read from bundleDir only.
 * Never touches the pool: a deleted or replaced pool file leaves the answer
 * unchanged. Missing files, hash mismatches and missing/malformed
 * assets/provenance.json throw MOCKUP_BUNDLE_DERIVATIVE_MISSING naming the
 * delivered_path (or provenance.json itself).
 */
export function resolveReviewedBundle(bundleDir: string): { files: (BundleFileEntry & { bytes: Buffer })[] } {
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
  return {
    files: entries.map((entry) => {
      const abs = path.join(dir, entry.delivered_path);
      if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
        throw derivativeMissing(entry.delivered_path + ': not present in bundle ' + dir);
      }
      const bytes = fs.readFileSync(abs);
      const hash = sha256Hex(bytes);
      if (hash !== entry.derivative_hash) {
        throw derivativeMissing(entry.delivered_path + ': hashes ' + hash + ', expected ' + entry.derivative_hash);
      }
      return { ...entry, bytes };
    })
  };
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

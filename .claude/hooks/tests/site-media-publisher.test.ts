/**
 * site-media-publisher tests (U1: publisher module)
 *
 * Boundary tests for .claude/skills/dev-build-astro/scripts/site-media-publisher.ts:
 * map/publish/check over tmpdir spec roots, reviewed bundles and assignment
 * manifests. Covers dedup, basename collision, video groups, offer scoping,
 * reviewed + pool assignment resolution, stale/missing maps, raw-upload
 * invisibility, derivative pinning, determinism and URL provenance.
 *
 * Committed src fixtures live under fixtures/site-media-publisher/; spec
 * roots, bundles and manifests are generated per test.
 */

import { expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';
import {
  checkEmittedUrls,
  computeMediaMap,
  publishMedia,
  type SiteMediaMap,
} from '../../skills/dev-build-astro/scripts/site-media-publisher';
import { assignImageSlots } from '../../skills/_shared/scripts/image-slot-assignment';
import { stageMockupBundle } from '../../skills/_shared/scripts/mockup-bundle';
import { runPhotoIntake } from '../../skills/_shared/scripts/photo-intake-optimizer';

const repoRoot = path.resolve(import.meta.dir, '../../..');
const SCRIPT = path.join(repoRoot, '.claude/skills/dev-build-astro/scripts/site-media-publisher.ts');
const FIXTURE = path.resolve(import.meta.dir, 'fixtures', 'site-media-publisher');

const sha256 = (bytes: string | Buffer): string => createHash('sha256').update(bytes).digest('hex');

const solidPng = (w: number, h: number, r: number, g: number, b: number): Promise<Buffer> =>
  sharp({ create: { width: w, height: h, channels: 3, background: { r, g, b } } }).png().toBuffer();

const webp = (w: number, h: number, color: { r: number; g: number; b: number }): Promise<Buffer> =>
  sharp({ create: { width: w, height: h, channels: 3, background: color } }).webp().toBuffer();

// Precomputed photo bytes: the publisher decodes every planned photo, so
// fixtures must be real rasters. WEBP_CARD/WEBP_HERO are distinct small
// files used across the standard fixtures.
const WEBP_CARD = await webp(320, 200, { r: 30, g: 120, b: 90 });
const WEBP_HERO = await webp(800, 500, { r: 140, g: 40, b: 40 });

const SOURCE_PHOTOS = '.spec/shared/business/media/photos';
const MANAGED_PHOTOS = '.spec/shared/business/media/web/photos';
const PHOTO_MAP = '.spec/shared/business/media/web/photo-map.json';
const BRAND_DIR = '.spec/shared/business/brand/assets';
const VIDEO_USES = '.spec/shared/business/media/video-uses.json';

interface PoolPhoto {
  sourceRel: string; // under SOURCE_PHOTOS
  outputRel: string; // under MANAGED_PHOTOS
  bytes: string | Buffer; // derivative bytes (real raster for planned photos)
  kind?: string;
}

const writeFile = (root: string, rel: string, content: string | Buffer): void => {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};

const writeJson = (root: string, rel: string, data: unknown): void => {
  writeFile(root, rel, JSON.stringify(data, null, 2) + '\n');
};

/** Spec root with a photo-map (full PhotoEntry shape), brand assets and raw
 * uploads. Raw uploads exist on disk so tests prove they are never touched. */
const makeSpecRoot = (
  root: string,
  opts: { photos?: PoolPhoto[]; brand?: Record<string, string | Buffer>; revision?: string } = {},
): string => {
  const spec = path.join(root, 'spec');
  const photos = opts.photos ?? [];
  const entries = photos.map((p) => ({
    source_path: SOURCE_PHOTOS + '/' + p.sourceRel,
    source_hash: sha256('source-of-' + p.sourceRel),
    output_path: MANAGED_PHOTOS + '/' + p.outputRel,
    output_hash: sha256(p.bytes),
    width: 10,
    height: 10,
    bytes: p.bytes.length,
    kind: p.kind ?? 'photo',
  }));
  for (const p of photos) {
    writeFile(spec, SOURCE_PHOTOS + '/' + p.sourceRel, 'source-of-' + p.sourceRel);
    writeFile(spec, MANAGED_PHOTOS + '/' + p.outputRel, p.bytes);
  }
  writeJson(spec, PHOTO_MAP, { revision: opts.revision ?? 'poolrev01', recipe_version: '1', entries, excluded: [] });
  for (const [name, bytes] of Object.entries(opts.brand ?? {})) {
    writeFile(spec, BRAND_DIR + '/' + name, bytes);
  }
  return spec;
};

interface BundleFile {
  rel: string; // under assets/
  bytes: string | Buffer;
  kind?: string;
  source?: string; // provenance source_path, defaults to rel
}

interface BundleGroup {
  use_id: string;
  role?: string;
  video: string; // delivered_path
  poster: string;
  captions?: { path: string; srclang: string; label: string }[];
  text_alternative?: string;
}

/** Hand-authored reviewed bundle: files under assets/ plus a provenance.json
 * whose hashes are computed from the committed bytes. Bundle staging mirrors
 * the pool verbatim, so files are only in the publisher's reference set when
 * a bundle text file names them, a video group binds them, an assignment
 * declares them, or they carry a chrome/SEO basename. Pass `unreferenced`
 * rels to leave files staged but unnamed — they must stay out of the map. */
const makeBundle = (
  root: string,
  files: BundleFile[],
  groups: BundleGroup[] = [],
  unreferenced: string[] = [],
): string => {
  const dir = path.join(root, 'bundle');
  for (const file of files) writeFile(dir, 'assets/' + file.rel, file.bytes);
  const groupMembers = new Set(groups.flatMap((g) => [g.video, g.poster, ...(g.captions ?? []).map((c) => c.path)]));
  const referenced = files
    .filter((f) => !unreferenced.includes(f.rel) && !groupMembers.has('assets/' + f.rel))
    .map((f) => 'assets/' + f.rel);
  if (referenced.length > 0) {
    writeFile(dir, 'pages/index.html', '<html><body>'
      + referenced.map((rel) => `<img src="${rel}" />`).join('')
      + '</body></html>');
  }
  const provenanceFiles = files.map((f) => ({
    delivered_path: 'assets/' + f.rel,
    source_path: f.source ?? 'assets/' + f.rel,
    derivative_hash: sha256(f.bytes),
    kind: f.kind ?? 'asset',
  }));
  const videoGroups = groups.map((g) => {
    const member = (deliveredPath: string) => {
      const found = files.find((f) => 'assets/' + f.rel === deliveredPath);
      if (found === undefined) throw new Error('fixture group member not staged: ' + deliveredPath);
      return { delivered_path: deliveredPath, source_path: deliveredPath, hash: sha256(found.bytes) };
    };
    return {
      use_id: g.use_id,
      role: g.role ?? 'content',
      video: member(g.video),
      poster: member(g.poster),
      captions: (g.captions ?? []).map((c) => ({ ...member(c.path), srclang: c.srclang, label: c.label })),
      ...(g.text_alternative !== undefined ? { text_alternative: g.text_alternative } : {}),
    };
  });
  writeJson(dir, 'assets/provenance.json', { files: provenanceFiles, video_groups: videoGroups });
  return dir;
};

const makeManifest = (
  root: string,
  slots: { source_identity: string; derivative_hash: string; pool_revision: string }[],
): string => {
  const dir = path.join(root, 'compositions');
  writeJson(dir, 'assignment-manifest.json', {
    revision: 'rev-x',
    pool_revision: 'poolrev01',
    slots: slots.map((s, i) => ({ page: 'page-' + i, section: 's', slot: 'image', assigned: s })),
  });
  return dir;
};

const makeProject = (root: string): string => {
  const proj = path.join(root, 'project');
  fs.mkdirSync(path.join(proj, 'public'), { recursive: true });
  return proj;
};

const copyFixtureSrc = (proj: string): void => {
  fs.cpSync(path.join(FIXTURE, 'site-src'), path.join(proj, 'src'), { recursive: true });
};

const tmp = (): string => fs.mkdtempSync(path.join(tmpdir(), 'smp-'));
const cleanup = (dir: string): void => fs.rmSync(dir, { recursive: true, force: true });

interface RunResult { code: number; stdout: string; stderr: string }
const run = (args: string[]): RunResult => {
  const proc = Bun.spawnSync(['bun', SCRIPT, ...args], { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
};

const readMap = (proj: string): SiteMediaMap =>
  JSON.parse(fs.readFileSync(path.join(proj, 'public/site-media-map.json'), 'utf8')) as SiteMediaMap;

const cliArgs = (proj: string, spec: string, extra: string[] = []): string[] =>
  ['--project-path', proj, '--spec-root', spec, ...extra];

// Standard fixture: one bundle photo + brand assets + a css/js lane, one pool
// photo referenced by the manifest, one raw upload.
const baseFixture = (): { root: string; spec: string; bundle: string; comps: string; proj: string } => {
  const root = tmp();
  const spec = makeSpecRoot(root, {
    photos: [{ sourceRel: 'card.jpg', outputRel: 'card-1111aaaa.webp', bytes: WEBP_CARD }],
    brand: { 'logo.svg': 'logo-bytes' }, // same bytes as the bundle logo: dedupes onto its dest
  });
  writeFile(spec, '.spec/shared/business/media/videos/stray.mp4', 'raw-upload');
  writeJson(spec, VIDEO_USES, { uses: [] });
  const bundle = makeBundle(root, [
    { rel: 'photos/home/hero.webp', bytes: WEBP_HERO, kind: 'photo' },
    { rel: 'logo.svg', bytes: 'logo-bytes', kind: 'asset' },
    { rel: 'favicon.svg', bytes: 'favicon-bytes', kind: 'asset' },
    // Reference fixtures, not published media: the page no longer names them
    // so the reference closure must keep them out of the map.
    { rel: 'css/site.css', bytes: 'css-bytes', kind: 'asset' },
    { rel: 'fonts/inter.woff2', bytes: 'font-bytes', kind: 'asset' },
  ], [], ['css/site.css', 'fonts/inter.woff2']);
  const comps = makeManifest(root, [
    { source_identity: SOURCE_PHOTOS + '/card.jpg', derivative_hash: sha256(WEBP_CARD), pool_revision: 'poolrev01' },
    { source_identity: 'assets/photos/home/hero.webp', derivative_hash: sha256(WEBP_HERO), pool_revision: 'reviewed' },
  ]);
  const proj = makeProject(root);
  return { root, spec, bundle, comps, proj };
};

// --- map ---

test('map writes public/site-media-map.json and exits 0 via the CLI', () => {
  const f = baseFixture();
  try {
    const res = run(['map', ...cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', f.comps])]);
    expect(res.code).toBe(0);
    const map = readMap(f.proj);
    expect(map.$schema).toBe('site-media-map-v1');
    expect(map.favicon_url).toBe('/media/brand/favicon.svg');
    expect(map.entries[SOURCE_PHOTOS + '/card.jpg'].url).toBe('/media/photos/card-1111aaaa.webp');
    expect(map.entries['assets/photos/home/hero.webp'].url).toBe('/media/photos/home/hero.webp');
    expect(map.entries['assets/logo.svg'].url).toBe('/media/brand/logo.svg');
    expect(map.entries[BRAND_DIR + '/logo.svg'].url).toBe('/media/brand/logo.svg'); // deduped onto the bundle dest
    const paths = map.files.map((file) => file.url_path);
    expect(paths).toEqual([...paths].sort());
  } finally {
    cleanup(f.root);
  }
});

// B-F7: the design-system deliverable declares a logo by path (arbitrary
// basename). The declared file is a brand-lane member even when its basename
// fails the chrome/SEO name filter; an undeclared brand file stays out, and
// publish must rewrite the recorded source path in site-chrome.json.
test('design-system-declared logo enters the brand lane without a chrome basename', () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root, {
      brand: { 'acme-wordmark.svg': 'custom-logo-bytes', 'unused-emblem.svg': 'unused-bytes' },
    });
    writeJson(spec, VIDEO_USES, { uses: [] });
    const ds = path.join(root, 'design-system');
    writeFile(ds, 'design-system.md',
      '---\nproject: test\nlogo: "/' + BRAND_DIR + '/acme-wordmark.svg"\n---\n# ds\n');
    const proj = makeProject(root);
    writeJson(proj, 'src/data/shared/site-chrome.json', {
      logo: { src: '/' + BRAND_DIR + '/acme-wordmark.svg', alt: 'Acme' },
    });
    const res = run(['map', ...cliArgs(proj, spec, ['--design-system', ds])]);
    expect(res.code).toBe(0);
    const map = readMap(proj);
    expect(map.entries[BRAND_DIR + '/acme-wordmark.svg'].url).toBe('/media/brand/acme-wordmark.svg');
    expect(map.entries[BRAND_DIR + '/unused-emblem.svg']).toBeUndefined();
    const pub = run(['publish', ...cliArgs(proj, spec, ['--design-system', ds])]);
    expect(pub.code).toBe(0);
    expect(fs.existsSync(path.join(proj, 'public/media/brand/acme-wordmark.svg'))).toBe(true);
    const chrome = JSON.parse(fs.readFileSync(path.join(proj, 'src/data/shared/site-chrome.json'), 'utf8'));
    expect(chrome.logo.src).toBe('/media/brand/acme-wordmark.svg');
  } finally {
    cleanup(root);
  }
});

test('filled design-system template preserves the commented logo declaration in a fresh build', () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root, {
      brand: { 'acme-wordmark.svg': 'custom-logo-bytes', 'unused-emblem.svg': 'unused-bytes' },
    });
    writeJson(spec, VIDEO_USES, { uses: [] });
    const ds = path.join(root, 'design-system');
    const template: string = fs.readFileSync(path.join(repoRoot,
      '.claude/skills/design-create-design-system/kit/design-system-template.md'), 'utf8');
    const identity: string = '/' + BRAND_DIR + '/acme-wordmark.svg';
    writeFile(ds, 'design-system.md', template.replace('[LOGO_FILE_PATH_OR_"text logo"]', JSON.stringify(identity)));
    const proj = makeProject(root);
    const args: string[] = cliArgs(proj, spec, ['--design-system', ds]);
    const mapped: RunResult = run(['map', ...args]);
    expect(mapped.code).toBe(0);
    expect(mapped.stderr).not.toContain('SITE_MEDIA_LOGO_UNRESOLVED');
    expect(readMap(proj).entries[BRAND_DIR + '/acme-wordmark.svg'].url).toBe('/media/brand/acme-wordmark.svg');
    expect(readMap(proj).entries[BRAND_DIR + '/unused-emblem.svg']).toBeUndefined();
    writeJson(proj, 'src/data/shared/site-chrome.json', { logo: { src: identity, alt: 'Acme' } });
    expect(run(['publish', ...args]).code).toBe(0);
    expect(fs.readFileSync(path.join(proj, 'public/media/brand/acme-wordmark.svg'), 'utf8')).toBe('custom-logo-bytes');
    expect(fs.readFileSync(path.join(proj, 'src/data/shared/site-chrome.json'), 'utf8')).toContain('/media/brand/acme-wordmark.svg');
  } finally {
    cleanup(root);
  }
});

test('design-system "text logo" declares no brand bytes; map keeps the name-filter baseline', () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root, {
      brand: { 'acme-wordmark.svg': 'custom-logo-bytes' },
    });
    writeJson(spec, VIDEO_USES, { uses: [] });
    const ds = path.join(root, 'design-system');
    writeFile(ds, 'design-system.md', '---\nlogo: "text logo"\n---\n# ds\n');
    const proj = makeProject(root);
    const res = run(['map', ...cliArgs(proj, spec, ['--design-system', ds])]);
    expect(res.code).toBe(0);
    const map = readMap(proj);
    expect(map.entries[BRAND_DIR + '/acme-wordmark.svg']).toBeUndefined();
    expect(map.files).toHaveLength(0);
  } finally {
    cleanup(root);
  }
});

test('design-system logo declared but missing on disk warns instead of planning phantom bytes', () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root, { brand: {} });
    writeJson(spec, VIDEO_USES, { uses: [] });
    const ds = path.join(root, 'design-system');
    writeFile(ds, 'design-system.md', '---\nlogo: "' + BRAND_DIR + '/gone.svg"\n---\n# ds\n');
    const proj = makeProject(root);
    const res = run(['map', ...cliArgs(proj, spec, ['--design-system', ds])]);
    expect(res.code).toBe(0);
    expect(res.stderr).toContain('SITE_MEDIA_LOGO_UNRESOLVED');
  } finally {
    cleanup(root);
  }
});

test('map is deterministic: identical inputs give byte-identical JSON', async () => {
  const f = baseFixture();
  try {
    const input = { projectPath: f.proj, specRoot: f.spec, bundleRoot: f.bundle, compositionsDir: f.comps };
    const a = await computeMediaMap(input);
    const b = await computeMediaMap(input);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(Object.keys(a.entries)).toEqual([...Object.keys(a.entries)].sort());
  } finally {
    cleanup(f.root);
  }
});

test('two identities with equal bytes share one url and one file', async () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root, {
      photos: [{ sourceRel: 'card.jpg', outputRel: 'card-1111aaaa.webp', bytes: WEBP_CARD }],
    });
    // the bundle photo carries the same bytes as the pool derivative
    const bundle = makeBundle(root, [
      { rel: 'photos/shared.webp', bytes: WEBP_CARD, kind: 'photo' },
      { rel: 'photos/home/hero.webp', bytes: WEBP_HERO, kind: 'photo' },
    ]);
    const comps = makeManifest(root, [
      { source_identity: SOURCE_PHOTOS + '/card.jpg', derivative_hash: sha256(WEBP_CARD), pool_revision: 'poolrev01' },
      { source_identity: 'assets/photos/home/hero.webp', derivative_hash: sha256(WEBP_HERO), pool_revision: 'reviewed' },
    ]);
    const proj = makeProject(root);
    const map = await computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: comps });
    const bundleUrl = map.entries['assets/photos/shared.webp'].url;
    expect(bundleUrl).toBe('/media/photos/shared.webp');
    // the pool pick dedupes onto the first planned destination
    expect(map.entries[SOURCE_PHOTOS + '/card.jpg'].url).toBe(bundleUrl);
    expect(map.files.filter((file) => file.url_path === 'media/photos/shared.webp')).toHaveLength(1);
  } finally {
    cleanup(root);
  }
});

test('same-basename brand collisions get -<hash8> destinations; photo subdirs stay disjoint', async () => {
  const root = tmp();
  try {
    const bundle = makeBundle(root, [
      { rel: 'logo.png', bytes: 'logo-a', kind: 'asset' },
      { rel: 'alt/logo.png', bytes: 'logo-b', kind: 'asset' },
      { rel: 'photos/a/logo.png', bytes: await solidPng(48, 24, 200, 30, 30), kind: 'photo' },
      { rel: 'photos/b/logo.png', bytes: await solidPng(48, 24, 30, 30, 200), kind: 'photo' },
    ]);
    const spec = makeSpecRoot(root);
    const proj = makeProject(root);
    const map = await computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle });
    expect(map.entries['assets/photos/a/logo.png'].url).toBe('/media/photos/a/logo.png');
    expect(map.entries['assets/photos/b/logo.png'].url).toBe('/media/photos/b/logo.png');
    // the first planned file keeps the plain name; the collision gets -<hash8>
    expect(map.entries['assets/logo.png'].url).toBe('/media/brand/logo.png');
    expect(map.entries['assets/alt/logo.png'].url).toBe('/media/brand/logo-' + sha256('logo-b').slice(0, 8) + '.png');
    expect(map.files.map((f2) => f2.url_path).length).toBe(new Set(map.files.map((f2) => f2.url_path)).size);
  } finally {
    cleanup(root);
  }
});

// brand-raster-webp: single-frame PNG/JPEG/TIFF brand-lane rasters that are
// not chrome/SEO names and not the design-system-declared logo plan and
// publish as WebP with the photo recipe's encode settings; everything else
// keeps original bytes. Fixture helpers (solidPng, buildTiff, APNG bytes)
// mirror photo-intake-optimizer.test.ts.

/** Minimal TIFF writer: 1x1 grayscale pages (sharp cannot author multipage). */
const buildTiff = (pages: { bits: 8 | 16; data: Buffer }[]): Buffer => {
  const ENTRY_COUNT = 8;
  const IFD_SIZE = 2 + ENTRY_COUNT * 12 + 4;
  const dataStart = 8 + pages.length * IFD_SIZE;
  const totalData = pages.reduce((n, p) => n + p.data.length, 0);
  const buf = Buffer.alloc(dataStart + totalData);
  buf.write('II', 0);
  buf.writeUInt16LE(42, 2);
  buf.writeUInt32LE(8, 4);
  let dataOff = dataStart;
  pages.forEach((page, i) => {
    const ifd = 8 + i * IFD_SIZE;
    buf.writeUInt16LE(ENTRY_COUNT, ifd);
    const entry = (n: number, tag: number, type: number, count: number, value: number): void => {
      const o = ifd + 2 + n * 12;
      buf.writeUInt16LE(tag, o);
      buf.writeUInt16LE(type, o + 2);
      buf.writeUInt32LE(count, o + 4);
      if (type === 3) {
        buf.writeUInt16LE(value, o + 8);
        buf.writeUInt16LE(0, o + 10);
      } else {
        buf.writeUInt32LE(value, o + 8);
      }
    };
    entry(0, 256, 3, 1, 1);
    entry(1, 257, 3, 1, 1);
    entry(2, 258, 3, 1, page.bits);
    entry(3, 259, 3, 1, 1);
    entry(4, 262, 3, 1, 1);
    entry(5, 273, 4, 1, dataOff);
    entry(6, 278, 4, 1, 1);
    entry(7, 279, 4, 1, page.data.length);
    buf.writeUInt32LE(i + 1 < pages.length ? ifd + IFD_SIZE : 0, ifd + 2 + ENTRY_COUNT * 12);
    page.data.copy(buf, dataOff);
    dataOff += page.data.length;
  });
  return buf;
};

/** Valid 1x1 RGBA APNG with two frames (acTL/fcTL/fdAT chunks). */
const APNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACGFjVEwAAAACAAAAAPONk3AAAAAaZmNUTAAAAAAAAAABAAAAAQAAAAAAAAAAAAEACgAAWn8w0AAAAA1JREFUeJxj+M/A8B8ABQAB/4mZPR0AAAAaZmNUTAAAAAEAAAABAAAAAQAAAAAAAAAAAAEACgAAwQzaBAAAABFmZEFUAAAAAnicY2D4z/AfAAQBAf9i5+mcAAAAAElFTkSuQmCC',
  'base64',
);

test('brand-raster-webp: encodable brand rasters plan media/brand/<stem>.webp from both lanes', async () => {
  const root = tmp();
  try {
    const texture = await solidPng(48, 24, 120, 60, 30);
    const tile = await solidPng(32, 32, 10, 20, 30);
    const bundle = makeBundle(root, [
      { rel: 'texture.png', bytes: texture, kind: 'asset' },
      { rel: 'logo.svg', bytes: 'logo-bytes', kind: 'asset' },
    ]);
    const spec = makeSpecRoot(root, { brand: { 'texture-tile.png': tile } });
    const proj = makeProject(root);
    const map = await computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle });
    expect(map.entries['assets/texture.png'].url).toBe('/media/brand/texture.webp');
    expect(map.entries[BRAND_DIR + '/texture-tile.png'].url).toBe('/media/brand/texture-tile.webp');
    expect(map.entries['assets/logo.svg'].url).toBe('/media/brand/logo.svg');
    const textureFile = map.files.find((f) => f.url_path === 'media/brand/texture.webp');
    expect(textureFile).toBeDefined();
    expect(textureFile!.hash).not.toBe(sha256(texture));
  } finally {
    cleanup(root);
  }
});

test('brand-raster-webp: publish writes WebP at source dimensions smaller than the PNG source', async () => {
  const root = tmp();
  try {
    const texture = await solidPng(1732, 405, 120, 60, 30);
    const bundle = makeBundle(root, [{ rel: 'texture.png', bytes: texture, kind: 'asset' }]);
    const spec = makeSpecRoot(root);
    const proj = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, bundleRoot: bundle };
    const map = await computeMediaMap(input);
    writeJson(proj, 'public/site-media-map.json', map);
    await publishMedia(input);
    const out = path.join(proj, 'public/media/brand/texture.webp');
    expect(fs.existsSync(out)).toBe(true);
    const outBytes = fs.readFileSync(out);
    const meta = await sharp(outBytes).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.width).toBe(1732);
    expect(meta.height).toBe(405);
    expect(outBytes.length).toBeLessThan(texture.length);
    // map records provenance (source hash) plus the published derivative hash
    expect(map.entries['assets/texture.png'].source_hash).toBe(sha256(texture));
    expect(map.files.find((f) => f.url_path === 'media/brand/texture.webp')!.hash).toBe(sha256(outBytes));
    expect(fs.existsSync(path.join(proj, 'public/media/brand/texture.png'))).toBe(false);
  } finally {
    cleanup(root);
  }
});

test('brand-raster-webp: chrome, declared, non-raster and animated or multipage keep original bytes', async () => {
  const root = tmp();
  try {
    const mark = await solidPng(64, 32, 200, 100, 50);
    const webpBytes = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#336699' } }).webp().toBuffer();
    const multi = buildTiff([{ bits: 8, data: Buffer.from([0x7f]) }, { bits: 8, data: Buffer.from([0x80]) }]);
    const logoPng = await solidPng(40, 40, 1, 2, 3);
    const spec = makeSpecRoot(root, {
      brand: {
        'mark.png': mark, // declared logo: non-chrome basename, keeps original
        'og-card.webp': webpBytes, // chrome-named raster outside the encodable set
        'animated.png': APNG_BYTES,
        'multi.tiff': multi,
        'logo.png': logoPng, // chrome/SEO basename
      },
    });
    const ds = path.join(root, 'design-system');
    writeFile(ds, 'design-system.md', '---\nlogo: "/' + BRAND_DIR + '/mark.png"\n---\n# ds\n');
    const bundle = makeBundle(root, [
      { rel: 'favicon.svg', bytes: 'favicon-bytes', kind: 'asset' },
    ]);
    const proj = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, bundleRoot: bundle, designSystem: ds };
    const map = await computeMediaMap(input);
    const expected: Record<string, [string, Buffer | string]> = {
      [BRAND_DIR + '/mark.png']: ['/media/brand/mark.png', mark],
      [BRAND_DIR + '/og-card.webp']: ['/media/brand/og-card.webp', webpBytes],
      [BRAND_DIR + '/animated.png']: ['/media/brand/animated.png', APNG_BYTES],
      [BRAND_DIR + '/multi.tiff']: ['/media/brand/multi.tiff', multi],
      [BRAND_DIR + '/logo.png']: ['/media/brand/logo.png', logoPng],
      'assets/favicon.svg': ['/media/brand/favicon.svg', 'favicon-bytes'],
    };
    for (const [identity, [url]] of Object.entries(expected)) {
      expect(map.entries[identity]?.url).toBe(url);
    }
    // non-raster and non-chrome undeclared members stay out, as before
    expect(map.entries[BRAND_DIR + '/notes.txt']).toBeUndefined();
    writeJson(proj, 'public/site-media-map.json', map);
    await publishMedia(input);
    for (const [, [url, bytes]] of Object.entries(expected)) {
      const pub = fs.readFileSync(path.join(proj, 'public', url));
      expect(pub.equals(typeof bytes === 'string' ? Buffer.from(bytes) : bytes)).toBe(true);
    }
  } finally {
    cleanup(root);
  }
});

test('brand-raster-webp: a declared bundle logo keeps its original bytes and extension', async () => {
  const root = tmp();
  try {
    const mark: Buffer = await solidPng(64, 32, 200, 100, 50);
    const spec: string = makeSpecRoot(root);
    const bundle: string = makeBundle(path.join(spec, '.spec/shared/mockup'), [
      { rel: 'mark.png', bytes: mark, kind: 'asset' },
    ]);
    const designSystem: string = path.join(root, 'design-system.md');
    writeFile(root, 'design-system.md', '---\nlogo: "/.spec/shared/mockup/bundle/assets/mark.png"\n---\n');
    const proj: string = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, bundleRoot: bundle, designSystem };
    const map: SiteMediaMap = await computeMediaMap(input);
    expect(map.entries['assets/mark.png'].url).toBe('/media/brand/mark.png');
    writeJson(proj, 'public/site-media-map.json', map);
    await publishMedia(input);
    expect(fs.readFileSync(path.join(proj, 'public/media/brand/mark.png')).equals(mark)).toBe(true);
    expect(fs.existsSync(path.join(proj, 'public/media/brand/mark.webp'))).toBe(false);
  } finally {
    cleanup(root);
  }
});

test('brand-raster-webp: check proves the planned .webp URL and fails the source .png URL', async () => {
  const root = tmp();
  try {
    const texture = await solidPng(48, 24, 120, 60, 30);
    const bundle = makeBundle(root, [{ rel: 'texture.png', bytes: texture, kind: 'asset' }]);
    const spec = makeSpecRoot(root);
    const proj = makeProject(root);
    const map = await computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle });
    writeJson(proj, 'public/site-media-map.json', map);
    writeFile(proj, 'src/css/brand.css', '.b { background: url(\'/media/brand/texture.webp\'); }');
    expect(checkEmittedUrls({ projectPath: proj, specRoot: spec })).toEqual([]);
    writeFile(proj, 'src/css/brand.css', '.b { background: url(\'/media/brand/texture.png\'); }');
    const findings = checkEmittedUrls({ projectPath: proj, specRoot: spec });
    expect(findings).toEqual([{ file: 'src/css/brand.css', url: '/media/brand/texture.png' }]);
  } finally {
    cleanup(root);
  }
});

test('brand-raster-webp: tampered brand source fails SITE_MEDIA_DERIVATIVE_MISSING and nothing is written', async () => {
  const root = tmp();
  try {
    const texture = await solidPng(48, 24, 120, 60, 30);
    const bundle = makeBundle(root, [{ rel: 'texture.png', bytes: texture, kind: 'asset' }]);
    const spec = makeSpecRoot(root);
    const proj = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, bundleRoot: bundle };
    const map = await computeMediaMap(input);
    writeJson(proj, 'public/site-media-map.json', map);
    fs.writeFileSync(path.join(bundle, 'assets/texture.png'), await solidPng(48, 24, 9, 9, 9));
    let caught: Error | null = null;
    try {
      await publishMedia(input);
    } catch (err) {
      caught = err as Error;
    }
    expect(caught?.message ?? '').toContain('SITE_MEDIA_DERIVATIVE_MISSING');
    expect(caught?.message ?? '').toContain('assets/texture.png');
    expect(fs.existsSync(path.join(proj, 'public/media/brand/texture.webp'))).toBe(false);
    expect(fs.existsSync(path.join(proj, 'public/media/brand/texture.png'))).toBe(false);
  } finally {
    cleanup(root);
  }
});

test('brand-raster-webp: two brand sources colliding on one .webp URL fail naming both', async () => {
  const root = tmp();
  try {
    const png = await solidPng(16, 16, 200, 10, 10);
    const jpg = await sharp({ create: { width: 16, height: 16, channels: 3, background: { r: 10, g: 200, b: 10 } } }).jpeg().toBuffer();
    const spec = makeSpecRoot(root, { brand: { 'tile.png': png, 'tile.jpg': jpg } });
    const proj = makeProject(root);
    let caught: Error | null = null;
    try {
      await computeMediaMap({ projectPath: proj, specRoot: spec });
    } catch (err) {
      caught = err as Error;
    }
    expect(caught?.message ?? '').toContain('SITE_MEDIA_NAME_COLLISION');
    expect(caught?.message ?? '').toContain('tile.png');
    expect(caught?.message ?? '').toContain('tile.jpg');
  } finally {
    cleanup(root);
  }
});

test('video group members publish under media/videos/<use>-<hash8>/ with member basenames', async () => {
  const root = tmp();
  try {
    const videoBytes = 'video-bytes';
    const bundle = makeBundle(root, [
      { rel: 'videos/u/clip.mp4', bytes: videoBytes, kind: 'video' },
      { rel: 'videos/u/poster.webp', bytes: 'poster-bytes', kind: 'video-poster' },
      { rel: 'videos/u/captions-en.vtt', bytes: 'vtt-bytes', kind: 'video-caption' },
    ], [
      {
        use_id: 'Hero Video!',
        video: 'assets/videos/u/clip.mp4',
        poster: 'assets/videos/u/poster.webp',
        captions: [{ path: 'assets/videos/u/captions-en.vtt', srclang: 'en', label: 'English' }],
        text_alternative: 'transcript',
      },
    ]);
    const spec = makeSpecRoot(root);
    const proj = makeProject(root);
    const map = await computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle });
    const dir = '/media/videos/hero-video-' + sha256(videoBytes).slice(0, 8);
    const group = map.video_groups['Hero Video!'];
    expect(group.video).toBe(dir + '/clip.mp4');
    expect(group.poster).toBe(dir + '/poster.webp');
    expect(group.captions).toEqual([{ url: dir + '/captions-en.vtt', srclang: 'en', label: 'English' }]);
    expect(group.text_alternative).toBe('transcript');
    expect(map.entries['Hero Video!'].url).toBe(dir + '/clip.mp4');
    expect(map.entries['assets/videos/u/poster.webp'].kind).toBe('video');
  } finally {
    cleanup(root);
  }
});

test('offer slug scopes every destination and url under /offers/<slug>/media/', () => {
  const f = baseFixture();
  try {
    const res = run(['map', ...cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', f.comps, '--offer-slug', 'promo'])]);
    expect(res.code).toBe(0);
    const map: SiteMediaMap = JSON.parse(fs.readFileSync(path.join(f.proj, 'public/offers/promo/site-media-map.json'), 'utf8')) as SiteMediaMap;
    for (const entry of Object.values(map.entries)) {
      expect(entry.url.startsWith('/offers/promo/media/')).toBe(true);
    }
    for (const file of map.files) {
      expect(file.url_path.startsWith('offers/promo/media/')).toBe(true);
    }
    expect(map.favicon_url).toBe('/offers/promo/media/brand/favicon.svg');
    const pub = run(['publish', ...cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', f.comps, '--offer-slug', 'promo'])]);
    expect(pub.code).toBe(0);
    expect(fs.existsSync(path.join(f.proj, 'public/offers/promo/media/photos/card-1111aaaa.webp'))).toBe(true);
    expect(fs.existsSync(path.join(f.proj, 'public/media'))).toBe(false);
  } finally {
    cleanup(f.root);
  }
});

// --- publish ---

// media-identity leaf, D1/D2. Real producer-to-reader case: the real
// image-slot-assignment stage writes a repo-relative source_identity from a
// composition media_path; that manifest feeds the publisher unedited. The
// bundle is rooted inside the emulated repo root and compositions/ inside
// .spec/, matching the real repo layout resolveMediaBytes walks.
test('a reviewed assignment written by image-slot-assign keeps its bundle file in closure, publishes and rewrites data', async () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root);
    const bundleParent = path.join(spec, '.spec/shared/mockup');
    // 'home/hero.webp' is staged but not referenced by any bundle text file:
    // only the assignment's declared identity keeps it in closure.
    const bundle = makeBundle(bundleParent, [
      { rel: 'photos/home/hero.webp', bytes: WEBP_HERO, kind: 'photo' },
    ], [], ['photos/home/hero.webp']);
    const comps = path.join(spec, '.spec/workspaces/ws/deliverables/design/compositions');
    const mediaPath = '/.spec/shared/mockup/bundle/assets/photos/home/hero.webp';
    writeJson(comps, 'custom/home.json', {
      $schema: 'composition-v1',
      slug: 'home',
      sections: [
        { order: 1, component: 'comp-hero', images: [{ slot: 'hero', media_path: mediaPath }] },
      ],
    });
    const proj = makeProject(root);
    writeJson(proj, 'src/data/hero.json', { heroImage: mediaPath });

    const manifest = assignImageSlots({
      compositions_dir: comps,
      pool_map_path: path.join(spec, PHOTO_MAP),
    });
    const heroSlot = manifest.slots.find((s) => s.page === 'home' && s.slot === 'hero');
    expect(heroSlot?.assigned.source_identity).toBe(mediaPath);
    expect(heroSlot?.assigned.pool_revision).toBe('reviewed');

    const input = { projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: comps };
    const map = await computeMediaMap(input);
    expect(map.entries[mediaPath].url).toBe('/media/photos/home/hero.webp');
    expect(map.entries[mediaPath].url).toBe(map.entries['assets/photos/home/hero.webp'].url);
    expect(map.entries[mediaPath].candidates).toContainEqual({ url: '/media/photos/home/hero-640w.webp', width: 640 });
    expect(map.entries[mediaPath].candidates).toEqual(map.entries['assets/photos/home/hero.webp'].candidates);
    writeJson(proj, 'public/site-media-map.json', map);
    const pub = await publishMedia(input);
    expect(fs.readFileSync(path.join(proj, 'public/media/photos/home/hero.webp')).equals(WEBP_HERO)).toBe(true);
    expect(pub.rewritten).toEqual([{ file: 'hero.json', from: mediaPath, to: '/media/photos/home/hero.webp' }]);
    const hero = JSON.parse(fs.readFileSync(path.join(proj, 'src/data/hero.json'), 'utf8')) as { heroImage: string };
    expect(hero.heroImage).toBe('/media/photos/home/hero.webp');
  } finally {
    cleanup(root);
  }
});

// media-identity leaf, synthetic: a repo-relative identity resolving outside
// the bundle's provenance fails by name, and a recorded hash disagreeing with
// the provenance binding fails by name with 'recorded hash'.
test('repo-relative reviewed identities fail SITE_MEDIA_DERIVATIVE_MISSING by name', async () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root);
    const bundleParent = path.join(spec, '.spec/shared/mockup');
    const bundle = makeBundle(bundleParent, [
      { rel: 'photos/home/hero.webp', bytes: WEBP_HERO, kind: 'photo' },
    ]);
    writeFile(spec, '.spec/shared/mockup/bundle/pages/ghost.jpg', 'unprovenanced-bytes');
    const proj = makeProject(root);

    const ghost = '/.spec/shared/mockup/bundle/pages/ghost.jpg';
    const comps = makeManifest(path.join(root, 'a'), [
      { source_identity: ghost, derivative_hash: sha256('unprovenanced-bytes'), pool_revision: 'reviewed' },
    ]);
    await expect(computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: comps }))
      .rejects.toThrowError('SITE_MEDIA_DERIVATIVE_MISSING:' + ghost);

    const mediaPath = '/.spec/shared/mockup/bundle/assets/photos/home/hero.webp';
    const badHash = makeManifest(path.join(root, 'b'), [
      { source_identity: mediaPath, derivative_hash: sha256('other'), pool_revision: 'reviewed' },
    ]);
    await expect(computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: badHash }))
      .rejects.toThrowError('SITE_MEDIA_DERIVATIVE_MISSING:' + mediaPath + ' recorded hash');
  } finally {
    cleanup(root);
  }
});

// media-identity leaf, synthetic: two distinct repo-relative identities
// sharing a basename resolve to two distinct bundle files and publish their
// own exact bytes; neither joins by basename.
test('two repo-relative reviewed paths sharing a basename each publish their exact asset', async () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root);
    const bundleParent = path.join(spec, '.spec/shared/mockup');
    const bytesA = await webp(400, 300, { r: 200, g: 20, b: 20 });
    const bytesB = await webp(400, 300, { r: 20, g: 20, b: 200 });
    const bundle = makeBundle(bundleParent, [
      { rel: 'photos/a/hero.webp', bytes: bytesA, kind: 'photo' },
      { rel: 'photos/b/hero.webp', bytes: bytesB, kind: 'photo' },
    ]);
    const pathA = '/.spec/shared/mockup/bundle/assets/photos/a/hero.webp';
    const pathB = '/.spec/shared/mockup/bundle/assets/photos/b/hero.webp';
    const comps = makeManifest(root, [
      { source_identity: pathA, derivative_hash: sha256(bytesA), pool_revision: 'reviewed' },
      { source_identity: pathB, derivative_hash: sha256(bytesB), pool_revision: 'reviewed' },
    ]);
    const proj = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: comps };
    const map = await computeMediaMap(input);
    expect(map.entries[pathA].url).toBe('/media/photos/a/hero.webp');
    expect(map.entries[pathB].url).toBe('/media/photos/b/hero.webp');
    writeJson(proj, 'public/site-media-map.json', map);
    await publishMedia(input);
    expect(fs.readFileSync(path.join(proj, 'public/media/photos/a/hero.webp')).equals(bytesA)).toBe(true);
    expect(fs.readFileSync(path.join(proj, 'public/media/photos/b/hero.webp')).equals(bytesB)).toBe(true);
  } finally {
    cleanup(root);
  }
});

// reviewed-brand-publish leaf, criteria 1+2: a reviewed assignment naming a
// brand-assets screenshot verbatim resolves through the brand lane — the
// entry under the verbatim identity shares the brand item's planned url and
// one destination is written once; a recorded hash that no longer matches
// the source bytes fails by name.
test('reviewed brand-assets assignment resolves through the brand lane and pins the recorded source hash', async () => {
  const root = tmp();
  try {
    const shot = await solidPng(64, 32, 90, 40, 10);
    const spec = makeSpecRoot(root, { brand: { 'screenshots/06-nalazi.png': shot } });
    const bundle = makeBundle(root, [{ rel: 'logo.svg', bytes: 'logo-bytes', kind: 'asset' }]);
    const verbatim = '/.spec/shared/business/brand/assets/screenshots/06-nalazi.png';
    const comps = makeManifest(root, [
      { source_identity: verbatim, derivative_hash: sha256(shot), pool_revision: 'reviewed' },
    ]);
    const proj = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: comps };
    const map = await computeMediaMap(input);
    const brandRel = BRAND_DIR + '/screenshots/06-nalazi.png';
    expect(map.entries[verbatim].url).toBe('/media/brand/06-nalazi.webp');
    expect(map.entries[verbatim].url).toBe(map.entries[brandRel].url);
    expect(map.files.filter((f) => f.url_path === 'media/brand/06-nalazi.webp')).toHaveLength(1);
    expect(map.files).toHaveLength(2);
    writeJson(proj, 'public/site-media-map.json', map);
    const pub = await publishMedia(input);
    expect(pub.copied.filter((c) => c === 'media/brand/06-nalazi.webp')).toHaveLength(1);
    expect((await sharp(path.join(proj, 'public/media/brand/06-nalazi.webp')).metadata()).format).toBe('webp');
    // Criterion 2: the recorded hash pins the source bytes at run time.
    fs.writeFileSync(path.join(spec, brandRel), await solidPng(64, 32, 9, 9, 9));
    await expect(computeMediaMap(input)).rejects.toThrowError('SITE_MEDIA_DERIVATIVE_MISSING:' + verbatim);
  } finally {
    cleanup(root);
  }
});

test('reviewed WebP assignment joins the brand lane without publishing unreferenced files', async () => {
  const root = tmp();
  try {
    const shot: Buffer = await sharp(await solidPng(120, 60, 30, 60, 120)).webp().toBuffer();
    const spec: string = makeSpecRoot(root, { brand: {
      'screenshots/06-nalazi.webp': shot,
      'screenshots/unreferenced.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>',
    } });
    const verbatim: string = '/' + BRAND_DIR + '/screenshots/06-nalazi.webp';
    const comps: string = path.join(spec, '.spec/workspaces/ws/deliverables/design/compositions');
    writeJson(comps, 'custom/shot.json', {
      $schema: 'composition-v1',
      slug: 'shot',
      sections: [{ order: 1, component: 'comp-shot', images: [{ slot: 'screenshot', media_path: verbatim }] }],
    });
    const manifest = assignImageSlots({ compositions_dir: comps, pool_map_path: path.join(spec, PHOTO_MAP) });
    expect(manifest.slots[0].assigned).toEqual({
      source_identity: verbatim, derivative_hash: sha256(shot), pool_revision: 'reviewed',
    });
    const proj: string = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, compositionsDir: comps };
    const map: SiteMediaMap = await computeMediaMap(input);
    expect(map.entries[verbatim].url).toBe('/media/brand/06-nalazi.webp');
    expect(map.entries[verbatim].url).toBe(map.entries[BRAND_DIR + '/screenshots/06-nalazi.webp'].url);
    expect(map.files).toHaveLength(1);
    writeJson(proj, 'public/site-media-map.json', map);
    const published = await publishMedia(input);
    expect(published.copied).toEqual(['media/brand/06-nalazi.webp']);
    expect(fs.readFileSync(path.join(proj, 'public/media/brand/06-nalazi.webp')).equals(shot)).toBe(true);
  } finally {
    cleanup(root);
  }
});

// reviewed-brand-publish leaf, criterion 3: a reviewed assignment outside
// both the bundle and the brand-assets folder still fails by name, whether
// the missing file sits under a media path or under a brand prefix that
// does not exist on disk.
test('reviewed assignment outside bundle and brand lane fails by name', async () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root, { brand: { 'screenshots/06-nalazi.png': 'brand-shot' } });
    const bundle = makeBundle(root, [{ rel: 'logo.svg', bytes: 'logo-bytes', kind: 'asset' }]);
    const proj = makeProject(root);
    const mediaGhost = '/.spec/shared/business/media/web/photos/ghost.webp';
    const comps = makeManifest(path.join(root, 'a'), [
      { source_identity: mediaGhost, derivative_hash: sha256('ghost'), pool_revision: 'reviewed' },
    ]);
    await expect(computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: comps }))
      .rejects.toThrowError('SITE_MEDIA_DERIVATIVE_MISSING:' + mediaGhost);
    const brandGhost = '/.spec/shared/business/brand/assets/screenshots/ghost.png';
    const comps2 = makeManifest(path.join(root, 'b'), [
      { source_identity: brandGhost, derivative_hash: sha256('ghost'), pool_revision: 'reviewed' },
    ]);
    await expect(computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: comps2 }))
      .rejects.toThrowError('SITE_MEDIA_DERIVATIVE_MISSING:' + brandGhost);
  } finally {
    cleanup(root);
  }
});

// reviewed-brand-publish leaf, criterion 4: a reviewed assignment found in
// the bundle resolves through the bundle even when a same-name file exists
// under brand assets — the verbatim entry carries the bundle photo's url
// and its recorded hash is checked against the bundle binding.
test('bundle wins over brand lane for a verbatim identity resolving into the bundle', async () => {
  const root = tmp();
  try {
    const bundlePng = await solidPng(64, 32, 200, 30, 30);
    const brandPng = await solidPng(64, 32, 10, 200, 10);
    const spec = makeSpecRoot(root, { brand: { 'screenshots/06-nalazi.png': brandPng } });
    const bundleParent = path.join(spec, '.spec/shared/mockup');
    const bundle = makeBundle(bundleParent, [
      { rel: 'photos/screenshots/06-nalazi.png', bytes: bundlePng, kind: 'photo' },
      { rel: 'logo.svg', bytes: 'logo-bytes', kind: 'asset' },
    ]);
    const verbatim = '/.spec/shared/mockup/bundle/assets/photos/screenshots/06-nalazi.png';
    const comps = makeManifest(path.join(spec, '.spec/workspaces/ws/deliverables/design/compositions'), [
      { source_identity: verbatim, derivative_hash: sha256(bundlePng), pool_revision: 'reviewed' },
    ]);
    const proj = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: comps };
    const map = await computeMediaMap(input);
    expect(map.entries[verbatim].url).toBe('/media/photos/screenshots/06-nalazi.png');
    writeJson(proj, 'public/site-media-map.json', map);
    await publishMedia(input);
    expect(fs.readFileSync(path.join(proj, 'public/media/photos/screenshots/06-nalazi.png')).equals(bundlePng)).toBe(true);
    const bad = makeManifest(path.join(spec, '.spec/workspaces/ws/deliverables/design/compositions'), [
      { source_identity: verbatim, derivative_hash: sha256(brandPng), pool_revision: 'reviewed' },
    ]);
    await expect(computeMediaMap(input)).rejects.toThrowError('SITE_MEDIA_DERIVATIVE_MISSING:' + verbatim);
  } finally {
    cleanup(root);
  }
});

// recorded-photo-identity leaf, criterion 1 (Buffalo shape): a custom fill
// naming the managed photo-map output_path in repo-rooted spelling resolves
// through the photo record after the bundle and brand lanes — the verbatim
// identity maps, publishes the recorded output_hash bytes and rewrites data.
// The byte-identical bundle copy is referenced, so both entries dedupe onto
// one destination. The real assignImageSlots writes the manifest.
test('a reviewed fill naming the photo-map output_path publishes the recorded derivative', async () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root, {
      photos: [{ sourceRel: 'hero/buffalo.jpg', outputRel: 'hero/buffalo-aaaa1111.webp', bytes: WEBP_HERO }],
    });
    const bundle = makeBundle(path.join(spec, '.spec/shared/mockup'), [
      { rel: 'photos/hero/buffalo-aaaa1111.webp', bytes: WEBP_HERO, kind: 'photo' },
    ]);
    const managed = '/.spec/shared/business/media/web/photos/hero/buffalo-aaaa1111.webp';
    const comps = path.join(spec, '.spec/workspaces/ws/deliverables/design/compositions');
    writeJson(comps, 'custom/home.json', {
      $schema: 'composition-v1',
      slug: 'home',
      sections: [{ order: 1, component: 'comp-hero', images: [{ slot: 'hero', media_path: managed }] }],
    });
    const manifest = assignImageSlots({ compositions_dir: comps, pool_map_path: path.join(spec, PHOTO_MAP) });
    expect(manifest.slots[0].assigned).toEqual({
      source_identity: managed, derivative_hash: sha256(WEBP_HERO), pool_revision: 'reviewed',
    });
    const proj = makeProject(root);
    writeJson(proj, 'src/data/hero.json', { heroImage: managed });
    const input = { projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: comps };
    const map = await computeMediaMap(input);
    expect(map.entries[managed].url).toBe('/media/photos/hero/buffalo-aaaa1111.webp');
    expect(map.entries[managed].url).toBe(map.entries['assets/photos/hero/buffalo-aaaa1111.webp'].url);
    expect(map.files.filter((f) => f.url_path === 'media/photos/hero/buffalo-aaaa1111.webp')).toHaveLength(1);
    writeJson(proj, 'public/site-media-map.json', map);
    const pub = await publishMedia(input);
    expect(sha256(fs.readFileSync(path.join(proj, 'public/media/photos/hero/buffalo-aaaa1111.webp')))).toBe(sha256(WEBP_HERO));
    expect(pub.rewritten).toEqual([{ file: 'hero.json', from: managed, to: '/media/photos/hero/buffalo-aaaa1111.webp' }]);
  } finally {
    cleanup(root);
  }
});

// recorded-photo-identity leaf, criterion 1 (source_path kind): a custom fill
// naming the entry's source_path pins the recorded source_hash yet still
// publishes the recorded derivative bytes from output_path under the verbatim
// identity.
test('a reviewed fill naming the photo-map source_path publishes the recorded derivative', async () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root, {
      photos: [{ sourceRel: 'hero/buffalo.jpg', outputRel: 'hero/buffalo-aaaa1111.webp', bytes: WEBP_HERO }],
    });
    const bundle = makeBundle(path.join(spec, '.spec/shared/mockup'), [
      { rel: 'logo.svg', bytes: 'logo-bytes', kind: 'asset' },
    ]);
    const mediaPath = '/.spec/shared/business/media/photos/hero/buffalo.jpg';
    const comps = path.join(spec, '.spec/workspaces/ws/deliverables/design/compositions');
    writeJson(comps, 'custom/home.json', {
      $schema: 'composition-v1',
      slug: 'home',
      sections: [{ order: 1, component: 'comp-hero', images: [{ slot: 'hero', media_path: mediaPath }] }],
    });
    const manifest = assignImageSlots({ compositions_dir: comps, pool_map_path: path.join(spec, PHOTO_MAP) });
    expect(manifest.slots[0].assigned).toEqual({
      source_identity: mediaPath, derivative_hash: sha256('source-of-hero/buffalo.jpg'), pool_revision: 'reviewed',
    });
    const proj = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: comps };
    const map = await computeMediaMap(input);
    expect(map.entries[mediaPath].url).toBe('/media/photos/hero/buffalo-aaaa1111.webp');
    writeJson(proj, 'public/site-media-map.json', map);
    await publishMedia(input);
    expect(fs.readFileSync(path.join(proj, 'public/media/photos/hero/buffalo-aaaa1111.webp')).equals(WEBP_HERO)).toBe(true);
  } finally {
    cleanup(root);
  }
});

test('both recorded logo paths publish the original ICO bytes with the bundle bound', async () => {
  const spec: string = tmp();
  try {
    const png: Buffer = await solidPng(32, 32, 8, 40, 120);
    // One 32×32 PNG image starting after the ICO directory at byte 22.
    const directory: Buffer = Buffer.from('00000100010020200000010018000000000016000000', 'hex');
    directory.writeUInt32LE(png.length, 14);
    const icon: Buffer = Buffer.concat([directory, png]);
    writeFile(spec, SOURCE_PHOTOS + '/logos/certification-mark.ico', icon);
    const { map: pool } = await runPhotoIntake(spec);
    const [record] = pool.entries;
    expect(record.kind).toBe('logo');
    expect(record.output_hash).toBe(sha256(icon));

    const bundle: string = path.join(spec, '.spec/shared/mockup');
    await stageMockupBundle(spec, bundle);
    const comps: string = path.join(spec, '.spec/workspaces/ws/deliverables/design/compositions');
    const identities: string[] = ['/' + record.output_path, '/' + record.source_path];
    writeJson(comps, 'custom/home.json', {
      $schema: 'composition-v1',
      slug: 'home',
      sections: [{ order: 1, component: 'badge-row', images: [
        { slot: 'managed', media_path: identities[0] },
        { slot: 'source', media_path: identities[1] },
      ] }],
    });
    assignImageSlots({ compositions_dir: comps, pool_map_path: path.join(spec, PHOTO_MAP) });

    const proj: string = makeProject(spec);
    const args: string[] = cliArgs(proj, spec, ['--bundle-root', bundle, '--compositions', comps]);
    const output: string = path.posix.relative(MANAGED_PHOTOS, record.output_path);
    const url: string = '/media/photos/' + output;
    for (const html of ['', '<img src="assets/photos/' + output + '">']) {
      writeFile(bundle, 'pages/index.html', html);
      const mapped: RunResult = run(['map', ...args]);
      expect(mapped.code, mapped.stderr).toBe(0);
      const map: SiteMediaMap = readMap(proj);
      for (const identity of identities) {
        expect(map.entries[identity].url).toBe(url);
        expect(map.entries[identity].candidates).toBeUndefined();
      }
      const published: RunResult = run(['publish', ...args]);
      expect(published.code, published.stderr).toBe(0);
      expect(sha256(fs.readFileSync(path.join(proj, 'public', url)))).toBe(record.output_hash);
    }
  } finally {
    cleanup(spec);
  }
});

// recorded-photo-identity leaf, criterion 2: a fill whose hash disagrees with
// the record's hash for its path kind fails by name (a source_path fill
// carrying output_hash fails — the check is per kind, not any recorded hash),
// derivative bytes drifted from output_hash fail, and a path no record names
// keeps today's generic verdict.
test('photo-record fills fail SITE_MEDIA_DERIVATIVE_MISSING on hash mismatch, drift and unrecorded paths', async () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root, {
      photos: [{ sourceRel: 'hero/buffalo.jpg', outputRel: 'hero/buffalo-aaaa1111.webp', bytes: WEBP_HERO }],
    });
    const bundle = makeBundle(path.join(spec, '.spec/shared/mockup'), [
      { rel: 'logo.svg', bytes: 'logo-bytes', kind: 'asset' },
    ]);
    const proj = makeProject(root);
    const outPath = '/.spec/shared/business/media/web/photos/hero/buffalo-aaaa1111.webp';
    const wrongOut = makeManifest(path.join(root, 'a'), [
      { source_identity: outPath, derivative_hash: sha256('other'), pool_revision: 'reviewed' },
    ]);
    await expect(computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: wrongOut }))
      .rejects.toThrowError(`SITE_MEDIA_DERIVATIVE_MISSING:${outPath} recorded hash`);
    const srcPath = '/.spec/shared/business/media/photos/hero/buffalo.jpg';
    const wrongSrc = makeManifest(path.join(root, 'b'), [
      { source_identity: srcPath, derivative_hash: sha256(WEBP_HERO), pool_revision: 'reviewed' },
    ]);
    await expect(computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: wrongSrc }))
      .rejects.toThrowError(`SITE_MEDIA_DERIVATIVE_MISSING:${srcPath} recorded hash`);
    fs.writeFileSync(path.join(spec, MANAGED_PHOTOS, 'hero/buffalo-aaaa1111.webp'), 'drifted');
    const drifted = makeManifest(path.join(root, 'c'), [
      { source_identity: outPath, derivative_hash: sha256(WEBP_HERO), pool_revision: 'reviewed' },
    ]);
    await expect(computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: drifted }))
      .rejects.toThrowError(`SITE_MEDIA_DERIVATIVE_MISSING:${outPath} output_hash`);
    const ghost = '/.spec/shared/business/media/web/photos/ghost.webp';
    const unrecorded = makeManifest(path.join(root, 'd'), [
      { source_identity: ghost, derivative_hash: sha256('ghost'), pool_revision: 'reviewed' },
    ]);
    await expect(computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: unrecorded }))
      .rejects.toThrowError('SITE_MEDIA_DERIVATIVE_MISSING:' + ghost + ' reviewed assignment is not in the reviewed bundle');
  } finally {
    cleanup(root);
  }
});

// recorded-photo-identity leaf, criterion 3: one slot naming the bundle copy
// and another naming the re-encoded managed path reach one .webp destination
// with different bytes; the build stops SITE_MEDIA_NAME_COLLISION naming both
// identities. The real assignImageSlots binds both fills.
test('bundle copy and re-encoded managed path reaching one .webp destination halt SITE_MEDIA_NAME_COLLISION', async () => {
  const root = tmp();
  try {
    const reEncoded = await sharp(await webp(400, 300, { r: 200, g: 20, b: 20 })).webp({ quality: 40 }).toBuffer();
    const spec = makeSpecRoot(root, {
      photos: [{ sourceRel: 'x.jpg', outputRel: 'x.webp', bytes: reEncoded }],
    });
    const bundle = makeBundle(path.join(spec, '.spec/shared/mockup'), [
      { rel: 'photos/x.webp', bytes: WEBP_HERO, kind: 'photo' },
    ], [], ['photos/x.webp']); // staged, unreferenced: only the reviewed fill keeps it in closure
    const managed = '/.spec/shared/business/media/web/photos/x.webp';
    const bundleCopy = '/.spec/shared/mockup/bundle/assets/photos/x.webp';
    const comps = path.join(spec, '.spec/workspaces/ws/deliverables/design/compositions');
    writeJson(comps, 'custom/home.json', {
      $schema: 'composition-v1',
      slug: 'home',
      sections: [{ order: 1, component: 'comp-hero', images: [
        { slot: 'hero', media_path: bundleCopy },
        { slot: 'alt', media_path: managed },
      ] }],
    });
    assignImageSlots({ compositions_dir: comps, pool_map_path: path.join(spec, PHOTO_MAP) });
    const proj = makeProject(root);
    await expect(computeMediaMap({ projectPath: proj, specRoot: spec, bundleRoot: bundle, compositionsDir: comps }))
      .rejects.toThrowError(/SITE_MEDIA_NAME_COLLISION.*assets\/photos\/x\.webp/);
  } finally {
    cleanup(root);
  }
});

// recorded-photo-identity leaf, criterion 4: a missing-slots repair fill and
// an ordinary pool pick share one no-slash source_path identity. One canonical
// entries[key] publishes (same as the pool pick's item), each assignment is
// validated against its own path-kind hash, and both manifest orders give the
// same map. The real assignImageSlots writes the manifest; the second run
// reuses it with slots reversed.
test('a repair fill and a pool pick sharing one source_path publish one canonical entry in both orders', async () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root, {
      photos: [{ sourceRel: 'hero/buffalo.jpg', outputRel: 'hero/buffalo-aaaa1111.webp', bytes: WEBP_HERO }],
    });
    const key = '.spec/shared/business/media/photos/hero/buffalo.jpg';
    const comps = path.join(spec, '.spec/workspaces/ws/deliverables/design/compositions');
    writeJson(comps, 'custom/home.json', {
      $schema: 'composition-v1',
      slug: 'home',
      sections: [{ order: 1, component: 'comp-hero', images: [
        { slot: 'hero', media_path: key },
      ] }],
    });
    // Real assign only ever writes reviewed fills now; a stale manifest may
    // still carry an ordinary pick, so the dedupe stays pinned on a seeded
    // manifest (reviewed fill + pool pick sharing one source_path).
    writeJson(comps, 'assignment-manifest.json', {
      revision: 'seeded',
      slots: [
        { page: 'home', section: 'comp-hero', slot: 'hero', assigned: { source_identity: key, derivative_hash: sha256('source-of-hero/buffalo.jpg'), pool_revision: 'reviewed' } },
        { page: 'home', section: 'comp-hero', slot: 'thumb', assigned: { source_identity: key, derivative_hash: sha256(WEBP_HERO), pool_revision: 'poolrev01' } },
      ],
    });
    const proj = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, compositionsDir: comps };
    const mapA = await computeMediaMap(input);
    expect(Object.keys(mapA.entries)).toEqual([key]);
    expect(mapA.entries[key].url).toBe('/media/photos/hero/buffalo-aaaa1111.webp');
    expect(mapA.entries[key].source_hash).toBe(sha256(WEBP_HERO));
    expect(mapA.entries[key].revision).toBe('poolrev01');
    const manifestFile = path.join(comps, 'assignment-manifest.json');
    const reversed = JSON.parse(fs.readFileSync(manifestFile, 'utf8')) as { slots: unknown[] };
    reversed.slots.reverse();
    fs.writeFileSync(manifestFile, JSON.stringify(reversed, null, 2) + '\n');
    const mapB = await computeMediaMap(input);
    expect(mapB).toEqual(mapA);
    writeJson(proj, 'public/site-media-map.json', mapA);
    await publishMedia(input);
    expect(fs.readFileSync(path.join(proj, 'public/media/photos/hero/buffalo-aaaa1111.webp')).equals(WEBP_HERO)).toBe(true);
    // each assignment still validates against its own path-kind hash:
    // the reviewed fill against source_hash, then — review-B F2 — a stale
    // ordinary pick behind the valid fill still meets its output_hash check
    // even though the key is already planned.
    const badFill = JSON.parse(fs.readFileSync(manifestFile, 'utf8')) as { slots: { assigned: { derivative_hash: string } }[] };
    badFill.slots.find((s) => s.assigned.derivative_hash === sha256('source-of-hero/buffalo.jpg'))!
      .assigned.derivative_hash = sha256('wrong');
    fs.writeFileSync(manifestFile, JSON.stringify(badFill, null, 2) + '\n');
    await expect(computeMediaMap(input))
      .rejects.toThrowError(`SITE_MEDIA_DERIVATIVE_MISSING:${key} recorded hash`);
    const stalePool = JSON.parse(fs.readFileSync(manifestFile, 'utf8')) as { slots: { assigned: { derivative_hash: string; pool_revision: string } }[] };
    stalePool.slots.find((s) => s.assigned.pool_revision === 'reviewed')!.assigned.derivative_hash = sha256('source-of-hero/buffalo.jpg');
    stalePool.slots.find((s) => s.assigned.pool_revision !== 'reviewed')!.assigned.derivative_hash = sha256('stale-derivative');
    stalePool.slots.reverse(); // fill first, stale pick second
    fs.writeFileSync(manifestFile, JSON.stringify(stalePool, null, 2) + '\n');
    await expect(computeMediaMap(input))
      .rejects.toThrowError(`SITE_MEDIA_DERIVATIVE_MISSING:${key} recorded hash`);
  } finally {
    cleanup(root);
  }
});

test('publish copies each destination once, rewrites data files and sweeps only owned media', () => {
  const f = baseFixture();
  try {
    copyFixtureSrc(f.proj);
    writeFile(f.proj, 'public/media/stale.webp', 'stale');
    writeFile(f.proj, 'public/images/untouched.webp', 'satellite');
    expect(run(['map', ...cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', f.comps])]).code).toBe(0);
    const res = run(['publish', ...cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', f.comps])]);
    expect(res.code).toBe(0);
    const result = JSON.parse(res.stdout) as { copied: string[]; removed: string[]; rewritten: { from: string }[] };
    expect(result.removed).toEqual([]);
    expect(fs.readFileSync(path.join(f.proj, 'public/media/stale.webp'), 'utf8')).toBe('stale');
    expect(fs.existsSync(path.join(f.proj, 'public/images/untouched.webp'))).toBe(true);
    const hero = JSON.parse(fs.readFileSync(path.join(f.proj, 'src/data/hero.json'), 'utf8')) as { heroImage: string };
    expect(hero.heroImage).toBe('/media/photos/card-1111aaaa.webp');
    const meta = JSON.parse(fs.readFileSync(path.join(f.proj, 'src/data/meta.json'), 'utf8')) as { ogImage: string };
    expect(meta.ogImage).toBe('/media/photos/home/hero.webp');
    expect(result.rewritten.length).toBe(2);
  } finally {
    cleanup(f.root);
  }
});

test('publish rerun is a byte-identical no-op and matching destinations are never recopied', () => {
  const f = baseFixture();
  try {
    const args = cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', f.comps]);
    expect(run(['map', ...args]).code).toBe(0);
    expect(run(['publish', ...args]).code).toBe(0);
    const mapBefore = fs.readFileSync(path.join(f.proj, 'public/site-media-map.json'), 'utf8');
    const dest = path.join(f.proj, 'public/media/photos/home/hero.webp');
    const epoch = new Date(0);
    fs.utimesSync(dest, epoch, epoch);
    const res = run(['publish', ...args]);
    expect(res.code).toBe(0);
    const result = JSON.parse(res.stdout) as { copied: string[]; removed: string[] };
    expect(result.copied).toEqual([]);
    expect(result.removed).toEqual([]);
    expect(fs.statSync(dest).mtimeMs).toBe(0); // reused, never recopied
    expect(fs.readFileSync(path.join(f.proj, 'public/site-media-map.json'), 'utf8')).toBe(mapBefore);
  } finally {
    cleanup(f.root);
  }
});

test('publish halts SITE_MEDIA_MAP_STALE when the committed map differs', () => {
  const f = baseFixture();
  try {
    const args = cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', f.comps]);
    expect(run(['map', ...args]).code).toBe(0);
    const mapFile = path.join(f.proj, 'public/site-media-map.json');
    const map = JSON.parse(fs.readFileSync(mapFile, 'utf8')) as SiteMediaMap;
    map.entries[SOURCE_PHOTOS + '/card.jpg'].url = '/media/photos/tampered.webp';
    fs.writeFileSync(mapFile, JSON.stringify(map, null, 2) + '\n');
    const res = run(['publish', ...args]);
    expect(res.code).toBe(1);
    expect(res.stderr).toContain('SITE_MEDIA_MAP_STALE');
  } finally {
    cleanup(f.root);
  }
});

test('publish and check halt SITE_MEDIA_MAP_MISSING without a committed map', () => {
  const f = baseFixture();
  try {
    const pub = run(['publish', ...cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', f.comps])]);
    expect(pub.code).toBe(1);
    expect(pub.stderr).toContain('SITE_MEDIA_MAP_MISSING');
    const chk = run(['check', '--project-path', f.proj]);
    expect(chk.code).toBe(1);
    expect(chk.stderr).toContain('SITE_MEDIA_MAP_MISSING');
  } finally {
    cleanup(f.root);
  }
});

test('reviewed assignment resolves bundle bytes by delivered_path; missing or mismatched fails', () => {
  const f = baseFixture();
  try {
    // reviewed identity absent from the bundle
    const comps = makeManifest(path.join(f.root, 'c2'), [
      { source_identity: 'assets/photos/ghost.webp', derivative_hash: sha256('x'), pool_revision: 'reviewed' },
    ]);
    const res = run(['map', ...cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', comps])]);
    expect(res.code).toBe(1);
    expect(res.stderr).toContain('SITE_MEDIA_DERIVATIVE_MISSING:assets/photos/ghost.webp');

    // recorded hash disagrees with the bundle binding
    const comps2 = makeManifest(path.join(f.root, 'c3'), [
      { source_identity: 'assets/photos/home/hero.webp', derivative_hash: sha256('other'), pool_revision: 'reviewed' },
    ]);
    const res2 = run(['map', ...cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', comps2])]);
    expect(res2.code).toBe(1);
    expect(res2.stderr).toContain('SITE_MEDIA_DERIVATIVE_MISSING:assets/photos/home/hero.webp');
  } finally {
    cleanup(f.root);
  }
});

test('pool pick with recorded bytes that no longer verify fails SITE_MEDIA_DERIVATIVE_MISSING', () => {
  const f = baseFixture();
  try {
    const comps = makeManifest(path.join(f.root, 'c4'), [
      { source_identity: SOURCE_PHOTOS + '/card.jpg', derivative_hash: sha256('old-bytes'), pool_revision: 'poolrev00' },
    ]);
    const res = run(['publish', ...cliArgs(f.proj, f.spec, ['--compositions', comps])]);
    expect(res.code).toBe(1);
    expect(res.stderr).toContain('SITE_MEDIA_DERIVATIVE_MISSING:' + SOURCE_PHOTOS + '/card.jpg');
  } finally {
    cleanup(f.root);
  }
});

test('older pool revision still publishes the recorded bytes with a WARN', () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root, {
      photos: [{ sourceRel: 'card.jpg', outputRel: 'card-1111aaaa.webp', bytes: WEBP_CARD }],
      revision: 'poolrev02',
    });
    const comps = makeManifest(root, [
      { source_identity: SOURCE_PHOTOS + '/card.jpg', derivative_hash: sha256(WEBP_CARD), pool_revision: 'poolrev01' },
    ]);
    const proj = makeProject(root);
    const args = cliArgs(proj, spec, ['--compositions', comps]);
    const mapRes = run(['map', ...args]);
    expect(mapRes.code).toBe(0);
    expect(mapRes.stderr).toContain('WARN');
    const res = run(['publish', ...args]);
    expect(res.code).toBe(0);
    expect(res.stderr).toContain('WARN');
    expect(fs.readFileSync(path.join(proj, 'public/media/photos/card-1111aaaa.webp')).equals(WEBP_CARD)).toBe(true);
  } finally {
    cleanup(root);
  }
});

test('raw uploads under the source media trees are never opened or published', () => {
  const f = baseFixture();
  try {
    const args = cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', f.comps]);
    expect(run(['map', ...args]).code).toBe(0);
    expect(run(['publish', ...args]).code).toBe(0);
    const published = run(['publish', ...args]);
    expect(published.code).toBe(0);
    // no public file contains the raw upload bytes or its name
    const walk = (d: string): string[] => fs.existsSync(d)
      ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])
      : [];
    const files = walk(path.join(f.proj, 'public'));
    expect(files.some((file) => file.includes('stray.mp4'))).toBe(false);
    expect(files.some((file) => fs.readFileSync(file).includes('raw-upload'))).toBe(false);
    expect(fs.readFileSync(path.join(f.spec, '.spec/shared/business/media/videos/stray.mp4'), 'utf8')).toBe('raw-upload');
  } finally {
    cleanup(f.root);
  }
});

test('unreferenced pool originals stay out of the map and public/', async () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root, {
      photos: [
        { sourceRel: 'used.jpg', outputRel: 'used-aaaa1111.webp', bytes: WEBP_CARD },
        { sourceRel: 'unused.jpg', outputRel: 'unused-bbbb2222.webp', bytes: WEBP_HERO },
      ],
    });
    const comps = makeManifest(root, [
      { source_identity: SOURCE_PHOTOS + '/used.jpg', derivative_hash: sha256(WEBP_CARD), pool_revision: 'poolrev01' },
    ]);
    const proj = makeProject(root);
    const map = await computeMediaMap({ projectPath: proj, specRoot: spec, compositionsDir: comps });
    expect(Object.keys(map.entries)).toEqual([SOURCE_PHOTOS + '/used.jpg']);
    const args = cliArgs(proj, spec, ['--compositions', comps]);
    expect(run(['map', ...args]).code).toBe(0);
    expect(run(['publish', ...args]).code).toBe(0);
    expect(fs.existsSync(path.join(proj, 'public/media/photos/unused-bbbb2222.webp'))).toBe(false);
  } finally {
    cleanup(root);
  }
});

// --- check ---

test('check exits 0 when every local URL literal is map-proven', () => {
  const f = baseFixture();
  try {
    copyFixtureSrc(f.proj);
    const args = cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', f.comps]);
    expect(run(['map', ...args]).code).toBe(0);
    const res = run(['check', '--project-path', f.proj]);
    expect(res.code).toBe(0);
    expect(JSON.parse(res.stdout)).toEqual([]);
  } finally {
    cleanup(f.root);
  }
});

test('check fails SITE_MEDIA_URL_UNPROVEN:<file>:<url> for an unmapped local url', () => {
  const f = baseFixture();
  try {
    copyFixtureSrc(f.proj);
    fs.mkdirSync(path.join(f.proj, 'src/pages'), { recursive: true });
    fs.copyFileSync(path.join(FIXTURE, 'site-src-extra/Unproven.astro'), path.join(f.proj, 'src/pages/Unproven.astro'));
    const args = cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', f.comps]);
    expect(run(['map', ...args]).code).toBe(0);
    const res = run(['check', '--project-path', f.proj]);
    expect(res.code).toBe(1);
    expect(res.stderr).toContain('SITE_MEDIA_URL_UNPROVEN:src/pages/Unproven.astro:/media/photos/ghost.webp');
    const findings = checkEmittedUrls({ projectPath: f.proj, specRoot: f.spec });
    expect(findings).toEqual([{ file: 'src/pages/Unproven.astro', url: '/media/photos/ghost.webp' }]);
  } finally {
    cleanup(f.root);
  }
});

test('check permits font and SEO roots while rejecting unmapped media', () => {
  const f = baseFixture();
  try {
    expect(run(['map', ...cliArgs(f.proj, f.spec)]).code).toBe(0);
    writeFile(f.proj, 'src/styles/app.css', "@font-face { src: url('/fonts/heading.woff2'); }");
    writeFile(f.proj, 'src/layouts/BaseLayout.astro', '---\nconst ogImage = "/og-image.jpg";\n---\n<link rel="preload" href="/fonts/heading.woff2" />');
    expect(run(['check', '--project-path', f.proj]).code).toBe(0);
    writeFile(f.proj, 'src/components/Hero.astro', '<img src="/media/photos/bogus.webp" />');
    const rejected: RunResult = run(['check', '--project-path', f.proj]);
    expect(rejected.code).toBe(1);
    expect(JSON.parse(rejected.stdout)).toEqual([{ file: 'src/components/Hero.astro', url: '/media/photos/bogus.webp' }]);
  } finally {
    cleanup(f.root);
  }
});

test('two offer maps remain isolated with the default map path', () => {
  const f = baseFixture();
  try {
    const common: string[] = cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle]);
    const first: RunResult = run(['map', ...common, '--offer-slug', 'offer-a']);
    expect(first.code).toBe(0);
    expect(JSON.parse(first.stdout).map_path).toBe(path.join(f.proj, 'public/offers/offer-a/site-media-map.json'));
    const before: string = fs.readFileSync(path.join(f.proj, 'public/offers/offer-a/site-media-map.json'), 'utf8');
    expect(run(['map', ...common, '--offer-slug', 'offer-b']).code).toBe(0);
    expect(fs.readFileSync(path.join(f.proj, 'public/offers/offer-a/site-media-map.json'), 'utf8')).toBe(before);
    expect(fs.existsSync(path.join(f.proj, 'public/site-media-map.json'))).toBe(false);
    expect(run(['publish', ...common, '--offer-slug', 'offer-a']).code).toBe(0);
    expect(run(['publish', ...common, '--offer-slug', 'offer-b']).code).toBe(0);
  } finally {
    cleanup(f.root);
  }
});

test('offer check verifies its own components and ignores other offer and shared sources', () => {
  const f = baseFixture();
  try {
    const extra: string[] = ['--bundle-root', f.bundle, '--offer-slug', 'promo'];
    expect(run(['map', ...cliArgs(f.proj, f.spec, extra)]).code).toBe(0);
    writeFile(f.proj, 'src/offers/promo/components/Hero.astro', '<img src="/offers/promo/media/photos/ghost.webp" />');
    writeFile(f.proj, 'src/offers/other/components/Hero.astro', '<img src="/offers/other/media/photos/ghost.webp" />');
    writeFile(f.proj, 'src/components/Hero.astro', '<img src="/media/photos/ghost.webp" />');
    const rejected: RunResult = run(['check', '--project-path', f.proj, '--offer-slug', 'promo']);
    expect(rejected.code).toBe(1);
    expect(JSON.parse(rejected.stdout)).toEqual([{ file: 'src/offers/promo/components/Hero.astro', url: '/offers/promo/media/photos/ghost.webp' }]);
    writeFile(f.proj, 'src/offers/promo/components/Hero.astro', '<img src="/offers/promo/media/photos/home/hero.webp" />');
    expect(run(['check', '--project-path', f.proj, '--offer-slug', 'promo']).code).toBe(0);
  } finally {
    cleanup(f.root);
  }
});

test('publish retains unowned files and removes only retired published destinations', () => {
  const f = baseFixture();
  try {
    const args: string[] = cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle, '--compositions', f.comps]);
    writeFile(f.proj, 'public/media/retained-migration.webp', 'consumer-owned');
    expect(run(['map', ...args]).code).toBe(0);
    expect(run(['publish', ...args]).code).toBe(0);
    expect(fs.readFileSync(path.join(f.proj, 'public/media/retained-migration.webp'), 'utf8')).toBe('consumer-owned');
    expect(fs.existsSync(path.join(f.proj, 'public/media/photos/card-1111aaaa.webp'))).toBe(true);
    writeJson(f.comps, 'assignment-manifest.json', { slots: [] });
    expect(run(['map', ...args]).code).toBe(0);
    const rerun: RunResult = run(['publish', ...args]);
    expect(rerun.code).toBe(0);
    expect(JSON.parse(rerun.stdout).removed).toEqual(['media/photos/card-1111aaaa.webp']);
    expect(fs.existsSync(path.join(f.proj, 'public/media/photos/card-1111aaaa.webp'))).toBe(false);
    expect(fs.readFileSync(path.join(f.proj, 'public/media/retained-migration.webp'), 'utf8')).toBe('consumer-owned');
  } finally {
    cleanup(f.root);
  }
});

test('publish rejects an ownership record that escapes its media root before copying', () => {
  const f = baseFixture();
  try {
    const args: string[] = cliArgs(f.proj, f.spec, ['--bundle-root', f.bundle]);
    expect(run(['map', ...args]).code).toBe(0);
    writeJson(f.proj, 'public/site-media-map.json.published.json', ['media/../images/retained.webp']);
    writeFile(f.proj, 'public/images/retained.webp', 'consumer-owned');
    const rejected: RunResult = run(['publish', ...args]);
    expect(rejected.code).toBe(1);
    expect(rejected.stderr).toContain('SITE_MEDIA_OWNERSHIP_INVALID');
    expect(fs.readFileSync(path.join(f.proj, 'public/images/retained.webp'), 'utf8')).toBe('consumer-owned');
    expect(fs.existsSync(path.join(f.proj, 'public/media'))).toBe(false);
  } finally {
    cleanup(f.root);
  }
});

// --- photo-width-candidates ---

// Photo entries gain the largest file's dimensions and the responsive
// candidate list: the width-suffixed renditions (url + width) then the
// published file itself at its width, largest last; a photo with no
// smaller rendition carries no candidates. Typed against the planned
// shape until the publisher ships it.
type PhotoEntry = SiteMediaMap['entries'][string] & {
  width?: number;
  height?: number;
  candidates?: { url: string; width: number }[];
};

test('a pool photo wider than 1024 publishes 640w and 1024w candidates beside the largest file', async () => {
  const root = tmp();
  try {
    const hero = await webp(1600, 900, { r: 60, g: 90, b: 140 });
    const spec = makeSpecRoot(root, {
      photos: [{ sourceRel: 'hero.jpg', outputRel: 'hero-aaaa1111.webp', bytes: hero }],
    });
    const comps = makeManifest(root, [
      { source_identity: SOURCE_PHOTOS + '/hero.jpg', derivative_hash: sha256(hero), pool_revision: 'poolrev01' },
    ]);
    const proj = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, compositionsDir: comps };
    const map = await computeMediaMap(input);
    const entry = map.entries[SOURCE_PHOTOS + '/hero.jpg'] as PhotoEntry;
    expect(entry.url).toBe('/media/photos/hero-aaaa1111.webp');
    expect(entry.width).toBe(1600);
    expect(entry.height).toBe(900);
    expect(entry.candidates).toEqual([
      { url: '/media/photos/hero-aaaa1111-640w.webp', width: 640 },
      { url: '/media/photos/hero-aaaa1111-1024w.webp', width: 1024 },
      { url: '/media/photos/hero-aaaa1111.webp', width: 1600 },
    ]);
    // candidate identities are never entries keys
    for (const key of Object.keys(map.entries)) expect(key.includes('#')).toBe(false);
    const files = map.files.map((f) => f.url_path);
    expect(files).toContain('media/photos/hero-aaaa1111-640w.webp');
    expect(files).toContain('media/photos/hero-aaaa1111-1024w.webp');
    writeJson(proj, 'public/site-media-map.json', map);
    const pub = await publishMedia(input);
    expect(pub.copied).toEqual([
      'media/photos/hero-aaaa1111-1024w.webp',
      'media/photos/hero-aaaa1111-640w.webp',
      'media/photos/hero-aaaa1111.webp',
    ]);
    const c640 = await sharp(path.join(proj, 'public/media/photos/hero-aaaa1111-640w.webp')).metadata();
    expect(c640.format).toBe('webp');
    expect(c640.width).toBe(640);
    const c1024 = await sharp(path.join(proj, 'public/media/photos/hero-aaaa1111-1024w.webp')).metadata();
    expect(c1024.format).toBe('webp');
    expect(c1024.width).toBe(1024);
  } finally {
    cleanup(root);
  }
});

test('candidate derivation is strictly below the photo width: 1024 gets 640 only, <=640 gets none', async () => {
  const root = tmp();
  try {
    const p1024 = await webp(1024, 768, { r: 80, g: 80, b: 80 });
    const p640 = await webp(640, 480, { r: 90, g: 90, b: 90 });
    const pSmall = await webp(600, 400, { r: 100, g: 100, b: 100 });
    const spec = makeSpecRoot(root, {
      photos: [
        { sourceRel: 'at1024.jpg', outputRel: 'at1024-aa11.webp', bytes: p1024 },
        { sourceRel: 'at640.jpg', outputRel: 'at640-bb22.webp', bytes: p640 },
        { sourceRel: 'small.jpg', outputRel: 'small-cc33.webp', bytes: pSmall },
      ],
    });
    const comps = makeManifest(root, [
      { source_identity: SOURCE_PHOTOS + '/at1024.jpg', derivative_hash: sha256(p1024), pool_revision: 'poolrev01' },
      { source_identity: SOURCE_PHOTOS + '/at640.jpg', derivative_hash: sha256(p640), pool_revision: 'poolrev01' },
      { source_identity: SOURCE_PHOTOS + '/small.jpg', derivative_hash: sha256(pSmall), pool_revision: 'poolrev01' },
    ]);
    const proj = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, compositionsDir: comps };
    const map = await computeMediaMap(input);
    expect((map.entries[SOURCE_PHOTOS + '/at1024.jpg'] as PhotoEntry).candidates).toEqual([
      { url: '/media/photos/at1024-aa11-640w.webp', width: 640 },
      { url: '/media/photos/at1024-aa11.webp', width: 1024 },
    ]);
    expect((map.entries[SOURCE_PHOTOS + '/at640.jpg'] as PhotoEntry).candidates).toBeUndefined();
    expect((map.entries[SOURCE_PHOTOS + '/small.jpg'] as PhotoEntry).candidates).toBeUndefined();
    writeJson(proj, 'public/site-media-map.json', map);
    await publishMedia(input);
    const photos = fs.readdirSync(path.join(proj, 'public/media/photos')).sort();
    expect(photos).toEqual([
      'at1024-aa11-640w.webp',
      'at1024-aa11.webp',
      'at640-bb22.webp',
      'small-cc33.webp',
    ]);
  } finally {
    cleanup(root);
  }
});

test('a reviewed-bundle photo and an offer-scoped photo get candidates under their own media root', async () => {
  const root = tmp();
  try {
    const big = await webp(1400, 800, { r: 50, g: 60, b: 70 });
    const spec = makeSpecRoot(root);
    const bundle = makeBundle(root, [
      { rel: 'photos/home/hero.webp', bytes: big, kind: 'photo' },
      { rel: 'logo.svg', bytes: 'logo-bytes', kind: 'asset' },
      { rel: 'videos/tour/clip.mp4', bytes: 'clip-bytes', kind: 'video' },
      { rel: 'videos/tour/poster.webp', bytes: 'poster-bytes', kind: 'video-poster' },
    ], [
      {
        use_id: 'Tour',
        video: 'assets/videos/tour/clip.mp4',
        poster: 'assets/videos/tour/poster.webp',
      },
    ]);
    const proj = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, bundleRoot: bundle };
    const map = await computeMediaMap(input);
    const entry = map.entries['assets/photos/home/hero.webp'] as PhotoEntry;
    expect(entry.url).toBe('/media/photos/home/hero.webp');
    expect(entry.width).toBe(1400);
    expect(entry.height).toBe(800);
    expect(entry.candidates).toEqual([
      { url: '/media/photos/home/hero-640w.webp', width: 640 },
      { url: '/media/photos/home/hero-1024w.webp', width: 1024 },
      { url: '/media/photos/home/hero.webp', width: 1400 },
    ]);
    // non-photo lanes never gain candidates
    expect((map.entries['assets/logo.svg'] as PhotoEntry).candidates).toBeUndefined();
    expect((map.entries['assets/videos/tour/poster.webp'] as PhotoEntry).candidates).toBeUndefined();
    expect((map.entries['assets/videos/tour/clip.mp4'] as PhotoEntry).candidates).toBeUndefined();
    writeJson(proj, 'public/site-media-map.json', map);
    const pub = await publishMedia(input);
    expect(pub.copied).toContain('media/photos/home/hero-640w.webp');
    expect(pub.copied).toContain('media/photos/home/hero-1024w.webp');
    // offer-scoped publish roots candidates under offers/<slug>/media/
    const offerInput = { ...input, offerSlug: 'promo' };
    const offerMap = await computeMediaMap(offerInput);
    expect((offerMap.entries['assets/photos/home/hero.webp'] as PhotoEntry).candidates).toEqual([
      { url: '/offers/promo/media/photos/home/hero-640w.webp', width: 640 },
      { url: '/offers/promo/media/photos/home/hero-1024w.webp', width: 1024 },
      { url: '/offers/promo/media/photos/home/hero.webp', width: 1400 },
    ]);
    writeJson(proj, 'public/offers/promo/site-media-map.json', offerMap);
    await publishMedia(offerInput);
    expect(fs.existsSync(path.join(proj, 'public/offers/promo/media/photos/home/hero-640w.webp'))).toBe(true);
    expect(fs.existsSync(path.join(proj, 'public/offers/promo/media/photos/home/hero-1024w.webp'))).toBe(true);
  } finally {
    cleanup(root);
  }
});

test('a tampered pool output fails SITE_MEDIA_DERIVATIVE_MISSING before any candidate is written', async () => {
  const root = tmp();
  try {
    const hero = await webp(1600, 900, { r: 60, g: 90, b: 140 });
    const spec = makeSpecRoot(root, {
      photos: [{ sourceRel: 'hero.jpg', outputRel: 'hero-aaaa1111.webp', bytes: hero }],
    });
    const comps = makeManifest(root, [
      { source_identity: SOURCE_PHOTOS + '/hero.jpg', derivative_hash: sha256(hero), pool_revision: 'poolrev01' },
    ]);
    const proj = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, compositionsDir: comps };
    const map = await computeMediaMap(input);
    expect((map.entries[SOURCE_PHOTOS + '/hero.jpg'] as PhotoEntry).candidates?.length).toBe(3);
    writeJson(proj, 'public/site-media-map.json', map);
    await publishMedia(input);
    fs.writeFileSync(path.join(spec, MANAGED_PHOTOS, 'hero-aaaa1111.webp'), 'tampered');
    await expect(publishMedia(input)).rejects.toThrowError('SITE_MEDIA_DERIVATIVE_MISSING');
  } finally {
    cleanup(root);
  }
});

test('a pool photo whose verified bytes cannot be decoded fails the publish naming its identity', async () => {
  const root = tmp();
  try {
    const spec = makeSpecRoot(root, {
      photos: [{ sourceRel: 'garbage.jpg', outputRel: 'garbage-aa11.webp', bytes: 'not-a-raster' }],
    });
    const comps = makeManifest(root, [
      { source_identity: SOURCE_PHOTOS + '/garbage.jpg', derivative_hash: sha256('not-a-raster'), pool_revision: 'poolrev01' },
    ]);
    const proj = makeProject(root);
    const input = { projectPath: proj, specRoot: spec, compositionsDir: comps };
    await expect(computeMediaMap(input))
      .rejects.toThrowError('SITE_MEDIA_PHOTO_UNREADABLE:' + SOURCE_PHOTOS + '/garbage.jpg');
    await expect(publishMedia(input))
      .rejects.toThrowError('SITE_MEDIA_PHOTO_UNREADABLE:' + SOURCE_PHOTOS + '/garbage.jpg');
    const res = run(['publish', ...cliArgs(proj, spec, ['--compositions', comps])]);
    expect(res.code).toBe(1);
    expect(res.stderr).toContain('SITE_MEDIA_PHOTO_UNREADABLE:' + SOURCE_PHOTOS + '/garbage.jpg');
  } finally {
    cleanup(root);
  }
});

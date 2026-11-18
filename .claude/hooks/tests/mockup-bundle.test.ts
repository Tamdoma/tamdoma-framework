/**
 * Mockup bundle tests (mockup-asset-bundle brief U1, plan D2/D3).
 *
 * Real runPhotoIntake over sharp-generated sources in os.tmpdir spec roots;
 * staging and the reviewed-bundle adapter run real. Each test names its AC.
 */
import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';
import {
  PHOTO_MAP_REL,
  RECIPE_VERSION,
  SOURCE_PHOTOS_REL,
  MANAGED_PHOTOS_REL,
  type PhotoMap
} from '../../skills/_shared/scripts/photo-intake-optimizer';
import {
  MANAGED_VIDEOS_REL,
  SOURCE_VIDEOS_REL,
  VIDEO_MAP_REL,
  VIDEO_USES_REL,
  RECIPE_VERSION as VIDEO_RECIPE_VERSION,
  type VideoMap
} from '../../skills/_shared/scripts/video-intake-optimizer';
import {
  resolveReviewedBundle,
  stageMockupBundle,
  type VideoGroup
} from '../../skills/_shared/scripts/mockup-bundle';

const BUNDLE_SCRIPT = path.resolve(import.meta.dir, '../../skills/_shared/scripts/mockup-bundle.ts');
const PROVENANCE_REL = path.join('assets', 'provenance.json');

const sha256Hex = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');
const readMap = (root: string): PhotoMap =>
  JSON.parse(fs.readFileSync(path.join(root, PHOTO_MAP_REL), 'utf8')) as PhotoMap;
const readProvenance = (out: string): { files: { delivered_path: string; source_path: string; derivative_hash: string; kind: string }[]; video_groups: VideoGroup[] } =>
  JSON.parse(fs.readFileSync(path.join(out, PROVENANCE_REL), 'utf8'));
const thrown = (fn: () => unknown): Error => {
  try {
    fn();
  } catch (err) {
    return err as Error;
  }
  throw new Error('expected a throw');
};

const jpeg = (rgb: { r: number; g: number; b: number }): Promise<Buffer> =>
  sharp({ create: { width: 3000, height: 2000, channels: 3, background: rgb } }).jpeg().toBuffer();
const logoPng = (): Promise<Buffer> =>
  sharp({ create: { width: 100, height: 100, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 0.5 } } }).png().toBuffer();

const writeSource = (root: string, rel: string, bytes: Buffer | string): void => {
  const abs = path.join(root, SOURCE_PHOTOS_REL, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, bytes);
};

// One jpg photo (3000px), one png logo, one ignored README, one ignored
// dotfile. isLogoPath keys on a 'logos' path segment.
const seedSpec = async (): Promise<{ root: string; home: Buffer; logo: Buffer }> => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mockup-bundle-'));
  const home = await jpeg({ r: 10, g: 20, b: 30 });
  const logo = await logoPng();
  writeSource(root, 'hero/home.jpg', home);
  writeSource(root, 'logos/logo.png', logo);
  writeSource(root, 'README.md', 'not an image');
  writeSource(root, '.DS_Store', Buffer.from([0]));
  return { root, home, logo };
};

describe('mockup bundle', () => {
  test('AC1/AC4 (+AC2 map-missing rerun): stages every map entry under assets/photos, writes provenance, logo byte-identical', async () => {
    const { root, logo } = await seedSpec();
    expect(fs.existsSync(path.join(root, PHOTO_MAP_REL))).toBe(false);
    const out = path.join(root, 'mockups', 'x');
    const result = await stageMockupBundle(root, out);
    // No map -> stale -> one optimizer run produced the fresh map.
    expect(fs.existsSync(path.join(root, PHOTO_MAP_REL))).toBe(true);
    const map = readMap(root);
    expect(map.entries).toHaveLength(2); // README.md and .DS_Store never enter the map
    expect(result.staged).toBe(2);
    expect(result.pool_revision).toBe(map.revision);
    expect(result.provenance_path).toBe(path.join(out, PROVENANCE_REL));

    const prov = readProvenance(out);
    expect(prov.files).toHaveLength(2);
    const bySource = new Map(map.entries.map((e) => [e.source_path, e]));
    for (const f of prov.files) {
      const entry = bySource.get(f.source_path);
      expect(entry, f.source_path + ' backed by a map entry').toBeDefined();
      expect(f.delivered_path.startsWith('assets/photos/')).toBe(true);
      expect(f.derivative_hash).toBe(entry!.output_hash);
      expect(f.kind).toBe(entry!.kind);
      const staged = fs.readFileSync(path.join(out, f.delivered_path));
      expect(sha256Hex(staged)).toBe(f.derivative_hash);
    }
    // Subdirectory shape below media/web/photos/ preserved.
    const photoFile = prov.files.find((f) => f.source_path.endsWith('hero/home.jpg'))!;
    expect(photoFile.delivered_path.startsWith('assets/photos/hero/')).toBe(true);
    const logoFile = prov.files.find((f) => f.source_path.endsWith('logos/logo.png'))!;
    expect(logoFile.delivered_path.startsWith('assets/photos/logos/')).toBe(true);
    expect(logoFile.kind).toBe('logo');
    // AC4: staged logo bytes are the source bytes.
    expect(fs.readFileSync(path.join(out, logoFile.delivered_path)).equals(logo)).toBe(true);
    // Ignored sources are never staged.
    expect(fs.existsSync(path.join(out, 'assets', 'photos', 'README.md'))).toBe(false);
    expect(fs.existsSync(path.join(out, 'assets', 'photos', '.DS_Store'))).toBe(false);
  }, { timeout: 120000 });

  test('AC2: each staleness trigger reruns the optimizer once; a failed run propagates', async () => {
    const { root } = await seedSpec();
    await stageMockupBundle(root, path.join(root, 'b1'));
    const rev1 = readMap(root).revision;

    // Trigger: recipe_version mismatch.
    const staleVersion = readMap(root);
    staleVersion.recipe_version = '0';
    fs.writeFileSync(path.join(root, PHOTO_MAP_REL), JSON.stringify(staleVersion));
    await stageMockupBundle(root, path.join(root, 'b2'));
    expect(readMap(root).recipe_version).toBe(RECIPE_VERSION);

    // Trigger: output_path file missing.
    const entry = readMap(root).entries[0];
    fs.rmSync(path.join(root, entry.output_path));
    await stageMockupBundle(root, path.join(root, 'b3'));
    expect(fs.existsSync(path.join(root, entry.output_path))).toBe(true);

    // Trigger: output_path hash mismatch.
    fs.writeFileSync(path.join(root, entry.output_path), Buffer.from('corrupt'));
    await stageMockupBundle(root, path.join(root, 'b4'));
    expect(sha256Hex(fs.readFileSync(path.join(root, entry.output_path)))).toBe(entry.output_hash);

    // Trigger: eligible source absent from entries.
    writeSource(root, 'extra.jpg', await jpeg({ r: 9, g: 9, b: 9 }));
    await stageMockupBundle(root, path.join(root, 'b5'));
    const mapAfterAdd = readMap(root);
    expect(mapAfterAdd.entries).toHaveLength(3);
    expect(mapAfterAdd.revision).not.toBe(rev1);

    // Trigger: source sha256 differs from source_hash.
    const homeAbs = path.join(root, SOURCE_PHOTOS_REL, 'hero/home.jpg');
    fs.writeFileSync(homeAbs, await jpeg({ r: 200, g: 0, b: 0 }));
    await stageMockupBundle(root, path.join(root, 'b6'));
    expect(readMap(root).entries.find((e) => e.source_path.endsWith('hero/home.jpg'))!.source_hash)
      .toBe(sha256Hex(fs.readFileSync(homeAbs)));

    // A failed optimizer run propagates: media dir blocked by a file makes
    // the optimizer exit non-zero, and staging must not swallow that.
    const badRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mockup-bundle-bad-'));
    fs.mkdirSync(path.join(badRoot, '.spec', 'shared', 'business'), { recursive: true });
    fs.writeFileSync(path.join(badRoot, '.spec', 'shared', 'business', 'media'), 'blocker');
    await expect(stageMockupBundle(badRoot, path.join(badRoot, 'out'))).rejects.toThrow(/photo intake optimizer failed/);
    expect(fs.existsSync(path.join(badRoot, PHOTO_MAP_REL))).toBe(false);
  }, { timeout: 120000 });

  test('AC1/AC2 (F3): files already under assets/ at staging join provenance as kind asset; the adapter verifies them', async () => {
    const { root } = await seedSpec();
    const out = path.join(root, 'bundle');
    // Prep's asset copies (Step 10: logo, fonts) land before staging runs.
    const logoSvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>\n');
    const font = Buffer.from([1, 2, 3, 4]);
    for (const [rel, bytes] of [['assets/logo.svg', logoSvg], ['assets/fonts/brand.woff2', font]] as [string, Buffer][]) {
      const abs = path.join(out, rel);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, bytes);
    }

    const result = await stageMockupBundle(root, out);
    expect(result.staged).toBe(4); // 2 map entries + 2 absorbed assets
    const prov = readProvenance(out);
    expect(prov.files).toHaveLength(4);
    const byPath = new Map(prov.files.map((f) => [f.delivered_path, f]));

    for (const rel of ['assets/logo.svg', 'assets/fonts/brand.woff2']) {
      const entry = byPath.get(rel);
      expect(entry, rel + ' covered by provenance').toBeDefined();
      expect(entry!.kind).toBe('asset');
      expect(entry!.source_path).toBe(rel);
      expect(entry!.derivative_hash).toBe(sha256Hex(fs.readFileSync(path.join(out, rel))));
    }
    // Map entries keep their fields: kind photo|logo, source_path into the intake pool.
    for (const f of prov.files) {
      if (f.kind === 'asset') continue;
      expect(f.delivered_path.startsWith('assets/photos/')).toBe(true);
      expect(f.source_path.startsWith(SOURCE_PHOTOS_REL + '/')).toBe(true);
    }
    // provenance.json itself is never an entry.
    expect(byPath.has('assets/provenance.json')).toBe(false);

    // The adapter verifies 'asset' entries exactly like photo entries.
    const resolved = resolveReviewedBundle(out);
    expect(resolved.files.map((f) => f.delivered_path).sort())
      .toEqual(prov.files.map((f) => f.delivered_path).sort());
    const resolvedLogo = resolved.files.find((f) => f.delivered_path === 'assets/logo.svg')!;
    expect(resolvedLogo.bytes).toEqual(logoSvg);
    expect(resolvedLogo.kind).toBe('asset');

    // A deleted staged asset fails the adapter, naming the path.
    fs.rmSync(path.join(out, 'assets', 'logo.svg'));
    let err = thrown(() => resolveReviewedBundle(out));
    expect(err.message).toContain('MOCKUP_BUNDLE_DERIVATIVE_MISSING');
    expect(err.message).toContain('assets/logo.svg');

    // A byte-flipped staged asset fails the same way.
    fs.writeFileSync(path.join(out, 'assets', 'logo.svg'), Buffer.from([0xde, 0xad]));
    err = thrown(() => resolveReviewedBundle(out));
    expect(err.message).toContain('MOCKUP_BUNDLE_DERIVATIVE_MISSING');
    expect(err.message).toContain('assets/logo.svg');
  }, { timeout: 120000 });

  test('AC1 (F3): re-staging an already-staged bundle produces identical provenance', async () => {
    const { root } = await seedSpec();
    const out = path.join(root, 'bundle');
    fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(out, 'assets', 'logo.svg'), Buffer.from('<svg/>\n'));
    await stageMockupBundle(root, out);
    const first = fs.readFileSync(path.join(out, PROVENANCE_REL), 'utf8');
    const second = await stageMockupBundle(root, out);
    expect(fs.readFileSync(path.join(out, PROVENANCE_REL), 'utf8')).toBe(first);
    expect(second.staged).toBe(3);
  }, { timeout: 120000 });

  test('AC3: ignored sources never stale the pool and are never staged', async () => {
    const { root } = await seedSpec();
    await stageMockupBundle(root, path.join(root, 'b1'));
    const rev = readMap(root).revision;
    writeSource(root, 'notes.txt', 'meeting notes');
    writeSource(root, 'sub/dir/Thumbs.db', Buffer.from([1, 2, 3]));
    const result = await stageMockupBundle(root, path.join(root, 'b2'));
    expect(readMap(root).revision).toBe(rev); // no optimizer rerun
    expect(result.staged).toBe(2);
    expect(fs.existsSync(path.join(root, 'b2', 'assets', 'photos', 'notes.txt'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'b2', 'assets', 'photos', 'sub'))).toBe(false);
  }, { timeout: 120000 });

  test('AC5/AC6: bundle bytes survive a pool rerun; the adapter reads bundle bytes only', async () => {
    const { root } = await seedSpec();
    const out = path.join(root, 'bundle');
    const first = await stageMockupBundle(root, out);
    const before = resolveReviewedBundle(out);
    expect(before.files).toHaveLength(2);
    const snapshot = new Map(before.files.map((f) => [f.delivered_path, sha256Hex(f.bytes)]));

    // Source photo changes -> new pool revision with new output names.
    fs.writeFileSync(path.join(root, SOURCE_PHOTOS_REL, 'hero', 'home.jpg'), await jpeg({ r: 0, g: 255, b: 0 }));
    const second = await stageMockupBundle(root, path.join(root, 'other'));
    expect(second.pool_revision).not.toBe(first.pool_revision);

    // AC5: the already-staged bundle is byte-identical.
    const after = resolveReviewedBundle(out);
    for (const f of after.files) expect(sha256Hex(f.bytes)).toBe(snapshot.get(f.delivered_path)!);

    // AC6: pool outputs deleted entirely -> adapter still returns the same
    // bytes; it never re-resolves to the pool.
    fs.rmSync(path.join(root, MANAGED_PHOTOS_REL), { recursive: true, force: true });
    const detached = resolveReviewedBundle(out);
    expect(detached.files).toHaveLength(2);
    for (const f of detached.files) expect(sha256Hex(f.bytes)).toBe(snapshot.get(f.delivered_path)!);
    for (const f of detached.files) {
      expect(f.delivered_path.startsWith('assets/photos/')).toBe(true);
      expect(typeof f.derivative_hash).toBe('string');
      expect(typeof f.kind).toBe('string');
    }
  }, { timeout: 120000 });

  test('AC6: missing/corrupt derivative or bad provenance raises MOCKUP_BUNDLE_DERIVATIVE_MISSING naming the path', async () => {
    const { root } = await seedSpec();
    const out = path.join(root, 'bundle');
    await stageMockupBundle(root, out);
    const prov = readProvenance(out);
    const victim = prov.files[0];

    // Missing delivered file.
    const victimAbs = path.join(out, victim.delivered_path);
    const victimBytes = fs.readFileSync(victimAbs);
    fs.rmSync(victimAbs);
    let err = thrown(() => resolveReviewedBundle(out));
    expect(err.message).toContain('MOCKUP_BUNDLE_DERIVATIVE_MISSING');
    expect(err.message).toContain(victim.delivered_path);

    // Hash mismatch.
    fs.writeFileSync(victimAbs, Buffer.from('corrupt'));
    err = thrown(() => resolveReviewedBundle(out));
    expect(err.message).toContain('MOCKUP_BUNDLE_DERIVATIVE_MISSING');
    expect(err.message).toContain(victim.delivered_path);
    fs.writeFileSync(victimAbs, victimBytes);
    expect(() => resolveReviewedBundle(out)).not.toThrow();

    // Missing provenance names provenance.json itself.
    fs.rmSync(path.join(out, PROVENANCE_REL));
    err = thrown(() => resolveReviewedBundle(out));
    expect(err.message).toContain('MOCKUP_BUNDLE_DERIVATIVE_MISSING');
    expect(err.message).toContain('provenance.json');

    // Malformed provenance.
    fs.writeFileSync(path.join(out, PROVENANCE_REL), '{nope');
    err = thrown(() => resolveReviewedBundle(out));
    expect(err.message).toContain('MOCKUP_BUNDLE_DERIVATIVE_MISSING');
    expect(err.message).toContain('provenance.json');

    // Well-formed JSON, wrong shape.
    fs.writeFileSync(path.join(out, PROVENANCE_REL), JSON.stringify({ files: [{ delivered_path: 1 }] }));
    err = thrown(() => resolveReviewedBundle(out));
    expect(err.message).toContain('MOCKUP_BUNDLE_DERIVATIVE_MISSING');
    expect(err.message).toContain('provenance.json');
  }, { timeout: 120000 });

  test('AC7: CLI stage prints a one-line JSON summary; failure exits non-zero with stderr', async () => {
    const { root } = await seedSpec();
    const out = path.join(root, 'cli-bundle');
    const ok = Bun.spawnSync([process.execPath, BUNDLE_SCRIPT, 'stage', '--spec-root', root, '--output-path', out]);
    expect(ok.stderr.toString()).toBe('');
    expect(ok.exitCode).toBe(0);
    const summary = JSON.parse(ok.stdout.toString().trim()) as Record<string, unknown>;
    expect(summary.staged).toBe(2);
    expect(summary.provenance_path).toBe(path.join(out, PROVENANCE_REL));
    expect(summary.pool_revision).toBe(readMap(root).revision);
    expect(ok.stdout.toString().trim().split('\n')).toHaveLength(1);

    const missingFlag = Bun.spawnSync([process.execPath, BUNDLE_SCRIPT, 'stage', '--spec-root', root]);
    expect(missingFlag.exitCode).not.toBe(0);
    expect(missingFlag.stderr.toString()).toContain('usage');

    const badCommand = Bun.spawnSync([process.execPath, BUNDLE_SCRIPT, 'bogus', '--spec-root', root]);
    expect(badCommand.exitCode).not.toBe(0);
    expect(badCommand.stderr.toString()).toContain('usage');
  }, { timeout: 120000 });

  test('AC8: one flipped staged byte breaks hash equality and the adapter catches it', async () => {
    const { root } = await seedSpec();
    const out = path.join(root, 'bundle');
    await stageMockupBundle(root, out);
    const victim = readProvenance(out).files[0];
    const abs = path.join(out, victim.delivered_path);
    const bytes = fs.readFileSync(abs);
    bytes[0] = bytes[0] ^ 0xff;
    fs.writeFileSync(abs, bytes);
    expect(sha256Hex(fs.readFileSync(abs))).not.toBe(victim.derivative_hash);
    const err = thrown(() => resolveReviewedBundle(out));
    expect(err.message).toContain('MOCKUP_BUNDLE_DERIVATIVE_MISSING');
    expect(err.message).toContain(victim.delivered_path);
  }, { timeout: 120000 });

  // U3 removed the rule that staged files resolve under the media_path pool;
  // staged assets resolve under the delivery folder's assets/. This scan fails
  // if the old rule phrasing returns to any design-create-mockup file, while
  // media_path the input key and staged-bundle wording stay legitimate.
  test('AC9/criterion 7: no design-create-mockup file states photos resolve under media_path', () => {
    const skillDir = path.resolve(import.meta.dir, '../../skills/design-create-mockup');
    const removedRule = /resolves? under \s*`?media_path|under \s*`?media_path`?/i;
    const files: string[] = [];
    const collect = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const abs = path.join(dir, entry.name);
        if (entry.isDirectory()) collect(abs);
        else if (entry.isFile()) files.push(abs);
      }
    };
    collect(skillDir);
    const violations: string[] = [];
    for (const file of files) {
      const bytes = fs.readFileSync(file);
      if (bytes.includes(0)) continue; // skip binary fixtures
      const text = bytes.toString('utf8');
      if (removedRule.test(text)) violations.push(path.relative(skillDir, file));
    }
    expect(violations.sort()).toEqual([]);
    // Sanity: the input key itself must still be documented (we are not
    // asserting against media_path, only the removed resolve-under rule).
    expect(files.some((f) => fs.readFileSync(f).toString('utf8').includes('media_path'))).toBe(true);
  });
});

const writeRepoFile = (root: string, rel: string, bytes: Buffer | string): void => {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, bytes);
};

// Hand-written video-map + managed-tree bytes (plain Buffers; no ffmpeg
// encode needed). Two uses: 'bg-loop' background in the root subfolder,
// 'tour' content under clips/ with a companion .vtt and text_alternative.
// video-uses.json mirrors the map so the currency check reads it as fresh.
const seedVideoSpec = (): { root: string; map: VideoMap; vtt: Buffer } => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mockup-bundle-video-'));
  const vtt = Buffer.from('WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nHello\n');
  const bgSource = Buffer.from('bg source video bytes');
  const ctSource = Buffer.from('ct source video bytes');
  const bgOut = Buffer.from('bg managed mp4 bytes');
  const bgPoster = Buffer.from('bg managed poster bytes');
  const ctOut = Buffer.from('ct managed mp4 bytes');
  const ctPoster = Buffer.from('ct managed poster bytes');
  writeRepoFile(root, `${SOURCE_VIDEOS_REL}/bg-loop.mp4`, bgSource);
  writeRepoFile(root, `${SOURCE_VIDEOS_REL}/clips/tour.mp4`, ctSource);
  writeRepoFile(root, `${SOURCE_VIDEOS_REL}/clips/tour-en.vtt`, vtt);
  writeRepoFile(root, `${MANAGED_VIDEOS_REL}/bg-loop-aaaa0000.mp4`, bgOut);
  writeRepoFile(root, `${MANAGED_VIDEOS_REL}/bg-loop-aaaa0000.webp`, bgPoster);
  writeRepoFile(root, `${MANAGED_VIDEOS_REL}/clips/tour-bbbb1111.mp4`, ctOut);
  writeRepoFile(root, `${MANAGED_VIDEOS_REL}/clips/tour-bbbb1111.webp`, ctPoster);
  writeRepoFile(root, `${MANAGED_VIDEOS_REL}/clips/tour-bbbb1111-en.vtt`, vtt);
  writeRepoFile(root, VIDEO_USES_REL, JSON.stringify({
    uses: [
      { use_id: 'bg-loop', source_path: `${SOURCE_VIDEOS_REL}/bg-loop.mp4`, role: 'background', captions: [], text_alternative: '' },
      {
        use_id: 'tour',
        source_path: `${SOURCE_VIDEOS_REL}/clips/tour.mp4`,
        role: 'content',
        captions: [{ path: `${SOURCE_VIDEOS_REL}/clips/tour-en.vtt`, language: 'en', label: 'English' }],
        text_alternative: 'A narrated walkthrough of the workshop.'
      }
    ]
  }));
  const map: VideoMap = {
    revision: 'fixture-revision-0000',
    recipe_version: VIDEO_RECIPE_VERSION,
    uses: [
      {
        use_id: 'bg-loop', role: 'background',
        source_path: `${SOURCE_VIDEOS_REL}/bg-loop.mp4`, source_hash: sha256Hex(bgSource),
        audio_tracks: 0,
        output_path: `${MANAGED_VIDEOS_REL}/bg-loop-aaaa0000.mp4`, output_hash: sha256Hex(bgOut), bytes: bgOut.length,
        poster: `${MANAGED_VIDEOS_REL}/bg-loop-aaaa0000.webp`,
        captions: [],
        text_alternative: '',
        quality_judgment: { verdict: 'acceptable', reasons: [] }
      },
      {
        use_id: 'tour', role: 'content',
        source_path: `${SOURCE_VIDEOS_REL}/clips/tour.mp4`, source_hash: sha256Hex(ctSource),
        audio_tracks: 0,
        output_path: `${MANAGED_VIDEOS_REL}/clips/tour-bbbb1111.mp4`, output_hash: sha256Hex(ctOut), bytes: ctOut.length,
        poster: `${MANAGED_VIDEOS_REL}/clips/tour-bbbb1111.webp`,
        captions: [{ path: `${MANAGED_VIDEOS_REL}/clips/tour-bbbb1111-en.vtt`, hash: sha256Hex(vtt), language: 'en', label: 'English' }],
        text_alternative: 'A narrated walkthrough of the workshop.',
        quality_judgment: { verdict: 'acceptable', reasons: [] }
      }
    ],
    holds: []
  };
  writeRepoFile(root, VIDEO_MAP_REL, JSON.stringify(map, null, 2) + '\n');
  return { root, map, vtt };
};

describe('mockup bundle video groups', () => {
  test('video AC1-AC3: every map use stages under assets/videos with provenance video_groups and file kinds', async () => {
    const { root, map, vtt } = seedVideoSpec();
    const out = path.join(root, 'bundle');
    await stageMockupBundle(root, out);
    const prov = readProvenance(out);
    expect(prov.video_groups).toHaveLength(2);
    const groups = new Map(prov.video_groups.map((g) => [g.use_id, g]));

    const bg = groups.get('bg-loop')!;
    expect(bg.role).toBe('background');
    expect(bg.video.delivered_path).toBe('assets/videos/bg-loop-aaaa0000.mp4');
    expect(bg.video.source_path).toBe(`${SOURCE_VIDEOS_REL}/bg-loop.mp4`);
    expect(bg.poster.delivered_path).toBe('assets/videos/bg-loop-aaaa0000.webp');
    expect(bg.captions).toEqual([]);
    expect(bg.text_alternative).toBeUndefined();

    const tour = groups.get('tour')!;
    expect(tour.role).toBe('content');
    // Managed-tree subfolder shape preserved below assets/videos/.
    expect(tour.video.delivered_path).toBe('assets/videos/clips/tour-bbbb1111.mp4');
    expect(tour.video.source_path).toBe(`${SOURCE_VIDEOS_REL}/clips/tour.mp4`);
    expect(tour.poster.delivered_path).toBe('assets/videos/clips/tour-bbbb1111.webp');
    expect(tour.captions).toHaveLength(1);
    expect(tour.captions[0].delivered_path).toBe('assets/videos/clips/tour-bbbb1111-en.vtt');
    expect(tour.captions[0].srclang).toBe('en');
    expect(tour.captions[0].label).toBe('English');
    expect(tour.text_alternative).toBe('A narrated walkthrough of the workshop.');

    const files = new Map(prov.files.map((f) => [f.delivered_path, f]));
    const members: [string, string, string][] = [
      [bg.video.delivered_path, 'video', bg.video.hash],
      [bg.poster.delivered_path, 'video-poster', bg.poster.hash],
      [tour.video.delivered_path, 'video', tour.video.hash],
      [tour.poster.delivered_path, 'video-poster', tour.poster.hash],
      [tour.captions[0].delivered_path, 'video-caption', tour.captions[0].hash]
    ];
    for (const [delivered, kind, groupHash] of members) {
      const entry = files.get(delivered);
      expect(entry, delivered + ' covered by files[]').toBeDefined();
      expect(entry!.kind).toBe(kind);
      // Member hash is the staged-bytes sha256, equal to derivative_hash.
      expect(entry!.derivative_hash).toBe(groupHash);
      expect(sha256Hex(fs.readFileSync(path.join(out, delivered)))).toBe(groupHash);
    }
    // Staged bytes equal the managed-pool bytes they were copied from.
    expect(fs.readFileSync(path.join(out, tour.captions[0].delivered_path)).equals(vtt)).toBe(true);
    // Use source hashes recorded from live source bytes.
    expect(map.uses[0].source_hash).toBe(sha256Hex(fs.readFileSync(path.join(root, map.uses[0].source_path))));
  }, { timeout: 120000 });

  test('video AC4: the adapter returns video_groups byte-verified; one flipped member byte raises MOCKUP_BUNDLE_DERIVATIVE_MISSING', async () => {
    const { root } = seedVideoSpec();
    const out = path.join(root, 'bundle');
    await stageMockupBundle(root, out);
    const resolved = resolveReviewedBundle(out);
    expect(resolved.video_groups).toHaveLength(2);
    const tour = resolved.video_groups.find((g) => g.use_id === 'tour')!;
    const videoFile = resolved.files.find((f) => f.delivered_path === tour.video.delivered_path)!;
    expect(sha256Hex(videoFile.bytes)).toBe(tour.video.hash);
    const captionFile = resolved.files.find((f) => f.delivered_path === tour.captions[0].delivered_path)!;
    expect(sha256Hex(captionFile.bytes)).toBe(tour.captions[0].hash);

    const victim = tour.video.delivered_path;
    const abs = path.join(out, victim);
    const bytes = fs.readFileSync(abs);
    bytes[0] = bytes[0] ^ 0xff;
    fs.writeFileSync(abs, bytes);
    const err = thrown(() => resolveReviewedBundle(out));
    expect(err.message).toContain('MOCKUP_BUNDLE_DERIVATIVE_MISSING');
    expect(err.message).toContain(victim);
  }, { timeout: 120000 });

  test('video AC5/AC7: a stale map triggers the optimizer rerun; held uses stage nothing and optimizer failure propagates', async () => {
    const { root, map } = seedVideoSpec();
    // Stale trigger: mutate one output_hash.
    const stale = JSON.parse(JSON.stringify(map)) as VideoMap;
    stale.uses[0] = { ...stale.uses[0], output_hash: '0'.repeat(64) };
    writeRepoFile(root, VIDEO_MAP_REL, JSON.stringify(stale));

    // The fixture MP4s are not real video: the rerun cannot declare either
    // use, so both land in holds[] and the republished map is current.
    // Staging then succeeds with zero groups and zero staged video bytes.
    const out = path.join(root, 'bundle');
    await stageMockupBundle(root, out);
    const prov = readProvenance(out);
    expect(prov.video_groups).toEqual([]);
    expect(prov.files).toEqual([]);
    expect(fs.existsSync(path.join(out, 'assets', 'videos'))).toBe(false);
    const rewritten = JSON.parse(fs.readFileSync(path.join(root, VIDEO_MAP_REL), 'utf8')) as VideoMap;
    expect(rewritten.revision).not.toBe(map.revision); // proves the rerun happened
    expect(rewritten.uses).toEqual([]);
    expect(rewritten.holds.map((h) => h.use_id).sort()).toEqual(['bg-loop', 'tour']);

    // An optimizer rerun that fails propagates: block the publish path
    // (.video-map.json.new as a directory) so the optimizer exits non-zero.
    const failed = seedVideoSpec();
    const staleAgain = JSON.parse(JSON.stringify(failed.map)) as VideoMap;
    staleAgain.uses[0] = { ...staleAgain.uses[0], output_hash: '0'.repeat(64) };
    writeRepoFile(failed.root, VIDEO_MAP_REL, JSON.stringify(staleAgain));
    fs.mkdirSync(path.join(failed.root, '.spec/shared/business/media/web/.video-map.json.new'));
    await expect(stageMockupBundle(failed.root, path.join(failed.root, 'out'))).rejects.toThrow(/video intake optimizer failed/);
  }, { timeout: 120000 });

  test('video AC6: absent video-map.json stages video_groups: [] and never runs the video optimizer', async () => {
    const { root } = await seedSpec();
    expect(fs.existsSync(path.join(root, VIDEO_MAP_REL))).toBe(false);
    const out = path.join(root, 'bundle');
    await stageMockupBundle(root, out);
    const prov = readProvenance(out);
    expect(prov.video_groups).toEqual([]);
    // No optimizer side effects: map and managed tree stay absent.
    expect(fs.existsSync(path.join(root, VIDEO_MAP_REL))).toBe(false);
    expect(fs.existsSync(path.join(root, MANAGED_VIDEOS_REL))).toBe(false);
    expect(resolveReviewedBundle(out).video_groups).toEqual([]);
  }, { timeout: 120000 });
});


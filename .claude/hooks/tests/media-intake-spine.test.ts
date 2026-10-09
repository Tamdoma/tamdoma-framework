/**
 * Media chain spine test (photo-intake-optimizer brief C9).
 *
 * First stage-owning leaf for the 6-stage media chain spine from the
 * photo-intake-optimizer design.md "Media chain spine". Spine command:
 * `bun run hooks:selftest`. Each later stage-owning leaf adds its stage and
 * deletes the stand-in its stage replaces.
 *
 *   | Stage | Owner leaf | Runs as |
 *   |---|---|---|
 *   | 1. Photo intake: supplied originals to the managed pool and its map | photo-intake-optimizer | real |
 *   | 2. Video intake: role per use, project-local ffmpeg encode, map entry, listening-review record | video-intake-optimizer | real ffmpeg. The quality judgment replays a recorded real run. |
 *   | 3. Assignment: composition slot audit, then slot checker and assignment manifest | image-slot-assignment | Compose and audit replay recorded real runs. The slot checker and manifest run real. |
 *   | 4. Mockup bundle: builder and assembler, then delivery folders and the build adapter | mockup-asset-bundle | Builder and assembler replay a recorded real walk. Prep staging, provenance map, bundle and adapter run real. |
 *   | 5. Video group: builder output for video uses, then the typed video group through staging and the adapter | mockup-video-delivery | Builder replays a recorded real run. The extension of staging and the adapter runs real. |
 *   | 6. Site publisher: assignment manifest and pool to `public/`, then a fixture Astro build that consumes the URLs | site-media-publisher | real |
 *
 * Stage 1 runs real here (photo-intake-optimizer); stages 2-6 are labelled
 * hand-written stand-ins until each owner leaf lands and replaces its own.
 */
import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';
import {
  MANAGED_PHOTOS_REL,
  PHOTO_MAP_REL,
  RECIPE_VERSION,
  SOURCE_PHOTOS_REL,
  runPhotoIntake,
  type PhotoMap
} from '../../skills/_shared/scripts/photo-intake-optimizer';

const FIXTURE_DIR = path.resolve(import.meta.dir, 'fixtures', 'media-intake');

const STANDINS: { file: string; owner: string }[] = [
  { file: 'stage-2-video-intake.standin.json', owner: 'video-intake-optimizer' },
  { file: 'stage-3-assignment.standin.json', owner: 'image-slot-assignment' },
  { file: 'stage-4-mockup-bundle.standin.json', owner: 'mockup-asset-bundle' },
  { file: 'stage-5-video-group.standin.json', owner: 'mockup-video-delivery' },
  { file: 'stage-6-site-publisher.standin.json', owner: 'site-media-publisher' }
];

describe('media intake spine', () => {
  test('C9 stage 1: photo intake runs real and produces the managed pool and map', async () => {
    const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'media-spine-'));
    const hero = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: { r: 10, g: 20, b: 30 } } })
      .jpeg().toBuffer();
    const team = await sharp({ create: { width: 100, height: 100, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 0.5 } } })
      .png().toBuffer();
    for (const [rel, bytes] of [['hero/home.jpg', hero], ['team/lead.png', team]] as [string, Buffer][]) {
      const abs = path.join(specRoot, SOURCE_PHOTOS_REL, rel);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, bytes);
    }
    const result = await runPhotoIntake(specRoot);
    expect(result.converted).toBe(2);
    const map = JSON.parse(fs.readFileSync(path.join(specRoot, PHOTO_MAP_REL), 'utf8')) as PhotoMap;
    expect(map.recipe_version).toBe(RECIPE_VERSION);
    expect(map.entries).toHaveLength(2);
    for (const entry of map.entries) {
      const outBytes = fs.readFileSync(path.join(specRoot, entry.output_path));
      expect(createHash('sha256').update(outBytes).digest('hex')).toBe(entry.output_hash);
      expect(entry.output_path.startsWith(MANAGED_PHOTOS_REL + '/')).toBe(true);
      expect((await sharp(path.join(specRoot, entry.output_path)).metadata()).format).toBe('webp');
    }
    expect(map.entries.find((e) => e.source_path.endsWith('hero/home.jpg'))!.width).toBe(1920);
  }, { timeout: 120000 });

  test('C9 stages 2-6: labelled hand-written stand-ins await their owners', () => {
    for (const { file, owner } of STANDINS) {
      const abs = path.join(FIXTURE_DIR, file);
      expect(fs.existsSync(abs), `${file} committed`).toBe(true);
      const standin = JSON.parse(fs.readFileSync(abs, 'utf8')) as Record<string, unknown>;
      expect(standin['standin'], `${file} labelled`).toBe('hand-written');
      expect(standin['owner'], `${file} owned`).toBe(owner);
    }
  });
});

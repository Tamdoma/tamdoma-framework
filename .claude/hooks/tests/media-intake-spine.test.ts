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
 * Stages 1-2 run real here (photo-intake-optimizer, video-intake-optimizer);
 * stages 3-6 are labelled hand-written stand-ins until each owner leaf lands
 * and replaces its own.
 */
import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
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
import {
  MANAGED_VIDEOS_REL,
  SOURCE_VIDEOS_REL,
  VIDEO_MAP_REL,
  VIDEO_USES_REL,
  runVideoIntake,
  type ProbeInfo,
  type QualityJudgment,
  type VideoMap
} from '../../skills/_shared/scripts/video-intake-optimizer';

const FIXTURE_DIR = path.resolve(import.meta.dir, 'fixtures', 'media-intake');

const require_ = createRequire(import.meta.url);
const FFMPEG = require_('ffmpeg-static') as string;
const FFPROBE = (require_('ffprobe-static') as { path: string }).path;

/** The review hold reason carries the produced revisions; a bound review is
 * written against them for pass two, mirroring the real review cycle. */
const REVIEW_RE = /video revision ([0-9a-f]{64}), caption revision (\S+)\)/;

const STANDINS: { file: string; owner: string }[] = [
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

  test('U5 stage 2: video intake runs a real ffmpeg encode and publishes the map entry', async () => {
    const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'media-spine-'));
    const genDir = fs.mkdtempSync(path.join(os.tmpdir(), 'media-spine-gen-'));
    const clipAbs = path.join(genDir, 'clip.mp4');
    const gen = spawnSync(FFMPEG, [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-f', 'lavfi', '-i', 'testsrc2=size=320x240:rate=30:duration=1',
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', clipAbs
    ], { encoding: 'utf8' });
    expect(gen.status, gen.stderr).toBe(0);
    const clipBytes = fs.readFileSync(clipAbs);
    fs.rmSync(genDir, { recursive: true, force: true });

    const srcRel = SOURCE_VIDEOS_REL + '/clip.mp4';
    const srcAbs = path.join(specRoot, srcRel);
    fs.mkdirSync(path.dirname(srcAbs), { recursive: true });
    fs.writeFileSync(srcAbs, clipBytes);
    const use: Record<string, unknown> = {
      use_id: 'clip', source_path: srcRel, role: 'uncertain', captions: [], text_alternative: 'Clip'
    };
    const usesAbs = path.join(specRoot, VIDEO_USES_REL);
    const writeUses = (decl: Record<string, unknown>): void => {
      fs.mkdirSync(path.dirname(usesAbs), { recursive: true });
      fs.writeFileSync(usesAbs, JSON.stringify(decl));
    };
    const recordingPath: string = path.resolve(import.meta.dir, 'fixtures/video-intake/recordings/quality-acceptable/verdict.json');
    const recordedJudgment: QualityJudgment = JSON.parse(fs.readFileSync(recordingPath, 'utf8')) as QualityJudgment;
    const judge = (): QualityJudgment => ({ ...recordedJudgment, recording: recordingPath });

    // Pass one holds for the missing listening review; its reason carries the
    // produced revisions, which a bound review is written against for pass two.
    writeUses({ uses: [use] });
    const first = (await runVideoIntake(specRoot, { judge })).map;
    expect(first.uses).toHaveLength(0);
    const m = REVIEW_RE.exec(first.holds.find((h) => h.use_id === 'clip')!.reason)!;
    writeUses({
      uses: [{
        ...use,
        listening_review: {
          reviewer: 'op', audio_track: '0:a:0', video_revision: m[1], caption_revision: m[2],
          speech_or_meaningful_sound: true, captions_cover_whole_track: true, date: '2026-10-09'
        }
      }]
    });
    const bound = await runVideoIntake(specRoot, { judge });
    expect(bound.produced).toBe(1);
    expect(bound.held).toBe(0);
    const map = JSON.parse(fs.readFileSync(path.join(specRoot, VIDEO_MAP_REL), 'utf8')) as VideoMap;
    expect(map.uses).toHaveLength(1);
    const entry = map.uses[0];
    expect(entry.use_id).toBe('clip');
    expect(entry.role).toBe('uncertain');
    expect(entry.source_path).toBe(srcRel);
    expect(entry.source_hash).toBe(createHash('sha256').update(clipBytes).digest('hex'));
    expect(entry.output_path.startsWith(MANAGED_VIDEOS_REL + '/')).toBe(true);
    expect(entry.audio_tracks).toBe(1);
    expect(entry.bytes).toBeGreaterThan(0);
    expect(entry.captions).toEqual([]);
    expect(entry.text_alternative).toBe('Clip');
    expect(entry.quality_judgment.verdict).toBe('acceptable');
    expect(entry.quality_judgment.reasons).toEqual(recordedJudgment.reasons);
    const outBytes = fs.readFileSync(path.join(specRoot, entry.output_path));
    expect(createHash('sha256').update(outBytes).digest('hex')).toBe(entry.output_hash);
    expect(fs.existsSync(path.join(specRoot, entry.poster))).toBe(true);

    const outProbe = JSON.parse(spawnSync(FFPROBE, [
      '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path.join(specRoot, entry.output_path)
    ], { encoding: 'utf8' }).stdout) as ProbeInfo & { format?: { format_name?: string } };
    expect(outProbe.format?.format_name).toContain('mp4');
    const outVideo = (outProbe.streams ?? []).find((s) => s.codec_type === 'video')!;
    expect(outVideo.codec_name).toBe('h264');
    expect(outVideo.pix_fmt).toBe('yuv420p');
    expect((outProbe.streams ?? []).filter((s) => s.codec_type === 'audio')).toHaveLength(1);

    const degradedRecording: string = path.resolve(import.meta.dir, 'fixtures/video-intake/recordings/quality-degraded/verdict.json');
    const degraded: QualityJudgment = JSON.parse(fs.readFileSync(degradedRecording, 'utf8')) as QualityJudgment;
    const rejected = await runVideoIntake(specRoot, { judge: (): QualityJudgment => ({ ...degraded, recording: degradedRecording }) });
    expect(rejected.produced).toBe(0);
    expect(rejected.map.holds[0].reason).toContain(degraded.verdict);
  }, { timeout: 120000 });

  test('C9 stages 3-6: labelled hand-written stand-ins await their owners', () => {
    for (const { file, owner } of STANDINS) {
      const abs = path.join(FIXTURE_DIR, file);
      expect(fs.existsSync(abs), `${file} committed`).toBe(true);
      const standin = JSON.parse(fs.readFileSync(abs, 'utf8')) as Record<string, unknown>;
      expect(standin['standin'], `${file} labelled`).toBe('hand-written');
      expect(standin['owner'], `${file} owned`).toBe(owner);
    }
  });
});

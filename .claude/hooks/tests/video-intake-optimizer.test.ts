/**
 * Video intake optimizer tests (U1: C1-C9 mechanics).
 *
 * Fixtures are generated in-test with the project-local ffmpeg-static binary
 * (lavfi testsrc2/sine, hevc for the 4K source, qtrle argb for alpha, amerge
 * for 6-channel audio, mov_text subtitles). Output assertions go through an
 * independent ffprobe-static call, not the optimizer's own parse. Each test
 * uses its own mkdtemp spec root, so no repo-root cache state is involved.
 */
import { describe, expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as os from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';
import {
  MANAGED_VIDEOS_REL,
  SOURCE_VIDEOS_REL,
  VIDEO_MAP_REL,
  VIDEO_USES_REL,
  VIDEO_JUDGMENTS_REL,
  classifyProbe,
  runVideoIntake,
  type ProbeInfo,
  type ProbeStream,
  type QualityJudgment,
  type VideoMap
} from '../../skills/_shared/scripts/video-intake-optimizer';
import { MANAGED_PHOTOS_REL, PHOTO_MAP_REL, runPhotoIntake } from '../../skills/_shared/scripts/photo-intake-optimizer';

const require_ = createRequire(import.meta.url);
const FFMPEG = require_('ffmpeg-static') as string;
const FFPROBE = (require_('ffprobe-static') as { path: string }).path;
const OPTIMIZER_SRC = path.resolve(import.meta.dir, '../../skills/_shared/scripts/video-intake-optimizer.ts');
const NODE_MODULES = path.resolve(import.meta.dir, '../../../node_modules');
const FIXTURES = path.resolve(import.meta.dir, 'fixtures/video-intake-optimizer');
const fixtureBytes = (name: string): Buffer => fs.readFileSync(path.join(FIXTURES, name));

const sha256Hex = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');

const makeSpecRoot = (): string => fs.mkdtempSync(path.join(os.tmpdir(), 'video-intake-'));

const writeSource = (specRoot: string, rel: string, bytes: Buffer): string => {
  const abs = path.join(specRoot, SOURCE_VIDEOS_REL, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, bytes);
  return abs;
};

const writeUses = (specRoot: string, uses: unknown[]): void => {
  const abs = path.join(specRoot, VIDEO_USES_REL);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify({ uses }, null, 2));
};

const readMap = (specRoot: string): VideoMap =>
  JSON.parse(fs.readFileSync(path.join(specRoot, VIDEO_MAP_REL), 'utf8')) as VideoMap;

const walkFiles = (dir: string): string[] => {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  const walk = (d: string): void => {
    for (const name of fs.readdirSync(d)) {
      const abs = path.join(d, name);
      if (fs.statSync(abs).isDirectory()) walk(abs);
      else out.push(path.relative(dir, abs).split(path.sep).join('/'));
    }
  };
  walk(dir);
  return out.sort();
};

const ffprobe = (abs: string): ProbeInfo =>
  JSON.parse(
    spawnSync(FFPROBE, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', abs], { encoding: 'utf8' }).stdout
  ) as ProbeInfo;

const streamsOf = (probe: ProbeInfo): ProbeStream[] => probe.streams ?? [];

const ffmpeg = (args: string[]): void => {
  const proc = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' });
  if (proc.status !== 0) throw new Error('fixture ffmpeg failed: ' + proc.stderr.slice(0, 400));
};

const lavfi = (src: string): string[] => ['-f', 'lavfi', '-i', src];

const tmpOut = (ext: string): string =>
  path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'viogen-')), 'out' + ext);

const genH264Aac = (fps: number, duration = 1): Buffer => {
  const tmp = tmpOut('.mp4');
  ffmpeg([
    ...lavfi('testsrc2=size=320x240:rate=' + fps + ':duration=' + duration),
    ...lavfi('sine=frequency=440:duration=' + duration),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', tmp
  ]);
  const bytes = fs.readFileSync(tmp);
  fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  return bytes;
};

const genSilentH264 = (fps: number, duration = 1): Buffer => {
  const tmp = tmpOut('.mp4');
  ffmpeg([
    ...lavfi('testsrc2=size=320x240:rate=' + fps + ':duration=' + duration),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-an', tmp
  ]);
  const bytes = fs.readFileSync(tmp);
  fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  return bytes;
};

const genHevc4k = (): Buffer => {
  const tmp = tmpOut('.mp4');
  ffmpeg([
    ...lavfi('testsrc2=size=3840x2160:rate=60:duration=0.5'),
    ...lavfi('sine=frequency=440:duration=0.5'),
    '-c:v', 'libx265', '-tag:v', 'hvc1', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', tmp
  ]);
  const bytes = fs.readFileSync(tmp);
  fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  return bytes;
};

const genHdr = (): Buffer => {
  const tmp = tmpOut('.mp4');
  ffmpeg([
    ...lavfi('testsrc2=size=160x120:rate=30:duration=0.5'),
    '-c:v', 'libx265', '-tag:v', 'hvc1', '-pix_fmt', 'yuv420p10le',
    '-color_trc', 'smpte2084', '-color_primaries', 'bt2020', '-colorspace', 'bt2020nc', tmp
  ]);
  const bytes = fs.readFileSync(tmp);
  fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  return bytes;
};

const gen10Bit = (): Buffer => {
  const tmp = tmpOut('.mp4');
  ffmpeg([
    ...lavfi('testsrc2=size=160x120:rate=30:duration=0.5'),
    '-c:v', 'libx265', '-tag:v', 'hvc1', '-pix_fmt', 'yuv420p10le', tmp
  ]);
  const bytes = fs.readFileSync(tmp);
  fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  return bytes;
};

const genAlpha = (): Buffer => {
  const tmp = tmpOut('.mov');
  ffmpeg([
    ...lavfi('testsrc2=size=160x120:rate=30:duration=0.5,format=yuva420p'),
    '-c:v', 'qtrle', '-pix_fmt', 'argb', tmp
  ]);
  const bytes = fs.readFileSync(tmp);
  fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  return bytes;
};

const gen6ch = (): Buffer => {
  const tmp = tmpOut('.mp4');
  ffmpeg([
    ...lavfi('testsrc2=size=160x120:rate=30:duration=0.5'),
    ...lavfi('sine=frequency=440:duration=0.5'),
    ...lavfi('sine=frequency=450:duration=0.5'),
    ...lavfi('sine=frequency=460:duration=0.5'),
    ...lavfi('sine=frequency=470:duration=0.5'),
    ...lavfi('sine=frequency=480:duration=0.5'),
    ...lavfi('sine=frequency=490:duration=0.5'),
    '-filter_complex', '[1:a][2:a][3:a][4:a][5:a][6:a]amerge=inputs=6,channelmap=channel_layout=5.1[a]',
    '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-c:a', 'aac', '-shortest', tmp
  ]);
  const bytes = fs.readFileSync(tmp);
  fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  return bytes;
};

const genSubtitled = (srtBytes: Buffer): Buffer => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gen-sub-'));
  const srt = path.join(dir, 'cap.srt');
  const tmp = path.join(dir, 'out.mp4');
  fs.writeFileSync(srt, srtBytes);
  ffmpeg([
    ...lavfi('testsrc2=size=160x120:rate=30:duration=1'),
    '-i', srt, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:s', 'mov_text',
    '-metadata:s:s:0', 'language=eng', tmp
  ]);
  const bytes = fs.readFileSync(tmp);
  fs.rmSync(dir, { recursive: true, force: true });
  return bytes;
};

const okJudge = (): QualityJudgment => ({ verdict: 'acceptable', reasons: ['fixture pass'], recording: 'test-recording' });

const REVIEW_RE = /video revision ([0-9a-f]{64}), caption revision (\S+)\)/;
const REVIEW_REMEDY = 'record a listening review naming reviewer, audio track, video revision and caption revision';

const reviewFor = (videoRev: string, capRev: string): Record<string, unknown> => ({
  reviewer: 'op', audio_track: '0:a:0', video_revision: videoRev, caption_revision: capRev,
  speech_or_meaningful_sound: true, captions_cover_whole_track: true, date: '2026-10-09'
});

/** First pass holds for the missing review; the hold reason carries the
 * produced revisions used to write a bound review for pass two. */
const reviewBoundMap = async (specRoot: string, use: Record<string, unknown>): Promise<VideoMap> => {
  writeUses(specRoot, [use]);
  const first = (await runVideoIntake(specRoot, { judge: okJudge })).map;
  expect(first.uses).toHaveLength(0);
  const hold = first.holds.find((h) => h.remedy === REVIEW_REMEDY);
  expect(hold).toBeDefined();
  const m = REVIEW_RE.exec(hold!.reason);
  expect(m).not.toBeNull();
  writeUses(specRoot, [{ ...use, listening_review: reviewFor(m![1], m![2]) }]);
  return (await runVideoIntake(specRoot, { judge: okJudge })).map;
};

const fpsOf = (stream: ProbeStream): number => {
  const [n, d] = (stream.r_frame_rate ?? '0/1').split('/');
  return Number(n) / Number(d);
};

describe('video intake optimizer', () => {
  test('C1: 4K60 HEVC+AAC content becomes faststart 1920-wide H.264 with copied aac; 50fps background goes silent at 30fps', async () => {
    const specRoot = makeSpecRoot();
    const hevcBytes = genHevc4k();
    const bgBytes = genH264Aac(50);
    writeSource(specRoot, 'hero-4k.mp4', hevcBytes);
    writeSource(specRoot, 'bg/loop.mp4', bgBytes);
    const bgSrc = SOURCE_VIDEOS_REL + '/bg/loop.mp4';

    writeUses(specRoot, [
      { use_id: 'hero', source_path: SOURCE_VIDEOS_REL + '/hero-4k.mp4', role: 'content', captions: [], text_alternative: 'Hero reel' },
      { use_id: 'loop', source_path: bgSrc, role: 'background', captions: [], text_alternative: 'Ambient loop' }
    ]);
    const first = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    const firstHold = first.holds.find((h) => h.use_id === 'hero')!;
    const m = REVIEW_RE.exec(firstHold.reason)!;
    writeUses(specRoot, [
      { use_id: 'hero', source_path: SOURCE_VIDEOS_REL + '/hero-4k.mp4', role: 'content', captions: [], text_alternative: 'Hero reel', listening_review: reviewFor(m[1], m[2]) },
      { use_id: 'loop', source_path: bgSrc, role: 'background', captions: [], text_alternative: 'Ambient loop' }
    ]);
    const map = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    expect(map.recipe_version).toBe('1');
    expect(map.uses).toHaveLength(2);

    const hero = map.uses.find((u) => u.use_id === 'hero')!;
    const heroAbs = path.join(specRoot, hero.output_path);
    const heroProbe = ffprobe(heroAbs);
    const heroVideo = streamsOf(heroProbe).find((s) => s.codec_type === 'video')!;
    const heroAudio = streamsOf(heroProbe).find((s) => s.codec_type === 'audio');
    expect(heroVideo.codec_name).toBe('h264');
    expect(heroVideo.pix_fmt).toBe('yuv420p');
    expect(heroVideo.width).toBe(1920);
    expect(fpsOf(heroVideo)).toBeLessThanOrEqual(60);
    expect(heroAudio?.codec_name).toBe('aac');
    const raw = fs.readFileSync(heroAbs);
    expect(raw.indexOf('moov')).toBeLessThan(raw.indexOf('mdat'));
    for (const field of ['use_id', 'role', 'source_path', 'source_hash', 'audio_tracks', 'output_path', 'output_hash', 'bytes', 'poster', 'captions', 'text_alternative', 'quality_judgment'] as const) {
      expect(hero[field] !== undefined, field).toBe(true);
    }
    expect(hero.source_hash).toBe(sha256Hex(hevcBytes));
    expect(hero.output_hash).toBe(sha256Hex(raw));
    expect(hero.bytes).toBe(raw.length);
    expect(hero.audio_tracks).toBe(1);
    expect(hero.listening_review!.video_revision).toBe(hero.output_hash);

    const loop = map.uses.find((u) => u.use_id === 'loop')!;
    const loopProbe = ffprobe(path.join(specRoot, loop.output_path));
    const loopVideo = streamsOf(loopProbe).find((s) => s.codec_type === 'video')!;
    expect(fpsOf(loopVideo)).toBeLessThanOrEqual(30);
    expect(streamsOf(loopProbe).some((s) => s.codec_type === 'audio')).toBe(false);
    expect(loop.output_path.startsWith(MANAGED_VIDEOS_REL + '/bg/')).toBe(true);
    expect(fs.readFileSync(path.join(specRoot, SOURCE_VIDEOS_REL, 'hero-4k.mp4')).equals(hevcBytes)).toBe(true);
  }, { timeout: 300000 });

  test('C2: uncertain role keeps the audio track under the content recipe', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'talk.mp4', genH264Aac(25));
    const map = await reviewBoundMap(specRoot, {
      use_id: 'talk', source_path: SOURCE_VIDEOS_REL + '/talk.mp4', role: 'uncertain', captions: [], text_alternative: 'Talk'
    });
    expect(map.uses).toHaveLength(1);
    const entry = map.uses[0];
    const probe = ffprobe(path.join(specRoot, entry.output_path));
    const video = streamsOf(probe).find((s) => s.codec_type === 'video')!;
    expect(streamsOf(probe).some((s) => s.codec_type === 'audio' && s.codec_name === 'aac')).toBe(true);
    expect(fpsOf(video)).toBeLessThanOrEqual(60);
    expect(entry.listening_review?.video_revision).toBe(entry.output_hash);
  }, { timeout: 300000 });

  test('C3: a use with no poster gets a photo-recipe WebP; a declared poster resolves through photo-map.json', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'silent.mp4', genSilentH264(24));
    writeSource(specRoot, 'with-poster.mp4', genSilentH264(24));

    const photoAbs = path.join(specRoot, '.spec/shared/business/media/photos/posters/hero.png');
    fs.mkdirSync(path.dirname(photoAbs), { recursive: true });
    fs.writeFileSync(photoAbs, await sharp({ create: { width: 60, height: 40, channels: 3, background: { r: 1, g: 2, b: 3 } } }).png().toBuffer());
    await runPhotoIntake(specRoot);

    writeUses(specRoot, [
      { use_id: 'silent', source_path: SOURCE_VIDEOS_REL + '/silent.mp4', role: 'content', captions: [], text_alternative: 'Silent' },
      { use_id: 'withposter', source_path: SOURCE_VIDEOS_REL + '/with-poster.mp4', role: 'background', captions: [], text_alternative: 'Has poster', poster: 'hero.png' }
    ]);
    const map = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    const silent = map.uses.find((u) => u.use_id === 'silent')!;
    const meta = await sharp(path.join(specRoot, silent.poster)).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.width).toBeLessThanOrEqual(1920);
    expect(silent.poster.startsWith(MANAGED_VIDEOS_REL + '/')).toBe(true);
    const declared = map.uses.find((u) => u.use_id === 'withposter')!;
    expect(declared.poster.startsWith(MANAGED_PHOTOS_REL + '/')).toBe(true);
    const photoMap = JSON.parse(fs.readFileSync(path.join(specRoot, PHOTO_MAP_REL), 'utf8')) as { entries: { output_path: string }[] };
    expect(photoMap.entries[0].output_path).toBe(declared.poster);
  }, { timeout: 300000 });

  test('C4: embedded mov_text converts to a matching companion .vtt; image subtitles hold via classifyProbe', async () => {
    const specRoot = makeSpecRoot();
    const srt = Buffer.from('1\n00:00:00,000 --> 00:00:00,400\nhello world\n\n2\n00:00:00,500 --> 00:00:00,900\nsecond cue\n');
    writeSource(specRoot, 'subbed.mp4', genSubtitled(srt));
    writeUses(specRoot, [{
      use_id: 'subbed', source_path: SOURCE_VIDEOS_REL + '/subbed.mp4', role: 'content',
      captions: [{ path: '', language: 'eng', label: 'English' }], text_alternative: 'Subtitled'
    }]);
    const map = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    const entry = map.uses.find((u) => u.use_id === 'subbed');
    expect(entry).toBeDefined();
    expect(entry!.captions).toHaveLength(1);
    const cap = entry!.captions[0];
    expect(cap.language).toBe('eng');
    expect(cap.label).toBe('English');
    const vttText = fs.readFileSync(path.join(specRoot, cap.path), 'utf8');
    const cueLines = vttText.split('\n').filter((l) => l.includes('-->'));
    expect(cueLines).toHaveLength(2);
    const ends = cueLines.map((l) => {
      const t = l.split('-->')[1].trim().split(/\s+/)[0];
      const parts = t.split(':');
      const secs = Number(parts[parts.length - 1]);
      const mins = Number(parts[parts.length - 2]);
      const hrs = parts.length === 3 ? Number(parts[0]) : 0;
      return hrs * 3600 + mins * 60 + secs;
    });
    expect(ends).toEqual([0.4, 0.9]);
    expect(cap.hash).toBe(sha256Hex(Buffer.from(vttText, 'utf8')));
    // Image subtitle codec: classifyProbe stub (lavfi cannot author PGS).
    const stub: ProbeInfo = { streams: [
      { codec_type: 'video', codec_name: 'h264', pix_fmt: 'yuv420p', width: 320, r_frame_rate: '30/1' },
      { codec_type: 'subtitle', codec_name: 'hdmv_pgs_subtitle' }
    ] };
    const cls = classifyProbe(stub);
    expect(cls.hold).not.toBeNull();
    expect(cls.hold!.remedy).toContain('companion WebVTT');
  }, { timeout: 300000 });

  test('C5: HDR, high bit depth, alpha and 6-channel audio hold with remedies and no output; oversized output holds without re-encoding', async () => {
    const specRoot = makeSpecRoot();
    const cases: [string, string, Buffer, RegExp][] = [
      ['hdr', 'hdr.mp4', genHdr(), /HDR/],
      ['deep10', 'deep10.mp4', gen10Bit(), /bit depth/],
      ['alpha', 'alpha.mov', genAlpha(), /alpha/i],
      ['sixch', 'sixch.mp4', gen6ch(), /audio|layout|channel/i]
    ];
    for (const [id, rel, bytes] of cases) writeSource(specRoot, id + '-' + rel, bytes);
    writeSource(specRoot, 'small.mp4', genSilentH264(24));
    writeUses(specRoot, [
      ...cases.map(([id, rel]) => ({ use_id: id, source_path: SOURCE_VIDEOS_REL + '/' + id + '-' + rel, role: 'content', captions: [], text_alternative: id })),
      { use_id: 'big', source_path: SOURCE_VIDEOS_REL + '/small.mp4', role: 'background', captions: [], text_alternative: 'big' }
    ]);
    const map = (await runVideoIntake(specRoot, { judge: okJudge, maxFileBytes: 1 })).map;
    expect(map.uses).toHaveLength(0);
    for (const [id, , , pattern] of cases) {
      const h = map.holds.find((x) => x.use_id === id);
      expect(h, id).toBeDefined();
      expect(h!.reason).toMatch(pattern);
      expect(h!.remedy.length).toBeGreaterThan(0);
    }
    const big = map.holds.find((x) => x.use_id === 'big')!;
    expect(big.reason).toContain('bytes');
    expect(big.remedy).toContain('never re-encoded');
    expect(walkFiles(path.join(specRoot, MANAGED_VIDEOS_REL))).toEqual([]);
  }, { timeout: 300000 });

  test('A-F1: 16-bit RGB and RGBA video exports hold before conversion', async () => {
    const specRoot: string = makeSpecRoot();
    const formats: string[] = ['rgb48be', 'rgba64be'];
    try {
      for (const format of formats) {
        const tmp: string = tmpOut('.mov');
        try {
          ffmpeg([...lavfi('testsrc2=size=160x120:rate=24:duration=0.2'), '-c:v', 'png', '-pix_fmt', format, tmp]);
          expect(streamsOf(ffprobe(tmp))[0].pix_fmt).toBe(format);
          writeSource(specRoot, format + '.mov', fs.readFileSync(tmp));
        } finally {
          fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
        }
      }
      writeUses(specRoot, formats.map((format: string) => ({ use_id: format, source_path: SOURCE_VIDEOS_REL + '/' + format + '.mov', role: 'content', captions: [], text_alternative: format })));
      const map: VideoMap = (await runVideoIntake(specRoot, { judge: okJudge })).map;
      expect(map.uses).toHaveLength(0);
      expect(map.holds).toHaveLength(2);
      expect(map.holds.every((hold) => /bit depth|alpha/.test(hold.reason))).toBe(true);
      expect(walkFiles(path.join(specRoot, MANAGED_VIDEOS_REL))).toEqual([]);
    } finally {
      fs.rmSync(specRoot, { recursive: true, force: true });
    }
  }, { timeout: 300000 });

  test('C6: bound review is copied; stale or missing review holds with the named remedy', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'reviewed.mp4', genH264Aac(25));
    const src = SOURCE_VIDEOS_REL + '/reviewed.mp4';
    const use = { use_id: 'rev', source_path: src, role: 'content', captions: [], text_alternative: 'Reviewed' };

    writeUses(specRoot, [use]);
    const missing = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    expect(missing.uses).toHaveLength(0);
    const missingHold = missing.holds.find((h) => h.use_id === 'rev')!;
    expect(missingHold.remedy).toBe(REVIEW_REMEDY);
    const m = REVIEW_RE.exec(missingHold.reason)!;

    writeUses(specRoot, [{ ...use, listening_review: { ...reviewFor('deadbeef'.repeat(8), m[2]) } }]);
    const stale = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    expect(stale.uses).toHaveLength(0);
    expect(stale.holds.find((h) => h.use_id === 'rev')!.remedy).toBe(REVIEW_REMEDY);

    writeUses(specRoot, [{ ...use, listening_review: reviewFor(m[1], m[2]) }]);
    const bound = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    expect(bound.uses).toHaveLength(1);
    expect(bound.uses[0].listening_review?.video_revision).toBe(bound.uses[0].output_hash);
    expect(bound.uses[0].listening_review?.caption_revision).toBe('none');
  }, { timeout: 300000 });

  test('B-F1: incomplete, unknown or unnamed listening assessments remain held', async () => {
    const specRoot: string = makeSpecRoot();
    try {
      writeSource(specRoot, 'speech.mp4', genH264Aac(25));
      writeSource(specRoot, 'partial.vtt', Buffer.from('WEBVTT\n\n00:00.000 --> 00:00.200\nPartial speech\n'));
      const use = { use_id: 'speech', source_path: SOURCE_VIDEOS_REL + '/speech.mp4', role: 'content', captions: [{ path: SOURCE_VIDEOS_REL + '/partial.vtt', language: 'en', label: 'English' }], text_alternative: 'Speech' };
      writeUses(specRoot, [use]);
      const first: VideoMap = (await runVideoIntake(specRoot, { judge: okJudge })).map;
      const revisions: RegExpExecArray = REVIEW_RE.exec(first.holds[0].reason)!;
      const review: Record<string, unknown> = reviewFor(revisions[1], revisions[2]);
      const invalidReviews: Record<string, unknown>[] = [
        { ...review, captions_cover_whole_track: false },
        { ...review, speech_or_meaningful_sound: 'unknown' },
        { ...review, captions_cover_whole_track: 'unknown' },
        { ...review, reviewer: '' },
        { ...review, audio_track: '0:a:9' },
        { video_revision: revisions[1], caption_revision: revisions[2] }
      ];
      for (const listening_review of invalidReviews) {
        writeUses(specRoot, [{ ...use, listening_review }]);
        const result: VideoMap = (await runVideoIntake(specRoot, { judge: okJudge })).map;
        expect(result.uses).toHaveLength(0);
        expect(result.holds[0].remedy).toBe(REVIEW_REMEDY);
      }
      writeUses(specRoot, [{ ...use, listening_review: { ...review, speech_or_meaningful_sound: false, captions_cover_whole_track: false } }]);
      expect((await runVideoIntake(specRoot, { judge: okJudge })).produced).toBe(1);
    } finally {
      fs.rmSync(specRoot, { recursive: true, force: true });
    }
  }, { timeout: 300000 });

  test('B-F3: a source replacement cannot overwrite the published revision before the map switch', async () => {
    const specRoot: string = makeSpecRoot();
    try {
      const use = { use_id: 'published', source_path: SOURCE_VIDEOS_REL + '/published.mp4', role: 'background', captions: [], text_alternative: 'Published' };
      writeSource(specRoot, 'published.mp4', genSilentH264(24));
      writeUses(specRoot, [use]);
      const published: VideoMap = (await runVideoIntake(specRoot, { judge: okJudge })).map;
      writeSource(specRoot, 'published.mp4', genSilentH264(25));
      let observedHash: string = '';
      await expect(runVideoIntake(specRoot, { judge: (): QualityJudgment => {
        expect(readMap(specRoot).revision).toBe(published.revision);
        observedHash = sha256Hex(fs.readFileSync(path.join(specRoot, published.uses[0].output_path)));
        throw new Error('comparison interrupted');
      } })).rejects.toThrow('comparison interrupted');
      expect(observedHash).toBe(published.uses[0].output_hash);
      expect(readMap(specRoot)).toEqual(published);
      expect(sha256Hex(fs.readFileSync(path.join(specRoot, published.uses[0].output_path)))).toBe(published.uses[0].output_hash);
    } finally {
      fs.rmSync(specRoot, { recursive: true, force: true });
    }
  }, { timeout: 300000 });

  test('B-F3: rejecting an unchanged output does not delete it before map publication', async () => {
    const specRoot: string = makeSpecRoot();
    try {
      writeSource(specRoot, 'same.mp4', genSilentH264(24));
      writeUses(specRoot, ['first', 'second'].map((use_id: string) => ({ use_id, source_path: SOURCE_VIDEOS_REL + '/same.mp4', role: 'background', captions: [], text_alternative: use_id })));
      const previous: VideoMap = (await runVideoIntake(specRoot, { judge: okJudge })).map;
      const firstOutput: string = path.join(specRoot, previous.uses.find((use) => use.use_id === 'first')!.output_path);
      await runVideoIntake(specRoot, { judge: (_output, _probe, input): QualityJudgment => {
        if (input.use_id === 'second') {
          expect(readMap(specRoot).revision).toBe(previous.revision);
          expect(fs.existsSync(firstOutput)).toBe(true);
        }
        return { verdict: 'unacceptable', reasons: ['review rejected'] };
      } });
    } finally {
      fs.rmSync(specRoot, { recursive: true, force: true });
    }
  }, { timeout: 300000 });

  test('C7: adding a caption produces a new revision with a staged .vtt; a cue past duration refuses the file', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'cap.mp4', genSilentH264(25));
    const src = SOURCE_VIDEOS_REL + '/cap.mp4';
    const goodVtt = Buffer.from('WEBVTT\n\n00:00.000 --> 00:00.400\nhello\n');
    writeSource(specRoot, 'cap.en.vtt', goodVtt);
    writeSource(specRoot, 'cap.bad.vtt', Buffer.from('WEBVTT\n\n00:00.000 --> 00:09.999\ntoo late\n'));

    writeUses(specRoot, [{ use_id: 'cap', source_path: src, role: 'content', captions: [], text_alternative: 'Cap' }]);
    const map1 = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    expect(map1.uses).toHaveLength(1);
    const out1 = map1.uses[0].output_path;
    const hash1 = map1.uses[0].output_hash;
    expect(fs.existsSync(path.join(specRoot, out1))).toBe(true);

    // Cue past duration: refused as a hold, the revision's file is retired.
    writeUses(specRoot, [{ use_id: 'cap', source_path: src, role: 'content', captions: [{ path: SOURCE_VIDEOS_REL + '/cap.bad.vtt', language: 'en', label: 'English' }], text_alternative: 'Cap' }]);
    const badMap = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    expect(badMap.uses).toHaveLength(0);
    expect(badMap.holds.find((h) => h.use_id === 'cap')!.reason).toMatch(/past the .* video duration/);
    expect(fs.existsSync(path.join(specRoot, out1))).toBe(false);

    writeUses(specRoot, [{ use_id: 'cap', source_path: src, role: 'content', captions: [{ path: SOURCE_VIDEOS_REL + '/cap.en.vtt', language: 'en', label: 'English' }], text_alternative: 'Cap' }]);
    const map3 = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    expect(map3.revision).not.toBe(map1.revision);
    expect(map3.uses).toHaveLength(1);
    const entry = map3.uses[0];
    expect(entry.output_path).not.toBe(out1);
    expect(entry.output_hash).toBe(hash1);
    expect(entry.captions).toHaveLength(1);
    expect(entry.captions[0].hash).toBe(sha256Hex(goodVtt));
    expect(fs.existsSync(path.join(specRoot, entry.captions[0].path))).toBe(true);
    expect(entry.captions[0].path.endsWith('-en.vtt')).toBe(true);
  }, { timeout: 300000 });

  test('C9: judge verdict, reasons and recording are recorded per entry; non-acceptable holds the use', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'a.mp4', genSilentH264(24));
    writeSource(specRoot, 'b.mp4', genSilentH264(24));
    writeUses(specRoot, [
      { use_id: 'a', source_path: SOURCE_VIDEOS_REL + '/a.mp4', role: 'background', captions: [], text_alternative: 'A' },
      { use_id: 'b', source_path: SOURCE_VIDEOS_REL + '/b.mp4', role: 'background', captions: [], text_alternative: 'B' }
    ]);
    const judge = (outputPath: string): QualityJudgment =>
      path.basename(outputPath).startsWith('a-')
        ? { verdict: 'acceptable', reasons: ['matches'], recording: 'rec/a' }
        : { verdict: 'unacceptable', reasons: ['washed out'], recording: 'rec/b' };
    const map = (await runVideoIntake(specRoot, { judge })).map;
    const a = map.uses.find((u) => u.use_id === 'a');
    expect(a).toBeDefined();
    expect(a!.quality_judgment).toEqual({ verdict: 'acceptable', reasons: ['matches'], recording: 'rec/a' });
    const bHold = map.holds.find((h) => h.use_id === 'b');
    expect(bHold).toBeDefined();
    expect(bHold!.reason).toContain('unacceptable');
    expect(map.uses).toHaveLength(1);
  }, { timeout: 300000 });

  test('B-F4: reviewable holds retain the produced bytes with bound hashes; a rerun then binds the review', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'keep.mp4', genH264Aac(24));
    const use = { use_id: 'keep', source_path: SOURCE_VIDEOS_REL + '/keep.mp4', role: 'content', captions: [], text_alternative: 'Keep' };
    writeUses(specRoot, [use]);

    // Missing judgment: output retained as a reviewable candidate.
    const missingJudge = (await runVideoIntake(specRoot, { judge: () => ({ verdict: 'missing', reasons: ['no judgment file found'] }) })).map;
    const missHold = missingJudge.holds.find((h) => h.use_id === 'keep')!;
    expect(missHold.candidate).toBeDefined();
    expect(missHold.candidate!.output_path.startsWith(MANAGED_VIDEOS_REL + '/')).toBe(true);
    const candidateAbs = path.join(specRoot, missHold.candidate!.output_path);
    expect(fs.existsSync(candidateAbs)).toBe(true);
    expect(sha256Hex(fs.readFileSync(candidateAbs))).toBe(missHold.candidate!.output_hash);

    // Acceptable judgment, missing review: same candidate retained and the
    // bytes survive, so the operator reviews exactly what the map will name.
    const reviewed = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    const revHold = reviewed.holds.find((h) => h.use_id === 'keep')!;
    expect(revHold.remedy).toBe(REVIEW_REMEDY);
    expect(revHold.candidate).toBeDefined();
    expect(sha256Hex(fs.readFileSync(path.join(specRoot, revHold.candidate!.output_path)))).toBe(revHold.candidate!.output_hash);
    const m = REVIEW_RE.exec(revHold.reason)!;
    expect(m[1]).toBe(revHold.candidate!.output_hash);

    writeUses(specRoot, [{ ...use, listening_review: reviewFor(m[1], m[2]) }]);
    const bound = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    expect(bound.uses).toHaveLength(1);
    expect(bound.uses[0].output_path).toBe(revHold.candidate!.output_path);
    expect(bound.uses[0].output_hash).toBe(revHold.candidate!.output_hash);
  }, { timeout: 300000 });

  test('B-F4: an unacceptable judgment still holds with a retained reviewable candidate', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'rej.mp4', genSilentH264(24));
    writeUses(specRoot, [{ use_id: 'rej', source_path: SOURCE_VIDEOS_REL + '/rej.mp4', role: 'background', captions: [], text_alternative: 'rej' }]);
    const map = (await runVideoIntake(specRoot, { judge: () => ({ verdict: 'unacceptable', reasons: ['banding'] }) })).map;
    const h = map.holds.find((x) => x.use_id === 'rej')!;
    expect(h.reason).toContain('unacceptable');
    expect(h.candidate).toBeDefined();
    expect(fs.existsSync(path.join(specRoot, h.candidate!.output_path))).toBe(true);
  }, { timeout: 300000 });

  test('undeclared sources hold; caption files referenced by uses do not', async () => {
    const specRoot = makeSpecRoot();
    const bytes = genSilentH264(24);
    writeSource(specRoot, 'declared.mp4', bytes);
    writeSource(specRoot, 'stray.mp4', bytes);
    writeSource(specRoot, 'used.vtt', Buffer.from('WEBVTT\n\n00:00.000 --> 00:00.400\nx\n'));
    writeUses(specRoot, [{
      use_id: 'ok', source_path: SOURCE_VIDEOS_REL + '/declared.mp4', role: 'background',
      captions: [{ path: SOURCE_VIDEOS_REL + '/used.vtt', language: 'en', label: 'EN' }], text_alternative: 'ok'
    }]);
    const map = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    const stray = map.holds.find((h) => h.use_id === SOURCE_VIDEOS_REL + '/stray.mp4');
    expect(stray).toBeDefined();
    expect(stray!.reason).toBe('undeclared source');
    expect(stray!.remedy).toBe('add a video-uses.json entry or remove the file');
    expect(map.holds.some((h) => h.use_id.endsWith('used.vtt'))).toBe(false);
    expect(map.uses).toHaveLength(1);
  }, { timeout: 300000 });

  test('F2: a second intake whose content-addressed output exists runs no encode and keeps the output byte-identical', async () => {
    const specRoot = makeSpecRoot();
    try {
      writeSource(specRoot, 'skip.mp4', fixtureBytes('silent-24.mp4'));
      const use = { use_id: 'skip', source_path: SOURCE_VIDEOS_REL + '/skip.mp4', role: 'background', captions: [], text_alternative: 'Skip' };
      writeUses(specRoot, [use]);
      const first = (await runVideoIntake(specRoot, { judge: okJudge })).map;
      expect(first.uses).toHaveLength(1);
      const outAbs = path.join(specRoot, first.uses[0].output_path);
      // Sentinel: different valid MP4 bytes at the content-addressed path. If
      // the second intake encodes, the encoder output differs from the
      // sentinel and the use holds on a filename collision; a skipped encode
      // adopts the sentinel bytes as the output.
      const sentinel = fixtureBytes('h264-aac-25.mp4');
      fs.writeFileSync(outAbs, sentinel);
      let judgedHash = '';
      const second = (await runVideoIntake(specRoot, { judge: (_o, _p, input) => { judgedHash = input.output_hash; return okJudge(); } })).map;
      expect(second.holds.find((h) => h.use_id === 'skip')).toBeUndefined();
      expect(second.uses).toHaveLength(1);
      expect(judgedHash).toBe(sha256Hex(sentinel));
      expect(second.uses[0].output_hash).toBe(sha256Hex(sentinel));
      expect(fs.readFileSync(outAbs).equals(sentinel)).toBe(true);
    } finally {
      fs.rmSync(specRoot, { recursive: true, force: true });
    }
  }, { timeout: 300000 });
});

/** D4 binary-boundary fixtures: a copied optimizer closure under a
 * test-owned 'checkout' root whose ancestor node_modules holds usable binary
 * packages. Exact-path loading must ignore ancestors, NODE_PATH and PATH;
 * every spawned binary must realpath inside the copied checkout's own
 * node_modules package directory. */
const CHECKOUT_ROOT = path.dirname(NODE_MODULES);
const CLOSURE_SOURCES: readonly string[] = [
  '.claude/skills/_shared/scripts/video-intake-optimizer.ts',
  '.claude/skills/_shared/scripts/photo-intake-optimizer.ts',
  'integrations/lens/mockup-types.ts'
];
const BINARY_PKGS: readonly string[] = ['ffmpeg-static', 'ffprobe-static'];
const BINARY_PKG_BIN: Readonly<Record<string, string>> = {
  'ffmpeg-static': FFMPEG,
  'ffprobe-static': FFPROBE
};

/** Minimal usable package copy: package.json, index.js and the real binary
 * file the package exports. No symlinks, so its realpath stays put. */
const copyBinaryPkg = (pkg: string, dest: string): void => {
  const src = path.join(NODE_MODULES, pkg);
  const binary = BINARY_PKG_BIN[pkg];
  const rel = path.relative(src, binary);
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(pkg + ' binary escapes its package directory');
  }
  fs.mkdirSync(dest, { recursive: true });
  for (const name of ['package.json', 'index.js']) {
    fs.copyFileSync(path.join(src, name), path.join(dest, name));
  }
  const destBin = path.join(dest, rel);
  fs.mkdirSync(path.dirname(destBin), { recursive: true });
  fs.copyFileSync(binary, destBin);
};

interface CopiedRoot {
  root: string;
  parent: string;
  specRoot: string;
  script: string;
  markers: string[];
  env: NodeJS.ProcessEnv;
}

/** Test-owned tree: <parent>/node_modules holds usable binary packages (a
 * bare-name walk would find them) and <parent>/checkout is the fake checkout
 * root with the copied closure, its own node_modules and an auto-install-
 * disabling bunfig. PATH shims record any PATH lookup via sentinel files. */
const makeCopiedRoot = (): CopiedRoot => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'vopt-boundary-'));
  const root = path.join(parent, 'checkout');
  const specRoot = path.join(root, 'spec-root');
  fs.mkdirSync(path.join(parent, 'node_modules'), { recursive: true });
  for (const pkg of BINARY_PKGS) {
    fs.symlinkSync(path.join(NODE_MODULES, pkg), path.join(parent, 'node_modules', pkg), 'dir');
  }
  for (const source of CLOSURE_SOURCES) {
    const destination = path.join(root, source);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(CHECKOUT_ROOT, source), destination);
  }
  fs.writeFileSync(path.join(root, 'bunfig.toml'), '[install]\nauto = "disable"\n');
  const modules = path.join(root, 'node_modules');
  fs.mkdirSync(modules, { recursive: true });
  fs.symlinkSync(path.join(NODE_MODULES, 'sharp'), path.join(modules, 'sharp'), 'dir');
  fs.symlinkSync(path.join(NODE_MODULES, '@img'), path.join(modules, '@img'), 'dir');
  const pathbin = path.join(parent, 'pathbin');
  const markersDir = path.join(parent, 'markers');
  fs.mkdirSync(pathbin);
  fs.mkdirSync(markersDir);
  const markers: string[] = [];
  for (const name of ['ffmpeg', 'ffprobe']) {
    const marker = path.join(markersDir, name + '.ran');
    markers.push(marker);
    const shim = path.join(pathbin, name);
    fs.writeFileSync(shim, '#!/bin/sh\ntouch "' + marker + '"\n');
    fs.chmodSync(shim, 0o755);
  }
  const env: NodeJS.ProcessEnv = { ...process.env, PATH: pathbin + path.delimiter + process.env.PATH };
  delete env.VIDEO_INTAKE_JUDGMENTS;
  delete env.NODE_PATH;
  delete env.FFMPEG_BIN;
  return { root, parent, specRoot, script: path.join(root, CLOSURE_SOURCES[0]), markers, env };
};

const runCopiedCli = (ctx: CopiedRoot, extraEnv?: NodeJS.ProcessEnv): SpawnSyncReturns<string> =>
  spawnSync(process.execPath, ['--no-install', ctx.script, '--spec-root', ctx.specRoot], {
    cwd: ctx.root,
    encoding: 'utf8',
    env: extraEnv === undefined ? ctx.env : { ...ctx.env, ...extraEnv }
  });

/** First CLI run holds the use for its missing judgment; a judgment binding
 * that candidate's hashes turns the rerun into a produced use. */
const expectCliSuccess = (ctx: CopiedRoot): void => {
  const srcBytes = genSilentH264(24);
  writeSource(ctx.specRoot, 'ok.mp4', srcBytes);
  writeUses(ctx.specRoot, [{ use_id: 'ok', source_path: SOURCE_VIDEOS_REL + '/ok.mp4', role: 'background', captions: [], text_alternative: 'ok' }]);
  const first = runCopiedCli(ctx);
  expect(first.status, first.stderr).toBe(0);
  const firstOut = JSON.parse(first.stdout) as { held: number; holds: { candidate?: { output_hash: string } }[] };
  expect(firstOut.held).toBe(1);
  const outputHash = firstOut.holds[0].candidate!.output_hash;
  const judgments = path.join(ctx.specRoot, VIDEO_JUDGMENTS_REL);
  fs.mkdirSync(judgments, { recursive: true });
  fs.writeFileSync(path.join(judgments, 'ok.json'), JSON.stringify({
    verdict: 'acceptable', reasons: ['looks right'], recording: 'boundary-review',
    compared: { source: { sha256: sha256Hex(srcBytes) }, output: { sha256: outputHash } }
  }));
  const second = runCopiedCli(ctx);
  expect(second.status, second.stderr).toBe(0);
  const secondOut = JSON.parse(second.stdout) as { produced: number; held: number };
  expect(secondOut.produced).toBe(1);
  expect(secondOut.held).toBe(0);
};

describe('video intake CLI and binary resolution', () => {
  test('C8: PATH marker executables record execution', () => {
    const ctx: CopiedRoot = makeCopiedRoot();
    try {
      for (const name of ['ffmpeg', 'ffprobe']) {
        const proc: SpawnSyncReturns<string> = spawnSync(name, [], { cwd: ctx.root, encoding: 'utf8', env: ctx.env });
        expect(proc.status, proc.stderr).toBe(0);
      }
      for (const marker of ctx.markers) expect(fs.existsSync(marker), marker).toBe(true);
    } finally {
      fs.rmSync(ctx.parent, { recursive: true, force: true });
    }
  });

  test('C8: a missing binary package fails naming it; ancestor node_modules and NODE_PATH never satisfy it and PATH is never spawned', () => {
    const cases: { missing: string; useNodePath: boolean }[] = [
      { missing: 'ffmpeg-static', useNodePath: false },
      { missing: 'ffprobe-static', useNodePath: false },
      { missing: 'ffmpeg-static', useNodePath: true },
      { missing: 'ffprobe-static', useNodePath: true }
    ];
    for (const { missing, useNodePath } of cases) {
      const ctx = makeCopiedRoot();
      try {
        writeSource(ctx.specRoot, 'x.mp4', genSilentH264(24));
        writeUses(ctx.specRoot, [{ use_id: 'x', source_path: SOURCE_VIDEOS_REL + '/x.mp4', role: 'background', captions: [], text_alternative: 'x' }]);
        for (const pkg of BINARY_PKGS.filter((p) => p !== missing)) copyBinaryPkg(pkg, path.join(ctx.root, 'node_modules', pkg));
        const ancestorPkg = path.join(ctx.parent, 'node_modules', missing);
        const ancestorReal = fs.realpathSync(ancestorPkg);
        expect(ancestorReal).toBe(fs.realpathSync(path.join(NODE_MODULES, missing)));
        const installReal = fs.realpathSync(path.join(NODE_MODULES, missing));
        const proc = runCopiedCli(ctx, useNodePath ? { NODE_PATH: path.join(ctx.parent, 'node_modules') } : undefined);
        expect(proc.status, proc.stdout).not.toBe(0);
        expect(proc.stderr + proc.stdout).toContain(missing);
        for (const marker of ctx.markers) expect(fs.existsSync(marker), marker).toBe(false);
        expect(fs.existsSync(path.join(NODE_MODULES, missing))).toBe(true);
        expect(fs.realpathSync(path.join(NODE_MODULES, missing))).toBe(installReal);
      } finally {
        fs.rmSync(ctx.parent, { recursive: true, force: true });
      }
    }
  }, { timeout: 120000 });

  test('C8: FFMPEG_BIN pointing outside the package is refused naming the resolved path', () => {
    const ctx = makeCopiedRoot();
    try {
      copyBinaryPkg('ffmpeg-static', path.join(ctx.root, 'node_modules', 'ffmpeg-static'));
      copyBinaryPkg('ffprobe-static', path.join(ctx.root, 'node_modules', 'ffprobe-static'));
      writeSource(ctx.specRoot, 'x.mp4', genSilentH264(24));
      writeUses(ctx.specRoot, [{ use_id: 'x', source_path: SOURCE_VIDEOS_REL + '/x.mp4', role: 'background', captions: [], text_alternative: 'x' }]);
      const proc = runCopiedCli(ctx, { FFMPEG_BIN: FFMPEG });
      expect(proc.status, proc.stdout).not.toBe(0);
      expect(proc.stderr + proc.stdout).toContain('ffmpeg-static');
      expect(proc.stderr + proc.stdout).toContain(fs.realpathSync(FFMPEG));
      for (const marker of ctx.markers) expect(fs.existsSync(marker), marker).toBe(false);
    } finally {
      fs.rmSync(ctx.parent, { recursive: true, force: true });
    }
  }, { timeout: 120000 });

  test('C8: a package symlink resolving outside the checkout node_modules is refused naming the resolved path', () => {
    const ctx = makeCopiedRoot();
    try {
      const outsidePkg = path.join(ctx.parent, 'outside-ffmpeg');
      copyBinaryPkg('ffmpeg-static', outsidePkg);
      fs.symlinkSync(outsidePkg, path.join(ctx.root, 'node_modules', 'ffmpeg-static'), 'dir');
      copyBinaryPkg('ffprobe-static', path.join(ctx.root, 'node_modules', 'ffprobe-static'));
      writeSource(ctx.specRoot, 'x.mp4', genSilentH264(24));
      writeUses(ctx.specRoot, [{ use_id: 'x', source_path: SOURCE_VIDEOS_REL + '/x.mp4', role: 'background', captions: [], text_alternative: 'x' }]);
      const proc = runCopiedCli(ctx);
      expect(proc.status, proc.stdout).not.toBe(0);
      expect(proc.stderr + proc.stdout).toContain('ffmpeg-static');
      expect(proc.stderr + proc.stdout).toContain(fs.realpathSync(outsidePkg));
      for (const marker of ctx.markers) expect(fs.existsSync(marker), marker).toBe(false);
    } finally {
      fs.rmSync(ctx.parent, { recursive: true, force: true });
    }
  }, { timeout: 120000 });

  test('C8: a package symlink into the checkout node_modules .bun store is accepted', () => {
    const ctx = makeCopiedRoot();
    try {
      const version = (JSON.parse(fs.readFileSync(path.join(NODE_MODULES, 'ffmpeg-static', 'package.json'), 'utf8')) as { version: string }).version;
      const bunDir = path.join(ctx.root, 'node_modules', '.bun', 'ffmpeg-static@' + version, 'node_modules');
      const bunPkg = path.join(bunDir, 'ffmpeg-static');
      copyBinaryPkg('ffmpeg-static', bunPkg);
      fs.symlinkSync(bunPkg, path.join(ctx.root, 'node_modules', 'ffmpeg-static'), 'dir');
      copyBinaryPkg('ffprobe-static', path.join(ctx.root, 'node_modules', 'ffprobe-static'));
      expectCliSuccess(ctx);
      for (const marker of ctx.markers) expect(fs.existsSync(marker), marker).toBe(false);
    } finally {
      fs.rmSync(ctx.parent, { recursive: true, force: true });
    }
  }, { timeout: 300000 });

  test('C8: the CLI succeeds with cwd and spec-root outside the checkout', () => {
    const cwdDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vopt-cwd-'));
    const specRoot = makeSpecRoot();
    try {
      const srcBytes = genSilentH264(24);
      writeSource(specRoot, 'ok.mp4', srcBytes);
      writeUses(specRoot, [{ use_id: 'ok', source_path: SOURCE_VIDEOS_REL + '/ok.mp4', role: 'background', captions: [], text_alternative: 'ok' }]);
      const env: NodeJS.ProcessEnv = { ...process.env };
      delete env.VIDEO_INTAKE_JUDGMENTS;
      const argv = [OPTIMIZER_SRC, '--spec-root', specRoot];
      const first = spawnSync(process.execPath, argv, { cwd: cwdDir, encoding: 'utf8', env });
      expect(first.status, first.stderr).toBe(0);
      const firstOut = JSON.parse(first.stdout) as { held: number; holds: { candidate?: { output_hash: string } }[] };
      expect(firstOut.held).toBe(1);
      const judgments = path.join(specRoot, VIDEO_JUDGMENTS_REL);
      fs.mkdirSync(judgments, { recursive: true });
      fs.writeFileSync(path.join(judgments, 'ok.json'), JSON.stringify({
        verdict: 'acceptable', reasons: ['looks right'], recording: 'outside-cwd-review',
        compared: { source: { sha256: sha256Hex(srcBytes) }, output: { sha256: firstOut.holds[0].candidate!.output_hash } }
      }));
      const second = spawnSync(process.execPath, argv, { cwd: cwdDir, encoding: 'utf8', env });
      expect(second.status, second.stderr).toBe(0);
      const secondOut = JSON.parse(second.stdout) as { produced: number; held: number };
      expect(secondOut.produced).toBe(1);
      expect(secondOut.held).toBe(0);
    } finally {
      fs.rmSync(cwdDir, { recursive: true, force: true });
      fs.rmSync(specRoot, { recursive: true, force: true });
    }
  }, { timeout: 300000 });

  test('B-F5: a CLI judgment cannot approve a replacement source', async () => {
    const specRoot: string = makeSpecRoot();
    const judgments: string = fs.mkdtempSync(path.join(os.tmpdir(), 'video-judgment-'));
    try {
      writeSource(specRoot, 'replacement.mp4', genSilentH264(24));
      writeUses(specRoot, [{ use_id: 'replacement', source_path: SOURCE_VIDEOS_REL + '/replacement.mp4', role: 'background', captions: [], text_alternative: 'Replacement' }]);
      const initial: VideoMap = (await runVideoIntake(specRoot, { judge: okJudge })).map;
      fs.writeFileSync(path.join(judgments, 'replacement.json'), JSON.stringify({ verdict: 'acceptable', reasons: ['rendered comparison'], recording: 'initial-review', compared: { source: { sha256: initial.uses[0].source_hash }, output: { sha256: initial.uses[0].output_hash } } }));
      const first = spawnSync('bun', [OPTIMIZER_SRC, '--spec-root', specRoot, '--judgments', judgments], { encoding: 'utf8' });
      expect(first.status, first.stderr).toBe(0);
      expect(readMap(specRoot).uses).toHaveLength(1);
      writeSource(specRoot, 'replacement.mp4', genSilentH264(25));
      const replacement = spawnSync('bun', [OPTIMIZER_SRC, '--spec-root', specRoot, '--judgments', judgments], { encoding: 'utf8' });
      expect(replacement.status, replacement.stderr).toBe(0);
      expect(readMap(specRoot).uses).toHaveLength(0);
      expect(readMap(specRoot).holds).toHaveLength(1);
    } finally {
      fs.rmSync(specRoot, { recursive: true, force: true });
      fs.rmSync(judgments, { recursive: true, force: true });
    }
  }, { timeout: 300000 });

  test('F7: the CLI consumes a bound verdict from the conventional judgments directory', () => {
    const specRoot: string = makeSpecRoot();
    const env: NodeJS.ProcessEnv = { ...process.env };
    delete env.VIDEO_INTAKE_JUDGMENTS;
    try {
      const source: Buffer = genSilentH264(24);
      writeSource(specRoot, 'default.mp4', source);
      writeUses(specRoot, [{ use_id: 'default', source_path: SOURCE_VIDEOS_REL + '/default.mp4', role: 'background', captions: [], text_alternative: 'Default' }]);
      const first = spawnSync('bun', [OPTIMIZER_SRC, '--spec-root', specRoot], { encoding: 'utf8', env });
      expect(first.status, first.stderr).toBe(0);
      const candidate = readMap(specRoot).holds[0].candidate!;
      const judgments: string = path.join(specRoot, VIDEO_JUDGMENTS_REL);
      fs.mkdirSync(judgments, { recursive: true });
      fs.writeFileSync(path.join(judgments, 'default.json'), JSON.stringify({ verdict: 'acceptable', reasons: ['rendered comparison'], recording: 'default-review', compared: { source: { sha256: sha256Hex(source) }, output: { sha256: candidate.output_hash } } }));
      const rerun = spawnSync('bun', [OPTIMIZER_SRC, '--spec-root', specRoot], { encoding: 'utf8', env });
      expect(rerun.status, rerun.stderr).toBe(0);
      const map: VideoMap = readMap(specRoot);
      expect(map.holds).toHaveLength(0);
      expect(map.uses).toHaveLength(1);
      expect(map.uses[0].quality_judgment.recording).toBe('default-review');
    } finally {
      fs.rmSync(specRoot, { recursive: true, force: true });
    }
  }, { timeout: 300000 });

  test('C9 CLI: --judgments dir supplies verdicts; absent judgment holds the use', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'cli.mp4', genSilentH264(24));
    writeUses(specRoot, [{ use_id: 'cliuse', source_path: SOURCE_VIDEOS_REL + '/cli.mp4', role: 'background', captions: [], text_alternative: 'cli' }]);

    const env = { ...process.env };
    delete env.VIDEO_INTAKE_JUDGMENTS;
    let proc = spawnSync('bun', [OPTIMIZER_SRC, '--spec-root', specRoot], { encoding: 'utf8', env });
    expect(proc.status).toBe(0);
    let out = JSON.parse(proc.stdout) as { held: number; holds: { use_id: string; candidate?: { output_path: string } }[] };
    expect(out.held).toBe(1);
    expect(out.holds[0].use_id).toBe('cliuse');
    expect(out.holds[0].candidate, 'no-judgment hold keeps a reviewable candidate').toBeDefined();
    expect(readMap(specRoot).uses).toHaveLength(0);

    const jdir = fs.mkdtempSync(path.join(os.tmpdir(), 'judgments-'));
    const comparedMap: VideoMap = (await runVideoIntake(specRoot, { judge: okJudge })).map;
    fs.writeFileSync(path.join(jdir, 'cliuse.json'), JSON.stringify({ verdict: 'acceptable', reasons: ['looks right'], recording: 'cli-rec', compared: { source: { sha256: comparedMap.uses[0].source_hash }, output: { sha256: comparedMap.uses[0].output_hash } } }));
    proc = spawnSync('bun', [OPTIMIZER_SRC, '--spec-root', specRoot, '--judgments', jdir], { encoding: 'utf8', env });
    expect(proc.status).toBe(0);
    const out2 = JSON.parse(proc.stdout) as { held: number };
    expect(out2.held).toBe(0);
    const map = readMap(specRoot);
    expect(map.uses).toHaveLength(1);
    expect(map.uses[0].quality_judgment.verdict).toBe('acceptable');
    expect(map.uses[0].quality_judgment.recording).toBe('cli-rec');
    fs.rmSync(jdir, { recursive: true, force: true });
  }, { timeout: 300000 });
});

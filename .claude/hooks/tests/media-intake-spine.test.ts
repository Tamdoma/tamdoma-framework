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
 * stage 3 replays assignment recordings and runs assign/check real, stage 4
 * replays mockup recordings with real staging and the adapter, and stage 5
 * replays the video builder recordings with real staging and the adapter.
 * Stage 6 runs the site publisher real over the staged recorded bundle and
 * builds a fixture Astro site that consumes the mapped URLs.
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
  outputRelPath,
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
  type VideoMap,
  type VideoRole
} from '../../skills/_shared/scripts/video-intake-optimizer';
import { resolveReviewedBundle, stageMockupBundle, type BundleFileEntry, type VideoGroup } from '../../skills/_shared/scripts/mockup-bundle';
import { assignImageSlots } from '../../skills/_shared/scripts/image-slot-assignment';
import { type PublishResult, type SiteMediaMap } from '../../skills/dev-build-astro/scripts/site-media-publisher';
import { checkChildTier, type TranscriptEntry, type SkillDispatchRecord } from '../../workflow/scripts/lib/session-trace';
import { LENS_MOCKUP_CONTENT_TYPES } from '../../../integrations/lens/mockup-types';

const FIXTURE_DIR = path.resolve(import.meta.dir, 'fixtures', 'media-intake');
const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const ISA_DIR = path.resolve(import.meta.dir, 'fixtures', 'image-slot-assignment');
const ISA_SCRIPT = path.join(REPO_ROOT, '.claude', 'skills', '_shared', 'scripts', 'image-slot-assignment.ts');
const ISA_SESSION_TRACE = path.join(REPO_ROOT, '.claude', 'workflow', 'scripts', 'lib', 'session-trace.ts');
const SMP_SCRIPT = path.join(REPO_ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'site-media-publisher.ts');
const STAGE6_SITE = path.join(FIXTURE_DIR, 'stage-6-site');

const require_ = createRequire(import.meta.url);
const FFMPEG = require_('ffmpeg-static') as string;
const FFPROBE = (require_('ffprobe-static') as { path: string }).path;

/** The review hold reason carries the produced revisions; a bound review is
 * written against them for pass two, mirroring the real review cycle. */
const REVIEW_RE = /video revision ([0-9a-f]{64}), caption revision (\S+)\)/;


const MOCKUP_FIXTURE = path.resolve(import.meta.dir, 'fixtures', 'mockup-bundle');
const MOCKUP_RECORDINGS = path.join(MOCKUP_FIXTURE, 'recordings');
const MOCKUP_EVIDENCE = path.join(MOCKUP_FIXTURE, 'evidence', 'mockup-bundle');
const MOCKUP_DELIVERY = path.join(MOCKUP_FIXTURE, 'delivery');
const VIDEO_FIXTURE = path.resolve(import.meta.dir, 'fixtures', 'mockup-video');
const VIDEO_RECORDINGS = path.join(VIDEO_FIXTURE, 'recordings');
const VIDEO_EVIDENCE = path.join(VIDEO_FIXTURE, 'evidence', 'mockup-video');
const VIDEO_DELIVERY = path.join(VIDEO_FIXTURE, 'delivery');
const RECORDED_PROVENANCE = 'provenance.recorded.json';
const CLAUDE_DIR = path.resolve(import.meta.dir, '..', '..');

const writeSourceFile = (specRoot: string, rel: string, bytes: Buffer): void => {
  const abs = path.join(specRoot, SOURCE_PHOTOS_REL, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, bytes);
};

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

  // ---------------------------------------------------------------------
  // Stage 3 (image-slot-assignment, D8+D9): 3a replays the committed audit and
  // repair recordings through the real checker; 3b runs assign + check real
  // on a temp copy of the fixture pack.
  // ---------------------------------------------------------------------

  interface RecordedGap { page: string; section: string; slot: string; code: string }

  const runSlotCheck = (compositionsDir: string, poolMapPath: string): { gaps: RecordedGap[]; exitCode: number } => {
    const proc = Bun.spawnSync(
      ['bun', ISA_SCRIPT, 'check', '--compositions', compositionsDir, '--pool-map', poolMapPath],
      { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' },
    );
    return {
      gaps: JSON.parse(proc.stdout.toString()) as RecordedGap[],
      exitCode: proc.exitCode,
    };
  };

  // Findings items carry 'page <p> section <s> slot <t>: <code>' strings;
  // compare the parsed set against the real checker on the recorded inputs.
  const parseGapItems = (items: unknown[]): RecordedGap[] => {
    const gaps: RecordedGap[] = [];
    for (const item of items) {
      const m = /^page (\S+) section (\S+) slot (\S+): (\w+)$/.exec(String(item));
      expect(m, 'gap item shape: ' + String(item)).not.toBeNull();
      gaps.push({ page: m![1]!, section: m![2]!, slot: m![3]!, code: m![4]! });
    }
    return gaps;
  };

  test('stage 3a audit: recorded findings replay through the real checker to the same gaps', () => {
    const rec = path.join(ISA_DIR, 'recordings', 'audit');
    const findings = JSON.parse(fs.readFileSync(path.join(rec, 'output', 'findings.json'), 'utf8')) as {
      verdict: string;
      route: string;
      findings: { unit_id: string; kind: string; items: string[]; assignment_manifest_path?: string }[];
    };
    expect(findings.verdict).toBe('fail');
    expect(findings.route).toBe('composition-maps-impeccable-audit');

    const recorded = parseGapItems(findings.findings.flatMap((f) => f.items));
    const { gaps, exitCode } = runSlotCheck(
      path.join(rec, 'inputs', 'compositions'),
      path.join(rec, 'inputs', 'pool', 'photo-map.json'),
    );
    expect(exitCode).toBe(1);
    const key = (g: RecordedGap) => g.page + '|' + g.section + '|' + g.slot + '|' + g.code;
    expect([...recorded].map(key).sort()).toEqual([...gaps].map(key).sort());
    expect(new Set(gaps.map((g) => g.code))).toEqual(new Set(['suggestion_only', 'empty_plural', 'missing']));

    const repairs = JSON.parse(fs.readFileSync(path.join(rec, 'output', 'repairs.json'), 'utf8')) as {
      gate_handoff_id: string;
      repairs: { unit_id: string; repair?: unknown; kind?: string; assignment_manifest_path?: string; path?: string }[];
    };
    expect(repairs.gate_handoff_id).toBe(
      (JSON.parse(fs.readFileSync(path.join(rec, 'handoff.json'), 'utf8')) as { id: string }).id,
    );
    expect(repairs.repairs.length).toBeGreaterThan(0);
    for (const unit of repairs.repairs) {
      expect(unit.kind, 'repair unit kind').toBe('missing_slots');
      expect(typeof unit.assignment_manifest_path === 'string' && unit.assignment_manifest_path.length > 0,
        'repair unit ' + unit.unit_id + ' carries assignment_manifest_path').toBe(true);
    }
  });

  test('stage 3a repair: recorded composition holds the manifest-assigned identity', () => {
    const rec = path.join(ISA_DIR, 'recordings', 'repair');
    const manifest = JSON.parse(fs.readFileSync(path.join(rec, 'inputs', 'assignment-manifest.json'), 'utf8')) as {
      slots: { page: string; section: string; slot: string; assigned: { source_identity: string } }[];
    };
    const handoff = JSON.parse(fs.readFileSync(path.join(rec, 'handoff.json'), 'utf8')) as {
      work: { items: { repair?: { kind: string; items: string[] }; assignment_manifest_path?: string }[] };
    };
    const unit = handoff.work.items[0]!;
    expect(unit.repair?.kind).toBe('missing_slots');
    expect(unit.assignment_manifest_path, 'repair unit reads the assignment manifest').toBeDefined();

    const item = unit.repair!.items[0]!;
    const m = /^page (\S+) section (\S+) slot (\S+): \w+$/.exec(item);
    expect(m, 'repair item shape').not.toBeNull();
    const assigned = manifest.slots.find(
      (s) => s.page === m![1] && s.section === m![2] && s.slot === m![3],
    );
    expect(assigned, 'manifest covers the repaired slot ' + item).toBeDefined();

    const repaired = JSON.parse(fs.readFileSync(path.join(rec, 'output', 'templates', 'service.json'), 'utf8')) as {
      contentArea: { sections: { consumer?: string; images?: { slot: string; media_path?: string }[] }[] };
    };
    const section = repaired.contentArea.sections.find((s) => s.consumer === m![2]);
    expect(section, 'repaired composition keeps section ' + m![2]).toBeDefined();
    // C3: a template repair never writes one entity's media_path into the
    // shared section — the manifest entry binds each member (missing-slots.md).
    expect((section!.images ?? []).every((im) => im.media_path === undefined)).toBe(true);

    // Provenance: the recorded session is a real claude -p launch with the
    // capture contract (skipPermissions false, Skill-only parent).
    const session = JSON.parse(fs.readFileSync(path.join(rec, 'session.json'), 'utf8')) as { argv: string[] };
    expect(session.argv).toContain('--allowedTools');
    expect(session.argv).not.toContain('--dangerously-skip-permissions');
  });

  test('stage 3a provenance: recordings carry model/date/revision/command and child tier replays', () => {
    for (const name of ['audit', 'repair']) {
      const rec = path.join(ISA_DIR, 'recordings', name);
      const meta = JSON.parse(fs.readFileSync(path.join(rec, 'meta.json'), 'utf8')) as {
        launch: { model: string; effort: string; skipPermissions: boolean };
        child: { model: string; effort: string };
        tier_checks: { model: string; effort: string; pass: boolean; failure: string | null }[];
        captured_at: string;
        revision_hint: string;
        capture_command: string;
      };
      expect(meta.launch.model).toBe('claude-sonnet-5-5');
      expect(meta.launch.skipPermissions).toBe(false);
      expect(typeof meta.captured_at).toBe('string');
      expect(meta.revision_hint).toMatch(/^[0-9a-f]{40}$/);
      expect(meta.capture_command).toContain('capture.ts ' + name);

      const session = JSON.parse(fs.readFileSync(path.join(rec, 'session.json'), 'utf8')) as {
        dispatches: SkillDispatchRecord[];
      };
      const transcriptPath = path.join(rec, 'transcript-child.jsonl');
      const entries = fs.readFileSync(transcriptPath, 'utf8')
        .split('\n')
        .filter((line) => line.trim() !== '')
        .map((line) => JSON.parse(line) as TranscriptEntry);
      expect(entries.filter((e) => e.type === 'assistant').length).toBeGreaterThan(0);
      for (const [i, dispatch] of session.dispatches.entries()) {
        const result = checkChildTier(
          { ...dispatch, child_transcript_path: transcriptPath },
          { path: transcriptPath, entries },
          { model: meta.tier_checks[i]!.model, effort: meta.tier_checks[i]!.effort },
        );
        expect(result, name + ' tier check').toEqual({ pass: true, failure: null });
        expect(meta.tier_checks[i]!.pass).toBe(true);
      }
    }
  });

  test('stage 3b: assign + check run real on the fixture pack', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'isa-stage3-'));
    try {
      fs.cpSync(path.join(ISA_DIR, 'pack', 'compositions'), path.join(tmp, 'compositions'), { recursive: true });
      fs.cpSync(path.join(ISA_DIR, 'pack', 'content'), path.join(tmp, 'content'), { recursive: true });
      // Reviewed media_path values resolve project-relative: stage the pack's
      // photo bytes under tmp/.spec/... so the ancestor walk lands.
      fs.cpSync(
        path.join(ISA_DIR, 'pack', 'compositions', '.spec', 'shared', 'business'),
        path.join(tmp, '.spec', 'shared', 'business'),
        { recursive: true },
      );
      const poolMap = path.join(ISA_DIR, 'pack', 'pool', 'photo-map.json');
      const secondary = path.join(tmp, 'compositions', '_secondary-units.txt');
      const compositions = path.join(tmp, 'compositions');

      const assign = Bun.spawnSync(
        ['bun', ISA_SCRIPT, 'assign',
          '--compositions', compositions,
          '--writer-manifest', path.join(tmp, 'content', 'manifest.yaml'),
          '--secondary', secondary],
        { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' },
      );
      expect(assign.exitCode, 'assign failed: ' + assign.stderr.toString()).toBe(0);
      const assignOut = JSON.parse(assign.stdout.toString()) as { manifest_path: string; assigned: number; gaps: number };
      expect(assignOut.assigned).toBeGreaterThan(0);
      const manifest = JSON.parse(fs.readFileSync(assignOut.manifest_path, 'utf8')) as {
        revision: string;
        slots: { page: string; section: string; slot: string; assigned: { source_identity: string; derivative_hash: string; pool_revision: string } }[];
      };
      expect(manifest.revision.length).toBeGreaterThan(0);
      // Only reviewed fills write slots: about's hero media_path and the
      // template member's by_page fill. The SECONDARY page carries no slot.
      expect(manifest.slots.map((s) => s.page + '|' + s.section + '|' + s.slot).sort()).toEqual([
        'about|hero|image',
        'plumbing|hero|image',
      ]);
      for (const s of manifest.slots) {
        expect(s.assigned.source_identity.length).toBeGreaterThan(0);
        expect(s.assigned.derivative_hash.length).toBe(64);
        expect(s.assigned.pool_revision).toBe('reviewed');
      }

      // Same pack minus the SECONDARY listing: the written privacy page is
      // UNASSIGNED_PAGE and the whole tree stays byte-identical.
      const tmp2 = fs.mkdtempSync(path.join(os.tmpdir(), 'isa-stage3-neg-'));
      try {
        fs.cpSync(path.join(ISA_DIR, 'pack', 'compositions'), path.join(tmp2, 'compositions'), { recursive: true });
        fs.cpSync(path.join(ISA_DIR, 'pack', 'content'), path.join(tmp2, 'content'), { recursive: true });
        const hashTree = (dir: string): Map<string, string> => {
          const out = new Map<string, string>();
          const walk = (d: string): void => {
            for (const name of fs.readdirSync(d)) {
              const abs = path.join(d, name);
              if (fs.statSync(abs).isDirectory()) walk(abs);
              else out.set(abs, createHash('sha256').update(fs.readFileSync(abs)).digest('hex'));
            }
          };
          walk(dir);
          return out;
        };
        const before = hashTree(path.join(tmp2, 'compositions'));
        fs.writeFileSync(path.join(tmp2, 'compositions', '_secondary-units.txt'), '# none\n');
        const refused = Bun.spawnSync(
          ['bun', ISA_SCRIPT, 'assign',
            '--compositions', path.join(tmp2, 'compositions'),
            '--writer-manifest', path.join(tmp2, 'content', 'manifest.yaml'),
            '--secondary', path.join(tmp2, 'compositions', '_secondary-units.txt')],
          { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' },
        );
        expect(refused.exitCode).toBe(1);
        expect(refused.stderr.toString()).toContain('UNASSIGNED_PAGE');
        expect(refused.stderr.toString()).toContain('privacy');
        const after = hashTree(path.join(tmp2, 'compositions'));
        for (const [file, hash] of after) {
          if (file.endsWith('_secondary-units.txt')) continue;
          expect(hash, file + ' changed across the refused assign').toBe(before.get(file)!);
        }
        expect([...after.keys()].filter((f) => f.endsWith('assignment-manifest.json'))).toEqual([]);
      } finally {
        fs.rmSync(tmp2, { recursive: true, force: true });
      }

      const { gaps, exitCode } = runSlotCheck(compositions, poolMap);
      expect(exitCode).toBe(1);
      const key = (g: RecordedGap) => g.page + '|' + g.section + '|' + g.slot + '|' + g.code;
      // Reviewed fills land (about hero, plumbing hero); unfilled slots stay
      // gaps — no pool pick fills them.
      expect(gaps.map(key)).toEqual([
        'home|feature|image|suggestion_only',
        'home|gallery|image|empty_plural',
      ]);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // template-member-images #8: a by_page family runs the real assign, real
  // extraction and real check --data; each member holds its own image and
  // alt, one reused image is bound to both, and no shared_identity appears.
  test('by_page family: real assign, extraction and check bind member images with reuse and no shared_identity', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'isa-bypage-'));
    try {
      const compositions = path.join(tmp, 'compositions');
      const writerDir = path.join(tmp, 'content');
      const project = path.join(tmp, 'project');
      const mediaDir = path.join(tmp, '.spec', 'shared', 'business', 'media', 'photos');
      fs.mkdirSync(mediaDir, { recursive: true });
      fs.writeFileSync(path.join(mediaDir, 'shot-a.png'), 'shot-a-bytes');

      const shotA = '/.spec/shared/business/media/photos/shot-a.png';
      const template = {
        $schema: 'template-composition-v1',
        templateType: 'SERVICE',
        pageCount: 2,
        pages: ['alpha', 'beta'],
        contentArea: {
          sections: [{
            order: 1,
            component: 'comp-hero',
            variant: 'image',
            content_mapping: 'hero',
            shape: 'hero',
            binding: {
              consumer_id: 'hero',
              sources: ['hero'],
              component: 'comp-hero',
              props: {
                heading: { ref: 'hero' },
                content: { ref: 'hero' },
              },
              shown: ['content'],
            },
            images: [{
              slot: 'shot',
              by_page: {
                alpha: { media_path: shotA, alt: 'alpha shot' },
                beta: { media_path: shotA, alt: 'beta shot' },
              },
            }],
          }],
        },
      };
      fs.mkdirSync(path.join(compositions, 'templates'), { recursive: true });
      const servicePath = path.join(compositions, 'templates', 'service.json');
      fs.writeFileSync(servicePath, JSON.stringify(template, null, 2));
      fs.mkdirSync(path.join(writerDir, 'pages'), { recursive: true });
      for (const member of ['alpha', 'beta']) {
        fs.writeFileSync(path.join(writerDir, 'pages', member + '.md'),
          '# ' + member + '\n\n<!-- section: hero -->\nService copy for ' + member + '.\n');
      }
      const manifestYaml = [
        'units:',
        ...['alpha', 'beta'].flatMap((u) => [
          `  - unit_id: ${u}`, '    unit_type: service-page', `    path: pages/${u}.md`, `    route: /${u}/`, '    status: complete',
        ]),
      ].join('\n') + '\n';
      fs.writeFileSync(path.join(writerDir, 'manifest.yaml'), manifestYaml);
      const secondary = path.join(tmp, 'secondary.txt');
      fs.writeFileSync(secondary, '# none\n');
      const poolMap = path.join(tmp, 'photo-map.json');
      fs.writeFileSync(poolMap, JSON.stringify({
        revision: 'isa-pool-r3',
        recipe_version: '1',
        entries: [{ source_path: '.spec/shared/business/media/photos/pool-a.jpg', source_hash: 'sh', output_path: '.spec/shared/business/media/web/photos/pool-a.webp', output_hash: 'oh', width: 10, height: 10, bytes: 10, kind: 'photo' }],
        excluded: [],
      }));

      const assign = Bun.spawnSync(
        ['bun', ISA_SCRIPT, 'assign', '--compositions', compositions,
          '--writer-manifest', path.join(writerDir, 'manifest.yaml'),
          '--secondary', secondary],
        { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' },
      );
      expect(assign.exitCode, 'assign failed: ' + assign.stderr.toString()).toBe(0);
      const manifest = JSON.parse(fs.readFileSync(path.join(compositions, 'assignment-manifest.json'), 'utf8')) as {
        slots: { page: string; section: string; slot: string; assigned: { source_identity: string; derivative_hash: string; pool_revision: string } }[];
      };
      const shotSlots = manifest.slots.filter((s) => s.slot === 'shot');
      expect(shotSlots).toHaveLength(2);
      expect(shotSlots.every((s) => s.assigned.pool_revision === 'reviewed')).toBe(true);
      expect(shotSlots.every((s) => s.assigned.source_identity === shotA)).toBe(true);

      const membersFile = path.join(tmp, 'members.json');
      fs.writeFileSync(membersFile, JSON.stringify(['alpha', 'beta']));
      const extracted = runExtract({
        family: 'services', composition: servicePath, membersFile,
        writerManifest: path.join(writerDir, 'manifest.yaml'), writer: writerDir, out: project,
        siteMediaMap: writeMediaMapStub(tmp, { [shotA]: { url: '/media/shared-shot.webp' } }),
        componentMap: PACK_COMPONENT_MAP,
      });
      expect(extracted.code, extracted.output).toBe(0);
      const expectedImages: Record<string, { slot: string; alt: string; src: string; source: string }[]> = {
        alpha: [{ slot: 'shot', alt: 'alpha shot', src: '/media/shared-shot.webp', source: 'composition' }],
        beta: [{ slot: 'shot', alt: 'beta shot', src: '/media/shared-shot.webp', source: 'composition' }],
      };
      for (const member of ['alpha', 'beta']) {
        const data = JSON.parse(fs.readFileSync(path.join(project, 'src', 'data', 'services', member + '.json'), 'utf8')) as
          { sections: Record<string, { images?: { slot: string; alt: string; src: string; source: string }[] }> };
        expect(data.sections.hero?.images).toEqual(expectedImages[member]);
        // Emulate wiring: the shared image resolves to one published URL on both members.
        data.sections.hero!.images = expectedImages[member]!.map((im) => ({ slot: im.slot, src: '/media/shared-shot.webp', alt: im.alt, source: 'composition' }));
        fs.writeFileSync(path.join(project, 'src', 'data', 'services', member + '.json'), JSON.stringify(data, null, 2));
      }

      const recheck = Bun.spawnSync(
        ['bun', ISA_SCRIPT, 'check', '--compositions', compositions, '--data', path.join(project, 'src', 'data'), '--pool-map', poolMap],
        { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' },
      );
      expect(recheck.exitCode, 'check output: ' + recheck.stdout.toString()).toBe(0);
      expect(JSON.parse(recheck.stdout.toString())).toEqual([]);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

const ISA_EXTRACT = path.join(REPO_ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'extract-template-family.ts');

// Runs the real template extraction: members carry per-entity images[]
// resolved from the assignment manifest; the shared template composition
// never contributes a media_path.
const runExtract = (args: {
  family: string; composition: string; membersFile: string;
  writerManifest: string; writer: string; out: string;
  siteMediaMap: string; componentMap: string;
}): { code: number; output: string } => {
  const proc = Bun.spawnSync(
    ['bun', ISA_EXTRACT, '--family', args.family, '--composition', args.composition,
      '--members', args.membersFile, '--writer-manifest', args.writerManifest,
      '--writer', args.writer, '--site-media-map', args.siteMediaMap,
      '--component-map', args.componentMap, '--out', args.out],
    { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' },
  );
  return { code: proc.exitCode, output: proc.stdout.toString() + proc.stderr.toString() };
};

// The fold resolves assigned identities through a site media map entry.
const writeMediaMapStub = (dir: string, entries: Record<string, { url: string }>): string => {
  const file = path.join(dir, 'site-media-map.json');
  fs.writeFileSync(file, JSON.stringify({
    $schema: 'site-media-map-v1', entries, video_groups: {}, files: {},
  }));
  return file;
};
const PACK_COMPONENT_MAP = path.join(ISA_DIR, 'pack', 'component-library', '_component-map.json');

// Emulates the image-prop-wiring translation (media_path -> public src) so the
// extracted member data reaches the wired shape the pre-assembly check audits.
const wireExtractedImages = (project: string, family: string, page: string,
  sectionId: string, mediaPath: string): { image: { slot: string; src: string; alt: string; source: string }; asset: string } => {
  const asset = path.join(project, 'public', 'images', page + '.jpg');
  fs.mkdirSync(path.dirname(asset), { recursive: true });
  fs.copyFileSync(mediaPath, asset);
  const dataPath = path.join(project, 'src', 'data', family, page + '.json');
  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as
    { sections: Record<string, { images?: { slot: string; media_path?: string; src: string; alt: string; source: string }[]; component?: string; image?: { slot: string; src: string; alt: string; source: string } }> };
  const images = data.sections[sectionId]!.images!.map((im) => ({
    slot: im.slot, src: '/images/' + page + '.jpg', alt: 'Assigned service photo', source: 'composition',
  }));
  data.sections[sectionId]!.images = images;
  data.sections[sectionId]!.image = images[0];
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
  return { image: images[0]!, asset };
};

test('recorded template repair passes pre-assembly only with its assigned slot and bytes', async () => {
  const rec = path.join(ISA_DIR, 'recordings', 'repair');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'isa-repair-recheck-'));
  try {
    const compositions = path.join(tmp, 'compositions');
    const project = path.join(tmp, 'project');
    const writerDir = path.join(tmp, 'writer');
    fs.mkdirSync(path.join(compositions, 'templates'), { recursive: true });
    const composition = path.join(compositions, 'templates', 'service.json');
    const repaired = JSON.parse(fs.readFileSync(path.join(rec, 'output', 'templates', 'service.json'), 'utf8')) as {
      pages: string[];
      contentArea: {
        sections: {
          consumer: string; component: string; content_mapping: string;
          images?: { slot: string; media_path?: string }[];
        }[];
      };
    };
    // C3: the repaired shared template section never carries one entity's
    // media_path; member bindings live only in the assignment manifest.
    const section = repaired.contentArea.sections[0]!;
    expect((section.images ?? []).every((im) => im.media_path === undefined)).toBe(true);
    const manifest = JSON.parse(fs.readFileSync(path.join(rec, 'inputs', 'assignment-manifest.json'), 'utf8')) as {
      slots: { page: string; section: string; slot: string; assigned: { source_identity: string } }[];
    };
    fs.writeFileSync(path.join(compositions, 'assignment-manifest.json'), JSON.stringify({
      slots: manifest.slots.filter((slot) => repaired.pages.includes(slot.page)),
    }));
    const page = repaired.pages[0]!;
    const assigned = manifest.slots.find((slot) => slot.page === page && slot.section === section.consumer)!;
    const alt = 'Assigned service photo';
    // Add the current derivation inputs only to the temporary composition.
    fs.writeFileSync(composition, JSON.stringify({
      ...repaired,
      contentArea: {
        ...repaired.contentArea,
        sections: [{
          ...section,
          binding: {
            consumer_id: section.consumer,
            sources: [section.content_mapping],
            component: section.component,
            props: {
              heading: { ref: section.content_mapping },
              content: { ref: section.content_mapping },
            },
            shown: ['content'],
          },
          images: [{ slot: assigned.slot, by_page: { [page]: { alt } } }],
        }],
      },
    }));
    // Real extraction resolves the member's images[] from the manifest.
    fs.mkdirSync(path.join(writerDir, 'pages'), { recursive: true });
    fs.writeFileSync(path.join(writerDir, 'pages', page + '.md'),
      '# ' + page + '\n\n<!-- section: ' + section.consumer + ' -->\nService copy.\n');
    const writerManifest = path.join(writerDir, 'manifest.yaml');
    fs.writeFileSync(writerManifest, 'units:\n  - unit_id: ' + page + '\n    unit_type: service-page\n    path: pages/' + page + '.md\n    route: /' + page + '/\n    status: complete\n');
    const membersFile = path.join(writerDir, 'members.json');
    fs.writeFileSync(membersFile, JSON.stringify([page]));
    const extracted = runExtract({
      family: 'services', composition,
      membersFile, writerManifest, writer: writerDir, out: project,
      siteMediaMap: writeMediaMapStub(tmp, { [assigned.assigned.source_identity]: { url: '/images/' + page + '.jpg' } }),
      componentMap: path.join(rec, 'inputs', 'component-map.json'),
    });
    expect(extracted.code, extracted.output).toBe(0);
    const memberData = JSON.parse(fs.readFileSync(path.join(project, 'src', 'data', 'services', page + '.json'), 'utf8')) as
      { sections: Record<string, { images?: { slot: string; src: string; alt: string; source: string }[] }> };
    expect(memberData.sections[section.consumer]!.images).toEqual([{ slot: assigned.slot, src: '/images/' + page + '.jpg', alt, source: 'composition' }]);
    const bytes = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#112233' } }).jpeg().toBuffer();
    const source = path.join(tmp, assigned.assigned.source_identity);
    fs.mkdirSync(path.dirname(source), { recursive: true });
    fs.writeFileSync(source, bytes);
    const { asset } = wireExtractedImages(project, 'services', page, section.consumer, source);
    fs.mkdirSync(project, { recursive: true });
    // Coverage resolves declared members through .page-map.json by unit_id.
    fs.writeFileSync(path.join(project, '.page-map.json'), JSON.stringify(repaired.pages.map((slug) => ({
      route: `/services/${slug}/`, unit_id: slug,
      data_file: `src/data/services/${slug}.json`, template: 'service', sources: [],
    }))));
    fs.copyFileSync(path.join(rec, 'inputs', 'component-map.json'), path.join(project, '_component-map.json'));
    const verify = (): { exitCode: number; output: string } => {
      const proc = Bun.spawnSync(['node', path.join(REPO_ROOT, '.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js'),
        '--project-path', project, '--composition-maps-path', compositions], { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' });
      return { exitCode: proc.exitCode, output: proc.stdout.toString() + proc.stderr.toString() };
    };
    // One verify respawn kept for the mechanism the ISA checker cannot prove:
    // a manifest-bound public asset missing its bytes. The wired-complete and
    // IMAGE_SLOT_UNASSIGNED lanes duplicate the ISA check (--data) already run
    // real in the two-member test below.
    fs.unlinkSync(asset);
    const missingBytes = verify();
    expect(missingBytes.exitCode).toBe(1);
    expect(missingBytes.output).toContain('IMAGE_PROP_ASSET_MISSING');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// C3 + C7: two template members carry distinct by_page fills end to end —
// assign, real extraction, wired recheck, then a second audit where the
// members keep their own reviewed identities.
test('two-member template family binds distinct fills through assignment, extraction and re-audit', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'isa-two-member-'));
  try {
    const compositions = path.join(tmp, 'compositions');
    const writerDir = path.join(tmp, 'content');
    fs.cpSync(path.join(ISA_DIR, 'pack', 'compositions'), compositions, { recursive: true });
    fs.cpSync(path.join(ISA_DIR, 'pack', 'content'), writerDir, { recursive: true });
    // Grow the family to two members; the pack's by_page carries plumbing,
    // add heating's fill + bytes under the pack-staged .spec tree.
    const service = path.join(compositions, 'templates', 'service.json');
    const template = JSON.parse(fs.readFileSync(service, 'utf8')) as {
      pages: string[];
      contentArea: { sections: { images?: { by_page?: Record<string, { media_path: string; alt?: string }> }[] }[] };
    };
    template.pages = ['heating', 'plumbing'];
    const heroImages = template.contentArea.sections[0]!.images!;
    heroImages[0]!.by_page = {
      ...heroImages[0]!.by_page,
      heating: { media_path: '/.spec/shared/business/media/photos/heating-team.jpg', alt: 'Heating crew photo' },
    };
    fs.writeFileSync(service, JSON.stringify(template, null, 2));
    const heatingBytes = path.join(compositions, '.spec', 'shared', 'business', 'media', 'photos', 'heating-team.jpg');
    fs.mkdirSync(path.dirname(heatingBytes), { recursive: true });
    fs.writeFileSync(heatingBytes, 'heating-team-bytes');
    for (const member of ['plumbing', 'heating']) {
      fs.writeFileSync(path.join(writerDir, 'pages', member + '.md'),
        '# ' + member + '\n\n<!-- section: hero -->\nService copy for ' + member + '.\n');
    }
    const manifestYaml = [
      'units:',
      ...['about', 'home'].flatMap((id) => [
        `  - unit_id: ${id}`, '    unit_type: core-page', `    path: pages/${id}.md`, `    route: /${id}/`, '    status: complete', '    page_type: custom',
      ]),
      ...['plumbing', 'heating'].flatMap((id) => [
        `  - unit_id: ${id}`, '    unit_type: service-page', `    path: pages/${id}.md`, `    route: /${id}/`, '    status: complete', '    page_type: service',
      ]),
    ].join('\n') + '\n';
    fs.writeFileSync(path.join(writerDir, 'manifest.yaml'), manifestYaml);
    const poolMap = path.join(tmp, 'photo-map.json');
    fs.writeFileSync(poolMap, JSON.stringify({
      revision: 'isa-pool-r2',
      recipe_version: '1',
      entries: ['a', 'b', 'c', 'd'].map((n) => ({
        source_path: `.spec/shared/business/media/photos/${n}.jpg`,
        source_hash: `sh-${n}`,
        output_path: `.spec/shared/business/media/web/photos/${n}.webp`,
        output_hash: `oh-${n}`,
        width: 10, height: 10, bytes: 10, kind: 'photo',
      })),
      excluded: [],
    }));
    const secondary = path.join(compositions, '_secondary-units.txt');
    const assign = Bun.spawnSync(
      ['bun', ISA_SCRIPT, 'assign', '--compositions', compositions,
        '--writer-manifest', path.join(writerDir, 'manifest.yaml'),
        '--secondary', secondary],
      { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' },
    );
    expect(assign.exitCode, 'assign failed: ' + assign.stderr.toString()).toBe(0);
    const manifest = JSON.parse(fs.readFileSync(path.join(compositions, 'assignment-manifest.json'), 'utf8')) as {
      slots: { page: string; section: string; slot: string; assigned: { source_identity: string; pool_revision: string } }[];
    };
    const entitySlots = manifest.slots.filter((s) => s.page === 'plumbing' || s.page === 'heating');
    expect(entitySlots).toHaveLength(2);
    const identities = new Set(entitySlots.map((s) => s.assigned.source_identity));
    expect(identities.size).toBe(2);
    expect(entitySlots.every((s) => s.assigned.pool_revision === 'reviewed')).toBe(true);
    // Documented repair contract: the shared template section gains no
    // media_path (missing-slots.md TEMPLATE rule); the manifest is the fill.
    const repaired = JSON.parse(fs.readFileSync(service, 'utf8')) as {
      contentArea: { sections: { images?: { media_path?: string }[] }[] };
    };
    expect(repaired.contentArea.sections.every((s) => (s.images ?? []).every((im) => im.media_path === undefined))).toBe(true);
    // Real extraction carries each member's own assignment.
    const project = path.join(tmp, 'project');
    const membersFile = path.join(writerDir, 'members.json');
    fs.writeFileSync(membersFile, JSON.stringify(['heating', 'plumbing']));
    const memberSrc = (member: string): string => '/images/' + member + '.jpg';
    const extracted = runExtract({
      family: 'services', composition: service, membersFile,
      writerManifest: path.join(writerDir, 'manifest.yaml'), writer: writerDir, out: project,
      siteMediaMap: writeMediaMapStub(tmp, Object.fromEntries(
        entitySlots.map((s) => [s.assigned.source_identity, { url: memberSrc(s.page) }]))),
      componentMap: PACK_COMPONENT_MAP,
    });
    expect(extracted.code, extracted.output).toBe(0);
    const memberAlt: Record<string, string> = { plumbing: 'Plumbing crew photo', heating: 'Heating crew photo' };
    for (const member of ['plumbing', 'heating']) {
      const slot = entitySlots.find((s) => s.page === member)!;
      const data = JSON.parse(fs.readFileSync(path.join(project, 'src', 'data', 'services', member + '.json'), 'utf8')) as
        { sections: Record<string, { images?: { slot: string; src: string; alt: string; source: string }[] }> };
      expect(data.sections[slot.section]!.images).toEqual([{ slot: slot.slot, src: memberSrc(member), alt: memberAlt[member], source: 'composition' }]);
    }
    // Wired shape reaches the pre-assembly check clean and distinct.
    for (const member of ['plumbing', 'heating']) {
      const slot = entitySlots.find((s) => s.page === member)!;
      const asset = path.join(project, 'public', 'images', member + '.jpg');
      fs.mkdirSync(path.dirname(asset), { recursive: true });
      fs.writeFileSync(asset, 'bytes-' + member);
      const dataPath = path.join(project, 'src', 'data', 'services', member + '.json');
      const data = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as
        { sections: Record<string, { images: { slot: string; media_path?: string; src: string; alt: string; source: string }[]; image?: { slot: string; src: string; alt: string; source: string } }> };
      data.sections[slot.section]!.images = [{ slot: slot.slot, src: '/images/' + member + '.jpg', alt: member, source: 'composition' }];
      data.sections[slot.section]!.image = data.sections[slot.section]!.images[0];
      fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
    }
    const recheck = Bun.spawnSync(
      ['bun', ISA_SCRIPT, 'check', '--compositions', compositions, '--data', path.join(project, 'src', 'data'), '--pool-map', poolMap],
      { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' },
    );
    const recheckGaps = JSON.parse(recheck.stdout.toString()) as { page: string; code: string }[];
    expect(recheckGaps.filter((g) => g.page === 'plumbing' || g.page === 'heating')).toEqual([]);
    // Re-entered audit: assign again on the same tree; the members still hold
    // distinct picks, and no shared sample converts into reviewed entries.
    const secondAssign = Bun.spawnSync(
      ['bun', ISA_SCRIPT, 'assign', '--compositions', compositions,
        '--writer-manifest', path.join(writerDir, 'manifest.yaml'),
        '--secondary', secondary],
      { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' },
    );
    expect(secondAssign.exitCode, 're-assign failed: ' + secondAssign.stderr.toString()).toBe(0);
    const audit = Bun.spawnSync(
      ['bun', ISA_SCRIPT, 'check', '--compositions', compositions, '--data', path.join(project, 'src', 'data'), '--pool-map', poolMap],
      { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' },
    );
    const auditGaps = JSON.parse(audit.stdout.toString()) as { page: string; section: string; code: string }[];
    const entityGaps = auditGaps.filter((g) => g.page === 'plumbing' || g.page === 'heating');
    expect(entityGaps).toEqual([]);
    const reManifest = JSON.parse(fs.readFileSync(path.join(compositions, 'assignment-manifest.json'), 'utf8')) as {
      slots: { page: string; assigned: { source_identity: string; pool_revision: string } }[];
    };
    const reEntity = reManifest.slots.filter((s) => s.page === 'plumbing' || s.page === 'heating');
    expect(new Set(reEntity.map((s) => s.assigned.source_identity)).size).toBe(2);
    expect(reEntity.every((s) => s.assigned.pool_revision === 'reviewed')).toBe(true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }

});

describe('media intake spine', () => {
  // Stage 4 (mockup bundle): the four recorded sessions replay as evidence —
  // dispatch skill, declared-skill tier pin, no binary Write/Edit in a
  // design-variant-batch lane — and the recorded delivery replays through the
  // real chain: recorded sources feed runPhotoIntake, the recorded assets
  // tree feeds stageMockupBundle, the adapter verifies staged bytes, and the
  // recorded pages' asset references are validated against the bundle.
  interface MockupSession {
    session_id: string;
    dispatch: {
      session_id: string;
      skill: string;
      handoff_path: string;
      tool_use_id: string;
      agent_id: string;
      child_transcript_path: string;
      dispatched_at: string;
      stopped_at: string;
    };
    tier_check: { pass: boolean; failure: string | null; model: string; effort: string };
  }

  interface WalkJson {
    stages: { name: string; session_id: string; skill: string }[];
    folders: { name: string; page: string; staged_files: string[] }[];
    all_tier_pass: boolean;
  }

  interface VideoWalkJson {
    stages: { name: string; session_id: string; skill: string }[];
    video_uses: { use_id: string; role: VideoRole }[];
    all_tier_pass: boolean;
  }

  const STAGE4_SESSIONS: { dir: string; skill: string; binaryScan: boolean }[] = [
    { dir: 'mockups-prep', skill: 'design-create-mockup', binaryScan: false },
    { dir: 'mockups-b1', skill: 'design-variant-batch', binaryScan: true },
    { dir: 'mockups-b2', skill: 'design-variant-batch', binaryScan: true },
    { dir: 'mockups-finalize', skill: 'design-create-mockup', binaryScan: false }
  ];

  const readMockupSession = (recordingsDir: string, dir: string): MockupSession =>
    JSON.parse(fs.readFileSync(path.join(recordingsDir, dir, 'session.json'), 'utf8')) as MockupSession;

  const readMockupTranscript = (recordingsDir: string, dir: string): TranscriptEntry[] =>
    fs.readFileSync(path.join(recordingsDir, dir, 'transcript.jsonl'), 'utf8')
      .split('\n')
      .filter((line) => line.trim() !== '')
      .map((line) => JSON.parse(line) as TranscriptEntry);

  const copyDirContents = (src: string, dest: string): void => {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      const from = path.join(src, entry.name);
      const to = path.join(dest, entry.name);
      if (entry.isDirectory()) copyDirContents(from, to);
      else if (entry.isFile()) fs.copyFileSync(from, to);
    }
  };

  const copyInto = (src: string, dest: string): void => {
    if (fs.statSync(src).isDirectory()) {
      copyDirContents(src, dest);
      return;
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  };

  // Every local asset reference in a page: src/href/poster/action attrs,
  // srcset candidates, url(...) — remote, data, tel/mailto and pure-fragment
  // refs excluded, query/hash stripped. Route-style refs (a trailing '/')
  // are internal navigation the recorded variant may legitimately carry — the
  // mockup bundle ships no sibling routes, so they are not asset refs.
  const pageAssetRefs = (html: string): string[] => {
    const refs = new Set<string>();
    for (const m of html.matchAll(/(?:src|href|poster|action)\s*=\s*["']([^"']+)["']/gi)) refs.add(m[1]);
    for (const m of html.matchAll(/srcset\s*=\s*["']([^"']+)["']/gi)) {
      for (const part of m[1].split(',')) refs.add(part.trim().split(/\s+/)[0]);
    }
    for (const m of html.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) refs.add(m[1]);
    return [...refs]
      .filter((ref) => !/^(https?:|data:|mailto:|tel:|#|\/\/)/i.test(ref))
      .map((ref) => ref.split(/[?#]/)[0])
      .filter((ref) => ref !== '' && !ref.endsWith('/'));
  };

  // Connected check (F1): every local reference resolves inside the bundle,
  // and every assets/… reference names a provenance delivered_path whose
  // bytes the adapter already verified.
  const pageRefViolations = (html: string, htmlDir: string, bundleDir: string, deliveredPaths: Set<string>): string[] => {
    const violations: string[] = [];
    for (const ref of pageAssetRefs(html)) {
      const abs = path.resolve(htmlDir, ref);
      if (abs !== bundleDir && !abs.startsWith(bundleDir + path.sep)) {
        violations.push(ref + ' escapes the bundle');
        continue;
      }
      const rel = path.relative(bundleDir, abs).split(path.sep).join('/');
      if (rel.startsWith('assets/')) {
        if (!deliveredPaths.has(rel)) violations.push(ref + ' is not provenance-bound in the bundle');
      } else if (!fs.existsSync(abs)) {
        violations.push(ref + ' does not resolve inside the bundle');
      }
    }
    return violations;
  };

  // The recorded delivery staged into a fresh bundle: intake runs real over
  // the committed source pool, the committed shared assets tree is the
  // pre-staged input, and the adapter verifies the result. Staged once per
  // process; the stage-4 tests below only read or append to it.
  const stageRecordedDelivery = async (specRoot: string): Promise<{ bundleDir: string; provenanceFiles: BundleFileEntry[]; recorded: { files: BundleFileEntry[] } }> => {
    const recorded = JSON.parse(fs.readFileSync(path.join(MOCKUP_DELIVERY, 'assets', RECORDED_PROVENANCE), 'utf8')) as { files: BundleFileEntry[] };
    copyDirContents(path.join(MOCKUP_DELIVERY, 'sources'), path.join(specRoot, SOURCE_PHOTOS_REL));
    await runPhotoIntake(specRoot);
    const bundleDir = path.join(specRoot, 'mockups', 'recorded-delivery');
    for (const name of fs.readdirSync(path.join(MOCKUP_DELIVERY, 'assets'))) {
      if (name === RECORDED_PROVENANCE) continue;
      copyInto(path.join(MOCKUP_DELIVERY, 'assets', name), path.join(bundleDir, 'assets', name));
    }
    await stageMockupBundle(specRoot, bundleDir);
    const provenance = JSON.parse(fs.readFileSync(path.join(bundleDir, 'assets', 'provenance.json'), 'utf8')) as { files: BundleFileEntry[] };
    return { bundleDir, provenanceFiles: provenance.files, recorded };
  };

  const verifyRecordedPool = (liveMap: PhotoMap, recordedFiles: BundleFileEntry[]): void => {
    const poolFiles: BundleFileEntry[] = recordedFiles.filter((file) => file.kind === 'photo' || file.kind === 'logo');
    expect(liveMap.entries).toHaveLength(poolFiles.length);
    for (const entry of liveMap.entries) {
      const deliveredPath: string = 'assets/photos/' + path.posix.relative(MANAGED_PHOTOS_REL, entry.output_path);
      const provEntry: BundleFileEntry | undefined = poolFiles.find((file) => file.delivered_path === deliveredPath);
      expect(provEntry, entry.output_path + ' reproduced in recorded provenance').toBeDefined();
      expect(provEntry!.derivative_hash).toBe(entry.output_hash);
    }
  };

  // Same extension contract record-mockup-bundle.ts scans with: every staged
  // type minus text types, plus .svg (binary-shaped to the write gate).
  const BINARY_WRITE_EXTS = new Set(
    Object.keys(LENS_MOCKUP_CONTENT_TYPES)
      .filter((ext) => !['.html', '.css', '.js', '.mjs', '.json', '.vtt'].includes(ext))
      .concat(['.svg'])
  );

  const binaryWriteHits = (recordingsDir: string, dir: string): string[] => {
    const hits: string[] = [];
    for (const entry of readMockupTranscript(recordingsDir, dir)) {
      if (entry.type !== 'assistant') continue;
      const content = (entry.message as { content?: unknown } | undefined)?.content;
      if (!Array.isArray(content)) continue;
      for (const block of content) {
        if (typeof block !== 'object' || block === null) continue;
        const b = block as { type?: unknown; name?: unknown; input?: unknown };
        if (b.type !== 'tool_use' || (b.name !== 'Write' && b.name !== 'Edit' && b.name !== 'NotebookEdit')) continue;
        const filePath = (b.input as { file_path?: unknown } | undefined)?.file_path;
        if (typeof filePath !== 'string') continue;
        const ext = path.posix.extname(filePath.split('?')[0]).toLowerCase();
        if (BINARY_WRITE_EXTS.has(ext)) hits.push(String(b.name) + ' ' + filePath);
      }
    }
    return hits;
  };

  describe('stage 4: mockup bundle', () => {
    const sessions = new Map(STAGE4_SESSIONS.map((s) => [s.dir, readMockupSession(MOCKUP_RECORDINGS, s.dir)]));
    const walk = JSON.parse(fs.readFileSync(path.join(MOCKUP_EVIDENCE, 'walk.json'), 'utf8')) as WalkJson;

    let delivery: ReturnType<typeof stageRecordedDelivery> | null = null;
    const recordedDelivery = (): ReturnType<typeof stageRecordedDelivery> => {
      if (delivery === null) {
        const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'media-spine-stage4-'));
        delivery = stageRecordedDelivery(specRoot);
      }
      return delivery;
    };

    test('each recorded session parses, dispatched the stage skill, and passes its tier pin', () => {
      for (const { dir, skill } of STAGE4_SESSIONS) {
        const session = sessions.get(dir)!;
        expect(session.dispatch.skill, dir + ' dispatch skill').toBe(skill);
        const entries = readMockupTranscript(MOCKUP_RECORDINGS, dir);
        const assistants = entries.filter((entry) => entry.type === 'assistant');
        expect(assistants.length, dir + ' has assistant entries').toBeGreaterThan(0);
        // Each recording is checked at the pin it was captured at (tier_check), not the live pin.
        const pin = { model: session.tier_check.model, effort: session.tier_check.effort };
        expect(session.tier_check.pass, dir + ' recorded tier pass').toBe(true);
        const tier = checkChildTier(
          session.dispatch,
          { path: session.dispatch.child_transcript_path, entries },
          pin
        );
        expect(tier.pass, dir + ' tier check vs recorded pin: ' + String(tier.failure)).toBe(true);
      }
      expect(walk.all_tier_pass).toBe(true);
      expect(walk.stages.map((s) => s.name)).toEqual(STAGE4_SESSIONS.map((s) => s.dir));
      for (const stage of walk.stages) {
        const session = sessions.get(stage.name)!;
        expect(stage.session_id).toBe(session.session_id);
        expect(stage.skill).toBe(session.dispatch.skill);
      }
    });

    test('no Write/Edit in a design-variant-batch transcript targets a binary extension', () => {
      for (const { dir, binaryScan } of STAGE4_SESSIONS) {
        if (!binaryScan) continue;
        expect(binaryWriteHits(MOCKUP_RECORDINGS, dir), dir + ' binary write calls').toEqual([]);
      }
    });

    test('connected replay: recorded sources and assets reproduce the recorded delivery; recorded pages resolve inside it', async () => {
      const { bundleDir, provenanceFiles, recorded } = await recordedDelivery();
      const specRoot = path.resolve(bundleDir, '..', '..');

      // Stage 1 reproduces the recorded pool: each map output basename lands
      // in the recorded provenance with the same derivative hash.
      const liveMap = JSON.parse(fs.readFileSync(path.join(specRoot, PHOTO_MAP_REL), 'utf8')) as PhotoMap;
      verifyRecordedPool(liveMap, recorded.files);
      // F4: the staged assets carry the brand logo as a plain asset beside the
      // pool entries (a fresh capture map includes it through the same path).
      expect(provenanceFiles.some((file) => file.delivered_path === 'assets/logo.svg' && file.kind === 'asset')).toBe(true);

      const recordedPoolFiles: BundleFileEntry[] = recorded.files.filter((file) => file.kind === 'photo' || file.kind === 'logo');
      const poolPaths: Set<string> = new Set(recordedPoolFiles.map((file) => file.delivered_path));
      const fixtureAssets: string = path.join(MOCKUP_DELIVERY, 'assets');
      const assetEntries: BundleFileEntry[] = fs.readdirSync(fixtureAssets, { recursive: true })
        .map((entry) => 'assets/' + String(entry).split(path.sep).join('/'))
        .filter((rel) => rel !== 'assets/' + RECORDED_PROVENANCE && !poolPaths.has(rel)
          && fs.statSync(path.join(MOCKUP_DELIVERY, rel)).isFile())
        .map((rel) => ({
          delivered_path: rel,
          source_path: rel,
          derivative_hash: createHash('sha256').update(fs.readFileSync(path.join(MOCKUP_DELIVERY, rel))).digest('hex'),
          kind: 'asset',
        }));
      const expected: BundleFileEntry[] = [...recordedPoolFiles, ...assetEntries];
      const byPath = (files: BundleFileEntry[]): Map<string, BundleFileEntry> => new Map(files.map((file) => [file.delivered_path, file]));
      const stagedByPath: Map<string, BundleFileEntry> = byPath(provenanceFiles);
      expect(stagedByPath).toEqual(byPath(expected));
      for (const file of recorded.files) expect(stagedByPath.get(file.delivered_path)).toEqual(file);

      // Provenance covers every file under assets/ (except provenance.json).
      const stagedFiles = fs.readdirSync(path.join(bundleDir, 'assets'), { recursive: true })
        .map((entry) => 'assets/' + String(entry).split(path.sep).join('/'))
        .filter((rel) => rel !== 'assets/provenance.json' && fs.statSync(path.join(bundleDir, rel)).isFile());
      expect(new Set(provenanceFiles.map((f) => f.delivered_path))).toEqual(new Set(stagedFiles));

      // The adapter verifies every staged byte and returns them.
      const resolved = resolveReviewedBundle(bundleDir);
      const verified = new Map(resolved.files.map((f) => [f.delivered_path, f.bytes]));
      expect([...verified.keys()].sort()).toEqual(provenanceFiles.map((f) => f.delivered_path).sort());
      for (const f of resolved.files) {
        expect(f.bytes).toEqual(fs.readFileSync(path.join(bundleDir, f.delivered_path)));
      }

      // Each recorded page's local refs resolve inside the bundle; every
      // assets/… ref names a provenance-bound delivered_path.
      const deliveredPaths = new Set(verified.keys());
      for (const page of fs.readdirSync(path.join(MOCKUP_DELIVERY, 'pages')).filter((n) => n.endsWith('.html'))) {
        const html = fs.readFileSync(path.join(MOCKUP_DELIVERY, 'pages', page), 'utf8');
        const dest = path.join(bundleDir, page);
        fs.writeFileSync(dest, html);
        expect(pageAssetRefs(html).length, page + ' carries local refs').toBeGreaterThan(0);
        expect(pageRefViolations(html, bundleDir, bundleDir, deliveredPaths), page + ' violations').toEqual([]);
      }
    }, { timeout: 120000 });

    test('connected replay goes red: a recorded page rewritten to an unstaged photo ref fails the same validation', async () => {
      const { bundleDir, provenanceFiles } = await recordedDelivery();
      const verified = new Set(resolveReviewedBundle(bundleDir).files.map((f) => f.delivered_path));
      const page = 'variant-01-harbor-ledger.html';
      const original = fs.readFileSync(path.join(MOCKUP_DELIVERY, 'pages', page), 'utf8');
      const photoRef = provenanceFiles.find((f) => f.kind === 'photo')!.delivered_path;
      const mutated = original.replace(photoRef, 'assets/photos/does-not-exist.webp');
      expect(mutated).not.toBe(original);
      const dest = path.join(bundleDir, 'broken-' + page);
      fs.writeFileSync(dest, mutated);
      const violations = pageRefViolations(mutated, bundleDir, bundleDir, verified);
      expect(violations.some((v) => v.includes('assets/photos/does-not-exist.webp'))).toBe(true);
    }, { timeout: 120000 });

    test('recorded walk: every folder stages under assets/ and no mount log escapes its folder prefix', () => {
      expect(walk.folders.length).toBeGreaterThan(0);
      for (const folder of walk.folders) {
        expect(folder.staged_files.length).toBeGreaterThan(0);
        for (const rel of folder.staged_files) {
          expect(rel.startsWith('assets/'), folder.name + ' staged ' + rel).toBe(true);
        }
        const logAbs = path.join(MOCKUP_EVIDENCE, 'server-logs', folder.name + '.json');
        expect(fs.existsSync(logAbs), folder.name + ' server log committed').toBe(true);
        const log = JSON.parse(fs.readFileSync(logAbs, 'utf8')) as {
          folder: string;
          mounts: { mount: string; page: string; requests: { path: string; status: number }[] }[];
        };
        expect(log.folder).toBe(folder.name);
        expect(log.mounts.map((m) => m.mount).sort()).toEqual(['prefixed', 'root']);
        for (const mount of log.mounts) {
          const prefix = mount.page.slice(0, mount.page.length - path.posix.basename(mount.page).length);
          expect(prefix.endsWith('/' + folder.name + '/'), mount.mount + ' prefix ' + prefix).toBe(true);
          for (const request of mount.requests) {
            if (path.posix.basename(request.path) === 'favicon.ico') continue;
            expect(request.path.startsWith(prefix), mount.mount + ' escape ' + request.path).toBe(true);
          }
        }
      }
    });
  });

  // Stage 5 (video group): the four recorded sessions replay as evidence —
  // dispatch skill, declared-skill tier pin, no binary Write/Edit in a
  // design-variant-batch lane — and the recorded delivery replays through the
  // real chain: the committed media tree (sources, video-uses, managed pools
  // with photo-map and video-map) feeds stageMockupBundle as-is, provenance
  // carries the typed video_groups, the adapter verifies every group member's
  // bytes, and the recorded pages' video references resolve to staged paths.
  describe('stage 5: video group', () => {
    const sessions = new Map(STAGE4_SESSIONS.map((s) => [s.dir, readMockupSession(VIDEO_RECORDINGS, s.dir)]));
    const walk = JSON.parse(fs.readFileSync(path.join(VIDEO_EVIDENCE, 'walk.json'), 'utf8')) as VideoWalkJson;
    const seededUses = JSON.parse(fs.readFileSync(path.join(VIDEO_DELIVERY, 'media', 'video-uses.json'), 'utf8')) as {
      uses: { use_id: string; role: VideoRole; text_alternative: string }[];
    };
    const recorded = JSON.parse(fs.readFileSync(path.join(VIDEO_DELIVERY, 'assets', RECORDED_PROVENANCE), 'utf8')) as {
      files: BundleFileEntry[];
      video_groups: VideoGroup[];
    };

    test('each recorded session parses, dispatched the stage skill, and passes its tier pin', () => {
      for (const { dir, skill } of STAGE4_SESSIONS) {
        expect(fs.existsSync(path.join(VIDEO_RECORDINGS, dir, 'session.json')), dir + ' session.json committed').toBe(true);
        const session = sessions.get(dir)!;
        expect(session.dispatch.skill, dir + ' dispatch skill').toBe(skill);
        const entries = readMockupTranscript(VIDEO_RECORDINGS, dir);
        const assistants = entries.filter((entry) => entry.type === 'assistant');
        expect(assistants.length, dir + ' has assistant entries').toBeGreaterThan(0);
        // Each recording is checked at the pin it was captured at (tier_check), not the live pin.
        const pin = { model: session.tier_check.model, effort: session.tier_check.effort };
        expect(session.tier_check.pass, dir + ' recorded tier pass').toBe(true);
        const tier = checkChildTier(
          session.dispatch,
          { path: session.dispatch.child_transcript_path, entries },
          pin
        );
        expect(tier.pass, dir + ' tier check vs recorded pin: ' + String(tier.failure)).toBe(true);
      }
      expect(walk.all_tier_pass).toBe(true);
      expect(walk.stages.map((s) => s.name)).toEqual(STAGE4_SESSIONS.map((s) => s.dir));
      for (const stage of walk.stages) {
        const session = sessions.get(stage.name)!;
        expect(stage.session_id).toBe(session.session_id);
        expect(stage.skill).toBe(session.dispatch.skill);
      }
      expect(walk.video_uses).toEqual([
        { use_id: 'bg-loop', role: 'background' },
        { use_id: 'intro-clip', role: 'content' },
        { use_id: 'silent-tour', role: 'content' }
      ]);
    });

    test('no Write/Edit in a design-variant-batch transcript targets a binary extension', () => {
      for (const { dir, binaryScan } of STAGE4_SESSIONS) {
        if (!binaryScan) continue;
        expect(binaryWriteHits(VIDEO_RECORDINGS, dir), dir + ' binary write calls').toEqual([]);
      }
    });

    test('connected replay: the recorded media tree reproduces the recorded video groups and pages resolve video refs', async () => {
      const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'media-spine-stage5-'));
      // The recorded media tree becomes the spec root's shared media verbatim:
      // its committed maps are already current, so staging runs no optimizer.
      copyDirContents(path.join(VIDEO_DELIVERY, 'media'), path.join(specRoot, path.posix.dirname(VIDEO_USES_REL)));
      const bundleDir = path.join(specRoot, 'mockups', 'recorded-delivery');
      for (const name of fs.readdirSync(path.join(VIDEO_DELIVERY, 'assets'))) {
        if (name === RECORDED_PROVENANCE) continue;
        copyInto(path.join(VIDEO_DELIVERY, 'assets', name), path.join(bundleDir, 'assets', name));
      }
      await stageMockupBundle(specRoot, bundleDir);
      const provenance = JSON.parse(fs.readFileSync(path.join(bundleDir, 'assets', 'provenance.json'), 'utf8')) as {
        files: BundleFileEntry[];
        video_groups: VideoGroup[];
      };

      // The real staging reproduces the committed provenance and carries the
      // seeded uses as typed groups (background + content).
      const byPath = new Map(provenance.files.map((file) => [file.delivered_path, file]));
      expect(byPath).toEqual(new Map(recorded.files.map((file) => [file.delivered_path, file])));
      const groupsByUse = new Map(provenance.video_groups.map((group) => [group.use_id, group]));
      expect([...groupsByUse.keys()].sort()).toEqual(seededUses.uses.map((use) => use.use_id).sort());
      expect(groupsByUse.get('bg-loop')!.role).toBe('background');
      expect(groupsByUse.get('intro-clip')!.role).toBe('content');
      expect(groupsByUse.get('intro-clip')!.captions.length).toBeGreaterThan(0);
      const silentTour = groupsByUse.get('silent-tour')!;
      expect(silentTour.role).toBe('content');
      expect(silentTour.text_alternative).toBe(seededUses.uses.find((use) => use.use_id === 'silent-tour')!.text_alternative);

      // The adapter verifies every member byte and returns the groups; no
      // video-group member is filed under an image kind (no video use is
      // declared through the images[] path).
      const resolved = resolveReviewedBundle(bundleDir);
      const verified = new Map(resolved.files.map((f) => [f.delivered_path, f.bytes]));
      for (const group of resolved.video_groups) {
        for (const member of [group.video, group.poster, ...group.captions]) {
          const fileEntry = provenance.files.find((file) => file.delivered_path === member.delivered_path)!;
          expect(['video', 'video-poster', 'video-caption']).toContain(fileEntry.kind);
          expect(member.hash, member.delivered_path + ' bound hash').toBe(fileEntry.derivative_hash);
          expect(verified.get(member.delivered_path)).toBeDefined();
        }
        for (const caption of group.captions) {
          expect(caption.srclang, group.use_id + ' caption srclang').not.toBe('');
          expect(caption.label, group.use_id + ' caption label').not.toBe('');
        }
        if (group.text_alternative !== undefined) {
          expect(group.text_alternative, group.use_id + ' text_alternative').not.toBe('');
        }
      }

      // Each recorded page's local refs resolve inside the bundle; every
      // assets/… ref (src, <video> data-src, poster, source/track src)
      // names a staged delivered_path, and role markup binds each seeded
      // use.
      const deliveredPaths = new Set(verified.keys());
      for (const page of fs.readdirSync(path.join(VIDEO_DELIVERY, 'pages')).filter((n) => n.endsWith('.html'))) {
        const html = fs.readFileSync(path.join(VIDEO_DELIVERY, 'pages', page), 'utf8');
        const dest = path.join(bundleDir, page);
        fs.writeFileSync(dest, html);
        expect(pageAssetRefs(html).length, page + ' carries local refs').toBeGreaterThan(0);
        expect(pageRefViolations(html, bundleDir, bundleDir, deliveredPaths), page + ' violations').toEqual([]);
        for (const use of seededUses.uses) {
          const openTag = html.match(new RegExp('<video[^>]*data-use-id="' + use.use_id + '"[^>]*>'));
          expect(openTag, page + ' video element for use ' + use.use_id).not.toBeNull();
          expect(openTag![0], page + ' role attr for ' + use.use_id).toContain('data-video-role="' + use.role + '"');
          if (use.role === 'content') {
            const group = groupsByUse.get(use.use_id)!;
            for (const caption of group.captions) {
              const track = html.match(new RegExp('<track[^>]*src="' + caption.delivered_path.replace(/[.]/g, '\\.') + '"[^>]*>'));
              expect(track, page + ' caption track for ' + caption.delivered_path).not.toBeNull();
              expect(track![0], page + ' track kind').toContain('kind="captions"');
              expect(track![0], page + ' track srclang').toContain('srclang="' + caption.srclang + '"');
              expect(track![0], page + ' track label').toContain('label="' + caption.label + '"');
            }
            if (group.text_alternative !== undefined) {
              expect(openTag![0], page + ' alternative link for ' + use.use_id).toContain('aria-describedby=');
              expect(html, page + ' rendered alternative for ' + use.use_id).toContain(group.text_alternative);
            }
          }
        }
      }
    }, { timeout: 120000 });
  });

  // Stage 6 (site publisher, D12 + BF5): the mockup-video recorded delivery
  // staged real is the reviewed bundle; the publisher's map, publish, check
  // and --offer-slug lane run real over a tmp copy of the fixture Astro site
  // (never the repo's own tree), and a real astro build proves the mapped
  // urls in dist: a CSS-only photo, a video group's member bytes, an offer
  // page, and the absence of an unreferenced pool photo (B-F3 closure).
  describe('stage 6: site media publish', () => {
    const runPublisher = (
      command: 'map' | 'publish' | 'check',
      site: string,
      specRoot: string,
      bundleDir: string,
      offerSlug?: string,
      compositionsDir?: string,
    ): { code: number; stdout: string; stderr: string } => {
      const proc = Bun.spawnSync(
        ['bun', SMP_SCRIPT, command,
          '--project-path', site,
          '--spec-root', specRoot,
          '--bundle-root', bundleDir,
          ...(compositionsDir !== undefined ? ['--compositions', compositionsDir] : []),
          ...(offerSlug !== undefined ? ['--offer-slug', offerSlug] : [])],
        { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' },
      );
      return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
    };

    const copyStage6Site = (): string => {
      const site = fs.mkdtempSync(path.join(os.tmpdir(), 'media-spine-stage6-site-'));
      fs.cpSync(STAGE6_SITE, site, { recursive: true });
      fs.symlinkSync(path.join(REPO_ROOT, 'node_modules'), path.join(site, 'node_modules'));
      return site;
    };

    const HERO_IDENTITY = 'assets/photos/home/team-at-work-ad96558a.webp';
    const OFFER_HERO_IDENTITY = 'assets/photos/home/bathroom-renovation-8f9a74e1.webp';
    const LOGO_IDENTITY = 'assets/logo.svg';
    const LITERAL_URL = '/media/photos/home/van-exterior-4b69f879.webp';
    // CSS-bound pool photo: its derivative name is pinned inside the fixture
    // src/styles/site.css literal, so the tag below must stay in lockstep
    // with outputRelPath(CSS_ONLY_SOURCE_REL, vanBytes).
    const CSS_ONLY_SOURCE_REL = SOURCE_PHOTOS_REL + '/home/hero-texture.jpg';
    const CSS_ONLY_IDENTITY = 'assets/photos/home/hero-texture-58cbc651.webp';
    const CSS_ONLY_URL = '/' + CSS_ONLY_IDENTITY.replace('assets/', 'media/');
    // Staged by the map but named by no page, CSS or video group: B-F3
    // reference closure must keep it out of public/ and dist/.
    const UNREFERENCED_IDENTITY = 'assets/photos/home/dispatch-desk-645b92f8.webp';
    const VIDEO_MEMBER_PATHS = [
      'assets/videos/tour/intro-clip-f91f0815.mp4',
      'assets/videos/tour/intro-clip-f91f0815.webp',
      'assets/videos/tour/intro-clip-f91f0815-en.vtt',
    ];

    // Seed the spec root with the recorded video-delivery media tree (its
    // committed photo-map and video-map are already current, so staging runs
    // no optimizer), plus two extra pool entries appended to the seeded map:
    // a CSS-bound photo and an unreferenced one. The staged bundle then
    // carries every delivery asset, the delivery pages, and a bundle css file
    // whose url() names the CSS-bound derivative.
    const stage6Bundle = async (specRoot: string): Promise<string> => {
      copyDirContents(path.join(VIDEO_DELIVERY, 'media'), path.join(specRoot, path.posix.dirname(VIDEO_USES_REL)));
      const mapPath = path.join(specRoot, PHOTO_MAP_REL);
      const photoMap = JSON.parse(fs.readFileSync(mapPath, 'utf8')) as PhotoMap;
      const vanBytes = fs.readFileSync(path.join(specRoot, SOURCE_PHOTOS_REL, 'home', 'van-exterior.jpg'));
      const addPoolPhoto = async (stem: string, outBytes: Buffer, width: number, height: number): Promise<string> => {
        const srcRel = SOURCE_PHOTOS_REL + '/' + stem + '.jpg';
        const srcAbs = path.join(specRoot, srcRel);
        fs.mkdirSync(path.dirname(srcAbs), { recursive: true });
        fs.writeFileSync(srcAbs, vanBytes);
        const outRel = path.posix.join(
          MANAGED_PHOTOS_REL,
          path.posix.dirname(stem),
          path.posix.basename(outputRelPath(srcRel, vanBytes)),
        );
        const outAbs = path.join(specRoot, outRel);
        fs.mkdirSync(path.dirname(outAbs), { recursive: true });
        fs.writeFileSync(outAbs, outBytes);
        photoMap.entries.push({
          source_path: srcRel,
          source_hash: createHash('sha256').update(vanBytes).digest('hex'),
          output_path: outRel,
          output_hash: createHash('sha256').update(outBytes).digest('hex'),
          width,
          height,
          bytes: outBytes.length,
          kind: 'photo',
        });
        return 'assets/photos/' + path.posix.relative(MANAGED_PHOTOS_REL, outRel);
      };
      // Distinct derived bytes so the CSS-bound file never dedups onto the
      // page-referenced van derivative (resolveDestinations keys hash+ext).
      const cssWebp = await sharp(vanBytes).resize({ width: 1600 }).webp({ quality: 80 }).toBuffer();
      const cssMeta = await sharp(cssWebp).metadata();
      const cssOnly = await addPoolPhoto('home/hero-texture', cssWebp, cssMeta.width ?? 0, cssMeta.height ?? 0);
      expect(cssOnly, 'CSS-only name must match the fixture site.css literal').toBe(CSS_ONLY_IDENTITY);
      const unreferenced = await addPoolPhoto('home/dispatch-desk', cssWebp, cssMeta.width ?? 0, cssMeta.height ?? 0);
      expect(unreferenced).toBe(UNREFERENCED_IDENTITY);
      fs.writeFileSync(mapPath, JSON.stringify(photoMap, null, 2) + '\n');

      const bundleDir = path.join(specRoot, 'mockups', 'recorded-delivery');
      for (const name of fs.readdirSync(path.join(VIDEO_DELIVERY, 'assets'))) {
        if (name === RECORDED_PROVENANCE) continue;
        copyInto(path.join(VIDEO_DELIVERY, 'assets', name), path.join(bundleDir, 'assets', name));
      }
      // Bundle css reference surface: staging binds it into provenance as a
      // plain asset, and bundleReferences' relative-token scan keeps the
      // CSS-bound derivative in closure even though no page names it.
      const bundleCss = '.hero-texture { background-image: url("../photos/' + path.posix.relative('assets/photos', CSS_ONLY_IDENTITY) + '"); }\n';
      fs.mkdirSync(path.join(bundleDir, 'assets', 'css'), { recursive: true });
      fs.writeFileSync(path.join(bundleDir, 'assets', 'css', 'site.css'), bundleCss);
      await stageMockupBundle(specRoot, bundleDir);
      for (const page of fs.readdirSync(path.join(VIDEO_DELIVERY, 'pages')).filter((n) => n.endsWith('.html'))) {
        copyInto(path.join(VIDEO_DELIVERY, 'pages', page), path.join(bundleDir, page));
      }
      return bundleDir;
    };

    // Staged once per process: both stage-6 tests read the same bundle; only
    // the copied Astro site mutates between them.
    let stage6: Promise<{ specRoot: string; bundleDir: string }> | null = null;
    const stage6Delivery = (): Promise<{ specRoot: string; bundleDir: string }> => {
      if (stage6 === null) {
        const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'media-spine-stage6-'));
        stage6 = stage6Bundle(specRoot).then((bundleDir) => ({ specRoot, bundleDir }));
      }
      return stage6;
    };

    test('map, publish, check and the offer lane run real; astro build proves dist bytes', async () => {
      const { specRoot, bundleDir } = await stage6Delivery();
      const site = copyStage6Site();
      try {
        const bundleBytes = (rel: string) => fs.readFileSync(path.join(bundleDir, rel));
        const introGroupDir = 'media/videos/intro-clip-' + createHash('sha256').update(bundleBytes(VIDEO_MEMBER_PATHS[0])).digest('hex').slice(0, 8) + '/';

        const mapRun = runPublisher('map', site, specRoot, bundleDir);
        expect(mapRun.code, 'map failed: ' + mapRun.stderr).toBe(0);
        const map = JSON.parse(fs.readFileSync(path.join(site, 'public', 'site-media-map.json'), 'utf8')) as SiteMediaMap;
        expect(map.entries[HERO_IDENTITY]!.url).toBe('/media/photos/home/team-at-work-ad96558a.webp');
        expect(map.entries[LOGO_IDENTITY]!.url).toBe('/media/brand/logo.svg');
        expect(map.entries[CSS_ONLY_IDENTITY]!.url, 'bundle css reference keeps the css-only photo in the map').toBe(CSS_ONLY_URL);
        expect(map.entries[UNREFERENCED_IDENTITY], 'unreferenced pool photo stays out of the map').toBeUndefined();
        expect(map.files.some((file) => '/' + file.url_path === LITERAL_URL), 'map covers the page literal').toBe(true);
        expect(map.files.some((file) => '/' + file.url_path === CSS_ONLY_URL), 'map covers the css literal').toBe(true);
        // Member urls come from the map itself: posters dedupe onto
        // byte-identical siblings (intro-clip's poster shares bg-loop's
        // bytes), so only the mp4 and vtt keep the use-id dir shape.
        const memberUrls = new Map(VIDEO_MEMBER_PATHS.map((m) => [m, map.entries[m]!.url]));
        const introGroup = map.video_groups['intro-clip']!;
        expect(introGroup.video).toBe(memberUrls.get(VIDEO_MEMBER_PATHS[0])!);
        expect(introGroup.poster).toBe(memberUrls.get(VIDEO_MEMBER_PATHS[1])!);
        expect(introGroup.captions).toEqual([{ url: memberUrls.get(VIDEO_MEMBER_PATHS[2])!, srclang: 'en', label: 'English' }]);
        for (const member of [VIDEO_MEMBER_PATHS[0], VIDEO_MEMBER_PATHS[2]]) {
          expect(memberUrls.get(member), member + ' under the use-id dir').toBe('/' + introGroupDir + path.posix.basename(member));
        }
        expect(memberUrls.get(VIDEO_MEMBER_PATHS[1]), 'poster url stays in the media tree').toMatch(/^\/media\/videos\//);
        expect(map.video_groups['silent-tour']!.text_alternative).not.toBeUndefined();

        const pubRun = runPublisher('publish', site, specRoot, bundleDir);
        expect(pubRun.code, 'publish failed: ' + pubRun.stderr).toBe(0);
        const published = JSON.parse(pubRun.stdout) as PublishResult;
        for (const file of map.files) {
          expect(fs.existsSync(path.join(site, 'public', file.url_path)), file.url_path + ' published').toBe(true);
        }
        expect(published.copied).toContain('media/photos/home/team-at-work-ad96558a.webp');
        expect(published.copied).toContain('media/brand/logo.svg');
        expect(published.copied).toContain(CSS_ONLY_URL.slice(1));
        for (const url of memberUrls.values()) expect(published.copied).toContain(url.slice(1));
        expect(published.rewritten).toEqual([
          { file: 'pages/home.json', from: HERO_IDENTITY, to: '/media/photos/home/team-at-work-ad96558a.webp' },
          { file: 'pages/home.json', from: VIDEO_MEMBER_PATHS[0], to: memberUrls.get(VIDEO_MEMBER_PATHS[0])! },
          { file: 'pages/home.json', from: VIDEO_MEMBER_PATHS[1], to: memberUrls.get(VIDEO_MEMBER_PATHS[1])! },
          { file: 'pages/home.json', from: VIDEO_MEMBER_PATHS[2], to: memberUrls.get(VIDEO_MEMBER_PATHS[2])! },
          { file: 'shared/site-chrome.json', from: '/images/logo.svg', to: '/media/brand/logo.svg' },
        ]);
        const home = JSON.parse(fs.readFileSync(path.join(site, 'src', 'data', 'pages', 'home.json'), 'utf8')) as { heroImage: string; tourVideo: string };
        expect(home.heroImage).toBe('/media/photos/home/team-at-work-ad96558a.webp');
        expect(home.tourVideo).toBe(memberUrls.get(VIDEO_MEMBER_PATHS[0])!);

        const checkRun = runPublisher('check', site, specRoot, bundleDir);
        expect(checkRun.code, 'check failed: ' + checkRun.stderr).toBe(0);
        expect(JSON.parse(checkRun.stdout)).toEqual([]);

        // Offer lane: same bundle, scoped destinations and rewrites.
        const offerMapRun = runPublisher('map', site, specRoot, bundleDir, 'promo');
        expect(offerMapRun.code, 'offer map failed: ' + offerMapRun.stderr).toBe(0);
        const offerMap = JSON.parse(fs.readFileSync(path.join(site, 'public', 'offers', 'promo', 'site-media-map.json'), 'utf8')) as SiteMediaMap;
        expect(offerMap.entries[OFFER_HERO_IDENTITY]!.url).toBe('/offers/promo/media/photos/home/bathroom-renovation-8f9a74e1.webp');
        expect(offerMap.entries[LOGO_IDENTITY]!.url).toBe('/offers/promo/media/brand/logo.svg');
        expect(offerMap.files.every((file) => file.url_path.startsWith('offers/promo/media/'))).toBe(true);
        const offerPubRun = runPublisher('publish', site, specRoot, bundleDir, 'promo');
        expect(offerPubRun.code, 'offer publish failed: ' + offerPubRun.stderr).toBe(0);
        const offerPublished = JSON.parse(offerPubRun.stdout) as PublishResult;
        for (const file of offerMap.files) {
          expect(fs.existsSync(path.join(site, 'public', file.url_path)), file.url_path + ' published').toBe(true);
        }
        expect(offerPublished.copied).toContain('offers/promo/media/photos/home/bathroom-renovation-8f9a74e1.webp');
        expect(offerPublished.rewritten).toEqual([
          { file: 'pages/landing.json', from: OFFER_HERO_IDENTITY, to: '/offers/promo/media/photos/home/bathroom-renovation-8f9a74e1.webp' },
        ]);
        const landing = JSON.parse(fs.readFileSync(path.join(site, 'src', 'offers', 'promo', 'data', 'pages', 'landing.json'), 'utf8')) as { heroImage: string };
        expect(landing.heroImage).toBe('/offers/promo/media/photos/home/bathroom-renovation-8f9a74e1.webp');
        const offerCheck = runPublisher('check', site, specRoot, bundleDir, 'promo');
        expect(offerCheck.code, 'offer check failed: ' + offerCheck.stderr).toBe(0);
        expect(JSON.parse(offerCheck.stdout)).toEqual([]);

        const build = Bun.spawnSync(
          [process.execPath, path.join(REPO_ROOT, 'node_modules', 'astro', 'bin', 'astro.mjs'), 'build', '--root', site],
          { cwd: site, stdout: 'pipe', stderr: 'pipe' },
        );
        expect(build.exitCode, 'astro build failed: ' + build.stderr.toString()).toBe(0);

        // dist assertions read bytes, not just rendered html.
        const distHtml = fs.readFileSync(path.join(site, 'dist', 'index.html'), 'utf8');
        expect(distHtml).toContain('/media/brand/logo.svg');
        expect(distHtml).toContain('/media/photos/home/team-at-work-ad96558a.webp');
        expect(distHtml).toContain(LITERAL_URL);
        const videoTag = distHtml.match(/<video[^>]*>/)![0];
        expect(videoTag).toContain('poster="' + memberUrls.get(VIDEO_MEMBER_PATHS[1]) + '"');
        expect(videoTag).toContain('src="' + memberUrls.get(VIDEO_MEMBER_PATHS[0]) + '"');
        expect(distHtml).toContain('<track kind="captions" src="' + memberUrls.get(VIDEO_MEMBER_PATHS[2]) + '"');
        for (const member of VIDEO_MEMBER_PATHS) {
          const distFile = path.join(site, 'dist', memberUrls.get(member)!.slice(1));
          expect(fs.existsSync(distFile), member + ' in dist').toBe(true);
          expect(fs.readFileSync(distFile)).toEqual(bundleBytes(member));
        }
        const cssBundles = fs.readdirSync(path.join(site, 'dist', '_astro')).filter((name) => name.endsWith('.css'));
        expect(cssBundles.length, 'a built css bundle exists').toBeGreaterThan(0);
        const builtCss = cssBundles.map((name) => fs.readFileSync(path.join(site, 'dist', '_astro', name), 'utf8')).join('\n');
        expect(builtCss).toContain(CSS_ONLY_URL);
        expect(fs.existsSync(path.join(site, 'dist', CSS_ONLY_URL.slice(1)))).toBe(true);
        expect(fs.readFileSync(path.join(site, 'dist', CSS_ONLY_URL.slice(1)))).toEqual(bundleBytes(CSS_ONLY_IDENTITY));
        // B-F3: staged but unreferenced — absent from the map, public/ and dist/.
        expect(fs.existsSync(path.join(site, 'public', UNREFERENCED_IDENTITY.replace('assets/', 'media/'))), 'unreferenced photo not published').toBe(false);
        expect(fs.existsSync(path.join(site, 'dist', UNREFERENCED_IDENTITY.replace('assets/', 'media/'))), 'unreferenced photo absent from dist').toBe(false);
        expect(distHtml).not.toContain('dispatch-desk');

        const offerHtml = fs.readFileSync(path.join(site, 'dist', 'offers', 'promo', 'index.html'), 'utf8');
        expect(offerHtml).toContain('/offers/promo/media/photos/home/bathroom-renovation-8f9a74e1.webp');
        expect(offerHtml).toContain('/offers/promo/media/brand/logo.svg');
        const offerDistFile = path.join(site, 'dist', 'offers/promo/media/photos/home/bathroom-renovation-8f9a74e1.webp');
        expect(fs.existsSync(offerDistFile), 'offer hero in dist').toBe(true);
        expect(fs.readFileSync(offerDistFile)).toEqual(bundleBytes(OFFER_HERO_IDENTITY));
      } finally {
        fs.rmSync(site, { recursive: true, force: true });
      }
    }, { timeout: 120000 });

    // reviewed-brand-publish criterion 5: a real assign over a custom
    // composition whose media_path is a brand-assets screenshot produces a
    // reviewed assignment; map+publish resolve it through the brand lane,
    // rewrite the data value, and the astro build consumes the published url.
    test('reviewed custom assignment to a brand-assets screenshot publishes and the page consumes its url', async () => {
      const { specRoot, bundleDir } = await stage6Delivery();
      const site = copyStage6Site();
      try {
        const shot = await sharp({ create: { width: 120, height: 60, channels: 3, background: { r: 30, g: 60, b: 120 } } }).png().toBuffer();
        const shotRel = '.spec/shared/business/brand/assets/screenshots/06-nalazi.png';
        const shotAbs = path.join(specRoot, shotRel);
        fs.mkdirSync(path.dirname(shotAbs), { recursive: true });
        fs.writeFileSync(shotAbs, shot);
        const verbatim = '/' + shotRel;
        const compositions = path.join(specRoot, '.spec/workspaces/ws/deliverables/design/compositions');
        fs.mkdirSync(path.join(compositions, 'custom'), { recursive: true });
        fs.writeFileSync(path.join(compositions, 'custom', 'shot.json'), JSON.stringify({
          $schema: 'composition-v1',
          slug: 'shot',
          sections: [{ order: 1, component: 'comp-shot', images: [{ slot: 'screenshot', media_path: verbatim }] }],
        }, null, 2));
        const manifest = assignImageSlots({ compositions_dir: compositions, pool_map_path: path.join(specRoot, PHOTO_MAP_REL) });
        const assigned = manifest.slots.find((s) => s.page === 'shot')!.assigned;
        expect(assigned.source_identity).toBe(verbatim);
        expect(assigned.pool_revision).toBe('reviewed');

        fs.mkdirSync(path.join(site, 'src', 'data'), { recursive: true });
        fs.writeFileSync(path.join(site, 'src', 'data', 'shot.json'), JSON.stringify({ shot: verbatim }, null, 2));
        fs.mkdirSync(path.join(site, 'src', 'pages'), { recursive: true });
        fs.writeFileSync(path.join(site, 'src', 'pages', 'shot.astro'),
          '---\nimport data from \'../data/shot.json\';\n---\n<html><body><img src={data.shot} alt="Nalazi" /></body></html>\n');

        const mapRun = runPublisher('map', site, specRoot, bundleDir, undefined, compositions);
        expect(mapRun.code, 'map failed: ' + mapRun.stderr).toBe(0);
        const map = JSON.parse(fs.readFileSync(path.join(site, 'public', 'site-media-map.json'), 'utf8')) as SiteMediaMap;
        expect(map.entries[verbatim]!.url).toBe('/media/brand/06-nalazi.webp');
        expect(map.entries[verbatim]!.url).toBe(map.entries[shotRel]!.url);

        const pubRun = runPublisher('publish', site, specRoot, bundleDir, undefined, compositions);
        expect(pubRun.code, 'publish failed: ' + pubRun.stderr).toBe(0);
        const published = JSON.parse(pubRun.stdout) as PublishResult;
        expect(published.copied.filter((c) => c === 'media/brand/06-nalazi.webp')).toHaveLength(1);
        expect(published.rewritten).toContainEqual({ file: 'shot.json', from: verbatim, to: '/media/brand/06-nalazi.webp' });
        const pubBytes = fs.readFileSync(path.join(site, 'public', 'media', 'brand', '06-nalazi.webp'));
        expect((await sharp(pubBytes).metadata()).format).toBe('webp');

        const build = Bun.spawnSync(
          [process.execPath, path.join(REPO_ROOT, 'node_modules', 'astro', 'bin', 'astro.mjs'), 'build', '--root', site],
          { cwd: site, stdout: 'pipe', stderr: 'pipe' },
        );
        expect(build.exitCode, 'astro build failed: ' + build.stderr.toString()).toBe(0);
        const html = fs.readFileSync(path.join(site, 'dist', 'shot', 'index.html'), 'utf8');
        expect(html).toContain('/media/brand/06-nalazi.webp');
        expect(fs.readFileSync(path.join(site, 'dist', 'media', 'brand', '06-nalazi.webp'))).toEqual(pubBytes);
      } finally {
        fs.rmSync(site, { recursive: true, force: true });
      }
    }, { timeout: 120000 });

    // check never opens src/data JSON, so the unproven-URL failure comes from
    // the page's own url literal; publish reports no error for data values.
    test('check goes red on an unmapped url literal, then green again after restore', async () => {
      const { specRoot, bundleDir } = await stage6Delivery();
      const site = copyStage6Site();
      try {
        expect(runPublisher('map', site, specRoot, bundleDir).code).toBe(0);
        const astroPage = path.join(site, 'src', 'pages', 'index.astro');
        const original = fs.readFileSync(astroPage, 'utf8');
        const mutated = original.replace(LITERAL_URL, '/media/photos/ghost.webp');
        expect(mutated).not.toBe(original);
        fs.writeFileSync(astroPage, mutated);
        const red = runPublisher('check', site, specRoot, bundleDir);
        expect(red.code).toBe(1);
        expect(red.stderr).toContain('SITE_MEDIA_URL_UNPROVEN:src/pages/index.astro:/media/photos/ghost.webp');
        fs.writeFileSync(astroPage, original);
        const restored = runPublisher('check', site, specRoot, bundleDir);
        expect(restored.code, 'check after restore: ' + restored.stderr).toBe(0);
      } finally {
        fs.rmSync(site, { recursive: true, force: true });
      }
    }, { timeout: 120000 });
  });
});

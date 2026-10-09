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
 * stage 3 replays the assignment recordings and runs assign/check real.
 * Stages 4-6 remain labelled hand-written stand-ins.
 */
import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as os from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';
import { checkChildTier } from '../../workflow/scripts/lib/session-trace';
import type { SkillDispatchRecord, TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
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
const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const ISA_DIR = path.resolve(import.meta.dir, 'fixtures', 'image-slot-assignment');
const ISA_SCRIPT = path.join(REPO_ROOT, '.claude', 'skills', '_shared', 'scripts', 'image-slot-assignment.ts');
const ISA_SESSION_TRACE = path.join(REPO_ROOT, '.claude', 'workflow', 'scripts', 'lib', 'session-trace.ts');

const require_ = createRequire(import.meta.url);
const FFMPEG = require_('ffmpeg-static') as string;
const FFPROBE = (require_('ffprobe-static') as { path: string }).path;

/** The review hold reason carries the produced revisions; a bound review is
 * written against them for pass two, mirroring the real review cycle. */
const REVIEW_RE = /video revision ([0-9a-f]{64}), caption revision (\S+)\)/;

const STANDINS: { file: string; owner: string }[] = [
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

  test('C9 stages 4-6: labelled hand-written stand-ins await their owners', () => {
    for (const { file, owner } of STANDINS) {
      const abs = path.join(FIXTURE_DIR, file);
      expect(fs.existsSync(abs), `${file} committed`).toBe(true);
      const standin = JSON.parse(fs.readFileSync(abs, 'utf8')) as Record<string, unknown>;
      expect(standin['standin'], `${file} labelled`).toBe('hand-written');
      expect(standin['owner'], `${file} owned`).toBe(owner);
    }
  });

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
      contentArea: { sections: { consumer?: string; images?: { slot: string; media_path: string }[] }[] };
    };
    const section = repaired.contentArea.sections.find((s) => s.consumer === m![2]);
    expect(section, 'repaired composition keeps section ' + m![2]).toBeDefined();
    expect(section!.images).toEqual([
      { slot: m![3], media_path: assigned!.assigned.source_identity },
    ]);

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
      const poolMap = path.join(ISA_DIR, 'pack', 'pool', 'photo-map.json');
      const secondary = path.join(ISA_DIR, 'pack', 'secondary.txt');
      const compositions = path.join(tmp, 'compositions');

      const assign = Bun.spawnSync(
        ['bun', ISA_SCRIPT, 'assign',
          '--compositions', compositions,
          '--writer-manifest', path.join(tmp, 'content', 'manifest.yaml'),
          '--secondary', secondary,
          '--pool-map', poolMap],
        { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' },
      );
      expect(assign.exitCode, 'assign failed: ' + assign.stderr.toString()).toBe(0);
      const assignOut = JSON.parse(assign.stdout.toString()) as { manifest_path: string; assigned: number; gaps: number };
      expect(assignOut.assigned).toBeGreaterThan(0);
      const manifest = JSON.parse(fs.readFileSync(assignOut.manifest_path, 'utf8')) as {
        revision: string;
        pool_revision: string;
        slots: { page: string; section: string; slot: string; assigned: { source_identity: string; derivative_hash: string; pool_revision: string } }[];
      };
      expect(manifest.revision.length).toBeGreaterThan(0);
      expect(manifest.pool_revision).toBe('isa-pool-r1');
      for (const s of manifest.slots) {
        expect(s.assigned.source_identity.length).toBeGreaterThan(0);
        expect(s.assigned.pool_revision).toBe('isa-pool-r1');
      }

      const { gaps, exitCode } = runSlotCheck(compositions, poolMap);
      expect(exitCode).toBe(1);
      const key = (g: RecordedGap) => g.page + '|' + g.section + '|' + g.slot + '|' + g.code;
      // F5: a manifest pick never satisfies an unfilled slot, so the about
      // hero still gaps suggestion_only even though assign picked it.
      expect(gaps.map(key)).toEqual([
        'about|hero|image|suggestion_only',
        'home|feature|image|suggestion_only',
        'home|gallery|image|empty_plural',
        'plumbing|hero|image|missing',
      ]);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

test('recorded template repair passes pre-assembly only with its assigned slot and bytes', async () => {
  const rec = path.join(ISA_DIR, 'recordings', 'repair');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'isa-repair-recheck-'));
  try {
    const compositions = path.join(tmp, 'compositions');
    const project = path.join(tmp, 'project');
    fs.mkdirSync(path.join(compositions, 'templates'), { recursive: true });
    fs.copyFileSync(path.join(rec, 'output', 'templates', 'service.json'), path.join(compositions, 'templates', 'service.json'));
    const repaired = JSON.parse(fs.readFileSync(path.join(compositions, 'templates', 'service.json'), 'utf8')) as {
      pages: string[];
      contentArea: { sections: { consumer: string; component: string; images: { slot: string; media_path: string }[] }[] };
    };
    const manifest = JSON.parse(fs.readFileSync(path.join(rec, 'inputs', 'assignment-manifest.json'), 'utf8')) as {
      revision: string;
      pool_revision: string;
      slots: { page: string; section: string; slot: string; assigned: { source_identity: string } }[];
    };
    fs.writeFileSync(path.join(compositions, 'assignment-manifest.json'), JSON.stringify({
      ...manifest, slots: manifest.slots.filter((slot) => repaired.pages.includes(slot.page)),
    }));
    fs.mkdirSync(project, { recursive: true });
    fs.copyFileSync(path.join(rec, 'inputs', 'component-map.json'), path.join(project, '_component-map.json'));
    const page = repaired.pages[0]!;
    const section = repaired.contentArea.sections[0]!;
    const assigned = manifest.slots.find((slot) => slot.page === page && slot.section === section.consumer)!;
    expect(section.images[0]!.media_path).toBe(assigned.assigned.source_identity);
    const bytes = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#112233' } }).jpeg().toBuffer();
    const source = path.join(tmp, assigned.assigned.source_identity);
    const asset = path.join(project, 'public', 'images', page + '.jpg');
    fs.mkdirSync(path.dirname(source), { recursive: true });
    fs.mkdirSync(path.dirname(asset), { recursive: true });
    fs.writeFileSync(source, bytes);
    fs.copyFileSync(source, asset);
    const image = { slot: assigned.slot, src: '/images/' + page + '.jpg', alt: 'Assigned service photo', source: 'composition' };
    const dataPath = path.join(project, 'src', 'data', 'services', page + '.json');
    fs.mkdirSync(path.dirname(dataPath), { recursive: true });
    const writeData = (images: typeof image[]): void => {
      fs.writeFileSync(dataPath, JSON.stringify({
        [section.consumer]: {
          sectionId: section.consumer, parseStatus: 'structured', component: section.component, heading: 'Plumbing',
          blocks: [], images, ...(images.length === 1 ? { image: images[0] } : {}),
        },
      }));
    };
    const verify = (): { exitCode: number; output: string } => {
      const proc = Bun.spawnSync(['node', path.join(REPO_ROOT, '.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js'),
        '--project-path', project, '--composition-maps-path', compositions], { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe' });
      return { exitCode: proc.exitCode, output: proc.stdout.toString() + proc.stderr.toString() };
    };
    writeData([image]);
    const complete = verify();
    expect(complete.exitCode, complete.output).toBe(0);
    writeData([]);
    const missingSlot = verify();
    expect(missingSlot.exitCode).toBe(1);
    expect(missingSlot.output).toContain('IMAGE_SLOT_UNASSIGNED');
    writeData([image]);
    fs.unlinkSync(asset);
    const missingBytes = verify();
    expect(missingBytes.exitCode).toBe(1);
    expect(missingBytes.output).toContain('IMAGE_PROP_ASSET_MISSING');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

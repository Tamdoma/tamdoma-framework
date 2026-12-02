/**
 * Video intake approval gate tests (U4: C3/C4/C5-hold, C6-hold).
 *
 * Drives the real resolveCheckpointGate({action: 'approve'}) path in-process
 * against a temp project root (validate-photo-intake.test.ts pattern). Map
 * fixtures are written by hand because the real optimizer needs ffmpeg; the
 * gate under test never probes media bytes, only hashes them.
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { beforeAll, beforeEach, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { RECIPE_VERSION, runVideoIntake, type VideoMap } from '../../skills/_shared/scripts/video-intake-optimizer';
import { RECIPE_VERSION as PHOTO_RECIPE_VERSION } from '../../skills/_shared/scripts/photo-intake-optimizer';

const sourceRoot = path.resolve(__dirname, '../../..');
const PROMPT_HOOK = path.join(sourceRoot, '.claude', 'hooks', 'userprompt', 'userprompt-controls.ts');
const RECORDED_INTENT_PROOF = { kind: 'recorded_intent', recordedAt: '2026-05-11T00:00:00.000Z' } as const;
let project: TempProjectRoot;
let tempRoot: string;
let hookState: typeof import('../infrastructure/hook-state');
let triage: typeof import('../infrastructure/residue-triage');

const ENTERED_AT = 1750000000000;
const SRC = '.spec/shared/business/media/videos';
const MANAGED = '.spec/shared/business/media/web/videos';
const VIDEO_MAP_REL = '.spec/shared/business/media/web/video-map.json';
const PHOTO_MAP_REL = '.spec/shared/business/media/web/photo-map.json';
const VIDEO_USES_REL = '.spec/shared/business/media/video-uses.json';
const REVIEW_REMEDY = 'record a listening review naming reviewer, audio track, video revision and caption revision';

const BLUEPRINTS: [string, string][] = [
  ['website', 'local-business-website'],
  ['website', 'national-brand-website'],
  ['website', 'ecommerce-website'],
  ['landing-pages', 'advertising-landing-page']
];

beforeAll(() => {
  project = createTempProjectRoot('video-intake-gate-');
  tempRoot = project.root;
  for (const subtree of [['workspaces', 'website'], ['workspaces', 'landing-pages'], ['extensions'], ['schemas']]) {
    fs.cpSync(path.join(sourceRoot, '.claude', ...subtree), path.join(tempRoot, '.claude', ...subtree), { recursive: true });
  }
});

const wsStatePath = (ws: string): string => path.join(tempRoot, '.spec', 'workspaces', ws, 'orchestrator', 'state.md');
const wsHookStatePath = (ws: string): string => path.join(tempRoot, '.spec', 'workspaces', ws, 'orchestrator', '.hook-state.json');
const rootStatePath = (): string => path.join(tempRoot, '.spec', 'orchestrator', 'state.md');

function resetCaches(): void {
  const paths = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
  paths.resetWorkspaceCache();
}

function loadModules(): void {
  delete require.cache[require.resolve('../infrastructure/hook-state')];
  delete require.cache[require.resolve('../infrastructure/residue-triage')];
  hookState = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  triage = require('../infrastructure/residue-triage') as typeof import('../infrastructure/residue-triage');
}

function clearFiles(): void {
  for (const ws of ['website', 'landing-pages']) {
    for (const p of [wsStatePath(ws), wsHookStatePath(ws), wsHookStatePath(ws) + '.lock']) {
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
  }
  if (fs.existsSync(rootStatePath())) fs.unlinkSync(rootStatePath());
  fs.rmSync(path.join(tempRoot, '.spec', 'shared'), { recursive: true, force: true });
  resetCaches();
}

function activateWorkspace(ws: string, blueprint: string): void {
  fs.mkdirSync(path.dirname(rootStatePath()), { recursive: true });
  fs.writeFileSync(rootStatePath(), `---\nmode: blueprint\nworkspace: ${ws}\n---\n`, 'utf8');
  const wsp = wsStatePath(ws);
  fs.mkdirSync(path.dirname(wsp), { recursive: true });
  fs.writeFileSync(wsp, `---\nmode: blueprint\nblueprint: ${blueprint}\nphase: info-gathering\ncurrent_phase_index: 1\nphase_entered_at: ${ENTERED_AT}\nactive_skill: \nblocked: false\n---\n`, 'utf8');
  resetCaches();
}

function armInfoGate(blueprint: string): void {
  hookState.setCheckpointGate({ blueprint, phase: 'info-gathering', phaseIndex: 1, skill: 'manual' });
}

const seed = (rel: string, bytes: Buffer | string): void => {
  const abs = path.join(tempRoot, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, bytes);
};

const sha256Of = (rel: string): string =>
  createHash('sha256').update(fs.readFileSync(path.join(tempRoot, rel))).digest('hex');

const writeJson = (rel: string, value: unknown): void => seed(rel, JSON.stringify(value, null, 2) + '\n');

const seedPhotoMap = (): void =>
  writeJson(PHOTO_MAP_REL, { revision: 'photo1', recipe_version: PHOTO_RECIPE_VERSION, entries: [], excluded: [] });

type Hold = { use_id: string; reason: string; remedy: string; candidate?: { output_path: string; output_hash: string; captions: { path: string; hash: string }[]; poster?: string } };
const writeVideoMap = (uses: unknown[], holds: Hold[]): void =>
  writeJson(VIDEO_MAP_REL, { revision: 'rev1', recipe_version: RECIPE_VERSION, uses, holds });

const HERO_SRC = SRC + '/hero.mp4';
const HERO_CAP_SRC = SRC + '/hero-en.vtt';
const HERO_OUT = MANAGED + '/hero-abc12345.mp4';
const HERO_POSTER = MANAGED + '/hero-abc12345.webp';
const HERO_CAP = MANAGED + '/hero-abc12345-en.vtt';
const VTT = 'WEBVTT\n\n00:00.000 --> 00:01.000\nHi\n';

const declareUses = (extra: object[] = []): void =>
  writeJson(VIDEO_USES_REL, {
    uses: [{
      use_id: 'hero', source_path: HERO_SRC, role: 'content',
      captions: [{ path: HERO_CAP_SRC, language: 'en', label: 'English' }],
      text_alternative: 'a hero clip'
    }, ...extra]
  });

const heroEntry = (): object => ({
  use_id: 'hero',
  role: 'content',
  source_path: HERO_SRC,
  source_hash: sha256Of(HERO_SRC),
  audio_tracks: 1,
  output_path: HERO_OUT,
  output_hash: sha256Of(HERO_OUT),
  bytes: fs.statSync(path.join(tempRoot, HERO_OUT)).size,
  poster: HERO_POSTER,
  captions: [{ path: HERO_CAP, hash: sha256Of(HERO_CAP), language: 'en', label: 'English' }],
  text_alternative: 'a hero clip',
  quality_judgment: { verdict: 'acceptable', reasons: [], recording: 'clip.mov' },
  listening_review: { reviewer: 'op', audio_track: '0:a:0', video_revision: sha256Of(HERO_OUT), caption_revision: sha256Of(HERO_CAP), speech_or_meaningful_sound: true, captions_cover_whole_track: true, date: '2025-01-01' }
});

/** A current, complete intake: one declared use with output, poster and
 * caption bytes on disk, photo map satisfied, video map listing all of it. */
function seedBaseline(): void {
  seed(HERO_SRC, Buffer.from('hero-video-bytes'));
  seed(HERO_CAP_SRC, VTT);
  seed(HERO_OUT, Buffer.from('encoded-mp4-bytes'));
  seed(HERO_POSTER, Buffer.from('poster-bytes'));
  seed(HERO_CAP, VTT);
  declareUses();
  const declarations = JSON.parse(fs.readFileSync(path.join(tempRoot, VIDEO_USES_REL), 'utf8')) as { uses: { listening_review?: object }[] };
  declarations.uses[0].listening_review = { reviewer: 'op', audio_track: '0:a:0', video_revision: sha256Of(HERO_OUT), caption_revision: sha256Of(HERO_CAP), speech_or_meaningful_sound: true, captions_cover_whole_track: true, date: '2025-01-01' };
  writeJson(VIDEO_USES_REL, declarations);
  seedPhotoMap();
  writeVideoMap([heroEntry()], []);
}

function runPrompt(prompt: string): void {
  const reply = spawnSync('bun', [PROMPT_HOOK], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: 'session-validate-video-intake', prompt }),
    env: { ...process.env },
    cwd: tempRoot,
    encoding: 'utf8',
    timeout: 30000
  });
  if (reply.status !== 0) throw new Error('prompt hook failed: ' + String(reply.stderr));
}

function stampedGateProof(): { kind: 'stamp'; stampedGate: import('../infrastructure/hook-state').StampedCheckpointGate } {
  hookState.invalidateCache();
  const gate = hookState.getCheckpointGate();
  if (gate?.prompt_stamp === undefined) {
    throw new Error('checkpoint gate has no prompt stamp: ' + JSON.stringify(gate));
  }
  return { kind: 'stamp', stampedGate: gate as import('../infrastructure/hook-state').StampedCheckpointGate };
}

const approve = (blueprint: string, proofKind: 'stamp' | 'recorded_intent' = 'stamp'): { status: string; message?: string } => {
  armInfoGate(blueprint);
  const proof = proofKind === 'stamp' ? (runPrompt('approve'), stampedGateProof()) : RECORDED_INTENT_PROOF;
  return hookState.resolveCheckpointGate({ action: 'approve', phase: 'info-gathering', owner: 'approve-checkpoint', proof }) as { status: string; message?: string };
};

beforeEach(() => {
  clearFiles();
  loadModules();
});

test('AC1: approval refuses without a video result in each of the four blueprints', () => {
  for (const [ws, blueprint] of BLUEPRINTS) {
    clearFiles();
    loadModules();
    activateWorkspace(ws, blueprint);
    seedPhotoMap();
    const result = approve(blueprint, 'recorded_intent');
    expect(result.status, `${blueprint} refuses`).toBe('invalid-gate');
    expect(result.message ?? '', `${blueprint} names the video result`).toMatch(/video intake result missing/);
  }
});

test('AC1: package-qualified blueprint approvals require a video result', () => {
  activateWorkspace('website', 'website/local-business-website');
  seedPhotoMap();
  const result = approve('website/local-business-website', 'recorded_intent');
  expect(result.status).toBe('invalid-gate');
  expect(result.message ?? '').toMatch(/video intake result missing/);
});

test('AC1: an unparseable video map refuses', () => {
  activateWorkspace('website', 'local-business-website');
  seedPhotoMap();
  seed(VIDEO_MAP_REL, '{not json');
  const result = approve('local-business-website', 'recorded_intent');
  expect(result.status).toBe('invalid-gate');
  expect(result.message ?? '').toMatch(/not a valid video map/);
});

test('AC1: stale results refuse, naming each cause', () => {
  const cases: [string, () => void, RegExp][] = [
    ['recipe version', () => {
      const map = JSON.parse(fs.readFileSync(path.join(tempRoot, VIDEO_MAP_REL), 'utf8')) as { recipe_version: string };
      map.recipe_version = '999';
      writeJson(VIDEO_MAP_REL, map);
    }, /recipe version/],
    ['changed source', () => seed(HERO_SRC, Buffer.from('changed-video-bytes')), /source hash/],
    ['gone source', () => fs.rmSync(path.join(tempRoot, HERO_SRC)), /membership changed/],
    ['tampered output', () => seed(HERO_OUT, Buffer.from('tampered-mp4')), /output hash/],
    ['tampered caption', () => seed(HERO_CAP, 'WEBVTT tampered'), /caption hash/],
    ['unlisted managed file', () => seed(MANAGED + '/stray.mp4', Buffer.from('stray')), /unlisted file/],
    ['gained use absent from map', () => {
      seed(SRC + '/extra.mp4', Buffer.from('extra'));
      declareUses([{ use_id: 'extra', source_path: SRC + '/extra.mp4', role: 'uncertain', captions: [], text_alternative: '' }]);
    }, /declared use extra/],
    ['new source file', () => seed(SRC + '/sneak.mp4', Buffer.from('sneak')), /new file/]
  ];
  for (const [label, mutate, pattern] of cases) {
    clearFiles();
    loadModules();
    activateWorkspace('website', 'local-business-website');
    seedBaseline();
    mutate();
    const result = approve('local-business-website', 'recorded_intent');
    expect(result.status, `${label} refuses`).toBe('invalid-gate');
    expect(result.message ?? '', `${label} names cause`).toMatch(pattern);
  }
});

test('B-F2: original captions and existing use declaration edits invalidate approval', () => {
  const edits: [string, () => void][] = [
    ['source caption', (): void => seed(HERO_CAP_SRC, 'WEBVTT\n\n00:00.000 --> 00:00.500\nCorrected\n')],
    ['role', (): void => {
      const file = JSON.parse(fs.readFileSync(path.join(tempRoot, VIDEO_USES_REL), 'utf8')) as { uses: { role: string }[] };
      file.uses[0].role = 'background';
      writeJson(VIDEO_USES_REL, file);
    }],
    ['replacement source', (): void => {
      seed(SRC + '/replacement.mp4', 'replacement');
      const file = JSON.parse(fs.readFileSync(path.join(tempRoot, VIDEO_USES_REL), 'utf8')) as { uses: { source_path: string }[] };
      file.uses[0].source_path = SRC + '/replacement.mp4';
      writeJson(VIDEO_USES_REL, file);
    }],
    ['removed use', (): void => writeJson(VIDEO_USES_REL, { uses: [] })],
    ['removed review', (): void => {
      const file = JSON.parse(fs.readFileSync(path.join(tempRoot, VIDEO_USES_REL), 'utf8')) as { uses: { listening_review?: object }[] };
      delete file.uses[0].listening_review;
      writeJson(VIDEO_USES_REL, file);
    }]
  ];
  for (const [label, edit] of edits) {
    clearFiles();
    loadModules();
    activateWorkspace('website', 'local-business-website');
    seedBaseline();
    edit();
    expect(approve('local-business-website', 'recorded_intent').status, label).toBe('invalid-gate');
  }
});

test('AC1: a current complete result approves and advances', () => {
  activateWorkspace('website', 'local-business-website');
  seedBaseline();
  const result = approve('local-business-website');
  expect(result.status).toBe('resolved');
  expect(hookState.getCheckpointGate()).toBeNull();
  const fm = fs.readFileSync(wsStatePath('website'), 'utf8');
  // The live blueprint inserts info-gathering-research after info-gathering.
  expect(fm).toMatch(/phase: info-gathering-research/);
});

test('AC1: an empty intake result approves like photos', () => {
  activateWorkspace('website', 'local-business-website');
  seedPhotoMap();
  writeVideoMap([], []);
  const result = approve('local-business-website');
  expect(result.status).toBe('resolved');
});

test('AC2+AC3: a missing-review hold blocks until the triage answer is recorded', () => {
  activateWorkspace('website', 'local-business-website');
  seed(HERO_SRC, Buffer.from('hero-video-bytes'));
  declareUses();
  seedPhotoMap();
  writeVideoMap([], [{
    use_id: 'hero',
    reason: 'content/uncertain use with audio has no listening review (video revision abc, caption revision none)',
    remedy: REVIEW_REMEDY
  }]);
  const held = approve('local-business-website', 'recorded_intent');
  expect(held.status).toBe('invalid-gate');
  expect(held.message ?? '').toMatch(/hero/);
  const problems = triage.readTriageProblems();
  expect(problems).toHaveLength(1);
  expect(problems[0].kind).toBe('leftover');
  expect(problems[0].location).toBe(HERO_SRC);
  expect(problems[0].obligation).toBe('video-intake-convert:hero');
  expect(problems[0].evidence).toMatch(/no listening review/);
  expect(problems[0].evidence).toMatch(/listening review naming reviewer/);
  expect(problems[0].evidence_revision).toBe(sha256Of(HERO_SRC));
  triage.recordAnswer(problems[0].problem_id, 'fix', 'will record the review', 'operator', { phase: 'info-gathering', enteredAt: ENTERED_AT });
  expect(approve('local-business-website', 'recorded_intent').status).toBe('invalid-gate');
  triage.recordAnswer(problems[0].problem_id, 'good enough', 'silent clip, proceed', 'operator', { phase: 'info-gathering', enteredAt: ENTERED_AT });
  const released = approve('local-business-website');
  expect(released.status).toBe('resolved');
});

test('two uses of one source keep separate complaints and separate acceptances', () => {
  // Regression for a real integration path (optimizer B-F3 content): two
  // declared use_id values may share one source video. Each hold is its own
  // operator decision, so one acceptance must never release the other use.
  activateWorkspace('website', 'local-business-website');
  seed(HERO_SRC, Buffer.from('hero-video-bytes'));
  declareUses([{ use_id: 'hero-2', source_path: HERO_SRC, role: 'content', captions: [], text_alternative: 'second use' }]);
  seedPhotoMap();
  writeVideoMap([], [
    { use_id: 'hero', reason: 'no listening review for the first use', remedy: REVIEW_REMEDY },
    { use_id: 'hero-2', reason: 'no listening review for the second use', remedy: REVIEW_REMEDY }
  ]);
  const held = approve('local-business-website', 'recorded_intent');
  expect(held.status).toBe('invalid-gate');
  const problems = triage.readTriageProblems();
  expect(problems).toHaveLength(2);
  expect(problems[0].problem_id).not.toBe(problems[1].problem_id);
  // Both locate at the shared artifact path so byte currency evaluates the
  // real bytes; the use identity lives in the obligation.
  expect(problems[0].location).toBe(HERO_SRC);
  expect(problems[1].location).toBe(HERO_SRC);
  expect(problems[0].evidence_revision).toBe(sha256Of(HERO_SRC));
  expect(problems[1].evidence_revision).toBe(sha256Of(HERO_SRC));
  const first = problems.find((problem) => problem.effect.includes('video use hero '));
  const second = problems.find((problem) => problem.effect.includes('video use hero-2 '));
  expect(first).toBeDefined();
  expect(second).toBeDefined();
  triage.recordAnswer(first!.problem_id, 'good enough', 'first use accepted', 'operator', { phase: 'info-gathering', enteredAt: ENTERED_AT });
  // Answering one use leaves the other unresolved: the gate still holds.
  expect(approve('local-business-website', 'recorded_intent').status).toBe('invalid-gate');
  const remaining = triage.residueDisposition(hookState.readHookState(), second!.problem_id);
  expect(remaining.status).toBe('open');
  triage.recordAnswer(second!.problem_id, 'good enough', 'second use accepted', 'operator', { phase: 'info-gathering', enteredAt: ENTERED_AT });
  const released = approve('local-business-website');
  expect(released.status).toBe('resolved');
});

test('B-F4: a hold candidate counts as a listed file; a tampered candidate is stale', () => {
  activateWorkspace('website', 'local-business-website');
  seed(HERO_SRC, Buffer.from('hero-video-bytes'));
  declareUses();
  seedPhotoMap();
  const CAND_OUT = MANAGED + '/hero-abc12345.mp4';
  seed(CAND_OUT, Buffer.from('candidate-mp4-bytes'));
  seed(HERO_CAP_SRC, VTT);
  const holdWithCandidate: Hold = {
    use_id: 'hero', reason: 'no listening review (video revision x, caption revision none)', remedy: REVIEW_REMEDY,
    candidate: { output_path: CAND_OUT, output_hash: sha256Of(CAND_OUT), captions: [] }
  };
  writeVideoMap([], [holdWithCandidate]);
  const held = approve('local-business-website', 'recorded_intent');
  expect(held.status).toBe('invalid-gate');
  expect(held.message ?? '').toMatch(/holds approval/);
  expect(held.message ?? '').not.toMatch(/stale|unlisted/);

  // A drifted candidate hash is stale, not a triage answer.
  seed(CAND_OUT, Buffer.from('tampered-candidate'));
  const stale = approve('local-business-website', 'recorded_intent');
  expect(stale.status).toBe('invalid-gate');
  expect(stale.message ?? '').toMatch(/stale/);
});

test('F8: a real retained caption candidate reaches triage and caption drift refuses approval', async () => {
  activateWorkspace('website', 'local-business-website');
  seedPhotoMap();
  seed(HERO_CAP_SRC, VTT);
  const require_ = createRequire(import.meta.url);
  const ffmpeg: string = require_('ffmpeg-static') as string;
  const sourcePath: string = path.join(tempRoot, HERO_SRC);
  fs.mkdirSync(path.dirname(sourcePath), { recursive: true });
  const generated = spawnSync(ffmpeg, ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=160x120:rate=24:duration=1', '-f', 'lavfi', '-i', 'sine=duration=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-y', sourcePath], { encoding: 'utf8' });
  expect(generated.status, generated.stderr).toBe(0);
  declareUses();
  const map: VideoMap = (await runVideoIntake(tempRoot, { judge: () => ({ verdict: 'acceptable', reasons: ['recorded comparison'], recording: 'caption-review' }) })).map;
  expect(map.holds[0].candidate!.captions).toHaveLength(1);
  const held = approve('local-business-website', 'recorded_intent');
  expect(held.status).toBe('invalid-gate');
  expect(held.message ?? '').toMatch(/holds approval/);
  expect(triage.readTriageProblems()).toHaveLength(1);
  seed(map.holds[0].candidate!.captions[0].path, 'WEBVTT\n\n00:00.000 --> 00:00.500\nChanged\n');
  const stale = approve('local-business-website', 'recorded_intent');
  expect(stale.status).toBe('invalid-gate');
  expect(stale.message ?? '').toMatch(/retained candidate caption hash mismatch/);
}, { timeout: 300000 });

test('AC4: image-subtitle and oversize-output holds block identically through triage', () => {
  activateWorkspace('website', 'local-business-website');
  seed(HERO_SRC, Buffer.from('hero-video-bytes'));
  seed(SRC + '/big.mp4', Buffer.from('big-video-bytes'));
  declareUses([{ use_id: 'big', source_path: SRC + '/big.mp4', role: 'background', captions: [], text_alternative: '' }]);
  seedPhotoMap();
  writeVideoMap([], [
    { use_id: 'hero', reason: 'image-based subtitle stream dvd_subtitle', remedy: 'supply a companion WebVTT file for this language' },
    { use_id: 'big', reason: 'encoded output .spec/x.mp4 is 999999 bytes, over the 52428800 byte limit', remedy: 'supply a shorter source or change the requirement; outputs are never re-encoded smaller' }
  ]);
  const held = approve('local-business-website', 'recorded_intent');
  expect(held.status).toBe('invalid-gate');
  expect(held.message ?? '').toMatch(/hero/);
  expect(held.message ?? '').toMatch(/big/);
  const problems = triage.readTriageProblems();
  expect(problems).toHaveLength(2);
  for (const p of problems) {
    expect(p.kind).toBe('leftover');
    expect(p.obligation).toMatch(/^video-intake-convert:(hero|big)$/);
    triage.recordAnswer(p.problem_id, 'good enough', 'accepted', 'operator', { phase: 'info-gathering', enteredAt: ENTERED_AT });
  }
  const released = approve('local-business-website');
  expect(released.status).toBe('resolved');
});

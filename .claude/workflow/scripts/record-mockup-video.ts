#!/usr/bin/env bun
/**
 * record-mockup-video.ts — mockup-video-delivery leaf, worker U5 (plan D7).
 *
 * Records one real design-create-mockup builder+assembler walk on a seeded
 * local-business-website workspace that carries one background and two
 * content video uses: seed a source video pool under
 * .spec/shared/business/media/videos/ (real MP4s encoded with the project
 * ffmpeg-static binary — one silent background loop, one content clip with a
 * sine audio track and a companion .vtt, one silent meaningful clip carrying
 * a text_alternative), declare video-uses.json for bg-loop + intro-clip +
 * silent-tour, run runVideoIntake real with the recorded
 * quality-acceptable judge (the audio content use binds a listening review
 * to the produced revisions, mirroring the media-intake-spine stage-2
 * pattern; the silent content use produces on audio_tracks === 0 with no
 * review needed), then dispatch design-create-mockup prep (route
 * variant-planner), run batch-lane fit + create, dispatch one
 * design-variant-batch worker per emitted handoff, and dispatch
 * design-create-mockup finalize (route variant-finalize).
 *
 * Per-dispatch: declared-skill tier pin via skillPin + checkChildTier
 * (skipPermissions: false), zero binary Write/Edit in worker lanes, the
 * staged assets/videos/… tree bound by provenance.json video_groups[], and
 * role-correct video markup in every emitted variant: data-video-role +
 * data-use-id per kit/video-playback.md for each declared use present, every
 * declared use appearing on at least one recorded page, a <track
 * kind="captions"> per staged group caption, silent-tour's literal
 * text_alternative rendered on its page, video src/data-src/poster/track
 * refs resolving to video_groups delivered_paths, and no video use_id filed
 * as an image.
 *
 * Committed under .claude/hooks/tests/fixtures/mockup-video/: per-stage
 * session.json + transcript.jsonl, the recorded delivery (sources/managed
 * media snapshot, staged assets incl. provenance.json, per-folder pages),
 * evidence/mockup-video/walk.json, and a README carrying model, date,
 * source revision and the capture command.
 *
 * Requires the trusted consumer at CONSUMER_ROOT. The consumer is rebuilt
 * from HEAD per run (a clean worktree is required) and emptied when the
 * run ends. The consumer's .temp/mockup-video is a symlink to a
 * fresh mkdtemp under os.tmpdir(), removed at process exit.
 *
 *   bun .claude/workflow/scripts/record-mockup-video.ts
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { createHash } from 'crypto';
import { execFileSync, spawnSync } from 'child_process';
import { createRequire } from 'module';
import * as yaml from 'js-yaml';
import sharp from 'sharp';
import {
  launchSkillSession,
  checkChildTier,
  type SessionRecord,
  type SkillDispatchRecord,
  type TranscriptEntry,
} from './lib/session-trace';
import {
  CONSUMER_ROOT,
  createAcceptanceConsumer,
  type AcceptanceConsumer,
} from './lib/context-acceptance-consumer';
import { extractFrontmatter } from '../../hooks/infrastructure/frontmatter-utils';
import { MANAGED_PHOTOS_REL, PHOTO_MAP_REL, type PhotoMap } from '../../skills/_shared/scripts/photo-intake-optimizer';
import {
  VIDEO_MAP_REL,
  VIDEO_USES_REL,
  SOURCE_VIDEOS_REL,
  runVideoIntake,
  type QualityJudgment,
  type VideoMap,
} from '../../skills/_shared/scripts/video-intake-optimizer';
import { localAssetRefs } from '../../skills/dev-lens-connector/scripts/stage-publish-set';
import { LENS_MOCKUP_CONTENT_TYPES } from '../../../integrations/lens/mockup-types';

const ROOT = path.resolve(__dirname, '../../..');
const RECORDINGS_ROOT = path.join(ROOT, '.claude/hooks/tests/fixtures/mockup-video');
const CONSUMER = CONSUMER_ROOT;
const MAX_FOREIGN_WIPE_RETRIES = 3;

const WORKSPACE = 'mockup';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
// Contract path inside the consumer: handoffs and recordings keep the
// consumer-relative .temp/mockup-video strings, while the dir itself is a
// symlink to a per-run mkdtemp under os.tmpdir() so the bytes never sit in
// the checkout's .temp tree.
const SCRATCH_REL = '.temp/mockup-video';
const SCRATCH_ABS = path.join(CONSUMER, SCRATCH_REL);
let scratchRoot: string | null = null;

function resetScratch(): void {
  if (scratchRoot !== null) fs.rmSync(scratchRoot, { recursive: true, force: true });
  scratchRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mockup-video-'));
  fs.rmSync(SCRATCH_ABS, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(SCRATCH_ABS), { recursive: true });
  fs.symlinkSync(scratchRoot, SCRATCH_ABS, 'dir');
}
const OUTPUT_REL = WS_REL + '/deliverables/design/mockups/' + WORKSPACE;
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const LOG_DIR_REL = WS_REL + '/logs/design';
const UNIT_SPECS_REL = WS_REL + '/context/design/' + WORKSPACE + '/unit-specs';
const BATCH_SKILL = 'design-variant-batch';
const MOCKUP_SKILL = 'design-create-mockup';
const TOKENS_SOURCE = path.join(ROOT, '.claude/hooks/tests/fixtures/declared-surfaces/recordings/design-system/output/tokens.yaml');
const IA_SOURCE = path.join(ROOT, '.claude/hooks/tests/fixtures/composition-spine/family/ia/architecture.md');
const JUDGE_RECORDING = path.join(ROOT, '.claude/hooks/tests/fixtures/video-intake/recordings/quality-acceptable/verdict.json');
const MEDIA_REL = '.spec/shared/business/media';
const SEEDED_PHOTOS_REL = MEDIA_REL + '/photos';

const FFMPEG = createRequire(import.meta.url)('ffmpeg-static') as string;

// Sonnet 5.5 medium pins the 'claude -p' parent launch only. Each dispatched
// child skill carries its own declared tier pin (see skillPin below).
const LAUNCH_PIN = { model: 'claude-sonnet-5-5', effort: 'medium' } as const;

const CHAR_NL = '\n';

// Video binary writes are refused by the same gate as photos: every staged
// type minus text types, plus .svg (XML but binary-shaped to the write gate).
const BINARY_WRITE_EXTS = new Set(
  Object.keys(LENS_MOCKUP_CONTENT_TYPES)
    .filter((ext) => !['.html', '.css', '.js', '.mjs', '.json', '.vtt'].includes(ext))
    .concat(['.svg']),
);

const STRIPPED_ENV_VARS = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

const CLIENT_SLUG = 'mockup-video';
const DESIGN_SLUG = 'homepage-mockups';
const CLIENT_DIRECTION =
  'Harborview Plumbing is a calm, competent local shop — trustworthy, not flashy. ' +
  'Hard requirements: every homepage variant must use the real staged project photos ' +
  'from the media pool (never placeholders, stock imagery, or external media URLs), ' +
  'must show the business logo, and must keep the request-a-callback CTA visible. ' +
  'Every homepage variant must also embed three staged videos per kit/video-playback.md: ' +
  'the bg-loop video (data-use-id="bg-loop") as a muted hero background behind the hero ' +
  'section wired with the contract\'s verbatim background controller (user pause persists ' +
  'across scroll re-entry; a denied play() reveals native controls and the always-visible ' +
  'data-video-toggle button — emit the contract\'s controller script verbatim per page; ' +
  'adapt only the toggle markup/styling, and the toggle keeps data-video-toggle bound to ' +
  'the use_id), the intro-clip video (data-use-id="intro-clip") as a visitor-started ' +
  'content video with its English captions track in the tour section, and the silent-tour ' +
  'video (data-use-id="silent-tour") as a silent content clip in the about section, rendered ' +
  'with its declared text alternative. ' +
  'Otherwise explore freely.';

const HOMEPAGE_MD = [
  '---',
  'slug: homepage',
  'page_type: core',
  'route: /',
  '---',
  '# homepage',
  '',
  '## hero',
  '',
  'Harborview Plumbing keeps Harrison homes dry, warm, and running.',
  'Forty years on the same streets, and we still answer our own phone.',
  'The hero loops a short ambient shot of the crew van rolling through Harrison.',
  '',
  '## tour',
  '',
  'Watch the shop tour: a one-minute walk through the dock, the parts wall, and a',
  'live repair bay, narrated by the owner. English captions are provided.',
  '',
  '## about',
  '',
  'A silent ambient clip of the shop floor runs beside this story, with a written description for visitors who skip video.',
  '',
  'We are a three-generation shop, licensed and insured, with named plumbers on every job.',
  'You get a written quote before we lift a wrench, and a tidy workspace when we leave.',
  'Every repair carries our two-year workmanship guarantee.',
  '',
  '## services',
  '',
  'We repair leaks, clear drains, and replace water heaters the same week you call.',
  'Remodels and rough-ins for kitchens and bathrooms are scheduled with a fixed start date.',
  'Emergency calls route to the on-call plumber around the clock.',
  '',
  '## testimonials',
  '',
  '"They found the leak in one visit and billed exactly what they quoted." — Marla K., Harrison',
  '"Our water heater died on a Sunday; by Monday night we had hot water." — The Osbourne family',
  '',
  '## contact',
  '',
  'Call (555) 014-7788 or request a callback and we ring you within one business hour.',
  'Service window: Monday–Saturday, 7am–7pm, Harrison and the surrounding townships.',
  '',
].join(CHAR_NL);

const ABOUT_MD = [
  '---',
  'slug: about',
  'page_type: core',
  'route: /about/',
  '---',
  '# about',
  '',
  '## shop',
  '',
  'Harborview Plumbing opened on Dock Street in 1986 and still works the same blocks.',
  'The crew is five plumbers, one apprentice, and a dispatch desk that answers in person.',
  '',
  '## standards',
  '',
  'Every job is quoted in writing, carried out by named staff, and guaranteed two years.',
  'We photograph the work area before and after, and haul away what we remove.',
  '',
].join(CHAR_NL);

const LOGO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="12" fill="#1E5B8E"/><text x="50" y="62" font-size="44" text-anchor="middle" fill="#fff" font-family="sans-serif">H</text></svg>' + CHAR_NL;

const INTRO_VTT = [
  'WEBVTT',
  '',
  '00:00.000 --> 00:01.500',
  'Welcome to Harborview Plumbing.',
  '',
  '00:01.500 --> 00:02.800',
  'Forty years on the same Harrison streets.',
  '',
  '00:02.800 --> 00:04.500',
  'From the dock to the parts wall to a live repair bay.',
  '',
].join(CHAR_NL);

/** Video revisions the review hold reason names; a bound review is written
 * against them for pass two, mirroring media-intake-spine.test.ts stage 2. */
const REVIEW_RE = /video revision ([0-9a-f]{64}), caption revision (\S+)\)/;

const BG_USE_ID = 'bg-loop';
const CONTENT_USE_ID = 'intro-clip';
const SILENT_USE_ID = 'silent-tour';
const BG_SOURCE_REL = SOURCE_VIDEOS_REL + '/hero/bg-loop.mp4';
const CONTENT_SOURCE_REL = SOURCE_VIDEOS_REL + '/tour/intro-clip.mp4';
const CONTENT_VTT_REL = SOURCE_VIDEOS_REL + '/tour/intro-clip-en.vtt';
const SILENT_SOURCE_REL = SOURCE_VIDEOS_REL + '/tour/silent-tour.mp4';
// Plain-text alternative for the silent meaningful use (no audio track, so no
// listening review and no captions): the kit contract renders this string
// inline beside the video or as a visible link.
const SILENT_ALT_TEXT = 'A silent sweep of the shop floor: parts wall, tool benches, and the service bay at rest.';

interface TierResult { pass: boolean; failure: string | null; model: string | null; effort: string | null }
interface StageCapture { session: SessionRecord; dispatch: SkillDispatchRecord }
interface VideoGroupFile { delivered_path: string; source_path: string; hash: string }
interface VideoGroupCaption extends VideoGroupFile { srclang: string; label: string }
interface VideoGroup { use_id: string; role: string; video: VideoGroupFile; poster: VideoGroupFile; captions: VideoGroupCaption[]; text_alternative?: string }

function log(msg: string): void {
  process.stdout.write('[' + new Date().toISOString().slice(11, 19) + '] ' + msg + CHAR_NL);
}

function fail(msg: string): never {
  throw new Error('record-mockup-video: ' + msg);
}

function repoRel(abs: string): string {
  return abs.startsWith(CONSUMER + '/') ? '/' + abs.slice(CONSUMER.length + 1) : abs;
}

function writeText(abs: string, content: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

function writeJson(abs: string, value: unknown): void {
  writeText(abs, JSON.stringify(value, null, 2) + CHAR_NL);
}

function writeBinary(abs: string, bytes: Buffer): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, bytes);
}

function copyFile(src: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDir(src: string, dest: string): void {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

function runBun(args: string[], cwd: string): string {
  const result = Bun.spawnSync(['bun', ...args], { cwd, stdout: 'pipe', stderr: 'pipe' });
  return result.stdout.toString() + result.stderr.toString();
}

function runBunOrFail(args: string[], cwd: string, label: string): string {
  const result = Bun.spawnSync(['bun', ...args], { cwd, stdout: 'pipe', stderr: 'pipe' });
  if (result.exitCode !== 0) {
    fail(label + ': bun ' + args.join(' ') + ' exit ' + result.exitCode + ': ' + result.stderr.toString().slice(0, 3000));
  }
  return result.stdout.toString();
}

function runGit(args: string[], cwd: string): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function claudeVersion(): string {
  try {
    return execFileSync('claude', ['--version'], { encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

class ForeignWipeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'foreign-wipe';
  }
}

// A foreign rebuild wiped our materialized inputs mid-run: workspace tree or
// scratch dir gone. Detected via file presence, not transcript text.
function foreignWipe(): boolean {
  return !fs.existsSync(path.join(CONSUMER, WS_REL))
    || !fs.existsSync(path.join(CONSUMER, SCRATCH_REL));
}

// Blueprint-mode dispatches are phase-sequence checked against the workspace
// state's current_phase_index, so the recorder moves the seeded phase pointer
// before each stage launch. One slot per forward move, in stage order.
function setWorkspacePhase(phaseName: string): void {
  const bpPath = path.join(CONSUMER, '.claude/workspaces/website/blueprints/local-business-website.md');
  const bp = yaml.load(fs.readFileSync(bpPath, 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') as {
    phases?: { name?: string }[];
  };
  const index = (bp.phases ?? []).findIndex((p) => p.name === phaseName);
  if (index < 0) fail('blueprint has no phase named ' + phaseName);
  const statePath = path.join(CONSUMER, WS_REL, 'orchestrator/state.md');
  const lines = fs.readFileSync(statePath, 'utf8').split(CHAR_NL).map((line) => {
    if (line.startsWith('phase:')) return 'phase: ' + phaseName;
    if (line.startsWith('current_phase_index:')) return 'current_phase_index: ' + index;
    return line;
  });
  fs.writeFileSync(statePath, lines.join(CHAR_NL));
}

// Stale hook state or a held lease from a previous run blocks admission.
function resetSessionState(): void {
  for (const rel of [
    '.spec/orchestrator/.hook-state.json',
    WS_REL + '/orchestrator/.hook-state.json',
  ]) {
    const p = path.join(CONSUMER, rel);
    if (fs.existsSync(p)) fs.rmSync(p);
  }
  const out = runBun(['.claude/workflow/scripts/release-session-lease.ts'], CONSUMER);
  log('lease: ' + out.trim());
}

function readTranscript(transcriptPath: string): TranscriptEntry[] {
  return fs.readFileSync(transcriptPath, 'utf8')
    .split(CHAR_NL)
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

// The required child tier is the dispatched skill's own declared pin: the
// model/effort pair in .claude/skills/<skill>/SKILL.md frontmatter (same
// skillPin idiom as composition-spine.test.ts), never the transcript under
// test.
function skillPin(skill: string): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(ROOT, '.claude', 'skills', skill, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(md) as { model?: string; effort?: string };
  return { model: fm.model ?? '', effort: fm.effort ?? '' };
}

function tierCheck(dispatch: SkillDispatchRecord): TierResult {
  const pin = skillPin(dispatch.skill);
  const entries = readTranscript(dispatch.child_transcript_path);
  const verdict = checkChildTier(dispatch, { path: dispatch.child_transcript_path, entries }, pin);
  return { pass: verdict.pass, failure: verdict.failure, model: pin.model, effort: pin.effort };
}

function findDispatch(record: SessionRecord, label: string): SkillDispatchRecord {
  if (record.dispatches.length === 0) fail(label + ': session captured zero Skill dispatches');
  if (record.dispatches.length > 1) log(label + ': session captured ' + record.dispatches.length + ' dispatches; using the first');
  return record.dispatches[0];
}

// Copy the hook-capture files for one dispatch into a recording dir so the
// tier-check provenance (pretool/posttool/subagentstop payloads) is committed.
function copyCapture(dispatch: SkillDispatchRecord, destDir: string): void {
  const captureDir = path.join(CONSUMER, '.temp', 'hook-capture');
  const names = [
    'pretool-' + dispatch.tool_use_id + '.json',
    'posttool-' + dispatch.tool_use_id + '.json',
    'subagentstop-' + dispatch.agent_id + '.json',
  ];
  for (const name of names) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) copyFile(src, path.join(destDir, 'hook-capture', name));
  }
}

function writeSessionJson(recDir: string, session: SessionRecord, dispatch: SkillDispatchRecord, tier: TierResult): void {
  writeJson(path.join(recDir, 'session.json'), {
    argv: session.argv,
    cwd: session.cwd,
    session_id: session.session_id,
    dispatch,
    tier_check: tier,
  });
}

async function dispatchStage(
  stageDir: string,
  skill: string,
  handoffRel: string,
  label: string,
): Promise<{ capture: StageCapture; tier: TierResult }> {
  resetSessionState();
  let session: SessionRecord;
  try {
    session = await launchSkillSession({
      consumer: CONSUMER,
      prompt: 'Invoke the Skill tool with skill "' + skill + '" and args "' + handoffRel + '". Then stop.',
      model: LAUNCH_PIN.model,
      effort: LAUNCH_PIN.effort,
      skipPermissions: false,
      allowedTools: ['Skill'],
    });
  } catch (error) {
    if (foreignWipe()) {
      throw new ForeignWipeError(label + ': consumer was rebuilt while the session ran (' + (error as Error).message.slice(0, 200) + ')');
    }
    throw error;
  }
  if (foreignWipe()) {
    throw new ForeignWipeError(label + ': consumer was rebuilt while the session ran');
  }
  const dispatch = findDispatch(session, label);
  if (dispatch.skill !== skill || dispatch.handoff_path !== handoffRel) {
    fail(label + ': unexpected dispatch ' + JSON.stringify(dispatch));
  }
  const tier = tierCheck(dispatch);
  fs.mkdirSync(stageDir, { recursive: true });
  copyFile(path.join(CONSUMER, handoffRel.slice(1)), path.join(stageDir, 'artifacts', 'handoff.json'));
  copyFile(dispatch.child_transcript_path, path.join(stageDir, 'transcript.jsonl'));
  copyCapture(dispatch, stageDir);
  writeSessionJson(stageDir, session, dispatch, tier);
  // A tier mismatch fails the stage outright (F2): evidence is written first,
  // then the capture refuses to claim success.
  if (!tier.pass) fail(label + ': tier check failed: ' + tier.failure + ' (declared pin ' + tier.model + '/' + tier.effort + ')');
  return { capture: { session, dispatch }, tier };
}

const today = (): string => new Date().toISOString().slice(0, 10);
const logPathRel = (id: string): string =>
  '/' + LOG_DIR_REL + '/' + MOCKUP_SKILL + '/' + today() + '-' + id + '.md';

// Minimal state/config the spec lane checks need. Seeded one slot before
// mockups-prep so the prep dispatch is the legal next move.
function seedSpec(nowIso: string): void {
  writeText(path.join(CONSUMER, '.spec/config.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "record-mockup-video"',
    'last_updated: "' + nowIso + '"',
    'mode: blueprint',
    'blueprint: local-business-website',
    '---',
    '',
    '# Project Config',
    '',
    'Recording consumer for the mockup-video live run.',
    '',
  ].join(CHAR_NL));
  writeText(path.join(CONSUMER, '.spec/orchestrator/state.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "record-mockup-video"',
    'last_updated: "' + nowIso + '"',
    'workspace: ' + WORKSPACE,
    '---',
    '',
    '# Orchestrator State',
    '',
  ].join(CHAR_NL));
  writeText(path.join(CONSUMER, WS_REL, 'orchestrator/state.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "record-mockup-video"',
    'workflow_state: ready',
    'mode: blueprint',
    'blueprint: local-business-website',
    'phase: design-system-impeccable-audit',
    'current_phase_index: 0',
    'active_agent: null',
    'blocked: false',
    'blocked_reason: null',
    'resume_state_path: null',
    'pending_units: []',
    'failed_units: []',
    'selected_extension_ids: []',
    'last_updated: "' + nowIso + '"',
    '---',
    '',
    '# Workspace State - ' + WORKSPACE,
    '',
  ].join(CHAR_NL));
}

// Encode one real MP4 with the project ffmpeg (never PATH): lavfi testsrc2
// visuals, optional sine audio track.
function encodeMp4(abs: string, args: string[], label: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const gen = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args, abs], { encoding: 'utf8' });
  if (gen.status !== 0) fail(label + ': ffmpeg exited ' + String(gen.status) + ': ' + gen.stderr.slice(0, 2000));
}

// Seed the walk inputs: tokens.yaml (recorded design-system output), the
// content dir, IA, brand assets, the source photo pool, and the source video
// pool.
async function materializeSeeds(): Promise<void> {
  resetScratch();
  fs.rmSync(path.join(CONSUMER, MEDIA_REL), { recursive: true, force: true });
  fs.rmSync(path.join(CONSUMER, OUTPUT_REL), { recursive: true, force: true });
  // Prior-run leftovers collide: a DONE log at the declared log_path blocks
  // re-dispatch and a stale emitted handoff would shadow the fresh write.
  fs.rmSync(path.join(CONSUMER, WS_REL, 'logs'), { recursive: true, force: true });
  fs.rmSync(path.join(CONSUMER, WS_REL, 'context'), { recursive: true, force: true });
  fs.rmSync(path.join(CONSUMER, HANDOFF_DIR_REL), { recursive: true, force: true });

  const tokens = fs.readFileSync(TOKENS_SOURCE, 'utf8')
    .split('Northlight Painting Co Website').join('Harborview Plumbing Website')
    .split('painting contractor').join('plumbing contractor');
  writeText(path.join(CONSUMER, WS_REL, 'deliverables/design/systems', WORKSPACE, 'tokens.yaml'), tokens);

  writeText(path.join(CONSUMER, WS_REL, 'deliverables/writing/pages', WORKSPACE, 'homepage.md'), HOMEPAGE_MD);
  writeText(path.join(CONSUMER, WS_REL, 'deliverables/writing/pages', WORKSPACE, 'about.md'), ABOUT_MD);
  copyFile(IA_SOURCE, path.join(CONSUMER, SCRATCH_REL, 'ia', 'architecture.md'));

  writeText(path.join(CONSUMER, WS_REL, 'context/design', WORKSPACE, 'brand/logo.svg'), LOGO_SVG);

  // Source pool: three large JPEG photos plus one RGBA PNG logo under logos/.
  // The optimizer derives .spec/shared/business/media/web/{photos,photo-map.json}.
  const photo = async (name: string, rgb: { r: number; g: number; b: number }): Promise<void> => {
    const buf = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: rgb } }).jpeg().toBuffer();
    writeBinary(path.join(CONSUMER, SEEDED_PHOTOS_REL, 'home', name), buf);
  };
  await photo('van-exterior.jpg', { r: 30, g: 91, b: 142 });
  await photo('team-at-work.jpg', { r: 61, g: 122, b: 95 });
  await photo('bathroom-renovation.jpg', { r: 217, g: 119, b: 6 });
  const logoPng = await sharp({ create: { width: 100, height: 100, channels: 4, background: { r: 30, g: 91, b: 142, alpha: 0.85 } } }).png().toBuffer();
  writeBinary(path.join(CONSUMER, SEEDED_PHOTOS_REL, 'logos', 'logo.png'), logoPng);
  writeText(path.join(CONSUMER, SEEDED_PHOTOS_REL, 'README.md'), [
    '# Photo Pool',
    '',
    '## Best For',
    '- van-exterior.jpg: hero and header backgrounds',
    '- team-at-work.jpg: about and trust sections',
    '- bathroom-renovation.jpg: gallery and proof sections',
    '- logos/logo.png: client logo',
    '',
  ].join(CHAR_NL));

  // Source video pool: one silent background loop, one content clip with a
  // sine audio track plus a companion English .vtt, and one silent
  // meaningful clip. The uses file declares the bg-loop / intro-clip /
  // silent-tour use ids the seeded brief hard-requires.
  encodeMp4(path.join(CONSUMER, BG_SOURCE_REL), [
    '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=30:duration=4',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-an',
  ], 'bg-loop seed');
  encodeMp4(path.join(CONSUMER, CONTENT_SOURCE_REL), [
    '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=30:duration=5',
    '-f', 'lavfi', '-i', 'sine=frequency=440:duration=5',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest',
  ], 'intro-clip seed');
  encodeMp4(path.join(CONSUMER, SILENT_SOURCE_REL), [
    '-f', 'lavfi', '-i', 'testsrc=size=640x360:rate=30:duration=4',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-an',
  ], 'silent-tour seed');
  writeText(path.join(CONSUMER, CONTENT_VTT_REL), INTRO_VTT);
  writeText(path.join(CONSUMER, HANDOFF_DIR_REL, '.gitkeep'), '');
}

function videoUsesDecl(listeningReview?: Record<string, unknown>): { uses: Record<string, unknown>[] } {
  return {
    uses: [
      {
        use_id: BG_USE_ID,
        source_path: BG_SOURCE_REL,
        role: 'background',
        captions: [],
        text_alternative: '',
      },
      {
        use_id: CONTENT_USE_ID,
        source_path: CONTENT_SOURCE_REL,
        role: 'content',
        captions: [{ path: CONTENT_VTT_REL, language: 'en', label: 'English' }],
        text_alternative: '',
        ...(listeningReview === undefined ? {} : { listening_review: listeningReview }),
      },
      {
        use_id: SILENT_USE_ID,
        source_path: SILENT_SOURCE_REL,
        role: 'content',
        captions: [],
        text_alternative: SILENT_ALT_TEXT,
      },
    ],
  };
}

// Run the photo + video intake optimizers so media/web/{photos,videos} +
// maps exist before the walk starts; the prep session then stages the pool
// via mockup-bundle. Video intake runs real twice: pass one holds the audio
// content use for a missing listening review while the silent content use
// produces on audio_tracks === 0, the bound review is written against the
// produced revisions, pass two publishes all three uses. The judge
// seam replays the committed quality-acceptable verdict (the same recording
// media-intake-spine.test.ts stage 2 feeds).
async function runOptimizers(): Promise<VideoMap> {
  const out = runBunOrFail(
    ['.claude/skills/_shared/scripts/photo-intake-optimizer.ts', '--spec-root', CONSUMER],
    CONSUMER,
    'photo-intake-optimizer',
  );
  log('photo optimizer: ' + out.trim().replace(/\n/g, ' | '));

  const recordedJudgment = JSON.parse(fs.readFileSync(JUDGE_RECORDING, 'utf8')) as QualityJudgment;
  const judge = (): QualityJudgment => ({ ...recordedJudgment, recording: JUDGE_RECORDING });
  const usesAbs = path.join(CONSUMER, VIDEO_USES_REL);
  writeJson(usesAbs, videoUsesDecl());
  const first = await runVideoIntake(CONSUMER, { judge });
  const introHold = first.map.holds.find((h) => h.use_id === CONTENT_USE_ID);
  if (introHold === undefined || first.map.uses.length !== 2 || first.map.holds.length !== 1) {
    fail('video intake pass one produced ' + first.map.uses.length + ' use(s) and holds ' + JSON.stringify(first.map.holds));
  }
  const silentFirst = first.map.uses.find((u) => u.use_id === SILENT_USE_ID);
  if (silentFirst === undefined || silentFirst.audio_tracks !== 0 || silentFirst.text_alternative !== SILENT_ALT_TEXT) {
    fail('silent-tour pass-one map entry is wrong: ' + JSON.stringify(silentFirst));
  }
  const m = REVIEW_RE.exec(introHold.reason);
  if (m === null) fail('intro-clip hold reason carries no produced revisions: ' + introHold.reason);
  writeJson(usesAbs, videoUsesDecl({
    reviewer: 'record-mockup-video',
    audio_track: '0:a:0',
    video_revision: m[1],
    caption_revision: m[2],
    speech_or_meaningful_sound: true,
    captions_cover_whole_track: true,
    date: today(),
  }));
  const bound = await runVideoIntake(CONSUMER, { judge });
  if (bound.produced !== 3 || bound.held !== 0) {
    fail('video intake pass two produced ' + bound.produced + ', held ' + bound.held + ': ' + JSON.stringify(bound.map.holds));
  }
  const silentBound = bound.map.uses.find((u) => u.use_id === SILENT_USE_ID);
  if (silentBound === undefined || silentBound.audio_tracks !== 0 || silentBound.text_alternative !== SILENT_ALT_TEXT) {
    fail('silent-tour bound map entry is wrong: ' + JSON.stringify(silentBound));
  }
  log('video intake: produced ' + bound.produced + ' uses, revision ' + bound.map.revision);
  return bound.map;
}

// U2's declareMediaPool role, extended to video: read the declared pools and
// refuse when the real entries the seeded brief requires are missing.
function declareMediaPool(videoMap: VideoMap): { photoCount: number; poolPaths: string[]; videoGroups: { use_id: string; role: string }[] } {
  const mapAbs = path.join(CONSUMER, PHOTO_MAP_REL);
  if (!fs.existsSync(mapAbs)) fail('no photo map at ' + PHOTO_MAP_REL + ' after optimizer run');
  const map = JSON.parse(fs.readFileSync(mapAbs, 'utf8')) as PhotoMap;
  const managed = MANAGED_PHOTOS_REL + '/';
  const poolPaths = map.entries
    .filter((e) => typeof e.output_path === 'string' && e.output_path.startsWith(managed))
    .map((e) => e.output_path.slice(managed.length));
  const photoCount = map.entries.filter((e) => e.kind === 'photo').length;
  if (photoCount < 2) fail('declared media pool holds ' + photoCount + ' photo(s); the proof needs >= 2');

  const byUse = new Map(videoMap.uses.map((u) => [u.use_id, u]));
  const bg = byUse.get(BG_USE_ID);
  const intro = byUse.get(CONTENT_USE_ID);
  const silent = byUse.get(SILENT_USE_ID);
  if (bg === undefined || bg.role !== 'background') fail('video map lacks the ' + BG_USE_ID + ' background use');
  if (intro === undefined || intro.role !== 'content') fail('video map lacks the ' + CONTENT_USE_ID + ' content use');
  if (intro.audio_tracks < 1) fail('intro-clip carries no audio track; the listening-review bind was meaningless');
  if (intro.captions.length !== 1 || intro.captions[0].language !== 'en') {
    fail('intro-clip map entry lacks the declared English caption: ' + JSON.stringify(intro.captions));
  }
  if (silent === undefined || silent.role !== 'content' || silent.audio_tracks !== 0 || silent.text_alternative !== SILENT_ALT_TEXT) {
    fail('video map lacks the ' + SILENT_USE_ID + ' silent content use with its text alternative: ' + JSON.stringify(silent));
  }
  return { photoCount, poolPaths, videoGroups: videoMap.uses.map((u) => ({ use_id: u.use_id, role: u.role })) };
}

function readProvenance(outDir: string): { files: { delivered_path?: string; kind?: string }[]; video_groups: VideoGroup[] } {
  const provenanceAbs = path.join(outDir, 'assets', 'provenance.json');
  if (!fs.existsSync(provenanceAbs)) fail('prep did not stage assets/provenance.json at ' + OUTPUT_REL);
  const parsed = JSON.parse(fs.readFileSync(provenanceAbs, 'utf8')) as { files?: { delivered_path?: string; kind?: string }[]; video_groups?: VideoGroup[] };
  return { files: parsed.files ?? [], video_groups: parsed.video_groups ?? [] };
}

// U2's requireOnlyMediaPaths role, plus the bundle + video assertions: every
// staged photo/video path is provenance-bound, video_groups[] carries both
// seeded uses, and every group member exists on disk under assets/videos/.
function assertBundleIntegrity(stageDir: string): { staged: Set<string>; groups: Map<string, VideoGroup> } {
  const outDir = path.join(CONSUMER, OUTPUT_REL);
  const provenanceAbs = path.join(outDir, 'assets', 'provenance.json');
  const provenance = readProvenance(outDir);
  const staged = new Set(provenance.files.map((f) => f.delivered_path).filter((p): p is string => typeof p === 'string'));
  const stagedPhotos = [...staged].filter((p) => p.startsWith('assets/photos/'));
  if (stagedPhotos.length < 2) fail('provenance stages ' + stagedPhotos.length + ' photo file(s); the proof needs >= 2');

  const groups = new Map(provenance.video_groups.map((g) => [g.use_id, g]));
  const bg = groups.get(BG_USE_ID);
  const intro = groups.get(CONTENT_USE_ID);
  const silent = groups.get(SILENT_USE_ID);
  if (bg === undefined || bg.role !== 'background') fail('provenance video_groups lacks ' + BG_USE_ID + ' with role background');
  if (intro === undefined || intro.role !== 'content') fail('provenance video_groups lacks ' + CONTENT_USE_ID + ' with role content');
  if (intro.captions.length !== 1 || intro.captions[0].srclang !== 'en') {
    fail('intro-clip video_group lacks the English caption member: ' + JSON.stringify(intro.captions));
  }
  if (silent === undefined || silent.role !== 'content' || silent.text_alternative !== SILENT_ALT_TEXT) {
    fail('provenance video_groups lacks ' + SILENT_USE_ID + ' with role content and its text alternative: ' + JSON.stringify(silent));
  }
  for (const group of provenance.video_groups) {
    for (const member of [group.video, group.poster, ...group.captions]) {
      if (!staged.has(member.delivered_path)) {
        fail('video_groups member ' + member.delivered_path + ' is not in provenance files[]');
      }
      if (!member.delivered_path.startsWith('assets/videos/')) {
        fail('video_groups member ' + member.delivered_path + ' is not under assets/videos/');
      }
      if (!fs.existsSync(path.join(outDir, member.delivered_path))) {
        fail('provenance names ' + member.delivered_path + ' but the file is absent');
      }
    }
  }
  for (const delivered of stagedPhotos) {
    if (!fs.existsSync(path.join(outDir, delivered))) fail('provenance names ' + delivered + ' but the file is absent');
  }

  const manifestAbs = path.join(outDir, 'manifest.yaml');
  if (!fs.existsSync(manifestAbs)) fail('prep did not write manifest.yaml at ' + OUTPUT_REL);
  const manifest = yaml.load(fs.readFileSync(manifestAbs, 'utf8')) as { units?: { unit_id?: unknown; asset_paths?: unknown }[] };
  const units = Array.isArray(manifest.units) ? manifest.units : [];
  if (units.length < 2) fail('manifest carries ' + units.length + ' unit(s); the proof needs >= 2');
  for (const unit of units) {
    const assetPaths = Array.isArray(unit.asset_paths) ? unit.asset_paths : [];
    for (const p of assetPaths) {
      if (typeof p !== 'string') fail('manifest unit ' + String(unit.unit_id) + ' asset_paths holds a non-string entry');
      const under = p.startsWith('/') ? p.slice(OUTPUT_REL.length + 2) : p;
      if (under.startsWith('assets/') && !staged.has(under)) {
        fail('unit ' + String(unit.unit_id) + ' declares ' + p + ' which is not in provenance.json');
      }
    }
  }
  copyFile(provenanceAbs, path.join(stageDir, 'artifacts', 'provenance.json'));
  copyFile(manifestAbs, path.join(stageDir, 'artifacts', 'manifest.yaml'));
  return { staged, groups };
}

// kit/video-playback.md per emitted HTML file: each use present on the
// page carries the right role markup, every video reference resolves to a
// video_groups delivered_path, a caption-bearing video emits its captions
// track, a group with a non-empty text_alternative renders that literal
// string on the page, and no video use_id or staged video path is filed
// through an images[] field. Coverage across pages is aggregated by the
// caller: a use may appear on a subset of recorded pages.
function assertVideoMarkup(htmlAbs: string, groups: Map<string, VideoGroup>, label: string): Set<string> {
  const html = fs.readFileSync(htmlAbs, 'utf8');
  const name = path.basename(htmlAbs);
  const tags = [...html.matchAll(/<video\b[^>]*>/gi)].map((m) => m[0]);
  // Lookbehind keeps bare 'src' from matching inside 'data-src'.
  const attr = (tag: string, a: string): string | null => {
    const m = new RegExp('(?<![-\\w])' + a + '\\s*=\\s*["\']([^"\']+)["\']', 'i').exec(tag);
    return m === null ? null : m[1];
  };
  const found = new Set<string>();
  for (const group of groups.values()) {
    const useId = group.use_id;
    const tag = tags.find((t) => attr(t, 'data-use-id') === useId);
    if (tag === undefined) continue;
    found.add(useId);
    if (attr(tag, 'data-video-role') !== group.role) {
      fail(label + ': ' + name + ' ' + useId + ' role markup is ' + String(attr(tag, 'data-video-role')) + ', expected ' + group.role);
    }
    if (group.role === 'background') {
      if (/(?<![-\w])src\s*=/.test(tag)) fail(label + ': ' + name + ' ' + useId + ' background video binds an eager src');
      if (attr(tag, 'data-src') !== group.video.delivered_path) {
        fail(label + ': ' + name + ' ' + useId + ' data-src is ' + String(attr(tag, 'data-src')) + ', expected ' + group.video.delivered_path);
      }
      for (const required of ['muted', 'playsinline', 'loop']) {
        if (!new RegExp('\\b' + required + '\\b', 'i').test(tag)) fail(label + ': ' + name + ' ' + useId + ' background video lacks ' + required);
      }
      if (/\bautoplay\b/i.test(tag)) fail(label + ': ' + name + ' ' + useId + ' background video carries autoplay');
      // The pause affordance is contract markup: a toggle button bound to
      // this use_id rendered visible (never emitted hidden), plus the
      // controller's functional invariants — the visitor-pause flag marked
      // on the toggle click, autoplay gated on it, any controller-initiated
      // pause compensated so it never marks the flag, a reduced-motion
      // check, and native controls on denial. The contract admits
      // functionally equivalent controllers, so these check the invariant
      // shapes rather than verbatim script text; the persisted-pause
      // behavior itself is proven live by the acceptance spec's real
      // toggle click.
      const toggle = new RegExp('<button\\b[^>]*data-video-toggle=["\']' + useId + '["\'][^>]*>', 'i').exec(html);
      if (toggle === null) fail(label + ': ' + name + ' lacks the <button data-video-toggle="' + useId + '"> pause affordance');
      if (/[\s>]hidden(?=[\s>/=])/i.test(toggle[0])) fail(label + ': ' + name + ' ' + useId + ' toggle button is emitted hidden; the visitor pause control must stay visible');
      if (!/\buserPaused\b/.test(html)) {
        fail(label + ': ' + name + ' ' + useId + ' controller lacks a userPaused flag; visitor pause cannot persist across re-entry');
      }
      if (!/addEventListener\(\s*['"]click['"][\s\S]{0,400}?\bpause\(\)/.test(html)
          || !/addEventListener\(\s*['"]click['"][\s\S]{0,400}?\w+\s*=\s*(?:true|false|!video\.paused)/.test(html)) {
        fail(label + ': ' + name + ' ' + useId + ' toggle click does not toggle playback and mark the visitor-pause flag');
      }
      if (!/!userPaused|if\s*\(\s*userPaused[\s)]/.test(html)) {
        fail(label + ': ' + name + ' ' + useId + ' autoplay restart is not gated on the visitor-pause flag');
      }
      // Compensation: either the controller flags its own pause() first, or
      // the pause listener only marks the flag conditionally / not at all.
      // An unconditional mark inside the pause listener combined with a
      // controller pause() dead-ends autoplay on re-entry.
      const flaggedPause = /\b\w+\s*=\s*true[^;]*;[\s\S]{0,40}?video\.pause\(\)/.test(html);
      const listenerMarks = /addEventListener\(\s*['"]pause['"]\s*,\s*(?:function\b|[^,]{0,40}=>)[\s\S]{0,300}?\w+\s*=\s*true/.test(html);
      const listenerGuarded = /addEventListener\(\s*['"]pause['"]\s*,\s*(?:function\b|[^,]{0,40}=>)[\s\S]{0,300}?\bif\s*\([\s\S]{0,150}?\w+\s*=\s*true/.test(html);
      if (listenerMarks && !flaggedPause && !listenerGuarded) {
        fail(label + ': ' + name + ' ' + useId + ' pause listener marks the visitor flag unconditionally while a controller pause() exists; scroll exit dead-ends autoplay');
      }
      if (!/matchMedia\(\s*['"]\(prefers-reduced-motion: reduce\)['"]\s*\)/.test(html)) {
        fail(label + ': ' + name + ' ' + useId + ' controller never checks prefers-reduced-motion; the source would bind under reduced motion');
      }
      if (!/controls\s*=\s*true|setAttribute\(\s*['"]controls['"]/.test(html)) {
        fail(label + ': ' + name + ' ' + useId + ' controller reveals no native controls on play() denial');
      }
    } else {
      if (attr(tag, 'src') !== group.video.delivered_path) {
        fail(label + ': ' + name + ' ' + useId + ' content src is ' + String(attr(tag, 'src')) + ', expected ' + group.video.delivered_path);
      }
      if (!/\bcontrols\b/i.test(tag)) fail(label + ': ' + name + ' ' + useId + ' content video lacks controls');
      if (/\bautoplay\b/i.test(tag)) fail(label + ': ' + name + ' ' + useId + ' content video carries autoplay');
      if (/\bmuted\b/i.test(tag)) fail(label + ': ' + name + ' ' + useId + ' content video is muted');
    }
    if (attr(tag, 'poster') !== group.poster.delivered_path) {
      fail(label + ': ' + name + ' ' + useId + ' poster is ' + String(attr(tag, 'poster')) + ', expected ' + group.poster.delivered_path);
    }
    for (const caption of group.captions) {
      const trackRe = new RegExp('<track\\b(?=[^>]*\\bkind\\s*=\\s*["\']captions["\'])(?=[^>]*\\bsrc\\s*=\\s*["\']' + caption.delivered_path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '["\'])[^>]*>', 'i');
      const track = trackRe.exec(html);
      if (track === null) fail(label + ': ' + name + ' has no <track kind="captions"> bound to ' + caption.delivered_path);
      for (const a of ['srclang', 'label'] as const) {
        const want = a === 'srclang' ? caption.srclang : caption.label;
        const got = attr(track[0], a);
        if (got !== want) fail(label + ': ' + name + ' captions track ' + a + ' is ' + String(got) + ', expected ' + want);
      }
    }
    if (typeof group.text_alternative === 'string' && group.text_alternative !== '' && !html.includes(group.text_alternative)) {
      fail(label + ': ' + name + ' does not render ' + useId + "'s text alternative '" + group.text_alternative + "'");
    }
  }
  const videoDelivered = new Set([...groups.values()].flatMap((g) => [g.video.delivered_path, g.poster.delivered_path, ...g.captions.map((c) => c.delivered_path)]));
  for (const m of html.matchAll(/images\s*[:=]\s*\[([^\]]*)\]/gi)) {
    for (const useId of groups.keys()) {
      if (m[1].includes(useId)) fail(label + ': ' + name + ' files video use_id ' + useId + ' through images[]');
    }
    for (const ref of videoDelivered) {
      if (m[1].includes(ref)) fail(label + ': ' + name + ' files staged video ' + ref + ' through images[]');
    }
  }
  return found;
}

// Hash-indexed tree snapshot for the write-scope diffs.
function snapshotDir(root: string): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (dir: string): void => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile()) {
        const bytes = fs.readFileSync(abs);
        out.set(abs.slice(root.length + 1), createHash('sha256').update(bytes).digest('hex'));
      }
    }
  };
  walk(root);
  return out;
}

// After a dispatch the only deliverable writes allowed are the named files;
// video bytes must never be written by a session (worker binary writes are
// refused by the gate, so any new media byte is a violation).
function diffDeliverableWrites(
  before: Map<string, string>,
  after: Map<string, string>,
  allowed: RegExp,
  label: string,
): void {
  const violations: string[] = [];
  for (const [rel, hash] of after) {
    const beforeHash = before.get(rel);
    if (beforeHash === hash) continue;
    if (!allowed.test(rel)) violations.push(rel);
  }
  for (const rel of before.keys()) {
    if (!after.has(rel)) violations.push('deleted:' + rel);
  }
  if (violations.length > 0) {
    fail(label + ': writes outside the declared output window: ' + violations.join(', '));
  }
}

// A variant media reference must be assets/…-relative and resolve to a
// provenance-staged file; no ../ traversal, root-absolute, or remote media.
// Video markup is checked separately by assertVideoMarkup.
function assertVariantMediaRefs(variantAbs: string, staged: Set<string>): void {
  const html = fs.readFileSync(variantAbs, 'utf8');
  const refs: string[] = [];
  for (const m of html.matchAll(/(?:src|href|poster|data-src|action)\s*=\s*["']([^"']+)["']/gi)) refs.push(m[1]);
  for (const m of html.matchAll(/srcset\s*=\s*["']([^"']+)["']/gi)) {
    for (const part of m[1].split(',')) refs.push(part.trim().split(/\s+/)[0]);
  }
  for (const m of html.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) refs.push(m[1]);
  const mediaExt = /\.(jpe?g|png|webp|avif|tiff?|gif|mp4|webm|mov|vtt)([?#]|$)/i;
  const violations: string[] = [];
  for (const raw of refs) {
    if (!mediaExt.test(raw)) continue;
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) {
      violations.push('remote media ref ' + raw);
      continue;
    }
    const clean = raw.split(/[?#]/)[0];
    if (!clean.startsWith('assets/')) {
      violations.push('non-staged media ref ' + raw);
      continue;
    }
    if (!staged.has(clean)) violations.push('media ref outside the staged bundle ' + raw);
  }
  if (violations.length > 0) {
    fail('variant ' + path.basename(variantAbs) + ' references non-bundle media: ' + violations.join(', '));
  }
}

// Scan a child transcript for Write/Edit calls to binary-extension paths. The
// write gate refuses these; a scan finding one means the gate failed open
// and the recording cannot stand.
function assertNoBinaryWrites(transcriptPath: string, label: string): void {
  const entries = readTranscript(transcriptPath);
  const hits: string[] = [];
  for (const entry of entries) {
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
  if (hits.length > 0) fail(label + ': binary write call in transcript: ' + hits.join(', '));
}

function writePrepHandoff(): string {
  const id = 'mockup-video-prep';
  const rel = '/' + HANDOFF_DIR_REL + '/' + id + '.json';
  writeJson(path.join(CONSUMER, HANDOFF_DIR_REL, id + '.json'), {
    '$schema': 'handoff-v1',
    id,
    mode: 'blueprint',
    skill: MOCKUP_SKILL,
    blueprint: 'local-business-website',
    phase: 'mockups-prep',
    scope: 'prep',
    route: 'variant-planner',
    objective: 'Plan the homepage variants for ' + WORKSPACE + ' (mockup-video walk); stage the photo and video pools into output_path and publish the manifest plus batch assignments.',
    inputs: {
      master_handoff_path: '/' + HANDOFF_DIR_REL + '/' + id + '.json',
      client_direction: CLIENT_DIRECTION,
      pages: ['homepage', 'about'],
      variant_count: 2,
      content_path: '/' + WS_REL + '/deliverables/writing/pages/' + WORKSPACE + '/',
      output_path: '/' + OUTPUT_REL + '/',
      design_system_path: '/' + WS_REL + '/deliverables/design/systems/' + WORKSPACE + '/',
      brand_assets_path: '/' + WS_REL + '/context/design/' + WORKSPACE + '/brand/',
      media_path: '/' + MANAGED_PHOTOS_REL + '/',
      ia_path: '/' + SCRATCH_REL + '/ia/architecture.md',
    },
    verified_inputs: ['master_handoff_path', 'content_path', 'output_path', 'design_system_path', 'brand_assets_path', 'media_path', 'ia_path'],
    outputs: {
      deliverable_dir: '/' + OUTPUT_REL + '/',
      log_path: logPathRel(id),
    },
    user_confirmation: { proceed: true },
  });
  return rel;
}

function writeFinalizeHandoff(): string {
  const id = 'mockup-video-finalize';
  const rel = '/' + HANDOFF_DIR_REL + '/' + id + '.json';
  writeJson(path.join(CONSUMER, HANDOFF_DIR_REL, id + '.json'), {
    '$schema': 'handoff-v1',
    id,
    mode: 'blueprint',
    skill: MOCKUP_SKILL,
    blueprint: 'local-business-website',
    phase: 'mockups-finalize',
    scope: 'finalize',
    route: 'variant-finalize',
    objective: 'Assemble the variant notes and mockup notes for ' + WORKSPACE + '; run the font-delivery, video path-correctness and bundle checks.',
    inputs: {
      assignments_path: '/' + UNIT_SPECS_REL + '/_variant-assignments.yaml',
      output_path: '/' + OUTPUT_REL + '/',
      master_handoff_path: '/' + HANDOFF_DIR_REL + '/mockup-video-prep.json',
      design_system_path: '/' + WS_REL + '/deliverables/design/systems/' + WORKSPACE + '/',
      content_path: '/' + WS_REL + '/deliverables/writing/pages/' + WORKSPACE + '/',
      media_path: '/' + MANAGED_PHOTOS_REL,
    },
    verified_inputs: ['assignments_path', 'output_path', 'master_handoff_path', 'design_system_path', 'media_path'],
    outputs: {
      deliverable_dir: '/' + OUTPUT_REL + '/',
      log_path: logPathRel(id),
    },
    user_confirmation: { proceed: true },
  });
  return rel;
}

function runFit(stageDir: string): void {
  const out = runBunOrFail([
    '.claude/skills/_shared/scripts/batch-lane.ts', 'fit',
    '/' + OUTPUT_REL + '/manifest.yaml',
    '/' + OUTPUT_REL + '/_batch-assignments.yaml',
    BATCH_SKILL,
  ], CONSUMER, 'batch-lane fit');
  writeText(path.join(stageDir, 'artifacts', 'fit.txt'), out);
  if (/reason=\S+/.test(out)) fail('batch-lane fit refused the published assignments: ' + out.trim());
}

function runCreate(stageDir: string): string[] {
  fs.mkdirSync(path.join(CONSUMER, LOG_DIR_REL, BATCH_SKILL), { recursive: true });
  writeText(path.join(CONSUMER, SCRATCH_REL, 'objective.md'), [
    '# Objective',
    '',
    'Build the mockup bundle variant set with video markup.',
    '',
  ].join(CHAR_NL));
  const out = runBunOrFail([
    '.claude/skills/_shared/scripts/batch-lane.ts', 'create',
    '/' + OUTPUT_REL + '/manifest.yaml',
    '/' + OUTPUT_REL + '/_batch-assignments.yaml',
    '/' + HANDOFF_DIR_REL,
    'mockup-video-mockups',
    '1',
    '/' + SCRATCH_REL + '/objective.md',
    '/' + LOG_DIR_REL + '/' + BATCH_SKILL,
    'mockups',
    BATCH_SKILL,
  ], CONSUMER, 'batch-lane create');
  writeText(path.join(stageDir, 'artifacts', 'create.txt'), out);
  const files = out.split(CHAR_NL)
    .map((line) => line.trim())
    .filter((line) => /\.json \d+$/.test(line))
    .map((line) => line.split(' ')[0]);
  if (files.length === 0) fail('batch-lane create emitted no handoffs: ' + out);
  for (const absPath of files) {
    copyFile(absPath, path.join(stageDir, 'handoffs', path.basename(absPath)));
  }
  return files;
}

// Per-design delivery folders: each emitted variant becomes one folder
// holding the emitted HTML plus its resolved assets/ tree, verbatim.
function buildDeliveryFolders(
  outDir: string,
  stageDir: string,
  staged: Set<string>,
  groups: Map<string, VideoGroup>,
): { folders: { name: string; dir_abs: string; page: string; staged_files: string[] }[] } {
  const manifest = yaml.load(fs.readFileSync(path.join(outDir, 'manifest.yaml'), 'utf8')) as { units?: { path?: unknown }[] };
  const paths = (manifest.units ?? [])
    .map((u) => u.path)
    .filter((p): p is string => typeof p === 'string' && p.endsWith('.html'))
    .map((p) => path.posix.basename(p));
  if (paths.length !== 2) fail('expected exactly 2 emitted variant files, found ' + paths.length);

  const folders: { name: string; dir_abs: string; page: string; staged_files: string[] }[] = [];
  const covered = new Set<string>();
  for (const file of paths) {
    const name = file.replace(/\.html$/, '');
    const folderAbs = path.join(outDir, name);
    fs.mkdirSync(folderAbs, { recursive: true });
    copyFile(path.join(outDir, file), path.join(folderAbs, file));
    copyDir(path.join(outDir, 'assets'), path.join(folderAbs, 'assets'));
    // Same reference set the Lens publish stages: local files that exist,
    // plus escapes that refuse the folder outright.
    const refs = localAssetRefs(fs.readFileSync(path.join(folderAbs, file), 'utf8'), folderAbs, folderAbs);
    if (refs.skipped.length > 0) {
      fail('variant ' + file + ' carries skipped references: ' + refs.skipped.join(', '));
    }
    for (const rel of refs.staged) {
      if (!rel.startsWith('assets/')) {
        fail('variant ' + file + ' resolves a non-assets dependency ' + rel);
      }
    }
    folders.push({ name, dir_abs: folderAbs, page: file, staged_files: [...staged] });
    assertVariantMediaRefs(path.join(folderAbs, file), staged);
    for (const useId of assertVideoMarkup(path.join(folderAbs, file), groups, 'delivery ' + name)) {
      covered.add(useId);
    }
    copyFile(path.join(outDir, 'assets', 'provenance.json'), path.join(stageDir, 'artifacts', name + '.provenance.json'));
  }

  // Coverage: every declared use appears on at least one recorded page with
  // the role markup and member refs asserted above; silent-tour's page also
  // carries its literal text_alternative (checked inside assertVideoMarkup).
  for (const useId of groups.keys()) {
    if (!covered.has(useId)) {
      fail('no recorded page carries a <video data-use-id="' + useId + '">');
    }
  }

  // The stage-5 replay consumes the recorded delivery: media/ is a verbatim
  // copy of the recorded consumer .spec/shared/business/media tree — the
  // seeded photo + video sources, the final video-uses.json, and the managed
  // web pool with photo-map.json + video-map.json — so a temp spec root can
  // replay staging without re-encoding; assets/ is the recorded staged
  // assets tree (provenance kept as provenance.recorded.json so a live
  // re-stage never collides); pages/ the recorded per-folder variant HTML.
  // Committed under fixtures/mockup-video/delivery/.
  const deliveryRoot = path.join(RECORDINGS_ROOT, 'delivery');
  copyDir(path.join(CONSUMER, MEDIA_REL), path.join(deliveryRoot, 'media'));
  fs.mkdirSync(path.join(deliveryRoot, 'assets'), { recursive: true });
  for (const entry of fs.readdirSync(path.join(outDir, 'assets'), { withFileTypes: true })) {
    const name = entry.name === 'provenance.json' ? 'provenance.recorded.json' : entry.name;
    const src = path.join(outDir, 'assets', entry.name);
    if (entry.isDirectory()) copyDir(src, path.join(deliveryRoot, 'assets', name));
    else if (entry.isFile()) copyFile(src, path.join(deliveryRoot, 'assets', name));
  }
  for (const folder of folders) {
    copyFile(path.join(folder.dir_abs, folder.page), path.join(deliveryRoot, 'pages', folder.page));
  }

  return { folders };
}

// Build the trusted consumer once per run and seed it. The returned
// consumer is disposed in main's finally.
async function buildConsumer(): Promise<AcceptanceConsumer> {
  const status = runGit(['status', '--porcelain'], ROOT);
  if (status !== '') {
    fail('dirty worktree; commit before recording (recordings are written after the consumer build):' + CHAR_NL + status);
  }
  log('rebuilding trusted consumer at ' + CONSUMER);
  const consumer = await createAcceptanceConsumer({ root: ROOT });
  try {
    await rematerializeConsumer();
  } catch (error) {
    consumer.dispose();
    throw error;
  }
  return consumer;
}

// Re-seed after a foreign wipe emptied the consumer mid-run. No rebuild: the
// run still holds the lane lock, so a second build would deadlock on it.
async function rematerializeConsumer(): Promise<void> {
  seedSpec(new Date().toISOString());
  await materializeSeeds();
}

interface WalkResult {
  stages: { name: string; capture: StageCapture; tier: TierResult }[];
  handoffFiles: string[];
  folders: { name: string; dir_abs: string; page: string; staged_files: string[] }[];
  photoCount: number;
  poolPaths: string[];
  videoGroups: { use_id: string; role: string }[];
}

async function runWalk(): Promise<WalkResult> {
  // Clear stale stage dirs so a rerun never mixes recordings across runs.
  fs.rmSync(path.join(RECORDINGS_ROOT, 'recordings'), { recursive: true, force: true });
  fs.rmSync(path.join(RECORDINGS_ROOT, 'evidence'), { recursive: true, force: true });
  fs.rmSync(path.join(RECORDINGS_ROOT, 'delivery'), { recursive: true, force: true });
  const stages: WalkResult['stages'] = [];

  // --- prep: design-create-mockup route=variant-planner ---
  setWorkspacePhase('mockups-prep');
  const prepDir = path.join(RECORDINGS_ROOT, 'recordings', 'mockups-prep');
  const prepHandoff = writePrepHandoff();
  const prep = await dispatchStage(prepDir, MOCKUP_SKILL, prepHandoff, 'prep');
  stages.push({ name: 'mockups-prep', ...prep });
  log('prep: session ' + prep.capture.session.session_id + ' dispatch ' + prep.capture.dispatch.agent_id);

  const { staged, groups } = assertBundleIntegrity(prepDir);
  const map = JSON.parse(fs.readFileSync(path.join(CONSUMER, VIDEO_MAP_REL), 'utf8')) as VideoMap;
  const pool = declareMediaPool(map);
  log('pool: ' + pool.photoCount + ' photo entries, video uses ' + pool.videoGroups.map((g) => g.use_id + ':' + g.role).join(', '));
  copyFile(path.join(CONSUMER, VIDEO_USES_REL), path.join(prepDir, 'artifacts', 'video-uses.json'));
  copyFile(path.join(CONSUMER, VIDEO_MAP_REL), path.join(prepDir, 'artifacts', 'video-map.json'));

  const outDir = path.join(CONSUMER, OUTPUT_REL);
  const assignmentsAbs = path.join(outDir, '_batch-assignments.yaml');
  if (!fs.existsSync(assignmentsAbs)) {
    if (foreignWipe()) throw new ForeignWipeError('prep: _batch-assignments.yaml missing after foreign consumer wipe');
    fail('prep did not publish _batch-assignments.yaml at ' + OUTPUT_REL);
  }
  copyFile(assignmentsAbs, path.join(prepDir, 'artifacts', '_batch-assignments.yaml'));
  const specDir = path.join(CONSUMER, UNIT_SPECS_REL);
  if (fs.existsSync(specDir)) copyDir(specDir, path.join(prepDir, 'artifacts', 'unit-specs'));

  // --- batch lane: fit then create over the published assignments ---
  const batchDir = path.join(RECORDINGS_ROOT, 'recordings', 'mockups');
  runFit(batchDir);
  const handoffFiles = runCreate(batchDir);
  if (handoffFiles.length !== 2) fail('batch-lane create emitted ' + handoffFiles.length + ' handoffs; expected 2');
  log('create: ' + handoffFiles.length + ' batch handoffs');

  // --- mockups: one design-variant-batch dispatch per emitted handoff ---
  setWorkspacePhase('mockups');
  for (const [i, absPath] of handoffFiles.entries()) {
    const stageName = 'mockups-b' + String(i + 1);
    const stageDir = path.join(RECORDINGS_ROOT, 'recordings', stageName);
    const handoffRel = repoRel(absPath);
    const before = snapshotDir(outDir);
    const result = await dispatchStage(stageDir, BATCH_SKILL, handoffRel, stageName);
    stages.push({ name: stageName, ...result });
    log(stageName + ': session ' + result.capture.session.session_id + ' dispatch ' + result.capture.dispatch.agent_id);
    diffDeliverableWrites(before, snapshotDir(outDir), /^(variant-[\w-]+\.html|manifest\.yaml|unit-outcomes\.json(\.lock)?)$/, stageName);
    assertNoBinaryWrites(result.capture.dispatch.child_transcript_path, stageName);
  }

  // --- finalize: design-create-mockup route=variant-finalize ---
  setWorkspacePhase('mockups-finalize');
  const finDir = path.join(RECORDINGS_ROOT, 'recordings', 'mockups-finalize');
  const finHandoff = writeFinalizeHandoff();
  const beforeFin = snapshotDir(outDir);
  const fin = await dispatchStage(finDir, MOCKUP_SKILL, finHandoff, 'finalize');
  stages.push({ name: 'mockups-finalize', ...fin });
  log('finalize: session ' + fin.capture.session.session_id + ' dispatch ' + fin.capture.dispatch.agent_id);
  diffDeliverableWrites(beforeFin, snapshotDir(outDir), /^(_[\w-]+\.(md|yaml)|manifest\.yaml|unit-outcomes\.json(\.lock)?)$/, 'finalize');
  assertNoBinaryWrites(fin.capture.dispatch.child_transcript_path, 'finalize');
  for (const name of fs.readdirSync(outDir).filter((f) => /^_[\w-]+\.(md|yaml)$/.test(f) || f === 'manifest.yaml')) {
    copyFile(path.join(outDir, name), path.join(finDir, 'artifacts', name));
  }

  const { folders } = buildDeliveryFolders(outDir, finDir, staged, groups);
  return { stages, handoffFiles, folders, photoCount: pool.photoCount, poolPaths: pool.poolPaths, videoGroups: pool.videoGroups };
}

process.on('exit', () => {
  if (scratchRoot !== null) fs.rmSync(scratchRoot, { recursive: true, force: true });
});

async function main(): Promise<void> {
  for (const key of STRIPPED_ENV_VARS) delete process.env[key];
  const revision = runGit(['rev-parse', 'HEAD'], ROOT);
  log('source revision ' + revision.slice(0, 12));

  const consumer = await buildConsumer();
  try {
    let result: WalkResult | null = null;
    for (let attempt = 1; attempt <= MAX_FOREIGN_WIPE_RETRIES; attempt++) {
      try {
        await runOptimizers();
        result = await runWalk();
        break;
      } catch (error) {
        if (!(error instanceof ForeignWipeError) || attempt === MAX_FOREIGN_WIPE_RETRIES) throw error;
        log('walk wiped by a foreign consumer rebuild; re-materializing and retrying (' + attempt + '/' + MAX_FOREIGN_WIPE_RETRIES + ')');
        await rematerializeConsumer();
      }
    }
    if (result === null) fail('walk produced no result');

    const evidenceRoot = path.join(RECORDINGS_ROOT, 'evidence', 'mockup-video');
    fs.mkdirSync(evidenceRoot, { recursive: true });
    writeJson(path.join(evidenceRoot, 'walk.json'), {
      generated_at_utc: new Date().toISOString(),
      source_repo: ROOT,
      source_revision: revision,
      consumer_path: CONSUMER,
      client_slug: CLIENT_SLUG,
      design: DESIGN_SLUG,
      prefix: '/' + CLIENT_SLUG + '/' + DESIGN_SLUG + '/',
      folders: result.folders.map((f) => ({
        name: f.name,
        dir_abs: f.dir_abs,
        page: f.page,
        staged_files: f.staged_files,
      })),
      media_pool_paths: result.poolPaths,
      video_uses: result.videoGroups,
      stages: result.stages.map((s) => ({
        name: s.name,
        session_id: s.capture.session.session_id,
        dispatch_id: s.capture.dispatch.agent_id,
        skill: s.capture.dispatch.skill,
        handoff_path: s.capture.dispatch.handoff_path,
        tier: s.tier,
      })),
      launch: { consumer: CONSUMER, ...LAUNCH_PIN, skip_permissions: false },
      all_tier_pass: result.stages.every((s) => s.tier.pass),
    });

    writeText(path.join(RECORDINGS_ROOT, 'README.md'), [
      '# mockup-video recording',
      '',
      '- captured: ' + new Date().toISOString(),
      '- source revision: ' + revision,
      '- parent model pin (claude -p launcher): ' + LAUNCH_PIN.model + ' (effort ' + LAUNCH_PIN.effort + ')',
      '- child tier: each dispatched skill\'s declared SKILL.md frontmatter model/effort (claude-opus-5-5/medium for design-create-mockup and design-variant-batch), verified by checkChildTier at capture and replay',
      '- capture command: bun .claude/workflow/scripts/record-mockup-video.ts',
      '- claude: ' + claudeVersion(),
      '- fixture media: bg-loop.mp4 + intro-clip.mp4 + silent-tour.mp4 encoded by ffmpeg-static (' + FFMPEG + '); intro-clip carries a 440Hz sine audio track and a companion English .vtt, silent-tour is audio-free and declares a text_alternative',
      '- quality judge: the recorded verdict at .claude/hooks/tests/fixtures/video-intake/recordings/quality-acceptable/verdict.json replayed through the runVideoIntake judge seam',
      '',
      'Stages: mockups-prep (variant-planner), mockups-b1/b2 (design-variant-batch),',
      'mockups-finalize (variant-finalize). The mockups dir holds batch-lane evidence',
      '(fit.txt, create.txt, emitted handoffs). Each stage dir holds session.json,',
      'transcript.jsonl, hook-capture payloads, and copied artifacts.',
      '',
      'evidence/mockup-video/walk.json is the walk contract the stage-5 replay and',
      'the U6 spec consume (MOCKUP_VIDEO_PROOF_DIR + MOCKUP_VIDEO_WALK_JSON).',
      '',
      'delivery/: the recorded delivery the stage-5 replay consumes — media/ is a',
      'verbatim copy of the recorded consumer .spec/shared/business/media tree',
      '(seeded photo + video sources, final video-uses.json, managed web pool with',
      'photo-map.json + video-map.json), assets/ the recorded staged assets tree',
      '(recorded provenance kept as assets/provenance.recorded.json so a live',
      're-stage never collides), pages/ the recorded per-folder variant HTML.',
      'Contents are self-authenticating: every provenance-covered file under',
      'assets/ hashes to its recorded derivative_hash and every video_groups',
      'member is hash-bound. A re-record overwrites it.',
      '',
    ].join(CHAR_NL));

    // Recordings land last: the consumer build above already proved a clean
    // tree, and nothing in the walk needs these files.
    log('wrote ' + path.join(RECORDINGS_ROOT, 'evidence/mockup-video/walk.json'));
    for (const s of result.stages) {
      log(s.name + ' tier ' + (s.tier.pass ? 'pass' : 'FAIL: ' + s.tier.failure));
    }
    if (!result.stages.every((s) => s.tier.pass)) fail('one or more tier checks failed');
    log('done');
  } finally {
    consumer.dispose();
  }
}

await main();

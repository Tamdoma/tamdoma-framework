#!/usr/bin/env bun
/**
 * record-mockup-bundle.ts — mockup-asset-bundle leaf, worker U4.
 *
 * Records the real mockup variant walk against the trusted context-acceptance
 * consumer: seed a local-business-website workspace carrying a declared media
 * pool, dispatch design-create-mockup prep (route variant-planner), run
 * batch-lane fit + create over the published manifest/assignments, dispatch
 * one design-variant-batch worker per emitted handoff, then dispatch
 * design-create-mockup finalize (route variant-finalize). Per-dispatch:
 * declared-pin tier check (skill frontmatter model/effort, F2) plus the deliverable assertions — emitted
 * files only under output_path (AC5), a staged + hashed assets/ bundle with
 * provenance.json, at least two photo-map-bound photo files, and variants
 * referencing only assets/…-relative staged files (AC4). The deliverable dir
 * is then staged as two per-design folders for the Playwright escape proof
 * (AC1) and the walk contract + session records are committed under
 * .claude/hooks/tests/fixtures/mockup-bundle/ (AC2).
 *
 * Requires the trusted consumer at CONSUMER_ROOT. The consumer is rebuilt
 * from HEAD per run (a clean worktree is required) and emptied when the
 * run ends. The consumer's .temp/mockup-bundle is a symlink to a
 * fresh mkdtemp under os.tmpdir(), removed at process exit.
 *
 *   bun .claude/workflow/scripts/record-mockup-bundle.ts
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { createHash } from 'crypto';
import { execFileSync } from 'child_process';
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
import { localAssetRefs } from '../../skills/dev-lens-connector/scripts/stage-publish-set';
import { LENS_MOCKUP_CONTENT_TYPES } from '../../../integrations/lens/mockup-types';

const ROOT = path.resolve(__dirname, '../../..');
const RECORDINGS_ROOT = path.join(ROOT, '.claude/hooks/tests/fixtures/mockup-bundle');
const CONSUMER = CONSUMER_ROOT;
const MAX_FOREIGN_WIPE_RETRIES = 3;

const WORKSPACE = 'mockup';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
// Contract path inside the consumer: handoffs and recordings keep the
// consumer-relative .temp/mockup-bundle strings, while the dir itself is a
// symlink to a per-run mkdtemp under os.tmpdir() so the bytes never sit in
// the checkout's .temp tree.
const SCRATCH_REL = '.temp/mockup-bundle';
const SCRATCH_ABS = path.join(CONSUMER, SCRATCH_REL);
let scratchRoot: string | null = null;

function resetScratch(): void {
  if (scratchRoot !== null) fs.rmSync(scratchRoot, { recursive: true, force: true });
  scratchRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mockup-bundle-'));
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
const MEDIA_REL = '.spec/shared/business/media';
const SEEDED_PHOTOS_REL = MEDIA_REL + '/photos';

// Sonnet 5.5 medium pins the 'claude -p' parent launch only. Each dispatched
// child skill carries its own declared tier pin (see skillPin below).
const LAUNCH_PIN = { model: 'claude-sonnet-5-5', effort: 'medium' } as const;

const CHAR_NL = '\n';

// AC4 binary-extension set: every staged-asset type minus text types,
// plus .svg (XML but binary-shaped to the write gate).
const BINARY_WRITE_EXTS = new Set(
  Object.keys(LENS_MOCKUP_CONTENT_TYPES)
    .filter((ext) => !['.html', '.css', '.js', '.mjs', '.json', '.vtt'].includes(ext))
    .concat(['.svg']),
);

const STRIPPED_ENV_VARS = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT'];

const CLIENT_SLUG = 'mockup-bundle';
const DESIGN_SLUG = 'homepage-mockups';
const CLIENT_DIRECTION =
  'Harborview Plumbing is a calm, competent local shop — trustworthy, not flashy. ' +
  'Hard requirements: every homepage variant must use the real staged project photos ' +
  'from the media pool (never placeholders, stock imagery, or external photo URLs), ' +
  'must show the business logo, and must keep the request-a-callback CTA visible. ' +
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
  '',
  '## about',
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


interface TierResult { pass: boolean; failure: string | null; model: string | null; effort: string | null }
interface StageCapture { session: SessionRecord; dispatch: SkillDispatchRecord }

function log(msg: string): void {
  process.stdout.write('[' + new Date().toISOString().slice(11, 19) + '] ' + msg + CHAR_NL);
}

function fail(msg: string): never {
  throw new Error('record-mockup-bundle: ' + msg);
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
    '_created_with: "record-mockup-bundle"',
    'last_updated: "' + nowIso + '"',
    'mode: blueprint',
    'blueprint: local-business-website',
    '---',
    '',
    '# Project Config',
    '',
    'Recording consumer for the mockup-bundle live run.',
    '',
  ].join(CHAR_NL));
  writeText(path.join(CONSUMER, '.spec/orchestrator/state.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "record-mockup-bundle"',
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
    '_created_with: "record-mockup-bundle"',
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

// Seed the walk inputs: tokens.yaml (recorded design-system output), the
// content dir, IA, brand assets, and the source photo pool the optimizer
// converts into the managed web pool.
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
  writeText(path.join(CONSUMER, HANDOFF_DIR_REL, '.gitkeep'), '');
}

// Run the intake optimizer so media/web/photos + photo-map.json exist before
// the walk starts; the prep session then stages the pool via mockup-bundle.
function runOptimizer(): void {
  const out = runBunOrFail(
    ['.claude/skills/_shared/scripts/photo-intake-optimizer.ts', '--spec-root', CONSUMER],
    CONSUMER,
    'photo-intake-optimizer',
  );
  log('optimizer: ' + out.trim().replace(/\n/g, ' | '));
}

// U2's declareMediaPool role: read the declared pool from photo-map.json and
// refuse when no real photo entries exist.
function declareMediaPool(): { photoCount: number; poolPaths: string[] } {
  const mapAbs = path.join(CONSUMER, PHOTO_MAP_REL);
  if (!fs.existsSync(mapAbs)) fail('no photo map at ' + PHOTO_MAP_REL + ' after optimizer run');
  const map = JSON.parse(fs.readFileSync(mapAbs, 'utf8')) as PhotoMap;
  const managed = MANAGED_PHOTOS_REL + '/';
  const poolPaths = map.entries
    .filter((e) => typeof e.output_path === 'string' && e.output_path.startsWith(managed))
    .map((e) => e.output_path.slice(managed.length));
  const photoCount = map.entries.filter((e) => e.kind === 'photo').length;
  if (photoCount < 2) fail('declared media pool holds ' + photoCount + ' photo(s); the proof needs >= 2');
  return { photoCount, poolPaths };
}

// U2's requireOnlyMediaPaths role, plus the bundle assertions: every
// assets/photos/… path a unit declares must be provenance-bound.
function assertBundleIntegrity(stageDir: string): void {
  const outDir = path.join(CONSUMER, OUTPUT_REL);
  const provenanceAbs = path.join(outDir, 'assets', 'provenance.json');
  if (!fs.existsSync(provenanceAbs)) fail('prep did not stage assets/provenance.json at ' + OUTPUT_REL);
  const provenance = JSON.parse(fs.readFileSync(provenanceAbs, 'utf8')) as { files?: { delivered_path?: string }[] };
  const staged = new Set((provenance.files ?? []).map((f) => f.delivered_path).filter((p): p is string => typeof p === 'string'));
  const stagedPhotos = [...staged].filter((p) => p.startsWith('assets/photos/'));
  if (stagedPhotos.length < 2) fail('provenance stages ' + stagedPhotos.length + ' photo file(s); the proof needs >= 2');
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
      if (under.startsWith('assets/photos/') && !staged.has(under)) {
        fail('unit ' + String(unit.unit_id) + ' declares ' + p + ' which is not in provenance.json');
      }
    }
  }
  copyFile(provenanceAbs, path.join(stageDir, 'artifacts', 'provenance.json'));
  copyFile(manifestAbs, path.join(stageDir, 'artifacts', 'manifest.yaml'));
}

// Hash-indexed tree snapshot for the AC5 write-scope diffs.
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

// AC5: after a dispatch the only deliverable writes allowed are the named
// files; photos must never be written by a session (worker binary writes are
// refused by the gate, so any new photo byte is a violation).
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

// AC4: a variant photo reference must be assets/…-relative and resolve to a
// provenance-staged file; no ../ traversal, root-absolute, or remote media.
function assertVariantPhotoRefs(variantAbs: string, staged: Set<string>): void {
  const html = fs.readFileSync(variantAbs, 'utf8');
  const refs: string[] = [];
  for (const m of html.matchAll(/(?:src|href|poster)\s*=\s*["']([^"']+)["']/gi)) refs.push(m[1]);
  for (const m of html.matchAll(/srcset\s*=\s*["']([^"']+)["']/gi)) {
    for (const part of m[1].split(',')) refs.push(part.trim().split(/\s+/)[0]);
  }
  for (const m of html.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) refs.push(m[1]);
  const mediaExt = /\.(jpe?g|png|webp|avif|tiff?|gif|mp4|webm|mov)([?#]|$)/i;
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

// AC4: scan a design-variant-batch child transcript for Write/Edit calls to
// binary-extension paths. The write gate refuses these; a scan finding one
// means the gate failed open and the recording cannot stand.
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
  const id = 'mockup-bundle-prep';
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
    objective: 'Plan the homepage variants for ' + WORKSPACE + ' (mockup-bundle walk); stage the media pool into output_path and publish the manifest plus batch assignments.',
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
  const id = 'mockup-bundle-finalize';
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
    objective: 'Assemble the variant notes and mockup notes for ' + WORKSPACE + '; run the font-delivery and bundle checks.',
    inputs: {
      assignments_path: '/' + UNIT_SPECS_REL + '/_variant-assignments.yaml',
      output_path: '/' + OUTPUT_REL + '/',
      master_handoff_path: '/' + HANDOFF_DIR_REL + '/mockup-bundle-prep.json',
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
    'Build the mockup bundle variant set.',
    '',
  ].join(CHAR_NL));
  const out = runBunOrFail([
    '.claude/skills/_shared/scripts/batch-lane.ts', 'create',
    '/' + OUTPUT_REL + '/manifest.yaml',
    '/' + OUTPUT_REL + '/_batch-assignments.yaml',
    '/' + HANDOFF_DIR_REL,
    'mockup-bundle-mockups',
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

// Per-design delivery folders (AC1): each emitted variant becomes one folder
// holding the emitted HTML plus its resolved assets/ tree, verbatim. The
// stage tree mirrors each folder at the review root and under
// /<client_slug>/<design>/ for the spec two-mount check.
function buildDeliveryFolders(outDir: string, stageDir: string): { folders: { name: string; dir_abs: string; page: string; staged_files: string[] }[]; stageRoot: string } {
  const manifest = yaml.load(fs.readFileSync(path.join(outDir, 'manifest.yaml'), 'utf8')) as { units?: { path?: unknown }[] };
  const paths = (manifest.units ?? [])
    .map((u) => u.path)
    .filter((p): p is string => typeof p === 'string' && p.endsWith('.html'))
    .map((p) => path.posix.basename(p));
  if (paths.length !== 2) fail('expected exactly 2 emitted variant files, found ' + paths.length);

  const staged = JSON.parse(fs.readFileSync(path.join(outDir, 'assets', 'provenance.json'), 'utf8')) as { files: { delivered_path: string }[] };
  const stagedSet = new Set(staged.files.map((f) => f.delivered_path));

  const folders: { name: string; dir_abs: string; page: string; staged_files: string[] }[] = [];
  const stageRoot = path.join(CONSUMER, SCRATCH_REL, 'e2e-stage');
  fs.rmSync(stageRoot, { recursive: true, force: true });
  const prefixedRoot = path.join(stageRoot, CLIENT_SLUG, DESIGN_SLUG);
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
      copyFile(path.join(folderAbs, rel), path.join(prefixedRoot, name, rel));
    }
    copyFile(path.join(folderAbs, file), path.join(prefixedRoot, name, file));
    copyDir(folderAbs, path.join(stageRoot, name));
    folders.push({ name, dir_abs: folderAbs, page: file, staged_files: [...stagedSet] });
    assertVariantPhotoRefs(path.join(folderAbs, file), stagedSet);
    copyFile(path.join(outDir, 'assets', 'provenance.json'), path.join(stageDir, 'artifacts', name + '.provenance.json'));
  }

  // U6 (F1): the stage-4 replay consumes the recorded delivery: the seeded
  // source pool verbatim, the staged shared assets tree (provenance kept as
  // provenance.recorded.json so a live re-stage never collides), and the
  // per-folder page HTML. Committed under fixtures/mockup-bundle/delivery/.
  const deliveryRoot = path.join(RECORDINGS_ROOT, 'delivery');
  copyDir(path.join(CONSUMER, SEEDED_PHOTOS_REL), path.join(deliveryRoot, 'sources'));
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

  return { folders, stageRoot };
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
  stageRoot: string;
  photoCount: number;
  poolPaths: string[];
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

  assertBundleIntegrity(prepDir);
  const pool = declareMediaPool();
  log('pool: ' + pool.photoCount + ' photo entries declared under ' + MANAGED_PHOTOS_REL);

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
  for (const name of fs.readdirSync(outDir).filter((f) => /^_[\w-]+\.(md|yaml)$/.test(f) || f === 'manifest.yaml')) {
    copyFile(path.join(outDir, name), path.join(finDir, 'artifacts', name));
  }

  const { folders, stageRoot } = buildDeliveryFolders(outDir, finDir);
  return { stages, handoffFiles, folders, stageRoot, photoCount: pool.photoCount, poolPaths: pool.poolPaths };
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
    runOptimizer();

    let result: WalkResult | null = null;
    for (let attempt = 1; attempt <= MAX_FOREIGN_WIPE_RETRIES; attempt++) {
      try {
        result = await runWalk();
        break;
      } catch (error) {
        if (!(error instanceof ForeignWipeError) || attempt === MAX_FOREIGN_WIPE_RETRIES) throw error;
        log('walk wiped by a foreign consumer rebuild; re-materializing and retrying (' + attempt + '/' + MAX_FOREIGN_WIPE_RETRIES + ')');
        await rematerializeConsumer();
        runOptimizer();
      }
    }
    if (result === null) fail('walk produced no result');

    const evidenceRoot = path.join(RECORDINGS_ROOT, 'evidence', 'mockup-bundle');
    fs.mkdirSync(evidenceRoot, { recursive: true });
    writeJson(path.join(evidenceRoot, 'walk.json'), {
      generated_at_utc: new Date().toISOString(),
      source_repo: ROOT,
      source_revision: revision,
      consumer_path: CONSUMER,
      client_slug: CLIENT_SLUG,
      design: DESIGN_SLUG,
      prefix: '/' + CLIENT_SLUG + '/' + DESIGN_SLUG + '/',
      stage_root: result.stageRoot,
      folders: result.folders.map((f) => ({
        name: f.name,
        dir_abs: f.dir_abs,
        page: f.page,
        staged_files: f.staged_files,
      })),
      media_pool_paths: result.poolPaths,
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

    const specPath = path.join(ROOT, '.claude/workflow/scripts/e2e/mockup-bundle.spec.mjs');
    log('running playwright escape proof (trace on, video off)');
    const pw = Bun.spawnSync(
      ['npx', 'playwright', 'test', specPath, '--trace=on', '--output=' + evidenceRoot + '/e2e'],
      {
        cwd: ROOT,
        env: {
          ...process.env,
          MOCKUP_BUNDLE_WALK_JSON: path.join(evidenceRoot, 'walk.json'),
          MOCKUP_BUNDLE_PROOF_DIR: evidenceRoot,
        },
        stdout: 'pipe',
        stderr: 'pipe',
      },
    );
    writeText(path.join(evidenceRoot, 'playwright.log'), pw.stdout.toString() + pw.stderr.toString());
    if (pw.exitCode !== 0) {
      fail('playwright spec failed (exit ' + pw.exitCode + '): ' + pw.stdout.toString().slice(-2000));
    }
    log('playwright: ' + pw.stdout.toString().trim().split(/\n/).pop());

    writeText(path.join(RECORDINGS_ROOT, 'README.md'), [
      '# mockup-bundle recording',
      '',
      '- captured: ' + new Date().toISOString(),
      '- source revision: ' + revision,
      '- parent model pin (claude -p launcher): ' + LAUNCH_PIN.model + ' (effort ' + LAUNCH_PIN.effort + ')',
      '- child tier: each dispatched skill\'s declared SKILL.md frontmatter model/effort (claude-opus-5-5/medium for design-create-mockup and design-variant-batch), verified by checkChildTier at capture and replay',
      '- capture command: bun .claude/workflow/scripts/record-mockup-bundle.ts',
      '- claude: ' + claudeVersion(),
      '',
      'Stages: mockups-prep (variant-planner), mockups-b1/b2 (design-variant-batch),',
      'mockups-finalize (variant-finalize). The mockups dir holds batch-lane evidence',
      '(fit.txt, create.txt, emitted handoffs). Each stage dir holds session.json,',
      'transcript.jsonl, hook-capture payloads, and copied artifacts.',
      '',
      'Spec contract: evidence/mockup-bundle/walk.json; run via',
      'MOCKUP_BUNDLE_PROOF_DIR + MOCKUP_BUNDLE_WALK_JSON and',
      'npx playwright test .claude/workflow/scripts/e2e/mockup-bundle.spec.mjs.',
      '',
      'delivery/: the recorded delivery the stage-4 replay consumes — sources/ is a',
      'verbatim copy of the recorded consumer .spec/shared/business/media/photos',
      'tree, assets/ the recorded staged assets tree (recorded provenance kept as',
      'assets/provenance.recorded.json so a live re-stage never collides), pages/',
      'the recorded per-folder variant HTML. Contents are self-authenticating:',
      'every provenance-covered file under assets/ hashes to its recorded',
      'derivative_hash. A re-record overwrites it.',
      '',
    ].join(CHAR_NL));

    // Recordings land last: the consumer build above already proved a clean
    // tree, and nothing in the walk needs these files.
    log('wrote ' + path.join(RECORDINGS_ROOT, 'evidence/mockup-bundle/walk.json'));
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

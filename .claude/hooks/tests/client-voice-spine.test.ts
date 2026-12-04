/**
 * client-voice spine test (plan D10, satellite-writing-brief U4)
 *
 * Six-stage spine from the design's stage table. A stage whose owner leaves
 * have not merged is a test.todo naming those owners: reported blocked, never
 * passed. Stage 4 has real landing, pitch and satellite cases.
 *
 * Stage 4 satellite lane: replays one real write-satellite-batch run recorded
 * under fixtures/client-voice-spine/satellite-write/recording/ (claude-sonnet-5-5,
 * high) on the invented Summit network seed, with the real prepare-briefs.ts,
 * assemble-page.ts, finalize-network.ts and verify-network.ts run locally.
 * A missing recording file fails the case; nothing here is skipped.
 *
 * Stage 2 research: replays the committed write-research-voc recordings under
 * fixtures/client-voice-spine/research/<case>/ (scripts/capture-research.ts):
 * build, reuse and refresh on the Hollow Brook business and empty on the
 * invented Quillmere business, with the real check script and the real
 * business_paths validation run locally.
 *
 * Stage 3 and stage 4 website lane: replay the committed happy recording under
 * fixtures/client-voice-spine/website/happy/ (scripts/capture-website.ts):
 * prep at claude-sonnet-5-5/high, the real batch-lane create, check-batch-reads
 * and pretool-read run locally on its outputs, then the write-batch slot worker
 * and the content-writing-verify run.
 *
 * Stage 4 pitch lane: replays the committed 'claude -p' recordings written by
 * fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts. A missing
 * recording directory or file fails the case; it never skips.
 *
 * Stage 5 review: one describe per lane replays fixtures/client-voice-spine/review/<lane>/
 * written by scripts/capture-review.ts --case record (plan D13). The planted input
 * must equal REVIEW_PLANTS applied to the stage-4 output. The reviewed copy is judged
 * with the pure checks in review-plants.ts and the real check-review-edit.ts, then by
 * each lane's next check: the recorded website and landing verify sessions, a local
 * verify-network.ts run for satellite, and the check-review-edit.ts CLI for pitch.
 * A missing recording fails every lane test with "recording missing <path>".
 *
 * Pure replay: no network and no claude spawn. Recapture steps are in the
 * fixture README.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import * as yaml from 'js-yaml';
import {
  allocateRequestOf,
  type AllocateRequest,
  caseDir,
  childEntries,
  ecommerceCaseDir,
  ecommerceRoot,
  PROJECT_REL,
  readText,
  recordedSession,
  RETIRED_NAMES,
  RETIRED_PATH_TOKENS,
  RETIRED_WORD_CAP,
  sessionAt,
  tierOf,
  type RecordedSession,
  websiteCaseDir,
  websiteRoot,
} from './fixtures/client-voice-spine/replay';
import { copySkillDefinitions } from './harness/skill-definitions';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import type { ParsedHandoff } from '../types';
import { buildProperNounAllowlist, validateProperNounSources } from '../../skills/test-verify/scripts/proper-noun-core';
import { blueprintPhaseIndex, resetWorkspaceCache } from './harness/state-fixtures';
import { checkChildTier } from '../../workflow/scripts/lib/session-trace';
import type { SessionRecord, SkillDispatchRecord, TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import {
  CONSUMER_PLACEHOLDER,
  NETWORK_ID,
  RECORDING_ROOT,
  SEED_ROOT,
  SITE_ID,
  placeSeed,
  rewriteConsumerPaths,
} from '../../workflow/scripts/record-satellite-write-stage';
import { compareLane, recordLane, type LaneRecord, type ReviewLane } from '../../skills/write-review-copy/scripts/check-review-edit';
import { sealSkippedReview } from '../../workflow/scripts/lib/skipped-review-seal';
import {
  acceptableUnchanged,
  applyReviewPlants,
  approvedFlagged,
  editsLogged,
  parseLanePlants,
  plantResults,
  REVIEW_PLANTS,
  type LanePlants,
  type ReviewPlant,
} from './fixtures/client-voice-spine/review-plants';
import { REVIEW_RECORDING_ROOT, stage4Files } from './fixtures/client-voice-spine/scripts/capture-review';
import { CONSUMER_TOKEN, readTree, restore, type Pin } from './fixtures/client-voice-spine/scripts/capture-shared';
import {
  CONFLICT_PLACE,
  CONFLICT_ROW,
  CONFLICT_ROW_SEEDED,
  CONFLICT_SUBJECT,
  CONFLICT_TRUE_YEAR,
  CONFLICT_WRONG_YEAR,
  GAP_PLACE,
  GAP_ROW,
  LATE_PLACE,
} from './fixtures/client-voice-spine/scripts/capture-local';
import { parseLocalFacts, placesWithoutEntries, type AreaEntry, type LocalFacts } from '../../skills/write-research-voc/scripts/check-local-facts';
import { findBodyH1s } from '../../shared/satellite-markdown/body-h1';
import { checkWritingPages, readWritingPagesInput, type WritingPageFinding } from '../../skills/test-verify/scripts/check-writing-pages';
import { readLandingCensus } from '../../skills/_shared/libraries/landing-census';
import { joinRoute, readWireframes } from '../../skills/_shared/libraries/wireframe/wireframe';
import { expectCarriedSpec, type CarriedSpec } from './harness/carried-spec';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const SKILLS = '.claude/skills';
const PREP_SCRIPT: string = path.join(repoRoot, SKILLS, 'write-satellite-content/scripts/prepare-briefs.ts');
const ASSEMBLE_SCRIPT: string = path.join(repoRoot, SKILLS, 'write-satellite-content/scripts/assemble-page.ts');
const FINALIZE_SCRIPT: string = path.join(repoRoot, SKILLS, 'write-satellite-content/scripts/finalize-network.ts');
const VERIFY_SCRIPT: string = path.join(repoRoot, SKILLS, 'write-satellite-content/scripts/verify-network.ts');
const COPIED_FROM_REPO: string[] = [
  SKILLS + '/_shared/constants/batch-slot-pool.json',
  SKILLS + '/write-satellite-batch/SKILL.md',
];
const EXPECTED_TIER: { model: string; effort: string } = { model: 'claude-sonnet-5-5', effort: 'high' };
const EXPECTED_SLOT = 'meta-batch-slot-6';

// Built by concatenation so this file never contains the literals it forbids.
const FORBIDDEN_WRITER_TEXT: string[] = [
  'banned_' + 'tokens',
  'banned_word_' + 'prompt_fragment',
  'BANNED_WORD_' + 'REROLL',
  'WEAVER_' + 'REROLL',
];

interface Brief {
  slug: string;
  editorial_identity: Record<string, string>;
  proper_noun_allowlist: string[];
  dilutors: { url: string; title: string }[];
  client_link?: { url: string; anchor_text: string };
}

interface RecordingMeta {
  launch: { slot: string; model: string; effort: string };
  child: { model: string; effort: string };
  tier_checks: { pass: boolean }[];
  grant: string;
  total_cost_usd: number;
  source_revision: string;
  session_ids: string[];
}

interface StoredSession {
  dispatch: SkillDispatchRecord;
}

interface RunResult { code: number; stdout: string; stderr: string }

const tmpRoots: string[] = [];

afterAll(() => {
  while (tmpRoots.length > 0) fs.rmSync(tmpRoots.pop() as string, { recursive: true, force: true });
});

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
}

function writeText(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function recorded(...rel: string[]): string {
  const file: string = path.join(RECORDING_ROOT, ...rel);
  expect(fs.existsSync(file), 'missing recording file: ' + path.relative(repoRoot, file)).toBe(true);
  return file;
}

// The recording carries post-capture edits (meta.json post_capture). Files
// adapted by the editorial-direction leaf keep their pre-edit bytes under
// original/ next to them. Anything asserting what the captured model
// actually produced reads the untouched bytes through this helper; the
// positive pipeline assertions below use the adapted copies and are labeled
// as a compatibility example.
function captured(...rel: string[]): string {
  const untouched: string = path.join(RECORDING_ROOT, 'original', ...rel);
  return fs.existsSync(untouched) ? untouched : recorded(...rel);
}

function recordedNames(...rel: string[]): string[] {
  const names: string[] = fs.readdirSync(recorded(...rel)).sort();
  expect(names.length, 'empty recording dir: ' + rel.join('/')).toBeGreaterThan(0);
  return names;
}

function dispatchDirs(): string[] {
  const names: string[] = fs.readdirSync(recorded()).filter((name) => /^dispatch-\d+$/.test(name)).sort();
  expect(names.length, 'recording holds no dispatch-N directory').toBeGreaterThan(0);
  return names;
}

function makeRepo(): string {
  const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'client-voice-spine-')));
  tmpRoots.push(root);
  Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root });
  for (const rel of COPIED_FROM_REPO) {
    writeText(path.join(root, rel), fs.readFileSync(path.join(repoRoot, rel), 'utf8'));
  }
  placeSeed(root);
  return root;
}

function runScript(root: string, script: string, args: string[]): RunResult {
  const proc = Bun.spawnSync({
    cmd: [process.execPath, script, ...args],
    cwd: root,
    env: { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec') },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return { code: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function expectOk(result: RunResult, label: string): void {
  expect(result.code, label + ' exit ' + result.code + ': ' + result.stderr + result.stdout).toBe(0);
}

// The gate accepts only behind a bound copy verdict: a MISSING/STALE/INVALID
// collect exit gets one hand-written pass verdict bound to the collected
// evidence hash and one rerun.
function expectVerified(root: string, gateHandoff: string): void {
  writeText(path.join(root, '.spec', 'orchestrator', 'state.md'), '---\nworkspace: seo\n---\n');
  writeText(path.join(root, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md'),
    '---\nmode: blueprint\nblueprint: satellite-network-v2\nphase: content-verify\n' +
    'current_phase_index: 7\nphase_entered_at: 1000\nblueprint_bindings: {"network_id":"' + NETWORK_ID + '"}\nselected_extension_ids: []\n---\n');
  const networkRoot: string = path.join(root, 'seo', 'satellite-network', NETWORK_ID);
  let result: RunResult = runScript(root, VERIFY_SCRIPT, [NETWORK_ID, gateHandoff]);
  if (result.code !== 0 && /VERIFY_COPY_VERDICT_(MISSING|STALE|INVALID)/.test(result.stderr)) {
    const evidenceFile: string = path.join(networkRoot, '00-network', 'copy-evidence.json');
    const evidence: { evidence_sha256: string } = readJson<{ evidence_sha256: string }>(evidenceFile);
    writeText(path.join(networkRoot, '00-network', 'copy-verdict.json'), JSON.stringify({
      _schema_version: '1.0.0',
      verdict: 'pass',
      bound_evidence_sha256: evidence.evidence_sha256,
      provenance: 'hand-written',
      findings: []
    }, null, 2) + '\n');
    result = runScript(root, VERIFY_SCRIPT, [NETWORK_ID, gateHandoff]);
  }
  expectOk(result, 'verify-network');
}

function prepare(root: string): void {
  expectOk(runScript(root, PREP_SCRIPT, [NETWORK_ID]), 'prepare-briefs');
}

function contentDir(root: string): string {
  return path.join(root, 'seo', 'satellite-network', NETWORK_ID, SITE_ID, '04-content');
}

// Recorded chrome.json predates nav_routes: inject the selection as the
// nav_labels key order (a valid selection for this sitemap) so the real
// chrome gate accepts the replayed file without editing the recordings.
function injectNavRoutes(dir: string): void {
  const file: string = path.join(dir, 'chrome.json');
  const doc: Record<string, unknown> = JSON.parse(fs.readFileSync(file, 'utf8'));
  doc.nav_routes = Object.keys(doc.nav_labels as Record<string, string>);
  fs.writeFileSync(file, JSON.stringify(doc, null, 2) + '\n');
}

function preparedBriefs(root: string): Map<string, string> {
  const dir: string = path.join(contentDir(root), 'briefs');
  return new Map(fs.readdirSync(dir).sort().map((name): [string, string] => [name, fs.readFileSync(path.join(dir, name), 'utf8')]));
}

function recordedBriefs(): Map<string, Brief> {
  return new Map(recordedNames('briefs').map((name): [string, Brief] => [name, readJson<Brief>(recorded('briefs', name))]));
}

function readTranscript(file: string): TranscriptEntry[] {
  return fs.readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

// Recorded files are immutable, so each recording parses once per run: sessions
// by dir/name and transcripts by session dir feed every sibling test.
const memoized = <T>(fn: () => T): (() => T) => {
  let cached: { value: T } | undefined;
  return () => {
    if (cached === undefined) {
      cached = { value: fn() };
    }
    return cached.value;
  };
};
const sessionCache = new Map<string, RecordedSession>();
const recOf = (dir: string, name: string): RecordedSession => {
  const key: string = dir + ' ' + name;
  let rec: RecordedSession | undefined = sessionCache.get(key);
  if (rec === undefined) {
    rec = sessionAt(dir, name);
    sessionCache.set(key, rec);
  }
  return rec;
};
const entriesCache = new Map<string, TranscriptEntry[]>();
const entriesOf = (rec: RecordedSession): TranscriptEntry[] => {
  let entries: TranscriptEntry[] | undefined = entriesCache.get(rec.dir);
  if (entries === undefined) {
    entries = childEntries(rec);
    entriesCache.set(rec.dir, entries);
  }
  return entries;
};
// tierOf on the shared transcript parse.
const tierCheck = (rec: RecordedSession, expected: { model: string; effort: string }): ReturnType<typeof tierOf> => {
  const transcriptPath: string = path.join(rec.dir, 'transcript-child.jsonl');
  return checkChildTier(
    { ...rec.session.dispatches[0], child_transcript_path: transcriptPath },
    { path: transcriptPath, entries: entriesOf(rec) },
    expected,
  );
};

const ed07: Record<string, string> = (() => {
  const { _fixture: _marker, ...identity } = readJson<Record<string, string>>(path.join(SEED_ROOT, 'editorial-identity-ed-07.json'));
  return identity;
})();

describe('stage 1: research write gate', () => {
  const sourceRoot = path.resolve(__dirname, '../../..');
  const project = createTempProjectRoot('client-voice-spine-');
  const tempRoot = project.root;
  for (const subtree of [
    ['workspaces', 'website'],
    ['workspaces', 'landing-pages'],
    ['extensions'],
    ['schemas'],
  ]) {
    fs.cpSync(
      path.join(sourceRoot, '.claude', ...subtree),
      path.join(tempRoot, '.claude', ...subtree),
      { recursive: true }
    );
  }

  const { runCliHook } = require('./harness/run-hook') as typeof import('./harness/run-hook');
  const { closeDeclaredOutputWindow } = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
  const { normalizeRepoRelative } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

  const SPEC_ROOT = path.join(tempRoot, '.spec');
  const ROOT_STATE_PATH = path.join(SPEC_ROOT, 'orchestrator', 'state.md');
  const WORKSPACE_STATE_PATH = path.join(SPEC_ROOT, 'workspaces', 'website', 'orchestrator', 'state.md');

  const RESEARCH_SKILL = 'test-business-research';
  const RESEARCH_HANDOFF_PATH = '/.spec/orchestrator/handoffs/business-research.json';
  const RESEARCH_LOG_PATH = '/.spec/testing/logs/test-business-research/2026-10-08-research.md';
  const VOC_PATH = '/.spec/shared/business/voc/research.md';
  const FACTS_PATH = '/.spec/shared/business/facts/local.md';
  const VOICE_PATH = '/.spec/shared/business/brand/voice.md';

  type HookResult = { exitCode: number | null; stdout: string; stderr: string };

  function writeTempFile(rel: string, content: string): void {
    const abs = path.join(tempRoot, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }

  function hookEnv(): Record<string, string> {
    return { CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: '1', TAMDOMA_TEST_SPEC_ROOT: SPEC_ROOT };
  }

  function activateInformationArchitecture(): void {
    fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
    fs.writeFileSync(path.join(SPEC_ROOT, 'config.md'), '---\nmode: blueprint\n---\n', 'utf8');
    fs.writeFileSync(ROOT_STATE_PATH, '---\nworkspace: website\n---\n', 'utf8');
    fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
    fs.writeFileSync(
      WORKSPACE_STATE_PATH,
      `---\nmode: blueprint\nblueprint: local-business-website\ncurrent_phase_index: ${blueprintPhaseIndex('local-business-website', 'information-architecture')}\nphase: information-architecture\n---\n`,
      'utf8'
    );
    resetWorkspaceCache();
  }

  function dispatchResearch(businessPaths: string[]): HookResult {
    writeTempFile(RESEARCH_HANDOFF_PATH.slice(1), JSON.stringify({
      $schema: 'handoff-v1',
      id: 'business-research',
      mode: 'direct',
      skill: RESEARCH_SKILL,
      objective: 'Research client voice',
      inputs: {},
      verified_inputs: [],
      outputs: { log_path: RESEARCH_LOG_PATH, business_paths: businessPaths },
      user_confirmation: { proceed: true },
    }, null, 2) + '\n');
    return runCliHook(
      'pretool/pretool-skill.ts',
      { tool_name: 'Skill', tool_input: { skill: RESEARCH_SKILL, args: RESEARCH_HANDOFF_PATH } },
      { cwd: tempRoot, env: hookEnv() }
    );
  }

  function writeAsForkedAgent(repoPath: string): HookResult {
    return runCliHook(
      'index.ts',
      { tool_name: 'Write', tool_input: { file_path: repoPath.slice(1), content: '# research' }, cwd: tempRoot, agent_id: 'spine-agent-1' },
      { cwd: tempRoot, env: hookEnv() }
    );
  }

  writeTempFile(
    '.claude/skills/' + RESEARCH_SKILL + '/SKILL.md',
    '---\nname: ' + RESEARCH_SKILL + '\nargument-kind: handoff\noutput-type: log\nproduces:\n'
      + [['voc_research', VOC_PATH], ['local_facts', FACTS_PATH]]
        .map(([key, pattern]) => '  - key: ' + key + '\n    output_path_pattern: "' + pattern + '"\n    format: markdown\n').join('')
      + '---\n# Fixture\n'
  );
  activateInformationArchitecture();

  test('stage 1 research: declared business_paths opens exact-file authority and nothing else', () => {
    const dispatch = dispatchResearch([VOC_PATH]);
    expect(dispatch.exitCode, 'declared dispatch exit ' + dispatch.stderr.slice(0, 400)).toBe(0);
    try {
      const declared = writeAsForkedAgent(VOC_PATH);
      expect(declared.exitCode, 'declared Write exit ' + declared.stderr.slice(0, 400)).toBe(0);

      const sibling = writeAsForkedAgent(VOICE_PATH);
      expect(sibling.exitCode, 'undeclared sibling exit').toBe(2);
      expect((sibling.stdout + '\n' + sibling.stderr).includes('[tamdoma][BLOCK][user-phase-write]'), 'sibling block code').toBe(true);
    } finally {
      closeDeclaredOutputWindow(normalizeRepoRelative(RESEARCH_HANDOFF_PATH));
    }
  }, { timeout: 60000 });

  test('stage 1 research: dispatch listing a path outside produces is refused', () => {
    const dispatch = dispatchResearch([VOICE_PATH]);
    expect(dispatch.exitCode, 'undeclared dispatch exit').toBe(2);
    expect((dispatch.stdout + '\n' + dispatch.stderr).includes('handoff-business-path-undeclared'), 'undeclared code').toBe(true);
  }, { timeout: 60000 });

  afterAll(() => {
    resetWorkspaceCache();
    project.cleanup();
  });
});

// ---------------------------------------------------------------------------
// Website lane (website-writing-brief): replays the committed happy recording
// under fixtures/client-voice-spine/website/happy/, written by
// scripts/capture-website.ts. Scripts and hooks run for real; model output is
// replayed. A missing recording file fails the case.
// ---------------------------------------------------------------------------

const WEB_HAPPY: string = websiteCaseDir('happy');
const WEB_WS: string = path.join(WEB_HAPPY, 'artifacts', 'workspaces', 'website');
const WEB_WS_REL = '.spec/workspaces/website';
const WEB_SPEC_DIR = 'context/writing/hollow-brook/unit-specs';
const WEB_CONTENT_DIR = 'deliverables/writing/pages/hollow-brook';
const WEB_HANDOFF_DIR = 'orchestrator/handoffs';
const WEB_BATCH_HANDOFF = 'website-writing-r1-b1.json';
const WEB_VOICE = '/.spec/shared/business/brand/voice.md';
const WEB_VOC = '/.spec/shared/business/voc/research.md';
// specs-hold-no-copies: business/info.md is a declared record_paths entry now;
// the undeclared control is geo-areas.md, a record class record_paths never carries.
const WEB_INFO_RECORD = '/.spec/shared/business/business/info.md';
const WEB_UNDECLARED = '.spec/shared/business/locations/summit/geo-areas.md';
const WEB_BUSINESS_PREFIX = '/.spec/shared/business/';
const WEB_BUSINESS_FIXTURE: string = path.join(websiteRoot, 'business');
const WEB_WRITER_PIN = { model: 'claude-sonnet-5-5', effort: 'high' } as const;
const WEB_VERIFY_PIN = { model: 'claude-opus-5-5', effort: 'medium' } as const;
const WEB_RETIRED_VOICE_KEYS: readonly string[] = ['core_theme', 'tone', 'sample_phrases', 'vocabulary'];
const BATCH_LANE: string = path.join(repoRoot, SKILLS, '_shared/scripts/batch-lane.ts');
const CHECK_BATCH_READS: string = path.join(repoRoot, SKILLS, '_shared/scripts/check-batch-reads.ts');

interface WebUnit { unit_id: string; unit_type: string; path: string; spec_path: string; source_paths: string[]; route: string }
interface WebManifest { units: WebUnit[] }
interface WebSpec {
  unit_id: string;
  inputs: {
    voice: { [key: string]: Json };
    voc: { research_path: string | null; no_customer_words_approval: string | null };
    sections: string[];
    record_paths?: string[];
    has_child_pages?: boolean;
  };
}

interface WebWorkItem { unit_id: string; source_paths: string[] }
interface WebBatchHandoff { work: { items: WebWorkItem[] } }

const webRecorded = (...rel: string[]): string => {
  const file: string = path.join(WEB_WS, ...rel);
  expect(fs.existsSync(file), 'missing website recording file: ' + path.relative(repoRoot, file)).toBe(true);
  return file;
};
const yamlCache = new Map<string, unknown>();
const loadYamlFile = <T>(file: string): T => yaml.load(fs.readFileSync(file, 'utf8')) as T;
const loadYamlOnce = <T>(file: string): T => {
  let value: unknown = yamlCache.get(file);
  if (value === undefined) {
    value = yaml.load(fs.readFileSync(file, 'utf8'));
    yamlCache.set(file, value);
  }
  return value as T;
};
const webManifest = (): WebManifest => loadYamlOnce<WebManifest>(webRecorded(WEB_CONTENT_DIR, 'manifest.yaml'));
const webSpec = (unit: WebUnit): WebSpec => loadYamlOnce<WebSpec>(webRecorded(path.relative('/' + WEB_WS_REL, unit.spec_path)));
const sourcePathsByUnit = (items: readonly WebWorkItem[]): Record<string, string[]> =>
  Object.fromEntries(items.map((item): [string, string[]] => [item.unit_id, item.source_paths]));
const businessInfo = memoized((): string => fs.readFileSync(path.join(WEB_BUSINESS_FIXTURE, 'business', 'info.md'), 'utf8'));
const businessRecord = (label: string): string => {
  const match = new RegExp(`^- ${label}:\\s*(.+)$`, 'm').exec(businessInfo());
  if (match === null) throw new Error('fixture business/info.md has no ' + label + ' record');
  return match[1].trim();
};

function sectionBody(page: string, id: string): string {
  const start: number = page.indexOf(`<!-- section: ${id} -->`);
  expect(start, 'section marker ' + id).toBeGreaterThanOrEqual(0);
  const rest: string = page.slice(start).split('\n').slice(1).join('\n');
  const next: number = rest.search(/^<!-- (section: |METADATA)/m);
  return next === -1 ? rest : rest.slice(0, next);
}

// Stage-4 structural checker, also rerun by stage 5 on the reviewed pages.
// contentFile resolves a path relative to the pages dir that holds manifest.yaml.
function expectWebsitePages(contentFile: (rel: string) => string): void {
  const units: WebUnit[] = loadYamlFile<WebManifest>(contentFile('manifest.yaml')).units;
  const routes = new Set<string>(units.map((unit) => unit.route));
  const phoneDigits: string = businessRecord('Phone').replace(/\D/g, '');
  const email: string = businessRecord('Email');
  const knownTarget = (target: string): boolean =>
    routes.has(target)
    || (target.startsWith('tel:') && [phoneDigits, '1' + phoneDigits].includes(target.replace(/\D/g, '')))
    || target === 'mailto:' + email;
  for (const unit of units) {
    const page: string = fs.readFileSync(contentFile(unit.path), 'utf8');
    const front = yaml.load(page.split(/^---$/m)[1]) as { page_type?: unknown; slug?: unknown; route?: unknown };
    expect(typeof front.page_type === 'string' && front.page_type !== '', unit.unit_id + ' page_type').toBe(true);
    expect(typeof front.slug === 'string' && front.slug !== '', unit.unit_id + ' slug').toBe(true);
    expect(front.route, unit.unit_id + ' route').toBe(unit.route);
    const spec = webSpec(unit);
    const markers: string[] = [...page.matchAll(/^<!-- section: ([\w-]+) -->$/gm)].map((m) => m[1]);
    expect(markers, unit.unit_id + ' section markers').toEqual(spec.inputs.sections);
    if (unit.unit_type === 'custom-page') expect(front.page_type, unit.unit_id + ' page_type custom').toBe('custom');
    const metadataAt: number = page.indexOf('<!-- METADATA -->');
    expect(metadataAt, unit.unit_id + ' METADATA').toBeGreaterThan(page.lastIndexOf('<!-- section: '));
    const hero: string = sectionBody(page, 'hero');
    // specs-hold-no-copies: writer pages carry no `#` H1; the build reads it
    // from the SEO plan. The hero must still open with real hook prose.
    expect(hero, unit.unit_id + ' carries no # H1').not.toMatch(/^# /m);
    const prose: string[] = hero.split('\n').filter((line) => line.trim() !== '' && !line.startsWith('#') && !/^\[[^\]]+\]\([^)]+\)$/.test(line.trim()));
    expect(prose.length, unit.unit_id + ' hero hook paragraph').toBeGreaterThan(0);
    if (unit.unit_type === 'custom-page') {
      expect(sectionBody(page, 'cta'), unit.unit_id + ' cta link').toMatch(/\[[^\]]+\]\([^)\s]+\)/);
      if (spec.inputs.has_child_pages === true) {
        const overview = sectionBody(page, 'overview');
        const childTargets = [...overview.matchAll(/\]\(([^)\s]+)\)/g)]
          .map((m) => m[1])
          .filter((target) => target.startsWith(unit.route) && target !== unit.route);
        expect(childTargets, unit.unit_id + ' overview enumerates child entities').toEqual([]);
      }
    } else {
      // The hero CTA line carries prose, not a mandatory markdown link: the writer
      // brief places internal_links where their `section` entry names them, and
      // the hero booking link belongs to whichever section the spec marks. What is
      // required is that the CTA line exists and the page carries at least one
      // link (asserted below).
      const lines: string[] = hero.split('\n').map((line) => line.trim()).filter((line) => line !== '' && !line.startsWith('#'));
      expect(lines.length, unit.unit_id + ' hero holds hook, value and CTA lines').toBeGreaterThanOrEqual(3);
    }
    const targets: string[] = [...page.slice(0, metadataAt).matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]);
    expect(targets.length, unit.unit_id + ' links').toBeGreaterThan(0);
    expect(targets.filter((target) => !knownTarget(target)), unit.unit_id + ' unknown link targets').toEqual([]);
  }
}

// ---------------------------------------------------------------------------
// Research lane (voc-research-step): replays the committed write-research-voc
// recordings under fixtures/client-voice-spine/research/<case>/, written by
// scripts/capture-research.ts. The check script and the business_paths
// validation run for real; model output is replayed.
// ---------------------------------------------------------------------------

const RESEARCH_ROOT: string = path.join(import.meta.dir, 'fixtures', 'client-voice-spine', 'research');
const RESEARCH_CASES = ['build', 'reuse', 'refresh', 'empty'] as const;
type ResearchCase = (typeof RESEARCH_CASES)[number];
const RESEARCH_PIN = { model: 'claude-opus-5-5', effort: 'medium' } as const;
const RESEARCH_SKILL_NAME = 'write-research-voc';
const CHECK_VOC: string = path.join(repoRoot, SKILLS, RESEARCH_SKILL_NAME, 'scripts/check-voc-research.ts');

interface ResearchFront {
  scope: { offer: string; audience: string; market: string; sources: string[] };
  sources_tried: { source: string; url: string; result: string; reason: string }[];
  entries: { quote: string; source_tag: string; bucket: string }[];
}
interface ResearchToolUse { type: string; name: string; input: { file_path?: string; command?: string; content?: string } }
interface ResearchEntry extends TranscriptEntry { message?: { model?: string; content?: string | ResearchToolUse[] } }
interface ResearchHandoff { skill: string; outputs: { business_paths: string[] } }

const researchSession = (name: ResearchCase): RecordedSession => recOf(path.join(RESEARCH_ROOT, name), '01-research');
const researchFile = (name: ResearchCase, which: 'before' | 'after'): string => {
  const file: string = path.join(RESEARCH_ROOT, name, '01-research', 'research-' + which + '.md');
  expect(fs.existsSync(file), 'missing research recording file: ' + path.relative(repoRoot, file)).toBe(true);
  return file;
};
const researchFront = (file: string): ResearchFront => yaml.load(fs.readFileSync(file, 'utf8').split(/^---$/m)[1]) as ResearchFront;
const toolUsesOf = (rec: RecordedSession): ResearchToolUse[] =>
  (entriesOf(rec) as ResearchEntry[])
    .filter((entry) => entry.type === 'assistant' && Array.isArray(entry.message?.content))
    .flatMap((entry) => entry.message?.content as ResearchToolUse[])
    .filter((block) => block.type === 'tool_use');
const researchUsesCache = new Map<ResearchCase, ResearchToolUse[]>();
const researchToolUses = (name: ResearchCase): ResearchToolUse[] => {
  let uses: ResearchToolUse[] | undefined = researchUsesCache.get(name);
  if (uses === undefined) {
    uses = toolUsesOf(researchSession(name));
    researchUsesCache.set(name, uses);
  }
  return uses;
};
const writesTo = (uses: readonly ResearchToolUse[], file: string): ResearchToolUse[] =>
  uses.filter((block) => (block.name === 'Write' || block.name === 'Edit') && (block.input.file_path ?? '').endsWith(file));
const writesToResearch = (uses: readonly ResearchToolUse[]): ResearchToolUse[] => writesTo(uses, WEB_VOC);

// Local route: replays the S1-S3 research sessions of the seven-session
// local-area-facts recording (scripts/capture-local.ts --case local).
const LOCAL_REC: string = path.join(import.meta.dir, 'fixtures', 'client-voice-spine', 'local', 'recording');
const LOCAL_FACTS = '/.spec/shared/business/facts/local.md';
const LOCAL_GEO_AREAS = 'locations/summit/geo-areas.md';
const LOCAL_RESEARCH_DIRS = ['01-s1-research-build', '02-s2-research-reuse', '03-s3-research-gap'] as const;
const LOCAL_PLACES: readonly string[] = ['Summit', 'New Providence', 'Chatham', 'Berkeley Heights', 'Madison'];
const CHECK_FACTS: string = path.join(repoRoot, SKILLS, RESEARCH_SKILL_NAME, 'scripts/check-local-facts.ts');
type LocalStep = 's1' | 's2' | 's3';
type LocalResearchLog = {
  facts_decision: 'build' | 'reuse' | 'gap';
  facts_calls: number;
  facts_started: string;
  facts_finished: string;
};
type LocalCaptureMeta = {
  sessions: {
    wall_ms: number;
    total_cost_usd: number;
    model_usage: Record<string, { inputTokens: number; outputTokens: number; cacheReadInputTokens: number; cacheCreationInputTokens: number }>;
  }[];
};

type LocalCaptureProvenance = {
  case: string;
  capture_command: string;
  source_revision: string;
  recorded_at: string;
  sessions: { label: string }[];
};
const TIE_RULE_LANDED: string = '2026-11-19T00:00:00.000Z';
const LOCAL_SESSION_LABELS: string[] = [
  's1-research-build', 's2-research-reuse', 's3-research-gap', 's4-prep', 's5-write-1', 's6-review', 's7-prep-rewrite',
];

const localSession = (dir: string): RecordedSession => recOf(LOCAL_REC, dir);
const localBusiness = (step: LocalStep, ...rel: string[]): string => path.join(LOCAL_REC, 'snapshots', step, 'business', ...rel);
const localFactsCache = new Map<LocalStep, LocalFacts>();
const localFacts = (step: LocalStep): LocalFacts => {
  let facts: LocalFacts | undefined = localFactsCache.get(step);
  if (facts === undefined) {
    facts = parseLocalFacts(fs.readFileSync(localBusiness(step, 'facts', 'local.md'), 'utf8'));
    localFactsCache.set(step, facts);
  }
  return facts;
};
const sameBytes = (a: string, b: string): boolean => fs.readFileSync(a).equals(fs.readFileSync(b));
// The driver's seed edits: the FIXTURE owner claim from seed(), and the S3 gap row.
const seededGeoAreas = (step: LocalStep): string => {
  const claimed: string = fs.readFileSync(path.join(WEB_BUSINESS_FIXTURE, LOCAL_GEO_AREAS), 'utf8').replace(CONFLICT_ROW, CONFLICT_ROW_SEEDED);
  return step === 's3' ? claimed.replace(/\n*$/, '\n') + GAP_ROW + '\n' : claimed;
};

describe('stage 2: research', () => {
  const { classifyDeclaredBusinessPath } = require('../validation/business-write-gate') as typeof import('../validation/business-write-gate');
  const { getSkillByName, invalidateCache } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
  const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths') as typeof import('../../skills/_shared/libraries/repo-paths');
  let project: TempProjectRoot;

  // The registry and classifyDeclaredBusinessPath resolve skills and the business
  // folder under the project root, cached in-process since stage 1.
  beforeAll(() => {
    project = createTempProjectRoot('client-voice-spine-research-');
    fs.symlinkSync(path.join(repoRoot, '.claude'), path.join(project.root, '.claude'));
    resetRepoRootCache();
    invalidateCache();
  });

  afterAll(() => {
    project.cleanup();
    resetRepoRootCache();
    invalidateCache();
  });

  for (const name of RESEARCH_CASES) {
    test(`${name}: checkChildTier passes on the write-research-voc dispatch at claude-opus-5-5/medium`, () => {
      const rec: RecordedSession = researchSession(name);
      expect(rec.session.dispatches.length).toBe(1);
      expect(rec.session.dispatches[0].skill).toBe(RESEARCH_SKILL_NAME);
      expect(rec.expectedChild).toEqual(RESEARCH_PIN);
      expect(tierCheck(rec, rec.expectedChild), rec.dir).toEqual({ pass: true, failure: null });
    });

    test(`${name}: the real validation admits the handoff business_paths against the real SKILL produces`, () => {
      const handoff: ResearchHandoff = readJson<ResearchHandoff>(path.join(researchSession(name).dir, 'handoff.json'));
      const produces = getSkillByName(RESEARCH_SKILL_NAME)?.produces ?? null;
      expect(handoff.skill).toBe(RESEARCH_SKILL_NAME);
      expect(handoff.outputs.business_paths).toEqual([WEB_VOC]);
      for (const businessPath of handoff.outputs.business_paths) {
        expect(classifyDeclaredBusinessPath(businessPath, produces), businessPath).toBe('declared');
      }
      expect(classifyDeclaredBusinessPath(WEB_VOICE, produces), 'a sibling outside produces').toBe('undeclared');
    });

    test(`${name}: no tool call writes or edits facts/local.md`, () => {
      expect(researchToolUses(name).length).toBeGreaterThan(0);
      expect(writesTo(researchToolUses(name), LOCAL_FACTS)).toEqual([]);
    });
  }

  for (const dir of LOCAL_RESEARCH_DIRS) {
    test(`local ${dir}: checkChildTier passes on the write-research-voc dispatch at claude-opus-5-5/medium`, () => {
      const rec: RecordedSession = localSession(dir);
      expect(rec.session.dispatches.length).toBe(1);
      expect(rec.session.dispatches[0].skill).toBe(RESEARCH_SKILL_NAME);
      expect(tierCheck(rec, RESEARCH_PIN), rec.dir).toEqual({ pass: true, failure: null });
    });

    test(`local ${dir}: the handoff business_paths are the VOC and facts pair, both declared by the real SKILL produces`, () => {
      const handoff: ResearchHandoff = readJson<ResearchHandoff>(path.join(LOCAL_REC, dir, 'handoff.json'));
      const produces = getSkillByName(RESEARCH_SKILL_NAME)?.produces ?? null;
      expect(handoff.skill).toBe(RESEARCH_SKILL_NAME);
      expect(handoff.outputs.business_paths).toEqual([WEB_VOC, LOCAL_FACTS]);
      for (const businessPath of handoff.outputs.business_paths) {
        expect(classifyDeclaredBusinessPath(businessPath, produces), businessPath).toBe('declared');
      }
    });

    test(`local ${dir}: no Write or Edit touches the business folder outside the two declared files`, () => {
      const outside: ResearchToolUse[] = toolUsesOf(localSession(dir)).filter((block) =>
        (block.name === 'Write' || block.name === 'Edit')
        && (block.input.file_path ?? '').includes(WEB_BUSINESS_PREFIX)
        && ![WEB_VOC, LOCAL_FACTS].some((file) => (block.input.file_path ?? '').endsWith(file)));
      expect(outside).toEqual([]);
    });
  }

  test('local research logs calls and times, and capture metadata records session costs and tokens', () => {
    const decisions: readonly [LocalStep, LocalResearchLog['facts_decision']][] = [['s1', 'build'], ['s2', 'reuse'], ['s3', 'gap']];
    for (const [step, decision] of decisions) {
      const text: string = fs.readFileSync(path.join(LOCAL_REC, 'snapshots', step, 'log.md'), 'utf8');
      const log: LocalResearchLog = yaml.load(text.split(/^---$/m)[1], { schema: yaml.CORE_SCHEMA }) as LocalResearchLog;
      expect(log.facts_decision, step).toBe(decision);
      expect(Number.isInteger(log.facts_calls), step).toBe(true);
      expect(log.facts_calls, step).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(Date.parse(log.facts_started)), step).toBe(true);
      expect(Number.isFinite(Date.parse(log.facts_finished)), step).toBe(true);
      expect(Date.parse(log.facts_finished), step).toBeGreaterThanOrEqual(Date.parse(log.facts_started));
    }
    const meta: LocalCaptureMeta = readJson<LocalCaptureMeta>(path.join(LOCAL_REC, 'meta.json'));
    expect(meta.sessions.length).toBe(7);
    for (const session of meta.sessions) {
      expect(session.wall_ms).toBeGreaterThan(0);
      expect(session.total_cost_usd).toBeGreaterThan(0);
      const usage: LocalCaptureMeta['sessions'][number]['model_usage'][string][] = Object.values(session.model_usage);
      expect(usage.length).toBeGreaterThan(0);
      for (const model of usage) {
        const tokens: number[] = [model.inputTokens, model.outputTokens, model.cacheReadInputTokens, model.cacheCreationInputTokens];
        for (const count of tokens) {
          expect(Number.isInteger(count)).toBe(true);
          expect(count).toBeGreaterThanOrEqual(0);
        }
        expect(tokens.reduce((sum: number, count: number): number => sum + count, 0)).toBeGreaterThan(0);
      }
    }
  });

  // local-recording-tie-rerecord criterion 1: one whole capture after the
  // area-facts tie rule landed (2026-11-19, 9197799f2), with no post-capture edit.
  test('local capture metadata names the capture command, a 40-hex source revision, a date on or after the tie rule and the seven sessions, with no post-capture edit', () => {
    const meta: LocalCaptureProvenance = readJson<LocalCaptureProvenance>(path.join(LOCAL_REC, 'meta.json'));
    expect(meta.case).toBe('local');
    expect(meta.capture_command).toMatch(/^bun \.claude\/hooks\/tests\/fixtures\/client-voice-spine\/scripts\/capture-local\.ts --case local( --evidence-root \S+)?$/);
    expect(meta.source_revision).toMatch(/^[0-9a-f]{40}$/);
    expect(Date.parse(meta.recorded_at)).toBeGreaterThanOrEqual(Date.parse(TIE_RULE_LANDED));
    expect(meta.sessions.map((session) => session.label)).toEqual(LOCAL_SESSION_LABELS);
    expect(Object.keys(meta)).not.toContain('post_capture');
    expect(fs.existsSync(path.join(LOCAL_REC, 'original'))).toBe(false);
  });

  test('local s1: the real check-local-facts prints usable, every entry field is filled and all five places have entries', () => {
    const result: RunResult = runScript(repoRoot, CHECK_FACTS, [localBusiness('s1', 'facts', 'local.md')]);
    expectOk(result, 'check-local-facts s1');
    expect(result.stdout.trim()).toBe('usable');
    const facts: LocalFacts = localFacts('s1');
    expect(facts.entries.length).toBeGreaterThan(0);
    const blank: string[] = facts.entries.flatMap((entry) =>
      Object.entries({
        id: entry.id, place: entry.place, type: entry.type, statement: entry.statement, excerpt: entry.excerpt, context: entry.context,
        url: entry.url, retrieved: entry.retrieved, subject: entry.subject,
        'qualifications.place': entry.qualifications.place, 'qualifications.time': entry.qualifications.time,
      }).filter(([, value]) => value.trim() === '').map(([field]) => entry.id + '.' + field));
    expect(blank).toEqual([]);
    expect(facts.scope.places.map((row) => row.place).sort()).toEqual([...LOCAL_PLACES].sort());
    expect(placesWithoutEntries(facts)).toEqual([]);
  });

  test('local s2: no Write or Edit to either business file and both are byte-identical to s1', () => {
    const uses: ResearchToolUse[] = toolUsesOf(localSession('02-s2-research-reuse'));
    expect(uses.length).toBeGreaterThan(0);
    expect([...writesTo(uses, WEB_VOC), ...writesTo(uses, LOCAL_FACTS)]).toEqual([]);
    for (const rel of [['voc', 'research.md'], ['facts', 'local.md']]) {
      expect(sameBytes(localBusiness('s1', ...rel), localBusiness('s2', ...rel)), rel.join('/')).toBe(true);
    }
  });

  test('local s3: the gap place has no area facts, every s1 entry is unchanged and the VOC file is byte-identical to s2', () => {
    expect(localSession('03-s3-research-gap').returnText).toContain('NO_AREA_FACTS ' + GAP_PLACE);
    const gap: AreaEntry[] = localFacts('s3').entries;
    for (const entry of localFacts('s1').entries) expect(gap, entry.id).toContainEqual(entry);
    expect(sameBytes(localBusiness('s2', 'voc', 'research.md'), localBusiness('s3', 'voc', 'research.md'))).toBe(true);
  });

  test('local s1: the planted owner claim is a conflicts row with both values and sources, and no entry carries it', () => {
    const facts: LocalFacts = localFacts('s1');
    const conflict = facts.conflicts.find((row) => row.place === CONFLICT_PLACE && row.owner_value.includes(String(CONFLICT_WRONG_YEAR)));
    expect(conflict, 'no conflicts row for ' + CONFLICT_PLACE + ' ' + CONFLICT_SUBJECT).toBeDefined();
    expect(conflict?.owner_value).toContain(String(CONFLICT_WRONG_YEAR));
    expect(conflict?.outside_value).toContain(String(CONFLICT_TRUE_YEAR));
    expect([LOCAL_GEO_AREAS, WEB_BUSINESS_PREFIX + LOCAL_GEO_AREAS]).toContain(conflict?.owner_source ?? '');
    expect(conflict?.outside_url).toMatch(/^https:\/\/\S+$/);
    const carriers: string[] = facts.entries
      .filter((entry) => entry.place === CONFLICT_PLACE && (entry.statement + entry.excerpt).includes(String(CONFLICT_WRONG_YEAR)))
      .map((entry) => entry.id);
    expect(carriers).toEqual([]);
  });

  test('local s1-s3: every business file other than the two declared ones equals website/business/ plus the seed edits', () => {
    const { 'voc/research.md': _seedVoc, 'facts/local.md': _seedFacts, ...seed } = readTree(WEB_BUSINESS_FIXTURE);
    for (const step of ['s1', 's2', 's3'] as const) {
      const { 'voc/research.md': _voc, 'facts/local.md': _facts, ...rest } = readTree(localBusiness(step));
      expect(rest, step).toEqual({ ...seed, [LOCAL_GEO_AREAS]: seededGeoAreas(step) });
    }
  });

  test('local s1: every Write or Edit to facts/local.md comes after a Bash call running check-local-facts.ts', () => {
    const uses: ResearchToolUse[] = toolUsesOf(localSession('01-s1-research-build'));
    const writes: ResearchToolUse[] = writesTo(uses, LOCAL_FACTS);
    expect(writes.length).toBeGreaterThan(0);
    const checkAt: number = uses.findIndex((block) => block.name === 'Bash' && /\bbun\b[^\n]*check-local-facts\.ts/.test(block.input.command ?? ''));
    expect(checkAt, 'no Bash call runs check-local-facts.ts').toBeGreaterThanOrEqual(0);
    for (const write of writes) expect(uses.indexOf(write)).toBeGreaterThan(checkAt);
  });

  for (const [name, verdict] of [['build', 'usable'], ['refresh', 'usable'], ['empty', 'empty']] as const) {
    test(`${name}: the real check script returns ${verdict} on the saved research file`, () => {
      const result: RunResult = runScript(repoRoot, CHECK_VOC, [researchFile(name, 'after')]);
      expectOk(result, 'check-voc-research ' + name);
      expect(result.stdout.trim()).toBe(verdict);
    });
  }

  test('empty: no entry is tagged client and every source tried has a reason', () => {
    const front: ResearchFront = researchFront(researchFile('empty', 'after'));
    expect(front.entries.filter((entry) => entry.source_tag === 'client')).toEqual([]);
    expect(front.sources_tried.length).toBeGreaterThan(0);
    expect(front.sources_tried.filter((row) => row.reason.trim() === '')).toEqual([]);
  });

  test('reuse: no Write or Edit touches voc/research.md and the file bytes are unchanged', () => {
    expect(researchToolUses('reuse').length).toBeGreaterThan(0);
    expect(writesToResearch(researchToolUses('reuse'))).toEqual([]);
    expect(fs.readFileSync(researchFile('reuse', 'after')).equals(fs.readFileSync(researchFile('reuse', 'before')))).toBe(true);
  });

  test('refresh: exactly one Write to voc/research.md, after the check script ran, and the scope changed', () => {
    const uses: ResearchToolUse[] = researchToolUses('refresh');
    const writes: ResearchToolUse[] = writesToResearch(uses);
    expect(writes.map((block) => block.name)).toEqual(['Write']);
    const checkAt: number = uses.findIndex((block) => block.name === 'Bash' && /\bbun\b[^\n]*check-voc-research\.ts/.test(block.input.command ?? ''));
    expect(checkAt, 'no Bash call runs check-voc-research.ts').toBeGreaterThanOrEqual(0);
    expect(uses.indexOf(writes[0])).toBeGreaterThan(checkAt);
    expect(researchFront(researchFile('refresh', 'after')).scope).not.toEqual(researchFront(researchFile('refresh', 'before')).scope);
  });
});

describe('stage 3: prep', () => {
  const ALLOCATE: string = path.join(repoRoot, SKILLS, 'write-content/scripts/allocate-area-facts.ts');
  interface AreaRow { origin: 'research' | 'folder'; id?: string; place: string }
  interface LocalSpec { unit_id: string; unit_type: string; inputs: { area_facts?: AreaRow[] } }

  const specNameCache = new Map<string, string[]>();
  const specNames = (dir: string): string[] => {
    let names: string[] | undefined = specNameCache.get(dir);
    if (names === undefined) {
      names = fs.readdirSync(dir).filter((name) => name.endsWith('.yaml') && !name.startsWith('_') && name !== 'internal-links.yaml').sort();
      specNameCache.set(dir, names);
    }
    return names;
  };
  const specCache = new Map<string, LocalSpec>();
  const localSpec = (dir: string, name: string): LocalSpec => {
    const key: string = dir + '/' + name;
    let spec: LocalSpec | undefined = specCache.get(key);
    if (spec === undefined) {
      spec = loadYamlFile<LocalSpec>(path.join(dir, name));
      specCache.set(key, spec);
    }
    return spec;
  };

  function replayAreaAllocation(input: {
    request: AllocateRequest;
    facts: string;
    wireframes: string;
    specs: string;
    clear: readonly string[];
  }): { specDir: string; stdout: string } {
    const specDir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'client-voice-spine-area-facts-'));
    tmpRoots.push(specDir);
    const specs: Record<string, string> = readTree(input.specs);
    for (const name of input.clear) {
      const record = yaml.load(specs[name], { schema: yaml.CORE_SCHEMA }) as LocalSpec;
      if (record.inputs.area_facts !== undefined) {
        const { area_facts: _areaFacts, ...inputs } = record.inputs;
        specs[name] = yaml.dump({ ...record, inputs }, { lineWidth: -1 });
      }
    }
    for (const [name, spec] of Object.entries(specs)) writeText(path.join(specDir, name), spec);
    const run = Bun.spawnSync({
      cmd: [process.execPath, ALLOCATE, input.facts, specDir, input.wireframes],
      cwd: repoRoot,
      stdin: Buffer.from(JSON.stringify(input.request)),
      stdout: 'pipe',
      stderr: 'pipe',
    });
    expect(run.exitCode, run.stderr.toString()).toBe(0);
    return { specDir, stdout: run.stdout.toString() };
  }

  function expectAreaAllocations(actual: string, recorded: string): void {
    const names: string[] = specNames(recorded);
    expect(names.some((name) => localSpec(recorded, name).inputs.area_facts !== undefined)).toBe(true);
    for (const name of names) {
      expect(localSpec(actual, name).inputs.area_facts, name).toEqual(localSpec(recorded, name).inputs.area_facts);
    }
  }

  // Replays S4 (prep create) and S7 (prep rewrite) of the local-area-facts
  // recording, with the real allocate-area-facts.ts run on the recorded request.
  describe('area_facts allocation (replayed local prep and rewrite)', () => {
    const S4_SPECS: string = path.join(LOCAL_REC, 'snapshots', 's4', 'unit-specs');
    const LOCAL_WIREFRAMES: string = path.join(import.meta.dir, 'fixtures', 'client-voice-spine', 'local', 'inputs', 'wireframes');
    const S7_BEFORE: string = path.join(LOCAL_REC, 'snapshots', 's7', 'unit-specs-before');
    const S7_AFTER: string = path.join(LOCAL_REC, 'snapshots', 's7', 'unit-specs-after');
    interface ToolResult { type: string; content?: string }
    const researchIdsOf = (spec: LocalSpec): string[] => (spec.inputs.area_facts ?? []).filter((row) => row.origin === 'research').map((row) => row.id as string);
    // S4's allocate request and tool-result texts feed three sibling tests; parse once.
    const s4Full = memoized((): AllocateRequest => allocateRequestOf(localSession('04-s4-prep')));
    const s4Request = (): AllocateRequest['units'] => s4Full().units;
    const s4Results = memoized((): string[] =>
      (entriesOf(localSession('04-s4-prep')) as { type: string; message?: { content?: string | ToolResult[] } }[])
        .filter((entry) => entry.type === 'user' && Array.isArray(entry.message?.content))
        .flatMap((entry) => entry.message?.content as ToolResult[])
        .filter((block) => block.type === 'tool_result')
        .map((block) => block.content ?? ''));
    for (const dir of ['04-s4-prep', '07-s7-prep-rewrite']) {
      test(`${dir}: checkChildTier passes on the write-content dispatch at claude-sonnet-5-5/high`, () => {
        const rec: RecordedSession = localSession(dir);
        expect(rec.session.dispatches.length).toBe(1);
        expect(rec.session.dispatches[0].skill).toBe('write-content');
        expect(tierCheck(rec, WEB_WRITER_PIN), rec.dir).toEqual({ pass: true, failure: null });
      });
    }

    const s4Replay = memoized(() => replayAreaAllocation({
      request: s4Full(),
      facts: localBusiness('s3', 'facts', 'local.md'),
      wireframes: LOCAL_WIREFRAMES,
      specs: S4_SPECS,
      clear: specNames(S4_SPECS),
    }));

    test('the real allocator on the recorded S4 request and S3 facts reproduces every recorded spec area_facts', () => {
      expectAreaAllocations(s4Replay().specDir, S4_SPECS);
    });

    test('the recorded S4 Step 7 AREA FACTS block preserves the allocator output', () => {
      const rec: RecordedSession = localSession('04-s4-prep');
      const logPath: string = readJson<{ outputs: { log_path: string } }>(path.join(rec.dir, 'handoff.json')).outputs.log_path;
      const logWrite: string = toolUsesOf(rec).flatMap(({ name, input }) => {
        if (name === 'Write' && input.file_path?.endsWith(logPath) && input.content !== undefined) return [input.content];
        if (name === 'Bash' && input.command?.split('\n', 1)[0].includes(logPath.slice(1))) return [input.command];
        return [];
      }).at(-1) ?? '';
      const areaFacts: string = logWrite.split(/^#{1,6} /m)
        .find((section) => section.split('\n', 1)[0].trim().toUpperCase() === 'AREA FACTS') ?? '';
      const lines: string[] = areaFacts.split('\n').filter((line) => /^(SERVICE_ENTRY|ALLOCATED|EXHAUSTED|UNRESEARCHED) /.test(line));
      expect(lines, logPath).toEqual(s4Replay().stdout.replace(/\n$/, '').split('\n'));
    });

    test('the real allocator on the recorded S7 request reproduces the rewrite with the held specs', () => {
      const request: AllocateRequest = allocateRequestOf(localSession('07-s7-prep-rewrite'));
      const { specDir } = replayAreaAllocation({
        request,
        facts: localBusiness('s3', 'facts', 'local.md'),
        wireframes: LOCAL_WIREFRAMES,
        specs: S7_BEFORE,
        clear: request.units.map(({ unit_id }) => unit_id + '.yaml'),
      });
      expectAreaAllocations(specDir, S7_AFTER);
    });

    test('a location page holds one research row per researched place, a folder row per entry-less place, and S4 printed EXHAUSTED for each', () => {
      const facts: LocalFacts = parseLocalFacts(fs.readFileSync(localBusiness('s3', 'facts', 'local.md'), 'utf8'));
      const entryLess: string[] = placesWithoutEntries(facts);
      const request: AllocateRequest['units'] = s4Request();
      const results: string[] = s4Results();
      const locations: LocalSpec[] = specNames(S4_SPECS).map((name) => localSpec(S4_SPECS, name)).filter((spec) => spec.unit_type === 'location-page');
      expect(locations.length).toBeGreaterThan(0);
      for (const spec of locations) {
        const requested: string[] = request.find((unit) => unit.unit_id === spec.unit_id)?.places ?? [];
        const gaps: string[] = entryLess.filter((place) => requested.includes(place));
        expect(gaps.length, spec.unit_id).toBeGreaterThan(0);
        const rows: AreaRow[] = spec.inputs.area_facts ?? [];
        expect(rows.filter((row) => row.origin === 'research').map((row) => row.place).sort(), spec.unit_id)
          .toEqual(requested.filter((place) => facts.entries.some((row) => row.place === place)).sort());
        expect(rows.filter((row) => row.origin === 'folder').map((row) => row.place), spec.unit_id).toEqual(gaps);
        for (const place of gaps) {
          expect(results.some((text) => text.split('\n').includes(`EXHAUSTED ${spec.unit_id} ${place}`)), `EXHAUSTED ${spec.unit_id} ${place}`).toBe(true);
        }
      }
    });

    test('S4 requests the place added after research for the location page, reports it UNRESEARCHED and researches nothing', () => {
      const rec: RecordedSession = localSession('04-s4-prep');
      // Step 5b: the landing covers its geo-areas.md rows; an office page covers only facts/local.md scope places.
      const landing: AllocateRequest['units'] = s4Request().filter((unit) => localSpec(S4_SPECS, unit.unit_id + '.yaml').unit_type === 'location-page');
      expect(localFacts('s3').scope.places.map((row) => row.place)).not.toContain(LATE_PLACE);
      expect(landing.length).toBe(1);
      for (const unit of landing) expect(unit.places, unit.unit_id).toContain(LATE_PLACE);
      const results: string[] = s4Results();
      expect(results.some((text) => text.split('\n').includes('UNRESEARCHED ' + LATE_PLACE))).toBe(true);
      expect(toolUsesOf(rec).filter((block) => /^(WebSearch|WebFetch|mcp__)/.test(block.name)).map((block) => block.name)).toEqual([]);
    });

    test('sibling pages get different research entries: no research id sits in two S4 specs', () => {
      const ids: string[] = specNames(S4_SPECS).flatMap((name) => researchIdsOf(localSpec(S4_SPECS, name)));
      expect(ids.length).toBeGreaterThan(0);
      expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
    });

    test('the homepage and contact specs have no area_facts key', () => {
      const core: LocalSpec[] = specNames(S4_SPECS).map((name) => localSpec(S4_SPECS, name))
        .filter((spec) => ['core-homepage', 'core-contact'].includes(spec.unit_type));
      expect(core.map((spec) => spec.unit_type).sort()).toEqual(['core-contact', 'core-homepage']);
      for (const spec of core) expect(Object.keys(spec.inputs), spec.unit_id).not.toContain('area_facts');
    });

    test('Step 2.6b leaves area_facts unflagged and the S4 prep shows no CANONICAL_SOURCE_VIOLATION', () => {
      const extract: string = fs.readFileSync(path.join(repoRoot, SKILLS, 'write-content/subroutines/prep/extract-unit-specs.md'), 'utf8');
      const step: string = extract.slice(extract.indexOf('### Step 2.6b'), extract.indexOf('### Step 2.6c'));
      const unflagged: string = step.split('\n').find((line) => line.startsWith('Allowed writer-owned fields remain unflagged')) ?? '';
      expect(unflagged).toContain('`area_facts[]`');
      const prep: string = path.join(LOCAL_REC, '04-s4-prep');
      const texts: string[] = [
        ...Object.values(readTree(S4_SPECS)),
        ...Object.values(readTree(path.join(prep, 'captures'))),
        localSession('04-s4-prep').returnText,
      ];
      expect(texts.filter((text) => text.includes('CANONICAL_SOURCE_VIOLATION'))).toEqual([]);
    });

    test('S7 rewrite: every untouched spec is byte-identical and the rewritten spec holds no id a sibling holds', () => {
      const rewritten: string[] = readJson<{ inputs: { rewrite_unit_ids: string[] } }>(path.join(LOCAL_REC, '07-s7-prep-rewrite', 'handoff.json')).inputs.rewrite_unit_ids;
      expect(rewritten.length).toBe(1);
      const file: string = rewritten[0] + '.yaml';
      const { [file]: before, ...untouchedBefore } = readTree(S7_BEFORE);
      const { [file]: after, ...untouchedAfter } = readTree(S7_AFTER);
      expect([before, after].every((text) => text !== undefined), file + ' in both snapshots').toBe(true);
      expect(untouchedAfter).toEqual(untouchedBefore);
      const siblingIds = new Set<string>(specNames(S7_AFTER).filter((name) => name !== file).flatMap((name) => researchIdsOf(localSpec(S7_AFTER, name))));
      const mine: string[] = researchIdsOf(localSpec(S7_AFTER, file));
      expect(mine.length).toBeGreaterThan(0);
      expect(mine.filter((id) => siblingIds.has(id))).toEqual([]);
    });
  });

  // Replays the SAB capture (capture-local.ts --case sab): S1 research on the
  // service_areas counties, then S2 prep create with their SAB landing page.
  describe('area_facts for SAB service-area pages (replayed SAB research and prep)', () => {
    const SAB_REC: string = path.join(import.meta.dir, 'fixtures', 'client-voice-spine', 'local', 'sab-recording');
    const SAB_SPECS: string = path.join(SAB_REC, 'snapshots', 's2', 'unit-specs');
    const SAB_FACTS: string = path.join(SAB_REC, 'snapshots', 's1', 'business', 'facts', 'local.md');
    const SAB_WIREFRAMES: string = path.join(path.dirname(SAB_REC), 'sab-inputs', 'wireframes');
    const SAB_AREAS: readonly string[] = ['Union County', 'Morris County'];
    interface SabSpec { unit_id: string; unit_type: string; route: string; inputs: { area_facts?: { origin: 'research' | 'folder'; id?: string; place: string }[] } }

    const sabFacts = memoized((): LocalFacts => parseLocalFacts(fs.readFileSync(SAB_FACTS, 'utf8')));
    const sabSpecs = memoized((): SabSpec[] =>
      fs.readdirSync(SAB_SPECS)
        .filter((name) => name.endsWith('.yaml') && !name.startsWith('_') && name !== 'internal-links.yaml')
        .sort()
        .map((name) => loadYamlFile<SabSpec>(path.join(SAB_SPECS, name))));
    // A SERVICE-AREA page's county, from its /service-areas/<slug>/ route.
    const countyOf = (spec: SabSpec): string => {
      const county: string | undefined = SAB_AREAS.find((area) => spec.route === `/service-areas/${area.toLowerCase().replace(/ /g, '-')}/`);
      if (county === undefined) throw new Error(`${spec.unit_id}: route ${spec.route} names no service area`);
      return county;
    };
    const areaPages = memoized((): SabSpec[] => sabSpecs().filter((spec) => spec.unit_type === 'location-page' && spec.route !== '/service-areas/'));

    test('S1 saves one null-location place per service area, each with research entries', () => {
      const facts: LocalFacts = sabFacts();
      expect(facts.scope.places.map((row) => ({ place: row.place, location: row.location }))).toEqual(SAB_AREAS.map((place) => ({ place, location: null })));
      expect(placesWithoutEntries(facts)).toEqual([]);
    });

    test('the real allocator on the recorded SAB S2 request reproduces every recorded spec area_facts', () => {
      const { specDir } = replayAreaAllocation({
        request: allocateRequestOf(recOf(SAB_REC, '02-s2-prep')),
        facts: SAB_FACTS,
        wireframes: SAB_WIREFRAMES,
        specs: SAB_SPECS,
        clear: specNames(SAB_SPECS),
      });
      expectAreaAllocations(specDir, SAB_SPECS);
    });

    test('S2 requests each service-area page for its own county and the service page for every county', () => {
      const request: AllocateRequest['units'] = allocateRequestOf(recOf(SAB_REC, '02-s2-prep')).units;
      const placesOf = (unitId: string): string[] => request.find((unit) => unit.unit_id === unitId)?.places ?? [];
      expect(areaPages().map(countyOf).sort()).toEqual([...SAB_AREAS].sort());
      for (const spec of areaPages()) expect(placesOf(spec.unit_id), spec.unit_id).toEqual([countyOf(spec)]);
      const services: SabSpec[] = sabSpecs().filter((spec) => spec.unit_type === 'service-page');
      expect(services.length).toBe(1);
      expect([...placesOf(services[0].unit_id)].sort()).toEqual([...SAB_AREAS].sort());
    });

    test("S2 gives each service-area page its own county's research entries and assigns no entry twice", () => {
      for (const spec of areaPages()) {
        const rows = spec.inputs.area_facts ?? [];
        expect(rows.filter((row) => row.origin === 'research').length, spec.unit_id).toBeGreaterThan(0);
        expect([...new Set(rows.map((row) => row.place))], spec.unit_id).toEqual([countyOf(spec)]);
      }
      const ids: string[] = sabSpecs().flatMap((spec) => (spec.inputs.area_facts ?? []).filter((row) => row.origin === 'research').map((row) => row.id as string));
      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  describe('website lane (replayed happy prep)', () => {
    const { runCliHook } = require('./harness/run-hook') as typeof import('./harness/run-hook');
    const { buildDeclaredOutputAuthority, closeDeclaredOutputWindow, openDeclaredOutputWindow } = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
    const { normalizeRepoRelative } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
    const handoffRel = '/' + WEB_WS_REL + '/' + WEB_HANDOFF_DIR + '/' + WEB_BATCH_HANDOFF;
    let project: TempProjectRoot;
    let created: RunResult;

    const root = (): string => project.root;
    const createdHandoff = memoized((): WebBatchHandoff & ParsedHandoff => readJson<WebBatchHandoff & ParsedHandoff>(path.join(root(), handoffRel)));

    function copyInto(src: string, rel: string): void {
      fs.mkdirSync(path.dirname(path.join(root(), rel)), { recursive: true });
      fs.cpSync(src, path.join(root(), rel), { recursive: true });
    }

    // A temp git repo carrying the repo's .claude and node_modules, the fixture
    // business folder with the research file the capture seeded and the recorded
    // prep outputs, then the real batch-lane create.
    beforeAll(() => {
      project = createTempProjectRoot('client-voice-spine-website-');
      Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root() });
      fs.symlinkSync(path.join(repoRoot, '.claude'), path.join(root(), '.claude'));
      fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(root(), 'node_modules'));
      copyInto(WEB_BUSINESS_FIXTURE, '.spec/shared/business');
      copyInto(researchFile('build', 'after'), WEB_VOC.slice(1));
      copyInto(webRecorded(WEB_SPEC_DIR), WEB_WS_REL + '/' + WEB_SPEC_DIR);
      copyInto(webRecorded(WEB_CONTENT_DIR, 'manifest.yaml'), WEB_WS_REL + '/' + WEB_CONTENT_DIR + '/manifest.yaml');
      copyInto(path.join(websiteRoot, 'inputs', 'writer-objective.md'), '.temp/website-inputs/writer-objective.md');
      writeText(path.join(root(), '.spec', 'config.md'), '---\nmode: blueprint\n---\n');
      writeText(path.join(root(), '.spec', 'orchestrator', 'state.md'), '---\nworkspace: website\n---\n');
      resetWorkspaceCache();
      created = runScript(root(), BATCH_LANE, [
        'create',
        '/' + WEB_WS_REL + '/' + WEB_CONTENT_DIR + '/manifest.yaml',
        '/' + WEB_WS_REL + '/' + WEB_SPEC_DIR + '/_batch-assignments.yaml',
        '/' + WEB_WS_REL + '/' + WEB_HANDOFF_DIR,
        'website-writing',
        '1',
        '/.temp/website-inputs/writer-objective.md',
        '/' + WEB_WS_REL + '/logs/writing/write-batch',
        'content-writing',
        'write-batch',
      ]);
    });

    afterAll(() => {
      resetWorkspaceCache();
      project.cleanup();
    });

    function runRead(filePath: string) {
      return runCliHook(
        'pretool/pretool-read.ts',
        { tool_name: 'Read', tool_input: { file_path: filePath }, cwd: root(), agent_id: 'spine-website-agent' },
        { cwd: root(), env: { CLAUDE_PROJECT_DIR: root(), TAMDOMA_TEST_SPEC_ROOT: path.join(root(), '.spec') } }
      );
    }

    function checkReads(items: readonly WebWorkItem[]): RunResult {
      const itemsFile: string = path.join(root(), '.temp', 'items-' + tmpRoots.length + '-' + Date.now() + '.json');
      writeText(itemsFile, JSON.stringify(items));
      return runScript(root(), CHECK_BATCH_READS, ['write-batch', itemsFile]);
    }

    test('checkChildTier passes on the prep dispatch at claude-sonnet-5-5/high', () => {
      const prep = recOf(WEB_HAPPY, '01-prep');
      expect(prep.session.dispatches.length).toBe(1);
      expect(prep.session.dispatches[0].skill).toBe('write-content');
      expect(prep.expectedChild).toEqual(WEB_WRITER_PIN);
      expect(tierCheck(prep, prep.expectedChild)).toEqual({ pass: true, failure: null });
    });

    test('every spec names exactly the voice file and carries no retired voice key or neutral default', () => {
      const units: WebUnit[] = webManifest().units;
      expect(units.map((unit) => unit.unit_id).sort()).toEqual(['contact', 'homepage', 'new-patients', 'services', 'sports-injury', 'summit']);
      for (const unit of units) {
        const spec: WebSpec = webSpec(unit);
        expect(spec.inputs.voice.sources, unit.unit_id).toEqual([WEB_VOICE]);
        expect(Object.keys(spec.inputs.voice).filter((key) => WEB_RETIRED_VOICE_KEYS.includes(key)), unit.unit_id).toEqual([]);
        expect(fs.readFileSync(webRecorded(path.relative('/' + WEB_WS_REL, unit.spec_path)), 'utf8')).not.toMatch(/professional\s+neutral/i);
      }
    });

    test('every unit reads its voice sources, then voc/research.md, then its record_paths entries', () => {
      for (const unit of webManifest().units) {
        const spec: WebSpec = webSpec(unit);
        expect(spec.inputs.voc.research_path, unit.unit_id).toBe(WEB_VOC);
        const records = (spec.inputs.record_paths as string[] | undefined) ?? [];
        expect(unit.source_paths, unit.unit_id).toEqual([...(spec.inputs.voice.sources as string[]), WEB_VOC, ...records]);
      }
    });

    test('real batch-lane create on the recorded prep outputs emits the recorded source_paths', () => {
      expectOk(created, 'batch-lane create');
      const recordedItems: WebWorkItem[] = readJson<WebBatchHandoff>(webRecorded(WEB_HANDOFF_DIR, WEB_BATCH_HANDOFF)).work.items;
      const fromCreate: Record<string, string[]> = sourcePathsByUnit(createdHandoff().work.items);
      expect(Object.keys(fromCreate).length).toBe(6);
      expect(fromCreate).toEqual(sourcePathsByUnit(recordedItems));
      expect(fromCreate).toEqual(Object.fromEntries(webManifest().units.map((unit): [string, string[]] => [unit.unit_id, unit.source_paths])));
      for (const [unitId, paths] of Object.entries(fromCreate)) expect(paths, unitId).toContain(WEB_VOC);
    });

    test('check-batch-reads passes on the created items and fails when a source path is missing', () => {
      const items: WebWorkItem[] = createdHandoff().work.items;
      expectOk(checkReads(items), 'check-batch-reads');
      const missing = '/.spec/shared/business/brand/missing-voice.md';
      const broken: RunResult = checkReads(items.map((item, i) => (i === 0 ? { ...item, source_paths: [missing] } : item)));
      expect(broken.code).toBe(1);
      expect(broken.stderr).toContain('path not found: ' + missing);
    });

    test('pretool-read allows the declared voice, research and record files and refuses an undeclared business file under the batch window', () => {
      // repoRoot() refuses an env root in a different checkout than cwd, so
      // the in-process normalizeRepoRelative calls run with cwd inside the
      // pinned temp repo.
      const origCwd: string = process.cwd();
      process.chdir(root());
      try {
        openDeclaredOutputWindow(normalizeRepoRelative(handoffRel), buildDeclaredOutputAuthority(handoffRel, createdHandoff()));
        try {
          for (const declared of [WEB_VOICE, WEB_VOC, WEB_INFO_RECORD]) {
            const allowed = runRead(declared.slice(1));
            expect(allowed.exitCode, declared + ' read stderr=' + allowed.stderr.slice(0, 400)).toBe(0);
          }
          const refused = runRead(WEB_UNDECLARED);
          expect(refused.exitCode).toBe(2);
          expect(refused.stdout + '\n' + refused.stderr).toContain('[tamdoma][BLOCK][business-read-undeclared]');
        } finally {
          closeDeclaredOutputWindow(normalizeRepoRelative(handoffRel));
        }
      } finally {
        process.chdir(origCwd);
      }
    }, { timeout: 60000 });
  });

  // Replays sports-injury from the rewrite recording under
  // fixtures/client-voice-spine/website/rewrite/ (capture-website.ts --case
  // rewrite): saved source to spec and a real batch-lane rewrite.
  describe('rewrite subset (replayed sports-injury rewrite)', () => {
    const REC: string = websiteCaseDir('rewrite');
    const REC_WS: string = path.join(REC, 'artifacts', 'workspaces', 'website');
    const ROUTE = '/services/sports-injury/';
    const TOKEN = 'Maple Street Run Lab';
    const SERVICE_RECORD: string = '/.spec/shared/business/services/sports-injury.md';
    const SAVED_SOURCE: string = path.join(websiteRoot, 'inputs', 'rewrite', 'saved-source');
    interface RewriteItem { unit_id: string; spec_path: string; source_paths: string[] }
    interface RewriteHandoff { work: { items: RewriteItem[] }; outputs: { log_path: string } }
    let project: TempProjectRoot;
    let rewritten: RunResult;

    const rec = (...rel: string[]): string => {
      const file: string = path.join(...rel);
      expect(fs.existsSync(file), 'missing rewrite recording file: ' + path.relative(repoRoot, file)).toBe(true);
      return file;
    };
    // A repo-rooted workspace path inside the recording.
    const recAbs = (repoRooted: string): string => rec(REC_WS, repoRooted.slice(WEB_WS_REL.length + 2));
    const recordedHandoffs = memoized((): RewriteHandoff[] =>
      fs.readdirSync(rec(REC_WS, WEB_HANDOFF_DIR))
        .filter((name) => /^website-writing-r2-b\d+\.json$/.test(name))
        .map((name) => readJson<RewriteHandoff>(path.join(REC_WS, WEB_HANDOFF_DIR, name))));
    // The recording's prep picked the unit id, the IA fixes the route.
    const unit = memoized((): WebUnit => {
      const found: WebUnit[] = loadYamlFile<WebManifest>(rec(REC_WS, WEB_CONTENT_DIR, 'manifest.yaml')).units.filter((u) => u.route === ROUTE);
      if (found.length !== 1) throw new Error('expected 1 recorded manifest row at route ' + ROUTE + ', got ' + found.length);
      return found[0];
    });
    const recordedItem = memoized((): RewriteItem => {
      const item = recordedHandoffs().flatMap((h) => h.work.items).find((i) => i.unit_id === unit().unit_id);
      if (item === undefined) throw new Error('recorded rewrite handoffs carry no ' + unit().unit_id + ' item');
      return item;
    });
    // A temp git repo with the business fixture plus the saved-source edits,
    // the inputs and the recorded specs and pages, then the real rewrite.
    beforeAll(() => {
      project = createTempProjectRoot('client-voice-spine-rewrite-');
      const root: string = project.root;
      const copyInto = (src: string, rel: string): void => {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.cpSync(src, path.join(root, rel), { recursive: true });
      };
      Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root });
      fs.symlinkSync(path.join(repoRoot, '.claude'), path.join(root, '.claude'));
      fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(root, 'node_modules'));
      copyInto(WEB_BUSINESS_FIXTURE, '.spec/shared/business');
      copyInto(SAVED_SOURCE, '.spec/shared/business');
      copyInto(path.join(repoRoot, '.claude/hooks/tests/fixtures/client-voice-spine/research/build/01-research/research-after.md'), '.spec/shared/business/voc/research.md');
      copyInto(path.join(websiteRoot, 'inputs'), '.temp/website-inputs');
      copyInto(rec(REC_WS, WEB_SPEC_DIR), WEB_WS_REL + '/' + WEB_SPEC_DIR);
      copyInto(rec(REC_WS, WEB_CONTENT_DIR), WEB_WS_REL + '/' + WEB_CONTENT_DIR);
      writeText(path.join(root, '.spec', 'config.md'), '---\nmode: blueprint\n---\n');
      writeText(path.join(root, '.spec', 'orchestrator', 'state.md'), '---\nworkspace: website\n---\n');
      resetWorkspaceCache();
      rewritten = runScript(root, BATCH_LANE, [
        'rewrite',
        '/' + WEB_WS_REL + '/' + WEB_CONTENT_DIR + '/manifest.yaml',
        '/' + WEB_WS_REL + '/' + WEB_SPEC_DIR + '/_batch-assignments.yaml',
        '/.temp/spine-rewrite',
        'website-writing',
        '2',
        '/.temp/website-inputs/rewrite/objective.md',
        '/' + WEB_WS_REL + '/logs/writing/write-batch',
        'content-writing',
        'write-batch',
        '--units',
        unit().unit_id,
      ]);
    });

    afterAll(() => {
      resetWorkspaceCache();
      project.cleanup();
    });

    test('the saved token stays in its record, and a real batch-lane rewrite emits the unit with that record declared', () => {
      expect(fs.readFileSync(path.join(SAVED_SOURCE, 'services', 'sports-injury.md'), 'utf8')).toContain(TOKEN);
      const specFile: string = recAbs(unit().spec_path);
      expect(fs.readFileSync(specFile, 'utf8')).not.toContain(TOKEN);
      expect(loadYamlFile<WebSpec>(specFile).inputs.record_paths).toContain(SERVICE_RECORD);
      expect(loadYamlFile<{ prep_run: string }>(specFile).prep_run).toBe('website-rewrite-prep-002');
      expectOk(rewritten, 'batch-lane rewrite');
      const emitted: RewriteItem[] = fs.readdirSync(path.join(project.root, '.temp/spine-rewrite'))
        .flatMap((name) => readJson<RewriteHandoff>(path.join(project.root, '.temp/spine-rewrite', name)).work.items);
      expect(emitted).toEqual([recordedItem()]);
      expect(recordedItem().source_paths).toContain(SERVICE_RECORD);
    });

  });

  describe('website lane (replayed no-voc prep: no voc/research.md, no approval)', () => {
    const rec = memoized((): RecordedSession => recOf(websiteCaseDir('no-voc'), '01-prep'));
    const ws: string = path.join(websiteCaseDir('no-voc'), 'artifacts', 'workspaces', 'website');

    test('checkChildTier passes on the prep dispatch at claude-sonnet-5-5/high', () => {
      expect(rec().session.dispatches.length).toBe(1);
      expect(rec().session.dispatches[0].skill).toBe('write-content');
      expect(rec().expectedChild).toEqual(WEB_WRITER_PIN);
      expect(tierCheck(rec(), rec().expectedChild)).toEqual({ pass: true, failure: null });
    });

    test('prep halts with NO_CUSTOMER_WORDS and writes no spec, published assignments or manifest', () => {
      // The HALT must be reported verbatim; its position in the operator report is prose.
      expect(rec().returnText).toContain('HALT: NO_CUSTOMER_WORDS');
      const specDir: string = path.join(ws, WEB_SPEC_DIR);
      // The driver seeds the candidate stub (batches: []) before prep; it is not prep output.
      const specFiles: string[] = fs.existsSync(specDir)
        ? fs.readdirSync(specDir).filter((name) => name !== '_batch-assignments.candidate.yaml')
        : [];
      expect(specFiles).toEqual([]);
      expect(fs.existsSync(path.join(ws, WEB_CONTENT_DIR, 'manifest.yaml'))).toBe(false);
    });
  });

  describe('website lane (replayed no-voc-approved prep: no voc/research.md, with an approval)', () => {
    const caseRoot: string = websiteCaseDir('no-voc-approved');
    const ws: string = path.join(caseRoot, 'artifacts', 'workspaces', 'website');
    const rec = memoized((): RecordedSession => recOf(caseRoot, '01-prep'));
    const approval = memoized((): string =>
      readJson<{ inputs: { no_customer_words_approval: string } }>(path.join(rec().dir, 'handoff.json')).inputs.no_customer_words_approval);
    const manifest = memoized((): WebManifest => loadYamlFile<WebManifest>(path.join(ws, WEB_CONTENT_DIR, 'manifest.yaml')));

    test('checkChildTier passes on the prep dispatch at claude-sonnet-5-5/high', () => {
      expect(rec().session.dispatches.length).toBe(1);
      expect(rec().session.dispatches[0].skill).toBe('write-content');
      expect(rec().expectedChild).toEqual(WEB_WRITER_PIN);
      expect(tierCheck(rec(), rec().expectedChild)).toEqual({ pass: true, failure: null });
    });

    test('every spec carries voc.research_path: null and source_paths hold the voice sources then the record files', () => {
      // Units are whatever prep extracts from the IA; the voc-absent contract is
      // per-unit, not a count. (The prior recording skipped the custom pages
      // entirely — a spec-extraction gap the count pinned accidentally.)
      const units: WebUnit[] = manifest().units;
      expect(units.length).toBeGreaterThanOrEqual(4);
      for (const unit of units) {
        const spec: WebSpec = loadYamlFile<WebSpec>(path.join(ws, path.relative('/' + WEB_WS_REL, unit.spec_path)));
        expect(spec.inputs.voc.research_path, unit.unit_id).toBeNull();
        // no-voc-approved replays its own prep recording, not website/happy/.
        const records = (spec.inputs.record_paths as string[] | undefined) ?? [];
        expect(unit.source_paths, unit.unit_id).toEqual([...(spec.inputs.voice.sources as string[]), ...records]);
        expect(unit.source_paths, unit.unit_id).not.toContain(WEB_VOC);
      }
    });

    test('the prep log records the approval string', () => {
      expect(approval().trim()).not.toBe('');
      const logDir: string = path.join(ws, 'logs', 'writing', 'write-content');
      const logs: string[] = fs.readdirSync(logDir).map((name) => fs.readFileSync(path.join(logDir, name), 'utf8'));
      expect(logs.some((log) => log.includes(approval()))).toBe(true);
    });
  });
});

describe('stage 4: write', () => {
  describe('website lane (replayed happy write-batch slot and content-writing-verify)', () => {
    interface WebEntry extends TranscriptEntry {
      attachment?: { type?: string; stderr?: string };
      message?: { model?: string; content?: string | ToolUseBlock[] };
    }

    interface ToolUseBlock { type?: string; name?: string; input?: { file_path?: string; path?: string; pattern?: string; command?: string } }

    // The fields that name what a tool touches, never written content.
    const toolTarget = (block: ToolUseBlock): string =>
      [block.input?.file_path, block.input?.path, block.input?.pattern, block.input?.command].filter((v): v is string => typeof v === 'string').join('\n');

    const escapeWebToken = (token: string): string => token.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    const webForbidden: { label: string; pattern: RegExp }[] = [
      ...RETIRED_PATH_TOKENS.map((t) => ({ label: t, pattern: new RegExp(escapeWebToken(t), 'i') })),
      ...RETIRED_NAMES.map((t) => ({ label: t, pattern: new RegExp(`(?<![\\w])${escapeWebToken(t)}(?![\\w])`, 'i') })),
      { label: 'word cap', pattern: RETIRED_WORD_CAP },
    ];

    const writeEntries = memoized((): WebEntry[] => entriesOf(recOf(WEB_HAPPY, '02-write-1')) as WebEntry[]);
    const batchItems = memoized((): WebWorkItem[] => readJson<WebBatchHandoff>(path.join(recOf(WEB_HAPPY, '02-write-1').dir, 'handoff.json')).work.items);
    const pageFile = (unit: WebUnit): string => webRecorded(WEB_CONTENT_DIR, unit.path);

    test('checkChildTier passes on the slot worker at claude-sonnet-5-5/high and on verify at claude-opus-5-5/medium', () => {
      const write = recOf(WEB_HAPPY, '02-write-1');
      const verify = recOf(WEB_HAPPY, '03-verify');
      expect(write.session.dispatches.length).toBe(1);
      expect(write.session.dispatches[0].skill).toBe(EXPECTED_SLOT);
      expect(write.expectedChild).toEqual(WEB_WRITER_PIN);
      expect(verify.session.dispatches.length).toBe(1);
      expect(verify.session.dispatches[0].skill).toBe('test-verify');
      expect(verify.expectedChild).toEqual(WEB_VERIFY_PIN);
      for (const rec of [write, verify]) expect(tierCheck(rec, rec.expectedChild), rec.dir).toEqual({ pass: true, failure: null });
    });

    test('the worker context and assistant text carry no retired name, path or word cap', () => {
      // Writer context is what the skill and its hooks put in front of the worker
      // (user entries: the slot prompt, injected context, tool results; hook
      // attachments) plus what it wrote (assistant entries). Other attachment kinds
      // are harness context (CLAUDE.md files, skill and tool listings, tool schemas).
      const inScope = (entry: WebEntry): boolean =>
        entry.type === 'user' || entry.type === 'assistant' || (entry.type === 'attachment' && (entry.attachment?.type ?? '').startsWith('hook_'));
      const text: string = writeEntries().filter(inScope).map((entry) => JSON.stringify(entry)).join('\n');
      expect(text).toContain('Website Writer Brief');
      // "40-80 words" is live custom-page.md status-page length guidance, not a
      // retired SEO word cap: the custom-page subroutine is injected whenever a
      // custom page is in the batch, so the literal reaches the transcript. It is
      // the only sanctioned word-count in the writer context; strip it before the
      // cap scan.
      const scanText: string = text.replace(/Write 40-80 words for the page/g, '');
      const leaks: string[] = webForbidden.flatMap(({ label, pattern }) => {
        const match = pattern.exec(scanText);
        return match ? [`"${label}" in the write-batch worker transcript: "${match[0]}"`] : [];
      });
      expect(leaks).toEqual([]);
    });

    test('the worker read exactly the declared business source_paths', () => {
      const businessTouches = writeEntries()
        .filter((entry) => entry.type === 'assistant' && Array.isArray(entry.message?.content))
        .flatMap((entry) => entry.message?.content as ToolUseBlock[])
        .filter((block) => block.type === 'tool_use' && toolTarget(block).includes(WEB_BUSINESS_PREFIX));
      expect(businessTouches.map((block) => block.name).filter((name) => name !== 'Read')).toEqual([]);
      const reads: string[] = [...new Set(businessTouches.map((block) => (block.input?.file_path ?? '').replace(/^<consumer>/, '')))].sort();
      const declared: string[] = [...new Set(batchItems().flatMap((item) => item.source_paths))].sort();
      // Voice, voc, then the happy units' record files: the core set every unit
      // carries plus sports-injury.md for the sports-injury unit.
      expect(declared).toEqual([
        WEB_VOICE,
        '/.spec/shared/business/business/info.md',
        '/.spec/shared/business/locations/summit/info.md',
        '/.spec/shared/business/services/sports-injury.md',
        '/.spec/shared/business/team/overview.md',
        WEB_VOC,
      ]);
      expect(reads).toEqual(declared);
    });

    test('every page carries frontmatter, spec-ordered section markers, METADATA, a full hero and only known link targets', () => {
      expectWebsitePages((rel) => webRecorded(WEB_CONTENT_DIR, rel));
    });

    test('proper-noun-core passes on the pages and flags a planted unsourced credentialed name', () => {
      const allowlist = buildProperNounAllowlist(WEB_BUSINESS_FIXTURE);
      // Proper-noun family only (plan criterion 6.5). Its spec index comes from
      // content-depth-core, which still requires the retired inputs.voice.vocabulary
      // (an N4 check), so an empty index scopes the pages by their unit folders.
      const specIndex: Parameters<typeof validateProperNounSources>[3] = new Map();
      const contentRoot: string = webRecorded(WEB_CONTENT_DIR);
      expect(allowlist.length).toBeGreaterThan(0);
      for (const unit of webManifest().units) {
        expect(validateProperNounSources(pageFile(unit), contentRoot, allowlist, specIndex), unit.unit_id).toEqual([]);
      }
      const plantedRoot: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'client-voice-spine-website-nouns-')));
      tmpRoots.push(plantedRoot);
      fs.cpSync(contentRoot, plantedRoot, { recursive: true });
      const home: WebUnit = webManifest().units.find((unit) => unit.route === '/') as WebUnit;
      const planted: string = path.join(plantedRoot, home.path);
      fs.writeFileSync(planted, fs.readFileSync(planted, 'utf8').replace('<!-- METADATA -->', 'Alan Reyes, MD reviews every plan.\n\n<!-- METADATA -->'));
      expect(validateProperNounSources(planted, plantedRoot, allowlist, specIndex).length).toBeGreaterThan(0);
    });

    test('the content-writing-verify checker replays clean on the recorded pages and specs', () => {
      const logDir: string = webRecorded('logs', 'testing', 'test-verify');
      const logName: string | undefined = fs.readdirSync(logDir).find((name) => name.endsWith('-hollow-brook-content-writing-verify.md'));
      expect(logName, 'verify log under ' + logDir).toBeDefined();
      const log: string = fs.readFileSync(path.join(logDir, logName as string), 'utf8');
      const verifyProject: TempProjectRoot = createTempProjectRoot('client-voice-spine-website-verify-');
      tmpRoots.push(verifyProject.root);
      fs.mkdirSync(path.dirname(path.join(verifyProject.root, WEB_WS_REL)), { recursive: true });
      fs.cpSync(path.join(websiteCaseDir('happy'), 'artifacts', 'workspaces', 'website'), path.join(verifyProject.root, WEB_WS_REL), { recursive: true, dereference: true });
      fs.symlinkSync(path.join(repoRoot, '.claude'), path.join(verifyProject.root, '.claude'));
      const manifestPath: string = path.join(verifyProject.root, WEB_WS_REL, WEB_CONTENT_DIR, 'manifest.yaml');
      const origCwd: string = process.cwd();
      process.chdir(verifyProject.root);
      try {
        const findings: WritingPageFinding[] = checkWritingPages({
          contentRoot: path.join(verifyProject.root, WEB_WS_REL, WEB_CONTENT_DIR),
          manifestPath,
          properNounEvidencePath: WEB_BUSINESS_FIXTURE,
        });
        expect(findings).toEqual([]);
      } finally {
        process.chdir(origCwd);
      }
      expect(recOf(WEB_HAPPY, '03-verify')).toBeDefined();
    });
  });

  // writers-write-the-spec-sections criteria 2-3: one real capture-website.ts --case spec-sections
  // run (prep, write-batch slot, content-writing-verify in one scratch consumer), replayed here.
  // The service wireframe has 18 sections opening on hero-centered; the privacy wireframe opens on
  // hero-minimal. The real check-writing-pages.ts checks every page against its recorded spec.
  describe('website lane (replayed spec-sections run: 18-section service and hero-minimal legal)', () => {
    const SPEC_SECTIONS: string = websiteCaseDir('spec-sections');
    const SPEC_WS: string = path.join(SPEC_SECTIONS, 'artifacts', 'workspaces', 'website');
    const SPEC_WIREFRAMES: string = path.join(websiteRoot, 'inputs', 'spec-sections', 'wireframes');
    const specRecorded = (...rel: string[]): string => {
      const file: string = path.join(SPEC_WS, ...rel);
      expect(fs.existsSync(file), 'missing spec-sections recording file: ' + path.relative(repoRoot, file)).toBe(true);
      return file;
    };
    const specUnits = (): WebUnit[] => loadYamlFile<WebManifest>(specRecorded(WEB_CONTENT_DIR, 'manifest.yaml')).units;
    const unitAt = (route: string): WebUnit => {
      const unit: WebUnit | undefined = specUnits().find((entry) => entry.route === route);
      expect(unit, 'spec-sections manifest unit for ' + route).toBeDefined();
      return unit as WebUnit;
    };
    const recordedSpec = (unit: WebUnit): WebSpec => loadYamlFile<WebSpec>(specRecorded(path.relative('/' + WEB_WS_REL, unit.spec_path)));

    test('meta.json records the real capture-website.ts --case spec-sections run: prep, one write slot, verify', () => {
      const file: string = path.join(SPEC_SECTIONS, 'meta.json');
      expect(fs.existsSync(file), 'missing spec-sections recording: ' + path.relative(repoRoot, file)).toBe(true);
      const meta = readJson<{ case: string; capture_command: string; source_revision: string; sessions: { label: string }[] }>(file);
      expect(meta.case).toBe('spec-sections');
      expect(meta.capture_command).toBe('bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case spec-sections');
      expect(meta.source_revision).toMatch(/^[0-9a-f]{40}$/);
      expect(meta.sessions.map((session) => session.label)).toEqual(['prep', 'write-1', 'verify']);
    });

    test('prep carried the wireframe section lists: 18 sections from hero-centered on the service, hero-minimal first on privacy', () => {
      const wireframes = readWireframes(SPEC_WIREFRAMES);
      const service: WebSpec = recordedSpec(unitAt('/services/sports-injury/'));
      const privacy: WebSpec = recordedSpec(unitAt('/privacy/'));
      expect(service.inputs.sections).toEqual(joinRoute(wireframes, '/services/sports-injury/').sections);
      expect(service.inputs.sections.length).toBe(18);
      expect(service.inputs.sections[0]).toBe('hero-centered');
      expect(privacy.inputs.sections).toEqual(joinRoute(wireframes, '/privacy/').sections);
      expect(privacy.inputs.sections[0]).toBe('hero-minimal');
    });

    test('every page carries its spec sections in order and the real check-writing-pages.ts returns no findings', () => {
      const project: TempProjectRoot = createTempProjectRoot('client-voice-spine-spec-sections-');
      tmpRoots.push(project.root);
      fs.mkdirSync(path.dirname(path.join(project.root, WEB_WS_REL)), { recursive: true });
      fs.cpSync(SPEC_WS, path.join(project.root, WEB_WS_REL), { recursive: true, dereference: true });
      fs.symlinkSync(path.join(repoRoot, '.claude'), path.join(project.root, '.claude'));
      for (const unit of specUnits()) {
        const page: string = fs.readFileSync(specRecorded(WEB_CONTENT_DIR, unit.path), 'utf8');
        const markers: string[] = [...page.matchAll(/^<!-- section: ([\w-]+) -->$/gm)].map((m) => m[1]);
        expect(markers, unit.unit_id + ' section markers').toEqual(recordedSpec(unit).inputs.sections);
      }
      const origCwd: string = process.cwd();
      process.chdir(project.root);
      try {
        const findings: WritingPageFinding[] = checkWritingPages({
          contentRoot: path.join(project.root, WEB_WS_REL, WEB_CONTENT_DIR),
          manifestPath: path.join(project.root, WEB_WS_REL, WEB_CONTENT_DIR, 'manifest.yaml'),
          properNounEvidencePath: WEB_BUSINESS_FIXTURE,
        });
        expect(findings).toEqual([]);
      } finally {
        process.chdir(origCwd);
      }
    });
  });

  // writers-write-full-unique-pages criteria 1-3 and 8: one real capture-website.ts --case unique-pages run
  // (prep, write-batch slots, content-writing-verify in one scratch consumer), replayed here. The written
  // pages are read by the reviewing seat; these tests check only that the run wrote what the criteria read:
  // an 18-section service page and two town pages marked with sibling_place, each with its own area rows.
  describe('website lane (replayed unique-pages run: 18-section service page and two town pages)', () => {
    type UniqueSpec = WebSpec & {
      route: string;
      inputs: WebSpec['inputs'] & {
        sibling_place?: { parent_route: string };
        area_facts?: { place: string }[];
        internal_links: { to_route: string; section?: string }[];
      };
    };
    const UNIQUE: string = websiteCaseDir('unique-pages');
    const UNIQUE_WS: string = path.join(UNIQUE, 'artifacts', 'workspaces', 'website');
    const UNIQUE_INPUTS: string = path.join(websiteRoot, 'inputs', 'unique-pages');
    const SERVICE_ROUTE = '/bed-bugs/';
    const TOWNS: Record<string, string> = { '/bed-bugs/new-providence-nj/': 'New Providence', '/bed-bugs/chatham-nj/': 'Chatham' };
    const uniqueRecorded = (...rel: string[]): string => {
      const file: string = path.join(UNIQUE_WS, ...rel);
      expect(fs.existsSync(file), 'missing unique-pages recording file: ' + path.relative(repoRoot, file)).toBe(true);
      return file;
    };
    const uniqueUnits = (): WebUnit[] => loadYamlFile<WebManifest>(uniqueRecorded(WEB_CONTENT_DIR, 'manifest.yaml')).units;
    const uniqueSpec = (route: string): UniqueSpec => {
      const unit: WebUnit | undefined = uniqueUnits().find((entry) => entry.route === route);
      expect(unit, 'unique-pages manifest unit for ' + route).toBeDefined();
      return loadYamlFile<UniqueSpec>(uniqueRecorded(path.relative('/' + WEB_WS_REL, (unit as WebUnit).spec_path)));
    };

    test('meta.json records the real capture-website.ts --case unique-pages run: prep, write slots, verify', () => {
      const file: string = path.join(UNIQUE, 'meta.json');
      expect(fs.existsSync(file), 'missing unique-pages recording: ' + path.relative(repoRoot, file)).toBe(true);
      const meta = readJson<{ case: string; capture_command: string; source_revision: string; sessions: { label: string }[] }>(file);
      expect(meta.case).toBe('unique-pages');
      expect(meta.capture_command).toBe('bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case unique-pages');
      expect(meta.source_revision).toMatch(/^[0-9a-f]{40}$/);
      const labels: string[] = meta.sessions.map((session) => session.label);
      expect([labels[0], labels.at(-1)]).toEqual(['prep', 'verify']);
      expect(labels.slice(1, -1).length).toBeGreaterThan(0);
      for (const label of labels.slice(1, -1)) expect(label).toMatch(/^write-\d+$/);
    });

    test('prep carried 18 sections to the service page and marked only the two town pages, each with its own area rows', () => {
      const service: UniqueSpec = uniqueSpec(SERVICE_ROUTE);
      expect(service.inputs.sections).toEqual(joinRoute(readWireframes(path.join(UNIQUE_INPUTS, 'wireframes')), SERVICE_ROUTE).sections);
      expect(service.inputs.sections.length).toBe(18);
      for (const route of ['/', SERVICE_ROUTE]) expect(Object.keys(uniqueSpec(route).inputs), route).not.toContain('sibling_place');
      for (const [route, place] of Object.entries(TOWNS)) {
        const town: UniqueSpec = uniqueSpec(route);
        expect(town.inputs.sibling_place, route).toEqual({ parent_route: SERVICE_ROUTE });
        expect(town.inputs.internal_links.filter((link) => link.section === undefined && link.to_route === SERVICE_ROUTE), route).toHaveLength(1);
        const places: string[] = (town.inputs.area_facts ?? []).map((row) => row.place);
        expect(places.length, route + ' area rows').toBeGreaterThan(0);
        expect([...new Set(places)], route).toEqual([place]);
      }
    });

    test('every page carries its spec sections in order and the real check-writing-pages.ts returns no findings', () => {
      const project: TempProjectRoot = createTempProjectRoot('client-voice-spine-unique-pages-');
      tmpRoots.push(project.root);
      fs.mkdirSync(path.dirname(path.join(project.root, WEB_WS_REL)), { recursive: true });
      fs.cpSync(UNIQUE_WS, path.join(project.root, WEB_WS_REL), { recursive: true, dereference: true });
      fs.symlinkSync(path.join(repoRoot, '.claude'), path.join(project.root, '.claude'));
      for (const unit of uniqueUnits()) {
        const page: string = fs.readFileSync(uniqueRecorded(WEB_CONTENT_DIR, unit.path), 'utf8');
        const markers: string[] = [...page.matchAll(/^<!-- section: ([\w-]+) -->$/gm)].map((m) => m[1]);
        expect(markers, unit.unit_id + ' section markers').toEqual(uniqueSpec(unit.route).inputs.sections);
      }
      const origCwd: string = process.cwd();
      process.chdir(project.root);
      try {
        const findings: WritingPageFinding[] = checkWritingPages({
          contentRoot: path.join(project.root, WEB_WS_REL, WEB_CONTENT_DIR),
          manifestPath: path.join(project.root, WEB_WS_REL, WEB_CONTENT_DIR, 'manifest.yaml'),
          properNounEvidencePath: path.join(UNIQUE_INPUTS, 'business'),
        });
        expect(findings).toEqual([]);
      } finally {
        process.chdir(origCwd);
      }
    });
  });

  describe('satellite lane (recorded claude-sonnet-5-5/high run on the Summit seed)', () => {
    // One real makeRepo+prepare-briefs run feeds (a), (b) and (e): each briefs
    // snapshot is taken before (e) writes bodies/evidence/pages around it.
    const prepared = memoized(() => {
      const root: string = makeRepo();
      prepare(root);
      return { root, briefs: preparedBriefs(root) };
    });
    const recordedDispatchDirs = memoized(dispatchDirs);
    const dispatchTranscripts = memoized((): Map<string, TranscriptEntry[]> =>
      new Map(recordedDispatchDirs().map((dir): [string, TranscriptEntry[]] => {
        const file: string = recorded(dir, 'transcript.jsonl');
        return [dir, readTranscript(file)];
      })));
    const dispatchText = memoized((): { file: string; text: string }[] => [
      ...recordedDispatchDirs().map((dir) => recorded(dir, 'transcript.jsonl')),
      ...recordedNames('handoffs', 'round-1').map((name) => recorded('handoffs', 'round-1', name)),
    ].map((file) => ({ file, text: fs.readFileSync(file, 'utf8') })));

    // form-topic-silence criterion 5: the recorded contact brief predates
    // the contact_form_fact removal, so fresh briefs compare equal with
    // only that key omitted; every other recorded key must still match.
    test('(a) real prepare-briefs on the seed reproduces the recorded briefs', () => {
      const { root, briefs: fresh } = prepared();
      const expected: Map<string, Brief> = recordedBriefs();
      expect([...fresh.keys()]).toEqual([...expected.keys()]);
      for (const [name, text] of fresh) {
        const recorded = { ...(expected.get(name) as Brief) } as Record<string, unknown>;
        expect('contact_form_fact' in recorded, name + ': fresh brief carries no retired key').toBe(name === 'contact.json');
        delete recorded.contact_form_fact;
        // brief-direction-kinds criterion 1: the recorded contact brief
        // predates the direction removal; every other recorded key still matches.
        if (recorded.page_kind === 'contact') delete recorded.direction;
        const produced = JSON.parse(rewriteConsumerPaths(text, root)) as Record<string, unknown>;
        // satellite-body-routes criterion 5: the recording predates the
        // required routes list on every brief; the recording's provenance
        // stays and presence is proven by the leaf's own tests.
        delete produced.routes;
        expect(produced, name).toEqual(recorded);
      }
    });

    test('(b) no brief carries a ban list and every brief carries ed-07', () => {
      const briefs: Brief[] = [
        ...[...prepared().briefs.values()].map((text) => JSON.parse(text) as Brief),
        ...recordedBriefs().values(),
      ];
      expect(briefs.length).toBeGreaterThan(0);
      for (const brief of briefs) {
        expect(JSON.stringify(brief).includes(FORBIDDEN_WRITER_TEXT[0]), brief.slug + ' ban key').toBe(false);
        expect(brief.editorial_identity, brief.slug + ' editorial_identity').toEqual(ed07);
      }
    });

    test('(c) recorded child transcript and handoffs carry no ban list or reroll text', () => {
      for (const { file, text } of dispatchText()) {
        for (const forbidden of FORBIDDEN_WRITER_TEXT) {
          expect(text.includes(forbidden), path.relative(repoRoot, file) + ' contains ' + forbidden).toBe(false);
        }
      }
    });

    test('(d) recorded child ran claude-sonnet-5-5 at high effort (checkChildTier)', () => {
      const meta: RecordingMeta = readJson<RecordingMeta>(recorded('meta.json'));
      expect(meta.launch.slot).toBe(EXPECTED_SLOT);
      expect(meta.child).toEqual(EXPECTED_TIER);
      expect(meta.tier_checks.length).toBe(recordedDispatchDirs().length);
      for (const dir of recordedDispatchDirs()) {
        const stored: StoredSession = readJson<StoredSession>(recorded(dir, 'session.json'));
        expect(stored.dispatch.skill, dir + ' dispatched skill').toBe(EXPECTED_SLOT);
        const transcriptPath: string = recorded(dir, 'transcript.jsonl');
        const verdict = checkChildTier(
          { ...stored.dispatch, child_transcript_path: transcriptPath },
          { path: transcriptPath, entries: dispatchTranscripts().get(dir) as TranscriptEntry[] },
          EXPECTED_TIER,
        );
        expect(verdict, dir + ' tier check').toEqual({ pass: true, failure: null });
      }
    });

    // topic-facts-writing criterion 4: the recording was re-recorded once on
    // committed final model-facing inputs under the leaf's grant, with the
    // writer session's cost kept in meta.
    test('(d2) meta names the leaf grant, the source revision and the writer session total_cost_usd', () => {
      const meta: RecordingMeta = readJson<RecordingMeta>(recorded('meta.json'));
      expect(meta.grant).toBe('2026-10-23 operator grant, satellite-topic-facts topic-facts-writing');
      expect(meta.total_cost_usd).toBeGreaterThan(0);
      expect(meta.source_revision).toMatch(/^[0-9a-f]{40}$/);
      // No git-object check: a check.fix rebase rewrites the branch, so a
      // revision recorded on a pre-rebase head is unreferenced and resolvable
      // only in the local object database — it fails in a fresh clone (F4).
      // The 40-hex format plus the grant and cost fields carry the
      // provenance this test can honestly keep.
      expect(meta.session_ids.length).toBeGreaterThan(0);
    });

    // writer-page-headings criterion 4: each unit's injected page-kind
    // subroutine matches its page kind (batch.units maps unit_type to
    // targeted/page-kind-<type>); no recorded body carries a second h1; the
    // home body's opening and closing parts carry no heading.
    test('(f) injected page-kind subroutines match unit types and recorded bodies carry no h1', () => {
      const handoffName: string = recordedNames('handoffs', 'round-1').find((name) => name.endsWith('.json')) as string;
      const handoffs: { work: { items: { unit_type: string }[] } } = readJson<{ work: { items: { unit_type: string }[] } }>(recorded('handoffs', 'round-1', handoffName));
      const types: string[] = [...new Set(handoffs.work.items.map((item) => item.unit_type))].sort();
      const transcriptText: string = [...dispatchTranscripts().keys()]
        .map((dir) => fs.readFileSync(recorded(dir, 'transcript.jsonl'), 'utf8'))
        .join('\n');
      for (const unitType of types) {
        expect(transcriptText, 'unit_type ' + unitType).toContain('## Subroutine: targeted/page-kind-' + unitType);
      }
      // captured() reads the untouched writer bytes: both the adapted and
      // the original bodies satisfy these invariants, but the assertions are
      // about what the model produced.
      for (const name of recordedNames('bodies')) {
        const body: string = fs.readFileSync(captured('bodies', name), 'utf8');
        expect(findBodyH1s(body), name).toEqual([]);
      }
      const homeLines: string[] = fs.readFileSync(captured('bodies', 'home.body.md'), 'utf8').split('\n');
      const nonEmpty: string[] = homeLines.filter((line) => line.trim() !== '');
      expect(nonEmpty[0], 'home opening part carries no heading').not.toMatch(/^#{1,6} /);
      expect(nonEmpty[nonEmpty.length - 1], 'home closing part carries no heading').not.toMatch(/^#{1,6} /);
    });

    // writer-part-lists: with the part-label mirror deleted, the untouched
    // 2026-10-23 writer output assembles at exit 0 — reader-facing headings
    // like "## Who writes it" are no longer refused. The green replay, not a
    // refusal, is what the captured bytes prove now.
    test('(e-untouched) the untouched capture assembles at real assembly', () => {
      const root: string = prepared().root;
      const dir: string = contentDir(root);
      const place = (from: string[], to: string): void => {
        writeText(path.join(dir, to), fs.readFileSync(captured(...from), 'utf8').split(CONSUMER_PLACEHOLDER).join(root));
      };
      place(['chrome.json'], 'chrome.json');
      const briefs: Map<string, string> = prepared().briefs;
      const assembled: string[] = [];
      for (const briefName of briefs.keys()) {
        const slug: string = briefName.slice(0, -'.json'.length);
        place(['bodies', slug + '.body.md'], path.join('bodies', slug + '.body.md'));
        place(['evidence', slug + '.json'], path.join('evidence', slug + '.json'));
        const result: RunResult = runScript(root, ASSEMBLE_SCRIPT, [path.join(dir, 'briefs', briefName), path.join(dir, 'bodies', slug + '.body.md')]);
        expectOk(result, 'untouched assemble-page ' + slug);
        expect(result.stdout, 'untouched assemble-page ' + slug).toContain('ASSEMBLY_OK');
        assembled.push(slug);
      }
      expect(assembled.sort(), 'captured slugs assemble').toEqual(['about', 'contact', 'home', 'walking-back-after-a-knee-injury']);
    });

    // Compatibility example, explicitly separate from the captured output
    // (check.fix review-B F2): the adapted bodies/evidence/briefs differ
    // from the untouched capture only by the transforms declared in
    // recording/meta.json post_capture and replayed byte-for-byte in
    // client-voice-spine-adaptations.test.ts. They are hand-patched, not
    // re-recorded; their green run exercises the positive pipeline shape.
    test('(e-compat) the post-capture compatibility copies assemble, finalize and verify with links and allowlist intact', () => {
      const root: string = prepared().root;
      const dir: string = contentDir(root);
      const place = (from: string[], to: string): void => {
        writeText(path.join(dir, to), fs.readFileSync(recorded(...from), 'utf8').split(CONSUMER_PLACEHOLDER).join(root));
      };
      place(['chrome.json'], 'chrome.json');
      injectNavRoutes(dir);
      const briefs: Map<string, string> = prepared().briefs;
      for (const briefName of briefs.keys()) {
        const slug: string = briefName.slice(0, -'.json'.length);
        place(['bodies', slug + '.body.md'], path.join('bodies', slug + '.body.md'));
        place(['evidence', slug + '.json'], path.join('evidence', slug + '.json'));
        const result: RunResult = runScript(root, ASSEMBLE_SCRIPT, [path.join(dir, 'briefs', briefName), path.join(dir, 'bodies', slug + '.body.md')]);
        expectOk(result, 'assemble-page ' + slug);
        expect(result.stdout, 'assemble-page ' + slug).toContain('ASSEMBLY_OK');
      }
      expectOk(runScript(root, FINALIZE_SCRIPT, [NETWORK_ID]), 'finalize-network');

      sealSkippedReview({ networkRoot: path.join(root, 'seo', 'satellite-network', NETWORK_ID), label: 'spine-stage4-compat-verify', cwd: root });
      const gateHandoff: string = path.join(root, '.spec', 'workspaces', 'seo', 'orchestrator', 'handoffs', 'content-verify-gate-1.json');
      writeText(gateHandoff, fs.readFileSync(recorded('verify', 'gate-handoff.json'), 'utf8').split(CONSUMER_PLACEHOLDER).join(root));
      expectVerified(root, gateHandoff);
      const repairs: { repairs: unknown[] } = readJson<{ repairs: unknown[] }>(
        path.join(root, 'seo', 'satellite-network', NETWORK_ID, '08-review', 'repairs.json'),
      );
      expect(repairs.repairs, 'verify repairs').toEqual([]);

      for (const [briefName, text] of briefs) {
        const brief: Brief = JSON.parse(text) as Brief;
        const page: string = fs.readFileSync(path.join(dir, 'pages', brief.slug + '.md'), 'utf8');
        if (brief.client_link !== undefined) {
          expect(page, brief.slug + ' client link').toContain('](' + brief.client_link.url + ')');
          expect(brief.proper_noun_allowlist, brief.slug + ' allowlist').toContain(brief.client_link.anchor_text);
        }
        for (const dilutor of brief.dilutors) {
          expect(page, briefName + ' dilutor link').toContain('](' + dilutor.url + ')');
        }
      }
    });

    // topic-facts-writing criteria 1/3/4: the seed's topic-facts.json supplies
    // the topic article; its records land verbatim in the fresh brief, the
    // publishers ride the allowlist, and the recorded evidence binds passages
    // that the published page prints.
    test('(g) the seed topic facts reach the topic brief, its evidence bindings and the published page', () => {
      const { root, briefs } = prepared();
      const factsPath: string = path.join(SEED_ROOT, 'artifact', '00-network', 'topic-facts.json');
      expect(fs.existsSync(factsPath), 'seed missing artifact/00-network/topic-facts.json').toBe(true);
      const factsFile = readJson<{ pages: { site_id: string; slug: string; facts: { id: string; publisher: string }[] }[] }>(factsPath);
      expect(factsFile.pages.length, 'seed facts cover no topic pages').toBeGreaterThan(0);
      const factsByKey = new Map(factsFile.pages.map((page) => [page.site_id + '/' + page.slug, page.facts]));

      const article = factsFile.pages[0];
      const articleFacts = article.facts;
      const seen = new Set<string>();
      for (const [briefName, text] of briefs) {
        const brief = JSON.parse(text) as Brief & { topic_facts?: { id: string; publisher: string }[] };
        const facts = factsByKey.get(SITE_ID + '/' + brief.slug);
        if (facts === undefined) {
          expect('topic_facts' in brief, brief.slug + ' is not a facts page').toBe(false);
        } else {
          expect(brief.topic_facts, brief.slug + ' topic_facts').toEqual(facts);
          for (const fact of facts) {
            expect(brief.proper_noun_allowlist, brief.slug + ' publisher ' + fact.publisher).toContain(fact.publisher);
          }
          seen.add(brief.slug);
        }
      }
      expect(seen.has(article.slug), 'the prepared run saw no brief for ' + article.slug).toBe(true);

      const slug: string = article.slug;
      // captured(): this slug's evidence and page were never adapted, so
      // this is the writer's own output either way.
      const evidence = readJson<{ topic_bindings?: { fact_id: string; passage: string }[] }>(captured('evidence', slug + '.json'));
      expect(Array.isArray(evidence.topic_bindings), slug + ' evidence topic_bindings').toBe(true);
      expect((evidence.topic_bindings as unknown[]).length, slug + ' bound no fact').toBeGreaterThan(0);
      const factIds = new Set(articleFacts.map((fact) => fact.id));
      const published: string = fs.readFileSync(captured('pages', slug + '.md'), 'utf8');
      for (const binding of evidence.topic_bindings ?? []) {
        expect(factIds.has(binding.fact_id), slug + ' bound fact ' + binding.fact_id).toBe(true);
        expect(published, slug + ' passage ' + JSON.stringify(binding.passage)).toContain(binding.passage);
      }
      const boundFact = articleFacts.find((fact) => fact.id === (evidence.topic_bindings ?? [])[0]?.fact_id);
      expect(boundFact).toBeDefined();
      expect(published, slug + ' names the bound fact publisher').toContain(boundFact?.publisher ?? 'unreachable');
    });
  });
});

// ---------------------------------------------------------------------------
// Stage 5 review (copy-review-step): replays fixtures/client-voice-spine/review/<lane>/
// written by scripts/capture-review.ts --case record. A missing recording file
// fails the test; nothing skips.
// ---------------------------------------------------------------------------

const REVIEW_LANES: readonly ReviewLane[] = ['website', 'landing', 'pitch', 'satellite'];
const REVIEW_SKILL = 'write-review-copy';
const CHECK_REVIEW_EDIT: string = path.join(repoRoot, SKILLS, 'write-review-copy/scripts/check-review-edit.ts');

interface ReviewMeta { pin: Pin }

function reviewRecorded(lane: ReviewLane, ...rel: string[]): string {
  const file: string = path.join(REVIEW_RECORDING_ROOT, lane, ...rel);
  if (!fs.existsSync(file)) {
    throw new Error('recording missing ' + path.relative(repoRoot, file) + ' (blocking: run scripts/capture-review.ts --case record)');
  }
  return file;
}

function reviewSession(lane: ReviewLane, dirName: string): ReturnType<typeof sessionAt> {
  for (const name of ['session.json', 'transcript-child.jsonl', 'return.txt']) reviewRecorded(lane, dirName, name);
  reviewRecorded(lane, 'meta.json');
  return recOf(reviewRecorded(lane), dirName);
}

const reviewTree = (lane: ReviewLane, side: 'before' | 'after'): Record<string, string> => readTree(reviewRecorded(lane, side));
const reviewTarget = (lane: ReviewLane, side: 'before' | 'after'): string =>
  lane === 'pitch' ? reviewRecorded(lane, side, 'pitch-copy.json') : reviewRecorded(lane, side);
const failedPlants = (results: { plant: ReviewPlant; ok: boolean }[]): string[] =>
  results.filter((result) => !result.ok).map((result) => result.plant.kind + ' ' + result.plant.file + ': ' + JSON.stringify(result.plant.expect));
const isApprovedPlant = (plant: ReviewPlant): boolean => plant.expect.kind === 'approved_unchanged';

function expectRecordedVerify(lane: 'website' | 'landing', verdict: RegExp, reply: RegExp): void {
  const rec = reviewSession(lane, '02-verify');
  expect(rec.session.dispatches.length).toBe(1);
  expect(rec.session.dispatches[0].skill).toBe('test-verify');
  expect(tierCheck(rec, rec.expectedChild), rec.dir).toEqual({ pass: true, failure: null });
  expect(fs.readFileSync(reviewRecorded(lane, 'verify-log.md'), 'utf8')).toMatch(verdict);
  expect(rec.returnText.trimStart()).toMatch(reply);
}

// reviewRecorded, but resolving each adapted file to its untouched bytes
// under original/ where one exists (meta.json post_capture).
function reviewCaptured(lane: ReviewLane, ...rel: string[]): string {
  const untouched: string = path.join(REVIEW_RECORDING_ROOT, lane, 'original', ...rel);
  return fs.existsSync(untouched) ? untouched : reviewRecorded(lane, ...rel);
}

function reviewContent(lane: ReviewLane, side: 'before' | 'after', rel: string): string {
  return reviewCaptured(lane, side, SITE_ID, '04-content', rel);
}

// The recorded post-review network: reviewed chrome, bodies and evidence placed
// on the real prepared briefs. writer-part-lists deleted the part-label
// refusal, so the untouched 2026-10-23 reviewer output now assembles,
// finalizes and verifies like the adapted copies — the green replay is what
// the captured bytes prove now. The adapted copies still run as an
// explicitly labeled compatibility example of the positive path.
function expectSatelliteVerifies(): void {
  for (const label of ['untouched', 'compat'] as const) {
    const root: string = makeRepo();
    prepare(root);
    const dir: string = contentDir(root);
    const place = (rel: string): void => {
      writeText(path.join(dir, rel), fs.readFileSync(
        label === 'untouched'
          ? reviewContent('satellite', 'after', rel)
          : reviewRecorded('satellite', 'after', SITE_ID, '04-content', rel),
        'utf8',
      ).split(CONSUMER_TOKEN).join(root));
    };
    place('chrome.json');
    injectNavRoutes(dir);
    for (const briefName of preparedBriefs(root).keys()) {
      const slug: string = briefName.slice(0, -'.json'.length);
      place(path.join('bodies', slug + '.body.md'));
      place(path.join('evidence', slug + '.json'));
      const result: RunResult = runScript(root, ASSEMBLE_SCRIPT, [path.join(dir, 'briefs', briefName), path.join(dir, 'bodies', slug + '.body.md')]);
      expectOk(result, label + ' assemble-page ' + slug);
    }
    expectOk(runScript(root, FINALIZE_SCRIPT, [NETWORK_ID]), 'finalize-network');
    sealSkippedReview({ networkRoot: path.join(root, 'seo', 'satellite-network', NETWORK_ID), label: 'spine-review-lane-verify', cwd: root });
    const gateHandoff: string = path.join(root, '.spec', 'workspaces', 'seo', 'orchestrator', 'handoffs', 'content-verify-gate-1.json');
    writeText(gateHandoff, fs.readFileSync(recorded('verify', 'gate-handoff.json'), 'utf8').split(CONSUMER_PLACEHOLDER).join(root));
    expectVerified(root, gateHandoff);
  }
}

const LANE_CHECKS: Readonly<Record<ReviewLane, { label: string; run: () => void }>> = {
  website: {
    label: 'the stage-4 structural checker passes on the reviewed pages and the recorded content-writing-verify reports PASS at its tier',
    run: () => {
      expectWebsitePages((rel) => reviewRecorded('website', 'after', rel));
      expectRecordedVerify('website', /^## Final Verdict\s+PASS\b/m, /^PASS\b/);
    },
  },
  landing: {
    // check-writing-pages.ts owns only the manifest shape; landing coverage
    // belongs to the landing-copy-verify leaf, so the recorded verify HALTs.
    label: 'the recorded copy-verify HALTs on the landing shape gap at its tier',
    run: () => expectRecordedVerify('landing', /HALT: check-writing-pages\.ts exit 2/, /^HALT\b/),
  },
  pitch: {
    label: 'the real check-review-edit.ts pitch check passes against the recorded before.json',
    run: () => {
      const result: RunResult = runScript(repoRoot, CHECK_REVIEW_EDIT, ['check', 'pitch', reviewTarget('pitch', 'after'), reviewRecorded('pitch', 'before.json')]);
      expectOk(result, 'check-review-edit check pitch');
    },
  },
  satellite: {
    // Untouched reviewer output assembles, finalizes and verifies at real
    // assembly now that the part-label mirror is gone; the adapted copies
    // verify as a compatibility example.
    label: 'the untouched post-review network assembles and verifies at exit 0 and the compatibility copies verify at exit 0',
    run: expectSatelliteVerifies,
  },
};

describe('stage 5: review', () => {
  test('review/website meta records the real capture invocation, with --lanes website', () => {
    const meta = readJson<{ capture_command: string }>(reviewRecorded('website', 'meta.json'));
    expect(meta.capture_command).toBe('bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes website');
  });

  for (const lane of REVIEW_LANES) {
    describe(lane + ' lane (recorded write-review-copy run on planted stage-4 copy)', () => {
      const plants: LanePlants = REVIEW_PLANTS[lane];
      // One parse per recorded artifact feeds all sibling assertions in the lane.
      const beforeTree = memoized(() => reviewTree(lane, 'before'));
      const afterTree = memoized(() => reviewTree(lane, 'after'));
      const afterResults = memoized(() => plantResults(plants, afterTree()));
      const reviewLog = memoized(() => fs.readFileSync(reviewRecorded(lane, 'log.md'), 'utf8'));
      const reviewRec = memoized(() => reviewSession(lane, '01-review'));
      const reviewMeta = memoized(() => readJson<ReviewMeta>(reviewRecorded(lane, 'meta.json')));

      test('(a) before/ is REVIEW_PLANTS applied to the stage-4 output', () => {
        const before: Record<string, string> = beforeTree();
        const planted: Record<string, string> = applyReviewPlants(plants, stage4Files(lane));
        for (const [rel, text] of Object.entries(planted)) expect(before[rel], rel).toBe(text);
      });

      test('(b) the review child ran at the meta.json pin it was recorded at', () => {
        const meta: ReviewMeta = reviewMeta();
        const rec = reviewRec();
        expect(rec.expectedChild).toEqual(meta.pin);
        expect(rec.session.dispatches.length).toBe(1);
        expect(rec.session.dispatches[0].skill).toBe(REVIEW_SKILL);
        expect(tierCheck(rec, meta.pin), rec.dir).toEqual({ pass: true, failure: null });
      });

      test('(c) compareLane finds no invariant change between before/ and after/', () => {
        if (lane !== 'website') {
          expect(compareLane(recordLane(lane, reviewTarget(lane, 'before')), recordLane(lane, reviewTarget(lane, 'after')))).toEqual([]);
          return;
        }
        // review-edit-guards criterion 4: the website before record comes from
        // the real `record` over a temp project built from the recording's own
        // trees (specs under happy/artifacts, business fixture), never the
        // committed before.json and never a hand-typed hash.
        const project: TempProjectRoot = createTempProjectRoot('client-voice-spine-review-website-');
        tmpRoots.push(project.root);
        try {
          const root: string = project.root;
          Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root });
          fs.cpSync(path.join(websiteRoot, 'happy', 'artifacts', 'workspaces', 'website'), path.join(root, '.spec', 'workspaces', 'website'), { recursive: true });
          fs.cpSync(WEB_BUSINESS_FIXTURE, path.join(root, '.spec', 'shared', 'business'), { recursive: true });
          const sides = { before: path.join(root, '.temp', 'review-before'), after: path.join(root, '.temp', 'review-after') };
          for (const side of ['before', 'after'] as const) {
            fs.mkdirSync(sides[side], { recursive: true });
            fs.cpSync(reviewRecorded('website', side), sides[side], { recursive: true });
          }
          const records = { before: path.join(root, '.temp', 'website-before.json'), after: path.join(root, '.temp', 'website-after.json') };
          for (const side of ['before', 'after'] as const) {
            expectOk(runScript(root, CHECK_REVIEW_EDIT, ['record', 'website', sides[side], records[side]]), 'check-review-edit record ' + side);
          }
          const before: LaneRecord = JSON.parse(fs.readFileSync(records.before, 'utf8')) as LaneRecord;
          const after: LaneRecord = JSON.parse(fs.readFileSync(records.after, 'utf8')) as LaneRecord;
          expect(compareLane(before, after)).toEqual([]);
        } finally {
          project.cleanup();
        }
      });

      test('(d) every planted defect is gone and every brief miss is present in after/', () => {
        const edited = afterResults().filter((result) => !isApprovedPlant(result.plant));
        expect(edited.length).toBeGreaterThan(0);
        expect(failedPlants(edited)).toEqual([]);
      });

      test('(e) each plant has a complete ## Edits row naming its page', () => {
        expect(failedPlants(editsLogged(plants, reviewLog()))).toEqual([]);
      });

      test('(f) approved text stays byte-present and is flagged in the log and the reply', () => {
        const approved = afterResults().filter((result) => isApprovedPlant(result.plant));
        expect(failedPlants(approved)).toEqual([]);
        expect(failedPlants(approvedFlagged(plants, reviewLog(), reviewRec().returnText))).toEqual([]);
      });

      test('(g) the acceptable file is unchanged', () => {
        expect(acceptableUnchanged(plants, beforeTree(), afterTree()), plants.acceptable_file).toBe(true);
      });

      test('(h) ' + LANE_CHECKS[lane].label, () => {
        LANE_CHECKS[lane].run();
      }, { timeout: 120000 });

      // topic-facts-writing criterion 4: the reviewed satellite copy keeps its
      // topic_bindings resolving against the facts the brief supplied; the
      // review updates the bindings as it fixes the planted overstatement.
      if (lane === 'satellite') {
        test('(i) recorded topic_bindings still resolve against the supplied facts', () => {
          const factsFile = readJson<{ pages: { site_id: string; slug: string; facts: { id: string }[] }[] }>(
            reviewRecorded('satellite', 'after', '00-network', 'topic-facts.json'),
          );
          const factIds = new Set(factsFile.pages.flatMap((page) => page.facts.map((fact) => fact.id)));
          const after: Record<string, string> = afterTree();
          for (const page of factsFile.pages) {
            const evidencePath = page.site_id + '/04-content/evidence/' + page.slug + '.json';
            const bodyPath = page.site_id + '/04-content/bodies/' + page.slug + '.body.md';
            expect(evidencePath in after, evidencePath + ' in the after tree').toBe(true);
            const evidence = JSON.parse(after[evidencePath]) as { topic_bindings?: { fact_id: string; passage: string }[] };
            expect(Array.isArray(evidence.topic_bindings), evidencePath + ' topic_bindings').toBe(true);
            for (const binding of evidence.topic_bindings ?? []) {
              expect(factIds.has(binding.fact_id), evidencePath + ' bound fact ' + binding.fact_id).toBe(true);
              expect(after[bodyPath], bodyPath + ' passage ' + JSON.stringify(binding.passage)).toContain(binding.passage);
            }
          }
        });
      }
    });
  }
});

// ---------------------------------------------------------------------------
// Stage 6 verify (copy-gates-cleanup): the real check-writing-pages.ts CLI on the
// stage-5 reviewed website pages, and the recorded content-writing-verify run under
// fixtures/client-voice-spine/verify/website/ written by scripts/capture-verify.ts
// --case record. A missing recording fails the test; nothing skips.
// ---------------------------------------------------------------------------

const VERIFY_RECORDING_ROOT: string = path.join(import.meta.dir, 'fixtures', 'client-voice-spine', 'verify', 'website');
const CHECK_WRITING_PAGES: string = path.join(repoRoot, SKILLS, 'test-verify/scripts/check-writing-pages.ts');
const LABEL_PREFIXES: string[] = readJson<{ authoring_label_prefixes: string[] }>(
  path.join(repoRoot, SKILLS, '_shared/constants/render-ready-prohibitions.json'),
).authoring_label_prefixes;

interface WritingFinding { page: string; check: string }
interface VerifyMeta { pin: Pin; source_revision: string }
interface VerifyBlock { type?: string; id?: string; name?: string; input?: { command?: string }; tool_use_id?: string; is_error?: boolean; content?: string | { text?: string }[] }
interface VerifyEntry extends TranscriptEntry { message?: { model?: string; content?: string | VerifyBlock[] } }

function verifyRecorded(...rel: string[]): string {
  const file: string = path.join(VERIFY_RECORDING_ROOT, ...rel);
  if (!fs.existsSync(file)) {
    throw new Error('recording missing ' + path.relative(repoRoot, file) + ' (blocking: run scripts/capture-verify.ts --case record)');
  }
  return file;
}

// A temp project root holding the stage-4 website workspace with the stage-5
// reviewed pages over its copy root, the business records and the stage-5 gate handoff.
function placeReviewedWebsite(): { root: string; gate: string } {
  const root: string = makeRepo();
  restore(root, WEB_WS, path.join(root, WEB_WS_REL));
  restore(root, reviewRecorded('website', 'after'), path.join(root, WEB_WS_REL, WEB_CONTENT_DIR));
  fs.cpSync(WEB_BUSINESS_FIXTURE, path.join(root, '.spec', 'shared', 'business'), { recursive: true });
  const gate: string = path.join(root, WEB_WS_REL, WEB_HANDOFF_DIR, 'stage-6-website-verify-001.json');
  writeText(gate, fs.readFileSync(reviewRecorded('website', '02-verify', 'handoff.json'), 'utf8'));
  return { root, gate };
}

const blocksOf = (entry: VerifyEntry): VerifyBlock[] => (Array.isArray(entry.message?.content) ? entry.message.content : []);
const resultText = (block: VerifyBlock): string =>
  typeof block.content === 'string' ? block.content : (block.content ?? []).map((part) => part.text ?? '').join('\n');

describe('stage 6: verify', () => {
  test('(a) real check-writing-pages.ts passes on the stage-5 reviewed website pages', () => {
    const { root, gate } = placeReviewedWebsite();
    const result: RunResult = runScript(root, CHECK_WRITING_PAGES, [gate]);
    expect(result.code, result.stderr + result.stdout).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({ findings: [] });
  }, { timeout: 60000 });

  test('(b) each render-ready prefix planted in one heading is exactly one authoring-label-leak on that page', () => {
    expect(LABEL_PREFIXES.length).toBeGreaterThan(0);
    for (const prefix of LABEL_PREFIXES) {
      const { root, gate } = placeReviewedWebsite();
      const pagesDir: string = path.join(root, WEB_WS_REL, WEB_CONTENT_DIR);
      const unit: WebUnit = loadYamlFile<WebManifest>(path.join(pagesDir, 'manifest.yaml')).units[0];
      const pageFile: string = path.join(pagesDir, unit.path);
      const page: string = fs.readFileSync(pageFile, 'utf8');
      const planted: string = page.replace(/^## /m, '## ' + prefix + ' ');
      expect(planted, prefix + ' planted').not.toBe(page);
      fs.writeFileSync(pageFile, planted);
      const result: RunResult = runScript(root, CHECK_WRITING_PAGES, [gate]);
      expect(result.code, prefix + ': ' + result.stderr + result.stdout).toBe(1);
      const findings: WritingFinding[] = (JSON.parse(result.stdout) as { findings: WritingFinding[] }).findings;
      expect(findings, prefix).toEqual([expect.objectContaining({ page: unit.path, check: 'authoring-label-leak' })]);
    }
  }, { timeout: 120000 });

  test('(c) the recorded content-writing-verify ran check-writing-pages.ts clean and reports PASS at its tier', () => {
    for (const name of ['session.json', 'transcript-child.jsonl', 'return.txt']) verifyRecorded('01-verify', name);
    verifyRecorded('meta.json');
    const rec = recOf(VERIFY_RECORDING_ROOT, '01-verify');
    expect(rec.session.dispatches.length).toBe(1);
    expect(rec.session.dispatches[0].skill).toBe('test-verify');
    expect(tierCheck(rec, rec.expectedChild), rec.dir).toEqual({ pass: true, failure: null });
    const blocks: VerifyBlock[] = (entriesOf(rec) as VerifyEntry[]).flatMap(blocksOf);
    const calls: VerifyBlock[] = blocks.filter((block) => block.type === 'tool_use' && block.name === 'Bash' && (block.input?.command ?? '').includes('check-writing-pages.ts'));
    expect(calls.length, 'Bash calls to check-writing-pages.ts').toBeGreaterThan(0);
    const results: VerifyBlock[] = calls.map((call) => blocks.find((block) => block.type === 'tool_result' && block.tool_use_id === call.id) ?? { type: 'missing' });
    expect(results.some((block) => block.type === 'tool_result' && block.is_error !== true && resultText(block).includes('"findings":[]')), JSON.stringify(results)).toBe(true);
    expect(fs.readFileSync(verifyRecorded('verify-log.md'), 'utf8')).toMatch(/^## Final Verdict\s+PASS\b/m);
    expect(rec.returnText).toMatch(/^PASS\b/m);
  });

  test('(c2) the recorded content-writing-verify ran find-repeated-passages.ts on the writer manifest and read its candidates', () => {
    const rec = recOf(VERIFY_RECORDING_ROOT, '01-verify');
    const blocks: VerifyBlock[] = (entriesOf(rec) as VerifyEntry[]).filter((entry) => entry.type === 'assistant' || entry.type === 'user').flatMap(blocksOf);
    const calls: VerifyBlock[] = blocks.filter((block) => block.type === 'tool_use' && block.name === 'Bash' && /find-repeated-passages\.ts/.test(block.input?.command ?? '') && !/--units/.test(block.input?.command ?? ''));
    expect(calls.length, 'Bash calls to find-repeated-passages.ts on the whole manifest').toBeGreaterThan(0);
    const results: VerifyBlock[] = calls.map((call) => blocks.find((block) => block.type === 'tool_result' && block.tool_use_id === call.id) ?? { type: 'missing' });
    expect(results.some((block) => block.type === 'tool_result' && block.is_error !== true && /"candidates":\[/.test(resultText(block))), JSON.stringify(results)).toBe(true);
  });

  test('(c3) the recorded verify log carries a non-blank Cross-page repeats section', () => {
    const lines: string[] = fs.readFileSync(verifyRecorded('verify-log.md'), 'utf8').split('\n');
    const start: number = lines.findIndex((line) => /^#{2,4} Cross-page repeats\s*$/.test(line));
    expect(start, 'a Cross-page repeats heading in verify-log.md').toBeGreaterThan(-1);
    const rest: string[] = lines.slice(start + 1);
    const end: number = rest.findIndex((line) => /^#{1,6} /.test(line));
    expect((end === -1 ? rest : rest.slice(0, end)).join('').trim(), 'the Cross-page repeats section body').not.toBe('');
  });

  test('(d) meta.json records one test-verify pin and a 40-hex source_revision', () => {
    const meta: VerifyMeta = readJson<VerifyMeta>(verifyRecorded('meta.json'));
    expect(meta.pin).toEqual(recOf(VERIFY_RECORDING_ROOT, '01-verify').expectedChild);
    expect(meta.source_revision).toMatch(/^[0-9a-f]{40}$/);
  });

  test('(e) recordings downstream of website/happy are newer than the happy recording they consume', () => {
    // custom-page-unit criterion 5: happy is re-recorded first, then the
    // website review, the website verify, and refine+repair in that order.
    const metaOf = (file: string): { recorded_at: string } =>
      readJson<{ recorded_at: string }>(file);
    const happy: number = Date.parse(metaOf(path.join(websiteCaseDir('happy'), 'meta.json')).recorded_at);
    const downstream: Record<string, number> = {
      'review/website': Date.parse(metaOf(reviewRecorded('website', 'meta.json')).recorded_at),
      'verify/website': Date.parse(metaOf(verifyRecorded('meta.json')).recorded_at),
      'website/refine': Date.parse(metaOf(path.join(websiteCaseDir('refine'), 'meta.json')).recorded_at),
      'website/repair': Date.parse(metaOf(path.join(websiteCaseDir('repair'), 'meta.json')).recorded_at),
    };
    for (const [name, at] of Object.entries(downstream)) {
      expect(at >= happy, `${name} recorded at ${new Date(at).toISOString()} predates happy ${new Date(happy).toISOString()}`).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// Ecommerce product lane (purchase-facts): replays the committed recordings
// under fixtures/client-voice-spine/ecommerce/<case>/ written by
// scripts/capture-website.ts --case ecommerce. The recorded prep outputs drive
// the real batch-lane create; the emitted items feed check-batch-reads and the
// read hook; the recorded unit-outcome store and page trees feed batch-lane
// sync, recordLane/compareLane and the real check-review-edit check. A missing
// case dir or file fails the test; nothing skips.
// ---------------------------------------------------------------------------

const ECOM_WS = 'artifacts/workspaces/website';
const ECOM_WS_REL = '.spec/workspaces/website';
const ECOM_SPEC_DIR = 'context/writing/granite-run-supply/unit-specs';
const ECOM_CONTENT_DIR = 'deliverables/writing/pages/granite-run-supply';
const ECOM_HANDOFF_DIR = 'orchestrator/handoffs';
const ECOM_BATCH_HANDOFF = 'ecommerce-writing-r1-b1.json';
const ECOM_CASES = ['good', 'omit-fact', 'contradict-fact', 'equivalent-fact', 'missing-record', 'missing-fact'] as const;
const ECOM_FULL: readonly string[] = ['good', 'omit-fact', 'contradict-fact', 'equivalent-fact'];
const ECOM_RECORD = '/.spec/shared/business/products/sample-products/pantry-pack.md';
const ECOM_UNDECLARED_RECORD = '/.spec/shared/business/products/sample-products/not-in-catalog.md';

interface EcomItem { unit_id: string; unit_type?: string; path: string; spec_path: string; source_paths: string[]; route: string; title?: string; output_path: string }
interface EcomHandoff { id: string; skill: string; phase: string; blueprint: string; inputs: Record<string, string>; work: { batchId: string; parallel_max: number; items: EcomItem[] } }
interface EcomSessionMeta { label: string; skill: string; expected_child: { model: string; effort: string } }
interface EcomMeta { case: string; source_revision: string; capture_command: string; sessions: EcomSessionMeta[] }
interface EcomScript { label: string; argv: string[]; stdout: string }
interface EcomCheck { status: number; stdout: string; stderr: string }

const ecomRecorded = (caseName: string, ...rel: string[]): string => {
  const file: string = path.join(ecommerceCaseDir(caseName), ...rel);
  expect(fs.existsSync(file), 'missing ecommerce recording file: ' + path.relative(repoRoot, file)).toBe(true);
  return file;
};
const ecomMeta = (caseName: string): EcomMeta => readJson<EcomMeta>(ecomRecorded(caseName, 'meta.json'));
const ecomScripts = (caseName: string): EcomScript[] => readJson<EcomScript[]>(ecomRecorded(caseName, 'scripts.json'));
const ecomHandoff = (caseName: string): EcomHandoff => readJson<EcomHandoff>(ecomRecorded(caseName, ECOM_WS, ECOM_HANDOFF_DIR, ECOM_BATCH_HANDOFF));
const ecomManifestUnits = (caseName: string, tree: 'artifacts' | 'review-before' | 'review-after'): WebUnit[] => {
  const dir: string = tree === 'artifacts' ? path.join(ECOM_WS, ECOM_CONTENT_DIR) : path.join('review', tree === 'review-before' ? 'before' : 'after');
  return loadYamlFile<WebManifest>(ecomRecorded(caseName, dir, 'manifest.yaml')).units;
};
const ecomSession = (caseName: string, label: string): RecordedSession => {
  const index: number = ecomMeta(caseName).sessions.findIndex((session) => session.label === label);
  expect(index, caseName + ' meta.json names a ' + label + ' session').toBeGreaterThanOrEqual(0);
  return recOf(ecommerceCaseDir(caseName), '0' + (index + 1) + '-' + label);
};
// The recorded consumer root tokenizes to <consumer>; a replay root tokenizes the same way.
const consumerToken = (text: string, root: string): string => text.split(root).join('<consumer>');

// A temp consumer carrying the recorded business artifacts and prep outputs,
// then the real batch-lane create that consumed them in the live run.
function ecomConsumer(caseName: string): { root: string; cleanup: () => void; created: RunResult; handoff: () => EcomHandoff & ParsedHandoff } {
  const project: TempProjectRoot = createTempProjectRoot('client-voice-spine-ecom-');
  const root: string = project.root;
  const copyInto = (src: string, rel: string): void => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.cpSync(src, path.join(root, rel), { recursive: true });
  };
  Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root });
  fs.symlinkSync(path.join(repoRoot, '.claude'), path.join(root, '.claude'));
  fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(root, 'node_modules'));
  copyInto(ecomRecorded(caseName, 'artifacts', 'business'), '.spec/shared/business');
  copyInto(ecomRecorded(caseName, ECOM_WS, ECOM_SPEC_DIR), ECOM_WS_REL + '/' + ECOM_SPEC_DIR);
  copyInto(ecomRecorded(caseName, ECOM_WS, ECOM_CONTENT_DIR, 'manifest.yaml'), ECOM_WS_REL + '/' + ECOM_CONTENT_DIR + '/manifest.yaml');
  copyInto(path.join(ecommerceRoot, 'inputs'), '.temp/ecommerce-inputs');
  writeText(path.join(root, '.spec', 'config.md'), '---\nmode: blueprint\n---\n');
  writeText(path.join(root, '.spec', 'orchestrator', 'state.md'), '---\nworkspace: website\n---\n');
  resetWorkspaceCache();
  const created: RunResult = runScript(root, BATCH_LANE, [
    'create',
    '/' + ECOM_WS_REL + '/' + ECOM_CONTENT_DIR + '/manifest.yaml',
    '/' + ECOM_WS_REL + '/' + ECOM_SPEC_DIR + '/_batch-assignments.yaml',
    '/' + ECOM_WS_REL + '/' + ECOM_HANDOFF_DIR,
    'ecommerce-writing',
    '1',
    '/.temp/ecommerce-inputs/writer-objective.md',
    '/' + ECOM_WS_REL + '/logs/writing/write-batch',
    'content-writing',
    'write-batch',
  ]);
  const handoff = (): EcomHandoff & ParsedHandoff => readJson<EcomHandoff & ParsedHandoff>(path.join(root, ECOM_WS_REL, ECOM_HANDOFF_DIR, ECOM_BATCH_HANDOFF));
  return { root, cleanup: () => { resetWorkspaceCache(); project.cleanup(); }, ...{ created, handoff } };
}

describe('ecommerce product lane (replayed)', () => {
  const { runCliHook } = require('./harness/run-hook') as typeof import('./harness/run-hook');
  const { buildDeclaredOutputAuthority, closeDeclaredOutputWindow, openDeclaredOutputWindow } = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
  const { normalizeRepoRelative } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

  for (const caseName of ECOM_CASES) {
    describe(caseName, () => {
      const consumerOf = memoized(() => ecomConsumer(caseName));
      beforeAll(() => { consumerOf(); });
      afterAll(() => consumerOf().cleanup());

      test('meta.json records the head revision and every session ran at its recorded tier', () => {
        const meta: EcomMeta = ecomMeta(caseName);
        expect(meta.capture_command).toContain('capture-website.ts --case ecommerce');
        expect(meta.source_revision).toMatch(/^[0-9a-f]{40}$/);
        const dirs: string[] = fs.readdirSync(ecomRecorded(caseName)).filter((name) => /^\d+-/.test(name)).sort();
        expect(dirs.length).toBe(meta.sessions.length);
        for (const session of meta.sessions) {
          const rec: RecordedSession = ecomSession(caseName, session.label);
          expect(rec.session.dispatches.length).toBe(1);
          expect(rec.session.dispatches[0].skill).toBe(session.skill);
          expect(rec.expectedChild).toEqual(session.expected_child);
          expect(tierCheck(rec, session.expected_child), caseName + ' ' + session.label).toEqual({ pass: true, failure: null });
        }
      });

      test('scripts.json records exactly the consumer steps this case reached', () => {
        const scripts: EcomScript[] = ecomScripts(caseName);
        const labels: string[] = scripts.map((script) => script.label);
        if (ECOM_FULL.includes(caseName)) {
          expect(labels).toEqual(['batch-lane create', 'batch-lane sync', 'check-review-edit record', 'check-review-edit check']);
        } else {
          expect(labels).toEqual([]);
        }
        for (const script of scripts) {
          expect(script.argv.length, caseName + ' ' + script.label).toBeGreaterThan(0);
          expect(script.argv[0], caseName + ' ' + script.label + ' ran a real repo script').toMatch(/\.claude\/skills\/.*\.ts$/);
        }
      });

      test('real batch-lane create on the recorded prep outputs emits the recorded work items', () => {
        const consumer: ReturnType<typeof ecomConsumer> = consumerOf();
        expectOk(consumer.created, 'batch-lane create');
        const emitted: EcomHandoff = consumer.handoff();
        const expectedUnits: WebUnit[] = ecomManifestUnits(caseName, 'artifacts');
        expect(emitted.work.items.map((item) => item.unit_id), 'create emits every manifest unit').toEqual(expectedUnits.map((unit) => unit.unit_id));
        if (ECOM_FULL.includes(caseName)) {
          const recordedStep: EcomScript = ecomScripts(caseName).find((script) => script.label === 'batch-lane create') as EcomScript;
          expect(consumerToken(consumer.created.stdout, consumer.root), 'create stdout').toBe(recordedStep.stdout);
          const recorded: EcomHandoff = ecomHandoff(caseName);
          expect(emitted.work.items, 'create items').toEqual(recorded.work.items);
          expect(emitted.work.batchId).toBe(recorded.work.batchId);
          expect(emitted.work.parallel_max).toBe(recorded.work.parallel_max);
          expect(emitted.skill).toBe(recorded.skill);
          expect(emitted.phase).toBe(recorded.phase);
          expect(emitted.blueprint).toBe(recorded.blueprint);
          expect(emitted.inputs.manifest_path).toBe(recorded.inputs.manifest_path);
        }
      });

      if (ECOM_FULL.includes(caseName)) {
        test('check-batch-reads passes on the emitted items and the read hook refuses the undeclared product record', () => {
          const consumer: ReturnType<typeof ecomConsumer> = consumerOf();
          const items: EcomItem[] = consumer.handoff().work.items;
          expect(items.find((item) => item.unit_id === 'pantry-pack')?.source_paths).toContain(ECOM_RECORD);
          writeText(path.join(consumer.root, ECOM_UNDECLARED_RECORD.slice(1)), '# Unlisted product\n');
          const itemsFile: string = path.join(consumer.root, '.temp', 'ecom-items.json');
          writeText(itemsFile, JSON.stringify(items));
          const reads: RunResult = runScript(consumer.root, CHECK_BATCH_READS, ['write-batch', itemsFile]);
          expectOk(reads, 'check-batch-reads');
          const handoffRel: string = '/' + ECOM_WS_REL + '/' + ECOM_HANDOFF_DIR + '/' + ECOM_BATCH_HANDOFF;
          const origCwd: string = process.cwd();
          process.chdir(consumer.root);
          try {
            openDeclaredOutputWindow(normalizeRepoRelative(handoffRel), buildDeclaredOutputAuthority(handoffRel, consumer.handoff()));
            try {
              for (const declared of [...new Set(items.flatMap((item) => item.source_paths))].sort()) {
                expect(declared.startsWith('/.spec/shared/business/'), 'declared source ' + declared).toBe(true);
                const allowed = runCliHook('pretool/pretool-read.ts', { tool_name: 'Read', tool_input: { file_path: declared.slice(1) }, cwd: consumer.root, agent_id: 'spine-ecom-agent' }, { cwd: consumer.root, env: { CLAUDE_PROJECT_DIR: consumer.root, TAMDOMA_TEST_SPEC_ROOT: path.join(consumer.root, '.spec') } });
                expect(allowed.exitCode, declared + ' read stderr=' + allowed.stderr.slice(0, 400)).toBe(0);
              }
              const refused = runCliHook('pretool/pretool-read.ts', { tool_name: 'Read', tool_input: { file_path: ECOM_UNDECLARED_RECORD.slice(1) }, cwd: consumer.root, agent_id: 'spine-ecom-agent' }, { cwd: consumer.root, env: { CLAUDE_PROJECT_DIR: consumer.root, TAMDOMA_TEST_SPEC_ROOT: path.join(consumer.root, '.spec') } });
              expect(refused.exitCode).toBe(2);
              expect(refused.stdout + '\n' + refused.stderr).toContain('[tamdoma][BLOCK][business-read-undeclared]');
            } finally {
              closeDeclaredOutputWindow(normalizeRepoRelative(handoffRel));
            }
          } finally {
            process.chdir(origCwd);
          }
        }, { timeout: 60000 });

        test('real batch-lane sync on the recorded page tree and outcome store reproduces the store statuses', () => {
          const project: TempProjectRoot = createTempProjectRoot('client-voice-spine-ecom-sync-');
          const root: string = project.root;
          const copyRoot: string = path.join(root, ECOM_WS_REL, ECOM_CONTENT_DIR);
          fs.mkdirSync(path.dirname(copyRoot), { recursive: true });
          fs.cpSync(ecomRecorded(caseName, 'review', 'before'), copyRoot, { recursive: true });
          fs.cpSync(ecomRecorded(caseName, ECOM_WS, ECOM_SPEC_DIR), path.join(root, ECOM_WS_REL, ECOM_SPEC_DIR), { recursive: true });
          try {
            Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root });
            fs.symlinkSync(path.join(repoRoot, '.claude'), path.join(root, '.claude'));
            fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(root, 'node_modules'));
            writeText(path.join(root, '.spec', 'config.md'), '---\nmode: blueprint\n---\n');
            writeText(path.join(root, '.spec', 'orchestrator', 'state.md'), '---\nworkspace: website\n---\n');
            const sync: RunResult = runScript(root, BATCH_LANE, ['sync', '/' + ECOM_WS_REL + '/' + ECOM_CONTENT_DIR + '/manifest.yaml']);
            expectOk(sync, 'batch-lane sync');
            const plantedCount: number =
              caseName === 'good'
                ? 0
                : readJson<{ files: string[] }>(ecomRecorded(caseName, 'review', 'planted-page.json')).files.length;
            const complete: number = ecomManifestUnits(caseName, 'review-before').length - plantedCount;
            const expected: string =
              (complete > 0 ? complete + ' complete\n' : '') + (plantedCount > 0 ? plantedCount + ' pending\n' : '');
            expect(sync.stdout, 'sync stdout').toBe(expected);
          } finally {
            resetWorkspaceCache();
            project.cleanup();
          }
        });

        test('the real check-review-edit check on the recorded review trees reproduces check.json and compareLane finds no invariant change', () => {
          // review-edit-guards criterion 4: both records come from the real
          // `record` over a temp project built from the recording's trees
          // (specs, business artifacts, review before/after page dirs); the
          // committed before.json stays as capture history and is not read.
          const project: TempProjectRoot = createTempProjectRoot('client-voice-spine-ecom-review-');
          tmpRoots.push(project.root);
          try {
            const root: string = project.root;
            const copyInto = (src: string, rel: string): void => {
              fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
              fs.cpSync(src, path.join(root, rel), { recursive: true });
            };
            Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root });
            copyInto(ecomRecorded(caseName, 'artifacts', 'business'), '.spec/shared/business');
            copyInto(ecomRecorded(caseName, ECOM_WS, ECOM_SPEC_DIR), ECOM_WS_REL + '/' + ECOM_SPEC_DIR);
            const before: string = path.join(root, '.temp', 'ecom-review-before');
            const after: string = path.join(root, '.temp', 'ecom-review-after');
            fs.mkdirSync(before, { recursive: true });
            fs.mkdirSync(after, { recursive: true });
            fs.cpSync(ecomRecorded(caseName, 'review', 'before'), before, { recursive: true });
            fs.cpSync(ecomRecorded(caseName, 'review', 'after'), after, { recursive: true });
            const beforeJson: string = path.join(root, '.temp', 'review-website.before.json');
            const afterJson: string = path.join(root, '.temp', 'review-website.after.json');
            expectOk(runScript(root, CHECK_REVIEW_EDIT, ['record', 'website', before, beforeJson]), 'check-review-edit record before');
            expectOk(runScript(root, CHECK_REVIEW_EDIT, ['record', 'website', after, afterJson]), 'check-review-edit record after');
            const check: RunResult = runScript(root, CHECK_REVIEW_EDIT, ['check', 'website', after, beforeJson]);
            const recorded: EcomCheck = readJson<EcomCheck>(ecomRecorded(caseName, 'review', 'check.json'));
            expect(check.code, 'check-review-edit check: ' + check.stderr).toBe(recorded.status);
            expect(consumerToken(check.stdout, root)).toBe(recorded.stdout);
            expect(consumerToken(check.stderr, root)).toBe(recorded.stderr);
            const beforeRecord: LaneRecord = JSON.parse(fs.readFileSync(beforeJson, 'utf8')) as LaneRecord;
            const afterRecord: LaneRecord = JSON.parse(fs.readFileSync(afterJson, 'utf8')) as LaneRecord;
            expect(compareLane(beforeRecord, afterRecord)).toEqual([]);
            ecomRecorded(caseName, 'review', 'log.md');
            ecomRecorded(caseName, 'review', 'diff.txt');
          } finally {
            project.cleanup();
          }
        });

        test('verdict.md pins the recorded head revision and a verdict row per written product page', () => {
          const text: string = fs.readFileSync(ecomRecorded(caseName, 'verdict.md'), 'utf8');
          expect(text).toContain('- revision: ' + ecomMeta(caseName).source_revision);
          const rows: string[] = text.split('\n').filter((line) => /^\| \w/.test(line) && !line.includes('---') && !line.startsWith('| page'));
          expect(rows.length).toBe(3 * 3);
        });
      }
    });
  }
});

const WRITER_PIN = { model: 'claude-sonnet-5-5', effort: 'high' } as const;
const VERIFY_PIN = { model: 'claude-opus-5-5', effort: 'medium' } as const;

// Same token list as landing-writer-context.test.ts, applied to the recorded child transcript.
const escapeRegExp = (token: string): string => token.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const pathTokens: string[] = ['joanna-wiebe' + '-methodology', 'framework/rule-of-one', 'validation/rule-of-one', 'validation/seven-sweeps'];
const wordTokens: string[] = [
  'SPO', 'Trojan Horse', 'Russian Doll', 'Citation Nugget', 'Entity Anchoring', 'Bursty',
  'Token Proximity', 'Simulated Specificity', 'Double Duty', 'vectorized', '12 principles',
  'Rule of One', 'Sweep', 'PAS', 'Even If', 'I Want To', 'twist the knife', 'best friend',
];
// Formula names are Title Case; verbatim customer quotes ("i want to share...")
// are lowercase, so capitalized tokens match case-sensitively.
const wordFlags = (t: string): string => (/^\p{Lu}/u.test(t) ? '' : 'i');
const forbidden: { label: string; pattern: RegExp }[] = [
  ...pathTokens.map((t) => ({ label: t, pattern: new RegExp(escapeRegExp(t), 'i') })),
  ...wordTokens.map((t) => ({ label: t, pattern: new RegExp(`\\b${escapeRegExp(t)}\\b`, wordFlags(t)) })),
  { label: 'word cap', pattern: /\b\d+(\s*[-–]\s*\d+)?\s+words?\b/i },
];

const happy: string = caseDir('happy');
const projectDir: string = path.join(happy, PROJECT_REL);
const research = recordedSession('happy', '01-research');
const prep = recordedSession('happy', '02-copy-prep');
const execution = recordedSession('happy', '03-copy-execution');
const verify = recordedSession('happy', '04-copy-verify');

// Level-2 sections of landing-page.md as [heading, body].
function pageSections(page: string): [string, string][] {
  return page
    .split(/^## /m)
    .slice(1)
    .map((chunk): [string, string] => {
      const [heading, ...body] = chunk.split('\n');
      return [heading.trim(), body.join('\n').trim()];
    });
}

describe('stage 4 write, landing (replayed)', () => {
  test('checkChildTier passes on every recorded dispatch at its declared pin', () => {
    expect(research.expectedChild).toEqual(RESEARCH_PIN);
    expect(prep.expectedChild).toEqual(WRITER_PIN);
    expect(execution.expectedChild).toEqual(WRITER_PIN);
    expect(verify.expectedChild).toEqual(VERIFY_PIN);
    for (const rec of [research, prep, execution, verify]) {
      expect(rec.session.dispatches.length).toBe(1);
      expect(tierCheck(rec, rec.expectedChild), rec.dir).toEqual({ pass: true, failure: null });
    }
  });

  test('copy-execution child transcript carries no formula stock', () => {
    // Only user/assistant entries are conversation. Attachments and api-request
    // entries are harness context (global CLAUDE.md, the skill list, tool
    // schemas, the system prompt), not the writer's own context.
    const text: string = entriesOf(execution)
      .filter((entry) => entry.type === 'user' || entry.type === 'assistant')
      .map((entry) => JSON.stringify(entry))
      .join('\n');
    const leaks: string[] = forbidden.flatMap(({ label, pattern }) => {
      const match = pattern.exec(text);
      return match ? [`"${label}" in copy-execution transcript: "${match[0]}"`] : [];
    });
    expect(entriesOf(execution).length).toBeGreaterThan(0);
    expect(leaks).toEqual([]);
  });

  test('the research run left a usable voc/research.md for copy-prep', () => {
    const result: RunResult = runScript(repoRoot, CHECK_VOC, [path.join(research.dir, 'research-after.md')]);
    expectOk(result, 'check-voc-research landing happy');
    expect(result.stdout.trim()).toBe('usable');
  });

  const sequence: string = readText(projectDir, 'prep/section-sequence.md');
  const sequenceNames: string[] = [...sequence.matchAll(/^\d+\.\s+\*\*([^*]+)\*\*/gm)].map((m) => m[1].trim());
  const sections = pageSections(readText(projectDir, 'landing-page.md'));

  test('every section in section-sequence.md has real copy in landing-page.md', () => {
    expect(sequenceNames.length).toBeGreaterThan(0);
    // The page opens with the sequence in order. Extra sections after it (final CTA, footer) are allowed.
    expect(sections.length).toBeGreaterThanOrEqual(sequenceNames.length);
    for (const [i, name] of sequenceNames.entries()) {
      const [heading, body] = sections[i];
      expect(body.length, `section ${name} (page heading "${heading}") is blank`).toBeGreaterThan(40);
      // A bracketed prompt such as [Insert benefit]. Markdown links are followed by "(".
      expect(body, `section ${name} has placeholder text`).not.toMatch(/\[[^\]]*\](?!\()/);
    }
  });

  test('hero Page Title differs from the Headline', () => {
    const hero: string = sections[0][1];
    // A field is a bold label line (hero subroutine) or a level-3 heading over its value (kit template).
    const field = (label: string): string => {
      const match = new RegExp(`^(?:\\*\\*${label}:\\*\\*[ \\t]*(.+)|#{3} ${label}[ \\t]*\\n+(.+))$`, 'm').exec(hero);
      return (match?.[1] ?? match?.[2] ?? '').trim();
    };
    expect(field('Page Title')).not.toBe('');
    expect(field('Headline')).not.toBe('');
    expect(field('Page Title')).not.toBe(field('Headline'));
  });

  test('copy-verify log reports HALT on the landing shape gap', () => {
    // check-writing-pages.ts has no landing shape; landing coverage belongs
    // to the landing-copy-verify leaf. The recorded gate HALTs naming it.
    const logDir: string = path.join(happy, 'artifacts/workspaces/landing-pages/logs/testing/test-verify');
    const logs: string[] = fs.readdirSync(logDir).filter((name) => name.endsWith('-copy-verify.md'));
    expect(logs.length).toBe(1);
    const log: string = readText(logDir, logs[0]);
    expect(log).toMatch(/HALT: check-writing-pages\.ts exit 2/);
    expect(verify.returnText).toMatch(/HALT: check-writing-pages\.ts exit 2/);
  });
});

// ---------------------------------------------------------------------------
// landing-copy-sequence: sequence-driven prep and execution contracts,
// the missing-sequence stop, and the explicit wireframe mode. All recorded
// under fixtures/client-voice-spine/landing/ by capture-landing.ts.
// ---------------------------------------------------------------------------

interface DraftReport {
  status: string;
  missing_fields: { key: string }[];
  draft_handoff: { inputs?: Record<string, unknown>; mode?: string; route?: string };
}

const draftReportOf = (caseName: string, stage: string): DraftReport =>
  JSON.parse(readText(caseDir(caseName), stage, 'draft-report.json')) as DraftReport;

describe('landing copy sequence contract (recorded drafts)', () => {
  test('copy-prep draft resolves with no wireframe_path and no offer-text inputs', () => {
    const report: DraftReport = draftReportOf('happy', '02-copy-prep');
    expect(report.status).toBe('RESOLVED');
    const inputs = report.draft_handoff.inputs ?? {};
    expect(inputs).not.toHaveProperty('wireframe_path');
    expect(inputs).not.toHaveProperty('offer_description');
    expect(inputs).not.toHaveProperty('target_audience');
    expect(inputs).not.toHaveProperty('primary_pain');
    expect(inputs).not.toHaveProperty('cta_goal');
    expect(inputs).toHaveProperty('campaign_brief_path');
    expect(inputs).toHaveProperty('voc_research_path');
  });

  test('copy-execution draft resolves section_sequence_path with no wireframe_path', () => {
    const report: DraftReport = draftReportOf('happy', '03-copy-execution');
    expect(report.status).toBe('RESOLVED');
    const inputs = report.draft_handoff.inputs ?? {};
    expect(inputs).not.toHaveProperty('wireframe_path');
    expect(inputs).toHaveProperty('section_sequence_path');
  });

  test('execution-missing: the execution draft stops MISSING naming section_sequence_path, no session launched', () => {
    const meta = JSON.parse(readText(caseDir('execution-missing'), 'meta.json')) as { stopped: { phase: string; status: string; unresolved_fields: string[] } };
    expect(meta.stopped.phase).toBe('copy-execution');
    expect(meta.stopped.status).toBe('MISSING');
    expect(meta.stopped.unresolved_fields).toContain('section_sequence_path');
    const report: DraftReport = draftReportOf('execution-missing', '01-copy-execution');
    expect(report.status).toBe('MISSING');
    expect(report.missing_fields.map((field) => field.key)).toContain('section_sequence_path');
    expect(fs.existsSync(path.join(caseDir('execution-missing'), '01-copy-execution', 'session.json'))).toBe(false);
  });

  test('wireframe: a direct wireframe-mode call drafts from the wireframe', () => {
    const report: DraftReport = draftReportOf('wireframe', '01-wireframe');
    expect(report.status).toBe('RESOLVED');
    expect(report.draft_handoff.mode).toBe('direct');
    expect(report.draft_handoff.route).toBe('wireframe');
    const inputs = report.draft_handoff.inputs ?? {};
    expect(inputs).toHaveProperty('wireframe_path');
    const rec = recordedSession('wireframe', '01-wireframe');
    expect(tierOf(rec, WRITER_PIN)).toEqual({ pass: true, failure: null });
    const pageDir = path.join(caseDir('wireframe'), PROJECT_REL);
    const page: string = readText(pageDir, 'landing-page.md');
    expect(page.length).toBeGreaterThan(0);
    expect(fs.existsSync(path.join(pageDir, 'prep', 'wireframe-spec.md'))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// landing-copy-verify: a fresh copy-verify session on the recorded happy copy
// (staged deliverables, real phase-capture machinery, one test-verify run).
// ---------------------------------------------------------------------------

describe('landing verify (replayed)', () => {
  const verifyCase: string = caseDir('verify');

  test('the fresh copy-verify session resolves and reports PASS at its tier', () => {
    const rec = recordedSession('verify', '01-copy-verify');
    expect(rec.session.dispatches.length).toBe(1);
    expect(rec.session.dispatches[0].skill).toBe('test-verify');
    expect(tierCheck(rec, rec.expectedChild), rec.dir).toEqual({ pass: true, failure: null });
    expect(rec.returnText.trimStart()).toMatch(/^PASS\b/);
    const report: DraftReport = draftReportOf('verify', '01-copy-verify');
    expect(report.status).toBe('RESOLVED');
    // The writing route dispatches both checks; the recorded verification log
    // names each executed subroutine (review-B F1: a coverage-only PASS is not proof).
    const logDir: string = path.join(verifyCase, 'artifacts', 'workspaces', 'landing-pages', 'logs', 'testing', 'test-verify');
    const logs: string[] = fs.readdirSync(logDir).filter((name) => name.endsWith('-copy-verify.md'));
    expect(logs.length).toBe(1);
    const verifyLog: string = readText(logDir, logs[0]);
    expect(verifyLog).toContain('verify/content-writing-coverage');
    expect(verifyLog).toContain('verify/proper-noun-consistency');
  });

  test('the recording names the copy recording it consumed', () => {
    const meta = JSON.parse(readText(verifyCase, 'meta.json')) as { consumed_copy_recording: string };
    expect(meta.consumed_copy_recording).toBe('landing/happy');
    const staged = fs.readdirSync(path.join(verifyCase, PROJECT_REL));
    for (const file of ['landing-page.md', 'disclaimer.md', 'privacy-policy.md']) {
      expect(staged).toContain(file);
    }
    expect(fs.existsSync(path.join(verifyCase, PROJECT_REL, 'prep', 'section-sequence.md'))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// producer-walk-check combined landing chain proof (done-criterion 5).
//
// Replays, with no model run, the settled chain the walk sensor proves:
// blueprint-derived drafts through real draft() + admission for copy-prep,
// copy-execution, copy-verify, composition-maps-prep and
// composition-maps-finalize (plus the recorded composition-maps batch handoff
// through admission); the fresh prep/execution recording through the real
// landing census and both landing writing checks; the fresh copy-verify and
// composition recordings' provenance; and Gate 0 + Gate 12 replayed against
// the same census. No campaign brief stands in for a wireframe and no IA or
// writer manifest is fabricated: composition drafts carry landing_copy_path
// and never ia_path/content_path.
// ---------------------------------------------------------------------------

describe('landing chain proof (producer-walk-check)', () => {
  const chainSourceRoot = path.resolve(__dirname, '../../..');
  const chainProject = createTempProjectRoot('landing-chain-proof-');
  const chainRoot = chainProject.root;
  tmpRoots.push(chainRoot);
  copySkillDefinitions(chainSourceRoot, chainRoot);
  for (const subtree of [['skills', '_shared', 'constants'], ['workspaces'], ['extensions'], ['schemas'], ['workflow']]) {
    fs.cpSync(
      path.join(chainSourceRoot, '.claude', ...subtree),
      path.join(chainRoot, '.claude', ...subtree),
      { recursive: true }
    );
  }

  const { draft, loadSkillDependencies } =
    require('../infrastructure/handoff-resolver') as typeof import('../infrastructure/handoff-resolver');
  const { validateHandoffSchema, createHandoffValidationContext } =
    require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
  const { parseBlueprintPhases } =
    require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
  const { seedWorkspaceState, resolvedEffectivePhases } =
    require('./harness/state-fixtures') as typeof import('./harness/state-fixtures');
  const { resetRepoRootCache } =
    require('../../skills/_shared/libraries/repo-paths') as typeof import('../../skills/_shared/libraries/repo-paths');
  resetRepoRootCache();

  const CHAIN_BP = 'landing-pages/advertising-landing-page';
  const CHAIN_BP_SHORT = 'advertising-landing-page';
  const CHAIN_WS = 'landing-pages';
  const COPY_PROJECT = 'month-end-close-review';
  const COMP_PROJECT = 'offer-a';
  const WORK_DELIV = `/.spec/workspaces/${CHAIN_WS}/deliverables`;

  const HAPPY_ARTIFACTS = path.join(chainSourceRoot, '.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages');
  const HAPPY_DELIV = path.join(HAPPY_ARTIFACTS, `deliverables/writing/landing-page-copy/${COPY_PROJECT}`);
  const COMP_RECORDING = path.join(chainSourceRoot, '.claude/hooks/tests/fixtures/composition-spine/recordings/landing');
  const COMP_MAP_SRC = path.join(chainSourceRoot, '.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/output/_component-map.json');
  const TOKENS_SRC = path.join(chainSourceRoot, '.claude/hooks/tests/fixtures/declared-surfaces/recordings/design-system/output/tokens.yaml');
  const BUSINESS_SRC = path.join(chainSourceRoot, '.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/business');
  const dependencyRegistry = loadSkillDependencies(path.join(chainRoot, '.claude/workflow/skill-dependencies.yaml'));

  const chainPhases = (() => {
    const phases = parseBlueprintPhases(CHAIN_BP);
    if (phases === null) throw new Error(`${CHAIN_BP} has no phases`);
    return phases;
  })();

  function chainStage(relTarget: string, srcAbs: string): void {
    const dest = path.join(chainRoot, relTarget);
    if (fs.statSync(srcAbs).isDirectory()) {
      fs.cpSync(srcAbs, dest, { recursive: true });
    } else {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(srcAbs, dest);
    }
  }

  let staged = false;
  function stageChain(): void {
    if (staged) return;
    staged = true;
    chainStage('.spec/shared/business', BUSINESS_SRC);
    chainStage(`${WORK_DELIV}/writing/landing-page-copy/${COPY_PROJECT}`, HAPPY_DELIV);
    chainStage(`${WORK_DELIV}/writing/landing-page-copy/${COMP_PROJECT}`, HAPPY_DELIV);
    chainStage(`${WORK_DELIV}/design/components/${COMP_PROJECT}/_component-map.json`, COMP_MAP_SRC);
    chainStage(`${WORK_DELIV}/design/systems/${COMP_PROJECT}/tokens.yaml`, TOKENS_SRC);
    chainStage(`.spec/workspaces/${CHAIN_WS}/orchestrator/handoffs`,
      path.join(HAPPY_ARTIFACTS, 'orchestrator/handoffs'));
    fs.mkdirSync(path.join(chainRoot, WORK_DELIV, 'design', 'compositions', COMP_PROJECT), { recursive: true });
  }

  const { resetWorkspaceCache } =
    require('../infrastructure/paths') as typeof import('../infrastructure/paths');

  function seedChainPhase(phaseName: string): void {
    // Later describes in this file create their own temp roots at load time,
    // which leaves CLAUDE_PROJECT_DIR pointed elsewhere when these tests run.
    // Repoint it to the chain root before resolving.
    process.env.CLAUDE_PROJECT_DIR = chainRoot;
    process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(chainRoot, '.spec');
    resetRepoRootCache();
    resetWorkspaceCache();
    const index = chainPhases.findIndex((candidate) => candidate.name === phaseName);
    seedWorkspaceState({
      workspace: CHAIN_WS,
      mode: 'blueprint',
      blueprint: CHAIN_BP_SHORT,
      phase: phaseName,
      currentPhaseIndex: index,
      selectedExtensionIds: [],
    });
  }

  function runChainDraft(input: Parameters<typeof draft>[0]) {
    return draft({ dependencyRegistry, ...input });
  }

  function admitChainHandoff(handoff: ParsedHandoff | Record<string, unknown>, skill: string): void {
    const context = createHandoffValidationContext(() => resolvedEffectivePhases(CHAIN_BP, chainPhases));
    const result = validateHandoffSchema(
      { ...handoff, user_confirmation: { proceed: true } } as Parameters<typeof validateHandoffSchema>[0],
      skill,
      context,
    );
    expect(result.errors, JSON.stringify(result.errors)).toEqual([]);
    expect(result.valid).toBe(true);
  }

  test('blueprint-derived drafts for the chain phases resolve and pass admission', () => {
    stageChain();
    const copyOverlay = (objective: string) => ({
      objective,
      outputs: {
        deliverable_dir: `${WORK_DELIV}/writing/landing-page-copy/${COPY_PROJECT}/`,
        log_path: `.spec/workspaces/${CHAIN_WS}/logs/writing/write-draft-landing-copy/2026-11-12-chain-${COPY_PROJECT}.md`,
      },
    });
    const verifyOverlay = {
      objective: 'Verify the written landing page copy covers every section of the prepared section sequence.',
      inputs: {
        phase_handoff_path: `/.spec/workspaces/${CHAIN_WS}/orchestrator/handoffs/landing-happy-copy-execution-001.json`,
        previous_phase_handoff_path: `/.spec/workspaces/${CHAIN_WS}/orchestrator/handoffs/landing-happy-copy-prep-001.json`,
        proper_noun_evidence_path: '/.spec/shared/business/business/info.md',
      },
      outputs: { log_path: `.spec/workspaces/${CHAIN_WS}/logs/testing/test-verify/2026-11-12-chain-copy-verify.md` },
    };
    const compOverlay = (phaseName: string) => ({
      objective: `Chain draft for ${phaseName}`,
      inputs: { output_path: `${WORK_DELIV}/design/compositions/${COMP_PROJECT}/` },
      outputs: {
        deliverable_dir: `${WORK_DELIV}/design/compositions/${COMP_PROJECT}/`,
        log_path: `.spec/workspaces/${CHAIN_WS}/logs/design/design-create-compositions/2026-11-12-chain-${phaseName}.md`,
      },
    });

    const cases: Array<{ phase: string; skill: string; project: string; overlay: Record<string, unknown> }> = [
      { phase: 'copy-prep', skill: 'write-draft-landing-copy', project: COPY_PROJECT, overlay: copyOverlay('Chain copy-prep') },
      { phase: 'copy-execution', skill: 'write-draft-landing-copy', project: COPY_PROJECT, overlay: copyOverlay('Chain copy-execution') },
      { phase: 'copy-verify', skill: 'test-verify', project: COPY_PROJECT, overlay: verifyOverlay },
      { phase: 'composition-maps-prep', skill: 'design-create-compositions', project: COMP_PROJECT, overlay: compOverlay('composition-maps-prep') },
      { phase: 'composition-maps-finalize', skill: 'design-create-compositions', project: COMP_PROJECT, overlay: compOverlay('composition-maps-finalize') },
    ];

    for (const chainCase of cases) {
      seedChainPhase(chainCase.phase);
      const report = runChainDraft({
        skillName: chainCase.skill,
        mode: 'blueprint',
        blueprint: CHAIN_BP_SHORT,
        phase: chainCase.phase,
        workspace: CHAIN_WS,
        project: chainCase.project,
        blueprintPhases: chainPhases,
        blueprintBindings: { offer_slug: chainCase.project },
        userOverlay: chainCase.overlay,
      });
      expect(report.status, `${chainCase.phase} missing: ${JSON.stringify(report.missing_fields)}`).toBe('RESOLVED');
      admitChainHandoff(report.draft_handoff, chainCase.skill);
      const inputs = report.draft_handoff.inputs || {};
      if (chainCase.phase === 'composition-maps-prep' || chainCase.phase === 'composition-maps-finalize') {
        expect(inputs.landing_copy_path, `${chainCase.phase} must draft landing_copy_path`)
          .toBe(`${WORK_DELIV}/writing/landing-page-copy/${COMP_PROJECT}/`);
        expect(inputs.ia_path, 'landing composition never drafts an IA path').toBeUndefined();
        expect(inputs.content_path, 'landing composition never drafts a writer manifest path').toBeUndefined();
      }
      if (chainCase.phase === 'copy-execution') {
        expect(inputs.section_sequence_path)
          .toBe(`${WORK_DELIV}/writing/landing-page-copy/${COPY_PROJECT}/prep/section-sequence.md`);
        expect(inputs.wireframe_path, 'no campaign brief or wireframe may be drafted').toBeUndefined();
      }
    }
  });

  test('the recorded composition-maps batch handoff passes admission', () => {
    stageChain();
    seedChainPhase('composition-maps');
    const recorded = JSON.parse(fs.readFileSync(path.join(COMP_RECORDING, 'compose', 'handoff.json'), 'utf8')) as Record<string, unknown>;
    const handoff = {
      ...recorded,
      inputs: {
        ...(recorded.inputs as Record<string, unknown>),
        output_path: `${WORK_DELIV}/design/compositions/${COMP_PROJECT}/`,
        manifest_path: `${WORK_DELIV}/design/compositions/${COMP_PROJECT}/manifest.yaml`,
        batch_assignments_path: `${WORK_DELIV}/design/compositions/${COMP_PROJECT}/_batch-assignments.yaml`,
      },
    };
    admitChainHandoff(handoff, 'design-compose-batch');
  });

  test('the fresh prep and execution recording passes the real census and both writing checks', () => {
    stageChain();
    const census = readLandingCensus(HAPPY_DELIV);
    expect(census.basePage).toBe('landing-page.md');
    expect(census.legalPages.map((page) => page.file)).toEqual(['disclaimer.md', 'privacy-policy.md']);
    expect(census.sections.length).toBeGreaterThan(0);
    expect(census.variantPages).toEqual([]);

    // Both landing writing checks: verify/content-writing-coverage and
    // verify/proper-noun-consistency run through checkWritingPages on the
    // real landing input read the gate sees (write outputs.deliverable_dir).
    const writeHandoffPath = path.join(chainRoot, '.spec', 'chain-write-handoff.json');
    fs.writeFileSync(writeHandoffPath, JSON.stringify({
      $schema: 'handoff-v1',
      skill: 'write-draft-landing-copy',
      inputs: {
        campaign_brief_path: '/.spec/shared/business/campaigns/brief.md',
        voc_research_path: '/.spec/shared/business/voc/research.md',
        approved_copy_path: '/.spec/shared/business/brand/approved-copy.md',
        voice_path: '/.spec/shared/business/brand/voice.md',
        testimonials_path: '/.spec/shared/business/customers/testimonials.md',
      },
      outputs: { deliverable_dir: HAPPY_DELIV + '/' },
    }));
    const gateHandoffPath = path.join(chainRoot, '.spec', 'chain-gate-handoff.json');
    fs.writeFileSync(gateHandoffPath, JSON.stringify({
      $schema: 'handoff-v1',
      inputs: { phase_handoff_path: writeHandoffPath, proper_noun_evidence_path: '/.spec/shared/business/business/info.md' },
    }));
    expect(checkWritingPages(readWritingPagesInput(gateHandoffPath))).toEqual([]);
  });

  test('the fresh verify and composition recordings name the copy they consumed', () => {
    stageChain();
    const verifyMeta = JSON.parse(readText(caseDir('verify'), 'meta.json')) as { consumed_copy_recording: string };
    expect(verifyMeta.consumed_copy_recording).toBe('landing/happy');
    const compMeta = JSON.parse(fs.readFileSync(path.join(COMP_RECORDING, 'meta.json'), 'utf8')) as { consumed_copy_recording: string; blueprint: string };
    expect(compMeta.consumed_copy_recording).toBe('client-voice-spine/landing/happy');
    expect(compMeta.blueprint).toBe(CHAIN_BP);
  });

  test('Gate 0 and Gate 12 replay against the same census; planned pages match the census', () => {
    stageChain();
    const finalizeOut = path.join(COMP_RECORDING, 'finalize', 'output');
    const census = readLandingCensus(HAPPY_DELIV);

    const gate0 = Bun.spawnSync({
      cmd: [
        'bun', path.join(chainSourceRoot, '.claude/skills/_shared/scripts/family-membership.ts'), 'check',
        '--compositions', finalizeOut,
        '--landing-census', HAPPY_DELIV,
        '--offer-slug', COMP_PROJECT,
      ],
      cwd: chainSourceRoot,
      stdout: 'pipe',
      stderr: 'pipe',
    });
    expect(gate0.exitCode, `Gate 0 replay stderr: ${gate0.stderr.toString()}`).toBe(0);

    const gate12 = Bun.spawnSync({
      cmd: [
        'bun', path.join(chainSourceRoot, '.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js'),
        path.join(finalizeOut, 'custom', 'landing-page.json'),
        HAPPY_DELIV,
        COMP_MAP_SRC,
        finalizeOut,
        '-',
        '--landing-census', HAPPY_DELIV,
        '--offer-slug', COMP_PROJECT,
      ],
      cwd: chainSourceRoot,
      stdout: 'pipe',
      stderr: 'pipe',
    });
    expect(gate12.exitCode, `Gate 12 replay stderr: ${gate12.stderr.toString()}`).toBe(0);

    const planYaml = yaml.load(fs.readFileSync(path.join(COMP_RECORDING, 'prep', 'output', '_composition-plan.yaml'), 'utf8')) as {
      plan?: {
        custom_pages?: { pages?: { slug: string; url: string }[] };
        template_types?: { count?: number };
        secondary_pages?: { pages?: string[] };
      };
    };
    const plan = planYaml.plan ?? {};
    const custom = plan.custom_pages?.pages ?? [];
    const kebab = (name: string): string => name.toLowerCase().replace(/\(.*\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    expect(custom.map((page) => [page.slug, page.url])).toEqual([['landing-page', '/offer-a']]);
    const composition = JSON.parse(fs.readFileSync(path.join(finalizeOut, 'custom', 'landing-page.json'), 'utf8')) as {
      sections: { content_source?: string | string[] }[];
    };
    const sources: string[] = composition.sections.flatMap((section) => section.content_source ?? []);
    expect([...new Set(sources)].sort()).toEqual(census.sections.map(kebab).sort());
    expect((plan.secondary_pages?.pages ?? []).sort()).toEqual(census.legalPages.map((page) => page.file.replace(/\.md$/, '')).sort());
    expect(plan.template_types?.count ?? 0).toBe(0);
  });
});

const FIXTURES = path.resolve(import.meta.dir, 'fixtures', 'client-voice-spine');
const PITCH_RECORDINGS = path.join(FIXTURES, 'recordings', 'stage-4-pitch');

// ---------------------------------------------------------------------------
// Recorded-file types and checkers
// ---------------------------------------------------------------------------

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

interface AllowlistEntry {
  name: string;
  owner: string;
  source: string;
}

interface ManifestEntry {
  id: string;
  path: string;
}

interface SourceManifest {
  entries: ManifestEntry[];
}

interface ContentBlock {
  type?: string;
  text?: string;
}

interface ChildLine extends TranscriptEntry {
  message?: { model?: string; content?: string | ContentBlock[] };
}

interface HandoffFile {
  inputs: { [key: string]: Json };
}

// Case-sensitive, word-bounded: short all-caps names that would otherwise match inside words.
const RETIRED_ACRONYMS: readonly string[] = ['SPO', 'PAS'];

// Case-insensitive substring names. The library filename is joined from parts so cleanup greps stay clean.
const RETIRED_PHRASES: readonly string[] = [
  ['joanna', 'wiebe', 'methodology'].join('-'),
  'Trojan Horse',
  'Russian Doll',
  'Citation Nugget',
  'Entity Anchoring',
  'Bursty',
  'Token Proximity',
  'Simulated Specificity',
  'Double Duty',
  '45 words',
  '21+ words',
  'vectorized',
  '12 principles',
  'Rule of One',
  'Seven Sweeps',
];

function retiredNameHits(text: string): string[] {
  const lower = text.toLowerCase();
  const phraseHits = RETIRED_PHRASES.filter((name) => lower.includes(name.toLowerCase()));
  const acronymHits = RETIRED_ACRONYMS.filter((name) => new RegExp(`\\b${name}\\b`).test(text));
  return [...acronymHits, ...phraseHits];
}

const AGENCY_SOURCE_ROOT = '.spec/shared/business/';

function agencySourceFile(source: string): string {
  return source.replace(/^\//, '').replace(/[#:].*$/, '');
}

function ownershipErrors(
  allowlist: readonly AllowlistEntry[],
  agencyFiles: readonly string[],
  manifest: SourceManifest,
): string[] {
  return allowlist.flatMap((entry): string[] => {
    if (entry.owner === 'agency') {
      const file = agencySourceFile(entry.source);
      if (!file.startsWith(AGENCY_SOURCE_ROOT)) {
        return [`${entry.name}: agency source ${entry.source} is not under ${AGENCY_SOURCE_ROOT}`];
      }
      return agencyFiles.includes(file.slice(AGENCY_SOURCE_ROOT.length))
        ? []
        : [`${entry.name}: agency source ${entry.source} names no file in the recorded business snapshot`];
    }
    if (entry.owner === 'prospect') {
      return manifest.entries.some((m) => entry.source.includes(m.id) || entry.source.includes(m.path))
        ? []
        : [`${entry.name}: prospect source ${entry.source} matches no manifest entry id or path`];
    }
    return [`${entry.name}: owner ${entry.owner} is neither agency nor prospect`];
  });
}

function normalizeDir(p: string): string {
  return p.replace(/^\.?\//, '').replace(/\/*$/, '/');
}

// ---------------------------------------------------------------------------
// Recording readers (JSON is parsed once, here, into declared types)
// ---------------------------------------------------------------------------

function recordingDir(caseName: string): string {
  const dir = path.join(PITCH_RECORDINGS, caseName);
  if (!fs.existsSync(dir)) {
    throw new Error(`stage 4 pitch recording missing: ${dir} (blocking: run scripts/capture-stage-4-pitch.ts --case ${caseName})`);
  }
  return dir;
}

function readRecordedText(caseName: string, rel: string): string {
  const file = path.join(recordingDir(caseName), rel);
  if (!fs.existsSync(file)) throw new Error(`stage 4 pitch recording file missing: ${file}`);
  return fs.readFileSync(file, 'utf8');
}

function readRecordedJson<T>(caseName: string, rel: string): T {
  return JSON.parse(readRecordedText(caseName, rel)) as T;
}

function childLines(caseName: string): ChildLine[] {
  return readRecordedText(caseName, 'transcript-child.jsonl')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as ChildLine);
}

function assistantText(lines: readonly ChildLine[]): string {
  return lines
    .filter((line) => line.type === 'assistant')
    .flatMap((line): string[] => {
      const content = line.message?.content;
      if (typeof content === 'string') return [content];
      return (content ?? []).flatMap((block) => (block.type === 'text' && block.text !== undefined ? [block.text] : []));
    })
    .join('\n');
}

function filesUnder(root: string): string[] {
  return fs.readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)));
}

function singleDispatch(caseName: string): SkillDispatchRecord {
  const session = readRecordedJson<SessionRecord>(caseName, 'session.json');
  expect(session.dispatches.length).toBe(1);
  return session.dispatches[0];
}

function parseAllowlist(artifact: { [key: string]: Json }): AllowlistEntry[] {
  const raw = artifact.proper_noun_allowlist;
  if (!Array.isArray(raw)) throw new Error('proper_noun_allowlist is not an array');
  return raw.map((item): AllowlistEntry => {
    if (
      typeof item !== 'object' || item === null || Array.isArray(item)
      || typeof item.name !== 'string' || typeof item.owner !== 'string' || typeof item.source !== 'string'
    ) {
      throw new Error(`malformed proper_noun_allowlist entry: ${JSON.stringify(item)}`);
    }
    return { name: item.name, owner: item.owner, source: item.source };
  });
}

function isNonEmpty(value: Json): boolean {
  if (value === null) return false;
  if (typeof value === 'string') return value.trim() !== '';
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'object') return Object.keys(value).length > 0;
  return true;
}

// ---------------------------------------------------------------------------
// Fail-first: the checkers must flag bad input
// ---------------------------------------------------------------------------

describe('spine checkers', () => {
  test('retiredNameHits flags a retired name in synthetic text', () => {
    expect(retiredNameHits('Run the Seven Sweeps pass over the draft.')).toContain('Seven Sweeps');
  });

  test('retiredNameHits matches acronyms case-sensitively on word boundaries only', () => {
    expect(retiredNameHits('Use the PAS frame.')).toEqual(['PAS']);
    expect(retiredNameHits('a spot of paste and a passage')).toEqual([]);
  });

  test('retiredNameHits flags the retired library filename', () => {
    expect(retiredNameHits(`read ${['joanna', 'wiebe', 'methodology'].join('-')}.md`).length).toBe(1);
  });

  test('ownershipErrors rejects a prospect entry sourced from the agency business folder', () => {
    const errors = ownershipErrors(
      [{ name: 'Dana Kessler', owner: 'prospect', source: '.spec/shared/business/business/info.md' }],
      ['business/info.md'],
      { entries: [{ id: 'record-business-info', path: '.spec/workspaces/pitch/hollow-brook/prospect/business/business/info.md' }] },
    );
    expect(errors.length).toBe(1);
  });

  test('ownershipErrors accepts well-sourced agency and prospect entries', () => {
    const manifest: SourceManifest = { entries: [{ id: 'discovery-notes', path: '.spec/workspaces/pitch/hollow-brook/prospect/notes.md' }] };
    expect(ownershipErrors(
      [
        { name: 'Ellis Grant', owner: 'agency', source: '/.spec/shared/business/business/info.md#Founded' },
        { name: 'Dana', owner: 'prospect', source: 'discovery-notes' },
      ],
      ['business/info.md'],
      manifest,
    )).toEqual([]);
  });

  test('ownershipErrors rejects an unknown owner and an agency source outside the business folder', () => {
    const errors = ownershipErrors(
      [
        { name: 'A', owner: 'client', source: 'x' },
        { name: 'B', owner: 'agency', source: '.spec/workspaces/pitch/hollow-brook/prospect/notes.md' },
      ],
      [],
      { entries: [] },
    );
    expect(errors.length).toBe(2);
  });

  const writeTree = (files: Readonly<Record<string, string>>): string => {
    const dir: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'client-voice-spine-review-')));
    tmpRoots.push(dir);
    for (const [rel, text] of Object.entries(files)) writeText(path.join(dir, rel), text);
    return dir;
  };
  const findingKinds = (lane: ReviewLane, before: string, after: string): string[] =>
    compareLane(recordLane(lane, before), recordLane(lane, after)).map((finding) => finding.kind);

  test('REVIEW_PLANTS apply once to every stage-4 recording and miss the acceptable file', () => {
    for (const lane of REVIEW_LANES) {
      const plants: LanePlants = REVIEW_PLANTS[lane];
      const source: Record<string, string> = stage4Files(lane);
      const planted: Record<string, string> = applyReviewPlants(plants, source);
      expect(plants.plants.some((plant) => plant.file === plants.acceptable_file && plants.acceptable_section === undefined), lane).toBe(false);
      expect(acceptableUnchanged(plants, source, planted), lane + ' acceptable file').toBe(true);
    }
  });

  test('pin-test packets preserve the committed plants and keep judged coverage out of text checks', () => {
    for (const lane of REVIEW_LANES) {
      const plants: LanePlants = parseLanePlants(JSON.parse(JSON.stringify(REVIEW_PLANTS[lane])), lane);
      expect(plants).toEqual(REVIEW_PLANTS[lane]);
      expect(plantResults(plants, {}).some((result) => result.plant.expect.kind === 'judged')).toBe(false);
    }
  });

  test('applyReviewPlants throws on a missing or repeated anchor', () => {
    const plant: ReviewPlant = { kind: 'sense', file: 'a.md', find: 'anchor', replace: 'x', expect: { kind: 'gone', text: 'x' } };
    const lane: LanePlants = { lane: 'landing', acceptable_file: 'b.md', plants: [plant], extra_files: {} };
    expect(() => applyReviewPlants(lane, { 'a.md': 'no match here' })).toThrow('occurs 0 times');
    expect(() => applyReviewPlants(lane, { 'a.md': 'anchor and anchor' })).toThrow('occurs 2 times');
    expect(() => applyReviewPlants(lane, { 'c.md': 'anchor' })).toThrow('is not in the landing files');
  });

  test('compareLane website flags a mutated approved span', () => {
    const planted: Record<string, string> = applyReviewPlants(REVIEW_PLANTS.website, stage4Files('website'));
    const approved: ReviewPlant = REVIEW_PLANTS.website.plants.find(isApprovedPlant) as ReviewPlant;
    const mutated: Record<string, string> = { ...planted, [approved.file]: planted[approved.file].replace('$135', '$125') };
    expect(mutated[approved.file]).not.toBe(planted[approved.file]);
    expect(findingKinds('website', writeTree(planted), writeTree(planted))).toEqual([]);
    expect(findingKinds('website', writeTree(planted), writeTree(mutated))).toContain('approved_text_changed');
  });

  test('compareLane pitch flags a changed structured field', () => {
    const text: string = stage4Files('pitch')['pitch-copy.json'];
    const doc = JSON.parse(text) as { sections: { clip_kind: string }[] };
    const changed: string = JSON.stringify({ ...doc, sections: doc.sections.map((section, index) => (index === 0 ? { ...section, clip_kind: 'outro' } : section)) });
    const file = (content: string): string => path.join(writeTree({ 'pitch-copy.json': content }), 'pitch-copy.json');
    expect(findingKinds('pitch', file(text), file(text))).toEqual([]);
    expect(findingKinds('pitch', file(text), file(changed))).toContain('structured_field_changed');
  });

  test('plantResults fails a gone check when the planted claim is reinserted', () => {
    const plants: LanePlants = REVIEW_PLANTS.website;
    const claim: ReviewPlant = plants.plants.find((plant) => plant.kind === 'unsupported_claim') as ReviewPlant;
    const source: Record<string, string> = stage4Files('website');
    const claimOk = (files: Record<string, string>): boolean =>
      plantResults(plants, files).filter((result) => result.plant === claim).every((result) => result.ok);
    expect(claimOk(source)).toBe(true);
    expect(claimOk(applyReviewPlants(plants, source))).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Stage 4 write (pitch-writing-brief): blocking replay, never skips
// ---------------------------------------------------------------------------

describe('stage 4 write (pitch-writing-brief): accept recording', () => {
  const CASE = 'accept';
  const transcriptPath: string = path.join(recordingDir(CASE), 'transcript-child.jsonl');
  const dispatch = memoized(() => singleDispatch(CASE));
  const transcriptLines = memoized(() => childLines(CASE));
  const transcriptText = memoized(() => readRecordedText(CASE, 'transcript-child.jsonl'));
  const handoff = memoized(() => readRecordedJson<HandoffFile>(CASE, 'handoff.json'));
  const artifact = memoized(() => readRecordedJson<{ [key: string]: Json }>(CASE, 'output/pitch-copy.json'));
  const allowlist = memoized(() => parseAllowlist(artifact()));

  test('session.json has exactly one write-draft-pitch-copy dispatch', () => {
    expect(dispatch().skill).toBe('write-draft-pitch-copy');
  });

  test('the child ran at claude-sonnet-5-5 / high', () => {
    const tier = checkChildTier(
      { ...dispatch(), child_transcript_path: transcriptPath },
      { path: transcriptPath, entries: transcriptLines() },
      { model: 'claude-sonnet-5-5', effort: 'high' },
    );
    expect(tier).toEqual({ pass: true, failure: null });
  });

  test('the child transcript names no retired method', () => {
    expect(retiredNameHits(transcriptText())).toEqual([]);
  });

  test('handoff binds the agency business folder and carries no brand_voice', () => {
    const { inputs } = handoff();
    expect(normalizeDir(String(inputs.business_data_path))).toBe(AGENCY_SOURCE_ROOT);
    expect(Object.keys(inputs)).not.toContain('brand_voice');
  });

  test('output/pitch-copy.json carries markdownFields, copy and a non-empty allowlist', () => {
    expect(Array.isArray(artifact().markdownFields)).toBe(true);
    const copyFields = Object.keys(artifact()).filter(
      (key) => key !== 'markdownFields' && key !== 'proper_noun_allowlist' && isNonEmpty(artifact()[key]),
    );
    expect(copyFields.length).toBeGreaterThan(0);
    expect(allowlist().length).toBeGreaterThan(0);
  });

  test('allowlist owners and sources resolve against the recorded inputs', () => {
    const agencyFiles = filesUnder(path.join(recordingDir(CASE), 'inputs', 'business'));
    const manifest = readRecordedJson<SourceManifest>(CASE, 'inputs/source-manifest.json');
    expect(ownershipErrors(allowlist(), agencyFiles, manifest)).toEqual([]);
    expect(allowlist().some((entry) => entry.owner === 'agency')).toBe(true);
  });
});

describe('stage 4 write (pitch-writing-brief): missing-prospect-noun recording', () => {
  const CASE = 'missing-prospect-noun';

  test('no pitch-copy.json was written', () => {
    expect(fs.existsSync(path.join(recordingDir(CASE), 'output', 'pitch-copy.json'))).toBe(false);
  });

  test('the halt MISSING_PITCH_SOURCE_EVIDENCE is reported', () => {
    const logPath = path.join(recordingDir(CASE), 'log.md');
    const reported = fs.existsSync(logPath)
      ? fs.readFileSync(logPath, 'utf8')
      : assistantText(childLines(CASE));
    expect(reported).toContain('MISSING_PITCH_SOURCE_EVIDENCE');
  });
});

describe('website wireframe briefs', () => {
  test('website/happy prep specs carry the input briefs and section lists without SEO copies', () => {
    const wireframes = readWireframes(path.join(websiteRoot, 'inputs', 'wireframes'));
    const specDir: string = path.join(WEB_WS, WEB_SPEC_DIR);
    const specs: string[] = fs.readdirSync(specDir).filter((file: string) => file.endsWith('.yaml') && !file.startsWith('_') && file !== 'internal-links.yaml');
    expect(specs.length).toBeGreaterThan(0);
    for (const file of specs) {
      const spec: CarriedSpec = yaml.load(fs.readFileSync(path.join(specDir, file), 'utf8')) as CarriedSpec;
      expectCarriedSpec(spec, joinRoute(wireframes, spec.route));
      expect(spec.inputs, spec.route).not.toHaveProperty('seo');
    }
  });
});

// Spine-start validation (client-voice-spine-trim T5): every committed
// capture input the spine replays passes the owning skill's existing prep
// validator at suite start, so a tampered input copy fails loud here before
// any stage runs. Inputs with no existing validator are ledgered in the
// leaf report, never validated by new machinery.
describe('spine start: committed capture inputs pass their existing validators', () => {
  // research lane input: website/business plus the empty/refresh seeds are
  // folder shapes with no validator; the artifact prep consumes downstream
  // is the built voc/research.md, validated by write-research-voc's own
  // check script. Every replay case keeps its final voc copy as
  // research-after.md.
  test('check-voc-research accepts every committed research case output', () => {
    for (const name of ['build', 'reuse', 'refresh', 'empty'] as const) {
      const result: RunResult = runScript(repoRoot, CHECK_VOC, [researchFile(name, 'after')]);
      expectOk(result, 'check-voc-research ' + name);
    }
  });

  // local lane input: the s1 facts/local.md every prep step reads, validated
  // by write-research-voc's own check script.
  test('check-local-facts accepts the committed s1 facts file', () => {
    const result: RunResult = runScript(repoRoot, CHECK_FACTS, [localBusiness('s1', 'facts', 'local.md')]);
    expectOk(result, 'check-local-facts s1');
    expect(result.stdout.trim()).toBe('usable');
  });

  // satellite lane input: the committed seed tree is validated by the owning
  // skill's existing prep script prepare-briefs.ts, run at start on a fresh
  // placement, before any lane replays it.
  test('prepare-briefs accepts the committed satellite seed', () => {
    const root: string = makeRepo();
    prepare(root);
    expect(preparedBriefs(root).size).toBeGreaterThan(0);
  }, { timeout: 60000 });
});

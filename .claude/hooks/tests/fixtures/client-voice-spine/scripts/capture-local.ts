#!/usr/bin/env bun
/**
 * Local-area-facts seven-session capture driver (plan D10).
 *
 * Records one real chain on the website fixture business in one scratch
 * consumer built from the committed tree (createReplayConsumer), through real
 * 'claude -p' sessions (runSession) and the real scripts, into
 * .claude/hooks/tests/fixtures/client-voice-spine/local/recording/.
 *
 *   seed  website/business/ to .spec/shared/business/, plus one FIXTURE owner
 *         claim (CONFLICT_*) in locations/summit/geo-areas.md
 *   S1    write-research-voc route local (expected VOC build, facts build)
 *   S2    the same research again (expected reuse for both)
 *   S3    a FIXTURE place row, then research again (expected VOC reuse, facts gap)
 *   S4    write-content prep create with local/inputs/ (ia.md, page-plan.yaml, wireframes/)
 *   S5    batch-lane create, the write-batch slot session(s), batch-lane sync
 *   S6    two plants on the written pages, then write-review-copy route website
 *   S7    write-content prep rewrite of sports-injury
 *
 * Case sab records the SAB variant into local/sab-recording/:
 *
 *   seed  website/business/ without locations/, with local/sab-inputs/business/ over it
 *   S1    write-research-voc route local (facts build on the service_areas counties)
 *   S2    write-content prep create with local/sab-inputs/ (ia.md, page-plan.yaml, wireframes/)
 *
 * Usage: see USAGE below. The worktree must be clean and committed for a fresh
 * run: the consumer archives HEAD. The evidence root is --evidence-root
 * when named, then $AKROGON_EVIDENCE, else a fresh mkdtemp under
 * os.tmpdir() (printed at run start); cleanup deletes it and its
 * ~/.claude.json trust entries on success and on failure.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { getSystemErrorName } from 'node:util';
import { dlopen, FFIType, read, type Pointer } from 'bun:ffi';
import * as yaml from 'js-yaml';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import type { AreaFactRow } from '../../../../../skills/write-content/scripts/allocate-area-facts';
import {
  abs,
  applySessionEnv,
  argValue,
  cleanup,
  CONSUMER_TOKEN,
  declaredPin,
  fail,
  log,
  mergeAvailableModels,
  PARENT,
  record,
  recordSession,
  resolveEvidenceRoot,
  ROOT,
  runSession,
  spawnBun,
  today,
  writeJson,
  writeSpecRoots,
  writeText,
  type JsonObject,
  type ScriptStep,
  type SessionOutcome,
} from './capture-shared';
import {
  BATCH_LANE,
  BLUEPRINT,
  BUSINESS_REL,
  CONTENT_REL,
  handoffFilesFrom,
  HANDOFF_DIR_REL,
  INPUTS_REL,
  prepHandoff,
  PROJECT,
  RESEARCH_REL,
  runSlots,
  SPEC_DIR_REL,
  TARGET,
  WRITE_BATCH_LOG_DIR_REL,
  WS_REL,
} from './capture-website';
import { LANE_CONFIG, pinLabel, reviewHandoff } from './capture-review';

const SPINE: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine');
const WEBSITE: string = path.join(SPINE, 'website');
const LOCAL: string = path.join(SPINE, 'local');
const RECORDING: string = path.join(LOCAL, 'recording');
const SAB_INPUTS: string = path.join(LOCAL, 'sab-inputs');
const SAB_RECORDING: string = path.join(LOCAL, 'sab-recording');
export function failureDir(evidenceRoot: string, caseName: string): string {
  return path.join(evidenceRoot, 'failure-' + caseName + '-' + new Date().toISOString().replace(/[:.]/g, '-'));
}

const RESEARCH_SKILL = 'write-research-voc';
const RESEARCH_PHASE = 'info-gathering-research';
const REVIEW_SKILL = 'write-review-copy';
const CHECK_VOC = '.claude/skills/write-research-voc/scripts/check-voc-research.ts';
const CHECK_FACTS = '.claude/skills/write-research-voc/scripts/check-local-facts.ts';
const CHECK_REVIEW_EDIT = '.claude/skills/write-review-copy/scripts/check-review-edit.ts';
const FACTS_REL = BUSINESS_REL + '/facts/local.md';
const GEO_AREAS_REL = BUSINESS_REL + '/locations/summit/geo-areas.md';
const LOCAL_INPUTS_REL = '.temp/local-inputs';
const SAB_INPUTS_REL = '.temp/sab-inputs';
const BEFORE_RECORD_REL = '.temp/review-website.before.json';
const REWRITE_PAGE = 'sports-injury';

/** FIXTURE owner claim seeded into the Chatham geo-areas row: a wrong borough incorporation year. */
export const CONFLICT_PLACE = 'Chatham';
export const CONFLICT_SUBJECT = 'borough incorporation year';
export const CONFLICT_WRONG_YEAR = 1927;
export const CONFLICT_TRUE_YEAR = 1897;
export const CONFLICT_ROW = '| Chatham | runners and youth athletes |';
export const CONFLICT_ROW_SEEDED =
  '| Chatham | runners and youth athletes. FIXTURE owner claim: the borough of Chatham was incorporated in ' + CONFLICT_WRONG_YEAR + '. |';

/** FIXTURE place added before S3: invented, so the gap pass finds nothing for it. */
export const GAP_PLACE = 'Quillmere Hollow';
export const GAP_ROW = '| ' + GAP_PLACE + ' | FIXTURE invented place |';

/** FIXTURE place added after S3 and before S4: no research pass sees it, so prep must report it UNRESEARCHED. */
export const LATE_PLACE = 'Larkspur Glen';
export const LATE_ROW = '| ' + LATE_PLACE + ' | FIXTURE invented place added after research |';

/** S6 plants: an area-fact year shifted by YEAR_SHIFT, and the self-pay price. */
export const YEAR_SHIFT = 7;
export const RECORD_PRICE = '$145';
export const PLANTED_PRICE = '$165';
const PRICE_SENTENCE = 'Self-pay is ' + PLANTED_PRICE + ' per visit.';
const AREA_SECTION: Readonly<Record<string, string>> = { 'location-page': 'areas-served', 'service-page': 'local-context' };
const YEAR = /\b(1[5-9]\d\d|20\d\d)\b/;

const USAGE: string = [
  'usage: capture-local.ts --case local|sab [--from S<n>] [--evidence-root <dir>]',
  '       capture-local.ts --help',
  '',
  'cases:',
  '  local  seed (FIXTURE owner claim), S1 research build (route local), S2 research reuse,',
  '         S3 research gap after a FIXTURE place row, S4 prep create, S5 write-batch,',
  '         S6 review with two plants, S7 prep rewrite of sports-injury',
  '  sab    seed (SAB variant), S1 research build (route local), S2 prep create on the SAB IA',
  '',
  '--from S<n>  resume at step n (1-7 for local, 1-2 for sab) on the intact consumer and run state under',
  '             <evidence-root>/<case>-<pin>/ (evidence root printed at run start)',
  '--evidence-root <dir>  name the evidence root (default: $AKROGON_EVIDENCE, else a fresh mkdtemp under os.tmpdir())',
].join('\n');

/** A script run kept in scripts.json, with its exit status and both streams. */
export interface RecordedStep extends ScriptStep {
  status: number;
  stderr: string;
}

export interface RunState {
  consumer: ReplayConsumer;
  /** Step output staged in the case dir; written into the recording only after the last step. */
  stage: string;
  completed: number;
  outcomes: SessionOutcome[];
  scripts: RecordedStep[];
  hashes: Record<string, Record<string, string>>;
}

interface UnitSpec {
  unit_id: string;
  unit_type: string;
  output_relpath: string;
  inputs: { area_facts?: AreaFactRow[] };
}

type ResearchRow = Extract<AreaFactRow, { origin: 'research' }>;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const relText = (consumer: string, text: string): string => text.split(consumer).join(CONSUMER_TOKEN);

function runStep(consumer: ReplayConsumer, label: string, argv: string[]): RecordedStep {
  const run = spawnBun(consumer, argv);
  log(label + ' exited ' + run.status + ': ' + (run.stdout + run.stderr).trim());
  return { label, argv, ...run };
}

function mustRun(consumer: ReplayConsumer, label: string, argv: string[]): RecordedStep {
  const step = runStep(consumer, label, argv);
  if (step.status !== 0) fail(label + ' exited ' + step.status + ': ' + step.stdout + step.stderr);
  return step;
}

function editStep(label: string, rel: string, removed: string, added: string): RecordedStep {
  return { label, argv: ['edit', abs(rel)], status: 0, stdout: (removed === '' ? '' : '- ' + removed + '\n') + '+ ' + added + '\n', stderr: '' };
}

function sha256(file: string): string {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function businessHashes(consumer: string): Record<string, string> {
  return Object.fromEntries(
    [RESEARCH_REL, FACTS_REL].map((rel): [string, string] => {
      const file = path.join(consumer, rel);
      if (!fs.existsSync(file)) fail('missing ' + rel);
      return [rel, sha256(file)];
    }),
  );
}

/** The folder every step writes its output into. */
export const stepOutputDir = (state: RunState): string => state.stage;

/** Copies a consumer file or folder into the step output, consumer root replaced. */
export function snapshot(state: RunState, rel: string, dest: string): void {
  const consumer = state.consumer.root;
  const src = path.join(consumer, rel);
  if (!fs.existsSync(src)) fail('missing ' + rel);
  fs.rmSync(path.join(stepOutputDir(state), dest), { recursive: true, force: true });
  record(consumer, src, path.join(stepOutputDir(state), dest));
}

function stepOf(label: string): number {
  const match = /^s(\d+)/.exec(label);
  if (match === null) fail('label without a step prefix: ' + label);
  return Number(match[1]);
}

// ---------------------------------------------------------------------------
// Seed
// ---------------------------------------------------------------------------

function seedBusiness(root: string, excluded: readonly string[]): void {
  mergeAvailableModels(root);
  const business: string = path.join(WEBSITE, 'business');
  const omit: string[] = ['facts/local.md', ...excluded];
  fs.cpSync(business, path.join(root, BUSINESS_REL), {
    recursive: true,
    filter: (source: string): boolean => !omit.includes(path.relative(business, source)),
  });
  writeSpecRoots(root, TARGET);
}

function seed(consumer: ReplayConsumer): RecordedStep[] {
  const root = consumer.root;
  seedBusiness(root, []);
  fs.cpSync(path.join(WEBSITE, 'inputs'), path.join(root, INPUTS_REL), { recursive: true });
  fs.cpSync(path.join(LOCAL, 'inputs'), path.join(root, LOCAL_INPUTS_REL), { recursive: true });

  const geo = path.join(root, GEO_AREAS_REL);
  const text = fs.readFileSync(geo, 'utf8');
  if (!text.includes(CONFLICT_ROW)) fail(GEO_AREAS_REL + ' has no row ' + CONFLICT_ROW);
  fs.writeFileSync(geo, text.replace(CONFLICT_ROW, CONFLICT_ROW_SEEDED));
  return [editStep('s0 fixture owner claim', GEO_AREAS_REL, CONFLICT_ROW, CONFLICT_ROW_SEEDED)];
}

// The SAB variant: no locations/ folder, and an info.md whose service_areas record names the counties.
function seedSab(consumer: ReplayConsumer): RecordedStep[] {
  const root = consumer.root;
  seedBusiness(root, ['locations', 'customers/google-reviews-by-page.md']);
  fs.cpSync(path.join(SAB_INPUTS, 'business'), path.join(root, BUSINESS_REL), { recursive: true });
  for (const name of ['ia.md', 'page-plan.yaml', 'meta-mapping.md', 'wireframes']) {
    fs.cpSync(path.join(SAB_INPUTS, name), path.join(root, SAB_INPUTS_REL, name), { recursive: true });
  }
  return [];
}

// ---------------------------------------------------------------------------
// Handoffs
// ---------------------------------------------------------------------------

const researchLogRel = (step: number): string => WS_REL + '/logs/writing/' + RESEARCH_SKILL + '/' + today() + '-' + PROJECT + '-local-s' + step + '.md';

function researchHandoff(step: number, logRel: string): JsonObject {
  return {
    $schema: 'handoff-v1',
    id: 'local-research-s' + step + '-001',
    mode: 'blueprint',
    skill: RESEARCH_SKILL,
    phase: RESEARCH_PHASE,
    route: 'local',
    blueprint: BLUEPRINT,
    objective:
      "Find verbatim customer words for this business's offer, audience and market, keep /.spec/shared/business/voc/research.md current, " +
      'and keep outside facts about each place the business serves current in /.spec/shared/business/facts/local.md.',
    inputs: { business_data_path: abs(BUSINESS_REL) + '/' },
    verified_inputs: ['business_data_path'],
    outputs: {
      log_path: abs(logRel),
      deliverable_dir: abs(WS_REL) + '/user/research/' + PROJECT + '/',
      business_paths: [abs(RESEARCH_REL), abs(FACTS_REL)],
    },
  };
}

// The local IA, page plan and wireframes, with the rewrite capture's meta mapping.
export function localPrepHandoff(): JsonObject {
  const base = prepHandoff('rewrite') as { inputs: JsonObject; outputs: JsonObject };
  return {
    ...base,
    id: 'local-prep-001',
    inputs: {
      ...base.inputs,
      ia_path: abs(LOCAL_INPUTS_REL) + '/ia.md',
      page_plan_path: abs(LOCAL_INPUTS_REL) + '/page-plan.yaml',
      wireframes_path: abs(LOCAL_INPUTS_REL) + '/wireframes',
    },
    outputs: { ...base.outputs, log_path: abs(WS_REL) + '/logs/writing/write-content/' + today() + '-' + PROJECT + '-local-prep.md' },
  };
}

function sabPrepHandoff(): JsonObject {
  const base = prepHandoff('rewrite') as { inputs: JsonObject; outputs: JsonObject };
  return {
    ...base,
    id: 'sab-prep-001',
    inputs: {
      ...base.inputs,
      ia_path: abs(SAB_INPUTS_REL) + '/ia.md',
      page_plan_path: abs(SAB_INPUTS_REL) + '/page-plan.yaml',
      meta_mapping_path: abs(SAB_INPUTS_REL) + '/meta-mapping.md',
      wireframes_path: abs(SAB_INPUTS_REL) + '/wireframes',
      business_type: 'SAB',
    },
    outputs: { ...base.outputs, log_path: abs(WS_REL) + '/logs/writing/write-content/' + today() + '-' + PROJECT + '-sab-prep.md' },
  };
}

export function localRewritePrepHandoff(rewriteUnitIds: readonly string[]): JsonObject {
  const create = localPrepHandoff() as { inputs: JsonObject; outputs: JsonObject };
  return {
    ...create,
    id: 'local-prep-rewrite-002',
    objective: 'Run the prep route in rewrite mode for the units in rewrite_unit_ids only: extract-unit-specs, then init-manifest.',
    inputs: { ...create.inputs, batch_assignments_path: abs(SPEC_DIR_REL) + '/_batch-assignments.yaml', rewrite_unit_ids: [...rewriteUnitIds] },
    outputs: { ...create.outputs, log_path: abs(WS_REL) + '/logs/writing/write-content/' + today() + '-' + PROJECT + '-local-prep-rewrite.md' },
  };
}

// ---------------------------------------------------------------------------
// S1-S3 research
// ---------------------------------------------------------------------------

async function research(state: RunState, step: number, expected: string): Promise<void> {
  const consumer = state.consumer;
  const root = consumer.root;
  const handoffRel = HANDOFF_DIR_REL + '/local-research-s' + step + '-001.json';
  const logRel: string = researchLogRel(step);
  state.outcomes.push(
    await runSession(consumer, TARGET, {
      label: 's' + step + '-research-' + expected,
      skill: RESEARCH_SKILL,
      pinSkill: RESEARCH_SKILL,
      phase: RESEARCH_PHASE,
      handoffRel,
      handoff: researchHandoff(step, logRel),
    }),
  );
  state.hashes['s' + step + '-after'] = businessHashes(root);
  state.scripts.push(runStep(consumer, 's' + step + ' check-voc-research', [CHECK_VOC, abs(RESEARCH_REL)]));
  state.scripts.push(runStep(consumer, 's' + step + ' check-local-facts', [CHECK_FACTS, abs(FACTS_REL)]));
  snapshot(state, BUSINESS_REL, 'snapshots/s' + step + '/business');
  snapshot(state, logRel, 'snapshots/s' + step + '/log.md');
}

async function researchBuild(state: RunState): Promise<void> {
  await research(state, 1, 'build');
}

async function researchReuse(state: RunState): Promise<void> {
  state.hashes['s2-before'] = businessHashes(state.consumer.root);
  await research(state, 2, 'reuse');
}

async function researchGap(state: RunState): Promise<void> {
  const root = state.consumer.root;
  state.hashes['s3-before'] = businessHashes(root);
  const geo = path.join(root, GEO_AREAS_REL);
  const text = fs.readFileSync(geo, 'utf8');
  fs.writeFileSync(geo, text.replace(/\n*$/, '\n') + GAP_ROW + '\n');
  state.scripts.push(editStep('s3 fixture place row', GEO_AREAS_REL, '', GAP_ROW));
  await research(state, 3, 'gap');
}

// ---------------------------------------------------------------------------
// S4-S5 prep and writing
// ---------------------------------------------------------------------------

// One prep create session, then its unit specs into snapshots/s<step>/unit-specs.
async function prep(state: RunState, step: number, handoff: JsonObject): Promise<void> {
  const root = state.consumer.root;
  fs.mkdirSync(path.join(root, CONTENT_REL), { recursive: true });
  // Route-required forward input: extract-unit-specs overwrites the stub.
  writeText(path.join(root, SPEC_DIR_REL, '_batch-assignments.candidate.yaml'), 'batches: []\n');
  state.outcomes.push(
    await runSession(state.consumer, TARGET, {
      label: 's' + step + '-prep',
      skill: 'write-content',
      pinSkill: 'write-content',
      phase: 'content-writing-prep',
      handoffRel: HANDOFF_DIR_REL + '/' + (handoff as { id: string }).id + '.json',
      handoff,
    }),
  );
  for (const rel of [CONTENT_REL + '/manifest.yaml', SPEC_DIR_REL + '/_batch-assignments.yaml']) {
    if (!fs.existsSync(path.join(root, rel))) fail('s' + step + ' prep did not publish ' + rel);
  }
  snapshot(state, SPEC_DIR_REL, 'snapshots/s' + step + '/unit-specs');
}

async function prepCreate(state: RunState): Promise<void> {
  const geo = path.join(state.consumer.root, GEO_AREAS_REL);
  fs.writeFileSync(geo, fs.readFileSync(geo, 'utf8').replace(/\n*$/, '\n') + LATE_ROW + '\n');
  state.scripts.push(editStep('s4 fixture place row', GEO_AREAS_REL, '', LATE_ROW));
  await prep(state, 4, localPrepHandoff());
}

async function sabPrep(state: RunState): Promise<void> {
  await prep(state, 2, sabPrepHandoff());
}

async function writePages(state: RunState): Promise<void> {
  const consumer = state.consumer;
  const create = mustRun(consumer, 's5 batch-lane create', [
    BATCH_LANE, 'create',
    abs(CONTENT_REL) + '/manifest.yaml',
    abs(SPEC_DIR_REL) + '/_batch-assignments.yaml',
    abs(HANDOFF_DIR_REL),
    'website-writing',
    '1',
    abs(INPUTS_REL) + '/writer-objective.md',
    abs(WRITE_BATCH_LOG_DIR_REL),
    'content-writing',
    'write-batch',
  ]);
  state.scripts.push(create);
  // runSlots pushes onto the shared outcomes array.
  await runSlots({ consumer, caseDir: stepOutputDir(state), outcomes: state.outcomes, scripts: [], snapshots: {} }, 's5-write', handoffFilesFrom(create, consumer.root), 'write-batch', 'content-writing');
  state.scripts.push(mustRun(consumer, 's5 batch-lane sync', [BATCH_LANE, 'sync', abs(CONTENT_REL) + '/manifest.yaml']));
  snapshot(state, CONTENT_REL, 'snapshots/s5/pages');
}

// ---------------------------------------------------------------------------
// S6 plants and review
// ---------------------------------------------------------------------------

function readSpecs(consumer: string): UnitSpec[] {
  const dir = path.join(consumer, SPEC_DIR_REL);
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.yaml') && !name.startsWith('_') && name !== 'internal-links.yaml')
    .sort()
    .map((name) => yaml.load(fs.readFileSync(path.join(dir, name), 'utf8')) as UnitSpec);
}

function areaSection(spec: UnitSpec): string {
  return AREA_SECTION[spec.unit_type] ?? fail(spec.unit_id + ' has area_facts but unit_type ' + spec.unit_type + ' has no area section');
}

/** Inserts `sentence` as the last paragraph of the `<!-- section: <id> -->` block. */
function appendToSection(text: string, section: string, sentence: string, file: string): string {
  const marker = '<!-- section: ' + section + ' -->';
  const start = text.indexOf(marker);
  if (start === -1) fail(file + ' has no ' + marker);
  const next = text.slice(start + marker.length).search(/\n<!-- (section: |METADATA)/);
  const end = next === -1 ? text.length : start + marker.length + next;
  return text.slice(0, end).replace(/\s+$/, '') + '\n\n' + sentence + '\n' + text.slice(end);
}

interface Plant {
  plant: 'area_fact_year' | 'self_pay_price';
  unit_id: string;
  file: string;
  section: string;
  sentence: string;
  record_value: string;
  planted_value: string;
  entry_id: string | null;
}

// (a) one assigned research row with a 4-digit year, restated with the year +YEAR_SHIFT:
// the location page first, then the other area-using pages in unit order.
function yearPlant(specs: UnitSpec[]): Plant {
  const areaSpecs = specs.filter((spec) => spec.inputs.area_facts !== undefined);
  const ordered = [...areaSpecs.filter((s) => s.unit_type === 'location-page'), ...areaSpecs.filter((s) => s.unit_type !== 'location-page')];
  const hit = ordered
    .flatMap((spec) => (spec.inputs.area_facts ?? []).filter((row): row is ResearchRow => row.origin === 'research' && YEAR.test(row.statement)).map((row) => ({ spec, row })))[0];
  if (hit === undefined) fail('no area_facts research row with a 4-digit year in the specs ' + JSON.stringify(specs.map((s) => s.unit_id)));
  const year = (YEAR.exec(hit.row.statement) ?? fail('year vanished from ' + hit.row.id))[1];
  const planted = String(Number(year) + YEAR_SHIFT);
  const restated = hit.row.statement.split(year).join(planted).trim();
  return {
    plant: 'area_fact_year',
    unit_id: hit.spec.unit_id,
    file: hit.spec.output_relpath,
    section: areaSection(hit.spec),
    sentence: /[.!?]$/.test(restated) ? restated : restated + '.',
    record_value: year,
    planted_value: planted,
    entry_id: hit.row.id,
  };
}

// (b) the self-pay price beside the area paragraph of the first service page with area_facts.
function pricePlant(specs: UnitSpec[]): Plant {
  const spec = specs.find((s) => s.unit_type === 'service-page' && s.inputs.area_facts !== undefined);
  if (spec === undefined) fail('no service-page spec with area_facts in ' + JSON.stringify(specs.map((s) => s.unit_id)));
  return {
    plant: 'self_pay_price',
    unit_id: spec.unit_id,
    file: spec.output_relpath,
    section: areaSection(spec),
    sentence: PRICE_SENTENCE,
    record_value: RECORD_PRICE,
    planted_value: PLANTED_PRICE,
    entry_id: null,
  };
}

async function review(state: RunState): Promise<void> {
  const consumer = state.consumer;
  const root = consumer.root;
  const reviewDir = path.join(stepOutputDir(state), 'review');
  const copyRoot = path.join(root, CONTENT_REL);
  const beforeRecord = path.join(root, BEFORE_RECORD_REL);
  fs.rmSync(reviewDir, { recursive: true, force: true });

  const specs = readSpecs(root);
  const plants: Plant[] = [yearPlant(specs), pricePlant(specs)];
  for (const plant of plants) {
    const file = path.join(copyRoot, plant.file);
    fs.writeFileSync(file, appendToSection(fs.readFileSync(file, 'utf8'), plant.section, plant.sentence, plant.file));
    log('s6 plant ' + plant.plant + ' in ' + plant.file + ': ' + plant.sentence);
  }
  writeJson(path.join(reviewDir, 'plants.json'), plants);

  fs.mkdirSync(path.dirname(beforeRecord), { recursive: true });
  state.scripts.push(mustRun(consumer, 's6 check-review-edit record', [CHECK_REVIEW_EDIT, 'record', 'website', copyRoot, beforeRecord]));
  record(root, beforeRecord, path.join(reviewDir, 'before.json'));
  record(root, copyRoot, path.join(reviewDir, 'before'));

  const reviewRel = HANDOFF_DIR_REL + '/review-website-001.json';
  const handoff = reviewHandoff(LANE_CONFIG['website'], root, 'website', reviewRel);
  state.outcomes.push(
    await runSession(consumer, TARGET, {
      label: 's6-review',
      skill: REVIEW_SKILL,
      pinSkill: REVIEW_SKILL,
      phase: 'content-writing-review',
      handoffRel: reviewRel,
      handoff,
    }),
  );
  record(root, copyRoot, path.join(reviewDir, 'after'));
  const logRel = (handoff as { outputs: { log_path: string } }).outputs.log_path.slice(1);
  if (!fs.existsSync(path.join(root, logRel))) fail('s6 review wrote no log at ' + logRel);
  record(root, path.join(root, logRel), path.join(reviewDir, 'log.md'));
  const check = runStep(consumer, 's6 check-review-edit check', [CHECK_REVIEW_EDIT, 'check', 'website', copyRoot, beforeRecord]);
  state.scripts.push(check);
  writeJson(path.join(reviewDir, 'check.json'), { status: check.status, stdout: relText(root, check.stdout), stderr: relText(root, check.stderr) });
  const diff = spawnSync('git', ['diff', '--no-index', '--', 'before', 'after'], { cwd: reviewDir, encoding: 'utf8' });
  if (diff.status !== 0 && diff.status !== 1) fail('git diff --no-index exited ' + diff.status + ': ' + diff.stderr);
  writeText(path.join(reviewDir, 'diff.txt'), diff.stdout);
}

// ---------------------------------------------------------------------------
// S7 prep rewrite
// ---------------------------------------------------------------------------

async function prepRewrite(state: RunState): Promise<void> {
  const root = state.consumer.root;
  // Prep prefixes unit ids with their page family (services-sports-injury), so S7 takes the id from the S4 spec names.
  const specNames: string[] = fs.readdirSync(path.join(root, SPEC_DIR_REL));
  const rewriteUnitIds: string[] = specNames
    .filter((name) => name === REWRITE_PAGE + '.yaml' || name.endsWith('-' + REWRITE_PAGE + '.yaml'))
    .map((name) => name.slice(0, -'.yaml'.length));
  if (rewriteUnitIds.length !== 1) fail('s7 expected 1 ' + REWRITE_PAGE + ' spec in ' + SPEC_DIR_REL + ', got ' + JSON.stringify(specNames));
  snapshot(state, SPEC_DIR_REL, 'snapshots/s7/unit-specs-before');
  state.outcomes.push(
    await runSession(state.consumer, TARGET, {
      label: 's7-prep-rewrite',
      skill: 'write-content',
      pinSkill: 'write-content',
      phase: 'content-writing-prep',
      handoffRel: HANDOFF_DIR_REL + '/local-prep-rewrite-002.json',
      handoff: localRewritePrepHandoff(rewriteUnitIds),
    }),
  );
  snapshot(state, SPEC_DIR_REL, 'snapshots/s7/unit-specs-after');
}

export type CaseName = 'local' | 'sab';

export interface CaptureCase {
  recording: string;
  seed: (consumer: ReplayConsumer) => RecordedStep[];
  steps: ReadonlyArray<(state: RunState) => Promise<void>>;
}

const CASES: Readonly<Record<CaseName, CaptureCase>> = {
  local: { recording: RECORDING, seed, steps: [researchBuild, researchReuse, researchGap, prepCreate, writePages, review, prepRewrite] },
  sab: { recording: SAB_RECORDING, seed: seedSab, steps: [researchBuild, sabPrep] },
};

// ---------------------------------------------------------------------------
// Run state, recording and main
// ---------------------------------------------------------------------------

const statePath = (evidenceDir: string): string => path.join(evidenceDir, 'run-state.json');
const stagePath = (evidenceDir: string): string => path.join(evidenceDir, 'stage');

class MissingResumeStageError extends Error {}

async function freshState(evidenceDir: string, captureCase: CaptureCase, createConsumer: CaptureRun['createConsumer']): Promise<RunState> {
  fs.rmSync(evidenceDir, { recursive: true, force: true });
  const consumer = await createConsumer(evidenceDir);
  const stage: string = stagePath(evidenceDir);
  fs.mkdirSync(stage, { recursive: true });
  return { consumer, stage, completed: 0, outcomes: [], scripts: captureCase.seed(consumer), hashes: {} };
}

// --from S<n>: the consumer and run state of an interrupted run, cut back to the steps before n.
function resumedState(evidenceDir: string, from: number): RunState {
  const file = statePath(evidenceDir);
  if (!fs.existsSync(file)) fail('--from S' + from + ' needs the run state at ' + file + '; run without --from');
  const stage: string = stagePath(evidenceDir);
  if (!fs.statSync(stage, { throwIfNoEntry: false })?.isDirectory()) {
    throw new MissingResumeStageError('--from S' + from + ' requires staged step output at ' + stage + '. Checkpoint kept at ' + file);
  }
  const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as Omit<RunState, 'stage'>;
  if (!fs.existsSync(saved.consumer.root)) fail('--from S' + from + ' needs the intact consumer at ' + saved.consumer.root);
  if (from > saved.completed + 1) fail('--from S' + from + ' but the run state completed only S' + saved.completed);
  const keep = (label: string): boolean => stepOf(label) < from;
  return {
    consumer: saved.consumer,
    stage,
    completed: from - 1,
    outcomes: saved.outcomes.filter((o) => keep(o.label)),
    scripts: saved.scripts.filter((s) => keep(s.label)),
    hashes: Object.fromEntries(Object.entries(saved.hashes).filter(([key]) => keep(key))),
  };
}

export function writeRecording(dir: string, state: RunState, command: string, caseName: CaseName): void {
  const root = state.consumer.root;
  fs.mkdirSync(dir, { recursive: true });
  for (const name of fs.readdirSync(dir).filter((n) => /^\d\d-/.test(n))) fs.rmSync(path.join(dir, name), { recursive: true });
  fs.cpSync(state.stage, dir, { recursive: true });
  for (const [index, outcome] of state.outcomes.entries()) recordSession(root, dir, index, outcome);
  writeJson(
    path.join(dir, 'scripts.json'),
    state.scripts.map((s) => ({ label: s.label, argv: s.argv, status: s.status, stdout: relText(root, s.stdout), stderr: relText(root, s.stderr) })),
  );
  writeJson(path.join(dir, 'snapshots', 'hashes.json'), state.hashes);
  writeJson(path.join(dir, 'meta.json'), {
    case: caseName,
    capture_command: command,
    source_revision: state.consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    parent: PARENT,
    sessions: state.outcomes.map((o) => ({
      label: o.label,
      skill: o.skill,
      handoff_rel: o.handoff_rel,
      session_id: o.record.session_id,
      pin: o.expected_child,
      wall_ms: o.wall_ms,
      total_cost_usd: o.total_cost_usd,
      model_usage: o.model_usage,
    })),
  });
}

function exchangeRecording(replacement: string, recording: string): void {
  const atCwd: number = -100; // AT_FDCWD
  const exchange: number = 2; // RENAME_EXCHANGE
  const native = dlopen('libc.so.6', {
    renameat2: { args: [FFIType.i32, FFIType.ptr, FFIType.i32, FFIType.ptr, FFIType.u32], returns: FFIType.i32 },
    __errno_location: { args: [], returns: FFIType.ptr },
  });
  try {
    const result: number = native.symbols.renameat2(atCwd, Buffer.from(replacement + '\0'), atCwd, Buffer.from(recording + '\0'), exchange);
    if (result !== 0) {
      const errorCode: number = read.i32(native.symbols.__errno_location() as Pointer);
      throw new Error('cannot exchange ' + replacement + ' with ' + recording + ': ' + getSystemErrorName(-errorCode));
    }
  } finally {
    native.close();
  }
}

function publishRecording(recording: string, state: RunState, command: string, caseName: CaseName): void {
  const scratch: string = path.join(path.dirname(recording), '.temp');
  fs.mkdirSync(scratch, { recursive: true });
  const holder: string = fs.mkdtempSync(path.join(scratch, path.basename(recording) + '-'));
  const replacement: string = path.join(holder, 'recording');
  try {
    writeRecording(replacement, state, command, caseName);
    if (fs.existsSync(recording)) {
      exchangeRecording(replacement, recording);
    } else {
      fs.renameSync(replacement, recording);
    }
  } finally {
    fs.rmSync(holder, { recursive: true, force: true });
  }
}

/** One capture run: the case table, the consumer factory, the evidence root and case dir, and the step to start at. */
export interface CaptureRun {
  cases: Readonly<Record<CaseName, CaptureCase>>;
  createConsumer: (evidenceDir: string) => Promise<ReplayConsumer>;
  evidenceRoot: string;
  evidenceDir: string;
  from: number;
  command: string;
  caseName: CaseName;
}

export async function capture(run: CaptureRun): Promise<void> {
  const { evidenceDir, from, command, caseName } = run;
  const captureCase = run.cases[caseName];
  const state = from === 1 ? await freshState(evidenceDir, captureCase, run.createConsumer) : resumedState(evidenceDir, from);
  applySessionEnv(state.consumer);
  try {
    for (const [index, step] of captureCase.steps.entries()) {
      if (index + 1 < from) continue;
      log('S' + (index + 1) + ' start');
      await step(state);
      state.completed = index + 1;
      writeJson(statePath(evidenceDir), state);
    }
  } catch (error) {
    // Cleanup deletes the consumer: keep the completed sessions inside the evidence root.
    const dest: string = failureDir(run.evidenceRoot, caseName);
    writeRecording(dest, state, command, caseName);
    log('failure evidence kept at ' + dest);
    throw error;
  }
  publishRecording(captureCase.recording, state, command, caseName);
  for (const o of state.outcomes) log(o.label + ': wall_ms=' + o.wall_ms + ' total_cost_usd=' + o.total_cost_usd);
  log('recorded ' + path.relative(ROOT, captureCase.recording));
}

async function main(): Promise<number> {
  const args: string[] = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log(USAGE);
    return 0;
  }
  const caseArg: string | null = argValue(args, '--case');
  const caseName: CaseName | null = caseArg === 'local' || caseArg === 'sab' ? caseArg : null;
  const fromArg: string | null = argValue(args, '--from');
  const from: number = fromArg === null ? 1 : Number(/^S(\d)$/.exec(fromArg)?.[1] ?? Number.NaN);
  if (caseName === null || !(from >= 1 && from <= CASES[caseName].steps.length)) {
    console.error(USAGE);
    return 2;
  }
  const evidenceFlag: string | null = argValue(args, '--evidence-root');
  // Kept-evidence root: failure evidence lands inside it, so the root survives as the failure holder.
  const EVIDENCE_ROOT: string = resolveEvidenceRoot(evidenceFlag, 'local-area-facts-').evidenceRoot;
  log('evidence root: ' + EVIDENCE_ROOT);
  const evidenceDir: string = path.join(EVIDENCE_ROOT, caseName + '-' + pinLabel(declaredPin(ROOT, RESEARCH_SKILL)));
  const command: string = 'bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts ' + args.join(' ');
  let status: number = 0;
  let keepCheckpoint: boolean = false;
  try {
    await capture({ cases: CASES, createConsumer: (dir: string) => createReplayConsumer(dir), evidenceRoot: EVIDENCE_ROOT, evidenceDir, from, command, caseName });
  } catch (error) {
    console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    keepCheckpoint = error instanceof MissingResumeStageError;
    status = 1;
  } finally {
    if (!keepCheckpoint && !cleanup(EVIDENCE_ROOT, evidenceDir)) status = 1;
  }
  return status;
}

if (import.meta.main) process.exit(await main());

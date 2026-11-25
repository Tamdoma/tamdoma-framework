#!/usr/bin/env bun
/**
 * Website-lane client-voice recording driver.
 *
 * Runs one case of the website writer lane on a scratch consumer built from
 * the committed tree (createReplayConsumer), through real 'claude -p' sessions
 * (launchSkillSession) and the real batch-lane scripts, and records the
 * sessions into .claude/hooks/tests/fixtures/client-voice-spine/website/<case>/.
 *
 *   happy    write-content prep, batch-lane create, write-batch slot dispatch,
 *            batch-lane sync, test-verify route writing
 *   stop     prep without brand/voice.md (expects MISSING_VOICE_SOURCE)
 *   neutral  prep without brand/voice.md, with neutral_draft_approval
 *   no-voc   prep without voc/research.md (expects NO_CUSTOMER_WORDS)
 *   no-voc-approved
 *            prep without voc/research.md, with no_customer_words_approval
 *   refine   design-create-mockup mockup-refine on the recorded happy homepage,
 *            then the write-content apply-change writer sync of its content edits,
 *            then the blueprint's refine coverage run on final.html
 *   repair   gate-repairs emit + batch-lane repair from a FIXTURE finding inside
 *            the refine approved block, then a write-batch slot dispatch
 *   rewrite  create run of the writer and extraction lanes (prep, write-batch,
 *            dev-extract-batch, FIXTURE finalize write-back, approved save,
 *            render), then the saved-source edits and a selected-page rewrite of
 *            sports-injury and summit through the writer lane with sync --units,
 *            a post-sync snapshot, a planted cross-page repeat from pelvic-floor
 *            into sports-injury, a write-review-copy route website review of the
 *            writer dispatch set (check-review-edit record/check --units), then
 *            the extraction rewrite, with sha256 snapshots before and after. Runs alone,
 *            under its own evidence root.
 *   spec-sections
 *            happy's lane (prep, batch-lane create, write-batch slot dispatch,
 *            batch-lane sync, test-verify route writing) on the inputs under
 *            inputs/spec-sections/: an 18-section service wireframe opening on
 *            hero-centered, a hero-minimal privacy wireframe and a short home,
 *            with the business info.md overlay that adds the legal effective
 *            date. Runs alone.
 *   unique-pages
 *            happy's lane on the inputs under inputs/unique-pages/, which
 *            replace the business folder with a FIXTURE pest-control business:
 *            an 18-section bed bug service page that holds its service and
 *            office-city keys, two city_service town pages (New Providence,
 *            Chatham) with their own area facts, and a short home. Prep runs
 *            without voc/research.md, with no_customer_words_approval. Runs alone.
 *   ecommerce
 *            the ecommerce-website prep on the granite-run-supply product
 *            records, the batch writer on the product pages, then a real
 *            write-review-copy route website review. Keeps the product records
 *            under artifacts/business/, the review under review/ and a
 *            deterministic verdict.md of the three purchase facts per page.
 *            Runs alone, under its own evidence root.
 *
 * happy, stop and neutral seed voc/research.md from the committed
 * research/build/01-research/research-after.md (capture-research.ts --case build).
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case <happy|stop|neutral|no-voc|no-voc-approved|refine|repair|rewrite|spec-sections|unique-pages|ecommerce>[+<case>...]
 *     [--evidence-root <dir>]   default: a fresh mkdtemp under os.tmpdir() (rewrite cases get their own prefix)
 *
 * The ecommerce case alone takes, in its own evidence root:
 *     [--records <name>]        seed ecommerce/records/<name>/ as the consumer's products folder
 *     [--prep-only]             end the run after prep (no batch-lane, no writer, no review)
 *     [--page-variant <name>]   write ecommerce/pages/<name>/ over the written pages before the review
 *     [--fixture <name>]        gate-check ecommerce/<name>/ instead of ecommerce/ itself
 * The case dir is ecommerce/good/ for the bare run and ecommerce/<variant>/ for --records and --page-variant.
 *
 * Cases joined with + run in order in one consumer. The prep-only cases
 * (happy, stop, neutral, no-voc, no-voc-approved) reseed the business folder
 * and clear the workspace first, so each records only its own work. refine and
 * repair continue from the earlier cases' live state instead of reseeding from
 * their recordings.
 *
 * The worktree must be clean and committed: the consumer archives HEAD.
 * Cleanup removes the consumer and its ~/.claude.json trust entries on success
 * and on failure, then runs the absence check.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as yaml from 'js-yaml';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import {
  abs,
  applySessionEnv,
  argValue,
  cleanup as cleanupEvidence,
  CONSUMER_TOKEN,
  fail,
  lastAssistantText,
  log,
  mergeAvailableModels,
  PARENT,
  readTranscript,
  record,
  recordSession,
  restore,
  ROOT,
  runBun,
  runSession as runTargetSession,
  spawnBun,
  today,
  writeJson,
  writeSpecRoots,
  writeText,
  writeWorkspaceState,
  type JsonObject,
  type ScriptStep,
  type SessionOutcome,
  type SessionSpec,
  type WorkspaceTarget,
} from './capture-shared';
import { LANE_CONFIG, reviewHandoff } from './capture-review';

// Kept-evidence root: a fresh mkdtemp under os.tmpdir() resolved in main.
// Failure evidence lands inside it, so the root survives as the failure holder.
export function failureDir(evidenceRoot: string, caseName: string): string {
  return path.join(evidenceRoot, 'failure-' + caseName + '-' + new Date().toISOString().replace(/[:.]/g, '-'));
}
const FIXTURE_ROOT: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine/website');
const INPUTS: string = path.join(FIXTURE_ROOT, 'inputs');
const RESEARCH_SOURCE: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine/research/build/01-research/research-after.md');
const TOKENS_SOURCE: string = path.join(ROOT, '.claude/hooks/tests/fixtures/composition-spine/live/design-system/tokens.yaml');

const CASES = ['happy', 'stop', 'neutral', 'no-voc', 'no-voc-approved', 'refine', 'repair', 'rewrite', 'spec-sections', 'unique-pages', 'ecommerce'] as const;
// Cases that build their own consumer state and never chain with another case.
const SOLO_CASES: readonly CaseName[] = ['rewrite', 'spec-sections', 'unique-pages', 'ecommerce'];
type CaseName = (typeof CASES)[number];
const PREP_ONLY_CASES = ['happy', 'stop', 'neutral', 'no-voc', 'no-voc-approved'] as const;
type PrepCaseName = (typeof PREP_ONLY_CASES)[number];
const isPrepCase = (caseName: CaseName): caseName is PrepCaseName => (PREP_ONLY_CASES as readonly string[]).includes(caseName);
// The cases whose create prep runs on prepHandoff: the prep-only cases plus rewrite, spec-sections and unique-pages.
export const PREP_HANDOFF_CASES = [...PREP_ONLY_CASES, 'rewrite', 'spec-sections', 'unique-pages'] as const;
type WriterLaneCase = 'happy' | 'spec-sections' | 'unique-pages';
type PrepHandoffCase = (typeof PREP_HANDOFF_CASES)[number];

// Evidence folder pin per case: the pin of the case's first dispatched skill.
const CASE_PIN: Record<CaseName, string> = {
  happy: 'sonnet-5-5-high',
  stop: 'sonnet-5-5-high',
  neutral: 'sonnet-5-5-high',
  'no-voc': 'sonnet-5-5-high',
  'no-voc-approved': 'sonnet-5-5-high',
  refine: 'opus-5-5-medium',
  repair: 'sonnet-5-5-high',
  rewrite: 'sonnet-5-5-high',
  'spec-sections': 'sonnet-5-5-high',
  'unique-pages': 'sonnet-5-5-high',
  ecommerce: 'sonnet-5-5-high',
};

export const BLUEPRINT = 'local-business-website';
const WORKSPACE = 'website';
export const PROJECT = 'hollow-brook';
export const WS_REL = '.spec/workspaces/' + WORKSPACE;
const WORKSPACE_PARTS: readonly string[] = ['deliverables', 'context', 'logs', 'orchestrator/handoffs'];
export const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
export const INPUTS_REL = '.temp/website-inputs';
export const CONTENT_REL = WS_REL + '/deliverables/writing/pages/' + PROJECT;
export const SPEC_DIR_REL = WS_REL + '/context/writing/' + PROJECT + '/unit-specs';
const MOCKUPS_REL = WS_REL + '/deliverables/design/mockups/' + PROJECT;
const DESIGN_SYSTEM_REL = WS_REL + '/deliverables/design/design-system/' + PROJECT;
export const BUSINESS_REL = '.spec/shared/business';
const VOICE_REL = BUSINESS_REL + '/brand/voice.md';
export const RESEARCH_REL = BUSINESS_REL + '/voc/research.md';
export const WRITE_BATCH_LOG_DIR_REL = WS_REL + '/logs/writing/write-batch';
export const BATCH_LANE = '.claude/skills/_shared/scripts/batch-lane.ts';
const GATE_REPAIRS = '.claude/skills/_shared/scripts/gate-repairs.ts';
const RUN_COVERAGE = '.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts';
const NEUTRAL_APPROVAL = 'operator, 2026-10-09, approved a plain neutral draft for the website fixture run';
const NO_CUSTOMER_WORDS_APPROVAL = (): string => 'operator, ' + today() + ', approved drafting without customer words for the website fixture run';
const VARIANT_FILE = 'variant-01-plain.html';
const REFINE_ROUND = 'round-001';
const REPAIR_GATE_ID = 'website-repair-gate-001';
const SITE_REL = 'website/' + PROJECT + '-site';
const EXTRACT_MANIFEST_REL = WS_REL + '/context/development/' + PROJECT + '/manifest.yaml';
const EXTRACT_ASSIGNMENTS_REL = WS_REL + '/context/development/' + PROJECT + '/_content-batch-assignments.yaml';
const EXTRACT_LOG_DIR_REL = WS_REL + '/logs/development/dev-extract-batch';
const REWRITE_INPUTS_REL = INPUTS_REL + '/rewrite';
const SPEC_SECTIONS_INPUTS_REL = INPUTS_REL + '/spec-sections';
const UNIQUE_PAGES_INPUTS_REL = INPUTS_REL + '/unique-pages';
export const REWRITE_ROUTES: readonly string[] = ['/services/sports-injury/', '/locations/summit/'];
const REWRITE_REVIEW_REL = HANDOFF_DIR_REL + '/review-website-001.json';
const REWRITE_BEFORE_RECORD_REL = WS_REL + '/logs/writing/check-review-edit/rewrite-before.json';
const REWRITE_REVIEW_WRITER_REL = HANDOFF_DIR_REL + '/website-writing-r2-b1.json';
const PLANT_SOURCE_ROUTE = '/services/pelvic-floor/';
const PLANT_TARGET_ROUTE = '/services/sports-injury/';
const PLANT_SECTIONS: readonly string[] = ['what-to-expect', 'service-intro', 'faq'];
const PLANT_SKIPPED_SECTIONS: readonly string[] = ['hero', 'cta'];
// The evidence floor: find-repeated-passages.ts MIN_WORDS, counted the same way.
const PLANT_MIN_WORDS = 12;

export const TARGET: WorkspaceTarget = { workspace: WORKSPACE, blueprint: BLUEPRINT };

// ---------------------------------------------------------------------------
// Ecommerce case (ecommerce-website blueprint, granite-run-supply store)
// ---------------------------------------------------------------------------

export const ECOM_TARGET: WorkspaceTarget = { workspace: WORKSPACE, blueprint: 'ecommerce-website' };
export const ECOM_PROJECT = 'granite-run-supply';
export const ECOM_PRODUCTS_REL = BUSINESS_REL + '/products';
export const ECOM_CONTENT_REL = WS_REL + '/deliverables/writing/pages/' + ECOM_PROJECT;
export const ECOMMERCE_ROOT: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine/ecommerce');
const ECOM_INPUTS_REL = '.temp/ecommerce-inputs';
const ECOM_SPEC_DIR_REL = WS_REL + '/context/writing/' + ECOM_PROJECT + '/unit-specs';
const ECOM_HANDOFF_DIR_REL = HANDOFF_DIR_REL;
const ECOM_PREP_REL = ECOM_HANDOFF_DIR_REL + '/ecommerce-prep-001.json';
const ECOM_REVIEW_REL = ECOM_HANDOFF_DIR_REL + '/review-website-001.json';
const ECOM_PRODUCT_PAGES_REL = ECOM_CONTENT_REL + '/product-pages';
const ECOM_BEFORE_RECORD_REL = '.temp/review-ecommerce.before.json';
const ECOM_REVIEW_STAGE_REL = '.temp/review-ecommerce';
const REVIEW_SKILL = 'write-review-copy';
const CHECK_REVIEW_EDIT = '.claude/skills/write-review-copy/scripts/check-review-edit.ts';
// The three purchase facts every product record carries (plan D2).
const PURCHASE_FACTS: readonly string[] = ['sale_quantity', 'storage_handling', 'bundle_fulfilment'];
const METADATA_MARKER = '<!-- METADATA -->';
const ECOM_REQUIRED_FILES: readonly string[] = [
  'business/products/catalog-overview.md',
  'business/business/info.md',
  'business/brand/voice.md',
  'inputs/ia/ia.md',
  'inputs/meta-mapping.md',
  'inputs/writer-objective.md',
];
const ECOM_REQUIRED_DIRS: readonly string[] = ['inputs/wireframes'];

/** The ecommerce case's product flags; every other case rejects them. */
export interface EcomOptions {
  records: string | null;
  prepOnly: boolean;
  pageVariant: string | null;
  fixture: string | null;
}

const NO_ECOM_OPTIONS: EcomOptions = { records: null, prepOnly: false, pageVariant: null, fixture: null };

interface EcomRecording {
  command: string;
  review?: { stageDir: string; planted: string[] };
  verdict?: string;
}

interface CaseRun {
  consumer: ReplayConsumer;
  caseDir: string;
  outcomes: SessionOutcome[];
  scripts: ScriptStep[];
  snapshots: Record<string, Record<string, string>>;
  command?: string;
  ecommerce?: EcomRecording;
  plants?: { unit: string; source_unit: string; section: string; sentence: string };
}

// ---------------------------------------------------------------------------
// Ecommerce fixture gate, record and page variants
// ---------------------------------------------------------------------------

/** Fails naming every required fixture path the dir lacks; runs before any launch. */
export function checkEcommerceFixture(dir: string): void {
  const missing: string[] = [...ECOM_REQUIRED_FILES, ...ECOM_REQUIRED_DIRS].filter((rel) => !fs.existsSync(path.join(dir, rel)));
  if (missing.length > 0) fail('ecommerce fixture ' + path.relative(ROOT, dir) + ' is missing ' + missing.join(', '));
}

/** Replaces the consumer's product records with a record variant's tree. */
export function copyEcommerceRecords(consumerRoot: string, variantDir: string): void {
  const overview = path.join(variantDir, 'catalog-overview.md');
  if (!fs.existsSync(variantDir)) fail('no record variant at ' + path.relative(ROOT, variantDir));
  if (!fs.existsSync(overview)) fail('record variant ' + path.relative(ROOT, variantDir) + ' has no catalog-overview.md');
  fs.rmSync(path.join(consumerRoot, ECOM_PRODUCTS_REL), { recursive: true, force: true });
  fs.cpSync(variantDir, path.join(consumerRoot, ECOM_PRODUCTS_REL), { recursive: true });
}

/** Writes each variant page over every written page of the same basename. */
export function applyEcommercePageVariant(consumerRoot: string, variantDir: string): string[] {
  const written: string[] = (fs.readdirSync(path.join(consumerRoot, ECOM_CONTENT_REL), { recursive: true }) as string[])
    .map((name): string => ECOM_CONTENT_REL + '/' + name)
    .filter((rel) => rel.endsWith('.md') && fs.statSync(path.join(consumerRoot, rel)).isFile());
  const applied: string[] = [];
  for (const name of (fs.readdirSync(variantDir) as string[]).filter((n) => n.endsWith('.md')).sort()) {
    const targets: string[] = written.filter((rel) => path.basename(rel) === name);
    if (targets.length === 0) fail('page variant ' + name + ' matches no written page under ' + ECOM_CONTENT_REL);
    for (const target of targets) {
      writeText(path.join(consumerRoot, target), fs.readFileSync(path.join(variantDir, name), 'utf8'));
      applied.push(target);
    }
  }
  return applied.sort();
}

// ---------------------------------------------------------------------------
// Consumer: seeds and state
// ---------------------------------------------------------------------------

function seedEcommerce(consumer: string, options: EcomOptions): void {
  fs.cpSync(path.join(ECOMMERCE_ROOT, 'business'), path.join(consumer, BUSINESS_REL), { recursive: true });
  if (options.records !== null) copyEcommerceRecords(consumer, path.join(ECOMMERCE_ROOT, 'records', options.records));
  fs.cpSync(path.join(ECOMMERCE_ROOT, 'inputs'), path.join(consumer, ECOM_INPUTS_REL), { recursive: true });
  writeSpecRoots(consumer, ECOM_TARGET);
  fs.mkdirSync(path.join(consumer, ECOM_CONTENT_REL), { recursive: true });
  // Route-required forward input: extract-unit-specs overwrites the stub.
  writeText(path.join(consumer, ECOM_SPEC_DIR_REL, '_batch-assignments.candidate.yaml'), 'batches: []\n');
  writeWorkspaceState(consumer, ECOM_TARGET, 'content-writing-prep');
}

function seedConsumer(consumer: string, caseName: CaseName, options: EcomOptions = NO_ECOM_OPTIONS): void {
  if (caseName === 'ecommerce') {
    if (options.pageVariant !== null && !fs.existsSync(path.join(ECOMMERCE_ROOT, 'pages', options.pageVariant))) {
      fail('no page variant at ' + path.relative(ROOT, path.join(ECOMMERCE_ROOT, 'pages', options.pageVariant)));
    }
    seedEcommerce(consumer, options);
    return;
  }
  fs.cpSync(path.join(FIXTURE_ROOT, 'business'), path.join(consumer, BUSINESS_REL), { recursive: true });
  fs.cpSync(INPUTS, path.join(consumer, INPUTS_REL), { recursive: true });
  writeSpecRoots(consumer, TARGET);
  fs.mkdirSync(path.join(consumer, CONTENT_REL), { recursive: true });
  if (caseName === 'refine' || caseName === 'repair') restoreWorkspace(consumer, 'happy');
  if (caseName === 'refine') seedRefineInputs(consumer);
  if (caseName === 'repair') restoreWorkspace(consumer, 'refine');
  if (caseName === 'rewrite') seedRewriteInputs(consumer);
  if (caseName === 'spec-sections') seedSpecSectionsInputs(consumer);
  if (caseName === 'unique-pages') seedUniquePagesInputs(consumer);
  writeWorkspaceState(consumer, TARGET, 'content-writing-prep');
}

// Prep-only cases start from the fixture business and an empty workspace, also
// when chained after another case.
function resetPrepCase(consumer: string, caseName: PrepCaseName): void {
  fs.rmSync(path.join(consumer, BUSINESS_REL), { recursive: true, force: true });
  fs.cpSync(path.join(FIXTURE_ROOT, 'business'), path.join(consumer, BUSINESS_REL), { recursive: true });
  if (caseName === 'stop' || caseName === 'neutral') fs.rmSync(path.join(consumer, VOICE_REL));
  if (caseName === 'happy' || caseName === 'stop' || caseName === 'neutral') {
    if (!fs.existsSync(RESEARCH_SOURCE)) fail('missing ' + path.relative(ROOT, RESEARCH_SOURCE) + '; capture research build first');
    writeText(path.join(consumer, RESEARCH_REL), fs.readFileSync(RESEARCH_SOURCE, 'utf8'));
  }
  for (const part of WORKSPACE_PARTS) fs.rmSync(path.join(consumer, WS_REL, part), { recursive: true, force: true });
  fs.mkdirSync(path.join(consumer, CONTENT_REL), { recursive: true });
  // Route-required forward input: extract-unit-specs overwrites the stub.
  writeText(path.join(consumer, SPEC_DIR_REL, '_batch-assignments.candidate.yaml'), 'batches: []\n');
}

// Earlier recordings seed later cases: the recorded workspace tree is copied
// back with the consumer root restored.
function restoreWorkspace(consumer: string, fromCase: CaseName): void {
  const src = path.join(FIXTURE_ROOT, fromCase, 'artifacts', 'workspaces', WORKSPACE);
  if (!fs.existsSync(src)) fail('missing ' + fromCase + ' recording at ' + path.relative(ROOT, src) + '; capture ' + fromCase + ' first');
  restore(consumer, src, path.join(consumer, WS_REL));
}

function seedRefineInputs(consumer: string): void {
  const refine = path.join(INPUTS, 'refine');
  const mockups = path.join(consumer, MOCKUPS_REL);
  writeText(path.join(mockups, VARIANT_FILE), fs.readFileSync(path.join(refine, VARIANT_FILE), 'utf8'));
  writeText(path.join(mockups, '_variant-assignments.yaml'), fs.readFileSync(path.join(refine, '_variant-assignments.yaml'), 'utf8'));
  writeText(path.join(mockups, '_variant-review', 'summary.json'), fs.readFileSync(path.join(refine, 'summary.json'), 'utf8'));
  writeText(path.join(mockups, '_lens-review', REFINE_ROUND, 'annotations.json'), fs.readFileSync(path.join(refine, 'annotations.json'), 'utf8'));
  writeText(path.join(consumer, DESIGN_SYSTEM_REL, 'tokens.yaml'), fs.readFileSync(TOKENS_SOURCE, 'utf8'));
}

// The create prep publishes the batch candidate; the spec folder must exist.
// The saved-source edits reach the consumer only at the rewrite step.
export function seedRewriteInputs(consumer: string): void {
  writeText(path.join(consumer, RESEARCH_REL), fs.readFileSync(RESEARCH_SOURCE, 'utf8'));
  fs.mkdirSync(path.join(consumer, SPEC_DIR_REL), { recursive: true });
  fs.rmSync(path.join(consumer, REWRITE_INPUTS_REL, 'saved-source'), { recursive: true });
  fs.cpSync(path.join(INPUTS, 'rewrite', 'site'), path.join(consumer, SITE_REL), { recursive: true });
  const extractionInputs: string = path.join(INPUTS, 'rewrite', 'extraction');
  writeText(path.join(consumer, EXTRACT_MANIFEST_REL), fs.readFileSync(path.join(extractionInputs, 'manifest.yaml'), 'utf8'));
  writeText(path.join(consumer, EXTRACT_ASSIGNMENTS_REL), fs.readFileSync(path.join(extractionInputs, '_content-batch-assignments.yaml'), 'utf8'));
}

// The business info.md overlay adds the legal effective date; voc research and the
// route-required batch candidate stub are seeded as for happy.
function seedSpecSectionsInputs(consumer: string): void {
  fs.cpSync(path.join(INPUTS, 'spec-sections', 'business'), path.join(consumer, BUSINESS_REL), { recursive: true });
  writeText(path.join(consumer, RESEARCH_REL), fs.readFileSync(RESEARCH_SOURCE, 'utf8'));
  writeText(path.join(consumer, SPEC_DIR_REL, '_batch-assignments.candidate.yaml'), 'batches: []\n');
}

// The pest-control business replaces the fixture business whole. No voc/research.md is seeded:
// prep runs on no_customer_words_approval. The route-required batch candidate stub is seeded as for happy.
function seedUniquePagesInputs(consumer: string): void {
  fs.rmSync(path.join(consumer, BUSINESS_REL), { recursive: true });
  fs.cpSync(path.join(INPUTS, 'unique-pages', 'business'), path.join(consumer, BUSINESS_REL), { recursive: true });
  writeText(path.join(consumer, SPEC_DIR_REL, '_batch-assignments.candidate.yaml'), 'batches: []\n');
}

function seedHookState(consumer: string): void {
  for (const statePath of [
    path.join(consumer, '.spec/orchestrator/.hook-state.json'),
    path.join(consumer, WS_REL, 'orchestrator/.hook-state.json'),
  ]) {
    if (fs.existsSync(statePath)) fs.rmSync(statePath);
  }
}

// ---------------------------------------------------------------------------
// Handoffs
// ---------------------------------------------------------------------------

export function prepHandoff(caseName: PrepHandoffCase): JsonObject {
  const withVoicePath = caseName === 'happy' || caseName === 'rewrite' || caseName === 'spec-sections' || caseName === 'unique-pages' || caseName === 'no-voc' || caseName === 'no-voc-approved';
  const iaRoot = caseName === 'rewrite' ? REWRITE_INPUTS_REL : caseName === 'spec-sections' ? SPEC_SECTIONS_INPUTS_REL : caseName === 'unique-pages' ? UNIQUE_PAGES_INPUTS_REL : INPUTS_REL;
  const inputs: JsonObject = {
    output_path: abs(CONTENT_REL) + '/',
    ia_path: abs(iaRoot) + '/ia/ia.md',
    wireframes_path: abs(iaRoot) + '/wireframes',
    meta_mapping_path: abs(iaRoot) + '/meta-mapping.md',
    page_plan_path: abs(iaRoot) + '/page-plan.yaml',
    spec_output_path: abs(SPEC_DIR_REL) + '/',
    spec_path: abs(SPEC_DIR_REL) + '/',
    batch_assignments_path: abs(SPEC_DIR_REL) + '/_batch-assignments.candidate.yaml',
    business_data_path: abs(BUSINESS_REL) + '/',
    ...(withVoicePath ? { brand_voice_path: abs(VOICE_REL) } : {}),
    ...(caseName === 'neutral' ? { neutral_draft_approval: NEUTRAL_APPROVAL } : {}),
    ...(caseName === 'no-voc-approved' || caseName === 'unique-pages' ? { no_customer_words_approval: NO_CUSTOMER_WORDS_APPROVAL() } : {}),
    business_type: 'PLB',
    business_scope: 'LOCAL',
    has_ecommerce: false,
    project: PROJECT,
  };
  const verified = ['output_path', 'ia_path', 'wireframes_path', 'meta_mapping_path', 'page_plan_path', 'spec_output_path', 'spec_path', 'batch_assignments_path', 'business_data_path'];
  return {
    $schema: 'handoff-v1',
    id: 'website-' + caseName + '-prep-001',
    mode: 'blueprint',
    skill: 'write-content',
    route: 'prep',
    phase: 'content-writing-prep',
    scope: 'prep',
    blueprint: BLUEPRINT,
    objective: 'Run the prep route only: extract-unit-specs, then init-manifest. Publish _batch-assignments.yaml after batch-lane.ts fit passes.',
    inputs,
    verified_inputs: withVoicePath ? [...verified, 'brand_voice_path'] : verified,
    outputs: {
      deliverable_dir: abs(CONTENT_REL) + '/',
      log_path: abs(WS_REL) + '/logs/writing/write-content/' + today() + '-' + PROJECT + '-' + caseName + '-prep.md',
    },
  };
}

// The ecommerce prep: the product records the store fixture ships, the IA and
// wireframes under the ecommerce inputs, and product-page specs under the store's
// own spec folder. Voice exists, so brand_voice_path is a verified input.
export function ecommercePrepHandoff(): JsonObject {
  const inputs: JsonObject = {
    output_path: abs(ECOM_CONTENT_REL) + '/',
    ia_path: abs(ECOM_INPUTS_REL) + '/ia/ia.md',
    wireframes_path: abs(ECOM_INPUTS_REL) + '/wireframes',
    meta_mapping_path: abs(ECOM_INPUTS_REL) + '/meta-mapping.md',
    spec_output_path: abs(ECOM_SPEC_DIR_REL) + '/',
    spec_path: abs(ECOM_SPEC_DIR_REL) + '/',
    batch_assignments_path: abs(ECOM_SPEC_DIR_REL) + '/_batch-assignments.candidate.yaml',
    business_data_path: abs(BUSINESS_REL) + '/',
    brand_voice_path: abs(VOICE_REL),
    business_type: 'ECOMMERCE',
    business_scope: 'ECOMMERCE',
    has_ecommerce: true,
    project: ECOM_PROJECT,
  };
  return {
    $schema: 'handoff-v1',
    id: 'ecommerce-prep-001',
    mode: 'blueprint',
    skill: 'write-content',
    route: 'prep',
    phase: 'content-writing-prep',
    scope: 'prep',
    blueprint: 'ecommerce-website',
    objective: 'Run the prep route only: extract-unit-specs on the product records, then init-manifest. Publish _batch-assignments.yaml after batch-lane.ts fit passes.',
    inputs,
    verified_inputs: ['output_path', 'ia_path', 'wireframes_path', 'meta_mapping_path', 'spec_output_path', 'spec_path', 'batch_assignments_path', 'business_data_path', 'brand_voice_path'],
    outputs: {
      deliverable_dir: abs(ECOM_CONTENT_REL) + '/',
      log_path: abs(WS_REL) + '/logs/writing/write-content/' + today() + '-' + ECOM_PROJECT + '-prep.md',
    },
  };
}

// Rewrite-mode prep: re-spec the selected units against the published assignments.
function rewritePrepHandoff(rewriteIds: readonly string[]): JsonObject {
  const create = prepHandoff('rewrite') as { inputs: JsonObject; outputs: JsonObject };
  return {
    ...create,
    id: 'website-rewrite-prep-002',
    objective:
      'Run the prep route in rewrite mode for the units in rewrite_unit_ids only: extract-unit-specs, then init-manifest. ' +
      fs.readFileSync(path.join(INPUTS, 'rewrite', 'objective.md'), 'utf8').trim(),
    inputs: {
      ...create.inputs,
      batch_assignments_path: abs(SPEC_DIR_REL) + '/_batch-assignments.yaml',
      rewrite_unit_ids: [...rewriteIds],
    },
    outputs: {
      ...create.outputs,
      log_path: abs(WS_REL) + '/logs/writing/write-content/' + today() + '-' + PROJECT + '-rewrite-prep-rewrite.md',
    },
  };
}

function verifyHandoff(caseName: WriterLaneCase, batchHandoffRel: string, prepHandoffRel: string): JsonObject {
  return {
    $schema: 'handoff-v1',
    id: 'website-' + caseName + '-verify-001',
    mode: 'blueprint',
    skill: 'test-verify',
    blueprint: BLUEPRINT,
    phase: 'content-writing-verify',
    scope: 'writing',
    route: 'writing',
    objective: 'Verify the written website pages cover every required wireframe section and keep proper nouns to the business records.',
    inputs: {
      phase_handoff_path: abs(batchHandoffRel),
      previous_phase_handoff_path: abs(prepHandoffRel),
      proper_noun_evidence_path: abs(BUSINESS_REL) + '/',
    },
    verified_inputs: ['phase_handoff_path', 'previous_phase_handoff_path', 'proper_noun_evidence_path'],
    outputs: {
      log_path: abs(WS_REL) + '/logs/testing/test-verify/' + today() + '-' + PROJECT + '-content-writing-verify.md',
    },
  };
}

interface ManifestUnit { unit_id: string; route: string; path: string }

function homepageUnit(consumer: string): ManifestUnit {
  const manifest = yaml.load(fs.readFileSync(path.join(consumer, CONTENT_REL, 'manifest.yaml'), 'utf8')) as { units?: ManifestUnit[] };
  const unit = (manifest.units ?? []).find((u) => u.route === '/');
  if (unit === undefined) fail('happy manifest has no unit with route /');
  return unit;
}

function refineHandoff(consumer: string): JsonObject {
  const mockups = abs(MOCKUPS_REL);
  return {
    $schema: 'handoff-v1',
    id: 'website-refine-001',
    mode: 'blueprint',
    skill: 'design-create-mockup',
    blueprint: BLUEPRINT,
    phase: 'mockups-refine',
    route: 'mockup-refine',
    objective: 'Apply the pulled client Lens annotations to the chosen homepage variant (refine round 1).',
    inputs: {
      chosen_variant_path: mockups + '/' + VARIANT_FILE,
      annotations_path: mockups + '/_lens-review/' + REFINE_ROUND + '/annotations.json',
      content_path: abs(CONTENT_REL),
      output_path: mockups,
      design_system_path: abs(DESIGN_SYSTEM_REL),
      pages: [homepageUnit(consumer).unit_id],
      client_direction: 'Apply the client annotations only. Keep the layout and section order.',
    },
    verified_inputs: ['chosen_variant_path', 'annotations_path', 'content_path', 'output_path', 'design_system_path'],
    options: {
      parallel_override: {
        reason: 'Single-unit refine of the client-chosen variant; batching does not apply to a one-file refine round',
        authorized_by: 'operator',
        applies_to_round: REFINE_ROUND,
      },
    },
    outputs: {
      deliverable_dir: mockups,
      log_path: abs(WS_REL) + '/logs/design/design-create-mockup/' + today() + '-' + PROJECT + '-refine.md',
    },
  };
}

interface AppliedAnnotations { rounds: { entries: { disposition: string }[] }[] }

// The blueprint's writer sync: one direct apply-change per refined writer page.
function refineSyncHandoff(consumer: string): JsonObject {
  const applied = abs(MOCKUPS_REL) + '/_applied-annotations.json';
  const { rounds } = JSON.parse(fs.readFileSync(path.join(consumer, applied.slice(1)), 'utf8')) as AppliedAnnotations;
  if (!rounds.at(-1)?.entries.some((e) => e.disposition === 'applied_content')) fail('refine recorded no applied_content entry in ' + applied);
  return {
    $schema: 'handoff-v1',
    id: 'website-refine-sync-001',
    mode: 'direct',
    skill: 'write-content',
    phase: 'content-writing-finalize',
    route: 'apply-change',
    objective: 'Write the applied_content entries of refine round 1 into the homepage writer page.',
    inputs: {
      content_path: abs(CONTENT_REL) + '/' + homepageUnit(consumer).path,
      applied_annotations_path: applied,
    },
    verified_inputs: ['content_path', 'applied_annotations_path'],
    outputs: {
      deliverable_dir: abs(CONTENT_REL) + '/',
      log_path: abs(WS_REL) + '/logs/writing/write-content/' + today() + '-' + PROJECT + '-refine-sync.md',
    },
  };
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

const runSession = (consumer: ReplayConsumer, spec: SessionSpec, target: WorkspaceTarget = TARGET): Promise<SessionOutcome> => runTargetSession(consumer, target, spec);

export function handoffFilesFrom(step: ScriptStep, root: string): string[] {
  const files = step.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.endsWith('.json'))
    .map((line) => path.relative(root, line));
  if (files.length === 0) fail(step.label + ' emitted no handoffs: ' + step.stdout);
  return files;
}

// The write-batch and dev-extract-batch pins are sonnet/high, whose pool group starts at slot 6.
function slotSkill(index: number): string {
  return 'meta-batch-slot-' + String(6 + index);
}

export async function runSlots(run: CaseRun, label: string, handoffRels: string[], pinSkill: string, phase: string, target: WorkspaceTarget = TARGET): Promise<void> {
  for (const [index, handoffRel] of handoffRels.entries()) {
    run.outcomes.push(
      await runSession(run.consumer, {
        label: label + '-' + String(index + 1),
        skill: slotSkill(index),
        pinSkill,
        phase,
        handoffRel,
        handoff: null,
      }, target),
    );
  }
}

async function runWriterLane(run: CaseRun, caseName: WriterLaneCase): Promise<void> {
  const root = run.consumer.root;
  const prepRel = HANDOFF_DIR_REL + '/website-' + caseName + '-prep-001.json';
  run.outcomes.push(await runSession(run.consumer, { label: 'prep', skill: 'write-content', pinSkill: 'write-content', phase: 'content-writing-prep', handoffRel: prepRel, handoff: prepHandoff(caseName) }));
  for (const rel of [CONTENT_REL + '/manifest.yaml', SPEC_DIR_REL + '/_batch-assignments.yaml']) {
    if (!fs.existsSync(path.join(root, rel))) fail('prep did not publish ' + rel);
  }

  const create = runBun(run.consumer, 'batch-lane create', [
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
  run.scripts.push(create);
  const batchRels = handoffFilesFrom(create, root);
  await runSlots(run, 'write', batchRels, 'write-batch', 'content-writing');
  run.scripts.push(runBun(run.consumer, 'batch-lane sync', [BATCH_LANE, 'sync', abs(CONTENT_REL) + '/manifest.yaml']));

  const verifyRel = HANDOFF_DIR_REL + '/website-' + caseName + '-verify-001.json';
  run.outcomes.push(await runSession(run.consumer, { label: 'verify', skill: 'test-verify', pinSkill: 'test-verify', phase: 'content-writing-verify', handoffRel: verifyRel, handoff: verifyHandoff(caseName, batchRels[0], prepRel) }));
}

async function runPrepOnly(run: CaseRun, caseName: Exclude<PrepCaseName, 'happy'>): Promise<void> {
  const prepRel = HANDOFF_DIR_REL + '/website-' + caseName + '-prep-001.json';
  run.outcomes.push(await runSession(run.consumer, { label: 'prep', skill: 'write-content', pinSkill: 'write-content', phase: 'content-writing-prep', handoffRel: prepRel, handoff: prepHandoff(caseName) }));
}

async function runRefine(run: CaseRun): Promise<void> {
  const root = run.consumer.root;
  const freshness = runBun(run.consumer, 'check-refine-freshness', [
    '.claude/skills/design-create-mockup/scripts/check-refine-freshness.ts',
    '--variant', abs(MOCKUPS_REL) + '/' + VARIANT_FILE,
    '--variants-dir', abs(MOCKUPS_REL),
  ]);
  run.scripts.push(freshness);
  run.outcomes.push(await runSession(run.consumer, {
    label: 'refine',
    skill: 'design-create-mockup',
    pinSkill: 'design-create-mockup',
    phase: 'mockups-refine',
    handoffRel: HANDOFF_DIR_REL + '/website-refine-001.json',
    handoff: refineHandoff(root),
  }));
  run.outcomes.push(await runSession(run.consumer, {
    label: 'refine-sync',
    skill: 'write-content',
    pinSkill: 'write-content',
    phase: 'mockups-refine',
    handoffRel: HANDOFF_DIR_REL + '/website-refine-sync-001.json',
    handoff: refineSyncHandoff(root),
  }));
  run.scripts.push(runBun(run.consumer, 'refine coverage', [RUN_COVERAGE, '--handoff', abs(HANDOFF_DIR_REL) + '/website-refine-001.json']));
}

async function runRepair(run: CaseRun): Promise<void> {
  const root = run.consumer.root;
  const repairInputs = path.join(INPUTS, 'repair');
  const gateHandoffRel = HANDOFF_DIR_REL + '/' + REPAIR_GATE_ID + '.json';
  const gateHandoff = JSON.parse(fs.readFileSync(path.join(repairInputs, 'gate-handoff.json'), 'utf8')) as { outputs: { log_path: string } };
  writeJson(path.join(root, gateHandoffRel), gateHandoff);
  writeText(path.join(root, gateHandoff.outputs.log_path.slice(1)), fs.readFileSync(path.join(repairInputs, 'gate-log.md'), 'utf8'));

  const runDir = runBun(run.consumer, 'gate-repairs run-dir', [GATE_REPAIRS, 'run-dir', abs(gateHandoffRel)]);
  run.scripts.push(runDir);
  const runDirRel = path.relative(root, runDir.stdout.trim());
  writeText(path.join(root, runDirRel, 'findings.json'), fs.readFileSync(path.join(repairInputs, 'findings.json'), 'utf8'));
  run.scripts.push(runBun(run.consumer, 'gate-repairs emit', [GATE_REPAIRS, 'emit', abs(runDirRel) + '/findings.json', abs(runDirRel) + '/repairs.json']));

  const repair = runBun(run.consumer, 'batch-lane repair', [
    BATCH_LANE, 'repair',
    abs(runDirRel) + '/repairs.json',
    abs(HANDOFF_DIR_REL),
    'website-repair',
    '2',
    abs(INPUTS_REL) + '/writer-objective.md',
    abs(WRITE_BATCH_LOG_DIR_REL),
    'content-writing',
    'write-batch',
    abs(gateHandoffRel),
  ]);
  run.scripts.push(repair);
  await runSlots(run, 'repair', handoffFilesFrom(repair, root), 'write-batch', 'content-writing');
}

// Consumer-relative path -> sha256 of every spec (with internal-links.yaml and
// the writer assignments), writer page, extraction assignments, extracted JSON
// and rendered HTML.
function snapshot(consumer: string): Record<string, string> {
  const sets: Array<[string, RegExp]> = [
    [SPEC_DIR_REL, /./],
    [CONTENT_REL, /\.md$/],
    [EXTRACT_ASSIGNMENTS_REL, /./],
    [SITE_REL + '/src/data', /\.json$/],
    [SITE_REL + '/dist', /\.html$/],
  ];
  const rels = sets.flatMap(([rel, keep]): string[] => {
    const full = path.join(consumer, rel);
    if (fs.statSync(full).isFile()) return [rel];
    return (fs.readdirSync(full, { recursive: true }) as string[])
      .map((name) => rel + '/' + name)
      .filter((file) => keep.test(file) && fs.statSync(path.join(consumer, file)).isFile());
  });
  return Object.fromEntries(
    rels.sort().map((rel): [string, string] => [rel, createHash('sha256').update(fs.readFileSync(path.join(consumer, rel))).digest('hex')]),
  );
}

function extractArgs(round: string): string[] {
  return [
    abs(EXTRACT_MANIFEST_REL),
    abs(EXTRACT_ASSIGNMENTS_REL),
    abs(HANDOFF_DIR_REL),
    'website-extract',
    round,
    abs(REWRITE_INPUTS_REL) + '/extract-objective.md',
    abs(EXTRACT_LOG_DIR_REL),
    'development-data-extraction',
    'dev-extract-batch',
  ];
}

function writerArgs(round: string, objectiveRel: string): string[] {
  return [
    abs(CONTENT_REL) + '/manifest.yaml',
    abs(SPEC_DIR_REL) + '/_batch-assignments.yaml',
    abs(HANDOFF_DIR_REL),
    'website-writing',
    round,
    abs(objectiveRel),
    abs(WRITE_BATCH_LOG_DIR_REL),
    'content-writing',
    'write-batch',
  ];
}

function saveAndRender(run: CaseRun, label: string): void {
  run.scripts.push(runBun(run.consumer, label + ' approved-page-data save', ['.claude/skills/dev-build-astro/scripts/approved-page-data.js', 'save', '--root', SITE_REL + '/src/data']));
  run.scripts.push(runBun(run.consumer, label + ' render', ['node_modules/astro/bin/astro.mjs', 'build', '--root', SITE_REL]));
}

// The writer unit ids at REWRITE_ROUTES: prep picks the ids, the IA fixes the routes.
function rewriteUnitIds(consumer: string): string[] {
  const writer = yaml.load(fs.readFileSync(path.join(consumer, CONTENT_REL, 'manifest.yaml'), 'utf8')) as { units: ManifestUnit[] };
  return REWRITE_ROUTES.map((route) => {
    const ids: string[] = writer.units.filter((u) => u.route === route).map((u) => u.unit_id);
    if (ids.length !== 1) fail('expected 1 writer manifest row at route ' + route + ', got ' + JSON.stringify(ids));
    return ids[0];
  });
}

// Extraction rows whose spec_path is a rewritten writer page.
function extractRewriteIds(consumer: string, rewriteIds: readonly string[]): string[] {
  const writer = yaml.load(fs.readFileSync(path.join(consumer, CONTENT_REL, 'manifest.yaml'), 'utf8')) as { units: ManifestUnit[] };
  const pages = writer.units.filter((u) => rewriteIds.includes(u.unit_id)).map((u) => abs(CONTENT_REL) + '/' + u.path);
  const extract = yaml.load(fs.readFileSync(path.join(consumer, EXTRACT_MANIFEST_REL), 'utf8')) as { units: Array<{ unit_id: string; spec_path: string }> };
  const ids = extract.units.filter((u) => pages.includes(u.spec_path)).map((u) => u.unit_id);
  if (ids.length !== rewriteIds.length) fail('expected ' + rewriteIds.length + ' extraction rows on ' + JSON.stringify(pages) + ', got ' + JSON.stringify(ids));
  return ids;
}

const SECTION_END = /^<!-- (section: \S+|\/section|METADATA) -->$/;
const isBodyLine = (line: string): boolean => {
  const text: string = line.trim();
  return text !== '' && !/^<!--.*-->$/.test(text) && !/^(#|\*\*|-|\|)/.test(text);
};
// A line find-repeated-passages.ts reads as prose: step, bullet and bold lines count.
const isProseLine = (line: string): boolean => {
  const text: string = line.trim();
  return text !== '' && !/^<!--.*-->$/.test(text) && !/^(#|>|\|)/.test(text);
};

// Line indexes of the lines passing `keep` in one `<!-- section: <id> -->` section.
function sectionLines(lines: readonly string[], section: string, keep: (line: string) => boolean): number[] {
  const start: number = lines.findIndex((line) => line.trim() === '<!-- section: ' + section + ' -->');
  if (start === -1) return [];
  const rest: number = lines.slice(start + 1).findIndex((line) => SECTION_END.test(line.trim()));
  const end: number = rest === -1 ? lines.length : start + 1 + rest;
  return lines.map((_, index) => index).filter((index) => index > start && index < end && keep(lines[index]));
}

/**
 * Plants a cross-page repeat the --units evidence lists: a sentence of a source
 * prose line (step and bullet lines included, past a bullet and bold lead-in) with at least PLANT_MIN_WORDS words, no digit, no quote mark, no
 * link and no word of the source title, absent from the target. Sections are
 * searched what-to-expect, service-intro, faq, then every other source section
 * in page order except hero and cta (the hero CTA line is no repeat defect).
 * A sentence on no other writer page (`others`, the target among them) wins;
 * otherwise the first one shared with another page. It is appended to the
 * first body line of the target's what-to-expect, or of its first section with
 * a body line.
 */
export function plantRepeat(source: string, target: string, others: readonly string[], sourceTitle: string): { section: string; sentence: string; target: string } | null {
  const titleWords: ReadonlySet<string> = new Set(sourceTitle.toLowerCase().split(/\W+/).filter((w) => w !== ''));
  const qualifies = (sentence: string): boolean =>
    (sentence.toLowerCase().match(/[a-z']+/g) ?? []).length >= PLANT_MIN_WORDS
    && !/[\d"“\[*]/.test(sentence)
    && !sentence.toLowerCase().split(/\W+/).some((w) => titleWords.has(w))
    && !target.includes(sentence);
  const sectionIds = (lines: readonly string[]): string[] =>
    lines.map((line) => line.trim().match(/^<!-- section: (\S+) -->$/)?.[1]).filter((id): id is string => id !== undefined);
  const sourceLines: string[] = source.split('\n');
  const targetLines: string[] = target.split('\n');
  const anchor: number | undefined = ['what-to-expect', ...sectionIds(targetLines)].flatMap((id) => sectionLines(targetLines, id, isBodyLine))[0];
  if (anchor === undefined) return null;
  const sections: string[] = [...PLANT_SECTIONS, ...sectionIds(sourceLines).filter((id) => !PLANT_SECTIONS.includes(id) && !PLANT_SKIPPED_SECTIONS.includes(id))];
  const candidates: Array<{ section: string; sentence: string }> = sections.flatMap((section) =>
    sectionLines(sourceLines, section, isProseLine)
      .flatMap((index) => sourceLines[index].trim().replace(/^(-\s+)?(\*\*[^*]+\*\*\s*)?/, '').split(/(?<=[.!?])\s+/))
      .filter(qualifies)
      .map((sentence) => ({ section, sentence })),
  );
  const pick = candidates.find((c) => !others.some((page) => page.includes(c.sentence))) ?? candidates[0];
  if (pick === undefined) return null;
  const planted: string[] = targetLines.map((line, i) => (i === anchor ? line + ' ' + pick.sentence : line));
  return { section: pick.section, sentence: pick.sentence, target: planted.join('\n') };
}

// FIXTURE finalize write-back (plan I6): the image-prop-wiring Step 5 shape
// (images[] plus the single-image alias) on each extracted page's hero entry,
// so the rewrite runs on finalized JSON whose extraction records are voided.
// The render scaffold prints strings only, so src needs no public/ asset.
function applyFinalizeWriteBack(consumer: string): void {
  const extract = yaml.load(fs.readFileSync(path.join(consumer, EXTRACT_MANIFEST_REL), 'utf8')) as { units: Array<{ unit_id: string; path: string }> };
  for (const unit of extract.units) {
    const file = path.join(consumer, SITE_REL, unit.path);
    const data = JSON.parse(fs.readFileSync(file, 'utf8')) as { hero?: JsonObject; sections?: Record<string, JsonObject> };
    const hero: JsonObject | undefined = data.hero ?? data.sections?.hero;
    if (hero === undefined) fail('finalize write-back: no hero entry in ' + unit.path);
    const image: JsonObject = {
      slot: 'hero',
      src: '/images/' + unit.path.replace(/^src\/data\//, '').replace(/\.json$/, '') + '/hero.webp',
      alt: 'Hollow Brook ' + unit.unit_id + ' hero',
      source: 'composition',
      treatment: {},
    };
    hero.images = [image];
    hero.image = image;
    writeJson(file, data);
  }
}

async function runRewrite(run: CaseRun): Promise<void> {
  const root = run.consumer.root;
  const prepRel = HANDOFF_DIR_REL + '/website-rewrite-prep-001.json';
  run.outcomes.push(await runSession(run.consumer, { label: 'prep', skill: 'write-content', pinSkill: 'write-content', phase: 'content-writing-prep', handoffRel: prepRel, handoff: prepHandoff('rewrite') }));
  for (const rel of [CONTENT_REL + '/manifest.yaml', SPEC_DIR_REL + '/_batch-assignments.yaml']) {
    if (!fs.existsSync(path.join(root, rel))) fail('prep did not publish ' + rel);
  }
  const rewriteIds: string[] = rewriteUnitIds(root);

  const create = runBun(run.consumer, 'batch-lane create', [BATCH_LANE, 'create', ...writerArgs('1', INPUTS_REL + '/writer-objective.md')]);
  run.scripts.push(create);
  await runSlots(run, 'write', handoffFilesFrom(create, root), 'write-batch', 'content-writing');
  run.scripts.push(runBun(run.consumer, 'batch-lane sync', [BATCH_LANE, 'sync', abs(CONTENT_REL) + '/manifest.yaml']));

  const extract = runBun(run.consumer, 'batch-lane create extract', [BATCH_LANE, 'create', ...extractArgs('1')]);
  run.scripts.push(extract);
  await runSlots(run, 'extract', handoffFilesFrom(extract, root), 'dev-extract-batch', 'development-data-extraction');
  run.scripts.push(runBun(run.consumer, 'batch-lane sync extract', [BATCH_LANE, 'sync', abs(EXTRACT_MANIFEST_REL)]));
  applyFinalizeWriteBack(root);
  saveAndRender(run, 'create');
  run.snapshots['before'] = snapshot(root);

  fs.cpSync(path.join(INPUTS, 'rewrite', 'saved-source'), path.join(root, BUSINESS_REL), { recursive: true });

  const rewritePrepRel = HANDOFF_DIR_REL + '/website-rewrite-prep-002.json';
  run.outcomes.push(await runSession(run.consumer, { label: 'rewrite-prep', skill: 'write-content', pinSkill: 'write-content', phase: 'content-writing-prep', handoffRel: rewritePrepRel, handoff: rewritePrepHandoff(rewriteIds) }));

  const rewrite = runBun(run.consumer, 'batch-lane rewrite', [
    BATCH_LANE, 'rewrite', ...writerArgs('2', REWRITE_INPUTS_REL + '/objective.md'), '--units', rewriteIds.join(','),
  ]);
  run.scripts.push(rewrite);
  const rewriteHandoffs: string[] = handoffFilesFrom(rewrite, root);
  await runSlots(run, 'rewrite', rewriteHandoffs, 'write-batch', 'content-writing');
  run.scripts.push(runBun(run.consumer, 'batch-lane sync rewrite', [BATCH_LANE, 'sync', abs(CONTENT_REL) + '/manifest.yaml', '--units', rewriteIds.join(',')]));

  const recreate = runBun(run.consumer, 'batch-lane create after rewrite', [BATCH_LANE, 'create', ...writerArgs('3', INPUTS_REL + '/writer-objective.md')]);
  run.scripts.push(recreate);
  if (recreate.stdout.trim() !== '') fail('batch-lane create after the rewrite printed handoffs: ' + recreate.stdout);
  run.snapshots['post-sync'] = snapshot(root);

  // Plant a cross-page repeat from untouched pelvic-floor into sports-injury.
  const writer = yaml.load(fs.readFileSync(path.join(root, CONTENT_REL, 'manifest.yaml'), 'utf8')) as { units: Array<ManifestUnit & { spec_path: string }> };
  const source = writer.units.find((u) => u.route === PLANT_SOURCE_ROUTE) ?? fail('no writer manifest row at ' + PLANT_SOURCE_ROUTE);
  const target = writer.units.find((u) => u.route === PLANT_TARGET_ROUTE && rewriteIds.includes(u.unit_id)) ?? fail('no rewrite unit at ' + PLANT_TARGET_ROUTE);
  const sourceSpec = yaml.load(fs.readFileSync(path.join(root, source.spec_path.slice(1)), 'utf8')) as { inputs: { seo: { title: string } } };
  const targetFile: string = path.join(root, CONTENT_REL, target.path);
  const others: string[] = writer.units.filter((u) => u.unit_id !== source.unit_id).map((u) => fs.readFileSync(path.join(root, CONTENT_REL, u.path), 'utf8'));
  const planted = plantRepeat(fs.readFileSync(path.join(root, CONTENT_REL, source.path), 'utf8'), fs.readFileSync(targetFile, 'utf8'), others, sourceSpec.inputs.seo.title)
    ?? fail('no plantable sentence from ' + source.path + ' for ' + target.path);
  writeText(targetFile, planted.target);
  run.plants = { unit: target.unit_id, source_unit: source.unit_id, section: planted.section, sentence: planted.sentence };

  // write-review-copy route website on the writer dispatch set.
  const checkArgv = (command: 'record' | 'check'): string[] => [CHECK_REVIEW_EDIT, command, 'website', CONTENT_REL, REWRITE_BEFORE_RECORD_REL, '--units', rewriteIds.join(',')];
  fs.mkdirSync(path.join(root, path.dirname(REWRITE_BEFORE_RECORD_REL)), { recursive: true });
  run.scripts.push(runBun(run.consumer, 'check-review-edit record', checkArgv('record')));
  if (!rewriteHandoffs.includes(REWRITE_REVIEW_WRITER_REL)) fail('batch-lane rewrite emitted no ' + REWRITE_REVIEW_WRITER_REL + ': ' + JSON.stringify(rewriteHandoffs));
  const reviewLane = { ...LANE_CONFIG.website, writerHandoffRel: REWRITE_REVIEW_WRITER_REL, extraInputs: { business_data_path: abs(BUSINESS_REL) + '/', unit_ids: rewriteIds } };
  const handoff: JsonObject = reviewHandoff(reviewLane, root, 'website', REWRITE_REVIEW_REL);
  const review: SessionOutcome = await runSession(run.consumer, { label: 'review', skill: REVIEW_SKILL, pinSkill: REVIEW_SKILL, phase: 'content-writing-review', handoffRel: REWRITE_REVIEW_REL, handoff });
  run.outcomes.push(review);
  const reviewLogRel: string = (handoff as { outputs: { log_path: string } }).outputs.log_path.slice(1);
  if (!fs.existsSync(path.join(root, reviewLogRel))) fail('review wrote no log at ' + reviewLogRel);
  const reviewLog = yaml.load(fs.readFileSync(path.join(root, reviewLogRel), 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') as { result?: string } | undefined;
  const reviewReturn: string = lastAssistantText(readTranscript(review.record.dispatches[0].child_transcript_path));
  if (!reviewReturn.includes('DONE') || reviewLog?.result !== 'DONE') {
    fail('review did not finish DONE: log result ' + String(reviewLog?.result) + ', child return ' + reviewReturn);
  }
  run.scripts.push(runBun(run.consumer, 'check-review-edit check', checkArgv('check')));
  run.snapshots['post-review'] = snapshot(root);

  const extractIds: string[] = extractRewriteIds(root, rewriteIds);
  const extractRewrite = runBun(run.consumer, 'batch-lane rewrite extract', [
    BATCH_LANE, 'rewrite', ...extractArgs('2'), '--units', extractIds.join(','),
  ]);
  run.scripts.push(extractRewrite);
  await runSlots(run, 'extract-rewrite', handoffFilesFrom(extractRewrite, root), 'dev-extract-batch', 'development-data-extraction');
  run.scripts.push(runBun(run.consumer, 'batch-lane sync extract rewrite', [BATCH_LANE, 'sync', abs(EXTRACT_MANIFEST_REL), '--units', extractIds.join(',')]));
  saveAndRender(run, 'rewrite');
  run.snapshots['after'] = snapshot(root);
}

// ---------------------------------------------------------------------------
// Ecommerce: prep, product-page writer, website copy review, verdict
// ---------------------------------------------------------------------------

interface PurchaseFact { state?: string; value?: string; reason?: string }

const normalize = (text: string): string => text.replace(/\s+/g, ' ').trim();

// The record of one written product page: sample-products/<slug>.md under the
// consumer's product records.
function purchaseFacts(consumer: string, slug: string): Record<string, PurchaseFact | undefined> {
  const rel: string = ECOM_PRODUCTS_REL + '/sample-products/' + slug + '.md';
  const file: string = path.join(consumer, rel);
  if (!fs.existsSync(file)) fail('no product record ' + rel + ' for written page ' + slug);
  const front = yaml.load(fs.readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') as { purchase_facts?: Record<string, PurchaseFact | undefined> };
  if (front.purchase_facts === undefined) fail('product record ' + rel + ' has no purchase_facts block');
  return front.purchase_facts;
}

function factVerdict(entry: PurchaseFact | undefined, body: string, where: string): { state: string; verdict: string } {
  if (entry === undefined) fail('no purchase fact at ' + where);
  if (entry.state === 'not_applicable') return { state: 'not_applicable', verdict: 'n/a' };
  if (entry.state !== 'known') fail(where + ' has state ' + String(entry.state));
  if (entry.value === undefined) fail(where + ' is known without a value');
  const folded = body.toLowerCase();
  return { state: 'known', verdict: folded.includes(normalize(entry.value).toLowerCase()) ? 'present' : 'absent' };
}

// Deterministic report: which of the three purchase facts each record carries
// reaches its written page body before the METADATA marker.
function verdictMarkdown(consumer: string, command: string, revision: string): string {
  const dir: string = path.join(consumer, ECOM_PRODUCT_PAGES_REL);
  const pages: string[] = (fs.readdirSync(dir) as string[]).filter((name) => name.endsWith('.md')).sort();
  if (pages.length === 0) fail('no product pages under ' + ECOM_PRODUCT_PAGES_REL);
  const rows: string[] = pages.flatMap((name): string[] => {
    const slug: string = name.slice(0, -'.md'.length);
    const body: string = normalize(fs.readFileSync(path.join(dir, name), 'utf8').split(METADATA_MARKER)[0]);
    const facts = purchaseFacts(consumer, slug);
    return PURCHASE_FACTS.map((fact): string => {
      const judged = factVerdict(facts[fact], body, slug + ' purchase_facts.' + fact);
      return '| ' + slug + ' | ' + fact + ' | ' + judged.state + ' | ' + judged.verdict + ' |';
    });
  });
  return [
    '# Ecommerce capture verdict',
    '',
    '- revision: ' + revision,
    '- recorded_at: ' + new Date().toISOString(),
    '- command: ' + command,
    '',
    'Purchase facts per written product page, read from the consumer product record',
    'and matched against the page body before ' + METADATA_MARKER + '.',
    '',
    '| page | fact | state | verdict |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

// capture-local S6 shape: before record, the real write-review-copy session,
// after record, the review log, the check and the diff, all into a stage dir
// that writeRecording copies into review/.
async function reviewEcommerce(run: CaseRun, options: EcomOptions, writerHandoffRel: string): Promise<{ stageDir: string; planted: string[] }> {
  const consumer = run.consumer;
  const root: string = consumer.root;
  const copyRoot: string = path.join(root, ECOM_CONTENT_REL);
  const beforeRecord: string = path.join(root, ECOM_BEFORE_RECORD_REL);
  const stageDir: string = path.join(root, ECOM_REVIEW_STAGE_REL);
  fs.rmSync(stageDir, { recursive: true, force: true });

  const planted: string[] = options.pageVariant === null ? [] : applyEcommercePageVariant(root, path.join(ECOMMERCE_ROOT, 'pages', options.pageVariant));

  fs.mkdirSync(path.dirname(beforeRecord), { recursive: true });
  run.scripts.push(runBun(consumer, 'check-review-edit record', [CHECK_REVIEW_EDIT, 'record', 'website', copyRoot, beforeRecord]));
  record(root, beforeRecord, path.join(stageDir, 'before.json'));
  record(root, copyRoot, path.join(stageDir, 'before'));
  if (options.pageVariant !== null) writeJson(path.join(stageDir, 'planted-page.json'), { files: planted });

  const lane = {
    target: ECOM_TARGET,
    phase: 'content-writing-review',
    project: ECOM_PROJECT,
    copyRootRel: ECOM_CONTENT_REL,
    checkTargetRel: ECOM_CONTENT_REL,
    writerHandoffRel,
    extraInputs: { business_data_path: abs(BUSINESS_REL) + '/' },
    place: (): void => {},
  };
  const handoff: JsonObject = reviewHandoff(lane, root, 'website', ECOM_REVIEW_REL);
  run.outcomes.push(
    await runSession(
      consumer,
      { label: 'review', skill: REVIEW_SKILL, pinSkill: REVIEW_SKILL, phase: 'content-writing-review', handoffRel: ECOM_REVIEW_REL, handoff },
      ECOM_TARGET,
    ),
  );

  record(root, copyRoot, path.join(stageDir, 'after'));
  const logRel: string = (handoff as { outputs: { log_path: string } }).outputs.log_path.slice(1);
  if (!fs.existsSync(path.join(root, logRel))) fail('review wrote no log at ' + logRel);
  record(root, path.join(root, logRel), path.join(stageDir, 'log.md'));
  // A review that found defects exits non-zero, so the check is recorded, not thrown on.
  const checkArgv: string[] = [CHECK_REVIEW_EDIT, 'check', 'website', copyRoot, beforeRecord];
  const check = spawnBun(consumer, checkArgv);
  run.scripts.push({ label: 'check-review-edit check', argv: checkArgv, stdout: check.stdout });
  writeJson(path.join(stageDir, 'check.json'), { status: check.status, stdout: check.stdout.split(root).join(CONSUMER_TOKEN), stderr: check.stderr.split(root).join(CONSUMER_TOKEN) });
  const diff = spawnSync('git', ['diff', '--no-index', '--', 'before', 'after'], { cwd: stageDir, encoding: 'utf8' });
  if (diff.status !== 0 && diff.status !== 1) fail('git diff --no-index exited ' + diff.status + ': ' + diff.stderr);
  writeText(path.join(stageDir, 'diff.txt'), diff.stdout);
  return { stageDir, planted };
}

export async function runEcommerce(run: CaseRun, options: EcomOptions): Promise<void> {
  const root: string = run.consumer.root;
  const command: string = run.command ?? fail('the ecommerce run needs its capture command');
  run.outcomes.push(
    await runSession(run.consumer, { label: 'prep', skill: 'write-content', pinSkill: 'write-content', phase: 'content-writing-prep', handoffRel: ECOM_PREP_REL, handoff: ecommercePrepHandoff() }, ECOM_TARGET),
  );
  if (options.prepOnly) {
    run.ecommerce = { command };
    return;
  }
  for (const rel of [ECOM_CONTENT_REL + '/manifest.yaml', ECOM_SPEC_DIR_REL + '/_batch-assignments.yaml']) {
    if (!fs.existsSync(path.join(root, rel))) fail('prep did not publish ' + rel);
  }

  const create = runBun(run.consumer, 'batch-lane create', [
    BATCH_LANE, 'create',
    abs(ECOM_CONTENT_REL) + '/manifest.yaml',
    abs(ECOM_SPEC_DIR_REL) + '/_batch-assignments.yaml',
    abs(HANDOFF_DIR_REL),
    'ecommerce-writing',
    '1',
    abs(ECOM_INPUTS_REL) + '/writer-objective.md',
    abs(WRITE_BATCH_LOG_DIR_REL),
    'content-writing',
    'write-batch',
  ]);
  run.scripts.push(create);
  const batchRels: string[] = handoffFilesFrom(create, root);
  await runSlots(run, 'write', batchRels, 'write-batch', 'content-writing', ECOM_TARGET);
  run.scripts.push(runBun(run.consumer, 'batch-lane sync', [BATCH_LANE, 'sync', abs(ECOM_CONTENT_REL) + '/manifest.yaml']));

  const review = await reviewEcommerce(run, options, batchRels[0]);
  run.ecommerce = { command, review, verdict: verdictMarkdown(root, command, run.consumer.revision) };
}

// ---------------------------------------------------------------------------
// Recording
// ---------------------------------------------------------------------------

// .spec is ignored by git wherever it appears, so the consumer's workspace
// tree is recorded under artifacts/workspaces.
function recordArtifacts(consumer: string, caseDir: string): void {
  const src = path.join(consumer, WS_REL);
  for (const part of WORKSPACE_PARTS) {
    if (fs.existsSync(path.join(src, part))) record(consumer, path.join(src, part), path.join(caseDir, 'artifacts', 'workspaces', WORKSPACE, part));
  }
}

// The extraction site sits outside .spec: its manifest, outcomes, data and
// rendered HTML go under artifacts/site.
function recordSite(consumer: string, caseDir: string): void {
  for (const part of ['manifest.yaml', 'unit-outcomes.json', 'src/data', 'dist']) {
    const src = path.join(consumer, SITE_REL, part);
    if (fs.existsSync(src)) record(consumer, src, path.join(caseDir, 'artifacts', 'site', part));
  }
}

function recordScripts(consumer: string, caseDir: string, scripts: ScriptStep[]): void {
  writeJson(
    path.join(caseDir, 'scripts.json'),
    scripts.map((s) => ({ label: s.label, argv: s.argv, stdout: s.stdout.split(consumer).join(CONSUMER_TOKEN) })),
  );
}

const shellQuote = (value: string): string => /^[\w./-]+$/.test(value) ? value : "'" + value.replace(/'/g, "'\\''") + "'";

const captureCommand = (captureCases: string, options: EcomOptions): string =>
  [
    'bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ' + captureCases,
    ...(options.records === null ? [] : ['--records', shellQuote(options.records)]),
    ...(options.prepOnly ? ['--prep-only'] : []),
    ...(options.pageVariant === null ? [] : ['--page-variant', shellQuote(options.pageVariant)]),
    ...(options.fixture === null ? [] : ['--fixture', shellQuote(options.fixture)]),
  ].join(' ');

function writeMeta(caseDir: string, caseName: CaseName, run: CaseRun, caseWallMs: number): void {
  writeJson(path.join(caseDir, 'meta.json'), {
    case: caseName,
    capture_command: run.command ?? fail('the capture needs its command'),
    source_revision: run.consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    parent: PARENT,
    workspace: WORKSPACE,
    project: run.ecommerce === undefined ? PROJECT : ECOM_PROJECT,
    artifact_root: '.spec/workspaces/' + WORKSPACE + ' (recorded under artifacts/workspaces/)',
    case_wall_ms: caseWallMs,
    sessions: run.outcomes.map((o) => ({
      label: o.label,
      skill: o.skill,
      handoff_rel: o.handoff_rel,
      session_id: o.record.session_id,
      wall_ms: o.wall_ms,
      total_cost_usd: o.total_cost_usd,
      model_usage: o.model_usage,
      tier_check: o.tier,
      expected_child: o.expected_child,
    })),
  });
}

// ---------------------------------------------------------------------------
function cleanup(evidenceRoot: string, evidenceDir: string, expectAbsent: boolean): boolean {
  return cleanupEvidence(evidenceRoot, evidenceDir) && (!expectAbsent || !fs.existsSync(evidenceRoot));
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

export function writeRecording(dir: string, run: CaseRun, recordBusiness = false): void {
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [index, outcome] of run.outcomes.entries()) recordSession(run.consumer.root, dir, index, outcome);
  recordArtifacts(run.consumer.root, dir);
  recordSite(run.consumer.root, dir);
  // .spec is ignored by git, so the product records are recorded here too.
  if (recordBusiness) record(run.consumer.root, path.join(run.consumer.root, BUSINESS_REL), path.join(dir, 'artifacts', 'business'));
  recordScripts(run.consumer.root, dir, run.scripts);
  for (const [name, hashes] of Object.entries(run.snapshots)) writeJson(path.join(dir, 'hashes-' + name + '.json'), hashes);
  const ecom = run.ecommerce;
  if (ecom?.review !== undefined) fs.cpSync(ecom.review.stageDir, path.join(dir, 'review'), { recursive: true });
  if (ecom?.verdict !== undefined) writeText(path.join(dir, 'verdict.md'), ecom.verdict);
  if (run.plants !== undefined) writeJson(path.join(dir, 'plants.json'), run.plants);
}

async function runCase(run: CaseRun, caseName: CaseName, options: EcomOptions = NO_ECOM_OPTIONS): Promise<void> {
  if (isPrepCase(caseName)) resetPrepCase(run.consumer.root, caseName);
  if (caseName === 'ecommerce') await runEcommerce(run, options);
  else if (caseName === 'happy' || caseName === 'spec-sections' || caseName === 'unique-pages') await runWriterLane(run, caseName);
  else if (isPrepCase(caseName)) await runPrepOnly(run, caseName);
  else if (caseName === 'refine') await runRefine(run);
  else if (caseName === 'rewrite') await runRewrite(run);
  else await runRepair(run);
}

async function capture(
  caseNames: CaseName[],
  evidenceRoot: string,
  evidenceDir: string,
  options: EcomOptions = NO_ECOM_OPTIONS,
  caseDirName = '',
): Promise<void> {
  const ecommerce = caseNames[0] === 'ecommerce';
  // The gate runs before the consumer exists, so a missing fixture never launches.
  if (ecommerce) checkEcommerceFixture(options.fixture === null ? ECOMMERCE_ROOT : path.join(ECOMMERCE_ROOT, options.fixture));
  const consumer = await createReplayConsumer(evidenceDir);
  mergeAvailableModels(consumer.root);
  applySessionEnv(consumer);
  seedConsumer(consumer.root, caseNames[0], options);

  for (const caseName of caseNames) {
    const started = Date.now();
    const caseDir = ecommerce ? path.join(ECOMMERCE_ROOT, caseDirName) : path.join(FIXTURE_ROOT, caseName);
    const run: CaseRun = { consumer, caseDir, outcomes: [], scripts: [], snapshots: {}, command: captureCommand(caseNames.join('+'), options) };
    try {
      await runCase(run, caseName, options);
    } catch (error) {
      // Cleanup deletes the consumer: keep the partial run inside the
      // evidence root, outside the absence-checked case dir.
      const dest: string = failureDir(evidenceRoot, caseName);
      writeRecording(path.join(dest, caseName), run, ecommerce);
      log('failure evidence kept at ' + path.join(dest, caseName));
      throw error;
    }

    fs.rmSync(caseDir, { recursive: true, force: true });
    writeRecording(caseDir, run, ecommerce);
    const caseWallMs = Date.now() - started;
    writeMeta(caseDir, caseName, run, caseWallMs);
    for (const o of run.outcomes) log(o.label + ': wall_ms=' + o.wall_ms + ' total_cost_usd=' + o.total_cost_usd);
    log('recorded ' + path.relative(ROOT, caseDir) + ' case_wall_ms=' + caseWallMs);
  }
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const caseArg = argValue(args, '--case');
  const parts: string[] = caseArg === null ? [] : caseArg.split('+');
  if (parts.length === 0 || !parts.every((p) => (CASES as readonly string[]).includes(p))) {
    console.error(
      'usage: capture-website.ts --case <' + CASES.join('|') + '>[+<case>...] [--evidence-root <dir>]\n' +
      '       capture-website.ts --case ecommerce [--records <name>] [--prep-only] [--page-variant <name>] [--fixture <name>]',
    );
    return 2;
  }
  const caseNames = parts as CaseName[];
  const soloCase: CaseName | undefined = SOLO_CASES.find((solo) => caseNames.includes(solo));
  if (soloCase !== undefined && caseNames.length > 1) {
    console.error('capture-website.ts: --case ' + soloCase + ' runs alone');
    return 2;
  }
  const ecom: EcomOptions = {
    records: argValue(args, '--records'),
    prepOnly: args.includes('--prep-only'),
    pageVariant: argValue(args, '--page-variant'),
    fixture: argValue(args, '--fixture'),
  };
  const ecomFlags: readonly string[] = [
    ...(ecom.records === null ? [] : ['--records']),
    ...(ecom.prepOnly ? ['--prep-only'] : []),
    ...(ecom.pageVariant === null ? [] : ['--page-variant']),
    ...(ecom.fixture === null ? [] : ['--fixture']),
  ];
  if (caseNames[0] !== 'ecommerce' && ecomFlags.length > 0) {
    console.error('capture-website.ts: ' + ecomFlags.join(', ') + ' apply to --case ecommerce only');
    return 2;
  }
  if (ecom.prepOnly && ecom.pageVariant !== null) {
    console.error('capture-website.ts: --prep-only and --page-variant do not combine');
    return 2;
  }
  const rewrite = caseNames[0] === 'rewrite';
  const customRoot = argValue(args, '--evidence-root') !== null;
  const evidenceRoot = path.resolve(argValue(args, '--evidence-root') ?? fs.mkdtempSync(path.join(os.tmpdir(), rewrite ? 'selected-page-rewrite-' : 'website-writing-brief-')));
  log('evidence root: ' + evidenceRoot);
  const evidenceDir = path.join(evidenceRoot, caseNames.map((c) => c + '-' + CASE_PIN[c]).join('+'));
  let status = 0;
  try {
    await capture(caseNames, evidenceRoot, evidenceDir, ecom, ecom.records ?? ecom.pageVariant ?? 'good');
  } catch (error) {
    console.error(error instanceof Error ? error.stack ?? error.message : String(error));
    status = 1;
  } finally {
    if (!cleanup(evidenceRoot, evidenceDir, rewrite && !customRoot)) status = 1;
  }
  return status;
}

if (import.meta.main) process.exit(await main());

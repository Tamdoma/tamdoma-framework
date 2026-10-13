#!/usr/bin/env bun
/**
 * pull-rebuild-scripts recording driver (review C3, standing-design rule).
 *
 * Builds one replay consumer from this worktree's committed HEAD
 * (createReplayConsumer, fresh os.tmpdir evidence dir; refuses a dirty
 * tree), then runs one real 'claude -p' session per changed stage through
 * launchSkillSession, each dispatching test-audit-backlink-portfolio on the
 * stage's route entry. Children read the changed subroutine docs and invoke
 * rebuild-analysis-inputs.ts / run-ahrefs.ts themselves.
 *
 * Stages (routes added by this leaf):
 *   csv-normalise            data/csv-normalise, ahrefs-api manifest seed
 *   anchor-classification    analysis/anchor-classification
 *   anchor-cluster-keywords  analysis/anchor-cluster-keywords
 *   whole-skill-pull         phases/whole-skill-pull in user-csv mode (the
 *                            only pull dispatch with no paid endpoint leaves)
 *   whole-skill-analysis     phases/whole-skill-analysis (rebuild + in-memory
 *                            consumption; downstream leaves run as far as the
 *                            stage honestly gets)
 *   competitor-discovery     analysis/competitor-discovery with bound
 *                            clustered_anchors; no AHREFS_API_KEY in the
 *                            consumer, so the stage opens the repaired
 *                            <run_root> file then halts on the credential.
 *
 * After each session the run dir minus recorded inputs is copied into
 * <stage>/output/, then asserted byte-equal against a direct rebuild() of
 * the seeded input where the stage's writes are entry-owned (manifest.json
 * excluded: the pull stage stamps pulled_at). Agent-authored analysis files
 * are recorded but only required to exist when the transcript shows their
 * leaf completed.
 *
 * Usage: bun <this file> [--stage <name>]   (default: all stages, in order)
 * The worktree must be clean; the consumer archives HEAD.
 */
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  checkChildTier,
  launchSkillSession,
  type SessionRecord,
  type TranscriptEntry,
} from '../../../../../../workflow/scripts/lib/session-trace';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../../workflow/scripts/lib/satellite-replay-consumer';
import { extractFrontmatter } from '../../../../../../hooks/infrastructure/frontmatter-utils';
import { rebuild, writeTargetOutputs, type RebuildResult } from '../../../../scripts/lib/pull-rebuild';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..', '..');
const SKILL = 'test-audit-backlink-portfolio';
const SKILL_DIR = path.join(ROOT, '.claude', 'skills', SKILL);
const FIXTURE = path.join(SKILL_DIR, 'kit', 'fixtures', 'pull-slice');
const RECORDINGS = path.join(SKILL_DIR, 'kit', 'fixtures', 'recordings', 'pull-rebuild-scripts');
const SITE = 'fixture-heating.test';
const RUN_ID = '2026-10-13T00-00-00Z';
const RUN_REL = path.join('seo', SITE, 'backlink-pulls', RUN_ID);
const SEED_FILES = [
  'manifest.json',
  'raw/anchors.csv',
  'raw/referring-domains.csv',
  'raw/backlinks.csv',
  'raw/competitors/fixture-rival-test/manifest.json',
  'raw/competitors/fixture-rival-test/anchors.csv',
  'raw/competitors/fixture-rival-test/referring-domains.csv',
  'raw/competitors/fixture-rival-test/backlinks.csv',
];
// writeTargetOutputs writes target-scope files only; competitor pulls live on
// the in-memory RebuildResult.
const ENTRY_OUT_FILES = [
  'classification.csv',
  'cluster.csv',
  'analysis/shares.json',
  'analysis/clustered-anchors.json',
];
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;

interface Stage {
  name: string;
  route: string;
  scope: 'pull' | 'analysis';
  inputSource?: 'user-csv';       // manifest variant seeded instead of the fixture's
  seedEntryOutputs?: boolean;     // pre-run the entry so generated files exist
  transcriptTokens: string[];     // must appear in transcript-child.jsonl
  entryOutputsEqual?: boolean;    // assert ENTRY_OUT_FILES byte-equal to rebuild()
  outputsMustExist?: string[];    // recorded output files the stage must have written
}

const STAGES: Stage[] = [
  {
    name: 'csv-normalise',
    route: 'csv-normalise',
    scope: 'pull',
    transcriptTokens: ['rebuild-analysis-inputs.ts'],
    entryOutputsEqual: true,
    outputsMustExist: ENTRY_OUT_FILES,
  },
  {
    name: 'anchor-classification',
    route: 'anchor-classification',
    scope: 'analysis',
    transcriptTokens: ['rebuild-analysis-inputs.ts'],
    entryOutputsEqual: true,
    outputsMustExist: ENTRY_OUT_FILES,
  },
  {
    name: 'anchor-cluster-keywords',
    route: 'anchor-cluster-keywords',
    scope: 'analysis',
    transcriptTokens: ['rebuild-analysis-inputs.ts'],
    entryOutputsEqual: true,
    outputsMustExist: ENTRY_OUT_FILES,
  },
  {
    name: 'whole-skill-pull',
    route: 'pull',
    scope: 'pull',
    inputSource: 'user-csv',
    transcriptTokens: ['rebuild-analysis-inputs.ts', '--record-pulled-at'],
    entryOutputsEqual: true,
    outputsMustExist: ENTRY_OUT_FILES,
  },
  {
    name: 'whole-skill-analysis',
    route: 'analysis',
    scope: 'analysis',
    transcriptTokens: ['rebuild-analysis-inputs.ts'],
    entryOutputsEqual: true,
    outputsMustExist: ENTRY_OUT_FILES,
  },
  {
    name: 'competitor-discovery',
    route: 'competitor-discovery',
    scope: 'analysis',
    seedEntryOutputs: true,
    transcriptTokens: ['competitor-discovery', 'clustered-anchors.json'],
    entryOutputsEqual: false,
    outputsMustExist: [],
  },
];

function fail(msg: string): never {
  throw new Error('capture: ' + msg);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + '\n');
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

function applyEnv(env: Record<string, string>): () => void {
  const saved: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(env)) {
    saved[k] = process.env[k];
    process.env[k] = v;
  }
  return () => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };
}

function removeTrustKey(consumerRoot: string): void {
  const store = path.join(os.homedir(), '.claude.json');
  if (!fs.existsSync(store)) return;
  const data = JSON.parse(fs.readFileSync(store, 'utf8')) as Record<string, unknown>;
  const projects = (data.projects ?? {}) as Record<string, unknown>;
  if (!(consumerRoot in projects)) return;
  delete projects[consumerRoot];
  data.projects = projects;
  fs.writeFileSync(store, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function skillPin(consumerRoot: string, skill: string): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(consumerRoot, '.claude', 'skills', skill, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(md) as { model?: unknown; effort?: unknown };
  if (typeof fm.model !== 'string' || typeof fm.effort !== 'string') {
    fail('skill ' + skill + ' missing model/effort pin');
  }
  return { model: fm.model, effort: fm.effort };
}

// Manifest seeded for a stage: the fixture's verbatim copy, or the user-csv
// variant for the whole-skill-pull stage (input_source is the only switch the
// pull phase reads).
function stageManifest(stage: Stage): Record<string, unknown> {
  const manifest = JSON.parse(fs.readFileSync(path.join(FIXTURE, 'manifest.json'), 'utf8')) as Record<string, unknown>;
  if (stage.inputSource !== undefined) manifest.input_source = stage.inputSource;
  return manifest;
}

function seedRun(consumerRoot: string, stage: Stage): void {
  const runDir = path.join(consumerRoot, RUN_REL);
  fs.rmSync(runDir, { recursive: true, force: true });
  for (const rel of SEED_FILES.filter((f) => f !== 'manifest.json')) {
    copyFile(path.join(FIXTURE, rel), path.join(runDir, rel));
  }
  writeJson(path.join(runDir, 'manifest.json'), stageManifest(stage));
  if (stage.seedEntryOutputs === true) {
    // Mirror production: discovery runs after the rebuild, so its
    // clustered-anchors input already exists on disk.
    writeTargetOutputs(runDir, rebuild(path.join(runDir, 'manifest.json'), {}));
  }
}

// Record the input tree, run dir diff snapshot (outputs) and session evidence.
function recordStageEvidence(stage: Stage, consumerRoot: string, session: SessionRecord, handoff: Record<string, unknown>): void {
  const recDir = path.join(RECORDINGS, stage.name);
  fs.rmSync(recDir, { recursive: true, force: true });
  const runDir = path.join(consumerRoot, RUN_REL);

  for (const rel of SEED_FILES.filter((f) => f !== 'manifest.json')) {
    copyFile(path.join(FIXTURE, rel), path.join(recDir, 'input', rel));
  }
  writeJson(path.join(recDir, 'input', 'manifest.json'), stageManifest(stage));
  if (stage.seedEntryOutputs === true) {
    for (const rel of ENTRY_OUT_FILES) {
      copyFile(path.join(FIXTURE_RUN_GENERATED_CACHE, rel), path.join(recDir, 'input', rel));
    }
  }
  writeJson(path.join(recDir, 'handoff.json'), handoff);
  writeJson(path.join(recDir, 'session.json'), session);

  // Outputs = run dir files not byte-identical to a recorded input file.
  const recordable = (abs: string, rel: string): void => {
    const inputPath = path.join(recDir, 'input', rel);
    const produced = fs.readFileSync(abs);
    if (fs.existsSync(inputPath) && fs.readFileSync(inputPath).equals(produced)) return;
    copyFile(abs, path.join(recDir, 'output', rel));
  };
  const walk = (dir: string, prefix: string): void => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix === '' ? entry.name : path.join(prefix, entry.name);
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(abs, rel);
      else if (entry.isFile()) recordable(abs, rel);
    }
  };
  walk(runDir, '');
}

let FIXTURE_RUN_GENERATED_CACHE = '';

function verifyStage(stage: Stage, consumer: ReplayConsumer, session: SessionRecord): void {
  const recDir = path.join(RECORDINGS, stage.name);
  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== SKILL) {
    fail(stage.name + ': expected exactly one ' + SKILL + ' dispatch, got ' + JSON.stringify(session.dispatches));
  }
  const dispatch = session.dispatches[0];
  const transcriptAbs = dispatch.child_transcript_path;
  const entries = fs.readFileSync(transcriptAbs, 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
  const tier = checkChildTier(dispatch, { path: transcriptAbs, entries }, skillPin(consumer.root, SKILL));
  if (!tier.pass) fail(stage.name + ': checkChildTier failed: ' + tier.failure);
  copyFile(transcriptAbs, path.join(recDir, 'transcript-child.jsonl'));

  const transcriptText = fs.readFileSync(transcriptAbs, 'utf8');
  for (const token of stage.transcriptTokens) {
    if (!transcriptText.includes(token)) fail(stage.name + ': transcript never shows ' + token);
  }

  const captureDir = path.join(consumer.root, '.temp', 'hook-capture');
  for (const name of [
    'pretool-' + dispatch.tool_use_id + '.json',
    'posttool-' + dispatch.tool_use_id + '.json',
    'subagentstop-' + dispatch.agent_id + '.json',
  ]) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) copyFile(src, path.join(recDir, 'captures', name));
  }

  for (const rel of stage.outputsMustExist ?? []) {
    if (!fs.existsSync(path.join(recDir, 'output', rel))) fail(stage.name + ': stage produced no ' + rel);
  }

  if (stage.entryOutputsEqual === true) {
    const replayDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pull-rebuild-replay-'));
    try {
      const replayRun = path.join(replayDir, 'run');
      const inputDir = path.join(recDir, 'input');
      copyDir(inputDir, replayRun);
      writeTargetOutputs(replayRun, rebuild(path.join(replayRun, 'manifest.json'), {}));
      for (const rel of ENTRY_OUT_FILES) {
        const a = fs.readFileSync(path.join(replayRun, rel), 'utf8');
        const b = fs.readFileSync(path.join(recDir, 'output', rel), 'utf8');
        if (a !== b) fail(stage.name + ': live stage output diverges from committed rebuild(): ' + rel);
      }
    } finally {
      fs.rmSync(replayDir, { recursive: true, force: true });
    }
  }
}

async function runStage(stage: Stage, consumer: ReplayConsumer): Promise<void> {
  console.log('capture: stage ' + stage.name + ' — seeding');
  seedRun(consumer.root, stage);

  // A finished claude -p session leaves its orchestration lease behind in the
  // consumer; the next stage's Skill dispatch would be blocked on it. Clear
  // stale leases between serial stage sessions (csp-spine does the same).
  fs.rmSync(path.join(consumer.root, '.spec', 'orchestrator', 'session-lease.json'), { force: true });

  // The previous stage's hooks may rewrite .spec/orchestrator/state.md and
  // drop the workspace key; re-seed it so deliverable_dir keeps resolving to
  // the seo artifact root at pretool validation time.
  const stateMd = path.join(consumer.root, '.spec', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(stateMd), { recursive: true });
  fs.writeFileSync(stateMd, '---\nworkspace: seo\n---\n');

  // Pre-materialized entry outputs for stages that read them as inputs; keep a
  // pristine copy to record under input/.
  if (stage.seedEntryOutputs === true) {
    FIXTURE_RUN_GENERATED_CACHE = fs.mkdtempSync(path.join(os.tmpdir(), 'pull-rebuild-gen-'));
    try {
      const genRun = path.join(FIXTURE_RUN_GENERATED_CACHE, 'run');
      copyDir(path.join(FIXTURE), genRun);
      writeTargetOutputs(genRun, rebuild(path.join(genRun, 'manifest.json'), {}));
      FIXTURE_RUN_GENERATED_CACHE = genRun;
    } catch (error) {
      fs.rmSync(FIXTURE_RUN_GENERATED_CACHE, { recursive: true, force: true });
      throw error;
    }
  }

  const manifestRel = path.join(RUN_REL, 'manifest.json');
  const handoffRel = path.join('.temp', 'pull-rebuild-capture', stage.name + '-handoff.json');
  const logRel = path.join('.temp', 'pull-rebuild-capture', stage.name + '.log.md');
  const inputs: Record<string, unknown> = {
    scope: stage.scope,
    manifest_path: manifestRel,
    site_slug: SITE,
    run_id: RUN_ID,
  };
  if (stage.name === 'competitor-discovery') {
    // whole-skill-analysis binds clustered_anchors inline; mirror that binding.
    inputs.clustered_anchors = (JSON.parse(
      fs.readFileSync(path.join(consumer.root, RUN_REL, 'analysis', 'clustered-anchors.json'), 'utf8'),
    ) as RebuildResult['target']['clustered_anchors']);
  }
  const handoff = {
    $schema: 'handoff-v1',
    id: 'pull-rebuild-' + stage.name,
    skill: SKILL,
    mode: 'direct',
    route: stage.route,
    objective: 'Execute the resolved route ' + stage.route + ' for the seeded backlink pull-slice run: read the routed subroutine doc(s), invoke the scripted entry/runner they name, consume their outputs, and log DONE or propagate a refusal/HALT.',
    inputs,
    verified_inputs: Object.keys(inputs),
    // deliverable_dir must cover the route's outputs_written; the run dir
    // under the seo workspace does.
    outputs: { log_path: logRel, deliverable_dir: RUN_REL },
    user_confirmation: { proceed: true },
  };
  writeJson(path.join(consumer.root, handoffRel), handoff);

  const prompt = 'Invoke the Skill tool with skill "test-audit-backlink-portfolio" and args "' + handoffRel + '". Then stop.';
  console.log('capture: stage ' + stage.name + ' — launching session');
  const restore = applyEnv(consumer.env);
  let session: SessionRecord;
  try {
    session = await launchSkillSession({ consumer: consumer.root, prompt, ...LAUNCH });
  } catch (error) {
    const captureDir = path.join(consumer.root, '.temp', 'hook-capture');
    const dbgDir = path.join(RECORDINGS, stage.name, 'debug');
    if (fs.existsSync(captureDir)) {
      for (const name of fs.readdirSync(captureDir)) {
        copyFile(path.join(captureDir, name), path.join(dbgDir, name));
      }
    }
    throw error;
  } finally {
    restore();
  }
  recordStageEvidence(stage, consumer.root, session, handoff);
  verifyStage(stage, consumer, session);
  writeJson(path.join(RECORDINGS, stage.name, 'meta.json'), {
    source: 'live claude -p session, skill dispatch test-audit-backlink-portfolio route ' + stage.route,
    revision_hint: consumer.revision,
    captured_at: new Date().toISOString(),
    command: 'bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/pull-rebuild-scripts/capture.ts --stage ' + stage.name,
    consumer_root: consumer.root,
  });
  console.log('capture: stage ' + stage.name + ' — recorded');
}

async function main(): Promise<void> {
  const stageArg = process.argv.indexOf('--stage');
  const wanted = stageArg === -1 ? STAGES : STAGES.filter((s) => process.argv.slice(stageArg + 1).includes(s.name));
  if (wanted.length === 0) fail('unknown --stage; expected one of ' + STAGES.map((s) => s.name).join(', '));

  // Untracked leftovers from a failed run would trip the dirty-tree refusal;
  // clear them. Committed recordings are removed after the consumer build.
  const recRel = path.relative(ROOT, RECORDINGS);
  const recStatus = execFileSync('git', ['status', '--porcelain', '--', recRel], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (recStatus !== '') {
    const untracked = recStatus.split('\n').filter((l) => l.startsWith('??')).map((l) => l.slice(3).trim());
    if (untracked.length < recStatus.split('\n').length) fail('recording tree has staged/modified files; commit or revert first');
    for (const rel of untracked) {
      fs.rmSync(path.join(ROOT, rel), { recursive: true, force: true });
    }
  }

  const evidenceDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pull-rebuild-capture-'));
  let consumer: ReplayConsumer | null = null;
  try {
    consumer = await createReplayConsumer(evidenceDir, { root: ROOT });
    for (const stage of wanted) {
      await runStage(stage, consumer);
    }
    console.log('capture: recordings written to ' + RECORDINGS);
  } finally {
    if (FIXTURE_RUN_GENERATED_CACHE !== '') {
      fs.rmSync(path.dirname(FIXTURE_RUN_GENERATED_CACHE), { recursive: true, force: true });
    }
    if (consumer !== null) removeTrustKey(consumer.root);
    fs.rmSync(evidenceDir, { recursive: true, force: true });
  }
}

await main();

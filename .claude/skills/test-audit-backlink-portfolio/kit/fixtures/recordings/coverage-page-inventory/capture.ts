#!/usr/bin/env bun
/**
 * coverage-page-inventory recording driver (standing-design rule: a leaf
 * that changes agent stage instructions records one real claude -p consumer
 * run per changed stage).
 *
 * Builds one replay consumer from this worktree's committed HEAD
 * (createReplayConsumer, fresh os.tmpdir evidence dir; refuses a dirty tree),
 * then runs one real 'claude -p' session dispatching
 * test-audit-backlink-portfolio on route 'target-resolution'. The run is
 * seeded with the pull-slice manifest and a target-vocabulary.yaml at the
 * site root carrying a cluster_taxonomy mapping, so the stage's "analyst"
 * branch fires; the child reads the subroutine doc and rewrites
 * manifest.json in place itself.
 *
 * Stages (docs changed by this leaf):
 *   target-resolution   route target-resolution; proves the recorded
 *                       output/manifest.json carries
 *                       cluster_taxonomy_source: "analyst"
 *
 * After the session the run dir minus recorded inputs is copied into
 * <stage>/output/; transcript tokens and required outputs are asserted.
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

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..', '..');
const SKILL = 'test-audit-backlink-portfolio';
const SKILL_DIR = path.join(ROOT, '.claude', 'skills', SKILL);
const FIXTURE = path.join(SKILL_DIR, 'kit', 'fixtures', 'pull-slice');
const RECORDINGS = path.join(SKILL_DIR, 'kit', 'fixtures', 'recordings', 'coverage-page-inventory');
const SITE = 'fixture-heating.test';
const RUN_ID = '2026-10-13T00-00-00Z';
const SITE_REL = path.join('seo', SITE);
const RUN_REL = path.join(SITE_REL, 'backlink-pulls', RUN_ID);
// Recording input/output trees are seo/<site>/-relative, so the recorded
// manifest sits at backlink-pulls/<run_id>/manifest.json.
const RUN_MANIFEST_REL = path.join('backlink-pulls', RUN_ID, 'manifest.json');
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;

interface Stage {
  name: string;
  route: string;
  inputs?: Record<string, unknown>;
  transcriptTokens: string[];   // must appear in transcript-child.jsonl
  outputsMustExist?: string[];  // recorded output files the stage must have written
  assertRecord?: (recDir: string) => void;  // leaf property proved by the recording
}

const STAGES: Stage[] = [
  {
    name: 'target-resolution',
    route: 'target-resolution',
    transcriptTokens: ['target-vocabulary.yaml', 'cluster_taxonomy_source'],
    outputsMustExist: [RUN_MANIFEST_REL],
    assertRecord: (recDir) => {
      const manifest = JSON.parse(
        fs.readFileSync(path.join(recDir, 'output', RUN_MANIFEST_REL), 'utf8'),
      ) as Record<string, unknown>;
      if (manifest.cluster_taxonomy_source !== 'analyst') {
        fail('target-resolution: output manifest carries cluster_taxonomy_source '
          + JSON.stringify(manifest.cluster_taxonomy_source) + ', expected "analyst"');
      }
    },
  },
];

// Seeded at seo/<site>/target-vocabulary.yaml; the stage resolves it by
// default at step 6. Non-empty required token arrays pass step 8 and the
// cluster_taxonomy mapping makes step 9 record cluster_taxonomy_source
// "analyst".
const VOCABULARY_YAML = [
  'brand_tokens:',
  '  - "fixture heat"',
  '  - "fixtureheat"',
  '  - "fixture-heating"',
  'service_tokens:',
  '  - "hvac"',
  '  - "heating"',
  '  - "furnace repair"',
  '  - "heat pump"',
  '  - "water heater"',
  'location_tokens:',
  '  - "Springfield"',
  'competitor_domain_tokens:',
  '  - "fixture-rival.test"',
  'body_scrape_sentinels:',
  '  - "fixture heat"',
  '  - "fake comfort line"',
  'cluster_taxonomy:',
  '  heating:',
  '    - "heating"',
  '    - "furnace repair"',
  '    - "heat pump"',
  '  water-heaters:',
  '    - "water heater"',
  '  hvac:',
  '    - "hvac"',
  '',
].join('\n');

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

// The stage only reads the manifest; raw/ CSVs are not needed to exercise
// target-resolution.
function seedStageRun(stage: Stage, consumerRoot: string): Record<string, unknown> {
  const runDir = path.join(consumerRoot, RUN_REL);
  fs.rmSync(runDir, { recursive: true, force: true });
  copyFile(path.join(FIXTURE, 'manifest.json'), path.join(runDir, 'manifest.json'));
  fs.writeFileSync(path.join(consumerRoot, SITE_REL, 'target-vocabulary.yaml'), VOCABULARY_YAML);
  return stage.inputs ?? {};
}

// Record the input tree, run dir diff snapshot (outputs) and session
// evidence. The input snapshot walks the whole site dir so the vocabulary
// at seo/<site>/target-vocabulary.yaml (outside RUN_REL) is recorded too.
// Seed bytes come from a pre-session snapshot: this stage rewrites
// manifest.json in place, so copying seeds at record time would put the
// output bytes on the input side and lose the diff.
function recordStageEvidence(stage: Stage, consumerRoot: string, session: SessionRecord, handoff: Record<string, unknown>, snapshotDir: string): void {
  const recDir = path.join(RECORDINGS, stage.name);
  fs.rmSync(recDir, { recursive: true, force: true });
  const siteDir = path.join(consumerRoot, SITE_REL);

  const seedFiles: string[] = [];
  collectSeeds(snapshotDir, '', seedFiles);
  for (const rel of seedFiles) {
    copyFile(path.join(snapshotDir, rel), path.join(recDir, 'input', rel));
  }
  writeJson(path.join(recDir, 'handoff.json'), handoff);
  writeJson(path.join(recDir, 'session.json'), session);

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
  walk(siteDir, '');
}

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

  stage.assertRecord?.(recDir);
}

const collectSeeds = (dir: string, prefix: string, into: string[]): void => {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix === '' ? entry.name : path.join(prefix, entry.name);
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) collectSeeds(abs, rel, into);
    else if (entry.isFile()) into.push(rel);
  }
};

async function runStage(stage: Stage, consumer: ReplayConsumer): Promise<void> {
  console.log('capture: stage ' + stage.name + ' — seeding');
  const seeded = seedStageRun(stage, consumer.root);

  // Input snapshot = every site-tree file present before the session;
  // outputs are recorded as the diff after. Snapshot the bytes now under
  // .temp: manifest.json is rewritten in place by the stage.
  const seedList: string[] = [];
  collectSeeds(path.join(consumer.root, SITE_REL), '', seedList);
  const snapshotDir = path.join(consumer.root, '.temp', 'page-inventory-capture', 'seed-snapshot', stage.name);
  for (const rel of seedList) {
    copyFile(path.join(consumer.root, SITE_REL, rel), path.join(snapshotDir, rel));
  }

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

  const inputs: Record<string, unknown> = {
    manifest_path: path.join(RUN_REL, 'manifest.json'),
    site_slug: SITE,
    run_id: RUN_ID,
    ...seeded,
  };
  const handoffRel = path.join('.temp', 'page-inventory-capture', stage.name + '-handoff.json');
  const logRel = path.join('.temp', 'page-inventory-capture', stage.name + '.log.md');
  const handoff = {
    $schema: 'handoff-v1',
    id: 'coverage-page-inventory-' + stage.name,
    skill: SKILL,
    mode: 'direct',
    route: stage.route,
    objective: 'Execute the resolved route ' + stage.route + ' for the seeded coverage-page-inventory run: read the routed subroutine doc(s), invoke the scripted entry they name or follow their procedure, write their declared outputs, and log DONE or propagate a refusal/HALT.',
    inputs,
    verified_inputs: Object.keys(inputs),
    outputs: { log_path: logRel, deliverable_dir: SITE_REL },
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

  recordStageEvidence(stage, consumer.root, session, handoff, snapshotDir);
  verifyStage(stage, consumer, session);
  writeJson(path.join(RECORDINGS, stage.name, 'meta.json'), {
    source: 'live claude -p session, skill dispatch test-audit-backlink-portfolio route ' + stage.route,
    revision_hint: consumer.revision,
    captured_at: new Date().toISOString(),
    command: 'bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-page-inventory/capture.ts --stage ' + stage.name,
    consumer_root: consumer.root,
  });
  console.log('capture: stage ' + stage.name + ' — recorded');
}

async function main(): Promise<void> {
  const stageArg = process.argv.indexOf('--stage');
  const wanted = stageArg === -1 ? STAGES : STAGES.filter((s) => process.argv.slice(stageArg + 1).includes(s.name));
  if (wanted.length === 0) fail('unknown --stage; expected one of ' + STAGES.map((s) => s.name).join(', '));

  // Untracked leftovers from a failed run would trip the dirty-tree refusal;
  // clear only untracked entries inside named stage dirs — never this driver,
  // README or files from other leaves.
  const recRel = path.relative(ROOT, RECORDINGS);
  const stageNames = new Set(STAGES.map((s) => s.name));
  const recStatus = execFileSync('git', ['status', '--porcelain', '--', recRel], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (recStatus !== '') {
    const untracked = recStatus.split('\n').filter((l) => l.startsWith('??')).map((l) => l.slice(3).trim());
    if (untracked.length < recStatus.split('\n').length) fail('recording tree has staged/modified files; commit or revert first');
    for (const rel of untracked) {
      const top = path.relative(recRel, rel).split(path.sep)[0];
      if (!stageNames.has(top)) fail('untracked non-stage entry under recordings: ' + rel + ' — move it out or commit it');
      fs.rmSync(path.join(ROOT, rel), { recursive: true, force: true });
    }
  }

  const evidenceDir = fs.mkdtempSync(path.join(os.tmpdir(), 'page-inventory-capture-'));
  let consumer: ReplayConsumer | null = null;
  try {
    consumer = await createReplayConsumer(evidenceDir, { root: ROOT });
    for (const stage of wanted) {
      await runStage(stage, consumer);
    }
    console.log('capture: recordings written to ' + RECORDINGS);
  } finally {
    if (consumer !== null) removeTrustKey(consumer.root);
    fs.rmSync(evidenceDir, { recursive: true, force: true });
  }
}

await main();

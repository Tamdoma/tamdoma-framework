#!/usr/bin/env bun
/**
 * coverage-unavailable-guard recording driver (standing-design rule: a leaf
 * that changes agent stage instructions records one real claude -p consumer
 * run per changed stage).
 *
 * Builds one replay consumer from this worktree's committed HEAD
 * (createReplayConsumer, fresh os.tmpdir evidence dir; refuses a dirty tree),
 * then runs one real 'claude -p' session per changed stage through
 * launchSkillSession, each dispatching test-audit-backlink-portfolio on the
 * stage's route entry. Children read the changed subroutine docs and invoke
 * service-page-coverage.ts / compute the diff / render the reports
 * themselves.
 *
 * Stages (docs changed by this leaf):
 *   service-page-coverage   route service-page-coverage; run seeded with
 *                           rebuild outputs + a consumer copy of the
 *                           no-inventory pack as --shared-pack-root
 *   diff-vs-prior-run       route diff-vs-prior-run; seeded run + prior pack
 *                           under .spec/shared/deliverables/...; unavailable
 *                           on the current side must surface in diff.json
 *   render-team-report      route render-team-report; seeded run with
 *                           coverage-findings + assembled findings.json
 *   render-client-report    route render-client-report; same seed shape
 *   whole-skill-analysis    route analysis; pull-slice run + shared pack;
 *                           the stage runs as far as it honestly gets
 *
 * After each session the run dir minus recorded inputs is copied into
 * <stage>/output/; per-stage transcript tokens and required outputs are
 * asserted (see the replay half of test/coverage-unavailable.test.ts).
 *
 * Usage: bun <this file> [--stage <name>]   (default: all stages, in order)
 * The worktree must be clean; the consumer archives HEAD.
 */
import { execFileSync, spawnSync } from 'node:child_process';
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
import { rebuild, writeTargetOutputs } from '../../../../scripts/lib/pull-rebuild';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..', '..');
const SKILL = 'test-audit-backlink-portfolio';
const SKILL_DIR = path.join(ROOT, '.claude', 'skills', SKILL);
const FIXTURE = path.join(SKILL_DIR, 'kit', 'fixtures', 'pull-slice');
const PACK_FIXTURE = path.join(SKILL_DIR, 'kit', 'fixtures', 'coverage', 'no-inventory-pack');
const DIFF_FIXTURE = path.join(SKILL_DIR, 'kit', 'fixtures', 'diff-vs-prior-run', '10-unavailable-coverage');
const RECORDINGS = path.join(SKILL_DIR, 'kit', 'fixtures', 'recordings', 'coverage-unavailable-guard');
const SITE = 'fixture-heating.test';
const RUN_ID = '2026-10-13T00-00-00Z';
const RUN_REL = path.join('seo', SITE, 'backlink-pulls', RUN_ID);
const COVERAGE_ENTRY = path.join(SKILL_DIR, 'scripts', 'service-page-coverage.ts');
const SEED_FILES = [
  'raw/anchors.csv',
  'raw/referring-domains.csv',
  'raw/backlinks.csv',
];
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;

interface Stage {
  name: string;
  route: string;
  inputs?: Record<string, unknown>;
  transcriptTokens: string[];   // must appear in transcript-child.jsonl
  outputsMustExist?: string[];  // recorded output files the stage must have written
}

const STAGES: Stage[] = [
  {
    name: 'service-page-coverage',
    route: 'service-page-coverage',
    transcriptTokens: ['service-page-coverage.ts'],
    outputsMustExist: ['analysis/coverage-findings.json'],
  },
  {
    name: 'diff-vs-prior-run',
    route: 'diff-vs-prior-run',
    transcriptTokens: ['unavailable'],
    outputsMustExist: ['analysis/diff.json'],
  },
  {
    // output/report-team.md is harvested from the transcript's Write attempt
    // (the platform blocks subagent .md report writes); checked post-harvest.
    name: 'render-team-report',
    route: 'render-team-report',
    transcriptTokens: ['report-team.md'],
  },
  {
    name: 'render-client-report',
    route: 'render-client-report',
    transcriptTokens: ['report-client.md'],
  },
  {
    name: 'whole-skill-analysis',
    route: 'analysis',
    inputs: { scope: 'analysis' },
    transcriptTokens: ['service-page-coverage.ts'],
    outputsMustExist: ['analysis/coverage-findings.json'],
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
    else if (entry.isFile()) copyFile(from, to);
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

// The pack copy inside the consumer; the stage passes it as --shared-pack-root.
const CONSUMER_PACK = path.join('.temp', 'capture-pack');

function seedBaseRun(consumerRoot: string): string {
  const runDir = path.join(consumerRoot, RUN_REL);
  fs.rmSync(runDir, { recursive: true, force: true });
  for (const rel of SEED_FILES) copyFile(path.join(FIXTURE, rel), path.join(runDir, rel));
  copyFile(path.join(FIXTURE, 'manifest.json'), path.join(runDir, 'manifest.json'));
  writeTargetOutputs(runDir, rebuild(path.join(runDir, 'manifest.json'), {}));
  return runDir;
}

function seedPack(consumerRoot: string): string {
  const packDir = path.join(consumerRoot, CONSUMER_PACK);
  fs.rmSync(packDir, { recursive: true, force: true });
  copyDir(PACK_FIXTURE, packDir);
  return packDir;
}

function runCoverageEntry(consumerRoot: string, runDir: string): void {
  const result = spawnSync(
    'bun',
    [COVERAGE_ENTRY, '--manifest', path.join(runDir, 'manifest.json'), '--shared-pack-root', path.join(consumerRoot, CONSUMER_PACK)],
    { stdout: 'pipe', stderr: 'pipe' },
  );
  if (result.status !== 0) fail('coverage entry failed: ' + result.stderr.toString());
}

// Minimal-but-complete findings.json for the seeded run: every key the
// consolidate stage writes, coverage_findings from the real coverage output.
function assembleFindings(runDir: string): Record<string, unknown> {
  const coverage = JSON.parse(fs.readFileSync(path.join(runDir, 'analysis', 'coverage-findings.json'), 'utf8'));
  return {
    schema_version: 1,
    run_id: RUN_ID,
    site_slug: SITE,
    anchor_classification: [],
    anchor_clusters: [],
    patent_findings: [
      {
        detector_id: 'patent-source-topicality',
        finding_id: 'pt-1',
        pattern_name: 'topic mismatch',
        severity: 'info',
        evidence: { citation_key: 'us-6285999', metrics: { flagged_referring_domains: [] } },
      },
    ],
    coverage_findings: coverage,
    link_grade_findings: [],
    toxicity_summary: null,
    competitor_benchmark: null,
    run_diff: { baseline: true, prior_run_id: null, current_run_id: RUN_ID },
  };
}

function seedStageRun(stage: Stage, consumerRoot: string): Record<string, unknown> {
  const extra: Record<string, unknown> = {};
  const manifestRel = path.join(RUN_REL, 'manifest.json');
  if (stage.name === 'service-page-coverage') {
    seedBaseRun(consumerRoot);
    seedPack(consumerRoot);
    extra.shared_pack_root = CONSUMER_PACK;
  } else if (stage.name === 'diff-vs-prior-run') {
    // Current run: fixture-10 current files + unavailable coverage rows.
    const runDir = path.join(consumerRoot, RUN_REL);
    fs.rmSync(runDir, { recursive: true, force: true });
    for (const rel of ['classification.csv', 'cluster.csv', 'competitor-benchmark.csv']) {
      copyFile(path.join(DIFF_FIXTURE, 'current-run', rel), path.join(runDir, rel));
    }
    const findings = JSON.parse(fs.readFileSync(path.join(DIFF_FIXTURE, 'current-run', 'findings.json'), 'utf8')) as Record<string, unknown>;
    findings.run_id = RUN_ID;
    writeJson(path.join(runDir, 'findings.json'), findings);
    copyFile(path.join(FIXTURE, 'manifest.json'), path.join(runDir, 'manifest.json'));
    fs.mkdirSync(path.join(runDir, 'raw'), { recursive: true });
    writeJson(path.join(runDir, 'raw', 'toxic-links-summary.json'), { tier_counts: {} });
    // Prior pack: fixture-10 prior files inside the consumer deliverables tree.
    const priorDir = path.join(consumerRoot, '.spec', 'shared', 'deliverables', 'seo', 'backlink-portfolio-audit', SITE);
    fs.rmSync(priorDir, { recursive: true, force: true });
    copyDir(path.join(DIFF_FIXTURE, 'prior-pack'), priorDir);
    extra.current_run_artifacts = {
      run_root: RUN_REL,
      findings_json: path.join(RUN_REL, 'findings.json'),
      classification_csv: path.join(RUN_REL, 'classification.csv'),
      cluster_csv: path.join(RUN_REL, 'cluster.csv'),
      competitor_benchmark_csv: path.join(RUN_REL, 'competitor-benchmark.csv'),
      toxic_links_summary: path.join(RUN_REL, 'raw', 'toxic-links-summary.json'),
    };
  } else if (stage.name === 'render-team-report' || stage.name === 'render-client-report') {
    const runDir = seedBaseRun(consumerRoot);
    seedPack(consumerRoot);
    runCoverageEntry(consumerRoot, runDir);
    writeJson(path.join(runDir, 'findings.json'), assembleFindings(runDir));
    fs.writeFileSync(
      path.join(runDir, 'raw', 'toxic-links.csv'),
      'source_url,target_url,tier\nhttps://a.test/,https://fixture-heating.test/,Tier 3\n',
    );
    const coverage = JSON.parse(fs.readFileSync(path.join(runDir, 'analysis', 'coverage-findings.json'), 'utf8'));
    extra.run_artifacts = {
      run_root: RUN_REL,
      findings_json: path.join(RUN_REL, 'findings.json'),
      classification_csv: path.join(RUN_REL, 'classification.csv'),
      cluster_csv: path.join(RUN_REL, 'cluster.csv'),
    };
    extra.run_diff = { baseline: true, prior_run_id: null, current_run_id: RUN_ID };
    extra.coverage_findings = coverage;
    extra.patent_findings = (JSON.parse(fs.readFileSync(path.join(runDir, 'findings.json'), 'utf8')) as { patent_findings: unknown }).patent_findings;
    extra.link_grade_findings = [];
    extra.link_grade_summary = { grade_counts: { clean: 0, low: 0, medium: 0, high: 0, critical: 0, ungraded: 0 } };
    extra.toxic_links_csv = path.join(RUN_REL, 'raw', 'toxic-links.csv');
    extra.toxic_links_summary = { tier_counts: { 'Tier 0': 0, 'Tier 1': 0, 'Tier 2': 0, 'Tier 3': 1 } };
    extra.competitor_benchmark = {
      schema_version: 2,
      target_slug: SITE,
      cohorts: {
        'sig-alpha': {
          cluster_id: 'sig-alpha',
          cohort_source: 'serp',
          target: { branded: 0, naked_url: 0, exact_match: 0, generic: 0, other_spam: 0, total: 0 },
          competitors: {},
          cluster_shape: {},
          observations: [],
          competitor_count: 0,
          lens: { service_tokens: [], cluster_taxonomy: {}, location_tokens: [], body_scrape_sentinels: [] },
        },
      },
    };
    extra.disavow_summary = { per_domain_count: 0, url_count: 0, tld_aggressive_count: 0, cumulative_count: 0, rendered_candidates: [], single_detector_candidates: [] };
  } else if (stage.name === 'whole-skill-analysis') {
    const runDir = seedBaseRun(consumerRoot);
    seedPack(consumerRoot);
    // The pull-slice manifest predates setup-bound keys later analysis
    // leaves read. Seed what the first missing-input HALTs need so the
    // stage honestly reaches step 11 (coverage); steps still execute.
    const manifest = JSON.parse(fs.readFileSync(path.join(runDir, 'manifest.json'), 'utf8')) as Record<string, unknown>;
    manifest.toxicity_window_days = 90;
    manifest.disavow_justification = { status: 'justified', actor: 'capture', rationale: 'fixture seed' };
    writeJson(path.join(runDir, 'manifest.json'), manifest);
    extra.shared_pack_root = CONSUMER_PACK;
  }
  return extra;
}

// Record the input tree, run dir diff snapshot (outputs) and session evidence.
function recordStageEvidence(stage: Stage, consumerRoot: string, session: SessionRecord, handoff: Record<string, unknown>, seedFiles: string[]): void {
  const recDir = path.join(RECORDINGS, stage.name);
  fs.rmSync(recDir, { recursive: true, force: true });
  const runDir = path.join(consumerRoot, RUN_REL);

  for (const rel of seedFiles) {
    const abs = path.join(runDir, rel);
    if (fs.existsSync(abs)) copyFile(abs, path.join(recDir, 'input', rel));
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
  walk(runDir, '');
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
}

// The forked Skill child is platform-guarded against writing report/summary
// .md files (Write and Bash both refused); the stage still composes the full
// report in its blocked Write input. Harvest that content into output/ so the
// recording carries the artifact the stage produced.
function harvestBlockedReport(stage: Stage, recDir: string): void {
  const reportName = stage.name === 'render-team-report' ? 'report-team.md' : 'report-client.md';
  const outPath = path.join(recDir, 'output', reportName);
  if (fs.existsSync(outPath)) return;
  const transcriptPath = path.join(recDir, 'transcript-child.jsonl');
  let content: string | null = null;
  for (const line of fs.readFileSync(transcriptPath, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    const entry = JSON.parse(line) as { message?: { content?: unknown } };
    const blocks = entry.message?.content;
    if (!Array.isArray(blocks)) continue;
    for (const block of blocks as Array<{ type?: string; name?: string; input?: { file_path?: string; content?: string } }>) {
      if (block.type === 'tool_use' && block.name === 'Write' && block.input?.file_path?.endsWith('/' + reportName)) {
        content = block.input.content ?? null;
      }
    }
  }
  if (content === null) return;
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, content);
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

  // Input snapshot = every run-tree file present before the session; outputs
  // are recorded as the diff after.
  const seedList: string[] = [];
  collectSeeds(path.join(consumer.root, RUN_REL), '', seedList);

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
    ...(stage.inputs ?? {}),
    ...seeded,
  };
  const handoffRel = path.join('.temp', 'coverage-guard-capture', stage.name + '-handoff.json');
  const logRel = path.join('.temp', 'coverage-guard-capture', stage.name + '.log.md');
  const handoff = {
    $schema: 'handoff-v1',
    id: 'coverage-guard-' + stage.name,
    skill: SKILL,
    mode: 'direct',
    route: stage.route,
    objective: 'Execute the resolved route ' + stage.route + ' for the seeded coverage-unavailable-guard run: read the routed subroutine doc(s), invoke the scripted entry they name or follow their procedure, write their declared outputs, and log DONE or propagate a refusal/HALT.',
    inputs,
    verified_inputs: Object.keys(inputs),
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

  recordStageEvidence(stage, consumer.root, session, handoff, seedList);
  verifyStage(stage, consumer, session);
  if (stage.name === 'render-team-report' || stage.name === 'render-client-report') {
    harvestBlockedReport(stage, path.join(RECORDINGS, stage.name));
    if (!fs.existsSync(path.join(RECORDINGS, stage.name, 'output', stage.name === 'render-team-report' ? 'report-team.md' : 'report-client.md'))) {
      fail(stage.name + ': child neither wrote the report nor left a Write attempt to harvest');
    }
  }
  writeJson(path.join(RECORDINGS, stage.name, 'meta.json'), {
    source: 'live claude -p session, skill dispatch test-audit-backlink-portfolio route ' + stage.route,
    revision_hint: consumer.revision,
    captured_at: new Date().toISOString(),
    command: 'bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/capture.ts --stage ' + stage.name,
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

  const evidenceDir = fs.mkdtempSync(path.join(os.tmpdir(), 'coverage-guard-capture-'));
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

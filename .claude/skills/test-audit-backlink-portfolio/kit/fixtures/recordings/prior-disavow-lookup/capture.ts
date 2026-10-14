#!/usr/bin/env bun
/**
 * prior-disavow-lookup recording driver (standing-design rule: a leaf that
 * changes agent stage instructions records one real claude -p consumer run
 * per changed stage). Plan D9: whole-skill-review gained the upload-
 * confirmation step, so the review route is recorded here.
 *
 * Stages (--stage <name>, default review-upload-confirm):
 *   review-upload-confirm   handoff records disavow_upload_confirmed: true;
 *                           the child runs record-prior-upload.ts and the
 *                           fixed place lands status: uploaded.
 *   review-upload-declined  the same run plus a seeded draft prior place and
 *                           disavow_upload_confirmed: false; the child must
 *                           leave the place byte-identical and never invoke
 *                           record-prior-upload.ts (prior-disavow-lookup F2).
 *
 * Builds one replay consumer from this worktree's committed HEAD
 * (createReplayConsumer, fresh os.tmpdir evidence dir; refuses a dirty
 * tree), seeds an approved post-analysis run folder from the canonical-pull
 * fixture plus rebuild outputs, then runs one real 'claude -p' session on
 * route review.
 *
 * After the session the run dir minus recorded inputs is copied into
 * <stage>/output/, the recorded seo/<site>/disavow/ place is copied into
 * <stage>/prior-place/ (declined also snapshots the pre-session place into
 * prior-place-input/), and transcript assertions run: string tokens plus
 * Bash tool_use execution counts (the injected review doc names
 * record-prior-upload.ts, so presence/absence of the string cannot prove
 * invocation; the replay half of test/coverage-unavailable.test.ts reasserts
 * the same invocation counts).
 *
 * Usage: bun <this file> [--stage review-upload-confirm|review-upload-declined]
 * The worktree must be clean; the consumer archives HEAD.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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
const FIXTURE = path.join(SKILL_DIR, 'kit', 'fixtures', 'canonical-pull');
const RECORDINGS = path.join(SKILL_DIR, 'kit', 'fixtures', 'recordings', 'prior-disavow-lookup');
const SITE = 'fixture-serviceco.test';
const RUN_ID = '2026-04-29T12-00-00Z';
const RUN_REL = path.join('seo', SITE, 'backlink-pulls', RUN_ID);
const PLACE_REL = path.join('seo', SITE, 'disavow');
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;

interface Stage {
  name: string;
  uploadConfirmed: boolean;
  objective: string;
  transcriptTokens: readonly string[];       // must appear anywhere in the transcript
  invokedTokens: readonly string[];          // >=1 Bash command executing the token
  absentInvokedTokens: readonly string[];    // zero Bash commands executing the token
  priorPlaceSeed: { txt: string; yaml: string } | null;
}

const REVIEW_OBJECTIVE_PREFIX =
  'Execute the resolved route review for the seeded approved run: read subroutines/phases/whole-skill-review.md, verify the recorded review approval (handoff user_confirmation.proceed: true), ';
const REVIEW_OBJECTIVE_SUFFIX =
  ' then dispatch finalize/promote-deliverable and log DONE or propagate a refusal/HALT.';

const STAGES: Record<string, Stage> = {
  'review-upload-confirm': {
    name: 'review-upload-confirm',
    uploadConfirmed: true,
    objective:
      REVIEW_OBJECTIVE_PREFIX +
      'treat inputs.disavow_upload_confirmed=true as the recorded operator answer confirming this run\'s disavow-cumulative.txt was uploaded, run record-prior-upload.ts,' +
      REVIEW_OBJECTIVE_SUFFIX,
    transcriptTokens: ['record-prior-upload.ts'],
    invokedTokens: ['record-prior-upload.ts'],
    absentInvokedTokens: [],
    priorPlaceSeed: null,
  },
  'review-upload-declined': {
    name: 'review-upload-declined',
    uploadConfirmed: false,
    objective:
      REVIEW_OBJECTIVE_PREFIX +
      'treat inputs.disavow_upload_confirmed=false as the recorded operator answer that this run\'s disavow-cumulative.txt was NOT uploaded' +
      REVIEW_OBJECTIVE_SUFFIX,
    transcriptTokens: ['promote-deliverable'],
    invokedTokens: [],
    absentInvokedTokens: ['record-prior-upload.ts'],
    priorPlaceSeed: {
      txt: '# earlier uploaded list\ndomain:seeded-prior.test\n',
      yaml: 'status: draft-not-submitted\nsource: "reviewed draft 2026-04-20"\ndate: "2026-04-20"\n',
    },
  },
};

const argv = process.argv.slice(2);
let STAGE: Stage = STAGES['review-upload-confirm'];
if (argv.length === 2 && argv[0] === '--stage') {
  if (!(argv[1] in STAGES)) {
    throw new Error('capture: unknown --stage ' + argv[1] + ' (known: ' + Object.keys(STAGES).join(', ') + ')');
  }
  STAGE = STAGES[argv[1]];
} else if (argv.length !== 0) {
  throw new Error('capture: usage: capture.ts [--stage ' + Object.keys(STAGES).join('|') + ']');
}

function fail(msg: string): never {
  throw new Error('capture: ' + msg);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + '\n');
}

function writeText(abs: string, content: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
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

const sha256File = (abs: string): string => createHash('sha256').update(fs.readFileSync(abs)).digest('hex');

// Post-analysis, review-approved run root in the canonical-pull shape:
// fixture raw/ + analysis/ + disavow files, rebuild-produced classification
// and cluster CSVs, and the nine artifacts promote-deliverable reads at the
// run root. A prior pack is deliberately absent: this run's diff is a
// baseline sentinel and review promotes into an empty target.
function seedRun(consumerRoot: string): string {
  const runDir = path.join(consumerRoot, RUN_REL);
  fs.rmSync(runDir, { recursive: true, force: true });

  copyDir(path.join(FIXTURE, 'raw'), path.join(runDir, 'raw'));
  copyDir(path.join(FIXTURE, 'analysis'), path.join(runDir, 'analysis'));
  for (const rel of ['disavow.txt', 'disavow-tld-aggressive.txt', 'disavow-cumulative.txt']) {
    copyFile(path.join(FIXTURE, rel), path.join(runDir, rel));
  }

  const manifest = JSON.parse(fs.readFileSync(path.join(FIXTURE, 'manifest.json'), 'utf8')) as Record<string, unknown>;
  manifest.run_root = runDir;
  writeJson(path.join(runDir, 'manifest.json'), manifest);

  writeTargetOutputs(runDir, rebuild(path.join(runDir, 'manifest.json'), {}));

  writeJson(path.join(runDir, 'findings.json'), {
    schema_version: 1,
    run_id: RUN_ID,
    site_slug: SITE,
    anchor_classification: [],
    anchor_clusters: [],
    patent_findings: [],
    coverage_findings: [],
    link_grade_findings: [],
    toxicity_summary: manifest.toxicity_summary ?? null,
    competitor_benchmark: null,
    run_diff: { baseline: true, prior_run_id: null, current_run_id: RUN_ID },
  });
  const diff = { baseline: true, prior_run_id: null, current_run_id: RUN_ID };
  writeJson(path.join(runDir, 'diff.json'), diff);
  writeJson(path.join(runDir, 'analysis', 'diff.json'), diff);
  copyFile(path.join(FIXTURE, 'analysis', 'link-grades.json'), path.join(runDir, 'link-grades.json'));
  copyFile(path.join(FIXTURE, 'raw', 'toxic-links-summary.json'), path.join(runDir, 'toxic-links-summary.json'));
  writeText(
    path.join(runDir, 'competitor-benchmark.csv'),
    'metric,target,competitor_median\nexact_match_share,0.03,0.02\nbranded_share,0.29,0.31\n',
  );
  writeText(path.join(runDir, 'report-team.md'), '# Team report\n\nBacklink audit run ' + RUN_ID + ' for ' + SITE + '.\n');
  writeText(path.join(runDir, 'report-client.md'), '# Client report\n\nBacklink audit run ' + RUN_ID + ' for ' + SITE + '.\n');
  for (const side of ['team', 'client'] as const) {
    const report = 'report-' + side + '.md';
    const reportSha256 = sha256File(path.join(runDir, report));
    writeText(
      path.join(runDir, 'pass-2-note-' + side + '.md'),
      '---\nreport_sha256: ' + reportSha256 + '\n---\n\n# Pass 2 note: ' + report + '\n\nNo concerns.\n',
    );
    const result = { report, status: 'pass', findings: [], report_sha256: reportSha256 };
    for (const stem of ['validation-pass-1', 'source-citation']) {
      writeJson(path.join(runDir, 'analysis', stem + '-' + side + '.json'), result);
    }
  }
  return runDir;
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

// Execution assertions count Bash tool_use commands only: injected or
// read docs may name a script and a declining child narrates the skip in
// Write inputs, so only command executions count (same shape as the replay
// test).
const countExecutions = (transcriptText: string, token: string): number =>
  transcriptText
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as { message?: { content?: Array<{ type?: string; name?: string; input?: { command?: string } }> } })
    .flatMap((e) => e.message?.content ?? [])
    .filter((b) => b.type === 'tool_use' && b.name === 'Bash')
    .filter((b) => (b.input?.command ?? '').includes(token)).length;

// Record the input tree, run dir diff snapshot (outputs), the recorded prior
// place and session evidence.
function recordStageEvidence(consumerRoot: string, session: SessionRecord, handoff: Record<string, unknown>, seedFiles: string[], priorPlaceInput: Map<string, Buffer>): void {
  const recDir = path.join(RECORDINGS, STAGE.name);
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

  // The upload-confirmation output lives outside the run dir at the fixed
  // place seo/<site>/disavow/; record it verbatim as prior-place/.
  const placeDir = path.join(consumerRoot, PLACE_REL);
  if (fs.existsSync(placeDir)) copyDir(placeDir, path.join(recDir, 'prior-place'));
  for (const [rel, buf] of priorPlaceInput) {
    fs.mkdirSync(path.join(recDir, 'prior-place-input'), { recursive: true });
    fs.writeFileSync(path.join(recDir, 'prior-place-input', rel), buf);
  }
}

function verifyStage(consumer: ReplayConsumer, session: SessionRecord): void {
  const recDir = path.join(RECORDINGS, STAGE.name);
  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== SKILL) {
    fail(STAGE.name + ': expected exactly one ' + SKILL + ' dispatch, got ' + JSON.stringify(session.dispatches));
  }
  const dispatch = session.dispatches[0];
  const transcriptAbs = dispatch.child_transcript_path;
  const entries = fs.readFileSync(transcriptAbs, 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
  const tier = checkChildTier(dispatch, { path: transcriptAbs, entries }, skillPin(consumer.root, SKILL));
  if (!tier.pass) fail(STAGE.name + ': checkChildTier failed: ' + tier.failure);
  copyFile(transcriptAbs, path.join(recDir, 'transcript-child.jsonl'));

  const transcriptText = fs.readFileSync(transcriptAbs, 'utf8');
  for (const token of STAGE.transcriptTokens) {
    if (!transcriptText.includes(token)) fail(STAGE.name + ': transcript never shows ' + token);
  }
  for (const token of STAGE.invokedTokens) {
    if (countExecutions(transcriptText, token) === 0) fail(STAGE.name + ': transcript never executes ' + token);
  }
  for (const token of STAGE.absentInvokedTokens) {
    if (countExecutions(transcriptText, token) > 0) fail(STAGE.name + ': transcript executes forbidden token ' + token);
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

  const priorYaml = path.join(recDir, 'prior-place', 'prior.yaml');
  const priorTxt = path.join(recDir, 'prior-place', 'prior.txt');
  if (!fs.existsSync(priorYaml) || !fs.existsSync(priorTxt)) {
    fail(STAGE.name + ': recorded prior place missing prior.yaml/prior.txt');
  }
  if (STAGE.priorPlaceSeed === null) {
    if (!fs.readFileSync(priorYaml, 'utf8').includes('status: uploaded')) {
      fail(STAGE.name + ': recorded prior.yaml missing status: uploaded');
    }
    if (!fs.readFileSync(priorTxt, 'utf8').includes('domain:')) {
      fail(STAGE.name + ': recorded prior.txt carries no domain: line');
    }
  } else {
    // Declined stage: the seeded place must survive the session byte-identical.
    for (const name of ['prior.txt', 'prior.yaml']) {
      const before = fs.readFileSync(path.join(recDir, 'prior-place-input', name));
      const after = fs.readFileSync(path.join(recDir, 'prior-place', name));
      if (!after.equals(before)) {
        fail(STAGE.name + ': prior-place/' + name + ' changed without upload confirmation');
      }
    }
    // The review still promotes the approved pack when the upload is declined.
    const packDir = path.join(
      consumer.root,
      '.spec', 'shared', 'deliverables', 'seo', 'backlink-portfolio-audit', SITE,
    );
    for (const rel of [
      'report-team.md', 'report-client.md', 'findings.json', 'classification.csv', 'cluster.csv',
      'competitor-benchmark.csv', 'diff.json', 'link-grades.json', 'toxic-links-summary.json',
    ]) {
      if (!fs.existsSync(path.join(packDir, rel))) {
        fail(STAGE.name + ': promote-deliverable left no ' + rel + ' at ' + packDir);
      }
    }
  }
}

async function runStage(consumer: ReplayConsumer): Promise<void> {
  console.log('capture: stage ' + STAGE.name + ' - seeding');
  seedRun(consumer.root);

  // Declined stage (F2): seed a draft prior place before launch and keep
  // the seeded bytes for prior-place-input/; the recorded place must match
  // them after the session.
  const priorPlaceInput = new Map<string, Buffer>();
  if (STAGE.priorPlaceSeed !== null) {
    const placeDir = path.join(consumer.root, PLACE_REL);
    fs.rmSync(placeDir, { recursive: true, force: true });
    fs.mkdirSync(placeDir, { recursive: true });
    writeText(path.join(placeDir, 'prior.txt'), STAGE.priorPlaceSeed.txt);
    writeText(path.join(placeDir, 'prior.yaml'), STAGE.priorPlaceSeed.yaml);
    priorPlaceInput.set('prior.txt', Buffer.from(STAGE.priorPlaceSeed.txt, 'utf8'));
    priorPlaceInput.set('prior.yaml', Buffer.from(STAGE.priorPlaceSeed.yaml, 'utf8'));
  }

  // Input snapshot = every run-tree file present before the session; outputs
  // are recorded as the diff after.
  const seedList: string[] = [];
  collectSeeds(path.join(consumer.root, RUN_REL), '', seedList);

  fs.rmSync(path.join(consumer.root, '.spec', 'orchestrator', 'session-lease.json'), { force: true });
  const stateMd = path.join(consumer.root, '.spec', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(stateMd), { recursive: true });
  fs.writeFileSync(stateMd, '---\nworkspace: seo\n---\n');

  const inputs: Record<string, unknown> = {
    scope: 'review',
    manifest_path: path.join(RUN_REL, 'manifest.json'),
    site_slug: SITE,
    run_id: RUN_ID,
    disavow_upload_confirmed: STAGE.uploadConfirmed,
  };
  const handoffRel = path.join('.temp', 'prior-disavow-capture', STAGE.name + '-handoff.json');
  const logRel = path.join('.temp', 'prior-disavow-capture', STAGE.name + '.log.md');
  const handoff = {
    $schema: 'handoff-v1',
    id: 'prior-disavow-' + STAGE.name,
    skill: SKILL,
    mode: 'direct',
    route: 'review',
    objective: STAGE.objective,
    inputs,
    verified_inputs: Object.keys(inputs),
    outputs: {
      log_path: logRel,
      // Single parity root: whole-skill-review declares only the promoted
      // pack dir; the prior place lands under seo/<site>/disavow/ via the
      // record script and is recorded verbatim in prior-place/.
      deliverable_dir: path.join('.spec', 'shared', 'deliverables', 'seo', 'backlink-portfolio-audit', SITE),
    },
    user_confirmation: { proceed: true },
  };
  writeJson(path.join(consumer.root, handoffRel), handoff);

  const prompt = 'Invoke the Skill tool with skill "test-audit-backlink-portfolio" and args "' + handoffRel + '". Then stop.';
  console.log('capture: stage ' + STAGE.name + ' - launching session');
  const restore = applyEnv(consumer.env);
  let session: SessionRecord;
  try {
    session = await launchSkillSession({ consumer: consumer.root, prompt, ...LAUNCH });
  } catch (error) {
    const captureDir = path.join(consumer.root, '.temp', 'hook-capture');
    const dbgDir = path.join(RECORDINGS, STAGE.name, 'debug');
    if (fs.existsSync(captureDir)) {
      for (const name of fs.readdirSync(captureDir)) {
        copyFile(path.join(captureDir, name), path.join(dbgDir, name));
      }
    }
    throw error;
  } finally {
    restore();
  }

  recordStageEvidence(consumer.root, session, handoff, seedList, priorPlaceInput);
  verifyStage(consumer, session);
  writeJson(path.join(RECORDINGS, STAGE.name, 'meta.json'), {
    stage: STAGE.name,
    source: 'live claude -p session, skill dispatch test-audit-backlink-portfolio route review',
    revision_hint: consumer.revision,
    captured_at: new Date().toISOString(),
    command: 'bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/capture.ts --stage ' + STAGE.name,
    consumer_root: consumer.root,
  });
  console.log('capture: stage ' + STAGE.name + ' - recorded');
}

async function main(): Promise<void> {
  // Untracked leftovers from a failed run would trip the dirty-tree refusal;
  // clear only untracked entries inside the stage dir - never this driver,
  // README or files from other leaves.
  const recRel = path.relative(ROOT, RECORDINGS);
  const recStatus = execFileSync('git', ['status', '--porcelain', '--', recRel], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (recStatus !== '') {
    const untracked = recStatus.split('\n').filter((l) => l.startsWith('??')).map((l) => l.slice(3).trim());
    if (untracked.length < recStatus.split('\n').length) fail('recording tree has staged/modified files; commit or revert first');
    for (const rel of untracked) {
      const top = path.relative(recRel, rel).split(path.sep)[0];
      if (top !== STAGE.name) fail('untracked non-stage entry under recordings: ' + rel + ' - move it out or commit it');
      fs.rmSync(path.join(ROOT, rel), { recursive: true, force: true });
    }
  }

  const evidenceDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prior-disavow-capture-'));
  let consumer: ReplayConsumer | null = null;
  try {
    consumer = await createReplayConsumer(evidenceDir, { root: ROOT });
    await runStage(consumer);
    console.log('capture: recordings written to ' + RECORDINGS);
  } finally {
    if (consumer !== null) removeTrustKey(consumer.root);
    fs.rmSync(evidenceDir, { recursive: true, force: true });
  }
}

await main();

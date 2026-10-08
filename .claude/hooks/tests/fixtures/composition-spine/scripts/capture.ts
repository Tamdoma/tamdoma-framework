#!/usr/bin/env bun
/**
 * Composition-spine recording driver (brief-4 D8).
 *
 * Rebuilds nothing: rsyncs the worktree's .claude into the trusted consumer at
 * .temp/proof-34b/consumer so the run's skill docs match this lane, then runs
 * one real 'claude -p' session per recorded stage through launchSkillSession
 * (skipPermissions: false, parent model claude-sonnet-5-5, effort medium).
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 2
 *   bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 10
 *   (run --stage 2 before --stage 10; stage 10 consumes the stage-2 output)
 */
import { execFileSync, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  launchSkillSession,
  checkChildTier,
  type SessionRecord,
  type TranscriptEntry,
} from '../../../../../workflow/scripts/lib/session-trace';
import { extractFrontmatter } from '../../../../../hooks/infrastructure/frontmatter-utils';
import { acceptConsumerTrust } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
// The brief's trusted consumer dir pattern resolved to this lane's sibling:
// the shared proof-34b consumer is raced by concurrent lanes on
// .temp/hook-capture, so this lane captures through consumer-u4 (trust
// accepted via acceptConsumerTrust).
const CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-u4';
const FAMILY_REL = '.claude/hooks/tests/fixtures/composition-spine/family';
const REC_REL = '.claude/hooks/tests/fixtures/composition-spine/recordings';
const SPINE_TMP = '.temp/proof-34b/spine';
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

function fail(msg: string): never {
  console.error('capture: ' + msg);
  process.exit(1);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + '\n');
}

function readJson(abs: string): unknown {
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

function copyFile(src: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDir(src: string, dest: string): void {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else if (e.isFile()) fs.copyFileSync(s, d);
  }
}

// Sync the lane's .claude + dependency manifests into the consumer so the
// recorded run sees exactly this worktree's skill docs and hooks.
function syncConsumer(): void {
  if (!fs.existsSync(path.join(CONSUMER, '.claude', 'settings.json'))) {
    fs.mkdirSync(path.join(CONSUMER, '.claude'), { recursive: true });
    acceptConsumerTrust(CONSUMER);
    execFileSync('git', ['init', '-q'], { cwd: CONSUMER });
  }
  for (const dir of ['.claude', 'integrations', 'shared']) {
    const rsync = spawnSync(
      'rsync',
      ['-a', '--exclude', 'settings.local.json', ROOT + '/' + dir + '/', CONSUMER + '/' + dir + '/'],
      { encoding: 'utf8' },
    );
    if (rsync.status !== 0) fail('rsync ' + dir + ' failed: ' + rsync.stderr);
  }
  for (const rel of ['package.json', 'bun.lock', 'bunfig.toml', 'biome.json', 'tsconfig.base.json', 'tsconfig.hooks.json', 'tsconfig.skills.json']) {
    const src = path.join(ROOT, rel);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(CONSUMER, rel));
  }
  const install = spawnSync('bun', ['install', '--frozen-lockfile'], { cwd: CONSUMER, encoding: 'utf8' });
  if (install.status !== 0) fail('consumer bun install failed: ' + install.stderr);
  // Clear stale orchestration leases and leftover proof-lane state the
  // pending-log gate blocks on (shared consumer dirs accumulate prior lanes'
  // unread .spec logs; the pretool-skill gate refuses new Skill calls until
  // they are gone).
  fs.rmSync(path.join(CONSUMER, '.spec', 'orchestrator', 'session-lease.json'), { force: true });
  fs.rmSync(path.join(CONSUMER, '.temp', 'gate-route-binding'), { recursive: true, force: true });
}

function skillPin(skill: string): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(CONSUMER, '.claude', 'skills', skill, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(md) as { model?: unknown; effort?: unknown };
  if (typeof fm.model !== 'string' || typeof fm.effort !== 'string') {
    fail('skill ' + skill + ' missing model/effort pin');
  }
  return { model: fm.model as string, effort: fm.effort as string };
}

function saveCaptureSnapshot(recordingDir: string, session: SessionRecord): void {
  const captureDir = path.join(CONSUMER, '.temp', 'hook-capture');
  const ids = new Set<string>();
  for (const d of session.dispatches) {
    ids.add('pretool-' + d.tool_use_id + '.json');
    ids.add('posttool-' + d.tool_use_id + '.json');
    ids.add('subagentstop-' + d.agent_id + '.json');
  }
  for (const name of ids) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) copyFile(src, path.join(recordingDir, 'captures', name));
  }
}

function verifyDispatches(recordingDir: string, session: SessionRecord, expectedSkill: string): void {
  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== expectedSkill) {
    fail('expected exactly one ' + expectedSkill + ' dispatch, got ' + JSON.stringify(session.dispatches));
  }
  const dispatch = session.dispatches[0];
  const transcriptAbs = dispatch.child_transcript_path;
  const entries = fs.readFileSync(transcriptAbs, 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
  const tier = checkChildTier(dispatch, { path: transcriptAbs, entries }, skillPin(expectedSkill));
  if (!tier.pass) fail('checkChildTier failed: ' + tier.failure);
  copyFile(transcriptAbs, path.join(recordingDir, 'transcript-child.jsonl'));
}

async function runSession(prompt: string, recordingDir: string, expectedSkill: string): Promise<SessionRecord> {
  // launchSkillSession spawns inherit process.env; strip launcher-affecting
  // vars (same list as the acceptance consumer) for the session duration.
  const saved: Record<string, string> = {};
  for (const key of STRIPPED_ENV) {
    if (process.env[key] !== undefined) {
      saved[key] = process.env[key] as string;
      delete process.env[key];
    }
  }
  let session: SessionRecord;
  try {
    session = await launchSkillSession({ consumer: CONSUMER, prompt, ...LAUNCH });
  } finally {
    for (const [k, v] of Object.entries(saved)) process.env[k] = v;
  }
  writeJson(path.join(recordingDir, 'session.json'), session);
  verifyDispatches(recordingDir, session, expectedSkill);
  saveCaptureSnapshot(recordingDir, session);
  return session;
}

async function stage2(): Promise<void> {
  syncConsumer();
  const recDir = path.join(ROOT, REC_REL, 'stage-2');
  fs.rmSync(recDir, { recursive: true, force: true });
  const outDirRel = SPINE_TMP + '/out-composer';
  fs.mkdirSync(path.join(CONSUMER, outDirRel), { recursive: true });

  const handoff = {
    $schema: 'handoff-v1',
    id: 'spine-composer',
    skill: 'design-create-compositions',
    mode: 'direct',
    route: 'default',
    objective: [
      'Produce the SERVICE template composition for the composition-spine fixture family (pages: plumbing, drain-cleaning; write templates/service.json).',
      'Authority declarations must exercise every form:',
      '- one section joining the writer sections intro + detail as content_mapping ["intro", "detail"] with consumer "service-body"',
      '- one props-only stats section: content_mapping "props" with consumer "trust-stats" and resolved props.stats[]',
      '- one conditional combined section joining extras + promise with consumer "service-extras" and conditional true',
      '- one plain single-source section: content_mapping "cta"',
      'The highest-order section must be a non-conditional cta section.',
      'Every content-area section must carry a binding object per the skill contract (kit/contracts.md "Candidate Binding"): { consumer_id, sources, component, props: { <prop>: { "ref": "<source-id>" | "<source-id>#<h3-slug>" | ["<source-id-or-slice>", ...] } | { "literal": <value> } }, shown: string[] }, with consumer_id equal to the resolved consumer ID, sources the normalized writer-source list (empty for props-only sections), and shown the props the design renders.',
      'Every source listed in binding.sources must be claimed by refs on that section\u2019s binding.props. binding.props carries exactly one key per real prop the target component renders — never invent extra prop keys just to claim a source. When one prop consumes several sources, express it as an ordered ref list, e.g. "blocks": { "ref": ["intro", "detail"] }. The stub components in this fixture render only these prop names: comp-section-content renders blocks (string[]); comp-section-stats renders stats (array of {value, label}) plus optional heading; comp-section-cta renders headline, body, ctaText, ctaHref. binding.shown entries must come from the target component\u2019s renderable prop names.',
      'Keep templateType service and pages [plumbing, drain-cleaning].',
    ].join(' '),
    inputs: {
      output_path: outDirRel,
      component_library_path: FAMILY_REL + '/component-library',
      component_map: FAMILY_REL + '/component-library/_component-map.json',
      content_path: FAMILY_REL + '/content',
      ia_path: FAMILY_REL + '/ia/architecture.md',
      ia_pages: FAMILY_REL + '/ia/architecture.md',
      design_system_path: FAMILY_REL + '/design-system',
    },
    verified_inputs: ['output_path', 'component_library_path', 'component_map', 'content_path', 'ia_path', 'ia_pages', 'design_system_path'],
    outputs: { deliverable_dir: outDirRel + '/', log_path: SPINE_TMP + '/logs/composer.log.md' },
    user_confirmation: { proceed: true },
  };
  const handoffRel = SPINE_TMP + '/handoffs/composer.json';
  writeJson(path.join(CONSUMER, handoffRel), handoff);
  writeJson(path.join(recDir, 'handoff.json'), handoff);

  const prompt = 'Invoke the Skill tool with skill "design-create-compositions" and args "' + handoffRel + '". Then stop.';
  await runSession(prompt, recDir, 'design-create-compositions');

  const produced = path.join(CONSUMER, outDirRel, 'templates', 'service.json');
  if (!fs.existsSync(produced)) {
    fail('composer did not write ' + produced + ' (check session output)');
  }
  copyFile(produced, path.join(recDir, 'output', 'templates', 'service.json'));
  copyDir(path.join(CONSUMER, outDirRel), path.join(recDir, 'output'));
  const log = path.join(CONSUMER, SPINE_TMP, 'logs', 'composer.log.md');
  if (fs.existsSync(log)) copyFile(log, path.join(recDir, 'log.md'));
  writeJson(path.join(recDir, 'meta.json'), {
    stage: 2,
    skill: 'design-create-compositions',
    captured_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    revision_hint: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
    launch: { ...LAUNCH, prompt },
  });
  console.log('stage-2 captured: ' + produced);
}

async function stage10(): Promise<void> {
  const recDir = path.join(ROOT, REC_REL, 'stage-10');
  const stage2Out = path.join(ROOT, REC_REL, 'stage-2', 'output', 'templates', 'service.json');
  if (!fs.existsSync(stage2Out)) fail('stage-2 output missing; run --stage 2 first');

  // Stage-6 stand-in input: page-data produced by the real script extractor
  // over the recorded stage-2 composition + fixture writer markdown.
  const familyAbs = path.join(ROOT, FAMILY_REL);
  const outRoot = path.join(ROOT, REC_REL, '_extract-run'); // outside recDir: recDir is rmSync'd below
  fs.rmSync(outRoot, { recursive: true, force: true });
  fs.mkdirSync(path.join(outRoot, 'compositions'), { recursive: true });
  fs.copyFileSync(stage2Out, path.join(outRoot, 'compositions', 'service.json'));
  fs.cpSync(path.join(familyAbs, 'content', 'writer'), path.join(outRoot, 'writer'), { recursive: true });
  const membersPath = path.join(outRoot, 'members.json');
  const composition = JSON.parse(fs.readFileSync(stage2Out, 'utf8')) as { pages: string[] };
  fs.writeFileSync(membersPath, JSON.stringify(composition.pages));
  const extract = spawnSync('bun', [
    path.join(ROOT, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts'),
    '--family', 'services',
    '--composition', path.join(outRoot, 'compositions', 'service.json'),
    '--members', membersPath,
    '--writer-manifest', path.join(familyAbs, 'content', 'manifest.yaml'),
    '--writer', outRoot,
    '--out', path.join(outRoot, 'project'),
  ], { cwd: ROOT, encoding: 'utf8' });
  if (extract.status !== 0) fail('extractor failed on stage-2 output: ' + extract.stdout + extract.stderr);
  const pageDataSrc = path.join(outRoot, 'project', 'src', 'data', 'services');
  const pageDataRel = REC_REL + '/stage-10/inputs/page-data/services';
  const pageDataTmp = path.join(outRoot, 'page-data-snapshot');

  syncConsumer();

  fs.rmSync(recDir, { recursive: true, force: true });
  fs.mkdirSync(recDir, { recursive: true });
  fs.rmSync(pageDataTmp, { recursive: true, force: true });
  copyDir(pageDataSrc, pageDataTmp);
  fs.cpSync(pageDataTmp, path.join(recDir, 'inputs', 'page-data', 'services'), { recursive: true });
  copyFile(path.join(CONSUMER, SPINE_TMP, 'out-composer', 'templates', 'service.json'), path.join(recDir, 'inputs', 'composition.json'));
  copyFile(path.join(familyAbs, 'assembly', 'manifest.yaml'), path.join(recDir, 'inputs', 'manifest.yaml'));
  copyFile(path.join(familyAbs, 'assembly', '_batch-assignments.yaml'), path.join(recDir, 'inputs', '_batch-assignments.yaml'));
  copyFile(path.join(familyAbs, 'assembly', 'unit-specs', 'service-template.yaml'), path.join(recDir, 'inputs', 'service-template.spec.yaml'));

  const outPageRel = SPINE_TMP + '/site/src/pages/services/[...slug].astro';
  const logRel = SPINE_TMP + '/logs/dev-assemble-batch-b1.log.md';
  const item = {
    unit_id: 'service-template',
    unit_type: 'page',
    spec_path: REC_REL + '/stage-10/inputs/service-template.spec.yaml',
    path: outPageRel,
    output_path: outPageRel,
    composition_path: REC_REL + '/stage-10/inputs/composition.json',
    data_files: [
      REC_REL + '/stage-10/inputs/page-data/services/plumbing.json',
      REC_REL + '/stage-10/inputs/page-data/services/drain-cleaning.json',
    ],
  };
  const handoff = {
    $schema: 'handoff-v1',
    id: 'spine-assembly-b1',
    mode: 'direct',
    skill: 'dev-assemble-batch',
    objective: 'Assemble the SERVICE template route for the composition-spine fixture family. Page-data entries are keyed by consumer ID: place each entry in its declared composition section.',
    inputs: {
      batch_id: 1,
      manifest_path: REC_REL + '/stage-10/inputs/manifest.yaml',
      batch_assignments_path: REC_REL + '/stage-10/inputs/_batch-assignments.yaml',
      output_path: SPINE_TMP + '/site/',
    },
    verified_inputs: ['manifest_path', 'batch_assignments_path', 'output_path'],
    outputs: { deliverable_dir: SPINE_TMP + '/site/', log_path: logRel },
    work: { batchId: 'b1', parallel_max: 1, items: [item] },
    user_confirmation: { proceed: true },
  };
  const handoffRel = SPINE_TMP + '/handoffs/assemble.json';
  writeJson(path.join(CONSUMER, handoffRel), handoff);
  writeJson(path.join(recDir, 'handoff.json'), handoff);

  const prompt = 'Invoke the Skill tool with skill "dev-assemble-batch" and args "' + handoffRel + '". Then stop.';
  await runSession(prompt, recDir, 'dev-assemble-batch');

  const produced = path.join(CONSUMER, outPageRel);
  if (!fs.existsSync(produced)) fail('worker did not write ' + produced);
  copyFile(produced, path.join(recDir, 'output', 'site', 'src', 'pages', 'services', '[...slug].astro'));
  const log = path.join(CONSUMER, logRel);
  if (fs.existsSync(log)) copyFile(log, path.join(recDir, 'output', 'log.md'));
  writeJson(path.join(recDir, 'meta.json'), {
    stage: 10,
    skill: 'dev-assemble-batch',
    captured_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    revision_hint: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
    launch: { ...LAUNCH, prompt },
  });
  console.log('stage-10 captured: ' + produced);
}

const stage = process.argv[process.argv.indexOf('--stage') + 1];
if (stage === '2') await stage2();
else if (stage === '10') await stage10();
else fail('usage: capture.ts --stage 2|10');

#!/usr/bin/env bun
/**
 * CSP-spine recording driver (csp-contribution-compiler brief-5, plan D9).
 *
 * Rebuilds nothing: rsyncs the worktree's .claude into the lane-dedicated
 * trusted consumer at .temp/proof-34b/consumer-csp-spine so the run's skill
 * docs match this lane, then runs one real 'claude -p' session for stage 1
 * through launchSkillSession (skipPermissions: false, parent model
 * claude-sonnet-5-5, effort medium).
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts --stage 1
 *
 * Stage 1 is the whole operation: build the handoff, run the session,
 * verify the dispatch + child tier, copy the produced analytics-config.yaml
 * into recordings/stage-1/output/, write log.md + meta.json.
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
// Private consumer for this lane: the trusted consumer dir pattern at a
// lane-specific sibling under this worktree's .temp/, so concurrent proof
// lanes do not collide on .temp/hook-capture or .spec state.
const CONSUMER = path.join(ROOT, '.temp', 'proof-34b', 'consumer-csp-spine');
const INPUTS_REL = '.claude/hooks/tests/fixtures/csp-spine/inputs';
const REC_REL = '.claude/hooks/tests/fixtures/csp-spine/recordings';
const SPINE_TMP = '.temp/proof-34b/csp-spine';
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

function copyFile(src: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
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
  // Clear stale orchestration leases left by earlier crashed sessions.
  fs.rmSync(path.join(CONSUMER, '.spec', 'orchestrator', 'session-lease.json'), { force: true });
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
  // vars (same list as the composition-spine driver) for the session duration.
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

const CONVERSION_MD = `# Conversion goals — csp-spine fixture

## Primary CTA

Contact us through the consultation form to request a quote.

## Secondary CTA

Call the office phone number for urgent requests.

## Form fields

name, email, message

## Success metrics

form_submission completions per week
`;

// prep/analyze-requirements Step 0a reads /.spec/shared/business/goals/
// conversion.md unconditionally; the consumer starts with an empty .spec,
// so the driver seeds it before the session.
function seedConversionMd(): void {
  const p = path.join(CONSUMER, '.spec', 'shared', 'business', 'goals', 'conversion.md');
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, CONVERSION_MD);
}

async function stage1(): Promise<void> {
  syncConsumer();
  seedConversionMd();
  const recDir = path.join(ROOT, REC_REL, 'stage-1');
  fs.rmSync(recDir, { recursive: true, force: true });
  const outDirRel = SPINE_TMP + '/out-analytics';
  fs.mkdirSync(path.join(CONSUMER, outDirRel), { recursive: true });
  const logRel = SPINE_TMP + '/logs/analytics.log.md';

  const handoff = {
    $schema: 'handoff-v1',
    id: 'csp-spine-analytics',
    skill: 'arch-create-analytics-config',
    mode: 'direct',
    route: 'default',
    objective: [
      'Produce the analytics configuration for the csp-spine fixture (plan mode).',
      'The privacy-context record keeps Clarity on.',
      'Write analytics-config.yaml whose security block carries security.csp_contributions',
      '(typed list: producer, origin, directive, source, request_kind, applicability)',
      'plus security.csp_posture, and no security.headers and no csp_hints.',
    ].join(' '),
    inputs: {
      project_slug: 'csp-spine-fixture',
      privacy_context_path: INPUTS_REL + '/privacy-context.yaml',
      client_name: 'CSP Spine Fixture',
      website_url: 'https://fixture.example.test',
      mode: 'plan',
    },
    verified_inputs: ['project_slug', 'privacy_context_path', 'client_name', 'website_url', 'mode'],
    outputs: { deliverable_dir: outDirRel, log_path: logRel },
    user_confirmation: { proceed: true },
  };
  const handoffRel = SPINE_TMP + '/handoffs/analytics.json';
  writeJson(path.join(CONSUMER, handoffRel), handoff);
  writeJson(path.join(recDir, 'handoff.json'), handoff);

  const prompt = 'Invoke the Skill tool with skill "arch-create-analytics-config" and args "' + handoffRel + '". Then stop.';
  await runSession(prompt, recDir, 'arch-create-analytics-config');

  // The child resolves the handoff's relative output path against the repo
  // root, not the consumer cwd: check the consumer path first, then the
  // repo-root resolution it actually used.
  const candidates = [
    path.join(CONSUMER, outDirRel, 'analytics-config.yaml'),
    path.join(ROOT, outDirRel, 'analytics-config.yaml'),
  ];
  const produced = candidates.find((p) => fs.existsSync(p));
  if (produced === undefined) {
    fail('skill did not write analytics-config.yaml at ' + candidates.join(' or ') + ' (check session output)');
  }
  copyFile(produced, path.join(recDir, 'output', 'analytics-config.yaml'));
  const logCandidates = [path.join(CONSUMER, logRel), path.join(ROOT, logRel)];
  const log = logCandidates.find((p) => fs.existsSync(p));
  if (log !== undefined) copyFile(log, path.join(recDir, 'log.md'));
  writeJson(path.join(recDir, 'meta.json'), {
    stage: 1,
    skill: 'arch-create-analytics-config',
    captured_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    revision_hint: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
    launch: { ...LAUNCH, prompt },
  });
  console.log('stage-1 captured: ' + produced);
}

const stage = process.argv[process.argv.indexOf('--stage') + 1];
if (stage === '1') await stage1();
else fail('usage: capture.ts --stage 1');

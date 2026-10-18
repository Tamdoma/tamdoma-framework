#!/usr/bin/env bun
/**
 * Page-inventory ingest recording driver (technical-page-inventory brief U3,
 * plan D10). csp-spine capture.ts shape over createReplayConsumer.
 *
 * Archives this worktree's committed HEAD into a replay consumer at
 * .temp/technical-page-inventory/evidence/consumer (createReplayConsumer
 * refuses a dirty tree, self-accepts trust, and runs bun install), writes the
 * analysis-route handoff, runs one real 'claude -p' session (parent
 * claude-sonnet-5-5/medium, --allowedTools Skill), then records the dispatch
 * captures, child transcript, handoff, and the produced deliverable into
 * kit/fixtures/recordings/technical-page-inventory/. Every copied artifact is
 * relativized: the consumer root becomes <consumer> and the operator home and
 * worktree root become <home>/<worktree>.
 *
 * Usage:
 *   bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts \
 *     [--manifest <path to a crawl bundle's manifest.json>] \
 *     [--dest <recording case directory>] \
 *     [--expect-stop]
 *
 * --manifest defaults to the page-inventory fixture manifest; the bundle
 * (manifest.json plus raw/ beside it) is materialized inside the replay
 * consumer and site_slug comes from the manifest. --dest defaults to the
 * technical-page-inventory recording case dir. --expect-stop records an
 * incomplete-input session: it requires findings.json and remediation-plan.md
 * to be absent instead of produced, and writes meta.json expect_stop: true.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  launchSkillSession,
  checkChildTier,
  type SessionRecord,
  type TranscriptEntry,
} from '../../../workflow/scripts/lib/session-trace';
import { extractFrontmatter } from '../../../hooks/infrastructure/frontmatter-utils';
import { createReplayConsumer, type ReplayConsumer } from '../../../workflow/scripts/lib/satellite-replay-consumer';

// ..x4 from .claude/skills/test-audit-technical-seo/scripts/, the same depth
// satellite-replay-consumer.ts derives FRAMEWORK_ROOT with from its lib dir.
const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..');
const SKILL = 'test-audit-technical-seo';
const DRIVER_REL = '.claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts';
const DEFAULT_MANIFEST_REL = '.claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/manifest.json';
const DEFAULT_CASE_REL = '.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-page-inventory';
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

interface CaptureArgs {
  manifestAbs: string;
  caseDir: string;
  caseName: string;
  captureCommand: string;
  expectStop: boolean;
}

// Parsed before any filesystem mutation: a bad invocation must not delete
// the default case dir or tmp area (the old fixed driver deleted first).
function parseArgs(): CaptureArgs {
  const args = process.argv.slice(2);
  const flags = new Map<string, string>();
  const expectStop = args.includes('--expect-stop');
  const pairs = args.filter((a) => a !== '--expect-stop');
  for (let i = 0; i < pairs.length; i += 2) {
    if (pairs[i] !== '--manifest' && pairs[i] !== '--dest') {
      fail('unrecognized or dangling argument ' + JSON.stringify(args) + '; usage: --manifest <path> --dest <dir> [--expect-stop]');
    }
    if (i + 1 >= pairs.length || pairs[i + 1].startsWith('--')) {
      fail('missing value for ' + pairs[i] + '; usage: --manifest <path> --dest <dir> [--expect-stop]');
    }
    flags.set(pairs[i], pairs[i + 1]);
  }
  const manifestAbs = flags.has('--manifest') ? path.resolve(flags.get('--manifest')!) : path.join(ROOT, DEFAULT_MANIFEST_REL);
  if (!fs.existsSync(manifestAbs)) {
    fail('manifest not found: ' + manifestAbs);
  }
  if (path.basename(manifestAbs) !== 'manifest.json') {
    fail('--manifest must name a crawl bundle manifest.json, got ' + manifestAbs);
  }
  const caseDir = flags.has('--dest') ? path.resolve(flags.get('--dest')!) : path.join(ROOT, DEFAULT_CASE_REL);
  const manifest = JSON.parse(fs.readFileSync(manifestAbs, 'utf8')) as { site_slug?: unknown };
  if (typeof manifest.site_slug !== 'string' || manifest.site_slug === '') {
    fail('manifest lacks a site_slug string: ' + manifestAbs);
  }
  const caseName = path.basename(caseDir);
  const captureCommand =
    'bun ' + DRIVER_REL + ' --manifest ' + manifestAbs + ' --dest ' + caseDir + (expectStop ? ' --expect-stop' : '');
  return { manifestAbs, caseDir, caseName, captureCommand, expectStop };
}

let CASE_DIR = '';
let STAGE_DIR = '';
let TMP_REL = '';
let HANDOFF_REL = '';
let DELIVERABLE_REL = '';
let LOG_REL = '';
let MANIFEST_REL = '';
let SITE_SLUG = '';
let EVIDENCE_DIR = '';
let CAPTURE_COMMAND = '';

const startedAt = Date.now();

function fail(msg: string): never {
  throw new Error('capture-page-inventory-ingest: ' + msg);
}

// Stages the manifest's bundle (manifest.json + raw/) inside the consumer at
// TMP_REL/staging and returns the manifest's repo-relative path there.
function stageBundle(consumerRoot: string, manifestAbs: string): string {
  const bundleDir = path.dirname(manifestAbs);
  const stagingRel = TMP_REL + '/staging';
  const stagingAbs = path.join(consumerRoot, stagingRel);
  fs.mkdirSync(stagingAbs, { recursive: true });
  for (const name of ['manifest.json', 'raw']) {
    const src = path.join(bundleDir, name);
    if (fs.existsSync(src)) fs.cpSync(src, path.join(stagingAbs, name), { recursive: true });
  }
  return stagingRel + '/manifest.json';
}

function log(msg: string): void {
  console.log('[capture] ' + msg);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + '\n');
}

function writeText(abs: string, content: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

// Replace operator paths in recorded text. The claude transcript dir slug
// (~/.claude/projects/<slug>/) encodes every non-alphanumeric as '-', not the
// verbatim path, so it folds first; then the real consumer root (which sits
// under the worktree root), the worktree root, and the operator home.
function consumerSlug(): string {
  return consumerRoot.replace(/[^a-zA-Z0-9]/g, '-');
}

function relativize(content: string): string {
  return content
    .split(consumerSlug()).join('-consumer')
    .split(consumerRoot).join('<consumer>')
    .split(ROOT).join('<worktree>')
    .split(os.homedir()).join('<home>');
}

function recordCopy(src: string, dest: string): void {
  writeText(dest, relativize(fs.readFileSync(src, 'utf8')));
}

function readTranscript(file: string): TranscriptEntry[] {
  return fs.readFileSync(file, 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
}

function skillPin(): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(consumerRoot, '.claude', 'skills', SKILL, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(md) as { model?: unknown; effort?: unknown };
  if (typeof fm.model !== 'string' || typeof fm.effort !== 'string') {
    fail('skill ' + SKILL + ' missing model/effort pin');
  }
  return { model: fm.model, effort: fm.effort };
}

// The consumer's committed settings.json has no availableModels; grant the
// child's pinned model the way record-satellite-write-stage does.
function writeAvailableModels(pin: { model: string; effort: string }): void {
  const settingsPath = path.join(consumerRoot, '.claude', 'settings.json');
  const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8')) as Record<string, unknown>;
  writeJson(settingsPath, { ...settings, availableModels: [pin.model, LAUNCH.model] });
}

function validateHandoff(handoffRel: string): void {
  const run = spawnSync('bun', ['.claude/hooks/scripts/validate-handoff.ts', SKILL, handoffRel], {
    cwd: consumerRoot,
    env: process.env,
    encoding: 'utf8',
  });
  if (run.status !== 0) {
    fail('validate-handoff refused the handoff: ' + run.stdout + run.stderr);
  }
  log('validate-handoff: ' + run.stdout.trim());
}

// launchSkillSession discards the claude JSON result. Tee the claude child's
// stdout so cost and the result text are captured without editing the shared
// helper (capture-shared.ts pattern).
function captureClaudeStdout(): { result: () => Promise<string>; restore: () => void } {
  const original = Bun.spawn;
  let captured: Promise<string> = Promise.resolve('');
  Bun.spawn = ((...spawnArgs: unknown[]) => {
    const proc = (original as (...a: unknown[]) => ReturnType<typeof Bun.spawn>)(...spawnArgs);
    const argv = spawnArgs[0];
    if (!Array.isArray(argv) || argv[0] !== 'claude' || !(proc.stdout instanceof ReadableStream)) return proc;
    const [forSession, forCapture] = proc.stdout.tee();
    captured = new Response(forCapture).text();
    return new Proxy(proc, {
      get(target, prop) {
        if (prop === 'stdout') return forSession;
        const value = Reflect.get(target, prop, target) as unknown;
        return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
      },
    });
  }) as typeof Bun.spawn;
  return { result: () => captured, restore: () => { Bun.spawn = original; } };
}

let consumerRoot = '';

async function runSession(prompt: string): Promise<{ session: SessionRecord; claudeResult: string }> {
  // consumer.env is already filtered for launcher-affecting vars; applying it
  // gives the session spawn PATH and the trap log path. The STRIPPED_ENV list
  // covers what the driver itself exports.
  Object.assign(process.env, consumer.env);
  for (const key of STRIPPED_ENV) delete process.env[key];
  const tee = captureClaudeStdout();
  let session: SessionRecord;
  try {
    session = await launchSkillSession({ consumer: consumerRoot, prompt, ...LAUNCH });
  } finally {
    tee.restore();
  }
  return { session, claudeResult: await tee.result() };
}

function verifyDispatch(session: SessionRecord, pin: { model: string; effort: string }): void {
  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== SKILL) {
    fail('expected exactly one ' + SKILL + ' dispatch, got ' + JSON.stringify(session.dispatches));
  }
  const dispatch = session.dispatches[0];
  const transcriptAbs = dispatch.child_transcript_path;
  const tier = checkChildTier(dispatch, { path: transcriptAbs, entries: readTranscript(transcriptAbs) }, pin);
  if (!tier.pass) fail('checkChildTier failed: ' + tier.failure);
}

function copyArtifacts(session: SessionRecord): void {
  const dispatch = session.dispatches[0];
  // session.json relativized: cwd and dispatch paths carry the consumer root
  // and the operator home; the transcript pointer becomes the recorded file.
  const relativized = JSON.parse(relativize(JSON.stringify(session))) as SessionRecord;
  relativized.dispatches[0].child_transcript_path = 'transcript-child.jsonl';
  writeJson(path.join(STAGE_DIR, 'session.json'), relativized);
  recordCopy(dispatch.child_transcript_path, path.join(STAGE_DIR, 'transcript-child.jsonl'));
  const captureDir = path.join(consumerRoot, '.temp', 'hook-capture');
  for (const name of [
    'pretool-' + dispatch.tool_use_id + '.json',
    'posttool-' + dispatch.tool_use_id + '.json',
    'subagentstop-' + dispatch.agent_id + '.json',
  ]) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) recordCopy(src, path.join(STAGE_DIR, 'captures', name));
  }
  recordCopy(path.join(consumerRoot, HANDOFF_REL), path.join(STAGE_DIR, 'handoff.json'));
}

// The child resolves handoff-relative output paths against the repo root, not
// the consumer cwd: check the consumer path first, then the worktree root.
function firstProduced(rel: string): string | undefined {
  return [path.join(consumerRoot, rel), path.join(ROOT, rel)].find((p) => fs.existsSync(p));
}

function copyDeliverable(expectStop: boolean): { findingsRel: string | null; planRel: string | null } {
  const findingsRel = DELIVERABLE_REL + 'findings.json';
  const findings = firstProduced(findingsRel);
  if (expectStop) {
    // Incomplete-input recording: the run is correct when no pack exists.
    if (findings !== undefined || firstProduced(DELIVERABLE_REL + 'remediation-plan.md') !== undefined) {
      fail('--expect-stop run produced a deliverable at ' + findingsRel);
    }
    return { findingsRel: null, planRel: null };
  }
  if (findings === undefined) {
    fail('skill did not write findings.json at ' + path.join(consumerRoot, findingsRel) + ' or ' + path.join(ROOT, findingsRel));
  }
  recordCopy(findings, path.join(STAGE_DIR, 'output', 'findings.json'));
  const planRel = DELIVERABLE_REL + 'remediation-plan.md';
  const plan = firstProduced(planRel);
  if (plan !== undefined) recordCopy(plan, path.join(STAGE_DIR, 'output', 'remediation-plan.md'));
  return { findingsRel, planRel: plan === undefined ? null : planRel };
}

interface FindingsShape {
  findings?: unknown[];
  page_inventory?: { manifest_status?: string; source_file?: string; pages?: { address?: string }[] };
}

function summarizeFindings(findingsRel: string): string[] {
  const doc = JSON.parse(fs.readFileSync(path.join(STAGE_DIR, 'output', 'findings.json'), 'utf8')) as FindingsShape;
  const lines: string[] = [];
  const inv = doc.page_inventory;
  if (inv === undefined) {
    lines.push('- page_inventory: ABSENT in recorded findings.json');
    return lines;
  }
  const pages = inv.pages ?? [];
  lines.push(
    '- findings.json (' + findingsRel + '): findings=' + (Array.isArray(doc.findings) ? doc.findings.length : 'not-array')
      + ', page_inventory.manifest_status=' + String(inv.manifest_status)
      + ', source_file=' + String(inv.source_file)
      + ', pages=' + pages.length,
  );
  return lines;
}

function cleanup(): void {
  fs.rmSync(consumerRoot, { recursive: true, force: true });
  const store = path.join(os.homedir(), '.claude.json');
  if (!fs.existsSync(store)) return;
  const data = JSON.parse(fs.readFileSync(store, 'utf8')) as { projects?: Record<string, unknown> };
  if (data.projects === undefined) return;
  const kept = Object.entries(data.projects).filter(([key]) => key !== consumerRoot && !key.startsWith(consumerRoot + path.sep));
  fs.writeFileSync(store, JSON.stringify({ ...data, projects: Object.fromEntries(kept) }, null, 2) + '\n', 'utf8');
}

let consumer: ReplayConsumer;

async function main(): Promise<void> {
  const parsed = parseArgs();
  CASE_DIR = parsed.caseDir;
  STAGE_DIR = path.join(CASE_DIR, '01-ingest');
  TMP_REL = '.temp/' + parsed.caseName;
  HANDOFF_REL = TMP_REL + '/handoff.json';
  DELIVERABLE_REL = TMP_REL + '/deliverable/';
  LOG_REL = TMP_REL + '/logs/ingest.md';
  EVIDENCE_DIR = path.join(ROOT, '.temp', parsed.caseName, 'evidence');
  CAPTURE_COMMAND = parsed.captureCommand;
  SITE_SLUG = (JSON.parse(fs.readFileSync(parsed.manifestAbs, 'utf8')) as { site_slug: string }).site_slug;

  fs.rmSync(path.join(ROOT, TMP_REL), { recursive: true, force: true });
  fs.rmSync(CASE_DIR, { recursive: true, force: true });
  consumer = await createReplayConsumer(EVIDENCE_DIR);
  consumerRoot = consumer.root;
  MANIFEST_REL = stageBundle(consumerRoot, parsed.manifestAbs);
  const pin = skillPin();
  writeAvailableModels(pin);

  fs.mkdirSync(path.join(consumerRoot, DELIVERABLE_REL), { recursive: true });
  fs.mkdirSync(path.join(consumerRoot, path.dirname(LOG_REL)), { recursive: true });
  const handoff = {
    $schema: 'handoff-v1',
    id: parsed.caseName + '-ingest',
    skill: SKILL,
    mode: 'direct',
    route: 'analysis',
    objective:
      'Run the analysis route for the crawl export in ' + MANIFEST_REL + ': ingest the Screaming Frog bundle into findings.json and triage it into remediation-plan.md.',
    inputs: {
      scope: 'analysis',
      manifest_path: MANIFEST_REL,
      site_slug: SITE_SLUG,
      deliverable_dir: DELIVERABLE_REL,
      // Triage's required path input is satisfied in-phase: it names the
      // findings.json the ingest subroutine declares in outputs_written.
      findings_path: DELIVERABLE_REL + 'findings.json',
    },
    verified_inputs: ['scope', 'manifest_path', 'site_slug', 'deliverable_dir', 'findings_path'],
    outputs: { deliverable_dir: DELIVERABLE_REL, log_path: LOG_REL },
    user_confirmation: { proceed: true },
  };
  writeJson(path.join(consumerRoot, HANDOFF_REL), handoff);
  validateHandoff(HANDOFF_REL);

  const prompt = 'Invoke the Skill tool with skill "' + SKILL + '" and args "' + HANDOFF_REL + '". Then stop.';
  const { session, claudeResult } = await runSession(prompt);
  verifyDispatch(session, pin);
  copyArtifacts(session);
  const produced = copyDeliverable(parsed.expectStop);

  const transcriptText = fs.readFileSync(path.join(STAGE_DIR, 'transcript-child.jsonl'), 'utf8');
  const mapperRan = transcriptText.includes('build-page-inventory.ts');
  const findingsLines =
    produced.findingsRel === null
      ? ['- findings.json: NOT produced (expect-stop incomplete-input stop)']
      : summarizeFindings(produced.findingsRel);
  // session-trace spawns claude with stdout at a file, so the tee only
  // captures when a future change streams it; empty means no parseable result.
  const cost = claudeResult === '' ? null : ((JSON.parse(claudeResult) as { total_cost_usd?: number }).total_cost_usd ?? null);
  const wallSeconds = Math.round((Date.now() - startedAt) / 1000);

  const logLines = [
    '# Capture log — ' + parsed.caseName + ' ingest',
    '',
    '- capture_command: ' + CAPTURE_COMMAND,
    '- source_revision: ' + consumer.revision,
    '- consumer: <consumer> (replay consumer of ' + consumer.revision.slice(0, 7) + ', removed after capture)',
    '- session_id: ' + session.session_id,
    '- dispatch: ' + session.dispatches[0].tool_use_id + ' -> ' + session.dispatches[0].agent_id,
    '- child tier: ' + pin.model + '/' + pin.effort + ' (checkChildTier pass)',
    '- claude result cost usd: ' + String(cost),
    '- wall seconds: ' + wallSeconds,
    '',
    '## Stage output',
    '',
    ...findingsLines,
    '- remediation-plan.md: ' + (produced.planRel === null ? 'not produced' : produced.planRel),
    '- build-page-inventory.ts in child transcript: ' + (mapperRan ? 'HIT' : 'MISS — mapper invocation not visible in the recorded transcript'),
    '',
  ];
  writeText(path.join(CASE_DIR, 'log.md'), logLines.join('\n'));
  writeJson(path.join(CASE_DIR, 'meta.json'), {
    case: parsed.caseName,
    stage: '01-ingest',
    expect_stop: parsed.expectStop,
    skill: SKILL,
    capture_command: CAPTURE_COMMAND,
    source_revision: consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    launch: { ...LAUNCH, prompt },
    child_pin: pin,
    session_id: session.session_id,
    total_cost_usd: cost,
    wall_seconds: wallSeconds,
  });
  log('recording written to ' + path.relative(ROOT, CASE_DIR) + ' (' + wallSeconds + 's)');
}

try {
  await main();
} catch (error) {
  console.error('[capture] FAILED, evidence kept at ' + EVIDENCE_DIR);
  throw error;
}
cleanup();

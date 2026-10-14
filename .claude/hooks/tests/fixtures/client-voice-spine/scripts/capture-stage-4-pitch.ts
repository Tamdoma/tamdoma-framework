#!/usr/bin/env bun
/**
 * Client-voice spine stage 4 pitch recording driver (pitch-writing-brief U4).
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts --case accept|missing-prospect-noun|all [--evidence-root <dir>]
 *
 * Per case: builds a replay consumer from the committed HEAD, seeds the agency
 * business folder, the prospect records and the committed outline and manifest,
 * validates the handoff inside the consumer, runs one real 'claude -p' session
 * for write-draft-pitch-copy, verifies one dispatch at claude-sonnet-5-5/high,
 * and writes recordings/stage-4-pitch/<case>/. Every consumer is built before
 * the first session. The evidence root is --evidence-root or a fresh mkdtemp
 * under os.tmpdir() (printed at run start); the consumer trust entries are
 * removed afterwards on success and on failure. On success the evidence dirs
 * and an owned root are removed; caller holders are preserved. On failure each case dir is reduced to its kept
 * set (failure.json naming the error, trap.log, the consumer's .spec state
 * and .temp outputs), the rest of the consumer tree is removed and the kept
 * dirs are printed. Cases run sequentially.
 */
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  checkChildTier,
  launchSkillSession,
  type SessionRecord,
  type TranscriptEntry,
} from '../../../../../workflow/scripts/lib/session-trace';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';

type CaseName = 'accept' | 'missing-prospect-noun';

const CASES: readonly CaseName[] = ['accept', 'missing-prospect-noun'];
const SKILL = 'write-draft-pitch-copy';
const PIN = { model: 'claude-sonnet-5-5', effort: 'high' } as const;
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;
const STRIPPED_ENV: readonly string[] = [
  'ANTHROPIC_API_KEY',
  'CLAUDE_PROJECT_DIR',
  'TAMDOMA_TEST_SPEC_ROOT',
  'CLAUDE_CODE_EFFORT_LEVEL',
  'CLAUDE_CODE_SUBAGENT_MODEL',
  'CLAUDE_CODE_SUBAGENT_MODEL_FORCE',
];

const REPO = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const SPINE_FIXTURES = path.join(REPO, '.claude', 'hooks', 'tests', 'fixtures', 'client-voice-spine');
const PITCH_FIXTURES = path.join(SPINE_FIXTURES, 'stage-4-pitch');
const COMMITTED_INPUTS = path.join(PITCH_FIXTURES, 'inputs');
const RECORDINGS = path.join(SPINE_FIXTURES, 'recordings', 'stage-4-pitch');
// Kept-evidence root: fresh mkdtemp under os.tmpdir() assigned in the run
// block; REPO_SPINE_TMP deletes the legacy checkout staging dir.
let EVIDENCE_ROOT: string;
const REPO_SPINE_TMP = path.join(REPO, '.temp', 'client-voice-spine');

const SPINE_TMP_REL = '.temp/client-voice-spine';
// A real accept child grepped the consumer and read the spine test before writing.
const SPINE_TEST_RELS: readonly string[] = [
  '.claude/hooks/tests/client-voice-spine.test.ts',
  '.claude/hooks/tests/fixtures/client-voice-spine',
];
const PROSPECT_REL = '.spec/workspaces/pitch/hollow-brook/prospect';
const AGENCY_REL = '.spec/shared/business';
const OUTLINE_FILE: Record<CaseName, string> = {
  accept: 'pitch-outline.json',
  'missing-prospect-noun': 'pitch-outline-missing-noun.json',
};

interface Seed {
  source: string;       // absolute path in this repo
  consumerRel: string;  // destination under the consumer root
  snapshotRel: string;  // destination under the recording's inputs/
}

function seedsFor(caseName: CaseName): Seed[] {
  const outline = OUTLINE_FILE[caseName];
  return [
    { source: path.join(PITCH_FIXTURES, 'business'), consumerRel: AGENCY_REL, snapshotRel: 'business' },
    { source: path.join(PITCH_FIXTURES, 'prospect', 'notes.md'), consumerRel: `${PROSPECT_REL}/notes.md`, snapshotRel: 'prospect/notes.md' },
    { source: path.join(SPINE_FIXTURES, 'website', 'business'), consumerRel: `${PROSPECT_REL}/business`, snapshotRel: 'prospect/business' },
    { source: path.join(COMMITTED_INPUTS, outline), consumerRel: `${SPINE_TMP_REL}/inputs/${outline}`, snapshotRel: outline },
    { source: path.join(COMMITTED_INPUTS, 'source-manifest.json'), consumerRel: `${SPINE_TMP_REL}/inputs/source-manifest.json`, snapshotRel: 'source-manifest.json' },
  ];
}

interface PitchHandoff {
  $schema: 'handoff-v1';
  id: string;
  skill: typeof SKILL;
  mode: 'direct';
  objective: string;
  inputs: {
    pitch_outline_path: string;
    source_manifest_path: string;
    business_data_path: string;
    output_path: string;
  };
  verified_inputs: string[];
  outputs: { deliverable_dir: string; log_path: string };
  user_confirmation: { proceed: true };
}

function buildHandoff(caseName: CaseName): PitchHandoff {
  const inputs = {
    pitch_outline_path: `${SPINE_TMP_REL}/inputs/${OUTLINE_FILE[caseName]}`,
    source_manifest_path: `${SPINE_TMP_REL}/inputs/source-manifest.json`,
    business_data_path: `${AGENCY_REL}/`,
    output_path: `${SPINE_TMP_REL}/out/pitch-copy.json`,
  };
  return {
    $schema: 'handoff-v1',
    id: `client-voice-spine-pitch-${caseName}`,
    skill: SKILL,
    mode: 'direct',
    objective: `Write the pitch copy JSON for the outline at ${inputs.pitch_outline_path}.`,
    inputs,
    verified_inputs: Object.keys(inputs),
    outputs: { deliverable_dir: `${SPINE_TMP_REL}/out/`, log_path: `${SPINE_TMP_REL}/logs/pitch-copy.md` },
    user_confirmation: { proceed: true },
  };
}

function writeJson(abs: string, value: object): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, `${JSON.stringify(value, null, 2)}\n`);
}

function copyPath(src: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
}

function validateHandoffInConsumer(consumer: ReplayConsumer, handoffRel: string): void {
  const run = spawnSync('bun', ['.claude/hooks/scripts/validate-handoff.ts', SKILL, handoffRel], {
    cwd: consumer.root,
    env: consumer.env,
    encoding: 'utf8',
  });
  if (run.status !== 0) {
    throw new Error(`handoff validation failed (exit ${run.status}):\n${run.stdout}${run.stderr}`);
  }
}

async function runSession(consumer: ReplayConsumer, prompt: string): Promise<SessionRecord> {
  // launchSkillSession spawns inherit process.env; strip launcher-affecting
  // vars for the session duration, then restore them.
  const saved = new Map<string, string>();
  for (const key of STRIPPED_ENV) {
    const value = process.env[key];
    if (value !== undefined) {
      saved.set(key, value);
      delete process.env[key];
    }
  }
  try {
    return await launchSkillSession({ consumer: consumer.root, prompt, ...LAUNCH });
  } finally {
    for (const [key, value] of saved) process.env[key] = value;
  }
}

function verifyDispatch(session: SessionRecord): string {
  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== SKILL) {
    throw new Error(`expected exactly one ${SKILL} dispatch, got ${JSON.stringify(session.dispatches)}`);
  }
  const dispatch = session.dispatches[0];
  const entries = fs.readFileSync(dispatch.child_transcript_path, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
  const tier = checkChildTier(dispatch, { path: dispatch.child_transcript_path, entries }, PIN);
  if (!tier.pass) throw new Error(`checkChildTier failed: ${tier.failure}`);
  return dispatch.child_transcript_path;
}

function saveCaptures(consumer: ReplayConsumer, recordingDir: string, session: SessionRecord): void {
  const captureDir = path.join(consumer.root, '.temp', 'hook-capture');
  for (const d of session.dispatches) {
    for (const name of [`pretool-${d.tool_use_id}.json`, `posttool-${d.tool_use_id}.json`, `subagentstop-${d.agent_id}.json`]) {
      const src = path.join(captureDir, name);
      if (fs.existsSync(src)) copyPath(src, path.join(recordingDir, 'captures', name));
    }
  }
}

// The child may resolve the handoff's relative paths against the consumer cwd
// or against the repo root; take whichever it wrote.
function firstExisting(consumer: ReplayConsumer, rel: string): string | undefined {
  return [path.join(consumer.root, rel), path.join(REPO, rel)].find((candidate) => fs.existsSync(candidate));
}

function removeTrustEntries(prefix: string): void {
  const store = path.join(os.homedir(), '.claude.json');
  if (!fs.existsSync(store)) return;
  const data = JSON.parse(fs.readFileSync(store, 'utf8')) as { projects?: Record<string, object> };
  if (data.projects === undefined) return;
  for (const key of Object.keys(data.projects)) {
    if (key.startsWith(prefix)) delete data.projects[key];
  }
  fs.writeFileSync(store, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function claudeVersion(): string {
  return spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim();
}

export function evidenceDirFor(evidenceRoot: string, caseName: CaseName): string {
  return path.join(evidenceRoot, `${caseName}-sonnet55-high`);
}

async function captureCase(caseName: CaseName, consumer: ReplayConsumer): Promise<void> {
  const recordingDir = path.join(RECORDINGS, caseName);
  fs.rmSync(REPO_SPINE_TMP, { recursive: true, force: true });
  try {
    const seeds = seedsFor(caseName);
    for (const rel of SPINE_TEST_RELS) fs.rmSync(path.join(consumer.root, rel), { recursive: true, force: true });
    for (const seed of seeds) copyPath(seed.source, path.join(consumer.root, seed.consumerRel));

    const handoff = buildHandoff(caseName);
    const handoffRel = `${SPINE_TMP_REL}/handoffs/pitch-copy.json`;
    writeJson(path.join(consumer.root, handoffRel), handoff);
    validateHandoffInConsumer(consumer, handoffRel);

    const prompt = `Invoke the Skill tool with skill "${SKILL}" and args "${handoffRel}". Then stop.`;
    const session = await runSession(consumer, prompt);
    const childTranscript = verifyDispatch(session);

    fs.rmSync(recordingDir, { recursive: true, force: true });
    writeJson(path.join(recordingDir, 'handoff.json'), handoff);
    writeJson(path.join(recordingDir, 'session.json'), session);
    copyPath(childTranscript, path.join(recordingDir, 'transcript-child.jsonl'));
    saveCaptures(consumer, recordingDir, session);
    for (const seed of seeds) copyPath(seed.source, path.join(recordingDir, 'inputs', seed.snapshotRel));

    const produced = firstExisting(consumer, handoff.inputs.output_path);
    if (produced !== undefined) copyPath(produced, path.join(recordingDir, 'output', 'pitch-copy.json'));
    const log = firstExisting(consumer, handoff.outputs.log_path);
    if (log !== undefined) copyPath(log, path.join(recordingDir, 'log.md'));

    writeJson(path.join(recordingDir, 'meta.json'), {
      case: caseName,
      skill: SKILL,
      command: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts --case ${caseName}`,
      source_revision: consumer.revision,
      captured_at: new Date().toISOString(),
      pin: PIN,
      claude_version: claudeVersion(),
      launch: { ...LAUNCH, prompt },
    });
    console.log(`stage-4 pitch ${caseName} captured: ${recordingDir} (output ${produced ?? 'not produced'})`);
  } finally {
    fs.rmSync(REPO_SPINE_TMP, { recursive: true, force: true });
  }
}

// The failure kept set: error context plus the consumer's .spec state and
// .temp recording outputs written so far; everything else under the case dir
// (the .claude copy, node_modules, repo files) is scratch and is removed.
const CONSUMER_KEPT: readonly string[] = ['.spec', '.temp'];
const DIR_KEPT: readonly string[] = ['consumer', 'trap.log', 'failure.json'];

export function reduceToKeptSet(evidenceRoot: string, caseName: CaseName, error: unknown): void {
  const dir = evidenceDirFor(evidenceRoot, caseName);
  if (!fs.existsSync(dir)) return;
  writeJson(path.join(dir, 'failure.json'), {
    case: caseName,
    error: error instanceof Error ? (error.stack ?? error.message) : String(error ?? 'case did not run'),
    at: new Date().toISOString(),
  });
  const consumer = path.join(dir, 'consumer');
  if (fs.existsSync(consumer)) {
    for (const name of fs.readdirSync(consumer)) {
      if (!CONSUMER_KEPT.includes(name)) fs.rmSync(path.join(consumer, name), { recursive: true, force: true });
    }
  }
  for (const name of fs.readdirSync(dir)) {
    if (!DIR_KEPT.includes(name)) fs.rmSync(path.join(dir, name), { recursive: true, force: true });
  }
  console.log('failure evidence kept at ' + dir);
}

export function parseArgs(argv: readonly string[]): { cases: readonly CaseName[]; evidenceRoot: string; ownsRoot: boolean } {
  const usage = 'usage: capture-stage-4-pitch.ts --case accept|missing-prospect-noun|all [--evidence-root <dir>]';
  const rootIndex = argv.indexOf('--evidence-root');
  const rootArg = rootIndex === -1 ? null : argv[rootIndex + 1];
  if (rootIndex !== -1 && (rootArg === undefined || rootArg.startsWith('--'))) throw new Error(usage);
  const caseArg = argv[argv.indexOf('--case') + 1];
  const cases = caseArg === 'all' ? CASES : CASES.filter((name) => name === caseArg);
  if (cases.length === 0) throw new Error(usage);
  return { cases, evidenceRoot: path.resolve(rootArg ?? fs.mkdtempSync(path.join(os.tmpdir(), 'pitch-writing-brief-'))), ownsRoot: rootIndex === -1 };
}

export function cleanupSuccessfulCapture(args: ReturnType<typeof parseArgs>, caseDirs: readonly string[]): void {
  for (const dir of caseDirs) fs.rmSync(dir, { recursive: true, force: true });
  if (args.ownsRoot) fs.rmSync(args.evidenceRoot, { recursive: true, force: true });
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv);
  const cases = args.cases;
  EVIDENCE_ROOT = args.evidenceRoot;
  console.log('evidence root: ' + EVIDENCE_ROOT);
  let failed = true;
  let failureError: unknown;
  try {
    // Recordings land in this tree and dirty it, so every consumer is built from the clean HEAD before the first session.
    const consumers: [CaseName, ReplayConsumer][] = [];
    for (const caseName of cases) consumers.push([caseName, await createReplayConsumer(evidenceDirFor(EVIDENCE_ROOT, caseName))]);
    for (const [caseName, consumer] of consumers) await captureCase(caseName, consumer);
    failed = false;
  } catch (error) {
    failureError = error;
    throw error;
  } finally {
    if (failed) {
      for (const caseName of cases) reduceToKeptSet(EVIDENCE_ROOT, caseName, failureError);
    } else {
      cleanupSuccessfulCapture(args, cases.map((caseName) => evidenceDirFor(EVIDENCE_ROOT, caseName)));
    }
    removeTrustEntries(EVIDENCE_ROOT);
  }
}

if (import.meta.main) await main();

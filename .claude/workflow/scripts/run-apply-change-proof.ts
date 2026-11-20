#!/usr/bin/env bun
/**
 * RUN APPLY-CHANGE PROOF - live proof runner for the apply-change route
 * (plan U5/D5-D6). Rebuilds the trusted consumer at
 * .temp/proof-34b/consumer from the leaf worktree HEAD (whole-folder delete,
 * read-only trust check inside createAcceptanceConsumer; deleted when the
 * run ends), stages the
 * committed apply-change-routes fixtures under .temp/apply-change-proof/,
 * snapshots the case's target dir, then launches a real 'claude -p' session
 * that invokes the declared skill with the handoff path through
 * launchSkillSession (skipPermissions:false -> '--allowedTools Skill').
 * A second snapshot plus diffTrees produces changed-files.json; each case
 * writes cases/<name>/{handoff.json,changed-files.json,evidence.json} under
 * the evidence dir and copies the worker log when it exists. A launch error
 * still writes evidence.json carrying launch_error. Verdict on the diff is
 * the checker's job; this script records raw evidence only.
 *
 * Usage:
 *   bun .claude/workflow/scripts/run-apply-change-proof.ts --case compositions|write-content|write-content-no-change|all [--evidence-dir <abs>]
 *   bun .claude/workflow/scripts/run-apply-change-proof.ts --help
 *
 * --evidence-dir defaults to .temp/apply-change-proof/evidence under the leaf
 * worktree (the checkout containing this script's repo root, resolved via
 * git rev-parse --show-toplevel). Exits 2 on bad args or a dirty worktree;
 * exits 1 when any case reports launch_error (--all still runs every case).
 */

import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { buildArgv, launchSkillSession, type SessionRecord, type SkillLaunch } from './lib/session-trace';
import { CONSUMER_ROOT, createAcceptanceConsumer } from './lib/context-acceptance-consumer';
import { diffTrees } from './lib/apply-change-diff';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const LEAF_ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const CONSUMER = CONSUMER_ROOT;
const EVIDENCE_DEFAULT = path.join(LEAF_ROOT, '.temp', 'apply-change-proof', 'evidence');
const STAGING_REL = '.temp/apply-change-proof';
const FIXTURES_ABS = path.join(LEAF_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'apply-change-routes');
const PROOF_PIN = { model: 'claude-sonnet-5-5', effort: 'medium' };
const STRIPPED_ENV_VARS = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL', 'BUN_OPTIONS'];

const CASE_NAMES = ['compositions', 'write-content', 'write-content-no-change'] as const;
type CaseName = (typeof CASE_NAMES)[number];

const TARGET_DIR: Record<CaseName, string> = {
  compositions: '.temp/apply-change-proof/compositions',
  'write-content': '.temp/apply-change-proof/writing',
  'write-content-no-change': '.temp/apply-change-proof/writing',
};

const USAGE = [
  'usage: run-apply-change-proof.ts --case compositions|write-content|write-content-no-change|all [--evidence-dir <abs>]',
  '       run-apply-change-proof.ts --help',
  '',
  'Rebuilds the trusted consumer at ' + CONSUMER_ROOT + ' from the leaf',
  'worktree HEAD, stages the apply-change-routes fixtures, launches one real',
  'skill session per case, and writes evidence under',
  '<evidence-dir>/cases/<name>/ (default ' + EVIDENCE_DEFAULT + ').',
].join('\n');

// ---------------------------------------------------------------------------
// Case handoffs
// ---------------------------------------------------------------------------

function handoffFor(name: CaseName): Record<string, unknown> {
  const envelope = { $schema: 'handoff-v1', mode: 'direct', route: 'apply-change' };
  if (name === 'compositions') {
    return {
      ...envelope,
      id: 'apply-change-compositions',
      skill: 'design-create-compositions',
      objective: 'Change the variant of the section whose component is comp-section-service-area-grid in custom/homepage.json from "base" to "alt". Change only that one prop in that one file.',
      inputs: { composition_maps_path: '.temp/apply-change-proof/compositions/composition-maps' },
      verified_inputs: ['composition_maps_path'],
      outputs: {
        log_path: '.temp/apply-change-proof/logs/compositions.log.md',
        deliverable_dir: '.temp/apply-change-proof/compositions/composition-maps'
      },
    };
  }
  if (name === 'write-content-no-change') {
    // The fixture already holds this sentence, so the objective needs no edit.
    return {
      ...envelope,
      id: 'apply-change-write-content-no-change',
      skill: 'write-content',
      objective: 'In drain-cleaning.md make sure the first paragraph\'s sentence about drain clearing speed reads "Our licensed plumbers clear drains fast." Change only that passage.',
      inputs: { content_path: '.temp/apply-change-proof/writing/pages/drain-cleaning.md' },
      verified_inputs: ['content_path'],
      outputs: {
        log_path: '.temp/apply-change-proof/logs/write-content-no-change.log.md',
        deliverable_dir: '.temp/apply-change-proof/writing/pages'
      },
    };
  }
  return {
    ...envelope,
    id: 'apply-change-write-content',
    skill: 'write-content',
    objective: 'In drain-cleaning.md rewrite the first paragraph so the sentence about drain clearing speed reads "Our licensed plumbers clear drains same-day." Change only that passage.',
    inputs: { content_path: '.temp/apply-change-proof/writing/pages/drain-cleaning.md' },
    verified_inputs: ['content_path'],
    outputs: {
      log_path: '.temp/apply-change-proof/logs/write-content.log.md',
      deliverable_dir: '.temp/apply-change-proof/writing/pages'
    },
  };
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function argValue(args: string[], flag: string): string | null {
  const index = args.indexOf(flag);
  return index === -1 ? null : (args[index + 1] ?? null);
}

function writeJson(absPath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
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

// Every file under scopeRel, keyed consumer-relative for readable evidence.
function snapshotTree(rootAbs: string, scopeRel: string): Record<string, string> {
  const files: Record<string, string> = {};
  const walk = (dirAbs: string): void => {
    for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
      const abs = path.join(dirAbs, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile()) files[path.relative(rootAbs, abs)] = fs.readFileSync(abs, 'utf8');
    }
  };
  walk(path.join(rootAbs, scopeRel));
  return files;
}

// Same extraction as run-context-acceptance: launchSkillSession embeds the
// session id as "session_id":"<id>" in thrown messages.
function sessionIdFromError(error: Error): string | null {
  const match = /"session_id"\s*:\s*"([^"]+)"/.exec(error.message);
  return match ? match[1] : null;
}

// ---------------------------------------------------------------------------
// Case run
// ---------------------------------------------------------------------------

interface CaseEvidence {
  case: CaseName;
  session_id: string | null;
  argv: string[];
  cwd: string;
  started_at: string;
  finished_at: string;
  wall_seconds: number;
  model: string;
  leaf_revision: string;
  consumer_revision: string;
  child_models?: string[];
  child_transcript_path?: string;
  launch_error?: string;
}

// The Skill-tool worker model comes from the skill's frontmatter `model:`
// (opus for design-create-compositions), not the parent --model pin. Rewrite
// it inside the disposable consumer copy so the recorded child model equals
// the proof pin; the leaf checkout's skill frontmatter is untouched.
function pinWorkerModel(skill: string): void {
  const skillFile = path.join(CONSUMER, '.claude', 'skills', skill, 'SKILL.md');
  const text = fs.readFileSync(skillFile, 'utf8');
  const match = /^model: (.+)$/m.exec(text);
  if (match === null) throw new Error('run-apply-change-proof: no model: line in ' + skillFile);
  if (match[1] !== PROOF_PIN.model) {
    fs.writeFileSync(skillFile, text.replace(/^model: .+$/m, 'model: ' + PROOF_PIN.model));
  }
}

// Assistant message models recorded in a child transcript (.jsonl), deduped.
function childTranscriptModels(transcriptAbs: string): string[] {
  const models = new Set<string>();
  for (const line of fs.readFileSync(transcriptAbs, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    const entry = JSON.parse(line) as { type?: string; message?: { model?: unknown } };
    if (entry.type === 'assistant' && typeof entry.message?.model === 'string') {
      models.add(entry.message.model);
    }
  }
  return [...models].sort();
}

function releaseConsumerLease(): void {
  // Serialized orchestration lease lives in the consumer's .spec; a prior
  // case's session may still hold it. The release script is unauthenticated
  // and idempotent (same as run-context-acceptance's per-case call).
  Bun.spawnSync(['bun', '.claude/workflow/scripts/release-session-lease.ts'], { cwd: CONSUMER });
}

async function runCase(name: CaseName, revision: string, evidenceDir: string): Promise<CaseEvidence> {
  releaseConsumerLease();
  const stagingAbs = path.join(CONSUMER, STAGING_REL);
  // The consumer path is shared with other leaf proof drivers; a sibling
  // createAcceptanceConsumer rebuild deletes the whole folder. Re-stage the
  // fixtures when they vanished since main() copied them.
  for (const fixture of ['compositions', 'writing']) {
    const dest = path.join(stagingAbs, fixture);
    if (!fs.existsSync(dest)) copyDir(path.join(FIXTURES_ABS, fixture), dest);
  }
  const handoff = handoffFor(name);
  const handoffAbs = path.join(stagingAbs, 'handoff-' + name + '.json');
  writeJson(handoffAbs, handoff);
  pinWorkerModel(String(handoff.skill));

  // Handoff args resolve through resolveRepoPath, which treats a leading '/'
  // as repo-root-relative; pass the repo-relative form so the pretool hook
  // finds the file inside the consumer.
  const handoffArg = STAGING_REL + '/handoff-' + name + '.json';
  const before = snapshotTree(CONSUMER, TARGET_DIR[name]);
  const launch: SkillLaunch = {
    consumer: CONSUMER,
    prompt: 'Invoke the Skill tool with skill "' + String(handoff.skill) + '" and args "' + handoffArg + '". Then stop.',
    model: PROOF_PIN.model,
    effort: PROOF_PIN.effort,
    skipPermissions: false,
  };
  const started = Date.now();
  let record: SessionRecord | null = null;
  let launchError: string | null = null;
  try {
    record = await launchSkillSession(launch);
  } catch (error) {
    launchError = (error as Error).message;
  }
  const finished = Date.now();
  const after = snapshotTree(CONSUMER, TARGET_DIR[name]);
  const changed = diffTrees(before, after);

  const caseDir = path.join(evidenceDir, 'cases', name);
  fs.mkdirSync(caseDir, { recursive: true });
  fs.copyFileSync(handoffAbs, path.join(caseDir, 'handoff.json'));
  writeJson(path.join(caseDir, 'changed-files.json'), changed);

  // Archive the child transcript and record the worker's actual assistant
  // models; the checker fails a case whose child ran on any other model.
  const dispatch = record !== null ? record.dispatches[0] : undefined;
  if (dispatch !== undefined && fs.existsSync(dispatch.child_transcript_path)) {
    fs.copyFileSync(dispatch.child_transcript_path, path.join(caseDir, 'child-transcript.jsonl'));
  }
  const childTranscriptRel = path.join(caseDir, 'child-transcript.jsonl');
  const childModels = fs.existsSync(childTranscriptRel) ? childTranscriptModels(childTranscriptRel) : [];

  const evidence: CaseEvidence = {
    case: name,
    session_id: record !== null ? record.session_id : (launchError !== null ? sessionIdFromError(new Error(launchError)) : null),
    argv: record !== null ? record.argv : buildArgv(launch),
    cwd: CONSUMER,
    started_at: new Date(started).toISOString(),
    finished_at: new Date(finished).toISOString(),
    wall_seconds: (finished - started) / 1000,
    model: PROOF_PIN.model,
    leaf_revision: revision,
    consumer_revision: revision,
  };
  if (dispatch !== undefined) {
    evidence.child_models = childModels;
    evidence.child_transcript_path = path.relative(CONSUMER, dispatch.child_transcript_path);
  }
  if (launchError !== null) evidence.launch_error = launchError;
  writeJson(path.join(caseDir, 'evidence.json'), evidence);
  const logRel = (handoff.outputs as { log_path: string }).log_path;
  const logAbs = path.join(CONSUMER, logRel);
  if (fs.existsSync(logAbs)) fs.copyFileSync(logAbs, path.join(caseDir, path.basename(logRel)));
  return evidence;
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE + '\n');
    process.exit(0);
  }
  const caseArg = argValue(args, '--case');
  const evidenceArg = argValue(args, '--evidence-dir');
  const unknown = args.filter((a) => a.startsWith('--') && a !== '--case' && a !== '--evidence-dir');
  const badArgs =
    caseArg === null
    || !([...CASE_NAMES, 'all'] as string[]).includes(caseArg)
    || (evidenceArg !== null && evidenceArg.startsWith('--'))
    || unknown.length > 0;
  if (badArgs) {
    process.stderr.write(USAGE + '\n');
    process.exit(2);
  }
  const selected: CaseName[] = caseArg === 'all' ? [...CASE_NAMES] : [caseArg as CaseName];
  const evidenceDir = path.resolve(evidenceArg ?? EVIDENCE_DEFAULT);

  // Clean leaf worktree and the consumer trust check are enforced inside
  // createAcceptanceConsumer (DirtyWorktreeError / ConsumerTrustError).
  const consumer = await createAcceptanceConsumer({ root: LEAF_ROOT });
  try {
    for (const fixture of ['compositions', 'writing']) {
      copyDir(path.join(FIXTURES_ABS, fixture), path.join(CONSUMER, STAGING_REL, fixture));
    }

    // Session env: strip names that would leak this checkout's context into the
    // child session, then apply the consumer env (same pattern as
    // run-context-acceptance).
    for (const key of STRIPPED_ENV_VARS) delete process.env[key];
    for (const [key, value] of Object.entries(consumer.env)) process.env[key] = value;

    console.log('consumer: ' + consumer.root + ' @ ' + consumer.revision.slice(0, 7));
    console.log('evidence: ' + evidenceDir);

    const outcomes: CaseEvidence[] = [];
    for (const name of selected) {
      const evidence = await runCase(name, consumer.revision, evidenceDir);
      outcomes.push(evidence);
      console.log(
        'case ' + name + ': ' + (evidence.launch_error === undefined ? 'DONE' : 'LAUNCH-ERROR')
        + ' session=' + String(evidence.session_id) + ' wall=' + evidence.wall_seconds.toFixed(1) + 's',
      );
    }
    const failed = outcomes.filter((e) => e.launch_error !== undefined);
    for (const e of failed) {
      console.error('[run-apply-change-proof] case ' + e.case + ' launch_error: ' + String(e.launch_error).slice(0, 400));
    }
    if (failed.length > 0) process.exitCode = 1;
  } finally {
    consumer.dispose();
  }
}

if (import.meta.main) {
  main().catch((error) => {
    console.error('[run-apply-change-proof] FAILED: ' + ((error as Error).stack ?? String(error)));
    process.exit(1);
  });
}

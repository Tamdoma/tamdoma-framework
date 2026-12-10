#!/usr/bin/env bun
/**
 * Stage-6 verify capture driver (copy-gates-cleanup D11).
 *
 * Places the stage-4 website workspace recording into a scratch consumer built
 * from the committed tree (createReplayConsumer), restores the stage-5 reviewed
 * pages over its copy root and the stage-5 review handoff, then runs one real
 * 'claude -p' parent session that dispatches test-verify on
 * content-writing-verify at the live test-verify pin.
 *
 *   record    writes fixtures/client-voice-spine/verify/website/ from
 *             <evidence-root>/website/. A failed session
 *             keeps its evidence there and exits non-zero. Never retried.
 *   cleanup   deletes the evidence root named by --evidence-root and its
 *             ~/.claude.json trust entries, then runs the absence check.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts --case record [--evidence-root <dir>]
 *   bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts --case cleanup --evidence-root <dir>
 *
 * record uses --evidence-root when named, then $AKROGON_EVIDENCE, then a
 * fresh mkdtemp under os.tmpdir() as the evidence root (printed at run
 * start). When the run ends the consumer is removed; a caller-named root
 * (flag or env) keeps the website/ evidence, a default root is removed on
 * success and kept as the failure holder on failure.
 *
 * The worktree must be clean and committed: the consumer archives HEAD.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import { pinLabel } from './capture-review';
import {
  abs,
  applySessionEnv,
  argValue,
  cleanup,
  declaredPin,
  fail,
  finishEvidenceRun,
  log,
  mergeAvailableModels,
  PARENT,
  record,
  recordSession,
  resolveEvidenceRoot,
  restore,
  ROOT,
  runSession,
  today,
  writeJson,
  writeSpecRoots,
  writeText,
  type EvidenceRootOption,
  type JsonObject,
  type Pin,
  type SessionOutcome,
  type WorkspaceTarget,
} from './capture-shared';

// Kept-evidence root: resolved in main via capture-shared's resolveEvidenceRoot.
let EVIDENCE_ROOT: string;
// Consumer evidence dirs created this run.
const CONSUMER_DIRS: string[] = [];
const SPINE: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine');
const FIXTURE_DIR: string = path.join(SPINE, 'verify', 'website');
const TARGET: WorkspaceTarget = { workspace: 'website', blueprint: 'local-business-website' };
const SKILL = 'test-verify';
const PHASE = 'content-writing-verify';
const WS_REL = '.spec/workspaces/website';
const COPY_REL = WS_REL + '/deliverables/writing/pages/hollow-brook';
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const WRITER_HANDOFF_REL = HANDOFF_DIR_REL + '/website-writing-r1-b1.json';
const REVIEW_HANDOFF_REL = HANDOFF_DIR_REL + '/review-website-001.json';
const VERIFY_ID = 'stage-6-website-verify-001';
const VERIFY_HANDOFF_REL = HANDOFF_DIR_REL + '/' + VERIFY_ID + '.json';
const BUSINESS_REL = '.spec/shared/business';
const USAGE = 'usage: capture-verify.ts --case <record [--evidence-root <dir>]|cleanup --evidence-root <dir>>';

// The stage-4 recording already holds a DONE log at the unsuffixed name; the verify run keeps its own suffixed path so each run's evidence stays whole — posttool credits only a log written after its dispatch opened.
const logRel = (): string => WS_REL + '/logs/testing/test-verify/' + today() + '-hollow-brook-' + PHASE + '-stage-6.md';

function verifyHandoff(): JsonObject {
  const inputs: JsonObject = {
    phase_handoff_path: abs(WRITER_HANDOFF_REL),
    previous_phase_handoff_path: abs(REVIEW_HANDOFF_REL),
    proper_noun_evidence_path: abs(BUSINESS_REL) + '/',
  };
  return {
    $schema: 'handoff-v1',
    id: VERIFY_ID,
    mode: 'blueprint',
    skill: SKILL,
    blueprint: TARGET.blueprint,
    phase: PHASE,
    scope: 'writing',
    route: 'writing',
    objective: 'Verify the reviewed website copy covers every required section and keeps proper nouns to the business records.',
    inputs,
    verified_inputs: Object.keys(inputs),
    outputs: { log_path: abs(logRel()) },
  };
}

// Same steps as capture-review.ts prepareConsumer(dir, null), which is not exported.
async function prepareConsumer(dir: string): Promise<ReplayConsumer> {
  CONSUMER_DIRS.push(dir);
  fs.rmSync(dir, { recursive: true, force: true });
  const consumer: ReplayConsumer = await createReplayConsumer(dir);
  mergeAvailableModels(consumer.root);
  applySessionEnv(consumer);
  return consumer;
}

function place(root: string): void {
  writeSpecRoots(root, TARGET);
  fs.cpSync(path.join(SPINE, 'website/business'), path.join(root, BUSINESS_REL), { recursive: true });
  fs.cpSync(path.join(SPINE, 'website/inputs'), path.join(root, '.temp/website-inputs'), { recursive: true });
  restore(root, path.join(SPINE, 'website/happy/artifacts/workspaces/website'), path.join(root, WS_REL));
  restore(root, path.join(SPINE, 'review/website/after'), path.join(root, COPY_REL));
  restore(root, path.join(SPINE, 'review/website/01-review/handoff.json'), path.join(root, REVIEW_HANDOFF_REL));
}

// Mirrors capture-review.ts writeMeta, minus lane.
function writeMeta(caseDir: string, consumer: ReplayConsumer, pin: Pin, outcomes: SessionOutcome[]): void {
  writeJson(path.join(caseDir, 'meta.json'), {
    capture_command: 'bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts --case record',
    source_revision: consumer.revision,
    recorded_at: new Date().toISOString(),
    pin,
    parent: PARENT,
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    sessions: outcomes.map((o) => ({
      label: o.label,
      skill: o.skill,
      handoff_rel: o.handoff_rel,
      session_id: o.record.session_id,
      wall_ms: o.wall_ms,
      total_cost_usd: o.total_cost_usd,
      model_usage: o.model_usage,
      expected_child: o.expected_child,
    })),
  });
}

async function runRecord(): Promise<number> {
  const pin: Pin = declaredPin(ROOT, SKILL);
  const consumer: ReplayConsumer = await prepareConsumer(path.join(EVIDENCE_ROOT, 'website-' + pinLabel(pin)));
  const root: string = consumer.root;
  const caseDir: string = path.join(EVIDENCE_ROOT, 'website');
  fs.rmSync(caseDir, { recursive: true, force: true });
  place(root);
  try {
    const outcome: SessionOutcome = await runSession(consumer, TARGET, {
      label: 'verify',
      skill: SKILL,
      pinSkill: SKILL,
      phase: PHASE,
      handoffRel: VERIFY_HANDOFF_REL,
      handoff: verifyHandoff(),
    });
    recordSession(root, caseDir, 0, outcome);
    if (!fs.existsSync(path.join(root, logRel()))) fail('the session wrote no log at ' + logRel());
    record(root, path.join(root, logRel()), path.join(caseDir, 'verify-log.md'));
    writeMeta(caseDir, consumer, pin, [outcome]);
  } catch (error) {
    writeText(path.join(caseDir, 'error.txt'), (error instanceof Error ? (error.stack ?? error.message) : String(error)) + '\n');
    log('failure evidence kept at ' + path.relative(ROOT, caseDir));
    throw error;
  }
  fs.rmSync(FIXTURE_DIR, { recursive: true, force: true });
  fs.cpSync(caseDir, FIXTURE_DIR, { recursive: true });
  log('recorded ' + path.relative(ROOT, FIXTURE_DIR));
  return 0;
}

async function main(): Promise<number> {
  const args: string[] = process.argv.slice(2);
  const caseName: string | null = argValue(args, '--case');
  const evidenceFlag: string | null = argValue(args, '--evidence-root');
  if (caseName === 'cleanup') {
    if (evidenceFlag === null) {
      console.error('capture-verify.ts: --case cleanup needs --evidence-root <dir>');
      return 2;
    }
    EVIDENCE_ROOT = path.resolve(evidenceFlag);
    return cleanup(EVIDENCE_ROOT, EVIDENCE_ROOT) ? 0 : 1;
  }
  if (caseName !== 'record') {
    console.error(USAGE);
    return 2;
  }
  const resolvedRoot: EvidenceRootOption = resolveEvidenceRoot(evidenceFlag, 'copy-gates-cleanup-');
  const ownedRoot: boolean = !resolvedRoot.callerNamed;
  EVIDENCE_ROOT = resolvedRoot.evidenceRoot;
  log('evidence root: ' + EVIDENCE_ROOT);
  let status = 0;
  try {
    status = await runRecord();
  } catch (error) {
    console.error(error instanceof Error ? error.stack ?? error.message : String(error));
    status = 1;
  } finally {
    status = finishEvidenceRun(EVIDENCE_ROOT, CONSUMER_DIRS, ownedRoot, status === 0) || status;
  }
  return status;
}

if (import.meta.main) process.exit(await main());

/**
 * effort-failures Test
 *
 * Covers the effort-dispatch guard completion plus enforcement unit:
 * - verification-gate-failure rule: concurrent failures listed, re-run of the
 *   same skill/phase/handoff allowed, unrelated spawns blocked only for
 *   failures on skills carrying a model+effort pin in frontmatter
 * - completeDispatch: evidence persisted after claim (including the
 *   killed-worker branch), only mismatch writes effort_failures,
 *   unverified defers progression, verified/no-model-request progress,
 *   verified re-run clears only the matching failure, ordinary gate
 *   resolution cannot clear an effort failure, slot released on every branch
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { forkPromptEntry } from './harness/paged-prompt';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import {
  getPendingVerificationGate,
  listEffortFailures,
  mutateHookStateStrict,
  readHookState,
  resolveVerificationGate,
  setEffortFailure,
  setPendingVerificationGate,
} from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { invalidateCache as invalidateSkillRegistryCache } from '../infrastructure/skill-registry';
import { completeDispatch } from '../posttool/skill-completion';
import rule from '../infrastructure/enforcement/rules/verification-gate-failure';
import type { NormalizedInvocation, ParsedHandoff, RuleResult } from '../types';
import type { EffortEvidenceRecord } from '../infrastructure/effort-evidence';

const SESSION = 'sess-effort';
const AGENT = 'agent-effort-1';
const SKILL = 'test-effort-worker';
const POS_SKILL = 'test-positional-pinned';
const EXPECTED = { model: 'claude-opus-5-5', effort: 'medium' };
const PINNED_SKILLS = ['dev-a', 'dev-b', 'dev-c'];

const SOURCE_ROOT = path.resolve(__dirname, '..', '..', '..');

// The captured fork transcript behind Buffalo effort-evidence record
// 8e7cf6e0-1ef3-47aa-ba05-eee9585bb847: the host claimed effort.level high
// for a test-verify worker pinned medium, the transcript shows every entry
// at the pin, and TaskStop closed it mismatch (issue effort-from-transcript,
// Tamdoma/tamdoma-framework#822). Projected with all text blanked by
// fixtures/effort-from-transcript/capture-projection.ts.
const PROJECTION = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'effort-from-transcript', 'buffalo-taskstop.jsonl');
const PROJECTION_SESSION = '3b1c7061-d985-437f-a0c4-53da791f3c4e';
const PROJECTION_AGENT = 'a3e36ffc5b9c10ce9';
const PROJECTION_SKILL = 'test-verify';

function runTaskstop(payload: Record<string, unknown>): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-taskstop-skill.ts')], {
    cwd: project.root,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 15000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_MODE: 'true' }
  });
}

let project: TempProjectRoot;
const cleanupPaths: string[] = [];

beforeAll(() => {
  project = createTempProjectRoot('effort-failures-');
  resetWorkspaceCache();
  const skillDir = path.join(project.root, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture skill for effort failure tests"\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
  );
  // Projection fixture skill: the pinned fork skill the recorded Buffalo
  // run dispatched (effort-evidence record 8e7cf6e0).
  const verifyDir = path.join(project.root, '.claude', 'skills', PROJECTION_SKILL);
  fs.mkdirSync(verifyDir, { recursive: true });
  fs.writeFileSync(
    path.join(verifyDir, 'SKILL.md'),
    '---\nname: ' + PROJECTION_SKILL + '\nversion: "1.0.0"\ndescription: "Pinned fixture skill for the projection replay"\nmodel: claude-opus-5-5\neffort: medium\ncontext: fork\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + PROJECTION_SKILL + '\n'
  );
  // Pinned fixtures: model + effort frontmatter makes getSkillEffortPin non-null,
  // so recorded mismatches for these names block unrelated spawns.
  for (const pinned of PINNED_SKILLS) {
    const dir = path.join(project.root, '.claude', 'skills', pinned);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'SKILL.md'),
      '---\nname: ' + pinned + '\nversion: "1.0.0"\ndescription: "Pinned fixture skill for effort failure tests"\nmodel: claude-opus-5-5\neffort: medium\ncontext: fork\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + pinned + '\n'
    );
  }
  // Pinned positional fixture: the admin-* shape whose failures store raw
  // args as handoff_path and whose reruns carry no handoff path at all.
  const posDir = path.join(project.root, '.claude', 'skills', POS_SKILL);
  fs.mkdirSync(posDir, { recursive: true });
  fs.writeFileSync(
    path.join(posDir, 'SKILL.md'),
    '---\nname: ' + POS_SKILL + '\nversion: "1.0.0"\ndescription: "Pinned positional fixture skill"\nmodel: claude-opus-5-5\neffort: medium\ncontext: fork\nargument-kind: positional\noutput-type: log\n---\n\n# ' + POS_SKILL + '\n'
  );
  invalidateSkillRegistryCache();
});

afterAll(() => {
  project.cleanup();
  resetWorkspaceCache();
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

beforeEach(() => {
  resetHookState();
  fs.rmSync(specPath('orchestrator', 'effort-evidence.jsonl'), { force: true });
});

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

function evidenceRecords(): EffortEvidenceRecord[] {
  const filePath = specPath('orchestrator', 'effort-evidence.jsonl');
  if (!fs.existsSync(filePath)) return [];
  return fs.readFileSync(filePath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as EffortEvidenceRecord);
}

function stepCommits(): string[] {
  return readHookState(true).step_commits ?? [];
}

function dispatchOf(windowKey: string): SkillDispatch | undefined {
  return readHookState(true).skill_dispatches?.[windowKey];
}

// This fixture has no git repo: step_commits is always empty now that a key
// marks only after a real commit. Claimed + finalized with no failure
// evidence is the observable that the completion ran to progression.
function expectProgressed(dispatch: SkillDispatch): void {
  const stored = dispatchOf(dispatch.window_key);
  expect(stored?.claimed_at, 'dispatch claimed').not.toBeUndefined();
  expect(stored?.completed_at, 'dispatch finalized').not.toBeUndefined();
  expect(stored?.failure_evidence, 'progressing path records no failure').toBeUndefined();
  expect(stepCommits(), 'no git repo marks no step_commits').toEqual([]);
}

function handoffFor(logPath: string, phase?: string): ParsedHandoff {
  return {
    id: 'handoff-' + logPath,
    skill: SKILL,
    mode: 'direct',
    ...(phase !== undefined ? { phase } : {}),
    inputs: {},
    outputs: { log_path: logPath },
  };
}

function writeLog(logPath: string): void {
  const absolute = path.join(project.root, logPath.replace(/^\/+/, ''));
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(
    absolute,
    '---\nskill: ' + SKILL + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n'
  );
}

function seedDispatch(label: string, overrides: Partial<SkillDispatch> = {}): SkillDispatch {
  const handoffPath = '.spec/orchestrator/handoffs/effort-' + label + '.json';
  const logPath = '.spec/testing/logs/' + SKILL + '/effort-' + label + '.md';
  const dispatch: SkillDispatch = {
    session_id: SESSION,
    tool_use_id: 'tu-' + label,
    skill: SKILL,
    handoff_path: handoffPath,
    log_path: logPath,
    window_key: handoffPath,
    expected_pin: EXPECTED,
    opened_at: Date.now(),
    ...overrides,
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[dispatch.window_key] = dispatch;
  });
  return dispatch;
}

function assistantEntry(opts: { model?: string; effort?: string; version?: string; stopReason?: string } = {}): Record<string, unknown> {
  return {
    type: 'assistant',
    sessionId: SESSION,
    agentId: AGENT,
    version: opts.version ?? '2.1.280',
    effort: opts.effort ?? 'medium',
    isSidechain: false,
    message: {
      role: 'assistant',
      model: opts.model ?? 'claude-opus-5-5',
      stop_reason: opts.stopReason ?? 'end_turn',
      content: [{ type: 'text', text: 'done' }],
    },
  };
}

function writeTranscript(entries: Record<string, unknown>[]): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'effort-failures-'));
  cleanupPaths.push(dir);
  const filePath = path.join(dir, 'transcript.jsonl');
  fs.writeFileSync(filePath, entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n');
  return filePath;
}

// Fork transcripts open with the paged prompt entry the delivery check
// requires; the assistant entries the caller passes follow it.
function writeForkTranscript(entries: Record<string, unknown>[]): string {
  return writeTranscript([forkPromptEntry(AGENT, SESSION), ...entries]);
}

function forkEvidence(transcriptPath: string | null, lastAssistantMessage: string | null = 'done') {
  return {
    kind: 'fork' as const,
    transcriptPath,
    agentId: AGENT,
    sessionId: SESSION,
    hookEffortLevel: 'medium' as string | null,
    lastAssistantMessage,
  };
}

function completeFor(dispatch: SkillDispatch, logPath: string, effortEvidence?: Parameters<typeof completeDispatch>[1]['effortEvidence']): void {
  completeDispatch(dispatch, {
    skillName: dispatch.skill,
    argsPath: dispatch.handoff_path,
    handoff: handoffFor(logPath),
    effortEvidence,
  });
}

function skillInvocation(skillName: string | null, opts: { phase?: string; handoffPath?: string | null; handoffSkill?: string } = {}): NormalizedInvocation {
  const handoff: ParsedHandoff | null = opts.handoffPath || opts.phase !== undefined
    ? {
        id: 'inv-handoff',
        skill: opts.handoffSkill ?? skillName ?? '',
        mode: opts.phase !== undefined ? 'blueprint' : 'direct',
        ...(opts.phase !== undefined ? { phase: opts.phase } : {}),
        inputs: {},
        outputs: { log_path: '.spec/testing/logs/test-effort-worker/2026-11-12-x.md' },
      }
    : null;
  return {
    tool: 'Skill',
    skillName,
    skillNameFromText: null,
    subagentType: 'skill',
    taskPrompt: null,
    handoffPath: opts.handoffPath ?? null,
    handoff,
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    command: null,
    raw: {},
  };
}

const PRE_CTX = { phase: 'pre' as const, sessionId: SESSION };

// The rule under test is synchronous; the Rule interface's declared union
// would force every assertion through null and Promise branches.
function runRule(invocation: NormalizedInvocation): RuleResult {
  const result = rule.run(invocation, PRE_CTX);
  if (result === null || result instanceof Promise) {
    throw new Error('verification-gate-failure rule must resolve synchronously in tests');
  }
  return result;
}

// --------------------------------------------------------------------------
// Rule: verification-gate-failure effort failure blocking
// --------------------------------------------------------------------------

describe('verification-gate-failure effort failures', () => {
  test('two concurrent failures block an unrelated spawn and list both', () => {
    setEffortFailure('sess-1:t1', { skill: 'dev-a', phase: 'build', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'r1' });
    setEffortFailure('sess-1:t2', { skill: 'dev-b', phase: 'test', handoff_path: null, status: 'mismatch', record_id: 'r2' });

    const result = runRule(skillInvocation('dev-c'));
    expect(result.blocks.length).toBe(1);
    const message = result.blocks[0].message;
    expect(message).toContain('sess-1:t1');
    expect(message).toContain('sess-1:t2');
    expect(message).toContain('dev-a');
    expect(message).toContain('dev-b');
    expect(message).toContain('mismatch');
    expect(message).toContain('Re-run skill "dev-a" phase "build" to clear.');
  });

  test('legacy unverified entries allow an unrelated dispatch', () => {
    setEffortFailure('sess-1:t2', { skill: 'dev-b', phase: 'test', handoff_path: null, status: 'unverified', record_id: 'r2' });

    const result = runRule(skillInvocation('dev-c'));
    expect(result.blocks.length).toBe(0);
  });

  test('re-run of the same skill, phase and handoff path is allowed', () => {
    setEffortFailure('sess-1:t1', { skill: 'dev-a', phase: 'build', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'r1' });

    const result = runRule(skillInvocation('dev-a', { phase: 'build', handoffPath: '.spec/h/a.md' }));
    expect(result.blocks.length).toBe(0);
  });

  test('re-run with leading-slash handoff form on both sides is allowed', () => {
    setEffortFailure('sess-1:t1', { skill: 'dev-a', phase: 'build', handoff_path: '/.spec/h/a.md', status: 'mismatch', record_id: 'r1' });

    const result = runRule(skillInvocation('dev-a', { phase: 'build', handoffPath: '/.spec/h/a.md' }));
    expect(result.blocks.length).toBe(0);
  });

  test('positional re-run with no handoff path matches a failure storing raw args', () => {
    setEffortFailure('sess-1:t1', { skill: POS_SKILL, phase: 'direct-mode', handoff_path: '--partner acme', status: 'mismatch', record_id: 'r1' });

    const result = runRule(skillInvocation(POS_SKILL));
    expect(result.blocks.length).toBe(0);
  });

  test('a rerun of either of two same-skill failures is admitted while unmatched spawns list both', () => {
    setEffortFailure('sess-1:ha', { skill: 'dev-a', phase: 'build', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'ra' });
    setEffortFailure('sess-1:hb', { skill: 'dev-a', phase: 'build', handoff_path: '.spec/h/b.md', status: 'mismatch', record_id: 'rb' });

    expect(runRule(skillInvocation('dev-a', { phase: 'build', handoffPath: '.spec/h/a.md' })).blocks.length, 'rerun of failure a admitted').toBe(0);
    expect(runRule(skillInvocation('dev-a', { phase: 'build', handoffPath: '.spec/h/b.md' })).blocks.length, 'rerun of failure b admitted').toBe(0);

    for (const invocation of [
      skillInvocation('dev-a', { phase: 'build', handoffPath: '.spec/h/c.md' }),
      skillInvocation('dev-a', { phase: 'test', handoffPath: '.spec/h/a.md' }),
      skillInvocation('dev-c'),
    ]) {
      const result = runRule(invocation);
      expect(result.blocks.length, 'unmatched spawn blocked').toBe(1);
      expect(result.blocks[0].message).toContain('sess-1:ha');
      expect(result.blocks[0].message).toContain('sess-1:hb');
    }
  });

  test('a rerun of one failure is admitted when a different skill also failed', () => {
    setEffortFailure('sess-1:ta', { skill: 'dev-a', phase: 'build', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'ra' });
    setEffortFailure('sess-1:tb', { skill: 'dev-b', phase: 'test', handoff_path: '.spec/h/b.md', status: 'mismatch', record_id: 'rb' });

    expect(runRule(skillInvocation('dev-a', { phase: 'build', handoffPath: '.spec/h/a.md' })).blocks.length).toBe(0);
  });

  test('a rerun carrying no handoff path does not match a failure that recorded one', () => {
    setEffortFailure('sess-1:t1', { skill: 'dev-a', phase: 'build', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'r1' });

    const result = runRule(skillInvocation('dev-a', { phase: 'build' }));
    expect(result.blocks.length).toBe(1);
    expect(result.blocks[0].message).toContain('sess-1:t1');
  });

  test('re-run with a different phase is blocked', () => {
    setEffortFailure('sess-1:t1', { skill: 'dev-a', phase: 'build', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'r1' });

    const result = runRule(skillInvocation('dev-a', { phase: 'test', handoffPath: '.spec/h/a.md' }));
    expect(result.blocks.length).toBe(1);
  });

  test('re-run with a different handoff path is blocked', () => {
    setEffortFailure('sess-1:t1', { skill: 'dev-a', phase: 'build', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'r1' });

    const result = runRule(skillInvocation('dev-a', { phase: 'build', handoffPath: '.spec/h/other.md' }));
    expect(result.blocks.length).toBe(1);
  });

  test('re-run skill match is case-insensitive', () => {
    setEffortFailure('sess-1:t1', { skill: 'dev-a', phase: 'build', handoff_path: null, status: 'mismatch', record_id: 'r1' });

    const result = runRule(skillInvocation('DEV-A', { phase: 'build' }));
    expect(result.blocks.length).toBe(0);
  });

  test('direct-mode re-run matches a failure stored without a phase', () => {
    setEffortFailure('sess-1:t1', { skill: 'dev-a', phase: 'direct-mode', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'r1' });

    const result = runRule(skillInvocation('dev-a', { handoffPath: '.spec/h/a.md' }));
    expect(result.blocks.length).toBe(0);
  });

  test('ordinary gate block runs first and still reports the gate', () => {
    setPendingVerificationGate({ skill: 'dev-a', gateId: 'g1', script: 's.sh', phase: 'build', output: 'failed' });
    setEffortFailure('sess-1:t1', { skill: 'dev-b', phase: 'test', handoff_path: null, status: 'mismatch', record_id: 'r1' });

    const result = runRule(skillInvocation('dev-c'));
    expect(result.blocks.length).toBe(1);
    expect(result.blocks[0].message).toContain('Verification gate "g1" finding default failed');
  });

  test('ordinary gate re-run is still blocked by an outstanding effort failure', () => {
    setPendingVerificationGate({ skill: 'dev-a', gateId: 'g1', script: 's.sh', phase: 'build', output: 'failed' });
    setEffortFailure('sess-1:t9', { skill: 'dev-b', phase: 'test', handoff_path: null, status: 'mismatch', record_id: 'r9' });

    const result = runRule(skillInvocation('dev-a', { phase: 'build' }));
    expect(result.blocks.length).toBe(1);
    expect(result.blocks[0].message).toContain('dev-b');
  });

  test('no failures and no gate allows the spawn', () => {
    const result = runRule(skillInvocation('dev-c'));
    expect(result.blocks.length).toBe(0);
  });

  test('mismatch on an unpinned skill allows an unrelated spawn and leaves state and evidence untouched', () => {
    setEffortFailure('sess-1:t1', { skill: SKILL, phase: 'build', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'r1' });
    const evidencePath = specPath('orchestrator', 'effort-evidence.jsonl');
    fs.mkdirSync(path.dirname(evidencePath), { recursive: true });
    const sentinel = '{"record_id":"sentinel","status":"mismatch"}\n';
    fs.writeFileSync(evidencePath, sentinel);
    const failuresBefore = listEffortFailures();
    const bytesBefore = fs.readFileSync(evidencePath, 'utf8');

    const result = runRule(skillInvocation('dev-c'));

    expect(result.blocks.length).toBe(0);
    expect(listEffortFailures()).toEqual(failuresBefore);
    expect(Object.keys(listEffortFailures())).toEqual(['sess-1:t1']);
    expect(fs.readFileSync(evidencePath, 'utf8')).toBe(bytesBefore);
    expect(fs.readFileSync(evidencePath, 'utf8')).toBe(sentinel);
  });

  test('mismatch on a registry-absent skill allows an unrelated spawn', () => {
    setEffortFailure('sess-1:t1', { skill: 'test-deleted-skill', phase: 'build', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'r1' });

    const result = runRule(skillInvocation('dev-c'));
    expect(result.blocks.length).toBe(0);
    expect(Object.keys(listEffortFailures())).toEqual(['sess-1:t1']);
  });

  test('mismatch on a pinned skill blocks unrelated spawns and a same skill/phase/handoff re-run is allowed', () => {
    setEffortFailure('sess-1:t1', { skill: 'dev-a', phase: 'build', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'r1' });

    const blocked = runRule(skillInvocation('dev-c'));
    expect(blocked.blocks.length).toBe(1);
    expect(blocked.blocks[0].message).toContain('Effort failure for dev-a (sess-1:t1): mismatch');

    const rerun = runRule(skillInvocation('dev-a', { phase: 'build', handoffPath: '.spec/h/a.md' }));
    expect(rerun.blocks.length).toBe(0);
  });

  test('mixed pinned and unpinned failures block listing only the pinned skill', () => {
    setEffortFailure('sess-1:t1', { skill: 'dev-a', phase: 'build', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'r1' });
    setEffortFailure('sess-1:t2', { skill: SKILL, phase: 'test', handoff_path: null, status: 'mismatch', record_id: 'r2' });

    const result = runRule(skillInvocation('dev-c'));
    expect(result.blocks.length).toBe(1);
    const message = result.blocks[0].message;
    expect(message).toContain('sess-1:t1');
    expect(message).toContain('dev-a');
    expect(message).not.toContain('sess-1:t2');
    expect(message).not.toContain(SKILL);
  });

  // Criterion 4: a recorded effort mismatch is resolved by the deferred
  // progression and the re-read, so it no longer gates spawns at all.
  test('an effort mismatch failure allows an unrelated spawn', () => {
    setEffortFailure('sess-1:t1', { skill: 'dev-a', phase: 'build', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'r1' });

    const result = runRule(skillInvocation('dev-c'));
    expect(result.blocks.length).toBe(0);
  });
});

// --------------------------------------------------------------------------
// Checker complaints: the rerun exemption must see the worker a slot
// dispatch renders (handoff.skill), not only the invoked slot name. Seeded
// via the same recordDeliverableOutcome path that wrote the live complaint
// the replay deadlocked on: worker skill + phase + dispatch handoff.
// --------------------------------------------------------------------------

function seedCheckerComplaint(over: { skill?: string; phase?: string; dispatch?: string } = {}): string {
  const id = 'checker-complaint-' + Math.random().toString(36).slice(2, 8);
  mutateHookStateStrict((state) => {
    state.triage_problems = state.triage_problems || {};
    state.triage_problems[id] = {
      problem_id: id,
      kind: 'checker',
      location: 'checker:deliverable-verification:' + id,
      obligation: 'seo/site-2/04-content/pages/x.md',
      phase: over.phase ?? 'content-writing',
      skill: over.skill ?? 'write-satellite-batch',
      dispatch: over.dispatch ?? '.spec/handoffs/b4.json',
      effect: 'verification failed (placeholder text): x.md',
      recommendation: 'fix',
      evidence: 'verification of /.spec/writing/logs/test-pa-worker/2026-11-12-b4.md failed',
      uncertainty: '',
      evidence_revision: 'rev-' + id,
      scope: { obligations: ['seo/site-2/04-content/pages/x.md'], artifact_revision: 'rev-' + id },
      acceptable: true,
    };
  });
  return id;
}

describe('verification-gate-failure checker complaints', () => {
  test('open complaint blocks an unrelated skill', () => {
    seedCheckerComplaint();
    const result = runRule(skillInvocation('dev-c'));
    expect(result.blocks.length).toBe(1);
    expect(result.blocks[0].code).toBe('verification-gate');
    expect(result.blocks[0].message).toContain('Checker complaint');
  });

  test('complaint admits a direct rerun of its worker skill in the same phase', () => {
    seedCheckerComplaint();
    const result = runRule(skillInvocation('write-satellite-batch', { phase: 'content-writing' }));
    expect(result.blocks.length).toBe(0);
  });

  test('complaint admits a slot rerun rendering the complained worker', () => {
    seedCheckerComplaint();
    // meta-batch-slot-N is the invoked skill; the handoff it renders names
    // write-satellite-batch as handoff.skill. Before the handoff-skill
    // candidate this reroute was blocked and the batch lane deadlocked.
    const result = runRule(skillInvocation('meta-batch-slot-6', {
      phase: 'content-writing',
      handoffPath: '.spec/handoffs/b4.json',
      handoffSkill: 'write-satellite-batch',
    }));
    expect(result.blocks.length).toBe(0);
  });

  test('complaint still blocks a slot rerender in a different phase', () => {
    seedCheckerComplaint({ phase: 'content-writing' });
    const result = runRule(skillInvocation('meta-batch-slot-6', {
      phase: 'reviewed-render',
      handoffPath: '.spec/handoffs/b4.json',
      handoffSkill: 'write-satellite-batch',
    }));
    expect(result.blocks.length).toBe(1);
  });
});

// --------------------------------------------------------------------------
// completeDispatch: evidence persistence, failures, deferral, progression
// --------------------------------------------------------------------------

describe('completeDispatch effort evidence', () => {
  test('verified fork evidence progresses and writes no failure', () => {
    const dispatch = seedDispatch('verified');
    writeLog(dispatch.log_path);
    const transcriptPath = writeForkTranscript([assistantEntry()]);

    completeFor(dispatch, dispatch.log_path, forkEvidence(transcriptPath));

    const records = evidenceRecords();
    expect(records.length).toBe(1);
    expect(records[0].status).toBe('verified');
    expect(records[0].dispatch_id).toBe(SESSION + ':tu-verified');
    expect(listEffortFailures()).toEqual({});
    expectProgressed(dispatch);
  });

  test('mismatch writes an effort failure and blocks progression', () => {
    const dispatch = seedDispatch('mismatch');
    writeLog(dispatch.log_path);
    const transcriptPath = writeForkTranscript([assistantEntry({ effort: 'high' })]);

    completeFor(dispatch, dispatch.log_path, forkEvidence(transcriptPath));

    const records = evidenceRecords();
    expect(records.length).toBe(1);
    expect(records[0].status).toBe('mismatch');
    const dispatchId = SESSION + ':tu-mismatch';
    const failures = listEffortFailures();
    expect(Object.keys(failures)).toEqual([dispatchId]);
    expect(failures[dispatchId].status).toBe('mismatch');
    expect(failures[dispatchId].skill).toBe(SKILL);
    expect(failures[dispatchId].phase).toBe('direct-mode');
    expect(failures[dispatchId].record_id).toBe(records[0].record_id);
    expect(readHookState(true).deferred_progressions).toBeUndefined();
    expect(stepCommits()).toEqual([]);
  });

  test('unverified effort with failed delivery does not defer progression or write an effort failure', () => {
    const dispatch = seedDispatch('unverified');
    writeLog(dispatch.log_path);

    completeFor(dispatch, dispatch.log_path, forkEvidence(null));

    const records = evidenceRecords();
    expect(records.length).toBe(1);
    expect(records[0].status).toBe('unverified');
    expect(records[0].reason).toBe('missing-transcript');
    const dispatchId = SESSION + ':tu-unverified';
    expect(listEffortFailures()).toEqual({});
    const deferred = readHookState(true).deferred_progressions ?? {};
    expect(deferred[dispatchId]).toBeUndefined();
    expect(readHookState(true).skill_dispatches?.[dispatch.window_key]?.failure_evidence).toMatch(/context-delivery transcript-unreadable/);
    expect(stepCommits()).toEqual([]);
  });

  test('killed worker leaves only the evidence record', () => {
    const dispatch = seedDispatch('killed', { tool_use_id: undefined });
    delete dispatch.tool_use_id;
    // No log on disk: the killed-worker branch returns before progression.

    completeFor(dispatch, dispatch.log_path, forkEvidence(null));

    const records = evidenceRecords();
    expect(records.length).toBe(1);
    expect(records[0].status).toBe('unverified');
    expect(records[0].dispatch_id).toBe(SESSION + ':' + dispatch.window_key);
    expect(listEffortFailures()).toEqual({});
    expect(readHookState(true).deferred_progressions).toBeUndefined();
    const stored = readHookState(true).skill_dispatches?.[dispatch.window_key];
    expect(stored?.completed_at).not.toBeUndefined();
    expect(stored?.failure_evidence, 'delivery failure outranks the killed-run text').toMatch(/context-delivery transcript-unreadable/);
    expect(stepCommits()).toEqual([]);
  });

  test('no-model-request progresses without a failure', () => {
    const dispatch = seedDispatch('nomodel');
    writeLog(dispatch.log_path);
    const startToolUse = 'tu-nomodel';
    const transcriptPath = writeTranscript([
      {
        type: 'user',
        sessionId: SESSION,
        isSidechain: false,
        uuid: 'u-result',
        message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: startToolUse, content: 'ok' }] },
      },
      assistantEntry({
        stopReason: 'tool_use',
      }),
    ]);
    // Replace content with a Skill tool_use closing the interval.
    const entries = fs.readFileSync(transcriptPath, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Record<string, unknown>);
    (entries[1].message as { content: unknown[] }).content = [{ type: 'tool_use', id: 'tu-next', name: 'Skill', input: {} }];
    fs.writeFileSync(transcriptPath, entries.map((e) => JSON.stringify(e)).join('\n') + '\n');

    completeFor(dispatch, dispatch.log_path, {
      kind: 'inline',
      transcriptPath,
      startToolUseId: startToolUse,
      endToolUseId: 'tu-next',
      operatorPromptUuid: null,
    });

    const records = evidenceRecords();
    expect(records.length).toBe(1);
    expect(records[0].status).toBe('no-model-request');
    expect(listEffortFailures()).toEqual({});
    expectProgressed(dispatch);
  });

  test('verified re-run clears only the matching failure entries', () => {
    const dispatch = seedDispatch('rerun');
    writeLog(dispatch.log_path);
    const dispatchId = SESSION + ':tu-rerun';
    setEffortFailure(dispatchId, { skill: SKILL, phase: 'direct-mode', handoff_path: dispatch.handoff_path, status: 'mismatch', record_id: 'old' });
    setEffortFailure('sess-1:other', { skill: 'dev-b', phase: 'test', handoff_path: null, status: 'unverified', record_id: 'r2' });
    const transcriptPath = writeForkTranscript([assistantEntry()]);

    completeFor(dispatch, dispatch.log_path, forkEvidence(transcriptPath));

    expect(evidenceRecords()[0].status).toBe('verified');
    expect(Object.keys(listEffortFailures())).toEqual(['sess-1:other']);
  });

  test('verified re-run under a new dispatch id clears the prior failure for the same skill and handoff', () => {
    const dispatch = seedDispatch('retry', { tool_use_id: 'tu-retry-new' });
    writeLog(dispatch.log_path);
    setEffortFailure(SESSION + ':tu-retry-old', { skill: SKILL, phase: 'direct-mode', handoff_path: dispatch.handoff_path, status: 'mismatch', record_id: 'old' });
    const transcriptPath = writeForkTranscript([assistantEntry()]);

    completeFor(dispatch, dispatch.log_path, forkEvidence(transcriptPath));

    expect(evidenceRecords()[0].status).toBe('verified');
    expect(listEffortFailures()).toEqual({});
  });

  test('verified re-run clears only the same-handoff failure under a respelled path', () => {
    // The rerun's dispatch carries the leading-slash spelling the hook
    // writes; the failure stored the repo-relative form of the same file.
    const dispatch = seedDispatch('spell', { tool_use_id: 'tu-spell-new' });
    writeLog(dispatch.log_path);
    setEffortFailure(SESSION + ':tu-spell-old', { skill: SKILL, phase: 'direct-mode', handoff_path: '/' + dispatch.handoff_path, status: 'mismatch', record_id: 'old-spell' });
    setEffortFailure('sess-1:otherpath', { skill: SKILL, phase: 'direct-mode', handoff_path: '.spec/h/other.md', status: 'mismatch', record_id: 'old-other' });
    const transcriptPath = writeForkTranscript([assistantEntry()]);

    completeFor(dispatch, dispatch.log_path, forkEvidence(transcriptPath));

    expect(evidenceRecords()[0].status).toBe('verified');
    expect(Object.keys(listEffortFailures())).toEqual(['sess-1:otherpath']);
  });

  test('a mismatch re-run clears no open failure and records its own', () => {
    const dispatch = seedDispatch('mismatchrerun', { tool_use_id: 'tu-mr-new' });
    writeLog(dispatch.log_path);
    setEffortFailure(SESSION + ':tu-mr-old', { skill: SKILL, phase: 'direct-mode', handoff_path: dispatch.handoff_path, status: 'mismatch', record_id: 'old-mr' });
    setEffortFailure('sess-1:mr-other', { skill: SKILL, phase: 'direct-mode', handoff_path: '.spec/h/other.md', status: 'mismatch', record_id: 'mr-o' });
    const transcriptPath = writeForkTranscript([assistantEntry({ effort: 'high' })]);

    completeFor(dispatch, dispatch.log_path, forkEvidence(transcriptPath));

    expect(evidenceRecords()[0].status).toBe('mismatch');
    expect(Object.keys(listEffortFailures()).sort()).toEqual(
      [SESSION + ':tu-mr-new', SESSION + ':tu-mr-old', 'sess-1:mr-other'].sort()
    );
  });

  test('a verified rerun carrying no handoff path clears its own failure only', () => {
    const dispatch = seedDispatch('nopath', {
      tool_use_id: 'tu-nopath-new',
      handoff_path: '',
      window_key: 'inline-nopath'
    });
    writeLog(dispatch.log_path);
    setEffortFailure(SESSION + ':tu-nopath-new', { skill: SKILL, phase: 'direct-mode', handoff_path: null, status: 'mismatch', record_id: 'own' });
    setEffortFailure('sess-1:oldpath', { skill: SKILL, phase: 'direct-mode', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'old-path' });
    const transcriptPath = writeForkTranscript([assistantEntry()]);

    completeFor(dispatch, dispatch.log_path, forkEvidence(transcriptPath));

    expect(evidenceRecords()[0].status).toBe('verified');
    expect(Object.keys(listEffortFailures())).toEqual(['sess-1:oldpath']);
  });

  test('ordinary gate resolution cannot clear an effort failure', () => {
    setPendingVerificationGate({ skill: SKILL, gateId: 'g1', script: 's.sh', phase: 'direct-mode', output: 'failed' });
    setEffortFailure('sess-1:t1', { skill: SKILL, phase: 'direct-mode', handoff_path: null, status: 'mismatch', record_id: 'r1' });

    resolveVerificationGate();

    expect(getPendingVerificationGate()).toBeNull();
    expect(Object.keys(listEffortFailures())).toEqual(['sess-1:t1']);
  });

  test('dispatch without an expected pin still records unverified but progresses', () => {
    const dispatch = seedDispatch('unpinned', { expected_pin: undefined });
    delete dispatch.expected_pin;
    writeLog(dispatch.log_path);

    completeFor(dispatch, dispatch.log_path);

    const records = evidenceRecords();
    expect(records.length).toBe(1);
    expect(records[0].status).toBe('unverified');
    expect(records[0].reason).toBe('missing-evidence-input');
    expect(listEffortFailures()).toEqual({});
    expectProgressed(dispatch);
  });

  test('sync-finished fork with an incomplete child transcript allows an unrelated dispatch', () => {
    const dispatch = seedDispatch('syncfork', { agent_id: AGENT });
    writeLog(dispatch.log_path);
    const transcriptPath = writeForkTranscript([assistantEntry({ stopReason: 'tool_use' })]);
    const dispatchId = SESSION + ':tu-syncfork';

    completeDispatch(dispatch, {
      skillName: dispatch.skill,
      argsPath: dispatch.handoff_path,
      handoff: handoffFor(dispatch.log_path),
      toolOutput: 'DONE\nLog: ' + dispatch.log_path,
      // No stop message recorded for this sync finish: the tool_use tail
      // stays the last attributed entry and the run stays unverified.
      effortEvidence: forkEvidence(transcriptPath, null),
    });

    const records = evidenceRecords();
    expect(records.length).toBe(1);
    expect(records[0].status).toBe('unverified');
    expect(records[0].reason).toBe('incomplete-transcript');
    expect(listEffortFailures(), 'unverified writes no failure').toEqual({});
    const deferred = readHookState(true).deferred_progressions ?? {};
    expect(deferred[dispatchId]?.logPath, 'unverified defers progression').toBe(dispatch.log_path);

    const result = runRule(skillInvocation('unrelated-worker'));
    expect(result.blocks.length, 'unrelated dispatch allowed').toBe(0);
  });

  test('slot dispatch releases the slot on a mismatch branch', () => {
    const dispatch = seedDispatch('slot', { skill: 'meta-batch-slot-7' });
    writeLog(dispatch.log_path);
    mutateHookStateStrict((state) => {
      state.slot_dispatches = state.slot_dispatches || {};
      state.slot_dispatches[SESSION + ':meta-batch-slot-7'] = {
        session_id: SESSION,
        slot: 'meta-batch-slot-7',
        handoff_path: dispatch.handoff_path,
        claimed_at: Date.now(),
        tool_use_id: 'tu-slot',
      };
    });
    const transcriptPath = writeForkTranscript([assistantEntry({ effort: 'high' })]);

    completeFor(dispatch, dispatch.log_path, forkEvidence(transcriptPath));

    expect(readHookState(true).slot_dispatches).toBeUndefined();
    const failures = listEffortFailures();
    expect(Object.keys(failures)).toEqual([SESSION + ':tu-slot']);
    expect(failures[SESSION + ':tu-slot'].skill).toBe('meta-batch-slot-7');
    expect(stepCommits()).toEqual([]);
  });

  // Criterion 3: a transcript mismatch takes the deferred-progression path
  // `unverified` already takes; the notice says mismatch and names the
  // re-read the ledger exposes for this dispatch.
  test('mismatch on transcript evidence defers progression and names the recheck', () => {
    const dispatch = seedDispatch('deferred-mismatch');
    writeLog(dispatch.log_path);
    const transcriptPath = writeForkTranscript([assistantEntry({ effort: 'high' })]);

    completeFor(dispatch, dispatch.log_path, forkEvidence(transcriptPath));

    const records = evidenceRecords();
    expect(records.length).toBe(1);
    expect(records[0].status).toBe('mismatch');
    const dispatchId = SESSION + ':tu-deferred-mismatch';
    expect(Object.keys(listEffortFailures())).toEqual([dispatchId]);
    const deferred = (readHookState(true).deferred_progressions ?? {}) as unknown as Record<string, Record<string, unknown>>;
    expect(deferred[dispatchId]?.logPath, 'mismatch defers the same progression unverified defers').toBe(dispatch.log_path);
    expect(deferred[dispatchId]?.last_assistant_message, 'the stored stop message reaches the re-read').toBe('done');
    const notice = dispatchOf(dispatch.window_key)?.notice_line ?? '';
    expect(notice, 'the notice says mismatch').toContain('mismatch');
    expect(notice, 'the notice names an executable recovery command').toContain('recheck-completion.ts --step');
  });

  // Criterion 1: the recorded Buffalo run (record 8e7cf6e0) replays the
  // same payload shape that produced a hook-effort-mismatch today: the
  // payload claims effort.level high, the transcript shows every entry at
  // the pin, and TaskStop closes it verified from the transcript alone.
  test('the Buffalo run verifies from transcript alone despite a mismatched effort.level claim', () => {
    const label = 'projection';
    const handoffPath = '.spec/orchestrator/handoffs/effort-' + label + '.json';
    const logPath = '.spec/testing/logs/' + PROJECTION_SKILL + '/effort-' + label + '.md';
    const dispatch = seedDispatch(label, {
      skill: PROJECTION_SKILL,
      session_id: PROJECTION_SESSION,
      agent_id: PROJECTION_AGENT,
      handoff_path: handoffPath,
      log_path: logPath,
      window_key: handoffPath,
    });
    fs.mkdirSync(path.dirname(path.join(project.root, handoffPath)), { recursive: true });
    fs.writeFileSync(path.join(project.root, handoffPath), JSON.stringify({
      $schema: 'handoff-v1',
      id: 'effort-' + label,
      mode: 'direct',
      skill: PROJECTION_SKILL,
      inputs: {},
      outputs: { log_path: '/' + logPath },
      user_confirmation: { proceed: true }
    }, null, 2) + '\n');
    fs.mkdirSync(path.dirname(path.join(project.root, logPath)), { recursive: true });
    fs.writeFileSync(path.join(project.root, logPath), '---\nskill: ' + PROJECTION_SKILL + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n');

    // The hook derives the worker transcript from the parent transcript
    // path, so the projection is staged where the real run wrote it.
    const mainTranscript = path.join(project.root, '.temp', 'transcripts', PROJECTION_SESSION + '.jsonl');
    const derived = path.join(path.dirname(mainTranscript), PROJECTION_SESSION, 'subagents', 'agent-' + PROJECTION_AGENT + '.jsonl');
    fs.mkdirSync(path.dirname(derived), { recursive: true });
    fs.copyFileSync(PROJECTION, derived);

    const result = runTaskstop({
      hook_event_name: 'PostToolUse',
      cwd: project.root,
      tool_name: 'TaskStop',
      tool_input: { task_id: PROJECTION_AGENT },
      tool_response: { status: 'completed' },
      session_id: PROJECTION_SESSION,
      transcript_path: mainTranscript,
      agent_id: PROJECTION_AGENT,
      agent_transcript_path: derived,
      effort: { level: 'high' }
    });
    expect(result.stderr, 'taskstop stderr').toBe('');

    const records = evidenceRecords();
    expect(records.length).toBe(1);
    const record = records[0];
    expect(record.status, 'all 172 transcript entries run at the pin: verified').toBe('verified');
    expect(record.observed).not.toHaveProperty('hook_effort_level');
    expect(record.observed.efforts).toEqual(['medium']);
    expect(listEffortFailures()).toEqual({});
    expect(dispatchOf(dispatch.window_key)?.completion_outcome, 'the dispatch progresses').toBe('passed');
  });
});

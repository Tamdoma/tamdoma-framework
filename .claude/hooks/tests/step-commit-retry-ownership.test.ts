/**
 * step-commit-retry-ownership Test (done-criteria 1-9)
 *
 * A blocked completion keeps its admission baseline plus a terminal output
 * snapshot on its attempt record; a verified retry of the same handoff claims
 * the predecessor pages whose admission bytes match that snapshot and whose
 * work item the retry's verified result covers. Everything unproven stays
 * held with a named reason: dirty before the predecessor, changed since the
 * snapshot, claimed by multiple attempts, outside the retry's declared
 * outputs, different work identity, no terminal snapshot, or uncovered by the
 * retry's verified result. Drives the real admission
 * (openDeclaredOutputAuthority), completion (completeDispatch) and
 * checkpoint approval (resolveCheckpointGate) against a temp git repo;
 * isolation follows step-commit-baseline.test.ts.
 */

import { execFileSync, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import { getCheckpointGate, invalidateCache as invalidateHookStateCache, mutateHookStateStrict, readHookState, resolveCheckpointGate } from '../infrastructure/hook-state';
import type { SkillDispatch, StampedCheckpointGate } from '../infrastructure/hook-state';
import { invalidateGitConfigCache } from '../infrastructure/git-config';
import { openDeclaredOutputAuthority } from '../pretool/declared-output-window';
import { completeDispatch } from '../posttool/skill-completion';
import type { ParsedHandoff } from '../types';
import type { AttemptRecord } from '../infrastructure/hook-state-core';

const SOURCE_ROOT = path.resolve(__dirname, '../../..');
const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const SESSION = 'sess-retry';
const SKILL = 'test-retry-worker';
const BLUEPRINT = 'test-retry-bp';

let project: TempProjectRoot;
let previousCwd = '';
let handoffSeq = 0;

beforeAll(() => {
  project = createTempProjectRoot('step-commit-retry-');
  resetWorkspaceCache();
  previousCwd = process.cwd();
  process.chdir(project.root);

  execFileSync('git', ['init', project.root], { stdio: 'pipe' });
  execFileSync('git', ['config', 'user.email', 'test@test.com'], { cwd: project.root, stdio: 'pipe' });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: project.root, stdio: 'pipe' });
  fs.writeFileSync(path.join(project.root, 'README.md'), '# Test\n');
  execFileSync('git', ['add', '.'], { cwd: project.root, stdio: 'pipe' });
  execFileSync('git', ['commit', '-m', 'initial'], { cwd: project.root, stdio: 'pipe' });

  fs.mkdirSync(path.dirname(specPath('orchestrator', 'git-config.yaml')), { recursive: true });
  fs.writeFileSync(specPath('orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: true\n');
  invalidateGitConfigCache();

  const skillDir = path.join(project.root, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture skill"\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
  );

  const pkgDir = path.join(project.root, '.claude', 'workspaces', 'global');
  fs.mkdirSync(path.join(pkgDir, 'blueprints'), { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );
  fs.writeFileSync(
    path.join(pkgDir, 'blueprints', BLUEPRINT + '.md'),
    '---\nname: ' + BLUEPRINT + '\nversion: "1.0.0"\ntype: blueprint\nworkspace_package: global\nworkspace_scope: global\nartifact_root: test-retry/\nplanning_root: .spec/workspaces/global/\nphases:\n' +
    '  - name: auto-phase\n    skill: ' + SKILL + '\n' +
    '  - name: gate-phase\n    skill: ' + SKILL + '\n    checkpoint: true\n' +
    '  - name: after\n    skill: ' + SKILL + '\n' +
    '---\n\n# ' + BLUEPRINT + '\n'
  );
});

afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
  invalidateGitConfigCache();
});

beforeEach(() => {
  resetHookState();
  fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
  // Handoff-skill dispatches are lease-scoped; seed the session lease.
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'session-lease.json')), { recursive: true });
  fs.writeFileSync(specPath('orchestrator', 'session-lease.json'), JSON.stringify({ session_id: SESSION, last_seen: Date.now() }));
});

function runPrompt(prompt: string): void {
  const reply = spawnSync('bun', [PROMPT_HOOK], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: SESSION, prompt }),
    env: { ...process.env },
    cwd: project.root,
    encoding: 'utf8',
    timeout: 30000
  });
  if (reply.status !== 0) throw new Error('prompt hook failed: ' + String(reply.stderr));
}

function stampedGateProof(): { kind: 'stamp'; stampedGate: StampedCheckpointGate } {
  invalidateHookStateCache();
  const gate = getCheckpointGate();
  if (gate?.prompt_stamp === undefined) {
    throw new Error('checkpoint gate has no prompt stamp: ' + JSON.stringify(gate));
  }
  return { kind: 'stamp', stampedGate: gate as StampedCheckpointGate };
}

function git(args: string[]): string {
  return execFileSync('git', args, { cwd: project.root, encoding: 'utf8' }).replace(/\n$/, '');
}

function headSha(): string {
  return git(['rev-parse', 'HEAD']);
}

function committedFiles(sha = 'HEAD'): string[] {
  const out = git(['show', '--format=', '--name-only', sha]);
  return out === '' ? [] : out.split('\n').filter(Boolean);
}

function heldFiles(): Record<string, any> {
  return ((readHookState(true) as Record<string, unknown>).held_files ?? {}) as Record<string, any>;
}

interface HandoffOpts {
  blueprint?: string;
  phase?: string;
  items?: Array<{ unit_id: string; output_path?: string; path?: string }>;
}

interface MadeHandoff {
  abs: string;
  rel: string;
  handoff: ParsedHandoff;
  logPath: string;
}

function makeHandoffJson(label: string, n: number, opts: HandoffOpts): { rel: string; data: Record<string, unknown> } {
  const rel = '.spec/orchestrator/handoffs/rt-' + label + '-' + n + '.json';
  const data: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: 'rt-' + label + '-' + n,
    skill: SKILL,
    mode: opts.blueprint === undefined ? 'direct' : 'blueprint',
    inputs: {},
    outputs: { log_path: '.spec/testing/logs/' + SKILL + '/' + label + '-' + n + '.md' },
    user_confirmation: { proceed: true }
  };
  if (opts.blueprint !== undefined) {
    data.blueprint = opts.blueprint;
    data.phase = opts.phase;
    // Blueprint records sweep outputs.deliverable_dir at close; the fixture
    // directory holds every test page.
    (data.outputs as Record<string, unknown>).deliverable_dir = 'rt-' + label;
  }
  if (opts.items !== undefined) {
    data.work = { items: opts.items };
  }
  return { rel, data };
}

function makeHandoff(label: string, opts: HandoffOpts = {}): MadeHandoff {
  const n = ++handoffSeq;
  const { rel, data } = makeHandoffJson(label, n, opts);
  const abs = path.join(project.root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(data, null, 2));
  return { abs, rel, handoff: data as unknown as ParsedHandoff, logPath: (data.outputs as Record<string, string>).log_path };
}

/** A retry of the same handoff: new id + log path, same rel path and items
 * unless overridden. */
function retryHandoff(existing: MadeHandoff, items?: Array<{ unit_id: string; output_path?: string; path?: string }>): MadeHandoff {
  const n = ++handoffSeq;
  const data = JSON.parse(fs.readFileSync(existing.abs, 'utf8')) as Record<string, unknown>;
  data.id = data.id + '-retry-' + n;
  const logPath = '.spec/testing/logs/' + SKILL + '/retry-' + n + '.md';
  (data.outputs as Record<string, string>).log_path = logPath;
  if (items !== undefined) {
    data.work = { items };
  }
  fs.writeFileSync(existing.abs, JSON.stringify(data, null, 2));
  return { abs: existing.abs, rel: existing.rel, handoff: data as unknown as ParsedHandoff, logPath };
}

/** Real admission: opens the declared-output window and the dispatch record. */
function admit(handoffPath: string, handoff: ParsedHandoff): void {
  openDeclaredOutputAuthority(handoffPath, handoff, {
    sessionId: SESSION,
    skillName: SKILL,
    toolUseId: 'tu-' + (++handoffSeq)
  });
}

function dispatchRecord(rel: string): SkillDispatch {
  const record = readHookState(true).skill_dispatches?.[normalizeRepoRelative(rel)];
  expect(record, 'dispatch record for ' + rel).toBeDefined();
  return record!;
}

function attemptRecord(rel: string): AttemptRecord {
  const records = readHookState(true).attempt_records ?? {};
  const matches = Object.entries(records).filter(([key]) => key.startsWith(normalizeRepoRelative(rel) + ':'));
  expect(matches.length, 'one attempt record for ' + rel + ', got ' + JSON.stringify(Object.keys(records))).toBe(1);
  if (matches.length !== 1) throw new Error('one attempt record for ' + rel + ', got ' + JSON.stringify(Object.keys(records)));
  return matches[0][1];
}

function write(rel: string, content: string): void {
  const abs = path.join(project.root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

/** Blocked-run log: residue coverage with PARTIAL result ends the completion
 * blocked through the real completer. */
function writeResidueLog(logPath: string, unitIds: string[], obligation: string): void {
  const fm = [
    'skill: ' + SKILL,
    'result: PARTIAL',
    'coverage:',
    '  residue: [' + obligation + ']',
    'units:',
    ...unitIds.flatMap((id) => [
      '  - unit_id: ' + id,
      '    result: done',
      '    outputs: []',
      '    findings: []'
    ])
  ].join('\n');
  write(logPath, '---\n' + fm + '\n---\n\n# log\n');
}

/** Verified-run log: every declared unit done, complete coverage. */
function writeFactsLog(logPath: string, unitResults: Array<{ id: string; result: string }>): void {
  const fm = [
    'skill: ' + SKILL,
    'result: DONE',
    'coverage: complete',
    'units:',
    ...unitResults.flatMap((u) => [
      '  - unit_id: ' + u.id,
      '    result: ' + u.result,
      '    outputs: []',
      '    findings: []'
    ])
  ].join('\n');
  write(logPath, '---\n' + fm + '\n---\n\n# log\n');
}

function writeBlueprintState(phase: string, index: number, enteredAt = 1): void {
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'state.md')), { recursive: true });
  fs.writeFileSync(
    specPath('orchestrator', 'state.md'),
    '---\nmode: blueprint\nblueprint: ' + BLUEPRINT + '\nworkflow_state: ready\nphase: ' + phase +
    '\ncurrent_phase_index: ' + index + '\nphase_entered_at: ' + enteredAt + '\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n'
  );
}

// Every test writes under its own root so a page committed by an earlier
// test never changes a later test's baseline shape.
const pg = (dir: string, name: string): string => 'rt-' + dir + '/' + name;
const u1 = (dir: string): { unit_id: string; output_path: string } => ({ unit_id: 'u1', output_path: pg(dir, 'p1.md') });
const u2 = (dir: string): { unit_id: string; output_path: string } => ({ unit_id: 'u2', output_path: pg(dir, 'p2.md') });

// ============================================================================
// T1: blocked predecessor's pages commit with the retry's step outputs;
//     the attempt record keeps baseline and terminal snapshot (crit 1, 6)
// ============================================================================

test('T1: verified retry commits the blocked predecessor pages it left unchanged; attempt record keeps baseline and snapshot', () => {
  writeBlueprintState('auto-phase', 0);
  const first = makeHandoff('t1', { blueprint: BLUEPRINT, phase: 'auto-phase', items: [u1('t1'), u2('t1')] });
  admit(first.rel, first.handoff);
  write(pg('t1','p1.md'), 'pred p1\n');
  write(pg('t1','p2.md'), 'pred p2\n');
  writeResidueLog(first.logPath, ['u1', 'u2'], 'u2 remaining');

  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });
  expect(dispatchRecord(first.rel).completion_outcome, 'predecessor ended blocked').toBe('blocked');
  const shaAfterBlocked = headSha();

  const retry = retryHandoff(first);
  admit(retry.rel, retry.handoff);

  // The replaced attempt record keeps the predecessor's baseline, terminal
  // snapshot and work identity (criterion 6).
  const ar = attemptRecord(first.rel);
  expect(ar.completion_outcome, 'attempt outcome recorded').toBe('blocked');
  expect(ar.baseline, 'attempt keeps admission baseline').toBeDefined();
  expect(ar.terminal_snapshot, 'attempt keeps terminal snapshot').toBeDefined();
  expect(ar.work_identity, 'attempt keeps admission work identity').toBeDefined();
  const snapshotEntries = (ar.terminal_snapshot as { entries: Record<string, string | null> }).entries;
  expect(Object.keys(snapshotEntries).sort()).toEqual([pg('t1','p1.md'), pg('t1','p2.md')]);

  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }, { id: 'u2', result: 'done' }]);
  completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });

  // The pass advanced the phase and deleted the record; the committed files
  // are the verified result.
  expect(committedFiles().sort(), 'predecessor pages commit with the retry step outputs').toEqual([pg('t1','p1.md'), pg('t1','p2.md')]);
  expect(headSha(), 'the step commit landed').not.toBe(shaAfterBlocked);
  expect(git(['show', 'HEAD:rt-t1/p1.md']), 'p1 committed at predecessor bytes').toBe('pred p1');
  expect(git(['show', 'HEAD:rt-t1/p2.md']), 'p2 committed at predecessor bytes').toBe('pred p2');
});

test('a verified direct-mode retry commits the unchanged page from its blocked predecessor', () => {
  const page = pg('direct-retry', 'p1.md');
  const first = makeHandoff('direct-retry', { items: [u1('direct-retry')] });
  const before = headSha();
  admit(first.rel, first.handoff);
  write(page, 'predecessor page\n');
  writeResidueLog(first.logPath, ['u1'], 'coverage remaining');
  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });

  expect(dispatchRecord(first.rel).completion_outcome).toBe('blocked');
  expect(headSha()).toBe(before);

  const retry = retryHandoff(first);
  admit(retry.rel, retry.handoff);
  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }]);
  completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });

  expect(committedFiles()).toEqual([page]);
  expect(git(['show', 'HEAD:' + page])).toBe('predecessor page');
});

// ============================================================================
// T2: retry rewrites the pages; the rewritten bytes commit (crit 2)
// ============================================================================

test('T2: verified retry that rewrites the pages commits its own bytes', () => {
  writeBlueprintState('auto-phase', 0);
  const first = makeHandoff('t2', { blueprint: BLUEPRINT, phase: 'auto-phase', items: [u1('t2'), u2('t2')] });
  admit(first.rel, first.handoff);
  write(pg('t2','p1.md'), 'pred p1\n');
  write(pg('t2','p2.md'), 'pred p2\n');
  writeResidueLog(first.logPath, ['u1', 'u2'], 'u2 remaining');
  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });

  const retry = retryHandoff(first);
  admit(retry.rel, retry.handoff);
  write(pg('t2','p1.md'), 'retry p1\n');
  write(pg('t2','p2.md'), 'retry p2\n');
  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }, { id: 'u2', result: 'done' }]);
  completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });

  expect(committedFiles().sort()).toEqual([pg('t2','p1.md'), pg('t2','p2.md')]);
  expect(git(['show', 'HEAD:rt-t2/p1.md']), 'p1 committed at retry bytes').toBe('retry p1');
  expect(git(['show', 'HEAD:rt-t2/p2.md']), 'p2 committed at retry bytes').toBe('retry p2');
});

// ============================================================================
// T3: unproven predecessor pages stay held with the missing proof named (crit 3)
// ============================================================================

test('T3a: a page dirty before the predecessor started stays held', () => {
  writeBlueprintState('auto-phase', 0);
  write(pg('t3a','p-pre.md'), 'operator dirty\n');
  const first = makeHandoff('t3a', {
    blueprint: BLUEPRINT,
    phase: 'auto-phase',
    items: [u1('t3a'), { unit_id: 'u2', output_path: pg('t3a','p-pre.md') }]
  });
  admit(first.rel, first.handoff);
  write(pg('t3a','p1.md'), 'pred p1\n');
  write(pg('t3a','p-pre.md'), 'pred rewrote dirty page\n');
  writeResidueLog(first.logPath, ['u1', 'u2'], 'u2 remaining');
  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });

  const retry = retryHandoff(first);
  admit(retry.rel, retry.handoff);
  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }, { id: 'u2', result: 'done' }]);
  completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });

  // The step commit commits the proven page; the close sweep then commits
  // everything under the declared root including the held page — the hold
  // entry records the proof gap, liveness prunes it after the commit.
  expect(committedFiles(), 'held page commits at the close sweep').toEqual([pg('t3a','p-pre.md')]);
  expect(git(['show', 'HEAD:' + pg('t3a','p-pre.md')]), 'close sweep commits the held page').toBe('pred rewrote dirty page');
  expect(fs.readFileSync(path.join(project.root, pg('t3a','p-pre.md')), 'utf8'), 'held page keeps bytes').toBe('pred rewrote dirty page\n');
  expect(String(heldFiles()[pg('t3a','p-pre.md')]?.reason), 'hold names dirty-before-predecessor proof gap').toContain('predecessor admission');
});

test('T3b: a page whose bytes differ from the predecessor terminal snapshot stays held', () => {
  writeBlueprintState('auto-phase', 0);
  const first = makeHandoff('t3b', { blueprint: BLUEPRINT, phase: 'auto-phase', items: [u1('t3b'), u2('t3b')] });
  admit(first.rel, first.handoff);
  write(pg('t3b','p1.md'), 'pred p1\n');
  write(pg('t3b','p2.md'), 'pred p2\n');
  writeResidueLog(first.logPath, ['u1', 'u2'], 'u2 remaining');
  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });

  // Someone rewrites the page between the terminal snapshot and retry admission.
  write(pg('t3b','p1.md'), 'mutated between stop and retry\n');
  const retry = retryHandoff(first);
  admit(retry.rel, retry.handoff);
  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }, { id: 'u2', result: 'done' }]);
  completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });

  expect(committedFiles(), 'held page commits at the close sweep').toEqual([pg('t3b','p1.md')]);
  expect(git(['show', 'HEAD:' + pg('t3b','p1.md')]), 'close sweep commits the held page').toBe('mutated between stop and retry');
  expect(fs.readFileSync(path.join(project.root, pg('t3b','p1.md')), 'utf8'), 'mutated page keeps bytes').toBe('mutated between stop and retry\n');
  expect(String(heldFiles()[pg('t3b','p1.md')]?.reason), 'hold names the snapshot mismatch').toContain('terminal snapshot');
});

test('T3c: a page claimed by another attempt stays held', () => {
  writeBlueprintState('auto-phase', 0);
  const first = makeHandoff('t3c', { blueprint: BLUEPRINT, phase: 'auto-phase', items: [u1('t3c')] });
  admit(first.rel, first.handoff);
  write(pg('t3c','p1.md'), 'attempt-a p1\n');
  writeResidueLog(first.logPath, ['u1'], 'u1 remaining');
  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });

  const second = retryHandoff(first);
  admit(second.rel, second.handoff);
  write(pg('t3c','p1.md'), 'attempt-b p1\n');
  writeResidueLog(second.logPath, ['u1'], 'u1 remaining');
  completeDispatch(dispatchRecord(second.rel), { skillName: SKILL, argsPath: second.rel, handoff: second.handoff });
  expect(dispatchRecord(second.rel).completion_outcome, 'second attempt also blocked').toBe('blocked');
  expect(Object.keys(readHookState(true).attempt_records ?? {}).length, 'one attempt record so far').toBe(1);

  const third = retryHandoff(second);
  admit(third.rel, third.handoff);
  expect(Object.keys(readHookState(true).attempt_records ?? {}).length, 'two blocked attempts preserved').toBe(2);
  writeFactsLog(third.logPath, [{ id: 'u1', result: 'done' }]);
  const shaBefore = headSha();
  completeDispatch(dispatchRecord(third.rel), { skillName: SKILL, argsPath: third.rel, handoff: third.handoff });

  // The step commit refuses the ambiguous page; the close sweep commits it
  // under the declared root while the hold keeps the ambiguity evidence.
  expect(headSha(), 'ambiguous page commits at the close sweep').not.toBe(shaBefore);
  expect(git(['show', 'HEAD:' + pg('t3c','p1.md')]), 'close sweep commits attempt-b bytes').toBe('attempt-b p1');
  expect(fs.readFileSync(path.join(project.root, pg('t3c','p1.md')), 'utf8'), 'page keeps attempt-b bytes').toBe('attempt-b p1\n');
  expect(String(heldFiles()[pg('t3c','p1.md')]?.reason), 'hold names the ambiguity').toContain('multiple attempts');
});

test('T3d: a predecessor page outside the declared directory stays held', () => {
  writeBlueprintState('auto-phase', 0);
  const first = makeHandoff('t3d', { blueprint: BLUEPRINT, phase: 'auto-phase', items: [u1('t3d'), { unit_id: 'u2', output_path: 'outside-t3d/p2.md' }] });
  admit(first.rel, first.handoff);
  write(pg('t3d','p1.md'), 'pred p1\n');
  write('outside-t3d/p2.md', 'pred p2\n');
  writeResidueLog(first.logPath, ['u1', 'u2'], 'u2 remaining');
  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });

  // Same handoff path and unit ids; the retry no longer declares p2's output.
  const retry = retryHandoff(first, [u1('t3d'), { unit_id: 'u2', output_path: pg('t3d','other.md') }]);
  admit(retry.rel, retry.handoff);
  write(pg('t3d','other.md'), 'retry other\n');
  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }, { id: 'u2', result: 'done' }]);
  completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });

  const committed = committedFiles().sort();
  expect(committed, 'declared pages commit, dropped page never swept').toEqual([pg('t3d','other.md'), pg('t3d','p1.md')]);
  expect(git(['status', '--porcelain', '-uall', '--', 'outside-t3d/p2.md']), 'dropped page stays uncommitted: outside the declared directory').toContain('?? outside-t3d/p2.md');
  expect(String(heldFiles()['outside-t3d/p2.md']?.reason), 'hold names outside-declared-outputs').toContain('declared outputs');
});

test('T3e: a page from a predecessor recorded before this change (no snapshot) stays held', () => {
  writeBlueprintState('auto-phase', 0);
  const first = makeHandoff('t3e', { blueprint: BLUEPRINT, phase: 'auto-phase', items: [u1('t3e')] });
  admit(first.rel, first.handoff);
  write(pg('t3e','p1.md'), 'pred p1\n');
  writeResidueLog(first.logPath, ['u1'], 'u1 remaining');
  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });

  const retry = retryHandoff(first);
  admit(retry.rel, retry.handoff);

  // A record preserved before the leaf: no snapshot, no identity, no
  // baseline — strip the fields this leaf adds down to the legacy shape.
  const legacy = attemptRecord(first.rel);
  const key = normalizeRepoRelative(first.rel) + ':' + String(legacy.opened_at);
  mutateHookStateStrict((state) => {
    state.attempt_records![key] = {
      dispatch_id: legacy.dispatch_id as string,
      handoff_path: legacy.handoff_path as string,
      units: legacy.units as string[],
      opened_at: legacy.opened_at as number,
      completed_at: legacy.completed_at as number,
      termination: legacy.termination as never,
      preserved_at: Date.now()
    };
  });

  // Page left unmoved: admission bytes still match, but there is no snapshot to
  // prove the predecessor wrote them — the hold must still name the gap.
  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }]);
  completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });

  // The step commit holds the unproven legacy page; the close sweep commits
  // it under the declared root while the hold keeps the proof gap.
  expect(committedFiles(), 'legacy page commits at the close sweep').toContain(pg('t3e','p1.md'));
  expect(git(['show', 'HEAD:' + pg('t3e','p1.md')]), 'close sweep commits the legacy page').toBe('pred p1');
  expect(String(heldFiles()[pg('t3e','p1.md')]?.reason), 'hold names the missing snapshot').toContain('terminal snapshot');
});

// ============================================================================
// T4: a transferred page changed after verification is drift-held (crit 4)
// ============================================================================

test('T4: a transferred page drifted after verification is held by the commit-time drift check', () => {
  writeBlueprintState('gate-phase', 1);
  const first = makeHandoff('t4', { blueprint: BLUEPRINT, phase: 'gate-phase', items: [u1('t4')] });
  admit(first.rel, first.handoff);
  write(pg('t4','p1.md'), 'pred p1\n');
  writeResidueLog(first.logPath, ['u1'], 'u1 remaining');
  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });
  expect(dispatchRecord(first.rel).completion_outcome).toBe('blocked');

  const retry = retryHandoff(first);
  admit(retry.rel, retry.handoff);
  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }]);
  completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });
  expect(dispatchRecord(retry.rel).completion_outcome, 'retry verified').toBe('passed');
  expect(committedFiles(), 'transferred page committed at completion').toEqual([pg('t4','p1.md')]);

  // The drift boundary the existing commit-time check owns: bytes change
  // after the verified freeze, observed at the phase-close commit.
  write(pg('t4','p1.md'), 'drifted after verification\n');
  runPrompt('approve');
  const resolution = resolveCheckpointGate({ action: 'approve', phase: 'gate-phase', owner: 'approve-checkpoint', proof: stampedGateProof() });
  expect(resolution.status, 'gate resolves').toBe('resolved');
  if (resolution.status !== 'resolved') throw new Error('gate refused');
  expect(resolution.advancement?.status, 'phase advanced').toBe('advanced');

  // The step commit at approval holds the drift; the close sweep then
  // commits the drifted bytes under the declared root, hold still recorded.
  expect(String(heldFiles()[pg('t4','p1.md')]?.reason), 'drift hold names the page').toContain('drift');
  expect(git(['show', 'HEAD:rt-t4/p1.md']), 'close sweep commits the drifted bytes').toBe('drifted after verification');
  expect(fs.readFileSync(path.join(project.root, pg('t4','p1.md')), 'utf8'), 'worktree keeps drift bytes').toBe('drifted after verification\n');
});

// ============================================================================
// T5: holds unrelated to the transfer still print and still hold (crit 5)
// ============================================================================

test('T5: an unrelated untracked file under the retry roots still holds as changed since baseline', () => {
  writeBlueprintState('auto-phase', 0);
  const first = makeHandoff('t5', { blueprint: BLUEPRINT, phase: 'auto-phase', items: [u1('t5'), { unit_id: 'u2', output_path: pg('t5','stray.md') }] });
  admit(first.rel, first.handoff);
  write(pg('t5','p1.md'), 'pred p1\n');
  writeResidueLog(first.logPath, ['u1', 'u2'], 'u2 remaining');
  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });

  write(pg('t5','stray.md'), 'dirty before retry admission\n');
  const retry = retryHandoff(first);
  admit(retry.rel, retry.handoff);
  write(pg('t5','stray.md'), 'retry touched stray\n');
  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }, { id: 'u2', result: 'done' }]);
  completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });

  expect(committedFiles(), 'stray page commits at the close sweep').toEqual([pg('t5','stray.md')]);
  expect(String(heldFiles()[pg('t5','stray.md')]?.reason), 'unrelated hold still listed').toContain('untracked');
});

// ============================================================================
// T7: a predecessor that never reached a terminal stop transfers nothing (crit 7)
// ============================================================================

test('T7: a replaced unfinished predecessor leaves no snapshot and its page stays held', () => {
  const first = makeHandoff('t7', { items: [u1('t7')] });
  admit(first.rel, first.handoff);
  write(pg('t7','p1.md'), 'pred p1\n');
  // Never completed: no terminal stop reaches the completer.
  const retry = retryHandoff(first);
  admit(retry.rel, retry.handoff);

  const ar = attemptRecord(first.rel);
  expect(ar.completed_at, 'predecessor never completed').toBeUndefined();
  expect(ar.terminal_snapshot, 'no terminal snapshot exists').toBeUndefined();

  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }]);
  completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });

  expect(committedFiles(), 'nothing transfers from a never-terminal predecessor').not.toContain(pg('t7','p1.md'));
  expect(git(['status', '--porcelain', '-uall', '--', pg('t7','p1.md')]), 'page uncommitted').toContain('?? rt-t7/p1.md');
  expect(String(heldFiles()[pg('t7','p1.md')]?.reason), 'hold names the missing snapshot').toContain('terminal snapshot');
});

// ============================================================================
// T8: a page left under the same handoff path by another phase entry
//     transfers nothing (crit 8)
// ============================================================================

test('T8: a predecessor admitted under another phase entry transfers nothing', () => {
  writeBlueprintState('auto-phase', 0, 1);
  const first = makeHandoff('t8', { blueprint: BLUEPRINT, phase: 'auto-phase', items: [u1('t8')] });
  admit(first.rel, first.handoff);
  write(pg('t8','p1.md'), 'pred p1\n');
  writeResidueLog(first.logPath, ['u1'], 'u1 remaining');
  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });

  // The walk re-enters the phase: the retry's admission sees a new entry time.
  writeBlueprintState('auto-phase', 0, 2);
  const retry = retryHandoff(first);
  admit(retry.rel, retry.handoff);
  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }]);
  completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });

  // Nothing transfers to the step commit; the close sweep commits the page
  // under the declared root while the hold keeps the identity gap.
  expect(committedFiles(), 'another entry\'s page commits at the close sweep').toContain(pg('t8','p1.md'));
  expect(git(['show', 'HEAD:' + pg('t8','p1.md')]), 'close sweep commits the page').toBe('pred p1');
  expect(String(heldFiles()[pg('t8','p1.md')]?.reason), 'hold names the identity gap').toContain('work identity');
});

// ============================================================================
// T9: a covered-looking page whose unit the retry did not verify stays held (crit 9)
// ============================================================================

test('T9: a hash-matching predecessor page whose work item the retry did not verify stays held', () => {
  writeBlueprintState('auto-phase', 0);
  const first = makeHandoff('t9', { blueprint: BLUEPRINT, phase: 'auto-phase', items: [u1('t9'), u2('t9')] });
  admit(first.rel, first.handoff);
  write(pg('t9','p1.md'), 'pred p1\n');
  write(pg('t9','p2.md'), 'pred p2\n');
  writeResidueLog(first.logPath, ['u1', 'u2'], 'u2 remaining');
  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });

  const retry = retryHandoff(first);
  admit(retry.rel, retry.handoff);
  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }, { id: 'u2', result: 'failed' }]);
  completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });

  // The step commit commits only the covered page; the close sweep commits
  // the uncovered page under the declared root, coverage gap held as evidence.
  expect(committedFiles(), 'uncovered page commits at the close sweep').toEqual([pg('t9','p2.md')]);
  expect(git(['show', 'HEAD:' + pg('t9','p2.md')]), 'close sweep commits the uncovered page').toBe('pred p2');
  expect(fs.readFileSync(path.join(project.root, pg('t9','p2.md')), 'utf8'), 'uncovered page keeps predecessor bytes').toBe('pred p2\n');
  expect(String(heldFiles()[pg('t9','p2.md')]?.reason), 'hold names the coverage gap').toContain('not covered');
});


test('F1: a failed predecessor admission baseline cannot authorize pre-existing pages', () => {
  writeBlueprintState('auto-phase', 0);
  const first = makeHandoff('baseline-error', { blueprint: BLUEPRINT, phase: 'auto-phase', items: [u1('baseline-error')] });
  write(pg('baseline-error','p1.md'), 'pre-existing user bytes\n');
  const originalPath = process.env.PATH;
  process.env.PATH = '/no-git-for-admission';
  try {
    admit(first.rel, first.handoff);
  } finally {
    process.env.PATH = originalPath;
  }
  expect(dispatchRecord(first.rel).baseline?.error).toBeDefined();
  writeResidueLog(first.logPath, ['u1'], 'u1 remaining');
  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });
  expect(dispatchRecord(first.rel).completion_outcome).toBe('blocked');

  const retry = retryHandoff(first);
  admit(retry.rel, retry.handoff);
  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }]);
  const before = headSha();
  completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });

  // The step commit authorizes nothing from the failed baseline; the close
  // sweep commits the page under the declared root, hold kept as evidence.
  expect(headSha(), 'pre-existing page commits at the close sweep').not.toBe(before);
  expect(git(['show', 'HEAD:' + pg('baseline-error','p1.md')])).toBe('pre-existing user bytes');
  expect(fs.readFileSync(path.join(project.root, pg('baseline-error','p1.md')), 'utf8')).toBe('pre-existing user bytes\n');
  expect(String(heldFiles()[pg('baseline-error','p1.md')]?.reason), 'hold names missing admission baseline proof').toContain('baseline');
});

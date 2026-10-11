/**
 * Deliverable failure notice tests (U2).
 *
 * A failed verification queues a failure notice (never "complete") in
 * direct and blueprint mode, and arms the checkpoint gate without
 * advancing; other blocks and the passing path are unchanged.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, beforeEach, expect, test } from 'bun:test';
import { resetHookState } from './harness/index';
import { specPath } from '../infrastructure/paths';
import { mutateHookStateStrict, readHookState } from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { completeDispatch } from '../posttool/skill-completion';
import { evaluateVerificationDisposition, processProgression } from '../posttool/posttool-core';
import { openDeliverableProblems } from '../infrastructure/deliverable-verification';
import type { EffectivePhasesResult, ParsedPhase } from '../infrastructure/phase-actor';
import type { ParsedHandoff } from '../types';

const SKILL = 'test-check-batch';
const TEST_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'deliverable-notice-root-'));
const TEMP_ROOT = fs.mkdtempSync(path.join(TEST_ROOT, 'deliverable-notice-'));

function writeTempFile(relativePath: string, content: string): string {
  const fullPath = path.join(TEMP_ROOT, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
  return fullPath;
}

function repoStylePath(fullPath: string): string {
  return path.relative(process.cwd(), fullPath).replaceAll('\\', '/');
}

function writeFactsLog(name: string): string {
  const fullPath = writeTempFile(
    `logs/${name}.md`,
    ['---', `skill: ${SKILL}`, 'result: DONE', 'coverage: complete', 'units: []', 'inventory: []', '---', '', '# Log', '', 'worked'].join('\n')
  );
  return repoStylePath(fullPath);
}

function seedDispatch(windowKey: string, sessionId: string, logPath: string): SkillDispatch {
  const dispatch: SkillDispatch = {
    session_id: sessionId,
    skill: SKILL,
    handoff_path: '',
    log_path: logPath,
    window_key: windowKey,
    opened_at: Date.now(),
    agent_id: 'agent-u2',
    tool_use_id: 'tu-u2'
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[windowKey] = { ...dispatch };
  });
  return dispatch;
}

function directHandoff(logPath: string, extraOutputs: Record<string, string> = {}): ParsedHandoff {
  return {
    id: 'u2-direct',
    skill: SKILL,
    mode: 'direct',
    inputs: {},
    outputs: { log_path: logPath, ...extraOutputs }
  } as ParsedHandoff;
}

beforeEach(() => {
  resetHookState();
  fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
});

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

test('direct-mode verification failure queues a failure notice, never complete', () => {
  const logPath = writeFactsLog('direct-fail');
  const missing = repoStylePath(path.join(TEMP_ROOT, 'missing', 'direct.md'));
  const dispatch = seedDispatch('u2-notice/direct.json', 'sess-direct', logPath);

  completeDispatch(dispatch, { skillName: SKILL, argsPath: 'u2-notice/direct.json', handoff: directHandoff(logPath, { deliverable_path: missing }) });

  const record = readHookState().skill_dispatches?.['u2-notice/direct.json'];
  expect(record?.notice_pending).toBe(true);
  const notice = record?.notice_line ?? '';
  expect(notice).toContain('verification failed');
  expect(notice).toContain('direct-mode');
  expect(notice).toContain(SKILL);
  expect(notice).toContain(missing);
  expect(notice).toContain(logPath);
  expect(notice).not.toContain('complete');
  expect(openDeliverableProblems(readHookState(), { phase: 'direct-mode' }).length).toBe(1);
});

test('direct-mode verification pass keeps the complete notice', () => {
  const rel = repoStylePath(writeTempFile('deliverables/ok.md', '# Ok\n'));
  const logPath = writeFactsLog('direct-pass');
  const dispatch = seedDispatch('u2-notice/pass.json', 'sess-pass', logPath);

  completeDispatch(dispatch, { skillName: SKILL, argsPath: 'u2-notice/pass.json', handoff: directHandoff(logPath, { deliverable_path: rel }) });

  const notice = readHookState().skill_dispatches?.['u2-notice/pass.json']?.notice_line ?? '';
  expect(notice).toContain('complete');
  expect(notice).not.toContain('verification failed');
  expect(openDeliverableProblems(readHookState(), { phase: 'direct-mode' }).length).toBe(0);
});

test('blueprint-mode verification failure queues the same failure notice', () => {
  const logPath = writeFactsLog('blueprint-fail');
  const missing = repoStylePath(path.join(TEMP_ROOT, 'missing', 'bp.md'));
  const dispatch = seedDispatch('u2-notice/bp.json', 'sess-bp', logPath);
  const handoff = {
    id: 'u2-bp', skill: SKILL, mode: 'blueprint', blueprint: 'missing-bp', phase: 'phase-x',
    inputs: {}, outputs: { log_path: logPath, deliverable_path: missing }
  } as unknown as ParsedHandoff;

  completeDispatch(dispatch, { skillName: SKILL, argsPath: 'u2-notice/bp.json', handoff });

  const notice = readHookState().skill_dispatches?.['u2-notice/bp.json']?.notice_line ?? '';
  expect(notice).toContain('verification failed');
  expect(notice).toContain('phase-x');
  expect(notice).toContain(SKILL);
  expect(notice).toContain(missing);
  expect(notice).not.toContain('complete');
  expect(openDeliverableProblems(readHookState(), { phase: 'phase-x' }).length).toBe(1);
});

const BP = 'test-notice-bp';

function makePhase(name: string, overrides: Partial<ParsedPhase> = {}): ParsedPhase {
  return { name, skill: SKILL, checkpoint: false, actor: null, scope: null, parallelizable: false, parallel_with: null, ...overrides };
}

function writeBlueprintState(phaseIndex: number, enteredAt: number): string {
  const phases = ['phase-a', 'phase-b', 'phase-c'];
  const statePath = specPath('orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(
    statePath,
    '---\nmode: blueprint\nblueprint: ' + BP + '\nworkflow_state: ready\nphase: ' + phases[phaseIndex] +
      '\ncurrent_phase_index: ' + phaseIndex + '\nphase_entered_at: ' + enteredAt + '\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n',
    'utf8'
  );
  return statePath;
}

function resolutionFor(phases: ParsedPhase[]): EffectivePhasesResult {
  return { status: 'resolved', blueprint: BP, phases, selectionFingerprint: 'test' };
}

test('verification failure at a checkpoint phase arms the gate without advancing', () => {
  const phases = [makePhase('phase-a'), makePhase('phase-b', { checkpoint: true }), makePhase('phase-c')];
  const enteredAt = Date.now();
  const statePath = writeBlueprintState(1, enteredAt);

  processProgression({
    skillName: SKILL,
    logPath: 'logs/x.md',
    mode: 'blueprint',
    blueprintName: BP,
    phaseName: 'phase-b',
    blueprintPhases: phases,
    phaseResolution: resolutionFor(phases),
    opened_at: enteredAt + 1,
    verificationDisposition: 'blocked',
    verificationFailed: true
  });

  const gate = readHookState().checkpoint_gate;
  expect(gate?.phase).toBe('phase-b');
  expect(gate?.status).toBe('awaiting_user');
  expect(fs.readFileSync(statePath, 'utf8')).toContain('phase: phase-b');
});

test('verification failure at a non-checkpoint phase advances nothing and arms nothing', () => {
  const phases = [makePhase('phase-a'), makePhase('phase-b'), makePhase('phase-c')];
  const enteredAt = Date.now();
  const statePath = writeBlueprintState(0, enteredAt);

  processProgression({
    skillName: SKILL,
    logPath: 'logs/x.md',
    mode: 'blueprint',
    blueprintName: BP,
    phaseName: 'phase-a',
    blueprintPhases: phases,
    phaseResolution: resolutionFor(phases),
    opened_at: enteredAt + 1,
    verificationDisposition: 'blocked',
    verificationFailed: true
  });

  expect(readHookState().checkpoint_gate).toBeUndefined();
  expect(fs.readFileSync(statePath, 'utf8')).toContain('phase: phase-a');
});

test('plain blocked progression still returns before arming', () => {
  const phases = [makePhase('phase-a'), makePhase('phase-b', { checkpoint: true }), makePhase('phase-c')];
  writeBlueprintState(1, Date.now());

  processProgression({
    skillName: SKILL,
    logPath: 'logs/x.md',
    mode: 'blueprint',
    blueprintName: BP,
    phaseName: 'phase-b',
    blueprintPhases: phases,
    phaseResolution: resolutionFor(phases),
    opened_at: Date.now() + 1,
    verificationDisposition: 'blocked'
  });

  expect(readHookState().checkpoint_gate).toBeUndefined();
});

test('blueprint mismatch blocks without verification or triage records', () => {
  const logPath = writeFactsLog('mismatch');
  const result = evaluateVerificationDisposition({
    skillName: SKILL,
    logPath,
    handoff: { id: 'm', skill: SKILL, mode: 'blueprint', blueprint: 'declared-bp', phase: 'p', inputs: {}, outputs: { log_path: logPath } } as unknown as ParsedHandoff,
    handoffPath: 'u2-notice/mismatch.json',
    phaseResolution: { status: 'resolved', blueprint: 'other-bp', phases: [], selectionFingerprint: 'test' }
  });

  expect(result.disposition).toBe('blocked');
  expect(result.verification).toBeUndefined();
  expect(Object.keys(readHookState().triage_problems ?? {}).length).toBe(0);
});

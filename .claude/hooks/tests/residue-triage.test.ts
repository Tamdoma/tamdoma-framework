/**
 * Residue triage core tests (plan D1/D2/D3/D5-record/D6).
 *
 * Covers: problem building, the recommendation rule, answer recording,
 * per-finding gate identity with singleton-compatible readers, hard-break
 * fact writes, and the disposition function with freshness.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { createScratchRepo } from './harness/scratch-repo';
import { afterAll, test as runTest, expect } from 'bun:test';
import {
  buildTriageProblems,
  canonicalJson,
  readTriageProblems,
  recordAnswer,
  recordHardBreak,
  recommend,
  residueDisposition,
  saveTriageProblems
} from '../infrastructure/residue-triage';
import {
  getPendingVerificationGate,
  listPendingVerificationGates,
  mutateHookStateStrict,
  readHookState,
  recordDispatchFailure,
  openDeclaredOutputWindow,
  resetState,
  resolveVerificationGate,
  setEffortFailure,
  setPendingVerificationGate
} from '../infrastructure/hook-state';

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    resetState();
    fn();
  });
}

const sha16 = (value: string): string =>
  crypto.createHash('sha256').update(value).digest('hex').slice(0, 16);

// Artifact writes and repo-relative resolution anchor at a scratch git root
// under os.tmpdir(); nothing lands under the checkout's .temp.
const scratch = createScratchRepo('residue-triage-');
const { resetRepoRootCache, setRepoRootOverride } = require('../../skills/_shared/libraries/repo-paths') as typeof import('../../skills/_shared/libraries/repo-paths');
resetRepoRootCache();
setRepoRootOverride(scratch.root);

afterAll(() => {
  resetRepoRootCache();
  scratch.cleanup();
});

// A repo-relative artifact file with known bytes, for freshness tests.
function seedArtifact(rel: string, content: string): { rel: string; revision: string } {
  const abs = path.join(scratch.root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
  return { rel, revision: crypto.createHash('sha256').update(content).digest('hex') };
}

const LEFTOVERS = [
  { location: 'w/pages/a.md', obligation: 'unit-a', effect: 'page ships without sidebar', evidence: 'worker log line 12', uncertainty: 'unknown', evidence_revision: 'rev-a' },
  { location: 'w/pages/b.md', obligation: 'unit-b', effect: 'stale CTA', evidence: '', uncertainty: '', evidence_revision: 'rev-b' }
];
const FINDINGS = [
  { gateId: 'coverage-check', finding_id: 'f1', location: 'checker:coverage-check:f1', obligation: 'unit-c', effect: 'uncovered branch', evidence: 'gate output line 3', uncertainty: 'may be dead code', evidence_revision: 'rev-c' }
];

test('buildTriageProblems builds one record per problem with stable ids', () => {
  const problems = buildTriageProblems({ leftovers: LEFTOVERS, gateFindings: FINDINGS, unrunChecks: [], hardBreaks: [] }, { phase: 'build' });
  expect(problems.length).toBe(3);
  for (const problem of problems) {
    expect(problem.location.length).toBeGreaterThan(0);
    expect(problem.effect.length).toBeGreaterThan(0);
    expect(problem.evidence_revision.length).toBeGreaterThan(0);
    expect(problem.scope.obligations.length).toBeGreaterThan(0);
    expect(problem.phase).toBe('build');
  }
  expect(problems[0].kind).toBe('leftover');
  expect(problems[2].kind).toBe('checker');
  expect(problems.every((problem) => problem.acceptable)).toBe(true);
  const again = buildTriageProblems({ leftovers: LEFTOVERS, gateFindings: FINDINGS, unrunChecks: [], hardBreaks: [] }, { phase: 'build' });
  expect(again.map((problem) => problem.problem_id)).toEqual(problems.map((problem) => problem.problem_id));
  expect(problems[0].problem_id).toBe(sha16('leftover|w/pages/a.md|unit-a|rev-a'));
});

test('recommend returns harmless only with evidence and uncertainty', () => {
  expect(recommend({ evidence: 'log line', uncertainty: 'may be stale' })).toBe('harmless');
  expect(recommend({ evidence: '', uncertainty: 'may be stale' })).toBe('fix');
  expect(recommend({ evidence: 'log line', uncertainty: '' })).toBe('fix');
  expect(recommend({ evidence: '  ', uncertainty: 'x' })).toBe('fix');
});

test('recordAnswer accepts, routes and refuses', () => {
  const problems = buildTriageProblems({ leftovers: LEFTOVERS, gateFindings: FINDINGS, unrunChecks: [], hardBreaks: [] }, { phase: 'build' });
  saveTriageProblems(problems);
  recordHardBreak('execution', { category: 'execution-failure', detail: 'worker crashed', phase: 'build', dispatch: 'd1' });
  const hard = readTriageProblems().find((problem) => problem.kind === 'hard-break');
  expect(hard).toBeDefined();

  const accepted = recordAnswer(problems[0].problem_id, 'good enough', 'good enough, sidebar follows', 'ivan', { phase: 'build', enteredAt: 100 });
  expect('problem_id' in accepted && (accepted as { problem_id: string }).problem_id).toBe(problems[0].problem_id);
  const record = accepted as { operator_words: string; recommendation: string; evidence_revision: string; operator: string; date: string };
  expect(record.operator_words).toBe('good enough, sidebar follows');
  expect(record.recommendation).toBe(problems[0].recommendation);
  expect(record.evidence_revision).toBe('rev-a');
  expect(record.operator).toBe('ivan');

  const routed = recordAnswer(problems[1].problem_id, 'fix', 'fix the CTA', 'ivan', { phase: 'build', enteredAt: 100 });
  expect(routed).toEqual({ routed: true, problem_id: problems[1].problem_id });

  const refused = recordAnswer(hard!.problem_id, 'good enough', 'ship it', 'ivan', { phase: 'build', enteredAt: 100 });
  expect(refused).toEqual({ refused: true, problem_id: hard!.problem_id, reason: expect.stringContaining('hard-break') });
  expect(readHookState().residue_acceptances?.[hard!.problem_id]).toBeUndefined();
});

test('per-finding gates coexist and resolve independently', () => {
  setPendingVerificationGate({ skill: 's', gateId: 'g', script: 's.sh', phase: 'build', output: 'first', finding_id: 'f1' });
  setPendingVerificationGate({ skill: 's', gateId: 'g', script: 's.sh', phase: 'build', output: 'second', finding_id: 'f2' });
  const listed = listPendingVerificationGates();
  expect(Object.keys(listed).length).toBe(2);
  expect(getPendingVerificationGate()?.output).toBe('second');
  resolveVerificationGate('g::f1');
  expect(Object.keys(listPendingVerificationGates())).toEqual(['g::f2']);
  expect(getPendingVerificationGate()?.output).toBe('second');
  resolveVerificationGate();
  expect(getPendingVerificationGate()).toBeNull();
  expect(Object.keys(listPendingVerificationGates()).length).toBe(0);
});

test('singleton-shaped calls keep old behavior', () => {
  setPendingVerificationGate({ skill: 's', gateId: 'g1', script: 's.sh', phase: 'build', output: 'first' });
  setPendingVerificationGate({ skill: 's', gateId: 'g2', script: 's.sh', phase: 'build', output: 'second' });
  expect(getPendingVerificationGate()?.gateId).toBe('g2');
  resolveVerificationGate();
  expect(getPendingVerificationGate()).toBeNull();
});

test('legacy singleton disk field migrates to the map on read', () => {
  mutateHookStateStrict((state) => {
    state.pending_verification_gate = { skill: 's', gateId: 'g', script: 's.sh', phase: 'build', output: 'old', set_at: 1 };
  });
  const gate = getPendingVerificationGate();
  expect(gate?.gateId).toBe('g');
  expect(Object.keys(listPendingVerificationGates()).length).toBe(1);
});

test('recordHardBreak is idempotent and writers record facts', () => {
  recordHardBreak('effort', { category: 'effort-veto', detail: 'pin mismatch', phase: 'build', dispatch: 'd1' });
  recordHardBreak('effort', { category: 'effort-veto', detail: 'pin mismatch', phase: 'build', dispatch: 'd1' });
  expect(Object.keys(readHookState().hard_breaks ?? {}).length).toBe(1);

  openDeclaredOutputWindow('h/h1.json', { handoff_path: 'h/h1.json', exact_paths: [], directory_roots: [] }, Date.now(), { session_id: 's1', skill: 's', log_path: 'l.md' });
  recordDispatchFailure('h/h1.json', 'boom');
  const facts = Object.values(readHookState().hard_breaks ?? {});
  expect(facts.some((fact) => fact.boundary === 'execution')).toBe(true);

  setEffortFailure('d-mismatch', { skill: 's', phase: 'build', handoff_path: null, status: 'mismatch', record_id: 'r1' });
  setEffortFailure('d-unverified', { skill: 's', phase: 'build', handoff_path: null, status: 'unverified', record_id: 'r2' });
  const after = Object.values(readHookState().hard_breaks ?? {});
  expect(after.filter((fact) => fact.boundary === 'effort').length).toBe(2);
});

test('residueDisposition tracks accepted, fix, open, void and hard-break', () => {
  const artifact = seedArtifact('.temp/residue-triage-tests/a.md', 'v1');
  const problems = buildTriageProblems(
    { leftovers: [{ location: artifact.rel, obligation: 'unit-a', effect: 'e', evidence: 'log', uncertainty: 'u', evidence_revision: artifact.revision }], gateFindings: [], unrunChecks: [], hardBreaks: [] },
    { phase: 'build' }
  );
  saveTriageProblems(problems);
  recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: 'build', enteredAt: 100 });

  const state = readHookState();
  expect(residueDisposition(state, problems[0].problem_id, { phaseEnteredAt: 100 }).status).toBe('accepted');
  expect(residueDisposition(state, problems[0].problem_id, { phaseEnteredAt: 200 }).status).toBe('void');

  fs.writeFileSync(path.join(scratch.root, artifact.rel), 'v2');
  expect(residueDisposition(readHookState(), problems[0].problem_id, { phaseEnteredAt: 100 }).status).toBe('void');

  const open = buildTriageProblems({ leftovers: [LEFTOVERS[0]], gateFindings: [], unrunChecks: [], hardBreaks: [] }, { phase: 'build' });
  saveTriageProblems(open);
  expect(residueDisposition(readHookState(), open[0].problem_id).status).toBe('open');
  recordAnswer(open[0].problem_id, 'fix', 'fix it', 'ivan', { phase: 'build', enteredAt: null });
  expect(residueDisposition(readHookState(), open[0].problem_id).status).toBe('fix');

  recordHardBreak('execution', { category: 'x', detail: 'y', phase: 'build', dispatch: null });
  const hard = readTriageProblems().find((problem) => problem.kind === 'hard-break')!;
  expect(residueDisposition(readHookState(), hard.problem_id).status).toBe('hard-break');
  expect(residueDisposition(readHookState(), 'no-such-problem').status).toBe('open');
});

test('stored manifest binding is ignored: manifest byte edits never void a stored acceptance (criterion 2)', () => {
  const unit = seedArtifact('.temp/residue-triage-tests/c2-unit.md', 'u1');
  const manifest = seedArtifact('.temp/residue-triage-tests/c2-manifest.yaml', 'units: [u]');
  const handoffAbs = path.join(scratch.root, '.temp/residue-triage-tests/c2-h.json');
  fs.writeFileSync(handoffAbs, JSON.stringify({ id: 'h1', inputs: { a: 1 } }));
  const problems = buildTriageProblems(
    { leftovers: [{ location: 'w/u.md', obligation: 'unit-u', effect: 'e', evidence: 'log', uncertainty: 'u', evidence_revision: 'opaque-c2' }], gateFindings: [], unrunChecks: [], hardBreaks: [] },
    { phase: 'build' }
  );
  const inputsSha = crypto.createHash('sha256').update(canonicalJson({ a: 1 })).digest('hex');
  problems[0].bindings = {
    artifacts: { [unit.rel]: unit.revision },
    manifest: { path: manifest.rel, sha: manifest.revision },
    attempt: { path: '.temp/residue-triage-tests/c2-h.json', id: 'h1', inputs_sha: inputsSha }
  };
  saveTriageProblems(problems);
  recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: 'build', enteredAt: null });
  // The acceptance hash covers the stored object as it is, manifest included;
  // stripping the stored field would void every existing acceptance.
  const acceptance = readHookState().residue_acceptances![problems[0].problem_id];
  expect(acceptance.bindings_sha).toBe(
    crypto.createHash('sha256').update(canonicalJson(problems[0].bindings)).digest('hex'));
  expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');

  // Manifest bytes changing (the #957 rename/edit) never voids.
  fs.writeFileSync(path.join(scratch.root, manifest.rel), 'units: [u, v]');
  expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');

  // The remaining bindings still void: the attempt handoff drifted.
  fs.writeFileSync(handoffAbs, JSON.stringify({ id: 'h1', inputs: { a: 2 } }));
  expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('void');
  fs.writeFileSync(handoffAbs, JSON.stringify({ id: 'h1', inputs: { a: 1 } }));
  expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');
});

test('bindings void on changed unit artifact and attempt inputs; manifest edits are ignored', () => {
  const unit = seedArtifact('.temp/residue-triage-tests/unit.md', 'u1');
  const manifest = seedArtifact('.temp/residue-triage-tests/manifest.yaml', 'units: [u]');
  const handoffAbs = path.join(scratch.root, '.temp/residue-triage-tests/h.json');
  fs.writeFileSync(handoffAbs, JSON.stringify({ id: 'h1', inputs: { a: 1 } }));
  const problems = buildTriageProblems(
    { leftovers: [{ location: 'w/u.md', obligation: 'unit-u', effect: 'e', evidence: 'log', uncertainty: 'u', evidence_revision: 'opaque-1' }], gateFindings: [], unrunChecks: [], hardBreaks: [] },
    { phase: 'build' }
  );
  const inputsSha = crypto.createHash('sha256').update(canonicalJson({ a: 1 })).digest('hex');
  problems[0].bindings = {
    artifacts: { [unit.rel]: unit.revision },
    manifest: { path: manifest.rel, sha: manifest.revision },
    attempt: { path: '.temp/residue-triage-tests/h.json', id: 'h1', inputs_sha: inputsSha }
  };
  saveTriageProblems(problems);
  recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: 'build', enteredAt: null });
  expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');

  fs.writeFileSync(path.join(scratch.root, unit.rel), 'u2');
  expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('void');
  fs.writeFileSync(path.join(scratch.root, unit.rel), 'u1');

  // Brief criteria 1-2: a stored manifest binding is never read for currency,
  // so editing the manifest file leaves the acceptance in place.
  fs.writeFileSync(path.join(scratch.root, manifest.rel), 'units: [u, v]');
  expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');
  fs.writeFileSync(path.join(scratch.root, manifest.rel), 'units: [u]');
  expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');

  fs.writeFileSync(handoffAbs, JSON.stringify({ id: 'h1', inputs: { a: 2 } }));
  expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('void');
  fs.writeFileSync(handoffAbs, JSON.stringify({ id: 'h2', inputs: { a: 1 } }));
  expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('void');
  fs.writeFileSync(handoffAbs, JSON.stringify({ id: 'h1', inputs: { a: 1 } }));
  expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');
});

test('bindings skip missing attempt files but void on missing artifact', () => {
  const unit = seedArtifact('.temp/residue-triage-tests/unit-gone.md', 'u1');
  const problems = buildTriageProblems(
    { leftovers: [{ location: 'w/u.md', obligation: 'unit-u', effect: 'e', evidence: 'log', uncertainty: 'u', evidence_revision: 'opaque-2' }], gateFindings: [], unrunChecks: [], hardBreaks: [] },
    { phase: 'build' }
  );
  problems[0].bindings = {
    artifacts: { [unit.rel]: unit.revision },
    attempt: { path: '.temp/residue-triage-tests/no-handoff.json', id: 'h9', inputs_sha: 'y' }
  };
  saveTriageProblems(problems);
  recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: 'build', enteredAt: null });
  expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('accepted');

  fs.rmSync(path.join(scratch.root, unit.rel));
  expect(residueDisposition(readHookState(), problems[0].problem_id).status).toBe('void');
});

test('canonicalJson is stable under key order', () => {
  expect(canonicalJson({ b: 1, a: { d: 4, c: 3 } })).toBe(canonicalJson({ a: { c: 3, d: 4 }, b: 1 }));
  expect(canonicalJson({ a: 1 })).not.toBe(canonicalJson({ a: 2 }));
});

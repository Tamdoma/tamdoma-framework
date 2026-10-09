/**
 * Residue disposition branch tests (plan D6 readers, D7).
 *
 * Skill admission, phase close and effort reconciliation read the one
 * residueDisposition function and agree per problem; close additionally
 * enforces required-gate coverage against the accepted revision.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { resetWorkspaceCache } from '../infrastructure/paths';
import {
  listPendingVerificationGates,
  mutateHookStateStrict,
  readHookState,
  recordGateRun,
  resetState,
  setEffortFailure,
  setPendingHalt,
  setPendingVerificationGate
} from '../infrastructure/hook-state';
import {
  buildTriageProblems,
  checkerProblemId,
  haltProblemId,
  readTriageProblems,
  recordAnswer,
  saveTriageProblems
} from '../infrastructure/residue-triage';
import { pendingRefusals, triageRefusals } from '../../workflow/scripts/advance-phase';
import { reconcileBlocked } from '../scripts/effort-evidence-reconcile';

const SKILL = 'test-residue-close';
const PHASE = 'build';
const ENTERED_AT = 1000;

let project: TempProjectRoot;
let previousCwd = '';

function invocation(skillName: string | null, phase: unknown) {
  return {
    tool: 'Skill',
    skillName,
    subagentType: null,
    taskPrompt: null,
    handoffPath: null,
    handoff: phase === undefined ? null : { phase },
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };
}

// eslint-disable-next-line @typescript-eslint/no-var-requires
const gateRule = require('../infrastructure/enforcement/rules/verification-gate-failure').default;
// eslint-disable-next-line @typescript-eslint/no-var-requires
const haltRule = require('../infrastructure/enforcement/rules/pending-halt').default;

function seedChecker(gateId: string, findingId: string): string {
  const problems = buildTriageProblems({
    leftovers: [],
    gateFindings: [{
      gateId, finding_id: findingId, location: `checker:${gateId}:${findingId}`,
      obligation: PHASE, effect: 'e', evidence: 'out', uncertainty: '', evidence_revision: findingId
    }],
    unrunChecks: [],
    hardBreaks: []
  }, { phase: PHASE });
  saveTriageProblems(problems);
  setPendingVerificationGate({ skill: SKILL, gateId, script: 's.sh', phase: PHASE, output: 'out', finding_id: findingId });
  return problems[0].problem_id;
}

beforeAll(() => {
  project = createTempProjectRoot('residue-branches-');
  resetWorkspaceCache();
  previousCwd = process.cwd();
  const skillDir = path.join(project.root, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    ['---', 'name: ' + SKILL, 'version: "1.0.0"', 'description: "Fixture skill for disposition branches"', 'argument-kind: handoff', 'output-type: log', '---', '', '# ' + SKILL, ''].join('\n')
  );
  fs.writeFileSync(
    path.join(skillDir, 'verification-gates.json'),
    JSON.stringify({
      $schema: 'verification-gates-v1',
      skill: SKILL,
      gates: [
        { id: 'g-run', type: 'script', script: 'scripts/g.ts', blocking: true, phases: ['*'] },
        { id: 'g-other', type: 'script', script: 'scripts/g.ts', blocking: true, phases: ['other-phase'] },
        { id: 'g-routed', type: 'script', script: 'scripts/g.ts', blocking: true, routes: ['build'] }
      ]
    }, null, 2)
  );
  const distTarget = path.join(project.root, '.claude', 'skills', 'dev-build-astro', 'scripts', 'lib', 'dist-dir.js');
  fs.mkdirSync(path.dirname(distTarget), { recursive: true });
  fs.copyFileSync(
    path.join(previousCwd, '.claude', 'skills', 'dev-build-astro', 'scripts', 'lib', 'dist-dir.js'),
    distTarget
  );
  process.chdir(project.root);
});

afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

beforeEach(() => {
  resetHookState();
  resetState();
});

describe('admission branch', () => {
  test('accepted finding admits; second finding from the same gate still blocks', () => {
    const first = seedChecker('g1', 'f1');
    seedChecker('g1', 'f2');
    recordAnswer(first, 'good enough', 'ok', 'ivan', { phase: PHASE, enteredAt: ENTERED_AT });

    const other = gateRule.run(invocation('other-skill', PHASE), { phase: 'pre' });
    expect(other.blocks.length).toBe(1);
    expect(other.blocks[0].message).toContain('g1');
    expect(other.blocks[0].message).not.toContain('f1');

    const rerun = gateRule.run(invocation(SKILL, PHASE), { phase: 'pre' });
    expect(rerun.blocks.length).toBe(0);
  });

  test('halt without acceptance blocks; accepted halt defers', () => {
    setPendingHalt({ skill: SKILL, missingInputs: ['token'], reason: 'need token' });
    const blocked = haltRule.run(invocation('any-skill', PHASE), { phase: 'pre' });
    expect(blocked.blocks.length).toBe(1);
    expect(blocked.blocks[0].message).toContain('disposition: open');

    mutateHookStateStrict((state) => {
      const id = haltProblemId(SKILL);
      state.triage_problems = {
        [id]: {
          problem_id: id, kind: 'leftover', location: 'halt', obligation: SKILL, phase: PHASE,
          effect: 'e', recommendation: 'fix', evidence: 'ev', uncertainty: '', evidence_revision: 'r',
          scope: { obligations: [SKILL], artifact_revision: 'r' }, acceptable: true,
          answer: 'good enough', answered_by: 'ivan', date: new Date().toISOString()
        }
      };
      state.residue_acceptances = {
        [id]: {
          problem_id: id, operator_words: 'ok', recommendation: 'fix', evidence_revision: 'r',
          operator: 'ivan', date: new Date().toISOString(), phase: PHASE, entered_at: ENTERED_AT
        }
      };
    });
    const allowed = haltRule.run(invocation('any-skill', PHASE), { phase: 'pre' });
    expect(allowed.blocks.length).toBe(0);
  });
});

function closeRefusals(enteredAt: number, records: Array<{ key: string; record: Record<string, unknown>; handoff: Record<string, unknown> }> = []): string[] {
  const state = readHookState();
  return [
    ...pendingRefusals(state, PHASE, { enteredAt }),
    ...triageRefusals(state, PHASE, { enteredAt, skill: SKILL }, records as never)
  ];
}

describe('close branch', () => {
  test('open problem refuses; accepted admits; fix and void refuse', () => {
    const open = seedChecker('g1', 'f1');
    expect(pendingRefusals(readHookState(), PHASE, { enteredAt: ENTERED_AT }).join(';')).toContain('f1');

    recordAnswer(open, 'good enough', 'ok', 'ivan', { phase: PHASE, enteredAt: ENTERED_AT });
    expect(pendingRefusals(readHookState(), PHASE, { enteredAt: ENTERED_AT }).filter((r) => r.includes('g1'))).toEqual([]);

    const fix = seedChecker('g2', 'f1');
    recordAnswer(fix, 'fix', 'fix it', 'ivan', { phase: PHASE, enteredAt: ENTERED_AT });
    expect(pendingRefusals(readHookState(), PHASE, { enteredAt: ENTERED_AT }).join(';')).toContain('fix');

    expect(pendingRefusals(readHookState(), PHASE, { enteredAt: ENTERED_AT + 500 }).join(';')).toContain('void');
  });

  test('required gate without a run record refuses naming the gate', () => {
    const refusals = closeRefusals(ENTERED_AT);
    expect(refusals.join(';')).toContain('g-run');
    expect(refusals.join(';')).not.toContain('g-other');
    expect(refusals.join(';')).not.toContain('g-routed');

    recordGateRun(SKILL, 'g-run', PHASE, ENTERED_AT - 10);
    expect(closeRefusals(ENTERED_AT).join(';')).toContain('g-run');

    recordGateRun(SKILL, 'g-run', PHASE, ENTERED_AT + 10);
    expect(closeRefusals(ENTERED_AT)).toEqual([]);
  });

  test('gate run against a rebuilt or edited build does not cover the close', () => {
    const projDir = path.join(project.root, 'site-cover');
    const distDir = path.join(projDir, 'dist');
    fs.mkdirSync(distDir, { recursive: true });
    const indexAbs = path.join(distDir, 'index.html');
    fs.writeFileSync(indexAbs, '<html>v1</html>');
    const publish = (buildId: string): void => {
      fs.writeFileSync(path.join(projDir, '.build-published.json'), JSON.stringify({
        site: 'https://example.com', base: '/', built_root: distDir, build_id: buildId,
        built_at: new Date().toISOString(), routes: ['/']
      }));
    };
    publish('build-1');
    const { treeHashSync: coverHash } = require('../../skills/_shared/libraries/tree-hash') as { treeHashSync: (root: string, exclusions: string[]) => string };
    const record = JSON.parse(fs.readFileSync(path.join(projDir, '.build-published.json'), 'utf8')) as { build_id: string; built_at: string };
    recordGateRun(SKILL, 'g-run', PHASE, ENTERED_AT + 10, {}, {
      project_path: projDir, root: distDir, tree_sha: coverHash(distDir, []), build_id: record.build_id, built_at: record.built_at
    });
    expect(closeRefusals(ENTERED_AT)).toEqual([]);
    fs.writeFileSync(indexAbs, '<html>v2</html>');
    expect(closeRefusals(ENTERED_AT).join(';')).toContain('g-run');
    fs.writeFileSync(indexAbs, '<html>v1</html>');
    publish('build-2');
    expect(closeRefusals(ENTERED_AT).join(';')).toContain('g-run');
  });

  test('gate run against changed bytes does not cover the close', () => {
    const rel = 'triage-cover/unit.txt';
    const abs = path.join(project.root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, 'v1');
    const sha = require('node:crypto').createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
    recordGateRun(SKILL, 'g-run', PHASE, ENTERED_AT + 10, { [rel]: sha });
    expect(closeRefusals(ENTERED_AT)).toEqual([]);
    fs.writeFileSync(abs, 'v2');
    expect(closeRefusals(ENTERED_AT).join(';')).toContain('g-run');
  });

  test('effort break refuses while live; execution break skips once superseded', () => {
    setEffortFailure('d1', { skill: SKILL, phase: PHASE, handoff_path: null, status: 'mismatch', record_id: 'r1' });
    recordGateRun(SKILL, 'g-run', PHASE, ENTERED_AT + 10);
    expect(closeRefusals(ENTERED_AT).join(';')).toContain('hard-break');

    mutateHookStateStrict((state) => {
      state.skill_dispatches = {
        'h/d1.json': {
          session_id: 's', skill: SKILL, handoff_path: 'h/d1.json', log_path: 'l.md',
          window_key: 'h/d1.json', opened_at: 1, failure_evidence: 'boom'
        }
      };
      const key = 'exec-fact-1';
      state.hard_breaks = {
        [key]: { boundary: 'execution', category: 'execution-failure', detail: 'boom', phase: PHASE, dispatch: 'h/d1.json', recorded_at: 1 }
      };
      const id = 'exec-problem-1';
      state.triage_problems = {
        ...state.triage_problems,
        [id]: {
          problem_id: id, kind: 'hard-break', location: 'hard-break:execution:build', obligation: 'execution-failure', phase: PHASE,
          effect: 'e', recommendation: 'fix', evidence: 'boom', uncertainty: 'none', evidence_revision: key,
          scope: { obligations: ['execution-failure'], artifact_revision: key }, acceptable: false
        }
      };
    });
    expect(closeRefusals(ENTERED_AT).join(';')).toContain('exec-problem-1');

    // Rerun overwrote the window without failure: the break is superseded.
    mutateHookStateStrict((state) => {
      delete state.skill_dispatches!['h/d1.json'].failure_evidence;
    });
    expect(closeRefusals(ENTERED_AT).join(';')).not.toContain('exec-problem-1');
  });

  test('failed window supersedes its break once its units prove complete', () => {
    // Taken Q1-1a: supersession is per-unit proof from the shared evaluator,
    // not a later clean record. A clean record without proof leaves the
    // break live; proof through the real evaluator clears it.
    const { evaluateAttempt } = require('../../skills/_shared/scripts/unit-outcomes');
    const specRoot = path.join(project.root, '.spec');
    const manifestDir = path.join(specRoot, 'testing', 'manifests');
    fs.mkdirSync(manifestDir, { recursive: true });
    const manifestRef = '/.spec/testing/manifests/m-sup.json';
    fs.writeFileSync(path.join(manifestDir, 'm-sup.json'), JSON.stringify({ units: [{ unit_id: 'u1', path: 'u1.txt' }] }, null, 2));
    fs.writeFileSync(path.join(manifestDir, 'u1.txt'), 'u1 bytes\n');
    const handoffRef = '/.spec/testing/handoffs/h-sup-new.json';
    fs.mkdirSync(path.join(specRoot, 'testing', 'handoffs'), { recursive: true });
    fs.writeFileSync(path.join(specRoot, 'testing', 'handoffs', 'h-sup-new.json'), JSON.stringify({
      $schema: 'handoff-v1', id: 'h-sup-new', mode: 'blueprint', skill: SKILL,
      blueprint: 'residue', phase: PHASE, inputs: { manifest_path: manifestRef },
      outputs: { log_path: '/.spec/testing/logs/h-sup-new.md' },
      work: { items: [{ unit_id: 'u1' }] }
    }, null, 2));
    recordGateRun(SKILL, 'g-run', PHASE, ENTERED_AT + 10);
    mutateHookStateStrict((state) => {
      state.skill_dispatches = {
        'h/old.json': {
          session_id: 's', skill: SKILL, handoff_path: 'h/old.json', log_path: 'l.md',
          window_key: 'h/old.json', opened_at: 1, completed_at: 2, failure_evidence: 'boom'
        }
      };
      const key = 'exec-fact-2';
      state.hard_breaks = {
        [key]: { boundary: 'execution', category: 'execution-failure', detail: 'boom', phase: PHASE, dispatch: 'h/old.json', recorded_at: 1 }
      };
      state.triage_problems = {
        'exec-problem-2': {
          problem_id: 'exec-problem-2', kind: 'hard-break', location: 'hard-break:execution:build', obligation: 'execution-failure', phase: PHASE,
          effect: 'e', recommendation: 'fix', evidence: 'boom', uncertainty: 'none', evidence_revision: key,
          scope: { obligations: ['execution-failure'], artifact_revision: key }, acceptable: false
        }
      };
    });
    expect(closeRefusals(ENTERED_AT).join(';')).toContain('exec-problem-2');
    const records = [
      { key: 'h/old.json', record: { failure_evidence: 'boom', opened_at: 1, completed_at: 2 }, handoff: { inputs: { manifest_path: manifestRef }, work: { items: [{ unit_id: 'u1' }] } } },
      { key: 'h/new.json', record: { opened_at: 5, completed_at: 6 }, handoff: { id: 'h-sup-new', inputs: { manifest_path: manifestRef }, work: { items: [{ unit_id: 'u1' }] } } }
    ];
    expect(closeRefusals(ENTERED_AT, records).join(';')).toContain('exec-problem-2');
    fs.mkdirSync(path.join(specRoot, 'testing', 'logs'), { recursive: true });
    fs.writeFileSync(path.join(specRoot, 'testing', 'logs', 'h-sup-new.md'), [
      '---', 'skill: ' + SKILL, 'result: DONE', 'coverage: complete', 'units:',
      '  - unit_id: u1', '    result: done', '    outputs: []', '    findings: []', '---', '', '# log', ''
    ].join('\n'));
    evaluateAttempt(handoffRef, '/.spec/testing/logs/h-sup-new.md');
    expect(closeRefusals(ENTERED_AT, records).join(';')).not.toContain('exec-problem-2');
  });

  test('leftover refuses while its log window failed; skips once clean', () => {
    recordGateRun(SKILL, 'g-run', PHASE, ENTERED_AT + 10);
    const problems = buildTriageProblems({
      leftovers: [{ location: 'logs/l.md', obligation: 'u1', effect: 'e', evidence: 'ev', uncertainty: '', evidence_revision: 'r1' }],
      gateFindings: [], unrunChecks: [], hardBreaks: []
    }, { phase: PHASE });
    saveTriageProblems(problems);
    mutateHookStateStrict((state) => {
      state.skill_dispatches = {
        'h/l.json': {
          session_id: 's', skill: SKILL, handoff_path: 'h/l.json', log_path: 'logs/l.md',
          window_key: 'h/l.json', opened_at: 1, failure_evidence: 'residue coverage'
        }
      };
    });
    expect(closeRefusals(ENTERED_AT).join(';')).toContain(problems[0].problem_id);
    mutateHookStateStrict((state) => {
      delete state.skill_dispatches!['h/l.json'].failure_evidence;
    });
    expect(closeRefusals(ENTERED_AT).join(';')).not.toContain(problems[0].problem_id);
  });
});

describe('reconcile branch', () => {
  test('mismatch effort problem blocks; no failure proceeds', () => {
    expect(reconcileBlocked(readHookState(), 'd9', null, { skill: SKILL, phase: PHASE })).toBeNull();
    setEffortFailure('d9', { skill: SKILL, phase: PHASE, handoff_path: null, status: 'mismatch', record_id: 'r9' });
    expect(reconcileBlocked(readHookState(), 'd9', null, { skill: SKILL, phase: PHASE })).toContain('hard-break');
  });

  test('log problems block until accepted', () => {
    const problems = buildTriageProblems({
      leftovers: [{ location: 'logs/r.md', obligation: 'u1', effect: 'e', evidence: 'ev', uncertainty: '', evidence_revision: 'r1' }],
      gateFindings: [], unrunChecks: [], hardBreaks: []
    }, { phase: PHASE });
    saveTriageProblems(problems);
    expect(reconcileBlocked(readHookState(), 'd-log', 'logs/r.md', { skill: SKILL, phase: PHASE })).toContain('open');
    recordAnswer(problems[0].problem_id, 'good enough', 'ok', 'ivan', { phase: PHASE, enteredAt: null });
    expect(reconcileBlocked(readHookState(), 'd-log', 'logs/r.md', { skill: SKILL, phase: PHASE })).toBeNull();
  });
});

describe('same verdict', () => {
  test('admission and close agree on accepted, fix and open', () => {
    const accepted = seedChecker('ga', 'f1');
    const fix = seedChecker('gb', 'f1');
    const open = seedChecker('gc', 'f1');
    recordAnswer(accepted, 'good enough', 'ok', 'ivan', { phase: PHASE, enteredAt: ENTERED_AT });
    recordAnswer(fix, 'fix', 'fix', 'ivan', { phase: PHASE, enteredAt: ENTERED_AT });
    recordGateRun(SKILL, 'g-run', PHASE, ENTERED_AT + 10);

    // Admission sees only non-accepted findings.
    const verdict = gateRule.run(invocation('other-skill', PHASE), { phase: 'pre' });
    expect(verdict.blocks.length).toBe(1);
    expect(verdict.blocks[0].message).toContain('gb');
    expect(verdict.blocks[0].message).toContain('gc');
    expect(verdict.blocks[0].message).not.toContain('"ga"');

    // Close refuses the same two problems.
    const refusals = closeRefusals(ENTERED_AT).join(';');
    expect(refusals).toContain('gb');
    expect(refusals).toContain('gc');
    expect(refusals).not.toContain(checkerProblemId('ga', 'f1', PHASE));
    expect(readTriageProblems().length).toBe(3);
    expect(Object.keys(listPendingVerificationGates()).length).toBe(3);
  });

  test('acceptance writes no retirement record', () => {
    const id = seedChecker('gr', 'f1');
    const before = new Set(Object.keys(readHookState()));
    recordAnswer(id, 'good enough', 'ok', 'ivan', { phase: PHASE, enteredAt: ENTERED_AT });
    const after = Object.keys(readHookState()).filter((key) => !before.has(key));
    expect(after.every((key) => !key.toLowerCase().includes('retir'))).toBe(true);
    expect(JSON.stringify(readHookState())).not.toContain('retir');
  });
});

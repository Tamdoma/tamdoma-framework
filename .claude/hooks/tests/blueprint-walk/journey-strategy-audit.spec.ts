// journey-strategy-audit row of the blueprint-essentials walk (leaf
// blueprint-walk-rows).
//
// The run tree is the real recorded producer output: the promoted reference
// run at .claude/workspaces/strategy/reference-packs/journey-strategy-audit,
// written by the actual audit producers for the synthetic client, symlinked
// so the leaf ships no duplicate bytes. It carries every R0-R7 part, the
// report, the verification verdicts and the operator approval evidence the
// promote contract reads.

import { afterAll, beforeAll, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  prepareWalkRoot,
  finishWalkRoot,
  runWalkRow,
  type WalkRowDef,
  type WalkRoot
} from './driver';

// Per-row stub state: script-execution's stub blepsis writes one shared
// tmp file by default, and parallel lane rows race it; isolate per spec.
process.env.SCRIPT_EXECUTION_STUB_STATE = process.env.SCRIPT_EXECUTION_STUB_STATE ?? '/tmp/bwstub-journey-strategy-audit.json';


const CLIENT_SLUG = 'reference-7r-audit';
const RUN_REL = '.spec/workspaces/strategy/deliverables/audit/journey-strategy/' + CLIENT_SLUG + '/';

// Every audit producer scope binds its matching scope enum plus the run
// identity; reach, report and promote additionally carry the paths their
// contract consumes from the recorded run.
const auditScopes = [
  'intake', 'harvest', 'recon', 'sweep', 'keywords', 'substrate',
  'diffusion-curve', 'reach', 'relevance', 'relatability', 'manifesto',
  'identity', 'nurture', 'crm', 'reliance', 'reality-pr', 'reality-audit',
  'report', 'promote'
];

const row: WalkRowDef = {
  workspace: 'strategy',
  blueprint: 'journey-strategy-audit',
  bindings: {
    client_slug: CLIENT_SLUG
  },
  inputs: {
    ...Object.fromEntries(
      auditScopes.flatMap((scope) => [
        ['test-audit-journey-strategy:' + scope + ':scope', scope],
        ['test-audit-journey-strategy:' + scope + ':client_slug', CLIENT_SLUG],
        ['test-audit-journey-strategy:' + scope + ':run_path', { fixtureDir: 'run', as: '/' + RUN_REL.slice(0, -1) }]
      ])
    ),
    'test-audit-journey-strategy:intake:client_brief_path': '/' + RUN_REL + 'client-brief.md',
    // The report handoff declares report_path; the promote handoff consumes
    // that declaration plus the operator approval evidence.
    'test-audit-journey-strategy:report:report_path': '/' + RUN_REL + 'report.md',
    'test-audit-journey-strategy:promote:report_path': '/' + RUN_REL + 'report.md',
    'test-audit-journey-strategy:promote:approval_path': '/' + RUN_REL + 'approvals/report-review.md',
    // The verification dispatches carry the handoffs they verify.
    'test-verify:substrate-coverage:phase_handoff_path': '/.spec/orchestrator/handoffs/walk-journey-strategy-audit-r0-substrate-verify.json',
    'test-verify:substrate-coverage:previous_phase_handoff_path': '/.spec/orchestrator/handoffs/walk-journey-strategy-audit-r0-substrate.json',
    'test-verify:report-coverage:phase_handoff_path': '/.spec/orchestrator/handoffs/walk-journey-strategy-audit-report-verify.json',
    'test-verify:report-coverage:previous_phase_handoff_path': '/.spec/orchestrator/handoffs/walk-journey-strategy-audit-report-build.json'
  },
};

let walk: WalkRoot;
let previousCwd: string;

beforeAll((): void => {
  previousCwd = process.cwd();
  walk = prepareWalkRoot();
});

afterAll((): void => {
  finishWalkRoot(walk, previousCwd);
});

test('journey-strategy-audit chain reaches completion through the real machinery', (): void => {
  const { records, finalState, rejectedInputs } = runWalkRow(row);
  expect(rejectedInputs).toHaveLength(1);
  expect(rejectedInputs[0].schemaValid).toBe(false);
  expect(rejectedInputs[0].completionOutcome).toBeNull();
  for (const record of records) {
    if (record.kind === 'skill') {
      expect(record.outputRefusal?.completionCode).toBe('NO_LOG');
      expect(record.outputRefusal?.advanceStatus).toBe('refused');
    }
    console.log('[' + record.phase + ']', JSON.stringify({
      kind: record.kind,
      schemaValid: record.schemaValid,
      completion: record.completionOutcome,
      advancedTo: record.advancedTo,
      notes: record.notes,
      errors: record.schemaErrors
    }));
    expect(record.schemaErrors, record.phase + ' schema errors').toEqual([]);
    if (record.kind === 'skill') {
      expect(record.resolvedSkill, record.phase + ' skill resolves').toBe(true);
      expect(record.schemaValid, record.phase + ' schema valid').toBe(true);
      expect(record.completionOutcome, record.phase + ' completion').toBe('passed');
    }
  }
  expect(finalState.phase).toBe('completed');

  // Essentials: the checkpoint gates stop the chain before the operator —
  // substrate coverage, diffusion curve, reach, identity and reality audit
  // all wait for approval, and the reach evidence that feeds the verified
  // report is the recorded reach.md the approval precedes.
  for (const phaseName of ['r0-substrate-verify', 'r0-diffusion-curve', 'r1-reach', 'r4-resonance-identity', 'r7-reality-audit']) {
    const record = records.find((r) => r.phase === phaseName);
    expect(record?.notes.some((note) => note.includes('checkpoint approval: resolved')), phaseName + ' approval resolution').toBe(true);
  }
  // The infrastructure promotion moves the approved run to the shared
  // root, so the recorded evidence lands there: the reach feed, the
  // substrate coverage verdict and the verified report travel together.
  const promotedRun = path.join(process.cwd(), '.spec/shared/deliverables/audit/journey-strategy', CLIENT_SLUG);
  expect(fs.existsSync(path.join(promotedRun, 'reach.md'))).toBe(true);
  expect(fs.existsSync(path.join(promotedRun, 'verification/substrate-coverage.md'))).toBe(true);

  // The report review is the manual approval boundary: advance refuses
  // naming the checkpoint rule, and the promotion dispatch follows it in
  // the blueprint order — only reviewed output promotes.
  const reviewRecord = records.find((r) => r.phase === 'report-review');
  expect(reviewRecord?.notes.some((note) => note === 'advance refused naming checkpoint rule')).toBe(true);
  const promoteRecord = records.find((r) => r.phase === 'promote');
  expect(promoteRecord?.completionOutcome).toBe('passed');
  expect(records.indexOf(promoteRecord!)).toBeGreaterThan(records.indexOf(reviewRecord!));

  // The promote handoff binds the approval evidence and the report path the
  // report-build handoff declared, exactly the way finalize/promote-deliverable
  // requires before it declares shared ownership.
  const promoteHandoff = JSON.parse(fs.readFileSync(
    path.join(process.cwd(), '.spec/orchestrator/handoffs/walk-journey-strategy-audit-promote.json'), 'utf8')
  ) as { inputs: Record<string, string> };
  expect(promoteHandoff.inputs.approval_path).toBe('/' + RUN_REL + 'approvals/report-review.md');
  expect(promoteHandoff.inputs.report_path).toBe('/' + RUN_REL + 'report.md');

  // Only reviewed output reaches the shared root: the promoted deliverable
  // tree is the approved run, with the infrastructure's promotion record.
  const sharedRoot = path.join(process.cwd(), '.spec/shared/deliverables/audit/journey-strategy');
  expect(fs.existsSync(path.join(sharedRoot, 'promotion.yaml'))).toBe(true);
  const sharedReport = path.join(sharedRoot, CLIENT_SLUG, 'report.md');
  expect(fs.existsSync(sharedReport)).toBe(true);
  expect(fs.readFileSync(sharedReport, 'utf8')).toContain('ForYou Fieldworks');
});

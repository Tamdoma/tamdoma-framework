#!/usr/bin/env bun

import type { RunStatusVerdict } from '../../lifecycle';
import {
  classifyPostcondition,
  decidePostDispatch,
  parseHoldPlanEvidence,
  proposalBasisIsCurrent
} from '../merge-policy';
import { assert, baseEvidence, fixtureSeries, fixtureStandalone } from '../repository-effects';

function runSuccessfulCleanupSelfTests(): void {
  const alpha = fixtureStandalone('alpha', 1_000);
  const retained = fixtureSeries('suite', 'leaf', 0, 1_000).target;
  assert(
    classifyPostcondition(
      alpha.target,
      baseEvidence({ worktreePresent: false, branch: 'merged', issueRootPresent: false })
    ).shape === 'standalone',
    'expected standalone success'
  );
  assert(
    classifyPostcondition(retained, baseEvidence({ worktreePresent: false, branch: 'absent' })).shape ===
      'series-retained',
    'expected retained-series success'
  );
  assert(
    classifyPostcondition(
      retained,
      baseEvidence({
        worktreePresent: false,
        branch: 'merged',
        seriesRootPresent: false,
        leafArtifactPresent: false,
        seriesRowCount: 0
      })
    ).shape === 'series-retired',
    'expected retired-series success'
  );
}

function runHoldClassificationSelfTests(): void {
  const retained = fixtureSeries('suite', 'leaf', 0, 1_000).target;
  const hold = classifyPostcondition(
    retained,
    baseEvidence({
      mergeHeadPresent: true,
      runStatus: { kind: 'current', nextStep: 'merge.shared-logic-hold' },
      planHasBlockedStatus: true,
      planHasBlockedBy: true,
      planHasUnblocksWhen: true,
      planHasWrittenProposal: true
    })
  );
  assert(hold.outcome === 'hold', 'expected composite SHARED-LOGIC hold');
  assert(
    classifyPostcondition(retained, baseEvidence({ mergeHeadPresent: true })).outcome === 'unproven',
    'expected MERGE_HEAD alone to be unproven'
  );
  assert(
    classifyPostcondition(retained, baseEvidence({ mergeHeadPresent: true, runStatus: { kind: 'absent' } })).outcome ===
      'unproven',
    'expected absent run-status evidence to remain unproven'
  );
}

function nonCurrentEvidence(
  verdict: Exclude<RunStatusVerdict, { verdict: 'current' }>
): ReturnType<typeof baseEvidence> {
  return baseEvidence({ mergeHeadPresent: true, runStatus: { kind: 'non-current', verdict } });
}

function runNonCurrentStatusSelfTests(): void {
  const retained = fixtureSeries('suite', 'leaf', 0, 1_000).target;
  const diagnosticBase = {
    runStatusFilePath: 'issues/open/suite/leaf/run-status.yaml',
    stateFilePath: 'issues/open/suite/state.yaml',
    phase: 'D-merge' as const
  };
  const legacy: Exclude<RunStatusVerdict, { verdict: 'current' }> = {
    verdict: 'legacy',
    drivable: false,
    remedy: { action: 'status-migrate' },
    diagnostic: { ...diagnosticBase, format: 'legacy' },
    status: { next_step: 'merge.shared-logic-hold' }
  };
  const future: Exclude<RunStatusVerdict, { verdict: 'current' }> = {
    verdict: 'unsupported-future',
    drivable: false,
    remedy: { action: 'restart-or-redeploy-stale-reader' },
    diagnostic: {
      ...diagnosticBase,
      field: 'issues/open/suite/leaf/run-status.yaml.protocol',
      observedProtocol: 'completion-records/v2'
    },
    status: { protocol: 'completion-records/v2', content: { protocol: 'completion-records/v2' } }
  };
  const malformed: Exclude<RunStatusVerdict, { verdict: 'current' }> = {
    verdict: 'malformed',
    drivable: false,
    remedy: { action: 'halt-and-escalate' },
    diagnostic: {
      ...diagnosticBase,
      field: 'issues/open/suite/leaf/run-status.yaml.records',
      message: 'Expected records'
    }
  };
  for (const [label, verdict] of [
    ['legacy', legacy],
    ['future', future],
    ['malformed', malformed]
  ] as const) {
    assert(
      classifyPostcondition(retained, nonCurrentEvidence(verdict)).outcome === 'unproven',
      `expected ${label} run-status evidence to remain unproven`
    );
  }
}

function runPartialCleanupSelfTests(): void {
  const alpha = fixtureStandalone('alpha', 1_000);
  const retained = fixtureSeries('suite', 'leaf', 0, 1_000).target;
  assert(
    classifyPostcondition(
      alpha.target,
      baseEvidence({ worktreePresent: false, branch: 'merged', issueRootPresent: true })
    ).outcome === 'unproven',
    'expected partial standalone cleanup to remain unproven'
  );
  assert(
    classifyPostcondition(
      retained,
      baseEvidence({
        worktreePresent: false,
        branch: 'merged',
        seriesRootPresent: true,
        leafArtifactPresent: false,
        seriesRowCount: 1
      })
    ).outcome === 'unproven',
    'expected partial retained-series cleanup to remain unproven'
  );
}

function runProposalBasisSelfTests(): void {
  const validBasisPlan = `Status: Blocked\nBlocked by: SHARED-LOGIC conflict in x\nUnblocks when: operator accepts\nProposal basis main: ${'a'.repeat(40)}\n## SHARED-LOGIC Proposal\nBase behavior. Ours behavior. Theirs behavior. Recommended proposal.`;
  assert(parseHoldPlanEvidence(validBasisPlan).planHasWrittenProposal, 'expected written hold proposal parsing');
  assert(
    parseHoldPlanEvidence(validBasisPlan).proposalBasis.kind === 'valid',
    'expected exact one basis marker parsing'
  );
  assert(
    parseHoldPlanEvidence(validBasisPlan.replace(`Proposal basis main: ${'a'.repeat(40)}\n`, '')).proposalBasis.kind ===
      'invalid',
    'expected missing basis marker to be invalid'
  );
  assert(
    parseHoldPlanEvidence(`${validBasisPlan}\nProposal basis main: ${'b'.repeat(40)}`).proposalBasis.kind === 'invalid',
    'expected duplicate basis marker to be invalid'
  );
  assert(
    parseHoldPlanEvidence(validBasisPlan.replace('a'.repeat(40), 'not-a-sha')).proposalBasis.kind === 'invalid',
    'expected malformed basis marker to be invalid'
  );
  assert(
    proposalBasisIsCurrent({ kind: 'valid', main: 'a'.repeat(40) }, 'a'.repeat(40)) &&
      !proposalBasisIsCurrent({ kind: 'valid', main: 'a'.repeat(40) }, 'b'.repeat(40)),
    'expected current and stale basis comparison'
  );
}

function runPostDispatchBasisSelfTest(): void {
  const retained = fixtureSeries('suite', 'leaf', 0, 1_000).target;
  const validHold = classifyPostcondition(
    retained,
    baseEvidence({
      mergeHeadPresent: true,
      runStatus: { kind: 'current', nextStep: 'merge.shared-logic-hold' },
      planHasBlockedStatus: true,
      planHasBlockedBy: true,
      planHasUnblocksWhen: true,
      planHasWrittenProposal: true
    })
  );
  assert(
    decidePostDispatch(validHold, 'b'.repeat(40)).action === 'failed' &&
      decidePostDispatch(validHold, 'a'.repeat(40)).action === 'held',
    'expected stale hold basis to avoid verified hold cleanup'
  );
}

export function runPostconditionSelfTests(): void {
  runSuccessfulCleanupSelfTests();
  runHoldClassificationSelfTests();
  runNonCurrentStatusSelfTests();
  runPartialCleanupSelfTests();
  runProposalBasisSelfTests();
  runPostDispatchBasisSelfTest();
}

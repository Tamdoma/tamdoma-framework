#!/usr/bin/env bun

import { decideMergeEligibility, mergeQueueSignature } from '../merge-drain-model';
import type { MergeEligibilityRunStatus } from '../merge-drain-model';
import { assert } from '../repository-effects';

type CurrentEligibilityRunStatus = Extract<MergeEligibilityRunStatus, { kind: 'current' }>;

function currentRunStatus(
  nextStep: CurrentEligibilityRunStatus['nextStep'],
  mergeVerdicts: CurrentEligibilityRunStatus['mergeVerdicts']
): MergeEligibilityRunStatus {
  return { kind: 'current', nextStep, mergeVerdicts };
}

function ineligibleReason(
  evidence: Parameters<typeof decideMergeEligibility>[0]
): Exclude<ReturnType<typeof decideMergeEligibility>, { eligible: true }>['reason'] {
  const decision = decideMergeEligibility(evidence);
  assert(!decision.eligible, 'expected ineligible merge decision');
  return decision.reason;
}

export function runEligibilitySelfTests(): void {
  const eligibleDecision = decideMergeEligibility({
    phase: 'D-merge',
    runStatus: { kind: 'current', nextStep: 'merge.execute', mergeVerdicts: { a: 'merge-ready', b: 'merge-ready' } },
    worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
  });

  assert(eligibleDecision.eligible, 'expected dual merge-ready D-merge worktree to be eligible');

  const parkedDecision = decideMergeEligibility({
    phase: 'D-merge',
    runStatus: { kind: 'current', nextStep: 'merge.park', mergeVerdicts: { a: 'merge-ready', b: 'merge-ready' } },
    worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
  });

  assert(parkedDecision.eligible, 'expected a parked dual merge-ready D-merge worktree to be queue-eligible');

  assert(
    ineligibleReason({
      phase: 'D-merge',
      runStatus: currentRunStatus('operator.answers.wait', { a: 'merge-ready', b: 'merge-ready' }),
      worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
    }) === 'next-step',
    'expected a non-park non-execute next step to be ineligible'
  );

  assert(
    ineligibleReason({
      phase: 'C-ready',
      runStatus: { kind: 'current', nextStep: 'merge.execute', mergeVerdicts: { a: 'merge-ready', b: 'merge-ready' } },
      worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
    }) === 'phase',
    'expected exact D-merge requirement'
  );

  assert(
    ineligibleReason({
      phase: 'D-merge',
      runStatus: currentRunStatus('merge.shared-logic-hold', { a: 'merge-ready', b: 'merge-ready' }),
      worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
    }) === 'hold',
    'expected hold to exclude release eligibility'
  );

  assert(
    ineligibleReason({
      phase: 'D-merge',
      runStatus: currentRunStatus('merge.execute', { a: 'merge-ready', b: 'not-yet-merge-ready' }),
      worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
    }) === 'merge-verdicts',
    'expected both merge verdicts to be merge-ready'
  );

  assert(
    ineligibleReason({
      phase: 'D-merge',
      runStatus: { kind: 'absent' },
      worktree: { name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }
    }) === 'merge-verdicts',
    'expected absent run-status evidence to be ineligible'
  );

  assert(
    ineligibleReason({
      phase: 'D-merge',
      runStatus: { kind: 'current', nextStep: 'merge.execute', mergeVerdicts: { a: 'merge-ready', b: 'merge-ready' } },
      worktree: null
    }) === 'worktree',
    'expected live worktree requirement'
  );

  const queueSummary = {
    eligibleIdentities: ['issue:alpha', 'series:suite:leaf'],
    eligibleCount: 2,
    signature: mergeQueueSignature(['issue:alpha', 'series:suite:leaf'])
  };

  assert(
    queueSummary.signature === mergeQueueSignature(['issue:alpha', 'series:suite:leaf']),
    'expected deterministic merge queue signature'
  );
}

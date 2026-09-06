#!/usr/bin/env bun

import type { RunStatusBlockedLedger } from '../../lifecycle-model';
import { assert, createIssueState } from '../../repository-discovery';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { writeRunStatusNextStep } from '../../run-status-transitions';
import { openRunStatusBlock } from '../../run-status-blocks';
import { resolveRunStatusBlock } from '../../lifecycle-repository';
import type { FixtureRepo, FixtureRepoFactory } from '../../self-test-support';
import { assertThrowsContaining } from '../../self-test-support';
import { advanceIssueToReady } from '../../run-status-self-test-support';

const SLUG = 'block-settled-condition';

const DUPLICATE_SLUG_CLAUSE = 'The canonical issue root must be reconciled before a merge verdict';

function openBlock(fixture: FixtureRepo, params: Record<string, unknown>): RunStatusBlockedLedger {
  const read = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: SLUG },
      params: JSON.stringify(params)
    })
  );
  const ledger = runStatusBlockedLedger(read.status);
  if (ledger === undefined) throw new Error('expected a blocked ledger after open-block');
  return ledger;
}

function lastOpenedBlockId(ledger: RunStatusBlockedLedger, clause: string): string {
  const opened = ledger.events.filter((event) => event.event === 'opened' && event.blocking_clause === clause);
  const last = opened[opened.length - 1];
  if (last === undefined || last.event !== 'opened') throw new Error(`expected an opened block for ${clause}`);
  return last.block_id;
}

function operatorDecisionParams(clause: string): Record<string, unknown> {
  return {
    source_step: 'implementation.execute',
    slot: 'b',
    blocking_clause: clause,
    evidence: 'A series leaf shares its slug with a consumed root seed.',
    route: { kind: 'operator-decision', necessity: 'Only the operator can reconcile the roots.' }
  };
}

// The reported loop: a step re-derives the same fact on every dispatch, so the operator clears a
// block roughly every nine minutes and the lane never reaches a verdict. These fix the terms on
// which clearing is final — the condition, not the occurrence — and pin the two exclusions that stop
// the fix from trading a re-raise loop for a lane that can never block again.
export function runSettledConditionBlockSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();

  createIssueState(fixture.root, SLUG, fixture.created);

  advanceIssueToReady(fixture.root, SLUG);

  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: SLUG },
    nextStep: 'implementation.execute'
  });

  assertOperatorResolutionSettlesCondition(fixture);
  assertSettlementIsScopedToTheClause(fixture);
}

function assertOperatorResolutionSettlesCondition(fixture: FixtureRepo): void {
  const blockId = lastOpenedBlockId(
    openBlock(fixture, operatorDecisionParams(DUPLICATE_SLUG_CLAUSE)),
    DUPLICATE_SLUG_CLAUSE
  );

  resolveRunStatusBlock({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: SLUG },
    params: JSON.stringify({
      block_id: blockId,
      slot: 'b',
      resolution_action: 'resume-source',
      resume_step: 'implementation.execute'
    })
  });

  assertThrowsContaining(
    () => openBlock(fixture, operatorDecisionParams(DUPLICATE_SLUG_CLAUSE)),
    [
      'open-block failed',
      'open-block.params.blocking_clause',
      'An operator already resolved this condition, so it cannot open a new block'
    ]
  );
}

// Suppression keys on the tuple the raising step controls, so a clause the operator has not settled
// still opens its own block against the same step, slot and route kind.
function assertSettlementIsScopedToTheClause(fixture: FixtureRepo): void {
  const unrelatedClause = 'A second, genuinely different decision is required';

  const ledger = openBlock(fixture, operatorDecisionParams(unrelatedClause));

  assert(
    lastOpenedBlockId(ledger, unrelatedClause) !== lastOpenedBlockId(ledger, DUPLICATE_SLUG_CLAUSE),
    'expected an unsettled clause to keep opening its own block'
  );
}

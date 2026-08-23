#!/usr/bin/env bun

import * as fs from 'fs';
import { renderBoundedContextPacket } from '../context-packet-codec';
import { buildBlockRecoveryContextPacket, nextContextPacketRoute } from '../context-packet-routing';
import { createIssueState, writeIssuePhase } from '../repository-discovery';
import { runStatusBlockedLedger } from '../run-status-boundaries';
import { openRunStatusBlock } from '../run-status-blocks';
import { asPresentRunStatusRead } from '../merge-status-reconciliation';
import type { FixtureRepo } from '../self-test-support';
import { assertThrowsContaining, clonedFixtureRepo, writeFixtureFile } from '../self-test-support';
import { advanceIssueToReady } from '../run-status-self-test-support';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

// The plan whose brief body must stay out of the recovery packet: only the addendum thread rides.
const RECOVERY_PLAN = [
  '# Recovery fixture brief',
  '',
  '## Execution Packets',
  'BRIEF-BODY',
  '',
  '## Review Addendum',
  'FINDINGS-THREAD',
  '',
  '## Addendum Log',
  'AMENDMENT-TAIL',
  ''
].join('\n');

const RECOVERY_SLOT_FILE = [
  '# Position',
  'position prose',
  '',
  '## Decision Table',
  'DECISION-ROWS',
  '',
  '## Rebuttal Addendum',
  'REBUTTAL-THREAD',
  '',
  '## Addendum Log',
  'SLOT-LOG',
  ''
].join('\n');

function seedRecoveryArtifacts(root: string, slug: string): void {
  writeFixtureFile(root, `issues/open/${slug}/planning/plan.md`, '# Planning brief\n\n## Decision\nPLANNING-BODY\n');
  writeFixtureFile(root, `issues/open/${slug}/implementation/plan.md`, RECOVERY_PLAN);
  writeFixtureFile(root, `issues/open/${slug}/implementation/a.md`, RECOVERY_SLOT_FILE);
  writeFixtureFile(root, `issues/open/${slug}/implementation/b.md`, RECOVERY_SLOT_FILE);
}

function openBlock(root: string, slug: string, params: object): string {
  const open = asPresentRunStatusRead(
    openRunStatusBlock({ execRoot: root, locator: { target: 'issue', slug }, params: JSON.stringify(params) })
  );
  const opened = runStatusBlockedLedger(open.status)?.events[0];
  if (opened === undefined || opened.event !== 'opened') throw new Error('expected a recovery-packet fixture opening');
  return opened.block_id;
}

function runAmendmentPacketSelfTests(fixture: FixtureRepo): void {
  const slug = 'block-recovery-packet-amendment';
  createIssueState(fixture.root, slug, fixture.created);
  advanceIssueToReady(fixture.root, slug);
  writeIssuePhase(fixture.root, slug, 'C-ready');
  writeIssuePhase(fixture.root, slug, 'C-fix');
  seedRecoveryArtifacts(fixture.root, slug);
  const blockId = openBlock(fixture.root, slug, {
    source_step: 'repair.execute',
    slot: 'b',
    blocking_clause: 'AMEND-CLAUSE',
    evidence: 'CHECK-OUTPUT-EVIDENCE',
    route: { kind: 'plan-amendment', route_target: 'implementation' }
  });
  const locator = { target: 'issue', slug } as const;
  const route = nextContextPacketRoute({ execRoot: fixture.root, locator });
  assert(route.kind === 'block-recovery', 'expected a blocked successor to route to the block-recovery packet');
  const packet = buildBlockRecoveryContextPacket({ execRoot: fixture.root, locator, blockId });
  assert(
    JSON.stringify({
      stepKey: packet.action.stepKey,
      semanticKey: packet.action.semanticKey,
      slot: packet.action.slot,
      owner: packet.action.owner
    }) ===
      JSON.stringify({
        stepKey: 'block.resolve',
        semanticKey: 'block_recovery_plan_amendment_implementation',
        slot: 'b',
        owner: 'b'
      }),
    `expected the amendment route to key the action, observed ${JSON.stringify(packet.action)}`
  );
  assert(
    JSON.stringify(packet.blockRecovery) ===
      JSON.stringify({
        blockId,
        sourceStep: 'repair.execute',
        slot: 'b',
        openedAt: packet.blockRecovery?.openedAt,
        blockingClause: 'AMEND-CLAUSE',
        evidence: 'CHECK-OUTPUT-EVIDENCE',
        route: { kind: 'plan-amendment', routeTarget: 'implementation' }
      }),
    `expected the block report inline, observed ${JSON.stringify(packet.blockRecovery)}`
  );
  assertAmendmentRendering(renderBoundedContextPacket(packet));
  assertThrowsContaining(
    () => buildBlockRecoveryContextPacket({ execRoot: fixture.root, locator, blockId: 'not-the-block' }),
    ['oldest unresolved block', blockId]
  );
}

function assertAmendmentRendering(rendered: string): void {
  assert(rendered.includes('block-recovery {"blockId"'), 'expected the rendered packet to carry the block report');
  assert(
    rendered.includes('FINDINGS-THREAD') && rendered.includes('AMENDMENT-TAIL'),
    'expected the plan addendum thread to ride the packet'
  );
  assert(!rendered.includes('BRIEF-BODY'), 'expected the plan brief body to stay out of the recovery packet');
  assert(
    !rendered.includes('--- artifact inherited-planning-plan') && !rendered.includes('PLANNING-BODY'),
    'expected the inherited planning plan to stay by reference'
  );
  assert(!rendered.includes('--- artifact own-slot'), 'expected an amendment route to carry no slot sections');
}

function runConsultRoundPacketSelfTests(fixture: FixtureRepo): void {
  const slug = 'block-recovery-packet-consult';
  createIssueState(fixture.root, slug, fixture.created);
  advanceIssueToReady(fixture.root, slug);
  writeIssuePhase(fixture.root, slug, 'C-ready');
  seedRecoveryArtifacts(fixture.root, slug);
  openBlock(fixture.root, slug, {
    source_step: 'check.review',
    slot: 'a',
    blocking_clause: 'CONSULT-CLAUSE',
    evidence: 'REVIEW-EVIDENCE',
    route: { kind: 'consult-round', route_target: 'implementation' }
  });
  const packet = buildBlockRecoveryContextPacket({ execRoot: fixture.root, locator: { target: 'issue', slug } });
  assert(
    packet.action.semanticKey === 'block_recovery_consult_round_implementation' && packet.action.slot === 'a',
    `expected the consult route to key the action, observed ${JSON.stringify(packet.action)}`
  );
  const rendered = renderBoundedContextPacket(packet);
  const ownSlot = rendered.slice(rendered.indexOf('--- artifact own-slot'));
  assert(
    ownSlot.includes('DECISION-ROWS') && ownSlot.includes('REBUTTAL-THREAD') && ownSlot.includes('SLOT-LOG'),
    'expected the consult round to carry its own conclusions and addendum threads'
  );
  assert(!ownSlot.includes('position prose'), 'expected the consult round to be denied its own position prose');
}

function runRoutingRefusalSelfTests(fixture: FixtureRepo): void {
  const slug = 'block-recovery-packet-unblocked';
  createIssueState(fixture.root, slug, fixture.created);
  advanceIssueToReady(fixture.root, slug);
  seedRecoveryArtifacts(fixture.root, slug);
  writeFixtureFile(
    fixture.root,
    `issues/open/${slug}/run-status.yaml`,
    'protocol: completion-records/v2\nnext_step: implementation.execute\nrecords:\n  planning.position.a: complete\n'
  );
  assertThrowsContaining(
    () => buildBlockRecoveryContextPacket({ execRoot: fixture.root, locator: { target: 'issue', slug } }),
    ['requires block.resolve']
  );
}

export function runBlockRecoveryPacketSelfTests(): void {
  const fixture = clonedFixtureRepo();
  try {
    runAmendmentPacketSelfTests(fixture);
    runConsultRoundPacketSelfTests(fixture);
    runRoutingRefusalSelfTests(fixture);
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

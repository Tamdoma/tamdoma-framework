#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { writeFixtureFile } from '../self-test-support';
import { renderContextPacket } from '../context-packet-codec';
import type { ContextPacketStepKey } from '../context-packet-model';
import { CONTEXT_PACKET_READ_RULES, resolveReadRule } from '../context-packet-policy';
import { buildContextPacket } from '../context-packet-repository';
import type { IssuePhase } from '../lifecycle-model';

// Chunk 10 deliverables 1, 2 and 4: one step key that now yields a packet shaped to the reviewing
// seat and the review mode, and a classify step handed the fork census instead of both positions.

const ARTIFACT_ROOT = 'issues/open/sample';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function packetFor(root: string, stepKey: ContextPacketStepKey): string {
  return renderContextPacket(
    buildContextPacket({ execRoot: root, locator: { target: 'issue', slug: 'sample' }, stepKey })
  );
}

const REVIEWED_PLAN = [
  '# Sample implementation brief',
  '',
  '## Grounding Anchors',
  '',
  '- `issues/config.yaml` - configured lifecycle roots',
  '',
  '## Execution Packets',
  '',
  'PLAN-BODY-ONLY-A-FIRST-CHECK-READS',
  '',
  '## Review Addendum',
  '',
  '### Review - A',
  '',
  '- Checked by slot: A',
  '- Merge readiness: not yet merge-ready',
  '',
  '#### Fix Checklist',
  '- [ ] PRIOR-FINDING',
  '',
  '## Addendum Log',
  '',
  '- 2026-08-19 slot A, one finding.',
  ''
].join('\n');

// The fixture's issue phase and the successor that phase makes legal, set directly rather than
// through `transition`: the packet shape under test is a function of the recorded phase, and walking
// the legal transition ladder to reach `C-fix` and back would test the transition validator instead.
function setFixturePhase(root: string, phase: IssuePhase, nextStep: string): void {
  const current = fs.readFileSync(path.join(root, ARTIFACT_ROOT, 'state.yaml'), 'utf8');
  writeFixtureFile(root, `${ARTIFACT_ROOT}/state.yaml`, current.replace(/^phase: .*$/m, `phase: ${phase}`));
  const status = fs.readFileSync(path.join(root, ARTIFACT_ROOT, 'run-status.yaml'), 'utf8');
  writeFixtureFile(
    root,
    `${ARTIFACT_ROOT}/run-status.yaml`,
    status.replace(/^next_step: .*$/m, `next_step: ${nextStep}`)
  );
}

export function packetForSlot(root: string, stepKey: ContextPacketStepKey, slot: 'a' | 'b'): string {
  return renderContextPacket(
    buildContextPacket({ execRoot: root, locator: { target: 'issue', slug: 'sample' }, stepKey, slot })
  );
}

// Chunk 10 deliverables 1 and 2, reshaped by O2/D9. Inspector 1 reads broad at the first check and
// the delta on its rechecks; inspector 2 is delta-scoped at every mode, because its lens verifies
// inspector 1's merged repair batch rather than reading broad a second time. The seat-independent
// shape stays exactly what every pre-chunk consumer received, which is what makes an un-upgraded
// caller correct rather than broken.
export function runCheckReviewShapeSelfTests(root: string): void {
  const implementationPlanPath = path.join(root, ARTIFACT_ROOT, 'implementation', 'plan.md');
  const restore = fs.readFileSync(implementationPlanPath, 'utf8');
  writeFixtureFile(root, `${ARTIFACT_ROOT}/implementation/plan.md`, REVIEWED_PLAN);
  try {
    setFixturePhase(root, 'C-ready', 'check.review');
    const seatless = packetFor(root, 'check.review');
    const inspectorOne = packetForSlot(root, 'check.review', 'a');
    const inspectorTwo = packetForSlot(root, 'check.review', 'b');
    assert(
      seatless === inspectorOne,
      'expected the seat-independent packet to match inspector 1, so an un-upgraded caller reads the pre-chunk shape'
    );
    assert(
      inspectorOne.includes('--- artifact risk-claims'),
      'expected inspector 1 to carry the risk claims its lens obliges it to answer'
    );
    assert(
      !inspectorTwo.includes('--- artifact risk-claims'),
      "expected inspector 2's packet to omit the risk claims its lens does not answer"
    );
    assert(
      !inspectorTwo.includes('PLAN-BODY-ONLY-A-FIRST-CHECK-READS'),
      'expected inspector 2 to be delta-scoped at the first check rather than reading the brief broad (O2/D9)'
    );
    assert(
      inspectorTwo.includes('## Review Addendum') && inspectorTwo.includes('PRIOR-FINDING'),
      "expected inspector 2's packet to carry the review addendum thread it verifies"
    );
    assert(
      resolveReadRule(CONTEXT_PACKET_READ_RULES.check_review, { seat: 'inspector-2', mode: 'first-check' })
        .diffScope === 'changed-since-recorded',
      "expected inspector 2's first check to scope the diff to the changed-since-recorded slice"
    );

    assertRecheckShapes(root, inspectorOne);
  } finally {
    setFixturePhase(root, 'I-ready', 'implementation.execute');
    writeFixtureFile(root, `${ARTIFACT_ROOT}/implementation/plan.md`, restore);
  }
}

// The C-fix half of the shape contract: inspector 1 with a prior review subsection reads the delta,
// inspector 2 stays delta-shaped whether or not it has its own prior subsection (O2/D9), and leaving
// C-fix restores the first-check shape.
function assertRecheckShapes(root: string, inspectorOne: string): void {
  setFixturePhase(root, 'C-fix', 'check.review');
  const recheckOne = packetForSlot(root, 'check.review', 'a');
  const deltaTwo = packetForSlot(root, 'check.review', 'b');
  assert(
    recheckOne.includes('PRIOR-FINDING') && recheckOne.includes('## Review Addendum'),
    `expected a recheck to carry the prior review addendum ${recheckOne.slice(0, 600)}`
  );
  assert(
    !recheckOne.includes('PLAN-BODY-ONLY-A-FIRST-CHECK-READS'),
    'expected a recheck to carry the addendum instead of the whole brief'
  );
  assert(
    !recheckOne.includes('--- artifact risk-claims'),
    'expected a recheck to stop re-carrying claims that slot already answered'
  );
  assert(
    !deltaTwo.includes('PLAN-BODY-ONLY-A-FIRST-CHECK-READS') && deltaTwo.includes('## Review Addendum'),
    'expected inspector 2 with no prior review subsection to stay delta-shaped after the peer moves the issue to C-fix'
  );
  assert(
    recheckOne.includes('alreadyConfirmedAnchors') && recheckOne.includes('issues/config.yaml'),
    'expected a delta packet to keep compact anchor hashes while omitting the full grounding set'
  );
  assert(
    resolveReadRule(CONTEXT_PACKET_READ_RULES.check_review, { seat: 'inspector-1', mode: 'recheck' }).diffScope ===
      'changed-since-recorded',
    'expected a recheck to scope the diff to the changed-since-recorded slice'
  );
  assert(
    resolveReadRule(CONTEXT_PACKET_READ_RULES.check_review, { seat: 'inspector-1', mode: 'first-check' }).diffScope ===
      'full' && resolveReadRule(CONTEXT_PACKET_READ_RULES.check_review, undefined).phasePlanSections === 'whole-file',
    'expected a first check and a seatless request to keep the full read'
  );
  const statePath = path.join(root, ARTIFACT_ROOT, 'state.yaml');
  const stateRaw = fs.readFileSync(statePath, 'utf8');
  writeFixtureFile(root, `${ARTIFACT_ROOT}/state.yaml`, `${stateRaw}review_rounds: 2\n`);
  assert(
    packetForSlot(root, 'check.review', 'a').includes('"reviewRounds":2'),
    'expected the packet target to surface the bounce count to the reviewer (O1)'
  );
  writeFixtureFile(root, `${ARTIFACT_ROOT}/state.yaml`, stateRaw);
  writeFixtureFile(
    root,
    `${ARTIFACT_ROOT}/implementation/plan.md`,
    REVIEWED_PLAN.replace(
      '## Addendum Log',
      '### Review - B\n\n- Checked by slot: B\n- Merge readiness: not yet merge-ready\n\n#### Fix Checklist\n- [ ] PEER-FINDING\n\n## Addendum Log'
    )
  );
  const recheckTwo = packetForSlot(root, 'check.review', 'b');
  assert(
    recheckTwo.includes('PEER-FINDING') && !recheckTwo.includes('PLAN-BODY-ONLY-A-FIRST-CHECK-READS'),
    'expected a slot with its own prior review subsection to receive the delta shape'
  );
  writeFixtureFile(root, `${ARTIFACT_ROOT}/implementation/plan.md`, REVIEWED_PLAN);
  setFixturePhase(root, 'C-ready', 'check.review');
  assert(
    packetForSlot(root, 'check.review', 'a') === inspectorOne,
    'expected leaving C-fix to restore the first-check shape byte for byte'
  );
}

// Chunk 10 deliverable 4. A binary emission is handed the fork census and the two tables and
// addenda that census indexes, never both positions whole and never a second phase brief.
export function runClassifyTrimSelfTests(root: string): void {
  const classify = packetFor(root, 'planning.rebuttal.round2.classify');
  assert(
    classify.includes('--- artifact alignment'),
    `expected a planning classify packet to carry the alignment census ${classify.slice(0, 600)}`
  );
  assert(
    !classify.includes('position body') && !classify.includes('alternative body'),
    'expected a classify packet to carry decision tables rather than position prose'
  );
  assert(
    classify.includes('REBUTTAL-SECRET') && classify.includes('## Decision Table'),
    'expected a classify packet to carry both sides’ tables and addenda'
  );
  for (const key of ['implementation_rebuttal_round1_classify', 'implementation_rebuttal_round2_classify'] as const) {
    const rule = CONTEXT_PACKET_READ_RULES[key];
    assert(
      !rule.inheritedPlanningPlan && !rule.alignmentCensus && !rule.worktreeDiff,
      `expected ${key} to read neither the inherited planning brief, an absent census, nor the diff`
    );
    assert(
      !(rule.ownSlotSections as readonly string[]).includes('# Position'),
      `expected ${key} to be denied position prose`
    );
  }
  assert(
    CONTEXT_PACKET_READ_RULES.planning_rebuttal_round2_classify.alignmentCensus,
    'expected the planning round-2 gate to read the census that answers its question'
  );
}

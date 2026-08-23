#!/usr/bin/env bun

import * as fs from 'fs';
import { measureContextPacket, renderBoundedContextPacket, renderContextPacket } from '../context-packet-codec';
import type { ContextPacket, ContextPacketStepKey } from '../context-packet-model';
import {
  CONTEXT_PACKET_ADVISORY_BYTES,
  CONTEXT_PACKET_MAX_BYTES,
  ContextPacketSizeError
} from '../context-packet-model';
import { buildContextPacket } from '../context-packet-repository';
import { clonedFixtureRepo, writeFixtureFile } from './fixture-repository';

// Every other packet suite runs on small fixtures, which is why chunk 14's ceiling breach stayed
// invisible until a real issue was tried: on this repository's live issues each plan and slot file
// is 21-63KB, so a consult packet renders past 100KB. This suite exists so that fact is asserted
// rather than rediscovered. It is a scale test, not a policy test: the read rules, section extraction
// and determinism are the neighbouring suite's business.
//
// What it asserts changed with chunk 29. A realistic packet is now delivered and reported over the
// advisory, because refusing it cost the pass 1.38x more than delivering it and dropped the peer
// slot's section restriction along the way (`findings/w5-packet-ceiling-resolution.md`). The refusal
// is still asserted, against a pathological target, because the hard stop is what guards the outlier.

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const ARTIFACT_ROOT = 'issues/open/sample';

// The measured range of the three live issues under `issues/open/`, so the fixture behaves for the
// same reason a real target does rather than for a synthetic one.
const REALISTIC_PLAN_BYTES = 47_500;
const REALISTIC_OWN_SLOT_BYTES = 63_244;
const REALISTIC_PEER_SLOT_BYTES = 29_339;

// Nothing a live issue can currently produce reaches the hard stop — the largest measured packet is
// 208,865 bytes, 80% of it — so the refusal has to be provoked by a target that has genuinely
// outgrown a pass. This is the size the stop exists for.
const PATHOLOGICAL_PLAN_BYTES = 250_000;

// Real positions are wide, not long (`findings/w2-line-budgets-vs-artifact-width.md`), so the filler
// is a wide line rather than many short ones — a narrow filler would misrepresent both the byte
// count per line and the section bodies the extractor carries.
function widePadding(bytes: number): string {
  const line = `${'claim C1 restates the observed contract and the surface it binds. '.repeat(4)}\n`;
  return line.repeat(Math.max(1, Math.ceil(bytes / line.length)));
}

const SLOT_HEADINGS = [
  '# Position',
  '# Recommended Direction',
  '# Risks',
  '# Simpler Alternative',
  '# Checklist',
  '## Rebuttal Addendum',
  '## Fidelity Audit',
  '## Addendum Log'
];

// A carried section may round up past its requested size but must never come back smaller, so the
// floor is stated against the smallest section the two fixture files author.
const SECTION_BODY_FLOOR_BYTES = Math.floor(REALISTIC_PEER_SLOT_BYTES / SLOT_HEADINGS.length);

function realisticSlotFile(bytes: number): string {
  const perSection = Math.floor(bytes / SLOT_HEADINGS.length);
  return `${SLOT_HEADINGS.map((heading) => `${heading}\n${widePadding(perSection)}`).join('\n')}\n`;
}

function realisticPlan(bytes: number): string {
  return [
    '# Sample planning brief',
    '',
    '## Grounding Anchors',
    '',
    '- `issues/config.yaml` - configured lifecycle roots',
    '',
    '## Decision',
    '',
    widePadding(bytes)
  ].join('\n');
}

function seedRealisticIssue(root: string): void {
  for (const phase of ['planning', 'implementation']) {
    writeFixtureFile(root, `${ARTIFACT_ROOT}/${phase}/plan.md`, realisticPlan(REALISTIC_PLAN_BYTES));
    writeFixtureFile(root, `${ARTIFACT_ROOT}/${phase}/a.md`, realisticSlotFile(REALISTIC_OWN_SLOT_BYTES));
    writeFixtureFile(root, `${ARTIFACT_ROOT}/${phase}/b.md`, realisticSlotFile(REALISTIC_PEER_SLOT_BYTES));
  }
  writeFixtureFile(
    root,
    `${ARTIFACT_ROOT}/run-status.yaml`,
    'protocol: completion-records/v2\nnext_step: implementation.execute\nrecords:\n  planning.position.a: complete\n  planning.position.b: complete\n'
  );
}

function packetFor(root: string, stepKey: ContextPacketStepKey): ContextPacket {
  return buildContextPacket({ execRoot: root, locator: { target: 'issue', slug: 'sample' }, stepKey });
}

function refusalFor(packet: ContextPacket): ContextPacketSizeError {
  try {
    renderBoundedContextPacket(packet);
  } catch (error) {
    assert(error instanceof ContextPacketSizeError, `expected a ContextPacketSizeError, observed ${String(error)}`);
    return error;
  }
  throw new Error(`expected a ${packet.action.stepKey} packet past the hard stop to be refused, not rendered`);
}

// The inversion chunk 29 landed: a realistically sized consult packet is delivered. It is reported
// over the advisory — that number is what says the artifacts have outgrown a cheap bootstrap — and
// it is not withheld, because withholding it makes the pass open the same paths whole.
function runRealisticDeliverySelfTest(root: string): void {
  const packet = packetFor(root, 'planning.rebuttal.round1.a');
  const size = measureContextPacket(packet);
  assert(
    size.renderedBytes > CONTEXT_PACKET_ADVISORY_BYTES,
    `expected realistic artifacts to exceed the ${CONTEXT_PACKET_ADVISORY_BYTES}-byte advisory, observed ${size.renderedBytes}`
  );
  assert(size.overAdvisory, 'expected the measurement to report the advisory overage');
  assert(!size.refused, `expected a realistic packet to be delivered, observed refused at ${size.renderedBytes}`);
  const rendered = renderBoundedContextPacket(packet);
  assert(
    Buffer.byteLength(rendered, 'utf8') === size.renderedBytes,
    'expected the delivered packet to be the packet that was measured'
  );
  assert(
    rendered === renderContextPacket(packet),
    'expected the bounded render to be byte-identical to the unbounded one it measured'
  );
  assert(
    size.artifacts.length === packet.artifacts.length && size.artifacts.every((artifact) => artifact.bytes > 0),
    `expected the measurement to size every permitted artifact, observed ${JSON.stringify(size.artifacts)}`
  );
}

// Why delivery matters beyond bytes: the peer artifact a refusal names is a path, and a path opened
// live is the whole file including the sections the step's read rules exclude. Delivered, the peer's
// `## Rebuttal Addendum` and `## Fidelity Audit` never reach a round-1 rebuttal at all. This is the
// read restriction the old refusal path silently dropped on every real consult pass.
function runDeliveryPreservesReadRestrictionSelfTest(root: string): void {
  const packet = packetFor(root, 'planning.rebuttal.round1.a');
  const peer = packet.artifacts.find((artifact) => artifact.role === 'peer-slot');
  assert(peer !== undefined, 'expected the round-1 rebuttal to carry the peer slot file');
  assert(
    !peer.sections.some((section) => section.heading === '## Rebuttal Addendum'),
    'expected the delivered peer artifact to exclude the peer rebuttal addendum'
  );
  const delivered = peer.sections.reduce((total, section) => total + Buffer.byteLength(section.body, 'utf8'), 0);
  const onDisk = Buffer.byteLength(fs.readFileSync(`${root}/${ARTIFACT_ROOT}/planning/b.md`, 'utf8'), 'utf8');
  assert(
    delivered < onDisk,
    `expected the delivered peer sections (${delivered} B) to be narrower than the file a live read would open (${onDisk} B)`
  );
}

// Nothing upstream of the hard stop may quietly shorten an artifact: a truncated packet withholds
// input the read rules declare legal and the consumer cannot tell the difference. A section the read
// rules exclude is absent, never clipped, so the property under test is per carried section — every
// one arrives at its full authored width.
function runNoTruncationSelfTest(root: string): void {
  const packet = packetFor(root, 'planning.rebuttal.round1.a');
  const ownSlot = packet.artifacts.find((artifact) => artifact.role === 'own-slot');
  assert(ownSlot !== undefined, 'expected the round-1 rebuttal to carry its own slot file');
  assert(ownSlot.sections.length > 1, 'expected the fixture to exercise more than one carried section');
  for (const section of ownSlot.sections) {
    assert(
      Buffer.byteLength(section.body, 'utf8') >= SECTION_BODY_FLOOR_BYTES,
      `expected ${section.heading} to arrive whole, observed ${Buffer.byteLength(section.body, 'utf8')} bytes`
    );
  }
  const planArtifact = packet.artifacts.find((artifact) => artifact.role === 'phase-plan');
  assert(planArtifact !== undefined, 'expected the round-1 rebuttal to carry the phase brief');
  assert(
    Buffer.byteLength(planArtifact.sections[0].body, 'utf8') >= REALISTIC_PLAN_BYTES,
    'expected the whole-file phase brief to arrive whole'
  );
}

// The three facts the refusal has to carry for an operator to act on it without regenerating the
// packet: that it refused rather than truncated, which artifacts the step's read rules permitted,
// and what each of them contributed.
function runHardStopRefusalSelfTest(root: string): void {
  const restore = fs.readFileSync(`${root}/${ARTIFACT_ROOT}/planning/plan.md`, 'utf8');
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/plan.md`, realisticPlan(PATHOLOGICAL_PLAN_BYTES));
  const packet = packetFor(root, 'planning.rebuttal.round1.a');
  const rendered = Buffer.byteLength(renderContextPacket(packet), 'utf8');
  assert(
    rendered > CONTEXT_PACKET_MAX_BYTES,
    `expected a pathological target to exceed the ${CONTEXT_PACKET_MAX_BYTES}-byte hard stop, observed ${rendered}`
  );
  const refusal = refusalFor(packet);
  assert(refusal.renderedBytes === rendered, 'expected the refusal to report the size it actually measured');
  assert(refusal.maxBytes === CONTEXT_PACKET_MAX_BYTES, 'expected the refusal to name the stop it measured against');
  assert(
    JSON.stringify(refusal.artifacts.map((artifact) => artifact.path)) ===
      JSON.stringify(packet.artifacts.map((artifact) => artifact.path)),
    `expected the refusal to name every permitted artifact, observed ${JSON.stringify(refusal.artifacts)}`
  );
  assert(
    refusal.artifacts.every((artifact) => artifact.bytes > 0),
    'expected the refusal to size each named artifact'
  );
  // The named contributions have to explain the overflow, or the refusal points at the wrong thing.
  const named = refusal.artifacts.reduce((total, artifact) => total + artifact.bytes, 0);
  assert(
    named > CONTEXT_PACKET_MAX_BYTES,
    `expected the named artifacts to account for the overflow, observed ${named} of ${rendered}`
  );
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/plan.md`, restore);
}

// Both verdicts must be properties of the artifacts, not of the step: the same step on small
// artifacts sits inside the advisory, which is what makes this suite a size regression test rather
// than a permanent verdict.
function runSizeIsTheDiscriminatorSelfTest(root: string): void {
  const restore = fs.readFileSync(`${root}/${ARTIFACT_ROOT}/planning/a.md`, 'utf8');
  const peer = fs.readFileSync(`${root}/${ARTIFACT_ROOT}/planning/b.md`, 'utf8');
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/a.md`, realisticSlotFile(400));
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/b.md`, realisticSlotFile(400));
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/plan.md`, realisticPlan(400));
  const small = measureContextPacket(packetFor(root, 'planning.rebuttal.round1.a'));
  assert(
    !small.overAdvisory && !small.refused,
    `expected the same step on small artifacts to sit inside the advisory, observed ${small.renderedBytes}`
  );
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/plan.md`, realisticPlan(REALISTIC_PLAN_BYTES));
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/a.md`, restore);
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/b.md`, peer);
}

export function runContextPacketScaleSelfTests(): void {
  const { root } = clonedFixtureRepo();
  try {
    seedRealisticIssue(root);
    runRealisticDeliverySelfTest(root);
    runDeliveryPreservesReadRestrictionSelfTest(root);
    runNoTruncationSelfTest(root);
    runHardStopRefusalSelfTest(root);
    runSizeIsTheDiscriminatorSelfTest(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

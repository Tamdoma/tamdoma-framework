#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { ContextPacketStepKey } from '../context-packet-model';
import { writeFixtureFile } from '../self-test-support';
import { assert } from '../repository-discovery';
import { assertThrowsContaining } from './fixture-repository';

export const ALIGNMENT_FIXTURE = [
  'protocol: alignment/v1',
  'rows:',
  '  - id: A1',
  '    verdict: agree',
  '    a: F2',
  '    b: F2',
  '  - id: A2',
  '    verdict: conflict',
  '    a: F1',
  '    b: F1',
  '  - id: A3',
  '    verdict: unmatched',
  '    slot: a',
  '    source: outside-frame',
  '  - id: A4',
  '    verdict: unmatched',
  '    slot: b',
  '    source: outside-frame',
  'escalation:',
  '  verdict: none',
  '  reason: "One conflict over the same fork."',
  ''
].join('\n');

interface ContestedRowSelfTestRequest {
  root: string;
  artifactRoot: string;
  slotFile: string;
  packetFor: (stepKey: ContextPacketStepKey) => string;
}

function carriesScopedArtifacts(packet: string): boolean {
  return packet.includes('--- artifact alignment ') || packet.includes('--- artifact peer-claims');
}

// W2: a scoped round receives only the rows it owes and their evidence. Invalid alignment or table
// sources attach no scope, which leaves the fail-closed full round in force.
export function runContestedRowSelfTests(request: ContestedRowSelfTestRequest): void {
  const rebuttal = request.packetFor('planning.rebuttal.round1.a');
  assert(
    rebuttal.includes('--- artifact alignment ') && rebuttal.includes('planning/alignment.yaml'),
    'expected round 1 to carry the alignment artifact naming its contested rows'
  );
  const scoped = rebuttal.slice(
    rebuttal.indexOf('--- artifact alignment '),
    rebuttal.indexOf('--- artifact peer-claims')
  );
  assert(
    scoped.includes('contested_rows:') &&
      ['A2', 'A4'].every((id) => scoped.includes(`  - id: ${id}`)) &&
      ['A1', 'A3'].every((id) => !scoped.includes(`  - id: ${id}`)),
    'expected the alignment artifact to carry only rows the active slot must answer'
  );
  const claims = rebuttal.slice(rebuttal.indexOf('--- artifact peer-claims'));
  assert(
    claims.includes('### C1 — the claim the table cites') && claims.includes('CLAIM-EVIDENCE'),
    'expected round 1 to carry the peer claim body its contested row cites'
  );
  assert(
    !claims.includes('UNCITED-CLAIM') && !claims.includes('position body'),
    'expected the peer claim block to carry the cited claim alone'
  );
  // The author's own `Weakest premise:` line closes `# Position` as a line rather than a heading, so
  // it sits inside the last claim's span. Published, it reaches the peer attributed to whichever
  // claim happens to be written last — a wrong attribution, and a nomination of what to attack that
  // the author never aimed at that claim.
  assert(
    claims.includes('LAST-CLAIM-BODY') && !claims.includes('PREMISE-SENTINEL'),
    'expected the last cited claim body to carry its own content and stop before the position closing line'
  );
  assert(
    !carriesScopedArtifacts(request.packetFor('planning.align')),
    'expected the matcher to read the two tables and nothing it writes itself'
  );

  const alignmentPath = `${request.artifactRoot}/planning/alignment.yaml`;
  writeFixtureFile(request.root, alignmentPath, 'protocol: alignment/v2\nrows: []\n');
  assert(
    !carriesScopedArtifacts(request.packetFor('planning.rebuttal.round1.a')),
    'expected a refused alignment artifact to reach the round as no artifact at all'
  );
  writeFixtureFile(request.root, alignmentPath, ALIGNMENT_FIXTURE.replace('    b: F2', '    b: F99'));
  assert(
    !carriesScopedArtifacts(request.packetFor('planning.rebuttal.round1.a')),
    'expected an alignment with a nonexistent source fork to attach no scoped artifacts'
  );
  writeFixtureFile(request.root, alignmentPath, ALIGNMENT_FIXTURE);
  writeFixtureFile(
    request.root,
    `${request.artifactRoot}/planning/b.md`,
    request.slotFile.replace('| Fork | Decision | Choice | Why | Risk | Claims |', '| Broken | Header |')
  );
  assert(
    !carriesScopedArtifacts(request.packetFor('planning.rebuttal.round1.a')),
    'expected a refused peer table to attach neither alignment scope nor backing claims'
  );
  writeFixtureFile(request.root, `${request.artifactRoot}/planning/b.md`, request.slotFile);
}

// W5: the check packet carries the risks the debate itself recorded, rendered from the alignment and
// the two tables by script. Both inspectors receive the same packet, and a legacy issue with no
// alignment receives one without the block rather than a partial one.
export function runRiskClaimsPacketSelfTests(request: ContestedRowSelfTestRequest): void {
  const review = request.packetFor('check.review');
  const claims = review.slice(review.indexOf('--- artifact risk-claims'));
  assert(review.includes('--- artifact risk-claims'), 'expected the check review to carry the risk-claims block');
  assert(
    claims.includes('## Risk Claims') &&
      claims.includes('| A1 a-F2 | agreed | Y breaks |') &&
      claims.includes('| A1 b-F2 | agreed | Y breaks |') &&
      claims.includes('| A2 a-F1 | conflict | X breaks |') &&
      claims.includes('| A2 b-F1 | conflict | X breaks |'),
    `expected every surviving fork's risk with its ruling, got ${claims}`
  );
  assert(
    !claims.includes('| A3 ') && !claims.includes('| A4 '),
    'expected an outside-frame row, which names no fork and so no risk cell, to be omitted'
  );
  assert(
    request.packetFor('check.review') === review,
    'expected the risk-claims block to render byte-identically for unchanged inputs'
  );
  const alignmentPath = `${request.artifactRoot}/planning/alignment.yaml`;
  const alignment = fs.readFileSync(path.join(request.root, alignmentPath), 'utf8');
  fs.rmSync(path.join(request.root, alignmentPath));
  const legacy = request.packetFor('check.review');
  assert(
    !legacy.includes('--- artifact risk-claims') && legacy.includes('--- artifact phase-plan'),
    'expected a legacy issue with no alignment to omit the block and leave the packet otherwise unchanged'
  );
  writeFixtureFile(request.root, alignmentPath, alignment);
  writeFixtureFile(
    request.root,
    alignmentPath,
    ALIGNMENT_FIXTURE.replace('protocol: alignment/v1', 'protocol: alignment/v2')
  );
  assertThrowsContaining(() => request.packetFor('check.review'), [alignmentPath, 'protocol']);
  writeFixtureFile(request.root, alignmentPath, ALIGNMENT_FIXTURE.replace('    b: F2', '    b: F99'));
  assertThrowsContaining(() => request.packetFor('check.review'), [alignmentPath, 'F99']);
  writeFixtureFile(request.root, alignmentPath, alignment);
  const decisionTablePath = `${request.artifactRoot}/planning/b.md`;
  const decisionTable = fs.readFileSync(path.join(request.root, decisionTablePath), 'utf8');
  fs.rmSync(path.join(request.root, decisionTablePath));
  assertThrowsContaining(() => request.packetFor('check.review'), [decisionTablePath, 'exist']);
  writeFixtureFile(request.root, decisionTablePath, decisionTable.replace('## Decision Table', '## Broken Table'));
  assertThrowsContaining(() => request.packetFor('check.review'), [decisionTablePath, 'Decision Table']);
  writeFixtureFile(request.root, decisionTablePath, decisionTable);
}

function artifactBlock(packet: string, role: string, nextRole: string): string {
  const start = packet.indexOf(`--- artifact ${role}`);
  const end = packet.indexOf(`--- artifact ${nextRole}`);
  assert(start >= 0 && end > start, `expected ${role} before ${nextRole} in the synthesis packet`);
  return packet.slice(start, end);
}

function assertWholePosition(label: string, block: string): void {
  assert(
    [
      'position body',
      'direction body',
      '## Decision Table',
      '## Outside Frame',
      'REBUTTAL-SECRET',
      '## Addendum Log'
    ].every((content) => block.includes(content)),
    `expected the ${label} position to be attached whole`
  );
}

function mergedDecisionHash(packet: string): string | undefined {
  return /--- artifact merged-decisions \S+ (sha256:[0-9a-f]+) ---/.exec(packet)?.[1];
}

// W3: every synthesis reads both whole positions, the whole planning alignment, and the decisions
// mechanically merged from its agree rows. The synthetic artifact's hash covers those rendered bytes.
export function runSynthesisPacketSelfTests(request: ContestedRowSelfTestRequest): void {
  const synthesis = request.packetFor('unified.synthesize');
  assertWholePosition('own', artifactBlock(synthesis, 'own-slot', 'peer-slot'));
  assertWholePosition('peer', artifactBlock(synthesis, 'peer-slot', 'alignment'));
  const alignment = artifactBlock(synthesis, 'alignment', 'merged-decisions');
  assert(
    ['A1', 'A2', 'A3', 'A4'].every((id) => alignment.includes(`  - id: ${id}`)),
    'expected the judge to receive the whole alignment artifact'
  );
  const merged = synthesis.slice(synthesis.indexOf('--- artifact merged-decisions'));
  assert(
    merged.includes('## Decisions') &&
      merged.includes('### D1 — Which other') &&
      merged.includes('| a-F2 |') &&
      merged.includes('| b-F2 |') &&
      !merged.includes('### D2'),
    'expected the judge to receive only the script-merged agree row with both provenance ids'
  );
  const beforeHash = mergedDecisionHash(synthesis);
  writeFixtureFile(
    request.root,
    `${request.artifactRoot}/planning/a.md`,
    request.slotFile.replace('| F2 | Which other | That |', '| F2 | Which other | Changed |')
  );
  const afterHash = mergedDecisionHash(request.packetFor('unified.synthesize'));
  assert(
    beforeHash !== undefined && afterHash !== undefined && beforeHash !== afterHash,
    'expected the merged-decisions hash to cover its rendered content'
  );
  writeFixtureFile(request.root, `${request.artifactRoot}/planning/a.md`, request.slotFile);
}

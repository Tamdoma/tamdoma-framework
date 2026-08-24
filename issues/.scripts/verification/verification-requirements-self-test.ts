#!/usr/bin/env bun

import type { VerificationRequirement } from './verification-model';
import {
  FULL_GATE_COMMAND,
  FULL_GATE_CONTAINING_COMMANDS,
  FULL_GATE_REQUIREMENT_ID,
  ORDINARY_GATE_COMMAND,
  PROTECTED_GATE_COMMAND,
  assertVerificationRequirementId,
  certificateFor,
  containsFullGate,
  directoryScaleCoveredPaths,
  fullGateRequirementFor,
  gateScopeFor,
  matchVerificationRequirement,
  registerVerificationRequirement,
  retireVerificationRequirement,
  verificationRequirements
} from './verification-requirements';
import { assert, assertThrows, entry } from './verification-self-test-fixtures';

const PLAN_DRAFT = {
  command: 'bun test ./tests/lifecycle',
  cwd: 'issues/.scripts',
  tier: 'affected' as const,
  source: 'plan' as const,
  coveredPaths: ['issues/.scripts/lifecycle/']
};

function runSetSelfTests(): void {
  const implicit = verificationRequirements([], []);
  assert(
    implicit.length === 1 &&
      implicit[0].id === FULL_GATE_REQUIREMENT_ID &&
      implicit[0].command === ORDINARY_GATE_COMMAND,
    'expected the gate to be present without anybody registering it, at ordinary scope for an empty delta'
  );
  assert(
    implicit[0].tier === 'full' && implicit[0].coveredPaths.length === 0,
    'expected the gate requirement to keep the full-tier identity at every scope'
  );
}

// The tiering is a function of the surfaces the revision touched, evaluated most-severe-first, so
// one critical path decides the scope no matter how much ordinary work rides beside it.
function runGateScopeSelfTests(): void {
  assert(gateScopeFor([]) === 'ordinary', 'expected an empty delta to owe the ordinary gate');
  assert(
    gateScopeFor(['src/app.ts', 'docs/notes.md', 'issues/open/some-issue.md']) === 'ordinary',
    'expected changes outside every declared surface to owe the ordinary gate'
  );
  assert(
    gateScopeFor(['issues/.scripts/lifecycle/lifecycle-model.ts']) === 'protected',
    'expected a lifecycle machinery change to owe the protected gate'
  );
  assert(
    gateScopeFor(['herdr/plugin.ts']) === 'protected',
    'expected a Herdr adapter change to owe the protected gate'
  );
  assert(
    gateScopeFor(['skills/init-issues/payload/issues/.scripts/lifecycle/lifecycle-model.ts']) === 'critical',
    'expected a payload-surface change to owe the full gate'
  );
  assert(
    gateScopeFor(['issues/.scripts/quality.ts']) === 'critical' &&
      gateScopeFor(['issues/.scripts/quality/diff-gate.ts']) === 'critical' &&
      gateScopeFor(['issues/.scripts/package.json']) === 'critical',
    'expected the gate definition and the dependency manifest to owe the full gate'
  );
  assert(
    gateScopeFor(['issues/.scripts/quality.tsx']) === 'protected',
    'expected a file entry to match exactly rather than as a prefix'
  );
  assert(
    gateScopeFor(['issues/.scripts/lifecycle/lifecycle-model.ts', 'skills/implement-issue/SKILL.md']) === 'critical',
    'expected the most severe touched surface to decide the scope'
  );
  const ordinary = fullGateRequirementFor(['src/app.ts']);
  const protectedGate = fullGateRequirementFor(['issues/.scripts/lifecycle/lifecycle-model.ts']);
  const critical = fullGateRequirementFor(['skills/implement-issue/SKILL.md']);
  assert(
    ordinary.command === ORDINARY_GATE_COMMAND &&
      protectedGate.command === PROTECTED_GATE_COMMAND &&
      critical.command === FULL_GATE_COMMAND,
    'expected each scope to advertise its own gate command'
  );
  assert(
    [ordinary, protectedGate, critical].every(
      (requirement) =>
        requirement.id === FULL_GATE_REQUIREMENT_ID &&
        requirement.tier === 'full' &&
        requirement.source === 'full-gate' &&
        requirement.coveredPaths.length === 0
    ),
    'expected only the command to vary with the scope'
  );
}

function runRegistrationSelfTests(): void {
  const first = registerVerificationRequirement({ stored: [], draft: PLAN_DRAFT });
  assert(first.requirement.id === 'R-01', 'expected the first assignable requirement id');
  const idempotent = registerVerificationRequirement({ stored: first.requirements, draft: PLAN_DRAFT });
  assert(
    idempotent.requirement.id === 'R-01' && idempotent.requirements.length === 1,
    'expected re-registering an identical command to be idempotent'
  );
  const second = registerVerificationRequirement({
    stored: first.requirements,
    draft: { ...PLAN_DRAFT, command: 'bun run lint' }
  });
  assert(second.requirement.id === 'R-02' && second.requirements.length === 2, 'expected a new command to be a new id');
  assertThrows(
    () => registerVerificationRequirement({ stored: [], draft: { ...PLAN_DRAFT, coveredPaths: [] } }),
    'must declare the paths its command exercises'
  );

  const retired = retireVerificationRequirement({ stored: second.requirements, id: 'R-01' });
  assert(
    retired.requirements.map((requirement) => requirement.id).join(',') === 'R-02',
    'expected retirement to remove exactly the named requirement'
  );
  assertThrows(() => retireVerificationRequirement({ stored: second.requirements, id: 'R-09' }), 'is not registered');
  assertThrows(
    () => retireVerificationRequirement({ stored: second.requirements, id: FULL_GATE_REQUIREMENT_ID }),
    'is implicit and cannot be retired'
  );
  assertThrows(() => assertVerificationRequirementId('V-01'), 'is malformed');
}

// Resolution never parses a command string: it compares one byte for byte, and refuses to guess
// between two requirements that share one.
function runMatchSelfTests(): void {
  const stored = registerVerificationRequirement({ stored: [], draft: PLAN_DRAFT }).requirements;
  const requirements = verificationRequirements(stored, []);
  const kind = (command: string, tier: 'focused' | 'affected' | 'full', statedId?: string): string =>
    matchVerificationRequirement({
      requirements,
      command,
      tier,
      ...(statedId === undefined ? {} : { statedId })
    }).kind;

  assert(
    kind('bun run quality:maintainer', 'full') === 'matched',
    'expected any full-tier run to answer the full gate'
  );
  assert(kind(PLAN_DRAFT.command, 'affected') === 'matched', 'expected an exact command match to resolve');
  assert(kind(PLAN_DRAFT.command, 'focused') === 'matched', 'expected the tier not to take part in resolution');
  assert(kind('bun test ./tests/herdr', 'focused') === 'unmatched', 'expected an edit-loop run to answer nothing');
  assert(kind('anything', 'affected', 'R-01') === 'matched', 'expected a stated id to win');
  assertThrows(() => kind('anything', 'affected', 'R-07'), 'is not registered');
  assertThrows(() => kind('anything', 'affected', FULL_GATE_REQUIREMENT_ID), 'requires a full-tier');
  assertThrows(() => kind('anything', 'full', 'R-01'), `answers ${FULL_GATE_REQUIREMENT_ID}`);

  const twins: readonly VerificationRequirement[] = [
    { ...PLAN_DRAFT, id: 'R-01' },
    { ...PLAN_DRAFT, id: 'R-02', cwd: 'herdr', coveredPaths: ['herdr/'] }
  ];
  const ambiguous = matchVerificationRequirement({
    requirements: verificationRequirements(twins, []),
    command: PLAN_DRAFT.command,
    tier: 'affected'
  });
  assert(
    ambiguous.kind === 'ambiguous' && ambiguous.requirementIds.join(',') === 'R-01,R-02',
    'expected two requirements sharing one command to be an error rather than a guess'
  );
}

// One requirement, one standing certificate: the latest completion wins when a requirement was
// answered by two different commands over its life.
function runCertificateSelfTests(): void {
  const older = { id: 'V-01', ...entry({ requirementId: 'R-01', completedAt: '2026-08-09T10:00:00.000Z' }) };
  const newer = {
    id: 'V-02',
    ...entry({
      requirementId: 'R-01',
      command: 'bun test ./tests/lifecycle --wide',
      completedAt: '2026-08-09T11:00:00.000Z'
    })
  };
  const unrelated = { id: 'V-03', ...entry({}) };
  assert(
    certificateFor({ certificates: [older, newer, unrelated], requirementId: 'R-01' })?.id === 'V-02',
    'expected the newest completion to stand for the requirement'
  );
  assert(
    certificateFor({ certificates: [unrelated], requirementId: 'R-01' }) === undefined,
    'expected a requirement nobody answered to have no certificate'
  );
}

// Containment is a closed list, so the test that matters is what is not on it: an arbitrary command
// that happens to mention the gate does not contain it.
function runContainmentSelfTests(): void {
  assert(containsFullGate(FULL_GATE_COMMAND), 'expected the gate command to contain itself');
  for (const command of FULL_GATE_CONTAINING_COMMANDS)
    assert(containsFullGate(command), `expected ${command} to be recognised as containing the gate`);
  assert(!containsFullGate('bun run quality:consumer'), 'expected a command outside the list not to contain the gate');
  assert(!containsFullGate('bun run quality --watch'), 'expected containment to be exact rather than a prefix guess');
}

// Directory-scale coverage is flagged, never refused: it is the plan author's claim to narrow.
function runCoverageLintSelfTests(): void {
  const flagged = (coveredPaths: readonly string[]): string => directoryScaleCoveredPaths(coveredPaths).join(',');
  assert(flagged(['issues/.scripts/']) === 'issues/.scripts/', 'expected a two-segment directory to be flagged');
  assert(flagged(['skills/']) === 'skills/', 'expected a top-level directory to be flagged');
  assert(flagged(['herdr']) === 'herdr', 'expected a bare root directory to be flagged whether or not it is slashed');
  assert(flagged(['issues/.scripts/lifecycle/']) === '', 'expected a three-segment directory to be proportional');
  assert(flagged(['issues/.scripts/verification.ts']) === '', 'expected a named file never to be flagged');
  assert(flagged(['docs/operations.md']) === '', 'expected a two-segment path naming a file not to be flagged');
  assert(
    flagged(['issues/.scripts/lifecycle/', 'skills/']) === 'skills/',
    'expected the lint to report exactly the disproportionate prefixes'
  );
}

export function runVerificationRequirementSelfTests(): void {
  runSetSelfTests();
  runGateScopeSelfTests();
  runRegistrationSelfTests();
  runMatchSelfTests();
  runCertificateSelfTests();
  runContainmentSelfTests();
  runCoverageLintSelfTests();
}

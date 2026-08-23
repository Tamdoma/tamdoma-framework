#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { contentDigest } from '../task-recovery/recovery-fingerprint';
import { parseVerificationLedger, renderVerificationLedger } from './verification-codec';
import {
  changedPathsSince,
  fullSuiteRepeatGuard,
  reviseVerificationLedger,
  verificationCovers,
  verificationEvidenceSummary,
  verificationMergeGate
} from './verification-freshness';
import type { VerificationEntry, VerificationLedger, VerificationRevision } from './verification-model';
import { VERIFICATION_LEDGER_PROTOCOLS, nextVerificationEntryId, upsertVerificationEntry } from './verification-model';
import type { VerificationRequirement } from './verification-model';
import { FULL_GATE_REQUIREMENT_ID, VERIFICATION_RESET_VERB } from './verification-requirements';
import {
  BASELINE_FILES,
  FULL_GATE_RUN,
  HERDR_FILE,
  LIFECYCLE_FILE,
  PLAN_REQUIREMENT,
  assert,
  assertThrows,
  entry,
  revision,
  seeded,
  staleLedger
} from './verification-self-test-fixtures';
import { runVerificationEconomySelfTests } from './verification-economy-self-test';
import { runVerificationStoreSelfTests } from './verification-store-self-test';
import { runVerificationLayoutSelfTests } from './verification-layout-self-test';
import { runVerificationRequirementSelfTests } from './verification-requirements-self-test';
import { runRevisionAwareGateSelfTests } from './verification-revision-gate-self-test';

function runCodecSelfTests(): void {
  const ledger = seeded(
    [{ requirementId: PLAN_REQUIREMENT.id }, { ...FULL_GATE_RUN, exitCode: 1 }],
    [PLAN_REQUIREMENT]
  );
  const withSelfCheck: VerificationLedger = {
    ...ledger,
    qualitySelfCheck: {
      standardHash: contentDigest(Buffer.from('standards', 'utf8')),
      measuredAt: '2026-08-09T10:05:00.000Z',
      evidencePath: 'issues/open/sample/implementation/plan.md',
      findingIds: ['AQ-COMPLEXITY-01']
    }
  };
  const rendered = renderVerificationLedger(withSelfCheck);
  const parsed = parseVerificationLedger(rendered, 'issue%3Asample.json');
  assert(JSON.stringify(parsed) === JSON.stringify(withSelfCheck), 'expected a codec round trip');
  assert(renderVerificationLedger(parsed) === rendered, 'expected a byte-identical re-render');
  assert(parsed.headCommit === undefined, 'expected no head commit while head equals base');

  const json = JSON.parse(rendered) as Record<string, unknown>;
  assertThrows(() => parseVerificationLedger(JSON.stringify({ ...json, extra: 1 }), 'l.json'), 'unexpected fields');

  // A store written under the older protocol is refused by name, and the refusal states the one
  // verb that accepts it — reset, never migration.
  assertThrows(
    () => parseVerificationLedger(JSON.stringify({ ...json, protocol: 'verification-ledger/v1' }), 'l.json'),
    `expected one of ${VERIFICATION_LEDGER_PROTOCOLS.join(', ')}`
  );
  assertThrows(
    () => parseVerificationLedger(JSON.stringify({ ...json, protocol: 'verification-ledger/v1' }), 'l.json'),
    VERIFICATION_RESET_VERB
  );
  assertThrows(
    () =>
      parseVerificationLedger(
        JSON.stringify({ ...json, certificates: [ledger.certificates[0], ledger.certificates[0]] }),
        'l.json'
      ),
    'duplicate certificate ids'
  );
  assertThrows(
    () =>
      parseVerificationLedger(
        JSON.stringify({ ...json, requirements: [{ ...PLAN_REQUIREMENT, source: 'full-gate' }] }),
        'l.json'
      ),
    'the full-gate requirement is implicit and never stored'
  );
  assertThrows(
    () => parseVerificationLedger(JSON.stringify({ ...json, requirements: [] }), 'l.json'),
    'cites unregistered requirement ids'
  );
  assertThrows(
    () =>
      parseVerificationLedger(
        JSON.stringify({ ...json, qualitySelfCheck: { ...withSelfCheck.qualitySelfCheck, findingIds: ['nope-1'] } }),
        'l.json'
      ),
    'expected AQ-<DIMENSION>-<NN> ids'
  );
  assertThrows(
    () =>
      parseVerificationLedger(
        JSON.stringify({
          ...json,
          certificates: [{ ...ledger.certificates[0], requirementId: FULL_GATE_REQUIREMENT_ID }]
        }),
        'l.json'
      ),
    'only full-tier certificates may answer it'
  );
}

// A fresh entry carrying a stale reason, a stale entry carrying none, and a tier that disagrees with
// its declared coverage are the three records that would let stale evidence read as fresh.
function runInvariantSelfTests(): void {
  const ledger = seeded([{}]);
  const rendered = JSON.parse(renderVerificationLedger(ledger)) as { certificates: Record<string, unknown>[] };
  const withEntry = (patch: Record<string, unknown>): string =>
    JSON.stringify({ ...rendered, certificates: [{ ...rendered.certificates[0], ...patch }] });

  assertThrows(
    () => parseVerificationLedger(withEntry({ staleReason: 'diff-fingerprint-changed' }), 'l.json'),
    'a fresh entry states no stale reason'
  );
  assertThrows(() => parseVerificationLedger(withEntry({ freshness: 'stale' }), 'l.json'), 'states why it went stale');
  assertThrows(
    () => parseVerificationLedger(withEntry({ tier: 'full' }), 'l.json'),
    'full-tier verification entry covers the repository'
  );
  assertThrows(
    () => parseVerificationLedger(withEntry({ coveredPaths: [] }), 'l.json'),
    'must declare the paths its command exercises'
  );
  assertThrows(
    () => upsertVerificationEntry({ ledger, entry: entry({ tier: 'full', coveredPaths: ['herdr/'] }) }),
    'covers the repository'
  );
}

function runCoverageSelfTests(): void {
  assert(verificationCovers({ tier: 'full', coveredPaths: [] }, HERDR_FILE), 'expected a full run to cover everything');
  assert(
    verificationCovers({ tier: 'focused', coveredPaths: ['issues/.scripts/lifecycle/'] }, LIFECYCLE_FILE),
    'expected a directory prefix to cover a file under it'
  );
  assert(
    !verificationCovers(
      { tier: 'focused', coveredPaths: ['issues/.scripts/lifecycle'] },
      'issues/.scripts/lifecycle-x.ts'
    ),
    'expected a prefix to match on the path separator, not on the character'
  );
  assert(
    verificationCovers({ tier: 'affected', coveredPaths: [HERDR_FILE] }, HERDR_FILE),
    'expected an exact file to cover itself'
  );

  const edited = [
    { ...BASELINE_FILES[0], contentHash: contentDigest(Buffer.from('edited', 'utf8')) },
    BASELINE_FILES[1]
  ];
  assert(
    changedPathsSince(BASELINE_FILES, edited).join(',') === LIFECYCLE_FILE,
    'expected an in-place edit to appear in the delta under the same path'
  );
  assert(
    changedPathsSince(BASELINE_FILES, BASELINE_FILES).length === 0,
    'expected an unchanged revision to have no delta'
  );
  assert(
    changedPathsSince(BASELINE_FILES, [BASELINE_FILES[0]]).join(',') === HERDR_FILE,
    'expected a reverted file to appear in the delta'
  );
}

interface StaleCase {
  label: string;
  revision: VerificationRevision;
  expected: readonly string[];
}

function staleCases(): readonly StaleCase[] {
  const edited = [
    { ...BASELINE_FILES[0], contentHash: contentDigest(Buffer.from('edited', 'utf8')) },
    BASELINE_FILES[1]
  ];
  return [
    { label: 'proportional diff', revision: revision({ changedFiles: edited }), expected: ['V-01', 'V-03'] },
    {
      label: 'plan requirements',
      revision: revision({ planRequirementsChanged: true }),
      expected: ['V-01', 'V-02', 'V-03']
    },
    { label: 'environment', revision: revision({ environmentFingerprint: 'env-2' }), expected: ['V-02'] },
    {
      label: 'command definition',
      revision: revision({ commandDigests: { 'bun run quality': 'cmd-2' } }),
      expected: ['V-03']
    },
    { label: 'coverage challenge', revision: revision({ coverageChallengedEntryIds: ['V-02'] }), expected: ['V-02'] }
  ];
}

function runFreshnessSelfTests(): void {
  for (const testCase of staleCases()) {
    const result = reviseVerificationLedger({ ledger: staleLedger(), revision: testCase.revision });
    const staled = result.staled.map((mark) => mark.entryId).sort();
    assert(
      staled.join(',') === [...testCase.expected].sort().join(','),
      `${testCase.label}: expected ${JSON.stringify(testCase.expected)}, got ${JSON.stringify(staled)}`
    );
  }

  // The payload trigger needs a ledger that already recorded a payload hash: a first statement of one
  // is not evidence that anything changed.
  const withPayload: VerificationLedger = { ...staleLedger(), payloadHash: 'payload-1' };
  assert(
    reviseVerificationLedger({ ledger: withPayload, revision: revision({ payloadHash: 'payload-1' }) }).staled
      .length === 0,
    'expected an unchanged payload hash to invalidate nothing'
  );
  assert(
    reviseVerificationLedger({ ledger: withPayload, revision: revision({ payloadHash: 'payload-2' }) }).staled
      .length === 3,
    'expected a regenerated payload to invalidate the whole ledger'
  );

  const unchanged = reviseVerificationLedger({ ledger: staleLedger(), revision: revision() });
  assert(unchanged.staled.length === 0, 'expected an unchanged revision to invalidate nothing');
  assert(
    renderVerificationLedger(unchanged.ledger) === renderVerificationLedger(staleLedger()),
    'expected a revision that invalidated nothing to produce no diff'
  );
}

function runProportionalSelfTests(): void {
  const herdrEdit = [BASELINE_FILES[0], { ...BASELINE_FILES[1], contentHash: contentDigest(Buffer.from('x', 'utf8')) }];
  const result = reviseVerificationLedger({ ledger: staleLedger(), revision: revision({ changedFiles: herdrEdit }) });
  const survivor = result.ledger.certificates.find((candidate) => candidate.id === 'V-01');
  assert(survivor?.freshness === 'fresh', 'expected an unrelated file change to leave a focused result fresh');
  assert(
    result.ledger.certificates.find((candidate) => candidate.id === 'V-02')?.staleReason === 'diff-fingerprint-changed',
    'expected the covering focused result to go stale'
  );
  assert(
    result.ledger.certificates.find((candidate) => candidate.id === 'V-03')?.freshness === 'stale',
    'expected any change to invalidate the full suite'
  );

  // The earliest cause is the one a reviewer has to answer, so a later revision never re-attributes it.
  const again = reviseVerificationLedger({
    ledger: result.ledger,
    revision: revision({ planRequirementsChanged: true })
  });
  assert(
    again.ledger.certificates.find((candidate) => candidate.id === 'V-02')?.staleReason === 'diff-fingerprint-changed',
    'expected an already-stale entry to keep its first reason'
  );
  assert(
    again.staled.map((mark) => mark.entryId).join(',') === 'V-01',
    'expected only the still-fresh entry to be marked'
  );
}

// The guard now refuses rather than reports, and it finds the prior pass through the full-gate
// requirement's certificate — so a repeat spelled with a different command string is still a repeat.
function runGuardSelfTests(): void {
  const passing = seeded([FULL_GATE_RUN]);
  const guard = (ledger: VerificationLedger, reason?: 'flake-confirmation'): string =>
    fullSuiteRepeatGuard({ ledger, tier: 'full', ...(reason === undefined ? {} : { reason }) }).kind;

  assert(guard(seeded([])) === 'first-full-run', 'expected an empty ledger to report a first full run');
  assert(guard(passing) === 'unjustified-repeat', 'expected a repeat without a reason to be refused');
  assert(guard(passing, 'flake-confirmation') === 'repeat-with-reason', 'expected a cited repeat to be justified');
  assert(
    fullSuiteRepeatGuard({ ledger: passing, tier: 'focused' }).kind === 'not-full-tier',
    'expected the guard to stand down below the full tier'
  );
  assert(
    guard(seeded([{ ...FULL_GATE_RUN, command: 'bun run quality:maintainer' }])) === 'unjustified-repeat',
    'expected a differently spelled full run to count as the same satisfied gate'
  );

  const failed = seeded([{ ...FULL_GATE_RUN, exitCode: 1 }]);
  assert(guard(failed) === 'first-full-run', 'expected a failed prior run not to count as a pass to reuse');
  const staled = reviseVerificationLedger({ ledger: passing, revision: revision({ planRequirementsChanged: true }) });
  assert(guard(staled.ledger) === 'first-full-run', 'expected a stale prior run not to count as a pass to reuse');
}

function runMergeGateSelfTests(): void {
  assert(verificationMergeGate(seeded([])).kind === 'blocked', 'expected an empty ledger to block the merge gate');
  assert(
    verificationMergeGate(seeded([{}])).kind === 'blocked',
    'expected focused evidence alone to block the merge gate'
  );
  const satisfied = verificationMergeGate(seeded([FULL_GATE_RUN]));
  assert(satisfied.kind === 'satisfied' && satisfied.command === 'bun run quality', 'expected a fresh pass to satisfy');
  const failed = verificationMergeGate(seeded([{ ...FULL_GATE_RUN, exitCode: 1 }]));
  assert(failed.kind === 'blocked' && failed.reason === 'failed-full-entry', 'expected a failing full run to block');
  const stale = verificationMergeGate(
    reviseVerificationLedger({ ledger: seeded([FULL_GATE_RUN]), revision: revision({ planRequirementsChanged: true }) })
      .ledger
  );
  assert(stale.kind === 'blocked' && stale.reason === 'stale-full-entry', 'expected a stale full run to block');
}

// Obligations are `requirements - fresh passing certificates`, so the list is bounded by the
// requirement set no matter what the certificate history looks like. `full` is deliberately exempt
// from the risk reason — it covers the repository, so every risky path is inside it and marking it
// would make the reuse rule mean "always rerun everything".
function runObligationSelfTests(): void {
  const owed = (
    overrides: Partial<Omit<VerificationEntry, 'id'>>,
    riskyPaths: readonly string[] = []
  ): string | undefined =>
    verificationEvidenceSummary({
      ledger: seeded([{ ...overrides, requirementId: PLAN_REQUIREMENT.id }, FULL_GATE_RUN], [PLAN_REQUIREMENT]),
      riskyPaths
    }).reproduce.find((obligation) => obligation.requirementId === PLAN_REQUIREMENT.id)?.reason;

  assert(owed({}) === undefined, 'expected a fresh passing certificate away from risk to satisfy its requirement');
  assert(
    owed({ freshness: 'stale', staleReason: 'diff-fingerprint-changed' }) === 'stale-evidence',
    'expected an expired certificate to reopen its requirement'
  );
  assert(owed({ exitCode: 1 }) === 'recorded-failure', 'expected a recorded failure to be reproduced');
  assert(
    owed({ freshness: 'stale', staleReason: 'coverage-challenged' }) === 'coverage-challenged',
    'expected a challenged certificate to dispute rather than merely reopen'
  );
  assert(
    owed({}, [LIFECYCLE_FILE]) === 'risk-critical-surface',
    'expected a requirement covering a risk-critical surface to be reproduced anyway'
  );
  assert(
    owed({}, [HERDR_FILE]) === undefined,
    'expected a risk-critical surface outside the requirement coverage to leave it satisfied'
  );

  const unmatched = verificationEvidenceSummary({ ledger: seeded([{}, FULL_GATE_RUN]), riskyPaths: [] });
  assert(
    unmatched.satisfied.join(',') === FULL_GATE_REQUIREMENT_ID && unmatched.reproduce.length === 0,
    'expected a certificate answering no requirement to create no obligation'
  );
  assert(
    verificationEvidenceSummary({ ledger: seeded([]), riskyPaths: [LIFECYCLE_FILE] })
      .reproduce.map((obligation) => `${obligation.requirementId}:${obligation.reason}`)
      .join(',') === `${FULL_GATE_REQUIREMENT_ID}:no-certificate`,
    'expected the implicit full gate to be the one obligation of an empty ledger'
  );

  const summary = verificationEvidenceSummary({ ledger: staleLedger(), riskyPaths: [] });
  assert(summary.mergeGate.kind === 'satisfied', 'expected the summary to carry the one merge-gate expression');
}

// The property the inversion exists for: obligations do not grow with history. Eight expired
// variants of one command and two registered requirements still owe only the three requirements
// including the implicit gate, and the list names
// requirement ids rather than certificate ids.
function runObligationBoundSelfTests(): void {
  const variants = Array.from({ length: 8 }, (_, index) => ({
    command: `bun test ./tests/lifecycle --variant-${index}`,
    freshness: 'stale' as const,
    staleReason: 'diff-fingerprint-changed' as const,
    requirementId: PLAN_REQUIREMENT.id
  }));
  const second: VerificationRequirement = { ...PLAN_REQUIREMENT, id: 'R-02', command: 'bun run lint' };
  const ledger = seeded(variants, [PLAN_REQUIREMENT, second]);
  const summary = verificationEvidenceSummary({ ledger, riskyPaths: [] });
  assert(
    ledger.certificates.length === variants.length,
    `expected the fixture to carry ${variants.length} certificates, got ${ledger.certificates.length}`
  );
  assert(
    summary.reproduce.length === 3,
    `expected obligations to stay at |requirements|, got ${summary.reproduce.length}`
  );
  assert(
    summary.reproduce.every((obligation) => obligation.requirementId.startsWith('R-')),
    'expected the reproduce list to name requirement ids, never certificate ids'
  );

  const walkthrough = verificationEvidenceSummary({
    ledger: seeded(variants, [PLAN_REQUIREMENT]),
    riskyPaths: []
  });
  assert(
    walkthrough.reproduce.length === 2,
    `expected eight stale certificates and two total requirements to report two obligations, got ${walkthrough.reproduce.length}`
  );
}

// The C-fix path end to end, on the pure primitives the repair pass drives: a repair invalidates
// proportionally, the previously failed gate stays on the reproduction list, rerunning the repair's
// own focused check supersedes it, and the merge gate stays blocked until the full suite is rerun.
function runCfixSelfTests(): void {
  const before = seeded(
    [{ requirementId: PLAN_REQUIREMENT.id }, { ...FULL_GATE_RUN, exitCode: 1 }],
    [PLAN_REQUIREMENT]
  );
  assert(
    verificationEvidenceSummary({ ledger: before, riskyPaths: [] })
      .reproduce.map((obligation) => `${obligation.requirementId}:${obligation.reason}`)
      .join(',') === `${FULL_GATE_REQUIREMENT_ID}:recorded-failure`,
    "expected a red gate to be the repair pass's first reproduction obligation"
  );

  const repaired = [
    { ...BASELINE_FILES[0], contentHash: contentDigest(Buffer.from('repaired', 'utf8')) },
    BASELINE_FILES[1]
  ];
  const after = reviseVerificationLedger({ ledger: before, revision: revision({ changedFiles: repaired }) });
  assert(
    after.staled.map((mark) => mark.entryId).join(',') === 'V-01,V-02',
    'expected the repair to invalidate the covering focused result and the full suite'
  );
  const staleSummary = verificationEvidenceSummary({ ledger: after.ledger, riskyPaths: [] });
  assert(
    staleSummary.reproduce.map((obligation) => obligation.reason).join(',') === 'stale-evidence,stale-evidence',
    'expected both invalidated requirements to be reproduced before either is cited'
  );

  const rerun = upsertVerificationEntry({
    ledger: after.ledger,
    entry: entry({ purpose: 'C-fix repair recheck', requirementId: PLAN_REQUIREMENT.id })
  });
  assert(
    rerun.entry.id === 'V-01' && rerun.ledger.certificates.length === 2,
    'expected the rerun to supersede in place'
  );
  const partial = verificationEvidenceSummary({ ledger: rerun.ledger, riskyPaths: [] });
  assert(
    partial.reproduce.map((obligation) => obligation.requirementId).join(',') === FULL_GATE_REQUIREMENT_ID,
    'expected only the untouched full gate to remain outstanding after the focused rerun'
  );
  assert(
    partial.mergeGate.kind === 'blocked' && partial.mergeGate.reason === 'stale-full-entry',
    'expected focused repair evidence never to satisfy the merge gate on its own'
  );
  const merged = upsertVerificationEntry({
    ledger: rerun.ledger,
    entry: entry({ ...FULL_GATE_RUN, rerunReason: 'diff-changed' })
  });
  assert(
    verificationEvidenceSummary({ ledger: merged.ledger, riskyPaths: [] }).mergeGate.kind === 'satisfied',
    'expected a rerun full suite against the repaired revision to restore the merge gate'
  );
}

// The audit sidecar is written beside the ledger and read by nobody who decides anything. Stated as
// a source assertion because it is the kind of boundary a later convenience import silently erases.
function runAuditIsolationSelfTests(): void {
  const decisionModules = ['verification-freshness.ts', 'verification-requirements.ts'];
  for (const moduleName of decisionModules) {
    const source = fs.readFileSync(path.join(import.meta.dir, moduleName), 'utf8');
    assert(
      !source.includes('verification-audit'),
      `expected ${moduleName} to reach no audit reader; obligations are derived from the ledger alone`
    );
  }
}

function runIdentitySelfTests(): void {
  assert(nextVerificationEntryId([]) === 'V-01', 'expected the first entry id');
  const ledger = seeded([{}, FULL_GATE_RUN]);
  assert(
    ledger.certificates.map((candidate) => candidate.id).join(',') === 'V-01,V-02',
    'expected sequential certificate ids'
  );
  const rerun = upsertVerificationEntry({ ledger, entry: entry({ exitCode: 1, purpose: 'edit-loop rerun' }) });
  assert(rerun.entry.id === 'V-01', 'expected a rerun of one identity to keep its id');
  assert(rerun.ledger.certificates.length === 2, 'expected a rerun to supersede rather than accumulate');
  assert(
    rerun.ledger.certificates[0].purpose === 'edit-loop rerun',
    'expected the rerun to replace the superseded result'
  );
}

export function runVerificationSelfTest(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verification-'));
  try {
    runCodecSelfTests();
    runInvariantSelfTests();
    runCoverageSelfTests();
    runFreshnessSelfTests();
    runProportionalSelfTests();
    runGuardSelfTests();
    runMergeGateSelfTests();
    runObligationSelfTests();
    runObligationBoundSelfTests();
    runVerificationEconomySelfTests();
    runVerificationRequirementSelfTests();
    runAuditIsolationSelfTests();
    runCfixSelfTests();
    runRevisionAwareGateSelfTests(root);
    runIdentitySelfTests();
    runVerificationStoreSelfTests(root);
    runVerificationLayoutSelfTests(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

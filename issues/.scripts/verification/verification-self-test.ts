#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { contentDigest } from '../task-recovery/recovery-fingerprint';
import { parseVerificationLedger, renderVerificationLedger } from './verification-codec';
import {
  assessFullSuiteRun,
  changedPathsSince,
  reviseVerificationLedger,
  verificationCovers,
  verificationEvidenceSummary,
  verificationMergeGate,
  verificationReproductionReason
} from './verification-freshness';
import type { VerificationEntry, VerificationLedger, VerificationRevision } from './verification-model';
import { nextVerificationEntryId, upsertVerificationEntry } from './verification-model';
import {
  BASELINE_FILES,
  HERDR_FILE,
  LIFECYCLE_FILE,
  assert,
  assertThrows,
  entry,
  revision,
  seeded,
  staleLedger
} from './verification-self-test-fixtures';
import type { VerificationRunnerEffects } from './verification-runner';
import { runVerification } from './verification-runner';
import {
  clearVerificationLedger,
  readVerificationLedger,
  recordVerificationQualitySelfCheck,
  verificationOutputPath
} from './verification-store';
import { runVerificationLayoutSelfTests } from './verification-layout-self-test';

function runCodecSelfTests(): void {
  const ledger = seeded([
    {},
    { command: 'bun run quality', tier: 'full', coveredPaths: [], purpose: 'pre-merge gate', exitCode: 1 }
  ]);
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
  assertThrows(
    () => parseVerificationLedger(JSON.stringify({ ...json, protocol: 'verification-ledger/v2' }), 'l.json'),
    'expected verification-ledger/v1'
  );
  assertThrows(
    () =>
      parseVerificationLedger(JSON.stringify({ ...json, entries: [ledger.entries[0], ledger.entries[0]] }), 'l.json'),
    'duplicate entry ids'
  );
  assertThrows(
    () =>
      parseVerificationLedger(
        JSON.stringify({ ...json, qualitySelfCheck: { ...withSelfCheck.qualitySelfCheck, findingIds: ['nope-1'] } }),
        'l.json'
      ),
    'expected AQ-<DIMENSION>-<NN> ids'
  );
}

// A fresh entry carrying a stale reason, a stale entry carrying none, and a tier that disagrees with
// its declared coverage are the three records that would let stale evidence read as fresh.
function runInvariantSelfTests(): void {
  const ledger = seeded([{}]);
  const rendered = JSON.parse(renderVerificationLedger(ledger)) as { entries: Record<string, unknown>[] };
  const withEntry = (patch: Record<string, unknown>): string =>
    JSON.stringify({ ...rendered, entries: [{ ...rendered.entries[0], ...patch }] });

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
  const survivor = result.ledger.entries.find((candidate) => candidate.id === 'V-01');
  assert(survivor?.freshness === 'fresh', 'expected an unrelated file change to leave a focused result fresh');
  assert(
    result.ledger.entries.find((candidate) => candidate.id === 'V-02')?.staleReason === 'diff-fingerprint-changed',
    'expected the covering focused result to go stale'
  );
  assert(
    result.ledger.entries.find((candidate) => candidate.id === 'V-03')?.freshness === 'stale',
    'expected any change to invalidate the full suite'
  );

  // The earliest cause is the one a reviewer has to answer, so a later revision never re-attributes it.
  const again = reviseVerificationLedger({
    ledger: result.ledger,
    revision: revision({ planRequirementsChanged: true })
  });
  assert(
    again.ledger.entries.find((candidate) => candidate.id === 'V-02')?.staleReason === 'diff-fingerprint-changed',
    'expected an already-stale entry to keep its first reason'
  );
  assert(
    again.staled.map((mark) => mark.entryId).join(',') === 'V-01',
    'expected only the still-fresh entry to be marked'
  );
}

function runGuardSelfTests(): void {
  const passing = seeded([{ command: 'bun run quality', tier: 'full', coveredPaths: [], purpose: 'pre-merge gate' }]);
  const guard = (ledger: VerificationLedger, reason?: 'flake-confirmation'): string =>
    assessFullSuiteRun({
      ledger,
      command: 'bun run quality',
      cwd: 'issues/.scripts',
      tier: 'full',
      ...(reason === undefined ? {} : { reason })
    }).kind;

  assert(guard(seeded([])) === 'first-full-run', 'expected an empty ledger to report a first full run');
  assert(guard(passing) === 'unjustified-repeat', 'expected a repeat without a reason to be recorded as unjustified');
  assert(guard(passing, 'flake-confirmation') === 'repeat-with-reason', 'expected a cited repeat to be justified');
  assert(
    assessFullSuiteRun({ ledger: passing, command: 'bun test', cwd: 'issues/.scripts', tier: 'focused' }).kind ===
      'not-full-tier',
    'expected the guard to stand down below the full tier'
  );

  const failed = seeded([
    { command: 'bun run quality', tier: 'full', coveredPaths: [], purpose: 'pre-merge gate', exitCode: 1 }
  ]);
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
  const full = { command: 'bun run quality', tier: 'full', coveredPaths: [], purpose: 'pre-merge gate' } as const;
  const satisfied = verificationMergeGate(seeded([full]));
  assert(satisfied.kind === 'satisfied' && satisfied.command === 'bun run quality', 'expected a fresh pass to satisfy');
  const failed = verificationMergeGate(seeded([{ ...full, exitCode: 1 }]));
  assert(failed.kind === 'blocked' && failed.reason === 'failed-full-entry', 'expected a failing full run to block');
  const stale = verificationMergeGate(
    reviseVerificationLedger({ ledger: seeded([full]), revision: revision({ planRequirementsChanged: true }) }).ledger
  );
  assert(stale.kind === 'blocked' && stale.reason === 'stale-full-entry', 'expected a stale full run to block');
}

// The reuse half of the contract: which recorded results a consumer may take as given. `full` is
// deliberately exempt from the risk reason — it covers the repository, so every risky path is inside
// it and marking it would make the reuse rule mean "always rerun everything".
function runReuseSelfTests(): void {
  const reason = (
    overrides: Partial<Omit<VerificationEntry, 'id'>>,
    riskyPaths: readonly string[] = []
  ): string | undefined => verificationReproductionReason({ entry: { id: 'V-01', ...entry(overrides) }, riskyPaths });

  assert(reason({}) === undefined, 'expected a fresh passing result away from risk to be reusable');
  assert(reason({ freshness: 'stale' }) === 'stale-evidence', 'expected a stale result to be unreusable');
  assert(reason({ exitCode: 1 }) === 'recorded-failure', 'expected a recorded failure to be reproduced');
  assert(
    reason({}, [LIFECYCLE_FILE]) === 'risk-critical-surface',
    'expected a fresh result covering a risk-critical surface to be reproduced anyway'
  );
  assert(
    reason({}, [HERDR_FILE]) === undefined,
    'expected a risk-critical surface outside the entry coverage to leave it reusable'
  );
  assert(
    reason({ tier: 'full', coveredPaths: [] }, [LIFECYCLE_FILE]) === undefined,
    'expected the full suite to be exempt from the risk reason'
  );
  assert(
    reason({ freshness: 'stale', exitCode: 1 }) === 'stale-evidence',
    'expected the reasons to be reported in their declared order'
  );

  const summary = verificationEvidenceSummary({ ledger: staleLedger(), riskyPaths: [] });
  assert(
    summary.freshEntryIds.join(',') === 'V-01,V-02,V-03' && summary.staleEntryIds.length === 0,
    'expected a fresh ledger to split entirely to the fresh side'
  );
  assert(summary.mergeGate.kind === 'satisfied', 'expected the summary to carry the one merge-gate expression');
}

// The C-fix path end to end, on the pure primitives the repair pass drives: a repair invalidates
// proportionally, the previously failed gate stays on the reproduction list, rerunning the repair's
// own focused check supersedes it, and the merge gate stays blocked until the full suite is rerun.
function runCfixSelfTests(): void {
  const failedGate = { command: 'bun run quality', tier: 'full', coveredPaths: [], purpose: 'pre-merge gate' } as const;
  const before = seeded([{}, { ...failedGate, exitCode: 1 }]);
  assert(
    verificationEvidenceSummary({ ledger: before, riskyPaths: [] })
      .reproduce.map((mark) => `${mark.entryId}:${mark.reason}`)
      .join(',') === 'V-02:recorded-failure',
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
    staleSummary.reproduce.map((mark) => mark.reason).join(',') === 'stale-evidence,stale-evidence',
    'expected both invalidated entries to be reproduced before either is cited'
  );

  const rerun = upsertVerificationEntry({ ledger: after.ledger, entry: entry({ purpose: 'C-fix repair recheck' }) });
  assert(rerun.entry.id === 'V-01' && rerun.ledger.entries.length === 2, 'expected the rerun to supersede in place');
  const partial = verificationEvidenceSummary({ ledger: rerun.ledger, riskyPaths: [] });
  assert(
    partial.reproduce.map((mark) => mark.entryId).join(',') === 'V-02',
    'expected only the untouched full gate to remain outstanding after the focused rerun'
  );
  assert(
    partial.mergeGate.kind === 'blocked' && partial.mergeGate.reason === 'stale-full-entry',
    'expected focused repair evidence never to satisfy the merge gate on its own'
  );
  const merged = upsertVerificationEntry({
    ledger: rerun.ledger,
    entry: entry({ ...failedGate, rerunReason: 'diff-changed' })
  });
  assert(
    verificationEvidenceSummary({ ledger: merged.ledger, riskyPaths: [] }).mergeGate.kind === 'satisfied',
    'expected a rerun full suite against the repaired revision to restore the merge gate'
  );
}

function runIdentitySelfTests(): void {
  assert(nextVerificationEntryId([]) === 'V-01', 'expected the first entry id');
  const ledger = seeded([{}, { command: 'bun run quality', tier: 'full', coveredPaths: [], purpose: 'gate' }]);
  assert(ledger.entries.map((candidate) => candidate.id).join(',') === 'V-01,V-02', 'expected sequential entry ids');
  const rerun = upsertVerificationEntry({ ledger, entry: entry({ exitCode: 1, purpose: 'edit-loop rerun' }) });
  assert(rerun.entry.id === 'V-01', 'expected a rerun of one identity to keep its id');
  assert(rerun.ledger.entries.length === 2, 'expected a rerun to supersede rather than accumulate');
  assert(rerun.ledger.entries[0].purpose === 'edit-loop rerun', 'expected the rerun to replace the superseded result');
}

function fakeEffects(exitCode: number, output: string): VerificationRunnerEffects {
  return {
    runCommand: () => ({
      exitCode,
      output,
      startedAt: '2026-08-09T11:00:00.000Z',
      completedAt: '2026-08-09T11:04:00.000Z'
    }),
    environmentFingerprint: () => 'env-1'
  };
}

function runStoreSelfTests(controlRoot: string): void {
  const targetKey = 'series:optimization:17';
  const request = {
    controlRoot,
    targetKey,
    revision: revision(),
    command: 'bun run quality',
    cwd: 'issues/.scripts',
    tier: 'full' as const,
    purpose: 'pre-merge gate',
    checklistIds: ['C7'],
    coveredPaths: []
  };
  assert(
    readVerificationLedger({ controlRoot, targetKey }) === undefined,
    'expected no ledger before the first record'
  );

  const failed = runVerification({ ...request, effects: fakeEffects(1, 'FAIL log line') });
  assert(failed.guard.kind === 'first-full-run', 'expected the first full run to report as such');
  assert(failed.entry.outputPath !== undefined, 'expected failed output to be preserved to a file');
  const outputPath = verificationOutputPath(controlRoot, targetKey, failed.entry.id);
  assert(fs.readFileSync(outputPath, 'utf8') === 'FAIL log line', 'expected the preserved output to hold the log');
  assert(
    failed.entry.outputDigest === contentDigest(Buffer.from('FAIL log line', 'utf8')),
    'expected the digest to cover exactly the preserved bytes'
  );

  const passed = runVerification({ ...request, effects: fakeEffects(0, 'ok') });
  assert(passed.guard.kind === 'first-full-run', 'expected a failed prior run not to make the rerun a duplicate');
  assert(passed.entry.id === failed.entry.id, 'expected the rerun to supersede the failed entry');
  assert(passed.entry.outputPath === undefined, 'expected a passing command to leave its digest only');
  assert(!fs.existsSync(outputPath), "expected the superseded failure's log not to survive under a live entry id");

  const duplicate = runVerification({ ...request, effects: fakeEffects(0, 'ok') });
  assert(duplicate.guard.kind === 'unjustified-repeat', 'expected an uncited second full pass to be recorded');
  const cited = runVerification({ ...request, rerunReason: 'flake-confirmation', effects: fakeEffects(0, 'ok') });
  assert(cited.guard.kind === 'repeat-with-reason', 'expected a cited second full pass to carry its reason');
  assert(cited.entry.rerunReason === 'flake-confirmation', 'expected the reason to be recorded on the entry');

  const stored = readVerificationLedger({ controlRoot, targetKey });
  if (stored === undefined) throw new Error('verification self-test: expected a stored ledger');
  assert(stored.entries.length === 1, 'expected one entry per identity after four runs');
  assert(verificationMergeGate(stored).kind === 'satisfied', 'expected a fresh passing full run to satisfy the gate');
}

function runQualitySelfCheckSelfTests(controlRoot: string): void {
  const targetKey = 'issue:self-check';
  const selfCheck = {
    standardHash: contentDigest(Buffer.from('standards', 'utf8')),
    measuredAt: '2026-08-09T12:00:00.000Z',
    evidencePath: 'issues/open/self-check/implementation/plan.md',
    findingIds: ['AQ-COMPLEXITY-01', 'AQ-DRY-02']
  };
  const first = recordVerificationQualitySelfCheck({
    controlRoot,
    targetKey,
    revision: revision(),
    qualitySelfCheck: selfCheck
  });
  assert(first.ledger.qualitySelfCheck?.findingIds.length === 2, 'expected the evidence set to be recorded');
  const same = reviseVerificationLedger({ ledger: first.ledger, revision: revision() });
  assert(same.ledger.qualitySelfCheck !== undefined, 'expected the evidence set to survive its own revision');

  const edited = [
    { ...BASELINE_FILES[0], contentHash: contentDigest(Buffer.from('edited', 'utf8')) },
    BASELINE_FILES[1]
  ];
  const next = reviseVerificationLedger({ ledger: first.ledger, revision: revision({ changedFiles: edited }) });
  assert(next.ledger.qualitySelfCheck === undefined, 'expected a new diff revision to drop the prior evidence set');
}

function runClearSelfTests(controlRoot: string): void {
  const run = (targetKey: string): void => {
    runVerification({
      controlRoot,
      targetKey,
      revision: revision(),
      command: 'bun run quality',
      cwd: 'issues/.scripts',
      tier: 'full',
      purpose: 'pre-merge gate',
      checklistIds: [],
      coveredPaths: [],
      effects: fakeEffects(1, 'FAIL')
    });
  };
  run('series:optimization:17');
  run('series:optimization:18');
  run('issue:standalone');

  assert(
    clearVerificationLedger({ controlRoot, targetKey: 'issue:never-ran' }).outcome === 'absent',
    'expected an unknown target to report absent'
  );
  const cleared = clearVerificationLedger({ controlRoot, targetKey: 'series:optimization:17' });
  assert(cleared.outcome === 'cleared', 'expected a present target to report cleared');
  assert(
    cleared.removed.length === 2,
    `expected the ledger and its output to be reported, got ${cleared.removed.length}`
  );
  assert(
    readVerificationLedger({ controlRoot, targetKey: 'series:optimization:17' }) === undefined,
    'expected the cleared ledger to be gone'
  );
  assert(
    readVerificationLedger({ controlRoot, targetKey: 'series:optimization:18' }) !== undefined,
    'expected a sibling series leaf to keep its ledger'
  );
  assert(
    readVerificationLedger({ controlRoot, targetKey: 'issue:standalone' }) !== undefined,
    'expected an unrelated standalone target to keep its ledger'
  );
  assert(
    clearVerificationLedger({ controlRoot, targetKey: 'series:optimization:17' }).outcome === 'absent',
    'expected a second consecutive clear to report absent'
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
    runReuseSelfTests();
    runCfixSelfTests();
    runIdentitySelfTests();
    runStoreSelfTests(path.join(root, 'store'));
    runQualitySelfCheckSelfTests(path.join(root, 'self-check'));
    runClearSelfTests(path.join(root, 'clear'));
    runVerificationLayoutSelfTests(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { contentDigest } from '../task-recovery/recovery-fingerprint';
import { reviseVerificationLedger, verificationEvidenceSummary, verificationMergeGate } from './verification-freshness';
import { verificationAuditPath } from './verification-audit';
import { FULL_GATE_REQUIREMENT_ID, VERIFICATION_RESET_VERB } from './verification-requirements';
import type { VerificationRanResult, VerificationRunRequest, VerificationRunnerEffects } from './verification-runner';
import { runVerification, verificationReceiptLines } from './verification-runner';
import {
  clearVerificationLedger,
  readVerificationLedger,
  recordVerificationEntry,
  recordVerificationQualitySelfCheck,
  registerStoredVerificationRequirement,
  resetVerificationLedger,
  retireStoredVerificationRequirement,
  reviseStoredVerificationLedger,
  verificationOutputPath,
  verificationTargetDirectory
} from './verification-store';
import {
  BASELINE_FILES,
  HERDR_FILE,
  LIFECYCLE_FILE,
  assert,
  assertThrows,
  edited,
  revision
} from './verification-self-test-fixtures';

const REQUIREMENT_DRAFT = {
  command: 'bun test ./tests/lifecycle',
  cwd: 'issues/.scripts',
  tier: 'affected' as const,
  source: 'plan' as const,
  coveredPaths: ['issues/.scripts/lifecycle/']
};

function fakeEffects(exitCode: number, output: string, beforeReturn: () => void = () => {}): VerificationRunnerEffects {
  return {
    runCommand: () => {
      beforeReturn();
      return {
        exitCode,
        output,
        startedAt: '2026-08-09T11:00:00.000Z',
        completedAt: '2026-08-09T11:04:00.000Z'
      };
    },
    environmentFingerprint: () => 'env-1'
  };
}

// The suites below measure recorded runs, so each states that it got one. A memoized skip reaching a
// suite that expects a certificate is a failure worth naming rather than a type cast.
function ran(request: Omit<VerificationRunRequest, 'memoize'>, memoize = true): VerificationRanResult {
  const result = runVerification({ ...request, memoize });
  if (result.kind !== 'ran') throw new Error(`verification self-test: expected a run, got ${result.kind}`);
  return result;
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

  const failed = ran({ ...request, effects: fakeEffects(1, 'FAIL log line') });
  assert(failed.guard.kind === 'first-full-run', 'expected the first full run to report as such');
  assert(failed.entry.outputPath !== undefined, 'expected failed output to be preserved to a file');
  const outputPath = verificationOutputPath(controlRoot, targetKey, failed.entry.id);
  assert(fs.readFileSync(outputPath, 'utf8') === 'FAIL log line', 'expected the preserved output to hold the log');
  assert(
    failed.entry.outputDigest === contentDigest(Buffer.from('FAIL log line', 'utf8')),
    'expected the digest to cover exactly the preserved bytes'
  );
  assert(
    verificationReceiptLines(failed).length === 3 &&
      verificationReceiptLines(failed).at(-1)?.startsWith('full output:') === true,
    'expected a short failure to render its output and the full log path'
  );

  const passed = ran({ ...request, effects: fakeEffects(0, 'ok') });
  assert(passed.guard.kind === 'first-full-run', 'expected a failed prior run not to make the rerun a duplicate');
  assert(passed.entry.id === failed.entry.id, 'expected the rerun to supersede the failed entry');
  assert(fs.readFileSync(outputPath, 'utf8') === 'ok', "expected a passing run's output to be preserved too");
  assert(
    passed.entry.requirementId === FULL_GATE_REQUIREMENT_ID,
    'expected a full-tier run to answer the implicit full-gate requirement'
  );
  assert(verificationReceiptLines(passed).length <= 10, 'expected a successful record receipt to stay within 10 lines');

  const longFailure = {
    ...failed,
    outcome: { ...failed.outcome, output: `${Array.from({ length: 80 }, (_, index) => `line-${index}`).join('\n')}\n` }
  };
  const failureReceipt = verificationReceiptLines(longFailure);
  assert(failureReceipt.length === 52, 'expected a failing receipt to carry 50 output lines plus its two labels');
  assert(
    failureReceipt[1] === 'line-30' && failureReceipt[50] === 'line-79',
    'expected the failure receipt to carry exactly the last 50 output lines'
  );
  assert(
    passed.obligationsBefore === 1 && passed.obligationsAfter === 0,
    `expected the receipt's obligation delta to be 1 -> 0, got ${passed.obligationsBefore} -> ${passed.obligationsAfter}`
  );

  // The guard blocks now: an uncited repeat never reaches the command.
  assertThrows(
    () => ran({ ...request, effects: fakeEffects(0, 'ok') }),
    'The full-gate requirement is already satisfied'
  );
  const cited = ran({ ...request, rerunReason: 'flake-confirmation', effects: fakeEffects(0, 'ok') });
  assert(cited.guard.kind === 'repeat-with-reason', 'expected a cited second full pass to carry its reason');
  assert(cited.entry.rerunReason === 'flake-confirmation', 'expected the reason to be recorded on the certificate');

  const stored = readVerificationLedger({ controlRoot, targetKey });
  if (stored === undefined) throw new Error('verification self-test: expected a stored ledger');
  assert(stored.certificates.length === 1, 'expected one certificate per identity after four runs');
  assert(verificationMergeGate(stored).kind === 'satisfied', 'expected a fresh passing full run to satisfy the gate');
  assert(
    fs
      .readFileSync(verificationAuditPath(verificationTargetDirectory(controlRoot, targetKey)), 'utf8')
      .trim()
      .split('\n').length === 3,
    'expected one audit line per recorded run'
  );
}

// Registration, retirement, reset, and the append-only sidecar, driven through the store rather than
// through the pure primitives — this is where the CLI's verbs actually land.
function runRequirementStoreSelfTests(controlRoot: string): void {
  const targetKey = 'issue:requirements';
  const base = { controlRoot, targetKey, revision: revision() };
  const run = { ...REQUIREMENT_DRAFT, purpose: 'plan requirement', checklistIds: [], effects: fakeEffects(0, 'ok') };
  const first = registerStoredVerificationRequirement({ ...base, draft: REQUIREMENT_DRAFT });
  assert(first.requirement.id === 'R-01', 'expected the first registered requirement id');
  const again = registerStoredVerificationRequirement({ ...base, draft: REQUIREMENT_DRAFT });
  assert(
    again.requirement.id === 'R-01' && again.ledger.requirements.length === 1,
    're-registering an identical command is idempotent'
  );

  const summary = verificationEvidenceSummary({ ledger: again.ledger, riskyPaths: [] });
  assert(
    summary.reproduce.map((obligation) => obligation.requirementId).join(',') === `${FULL_GATE_REQUIREMENT_ID},R-01`,
    'expected the full gate and the registered requirement to be the whole obligation set'
  );

  const answered = ran({ ...base, ...run });
  assert(answered.entry.requirementId === 'R-01', 'expected an exact command match to resolve the requirement id');

  const ambiguous = registerStoredVerificationRequirement({
    ...base,
    draft: { ...REQUIREMENT_DRAFT, cwd: 'herdr', coveredPaths: ['herdr/'] }
  });
  assert(ambiguous.requirement.id === 'R-02', 'expected a different cwd to be a different requirement');
  assertThrows(() => ran({ ...base, ...run, purpose: 'ambiguous' }), 'state which with --requirement <id>');

  const retired = retireStoredVerificationRequirement({ ...base, requirementId: 'R-02' });
  assert(retired.ledger.requirements.length === 1, 'expected retirement to remove exactly the named requirement');
  assertThrows(
    () => retireStoredVerificationRequirement({ ...base, requirementId: FULL_GATE_REQUIREMENT_ID }),
    'is implicit and cannot be retired'
  );
  const auditText = fs.readFileSync(verificationAuditPath(verificationTargetDirectory(controlRoot, targetKey)), 'utf8');
  assert(auditText.includes('"event":"retirement"'), 'expected the retirement to land in the audit sidecar');
}

function runRequirementCascadeSelfTests(controlRoot: string): void {
  const targetKey = 'issue:requirement-cascade';
  const base = { controlRoot, targetKey, revision: revision() };
  const run = { ...REQUIREMENT_DRAFT, purpose: 'requirement cascade', checklistIds: [], effects: fakeEffects(0, 'ok') };
  const first = registerStoredVerificationRequirement({ ...base, draft: REQUIREMENT_DRAFT });
  const answered = ran({ ...base, ...run });
  const second = registerStoredVerificationRequirement({
    ...base,
    draft: { ...REQUIREMENT_DRAFT, command: 'bun test ./tests/herdr', coveredPaths: ['herdr/'] }
  });
  retireStoredVerificationRequirement({ ...base, requirementId: second.requirement.id });
  const preserved = readVerificationLedger({ controlRoot, targetKey });
  if (preserved === undefined) throw new Error('verification self-test: expected the preserved ledger');
  assert(
    preserved.requirements.some((requirement) => requirement.id === first.requirement.id) &&
      preserved.certificates.some((certificate) => certificate.id === answered.entry.id),
    'expected an uncited retirement to preserve the cited requirement and certificate'
  );
  retireStoredVerificationRequirement({ ...base, requirementId: first.requirement.id });
  const cited = readVerificationLedger({ controlRoot, targetKey });
  if (cited === undefined) throw new Error('verification self-test: expected the retired ledger');
  assert(
    !cited.requirements.some((requirement) => requirement.id === first.requirement.id) &&
      !cited.certificates.some((certificate) => certificate.requirementId === first.requirement.id),
    'expected a cited retirement to remove the requirement and its certificate'
  );
  const retirementLines = fs
    .readFileSync(verificationAuditPath(verificationTargetDirectory(controlRoot, targetKey)), 'utf8')
    .trim()
    .split('\n')
    .filter(
      (line) =>
        line.includes('"event":"retirement"') &&
        line.includes(`"id":"${first.requirement.id}"`) &&
        line.includes(`"removedCertificateIds":["${answered.entry.id}"]`)
    );
  assert(retirementLines.length === 1, 'expected the retirement audit to name the requirement and removed certificate');
}

function runConcurrentRequirementSelfTests(controlRoot: string): void {
  const targetKey = 'issue:requirement-cascade-concurrent';
  const base = { controlRoot, targetKey, revision: revision() };
  const run = { ...REQUIREMENT_DRAFT, purpose: 'requirement cascade', checklistIds: [], effects: fakeEffects(0, 'ok') };
  const concurrent = registerStoredVerificationRequirement({ ...base, draft: REQUIREMENT_DRAFT });
  const replacementDraft = {
    ...REQUIREMENT_DRAFT,
    command: 'bun test ./tests/replacement',
    coveredPaths: ['replacement/']
  };
  assertThrows(
    () =>
      ran({
        ...base,
        ...run,
        effects: fakeEffects(0, 'ok', () => {
          retireStoredVerificationRequirement({ ...base, requirementId: concurrent.requirement.id });
          const replacement = registerStoredVerificationRequirement({ ...base, draft: replacementDraft });
          assert(
            replacement.requirement.id === concurrent.requirement.id,
            'expected the replacement requirement to reuse the retired id'
          );
        })
      }),
    'changed between resolution and record'
  );
  const concurrentLedger = readVerificationLedger(base);
  if (concurrentLedger === undefined) throw new Error('verification self-test: expected the replacement ledger');
  assert(
    concurrentLedger.certificates.length === 0 &&
      concurrentLedger.requirements.some(
        (requirement) =>
          requirement.id === concurrent.requirement.id && requirement.command === replacementDraft.command
      ),
    'expected a recycled requirement id to remain registered without accepting the old run'
  );
  assert(
    !fs.existsSync(verificationOutputPath(base.controlRoot, base.targetKey, 'V-01')),
    'expected a mismatched run to preserve no output'
  );
}

function runRequirementIdentitySelfTests(controlRoot: string): void {
  const targetKey = 'issue:requirement-identity';
  const base = { controlRoot, targetKey, revision: revision() };
  const registered = registerStoredVerificationRequirement({ ...base, draft: REQUIREMENT_DRAFT });
  const refreshedDraft = { ...REQUIREMENT_DRAFT, coveredPaths: ['issues/.scripts/refreshed/'], riskCritical: true };
  const accepted = ran({
    ...base,
    ...REQUIREMENT_DRAFT,
    requirementId: registered.requirement.id,
    purpose: 'requirement identity',
    checklistIds: [],
    effects: fakeEffects(0, 'ok', () => {
      const refreshed = registerStoredVerificationRequirement({ ...base, draft: refreshedDraft });
      assert(
        refreshed.requirement.id === registered.requirement.id,
        'expected an idempotent registration to keep the requirement id'
      );
    })
  });
  assert(
    accepted.entry.requirementId === registered.requirement.id,
    'expected the refreshed requirement to be answered'
  );
  const refreshedLedger = readVerificationLedger({ controlRoot, targetKey });
  if (refreshedLedger === undefined) throw new Error('verification self-test: expected the refreshed ledger');
  assert(
    refreshedLedger.requirements[0]?.coveredPaths[0] === refreshedDraft.coveredPaths[0] &&
      refreshedLedger.requirements[0]?.riskCritical === true,
    'expected an idempotent registration to refresh non-identity fields'
  );
}

function runMissingRequirementSnapshotSelfTests(controlRoot: string): void {
  const targetKey = 'issue:missing-resolution-snapshot';
  const missingBase = { controlRoot: path.join(controlRoot, 'missing-resolution'), targetKey, revision: revision() };
  const missing = registerStoredVerificationRequirement({ ...missingBase, draft: REQUIREMENT_DRAFT });
  assertThrows(
    () =>
      recordVerificationEntry({
        ...missingBase,
        draft: {
          ...REQUIREMENT_DRAFT,
          requirementId: missing.requirement.id,
          purpose: 'missing resolution snapshot',
          checklistIds: [],
          startedAt: '2026-08-09T11:00:00.000Z',
          completedAt: '2026-08-09T11:04:00.000Z',
          exitCode: 0,
          outputDigest: contentDigest(Buffer.from('ok', 'utf8'))
        },
        preservedOutput: 'ok'
      }),
    'recorded without its resolution snapshot'
  );
  const missingLedger = readVerificationLedger(missingBase);
  if (missingLedger === undefined) throw new Error('verification self-test: expected the missing-snapshot ledger');
  assert(missingLedger.certificates.length === 0, 'expected a missing resolution snapshot to record no certificate');
}

function runRetiredOutputSelfTests(controlRoot: string): void {
  const targetKey = 'issue:retired-output';
  const base = { controlRoot, targetKey, revision: revision() };
  const run = { ...REQUIREMENT_DRAFT, purpose: 'retired output', checklistIds: [] };
  const firstRequirement = registerStoredVerificationRequirement({ ...base, draft: REQUIREMENT_DRAFT });
  const first = ran({ ...base, ...run, effects: fakeEffects(0, 'OUTPUT-OF-FIRST-RUN') });
  const outputPath = verificationOutputPath(controlRoot, targetKey, first.entry.id);
  retireStoredVerificationRequirement({ ...base, requirementId: firstRequirement.requirement.id });
  const secondDraft = {
    ...REQUIREMENT_DRAFT,
    command: 'bun test ./tests/retired-output',
    coveredPaths: ['retired-output/']
  };
  registerStoredVerificationRequirement({ ...base, draft: secondDraft });
  const second = ran({
    ...base,
    ...secondDraft,
    purpose: 'retired output',
    checklistIds: [],
    effects: fakeEffects(0, 'OUTPUT-OF-SECOND-RUN')
  });
  const retirementLine = fs
    .readFileSync(verificationAuditPath(verificationTargetDirectory(controlRoot, targetKey)), 'utf8')
    .split('\n')
    .find((line) => line.includes('"event":"retirement"'));
  assert(
    retirementLine !== undefined &&
      retirementLine.includes(`"removedCertificateIds":["${first.entry.id}"]`) &&
      !retirementLine.includes(`"${second.entry.id}"`),
    'expected the retirement audit to name the removed certificate without the replacement id'
  );
  assert(second.entry.id !== first.entry.id, 'expected a retired certificate id not to be reused');
  assert(
    fs.readFileSync(outputPath, 'utf8') === 'OUTPUT-OF-FIRST-RUN',
    'expected the retired certificate output to remain unchanged'
  );
}

function runFreshnessBlindRequirementSelfTests(controlRoot: string): void {
  const targetKey = 'issue:requirement-cascade-freshness';
  const freshBase = { controlRoot: path.join(controlRoot, 'freshness-blind'), targetKey, revision: revision() };
  const freshRequirement = registerStoredVerificationRequirement({ ...freshBase, draft: REQUIREMENT_DRAFT });
  const run = { ...REQUIREMENT_DRAFT, purpose: 'requirement cascade', checklistIds: [], effects: fakeEffects(0, 'ok') };
  const stale = ran({ ...freshBase, ...run });
  const fresh = ran({
    ...freshBase,
    ...run,
    command: 'bun test ./tests/lifecycle --fresh',
    requirementId: freshRequirement.requirement.id
  });
  const challenge = revision({ coverageChallengedEntryIds: [stale.entry.id] });
  const revised = reviseStoredVerificationLedger({ ...freshBase, revision: challenge });
  assert(
    revised.ledger.certificates.some(
      (certificate) =>
        certificate.id === stale.entry.id &&
        certificate.requirementId === freshRequirement.requirement.id &&
        certificate.freshness === 'stale'
    ) &&
      revised.ledger.certificates.some(
        (certificate) =>
          certificate.id === fresh.entry.id &&
          certificate.requirementId === freshRequirement.requirement.id &&
          certificate.freshness === 'fresh'
      ),
    'expected one stale and one fresh certificate for the same requirement'
  );
  retireStoredVerificationRequirement({
    ...freshBase,
    revision: challenge,
    requirementId: freshRequirement.requirement.id
  });
  const cleared = readVerificationLedger({ controlRoot: freshBase.controlRoot, targetKey: freshBase.targetKey });
  if (cleared === undefined) throw new Error('verification self-test: expected the cascaded ledger');
  assert(cleared.certificates.length === 0, 'expected retirement to remove stale and fresh certificates');
  const targetDirectory = verificationTargetDirectory(freshBase.controlRoot, freshBase.targetKey);
  const auditText = fs.readFileSync(verificationAuditPath(targetDirectory), 'utf8');
  assert(
    auditText
      .split('\n')
      .some(
        (line) =>
          line.includes('"event":"retirement"') &&
          line.includes(`"id":"${freshRequirement.requirement.id}"`) &&
          line.includes(`"removedCertificateIds":["${stale.entry.id}","${fresh.entry.id}"]`)
      ),
    'expected the freshness-blind retirement audit to name the requirement and both removed certificates'
  );
}

// A store written under the older protocol is refused by every verb but `reset`, and `reset` archives
// it verbatim rather than migrating it.
function runResetSelfTests(controlRoot: string): void {
  const targetKey = 'issue:legacy';
  const directory = verificationTargetDirectory(controlRoot, targetKey);
  fs.mkdirSync(directory, { recursive: true });
  const legacy = {
    protocol: 'verification-ledger/v1',
    targetKey,
    baseCommit: 'b'.repeat(40),
    diffFingerprint: 'fingerprint-1',
    planHash: 'plan-1',
    changedFiles: [{ path: LIFECYCLE_FILE, contentHash: 'hash-1' }],
    entries: []
  };
  fs.writeFileSync(path.join(directory, 'ledger.json'), `${JSON.stringify(legacy, null, 2)}\n`, 'utf8');

  assertThrows(() => readVerificationLedger({ controlRoot, targetKey }), VERIFICATION_RESET_VERB);
  assertThrows(() => clearVerificationLedger({ controlRoot, targetKey }), VERIFICATION_RESET_VERB);
  assert(
    resetVerificationLedger({ controlRoot, targetKey: 'issue:never-existed' }).outcome === 'absent',
    'expected a reset of an unknown target to report absent'
  );

  const result = resetVerificationLedger({ controlRoot, targetKey });
  assert(result.outcome === 'reset', 'expected the legacy store to reset');
  const restarted = readVerificationLedger({ controlRoot, targetKey });
  if (restarted === undefined) throw new Error('verification self-test: expected a restarted ledger');
  assert(
    restarted.requirements.length === 0 && restarted.certificates.length === 0,
    'expected the restarted ledger to be empty'
  );
  assert(
    restarted.diffFingerprint === 'fingerprint-1' && restarted.changedFiles.length === 1,
    'expected the restarted ledger to answer for the revision it archived'
  );
  assert(
    verificationEvidenceSummary({ ledger: restarted, riskyPaths: [] })
      .reproduce.map((obligation) => obligation.requirementId)
      .join(',') === FULL_GATE_REQUIREMENT_ID,
    'expected the full gate to be the restarted ledger only requirement'
  );
  const auditText = fs.readFileSync(verificationAuditPath(directory), 'utf8');
  assert(auditText.includes('"event":"reset"'), 'expected the reset to be archived in the sidecar');
  assert(auditText.includes('verification-ledger/v1'), 'expected the archived ledger to be carried verbatim');
}

function runExpiryAuditSelfTests(controlRoot: string): void {
  const targetKey = 'issue:expiry-audit';
  ran({
    controlRoot,
    targetKey,
    revision: revision(),
    command: 'bun run quality',
    cwd: 'issues/.scripts',
    tier: 'full',
    purpose: 'pre-merge gate',
    checklistIds: [],
    coveredPaths: [],
    effects: fakeEffects(0, 'ok')
  });
  reviseStoredVerificationLedger({
    controlRoot,
    targetKey,
    revision: revision({ planRequirementsChanged: true })
  });
  const auditText = fs.readFileSync(verificationAuditPath(verificationTargetDirectory(controlRoot, targetKey)), 'utf8');
  assert(auditText.includes('"event":"expiry"'), 'expected a revision-only expiry to land in the audit sidecar');
}

// No decision logic reads the sidecar. Stated as a check on the modules rather than as prose,
// because a stray import is exactly how run-by-run history leaks back into a decision.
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
    ran({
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
    cleared.removed.length === 3,
    `expected the ledger, its output, and the audit sidecar to be reported, got ${cleared.removed.length}`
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

// A skip that runs the command has bought nothing, so the effects refuse to run one at all: the
// suite proves the absence of the execution rather than inspecting a flag about it.
const REFUSING_EFFECTS: VerificationRunnerEffects = {
  runCommand: () => {
    throw new Error('verification self-test: a memoized skip must not execute the command');
  },
  environmentFingerprint: () => 'env-1'
};

// Memoization end to end: a green run, an unrelated repair, and the re-run that does not happen.
function runMemoizationStoreSelfTests(controlRoot: string): void {
  const targetKey = 'issue:memoized';
  const suite = {
    controlRoot,
    targetKey,
    command: 'bun test ./tests/lifecycle',
    cwd: 'issues/.scripts',
    tier: 'affected' as const,
    purpose: 'affected-tier suite',
    checklistIds: [],
    coveredPaths: ['issues/.scripts/lifecycle/']
  };
  const green = ran({ ...suite, revision: revision(), effects: fakeEffects(0, 'ok') });
  assert(green.entry.coverageHash !== undefined, 'expected a green run to record the coverage identity it verified');

  const elsewhere = revision({ changedFiles: edited(HERDR_FILE) });
  const skipped = runVerification({ ...suite, revision: elsewhere, memoize: true, effects: REFUSING_EFFECTS });
  if (skipped.kind !== 'skipped-unchanged') throw new Error('verification self-test: expected a memoized skip');
  assert(skipped.entry.id === green.entry.id, 'expected the skip to name the green run it relies on');
  const auditText = fs.readFileSync(verificationAuditPath(verificationTargetDirectory(controlRoot, targetKey)), 'utf8');
  assert(auditText.includes('"event":"skipped-unchanged"'), 'expected the skip to land in the audit sidecar');
  assert(
    auditText.includes(`"certificateId":"${green.entry.id}"`),
    'expected the audit line to name the certificate the skip stands on'
  );
  const receipt = verificationReceiptLines(skipped);
  assert(
    receipt[0].startsWith('verification: skipped-unchanged') && receipt[1].includes(green.entry.id),
    'expected the receipt to state the skip and the evidence it rests on'
  );

  // The gate's override: same revision, same evidence, and the command runs because the caller said so.
  const forced = ran({ ...suite, revision: elsewhere, effects: fakeEffects(0, 'ok') }, false);
  assert(forced.entry.id === green.entry.id, 'expected a declined memoization to supersede the same certificate');

  // And a repair inside the covered set re-runs without being asked — proved by the effects that
  // refuse to execute, which a skip would never have reached.
  assertThrows(
    () => ran({ ...suite, revision: revision({ changedFiles: edited(LIFECYCLE_FILE) }), effects: REFUSING_EFFECTS }),
    'a memoized skip must not execute the command'
  );
}

// A command that contains the gate satisfies the gate. The proof is the repeat guard: once the
// maintainer run is recorded, a separate full suite is refused as the duplicate it is.
function runContainmentStoreSelfTests(controlRoot: string): void {
  const targetKey = 'issue:containment';
  const maintainer = ran({
    controlRoot,
    targetKey,
    revision: revision(),
    command: 'bun run quality:maintainer',
    cwd: 'issues/.scripts',
    tier: 'affected',
    purpose: 'maintainer gate',
    checklistIds: [],
    coveredPaths: ['issues/.scripts/lifecycle/'],
    effects: fakeEffects(0, 'ok')
  });
  assert(maintainer.entry.tier === 'full', 'expected a run containing the gate to be recorded at the tier it reached');
  assert(maintainer.elevatedFrom === 'affected', 'expected the receipt to state the tier the caller stated');
  assert(
    maintainer.entry.coveredPaths.length === 0,
    'expected a full-tier record to claim the repository, not a slice'
  );
  assert(
    maintainer.entry.requirementId === FULL_GATE_REQUIREMENT_ID,
    'expected the maintainer run to answer the full-gate requirement'
  );
  assert(
    verificationMergeGate(maintainer.ledger).kind === 'satisfied',
    'expected a green maintainer run to satisfy the full gate'
  );
  assertThrows(
    () =>
      ran({
        controlRoot,
        targetKey,
        revision: revision(),
        command: 'bun run quality',
        cwd: 'issues/.scripts',
        tier: 'full',
        purpose: 'separate full suite',
        checklistIds: [],
        coveredPaths: [],
        effects: fakeEffects(0, 'ok')
      }),
    'The full-gate requirement is already satisfied'
  );
}

// Every suite that reaches the disk, one temporary control root each, so the pure-rule suites stay
// free of filesystem setup.
export function runVerificationStoreSelfTests(root: string): void {
  runStoreSelfTests(path.join(root, 'store'));
  runRequirementStoreSelfTests(path.join(root, 'requirements'));
  runRequirementCascadeSelfTests(path.join(root, 'requirement-cascade'));
  runConcurrentRequirementSelfTests(path.join(root, 'concurrent-record'));
  runRequirementIdentitySelfTests(path.join(root, 'requirement-identity'));
  runMissingRequirementSnapshotSelfTests(path.join(root, 'missing-resolution-snapshot'));
  runRetiredOutputSelfTests(path.join(root, 'retired-output'));
  runFreshnessBlindRequirementSelfTests(path.join(root, 'requirement-cascade-freshness'));
  runResetSelfTests(path.join(root, 'reset'));
  runExpiryAuditSelfTests(path.join(root, 'expiry-audit'));
  runQualitySelfCheckSelfTests(path.join(root, 'self-check'));
  runClearSelfTests(path.join(root, 'clear'));
  runMemoizationStoreSelfTests(path.join(root, 'memoized'));
  runContainmentStoreSelfTests(path.join(root, 'containment'));
}

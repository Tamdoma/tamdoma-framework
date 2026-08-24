#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { ChangedFileDigest } from '../task-recovery/recovery-fingerprint';
import { contentDigest, diffFingerprint } from '../task-recovery/recovery-fingerprint';
import { parseVerificationLedger, renderVerificationLedger } from './verification-codec';
import {
  isVerificationBookkeepingPath,
  reviseVerificationLedger,
  verificationCoverageHash,
  verificationEvidenceSummary,
  verificationMemoVerdict,
  verificationMergeGate
} from './verification-freshness';
import type { VerificationObligation } from './verification-freshness';
import type {
  VerificationEntry,
  VerificationLedger,
  VerificationRequirement,
  VerificationRevision
} from './verification-model';
import { VERIFICATION_LEDGER_PROTOCOL, VERIFICATION_MEMO_LEDGER_PROTOCOL } from './verification-model';
import { MAINTAINER_CHAIN } from '../quality/maintainer-gate';
import { FULL_GATE_COMMAND, FULL_GATE_CONTAINING_COMMANDS } from './verification-requirements';
import {
  BASELINE_FILES,
  COVERED_SCOPE,
  FULL_GATE_RUN,
  HERDR_FILE,
  LIFECYCLE_FILE,
  PLAN_REQUIREMENT,
  assert,
  assertThrows,
  edited,
  revision,
  seeded,
  staleLedger
} from './verification-self-test-fixtures';

// What the ledger stops paying for. Every suite here measures a re-run that does not happen, or an
// expiry that does not fire, against the one thing that must not change: a stale certificate still
// forces a run, and the full gate is still the only expression of merge readiness.

// Memoization is one question — could re-executing this command against this revision produce
// anything the ledger does not already hold. Every answer but "no" runs the command.
function runMemoizationSelfTests(): void {
  const covered = { command: 'bun test ./tests/lifecycle', cwd: 'issues/.scripts', ...COVERED_SCOPE };
  const coverageHash = verificationCoverageHash({ coverage: COVERED_SCOPE, changedFiles: BASELINE_FILES });
  const green = seeded([{ ...COVERED_SCOPE, coverageHash, revisionFingerprint: diffFingerprint(BASELINE_FILES) }]);
  const verdict = (ledger: VerificationLedger, next: VerificationRevision, memoize = true): string => {
    const result = verificationMemoVerdict({ ledger, revision: next, entry: covered, memoize });
    return result.kind === 'skip' ? `skip:${result.certificateId}` : `run:${result.reason}`;
  };

  // A repair outside the covered set: the certificate survives the revision and its covered bytes are
  // the same bytes, so the suite is not re-run and the skip names the run it stands on.
  const elsewhere = revision({ changedFiles: edited(HERDR_FILE) });
  const survived = reviseVerificationLedger({ ledger: green, revision: elsewhere }).ledger;
  assert(verdict(survived, elsewhere) === 'skip:V-01', 'expected an unrelated repair to skip the covered suite');

  // The same repair inside the covered set: the suite runs in full, exactly as before.
  const inside = revision({ changedFiles: edited(LIFECYCLE_FILE) });
  const staled = reviseVerificationLedger({ ledger: green, revision: inside }).ledger;
  assert(verdict(staled, inside) === 'run:no-green-run', 'expected a repair inside the covered set to re-run in full');

  // Fail-closed, one case per way the evidence can fall short of naming identical bytes.
  const mismatched = seeded([{ ...COVERED_SCOPE, coverageHash: 'sha256:not-the-covered-bytes' }]);
  assert(verdict(mismatched, revision()) === 'run:coverage-changed', 'expected a hash mismatch to re-run');
  const expandedCoverage = verificationMemoVerdict({
    ledger: green,
    revision: revision(),
    entry: { ...covered, coveredPaths: [...covered.coveredPaths, 'herdr/'] },
    memoize: true
  });
  assert(
    expandedCoverage.kind === 'run' && expandedCoverage.reason === 'coverage-changed',
    'expected an expanded coverage declaration to re-run even when its added files match the merge base'
  );
  assert(
    verdict(seeded([COVERED_SCOPE]), revision()) === 'run:coverage-undeclared',
    'expected a certificate predating the coverage hash never to memoize'
  );
  assert(
    verdict(seeded([{ ...COVERED_SCOPE, coverageHash, exitCode: 1 }]), revision()) === 'run:no-green-run',
    'expected a recorded failure never to memoize'
  );
  assert(verdict(seeded([]), revision()) === 'run:no-green-run', 'expected a suite never green to run in full');

  // The full gate is not memoizable at all: it declares no covered paths, so there is nothing to
  // compare, and final acceptance therefore never rests on a skip chain.
  const gate = { command: FULL_GATE_COMMAND, cwd: 'issues/.scripts', tier: 'full' as const, coveredPaths: [] };
  const gateLedger = seeded([{ ...FULL_GATE_RUN, coverageHash }]);
  assert(
    verificationMemoVerdict({ ledger: gateLedger, revision: revision(), entry: gate, memoize: true }).kind === 'run',
    'expected the full gate never to be skipped'
  );

  // And the gate's own override: a consumer that wants the command executed says so and gets it.
  assert(verdict(survived, elsewhere, false) === 'run:memoization-declined', 'expected --fresh to decline a skip');
}

// Bookkeeping is excluded from the staleness delta and from nothing else. The merge-time inventory is
// the ledger's own `changedFiles`, and it still lists everything the worktree reported.
function runProportionalInventorySelfTests(): void {
  const scratch: readonly ChangedFileDigest[] = [
    ...BASELINE_FILES,
    { path: 'issues/open/sample/implementation/plan.md', contentHash: contentDigest(Buffer.from('plan', 'utf8')) },
    { path: 'issues/open/scratch-note.md', contentHash: contentDigest(Buffer.from('scratch', 'utf8')) }
  ];
  const revised = reviseVerificationLedger({ ledger: staleLedger(), revision: revision({ changedFiles: scratch }) });
  assert(revised.staled.length === 0, 'expected a bookkeeping-only revision to stale nothing, including the full gate');
  assert(
    verificationMergeGate(revised.ledger).kind === 'satisfied',
    'expected the full gate to survive an issue-bookkeeping edit'
  );
  assert(
    revised.ledger.changedFiles.length === 4,
    'expected the merge-time inventory to still list every changed path, bookkeeping included'
  );
  assert(
    isVerificationBookkeepingPath('issues/open/scratch-note.md') && !isVerificationBookkeepingPath(LIFECYCLE_FILE),
    'expected bookkeeping to be a declared path set rather than a guess about the file'
  );
  assert(
    !isVerificationBookkeepingPath('issues/precedents.md.bak') &&
      !isVerificationBookkeepingPath('issues/token-ledger.yaml.tmp'),
    'expected declared bookkeeping files to match exactly rather than as path prefixes'
  );
  // Unchanged: a source edit still expires everything that covers it.
  const source = reviseVerificationLedger({
    ledger: staleLedger(),
    revision: revision({ changedFiles: edited(HERDR_FILE) })
  });
  assert(
    source.staled.map((mark) => mark.reason).includes('diff-fingerprint-changed'),
    'expected a source edit to keep expiring the results that cover it'
  );
}

// Risk-critical reproduction is owed once per revision, not once per consumer.
function runRiskRevisionSelfTests(): void {
  const risky: VerificationRequirement = { ...PLAN_REQUIREMENT, source: 'risk', riskCritical: true };
  const atRevision = (revisionFingerprint: string | undefined): readonly string[] =>
    verificationEvidenceSummary({
      ledger: seeded(
        [{ requirementId: risky.id, ...(revisionFingerprint === undefined ? {} : { revisionFingerprint }) }],
        [risky]
      ),
      riskyPaths: []
    }).reproduce.map((obligation) => obligation.reason);

  assert(
    atRevision(diffFingerprint(BASELINE_FILES)).join(',') === 'no-certificate',
    'expected the second consumer of one revision to reuse the fresh certificate the first produced'
  );
  assert(
    atRevision('sha256:an-earlier-revision').join(',') === 'no-certificate,risk-critical-surface',
    'expected a certificate carried in from another revision still to owe a reproduction'
  );
  assert(
    atRevision(undefined).join(',') === 'no-certificate,risk-critical-surface',
    'expected a certificate predating the revision field to owe a reproduction'
  );

  const coverageHash = verificationCoverageHash({ coverage: risky, changedFiles: BASELINE_FILES });
  const memoVerdict = (revisionFingerprint: string): string => {
    const ledger = seeded(
      [
        {
          command: risky.command,
          cwd: risky.cwd,
          tier: risky.tier,
          coveredPaths: risky.coveredPaths,
          requirementId: risky.id,
          coverageHash,
          revisionFingerprint
        }
      ],
      [risky]
    );
    const result = verificationMemoVerdict({
      ledger,
      revision: revision(),
      entry: { ...risky, requirementId: risky.id },
      memoize: true
    });
    return result.kind === 'skip' ? 'skip' : `run:${result.reason}`;
  };
  assert(
    memoVerdict('sha256:an-earlier-revision') === 'run:risk-critical-reproduction',
    'expected memoization to execute the first risk-critical reproduction at a new revision'
  );
  assert(
    memoVerdict(diffFingerprint(BASELINE_FILES)) === 'skip',
    'expected memoization to reuse the first risk-critical reproduction for a second consumer'
  );

  const unassigned = seeded(
    [
      {
        command: PLAN_REQUIREMENT.command,
        cwd: PLAN_REQUIREMENT.cwd,
        tier: PLAN_REQUIREMENT.tier,
        coveredPaths: PLAN_REQUIREMENT.coveredPaths,
        coverageHash
      }
    ],
    [PLAN_REQUIREMENT]
  );
  const assigned = verificationMemoVerdict({
    ledger: unassigned,
    revision: revision(),
    entry: { ...PLAN_REQUIREMENT, requirementId: PLAN_REQUIREMENT.id },
    memoize: true
  });
  assert(
    assigned.kind === 'run' && assigned.reason === 'requirement-changed',
    'expected a prior unassigned run to execute before it can certify a newly registered requirement'
  );
}

// A stale green slow certificate defers its reproduction to the acceptance boundary; every other
// obligation stays immediate. This is the tolerance half of the churn fix: the immediate half —
// what expired and why — is the attribution the stale marks now carry.
function runSettleDeferralSelfTests(): void {
  const SLOW_COMPLETED_AT = '2026-08-09T10:02:30.000Z';
  const reproduce = (
    entryOverrides: Partial<Omit<VerificationEntry, 'id'>>,
    requirement: VerificationRequirement = PLAN_REQUIREMENT
  ): readonly VerificationObligation[] =>
    verificationEvidenceSummary({
      ledger: seeded(
        [
          {
            requirementId: requirement.id,
            freshness: 'stale',
            staleReason: 'diff-fingerprint-changed',
            ...entryOverrides
          }
        ],
        [requirement]
      ),
      riskyPaths: []
    }).reproduce.filter((obligation) => obligation.requirementId === requirement.id);

  const deferred = reproduce({ completedAt: SLOW_COMPLETED_AT });
  assert(
    deferred.length === 1 && deferred[0].reason === 'stale-evidence' && deferred[0].settleOnly === true,
    'expected a stale green slow certificate to defer its reproduction to the acceptance boundary'
  );
  assert(
    reproduce({})[0].settleOnly === undefined,
    'expected a stale fast certificate to stay an immediate obligation'
  );
  assert(
    reproduce({ completedAt: SLOW_COMPLETED_AT, exitCode: 1 })[0].settleOnly === undefined,
    'expected a stale failing certificate to stay immediate however slow its command is'
  );
  assert(
    reproduce({ completedAt: SLOW_COMPLETED_AT }, { ...PLAN_REQUIREMENT, source: 'risk', riskCritical: true })[0]
      .settleOnly === undefined,
    'expected a risk-critical requirement never to defer its reproduction'
  );

  // Attribution: a diff-triggered mark names the covered paths that expired it; a stated-fact
  // trigger names none.
  const diffMarks = reviseVerificationLedger({
    ledger: staleLedger(),
    revision: revision({ changedFiles: edited(LIFECYCLE_FILE) })
  }).staled;
  assert(
    diffMarks.length > 0 && diffMarks.every((mark) => mark.changedPaths.join(',') === LIFECYCLE_FILE),
    'expected a diff-triggered expiry mark to name the covered path that expired it'
  );
  const statedMarks = reviseVerificationLedger({
    ledger: staleLedger(),
    revision: revision({ planRequirementsChanged: true })
  }).staled;
  assert(
    statedMarks.length > 0 && statedMarks.every((mark) => mark.changedPaths.length === 0),
    'expected a stated-fact expiry mark to name no triggering paths'
  );
}

// The protocol range, which is what keeps the two new certificate keys from turning a stale reader's
// read into a corruption report.
function runProtocolRangeSelfTests(): void {
  const plain = renderVerificationLedger(seeded([{}]));
  assert(
    (JSON.parse(plain) as Record<string, unknown>).protocol === VERIFICATION_LEDGER_PROTOCOL,
    'expected a ledger recording no memoization input to stay on the older vocabulary'
  );
  const memoized = seeded([{ ...COVERED_SCOPE, coverageHash: 'sha256:covered', revisionFingerprint: 'sha256:rev' }]);
  const rendered = renderVerificationLedger(memoized);
  assert(
    (JSON.parse(rendered) as Record<string, unknown>).protocol === VERIFICATION_MEMO_LEDGER_PROTOCOL,
    'expected a ledger carrying a coverage hash to be written at the memoization vocabulary'
  );
  const parsed = parseVerificationLedger(rendered, 'l.json');
  assert(renderVerificationLedger(parsed) === rendered, 'expected the newer ledger to round trip byte-identically');
  assertThrows(
    () =>
      parseVerificationLedger(
        JSON.stringify({ ...(JSON.parse(rendered) as object), protocol: VERIFICATION_LEDGER_PROTOCOL }),
        'l.json'
      ),
    `cannot appear under ${VERIFICATION_LEDGER_PROTOCOL}`
  );
  assertThrows(
    () => parseVerificationLedger(JSON.stringify({ ...(JSON.parse(plain) as object), protocol: 'l/v9' }), 'l.json'),
    'expected one of'
  );
  assertThrows(
    () =>
      parseVerificationLedger(
        JSON.stringify({ ...(JSON.parse(plain) as object), protocol: 'verification-ledger/v9' }),
        'l.json'
      ),
    'unsupported-future'
  );
}

// The one claim `FULL_GATE_CONTAINING_COMMANDS` makes about the world, checked against the world: each
// listed command's script must actually run the gate command. Without this the declaration is a
// comment, and a `package.json` edit could quietly retire the full gate.
function runContainmentDriftSelfTests(): void {
  const manifest = JSON.parse(fs.readFileSync(path.join(import.meta.dir, '..', 'package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  };
  for (const command of FULL_GATE_CONTAINING_COMMANDS) {
    const scriptName = command.replace(/^bun run /, '');
    const script = manifest.scripts[scriptName];
    assert(script !== undefined, `expected ${JSON.stringify(scriptName)} to be a script in package.json`);
    const steps =
      script === 'bun --no-install quality.ts maintainer-gate'
        ? MAINTAINER_CHAIN.map((step) => `bun run ${step}`)
        : script.split(' && ');
    assert(
      steps.includes(FULL_GATE_COMMAND),
      `expected ${scriptName} to run ${JSON.stringify(FULL_GATE_COMMAND)} as a step, got ${JSON.stringify(script)}`
    );
  }
}

export function runVerificationEconomySelfTests(): void {
  runMemoizationSelfTests();
  runProportionalInventorySelfTests();
  runRiskRevisionSelfTests();
  runSettleDeferralSelfTests();
  runProtocolRangeSelfTests();
  runContainmentDriftSelfTests();
}

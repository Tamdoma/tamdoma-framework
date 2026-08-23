#!/usr/bin/env bun

import type { ChangedFileDigest } from '../task-recovery/recovery-fingerprint';
import { contentDigest, diffFingerprint } from '../task-recovery/recovery-fingerprint';
import type {
  VerificationEntry,
  VerificationLedger,
  VerificationRequirement,
  VerificationRevision
} from './verification-model';
import { upsertVerificationEntry, verificationLedger } from './verification-model';
import { FULL_GATE_REQUIREMENT_ID } from './verification-requirements';

// The fixture vocabulary every verification suite measures against. Two changed files — one inside
// the focused entry's declared coverage and one outside it — are what make proportional invalidation
// and the reuse rules observable on the same seeded ledger.

export function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(`verification self-test: ${message}`);
}

export function assertThrows(operation: () => unknown, expected: string): void {
  try {
    operation();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    assert(message.includes(expected), `expected ${JSON.stringify(expected)} in ${JSON.stringify(message)}`);
    return;
  }
  throw new Error(`verification self-test: expected a throw containing ${JSON.stringify(expected)}`);
}

export const LIFECYCLE_FILE = 'issues/.scripts/lifecycle/run-status-store.ts';
export const HERDR_FILE = 'herdr/plugin.ts';

export const BASELINE_FILES: readonly ChangedFileDigest[] = [
  { path: LIFECYCLE_FILE, contentHash: contentDigest(Buffer.from('lifecycle', 'utf8')) },
  { path: HERDR_FILE, contentHash: contentDigest(Buffer.from('herdr', 'utf8')) }
];

// One file of the baseline inventory changed in place, which is what a repair looks like to the
// ledger: the same path carrying a different content hash.
export function edited(changedPath: string): readonly ChangedFileDigest[] {
  return BASELINE_FILES.map((digest) =>
    digest.path === changedPath
      ? { ...digest, contentHash: contentDigest(Buffer.from(`${changedPath}-edited`, 'utf8')) }
      : digest
  );
}

// What the focused entry declares it exercises, named once: every suite that measures memoization
// compares against exactly this, and one of the two baseline files is inside it.
export const COVERED_SCOPE = {
  tier: 'focused',
  coveredPaths: ['issues/.scripts/lifecycle/']
} as const satisfies Pick<VerificationEntry, 'tier' | 'coveredPaths'>;

const HEAD = 'a'.repeat(40);

export function revision(overrides: Partial<VerificationRevision> = {}): VerificationRevision {
  const changedFiles = overrides.changedFiles ?? BASELINE_FILES;
  return {
    observedHead: HEAD,
    diffFingerprint: diffFingerprint(changedFiles),
    planHash: contentDigest(Buffer.from('# plan', 'utf8')),
    planRequirementsChanged: false,
    ...overrides,
    changedFiles
  };
}

// `requirementId` is declared first and left undefined so an override lands in the codec's key
// order rather than after it: a round-trip comparison is by rendered bytes, and an out-of-order key
// would fail it for a reason that has nothing to do with the codec.
export function entry(overrides: Partial<Omit<VerificationEntry, 'id'>> = {}): Omit<VerificationEntry, 'id'> {
  return {
    requirementId: undefined,
    command: 'bun test ./tests/lifecycle',
    cwd: 'issues/.scripts',
    tier: 'focused',
    purpose: 'edit-loop check for the run-status store',
    checklistIds: ['C1'],
    coveredPaths: ['issues/.scripts/lifecycle/'],
    startedAt: '2026-08-09T10:00:00.000Z',
    completedAt: '2026-08-09T10:00:12.000Z',
    exitCode: 0,
    outputDigest: contentDigest(Buffer.from('ok', 'utf8')),
    freshness: 'fresh',
    ...overrides
  };
}

export function seeded(
  entries: readonly Partial<Omit<VerificationEntry, 'id'>>[],
  requirements: readonly VerificationRequirement[] = []
): VerificationLedger {
  return entries.reduce<VerificationLedger>(
    (ledger, overrides) => upsertVerificationEntry({ ledger, entry: entry(overrides) }).ledger,
    { ...verificationLedger({ targetKey: 'issue:sample', revision: revision() }), requirements }
  );
}

// The full gate as a run, spelled once: every suite that needs a repository-wide result cites this
// rather than restating the four fields that make one.
export const FULL_GATE_RUN = {
  requirementId: FULL_GATE_REQUIREMENT_ID,
  command: 'bun run quality',
  tier: 'full',
  coveredPaths: [],
  purpose: 'pre-merge gate'
} as const satisfies Partial<Omit<VerificationEntry, 'id'>>;

// One registered plan requirement and its answering run, for the suites that measure obligations
// rather than freshness.
export const PLAN_REQUIREMENT: VerificationRequirement = {
  id: 'R-01',
  command: 'bun test ./tests/lifecycle',
  cwd: 'issues/.scripts',
  tier: 'affected',
  source: 'plan',
  coveredPaths: ['issues/.scripts/lifecycle/']
};

// Every entry in one ledger, so each trigger is measured against the same three results: a focused
// lifecycle check, a focused herdr check, and the full suite.
export function staleLedger(): VerificationLedger {
  return seeded([
    {},
    { command: 'bun test ./tests/herdr', coveredPaths: ['herdr/'], environmentFingerprint: 'env-1' },
    { command: 'bun run quality', tier: 'full', coveredPaths: [], purpose: 'pre-merge gate', commandDigest: 'cmd-1' }
  ]);
}

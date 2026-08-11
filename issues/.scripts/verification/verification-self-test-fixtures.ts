#!/usr/bin/env bun

import type { ChangedFileDigest } from '../task-recovery/recovery-fingerprint';
import { contentDigest, diffFingerprint } from '../task-recovery/recovery-fingerprint';
import type { VerificationEntry, VerificationLedger, VerificationRevision } from './verification-model';
import { upsertVerificationEntry, verificationLedger } from './verification-model';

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

export function entry(overrides: Partial<Omit<VerificationEntry, 'id'>> = {}): Omit<VerificationEntry, 'id'> {
  return {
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

export function seeded(entries: readonly Partial<Omit<VerificationEntry, 'id'>>[]): VerificationLedger {
  return entries.reduce<VerificationLedger>(
    (ledger, overrides) => upsertVerificationEntry({ ledger, entry: entry(overrides) }).ledger,
    verificationLedger({ targetKey: 'issue:sample', revision: revision() })
  );
}

// Every entry in one ledger, so each trigger is measured against the same three results: a focused
// lifecycle check, a focused herdr check, and the full suite.
export function staleLedger(): VerificationLedger {
  return seeded([
    {},
    { command: 'bun test ./tests/herdr', coveredPaths: ['herdr/'], environmentFingerprint: 'env-1' },
    { command: 'bun run quality', tier: 'full', coveredPaths: [], purpose: 'pre-merge gate', commandDigest: 'cmd-1' }
  ]);
}

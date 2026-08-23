#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { runExecFileSync } from '../child-process';
import { contentDigest } from '../task-recovery/recovery-fingerprint';
import { diffFingerprint, nodeRecoveryEvidenceEffects, observeBaseChangedFiles } from '../task-recovery';
import { readRevisionAwareMergeGate } from '../verification';
import type { VerificationEntry, VerificationLedger, VerificationRevision } from './verification-model';
import { upsertVerificationEntry, verificationLedger } from './verification-model';
import { FULL_GATE_RUN, assert, entry } from './verification-self-test-fixtures';
import { nodeVerificationRunnerEffects } from './verification-runner';
import { writeVerificationLedger } from './verification-store';

function fixtureGit(fixtureRoot: string, args: readonly string[]): void {
  runExecFileSync('git', ['-C', fixtureRoot, ...args], { encoding: 'utf8' });
}

function fixtureRevision(fixtureRoot: string, planPath: string): VerificationRevision {
  const observedHead = nodeRecoveryEvidenceEffects.headCommit(fixtureRoot);
  const changedFiles = observeBaseChangedFiles({
    controlRoot: fixtureRoot,
    worktreePath: fixtureRoot,
    headCommit: observedHead
  }).digests;
  return {
    observedHead,
    diffFingerprint: diffFingerprint(changedFiles),
    planHash: contentDigest(fs.readFileSync(path.join(fixtureRoot, planPath))),
    changedFiles,
    planRequirementsChanged: false,
    environmentFingerprint: nodeVerificationRunnerEffects.environmentFingerprint()
  };
}

interface SeedFixtureGateRequest {
  fixtureRoot: string;
  targetKey: string;
  planPath: string;
  entryOverrides?: Partial<Omit<VerificationEntry, 'id'>>;
  payloadHash?: string;
}

function seedFixtureGate(request: SeedFixtureGateRequest): string {
  const revision = fixtureRevision(request.fixtureRoot, request.planPath);
  const base = verificationLedger({ targetKey: request.targetKey, revision });
  const ledger: VerificationLedger = {
    ...base,
    ...(request.payloadHash === undefined ? {} : { payloadHash: request.payloadHash }),
    certificates: upsertVerificationEntry({
      ledger: base,
      entry: entry({ ...FULL_GATE_RUN, ...request.entryOverrides })
    }).ledger.certificates
  };
  return writeVerificationLedger({ controlRoot: request.fixtureRoot, ledger });
}

function createRevisionGateFixture(root: string): { fixtureRoot: string; planPath: string } {
  const fixtureRoot = path.join(root, 'revision-aware-gate');
  const planPath = 'plan.md';
  fs.mkdirSync(fixtureRoot, { recursive: true });
  fs.writeFileSync(path.join(fixtureRoot, planPath), '# plan\n', 'utf8');
  fs.writeFileSync(path.join(fixtureRoot, 'tracked.txt'), 'before\n', 'utf8');
  fs.writeFileSync(path.join(fixtureRoot, '.gitignore'), 'issues/run/\n', 'utf8');
  fixtureGit(fixtureRoot, ['init', '--quiet']);
  fixtureGit(fixtureRoot, ['config', 'user.email', 'verification-self-test@example.com']);
  fixtureGit(fixtureRoot, ['config', 'user.name', 'verification-self-test']);
  fixtureGit(fixtureRoot, ['add', '--', planPath, 'tracked.txt', '.gitignore']);
  fixtureGit(fixtureRoot, ['commit', '--quiet', '-m', 'fixture']);
  return { fixtureRoot, planPath };
}

function runGateEntrySelfTests(fixtureRoot: string, planPath: string): void {
  const missing = readRevisionAwareMergeGate({
    controlRoot: fixtureRoot,
    targetKey: 'issue:missing',
    worktreePath: fixtureRoot,
    planPath
  });
  assert(missing.kind === 'blocked' && missing.reason === 'no-full-entry', 'expected a missing ledger to block');

  const environmentFingerprint = nodeVerificationRunnerEffects.environmentFingerprint();
  const satisfiedPath = seedFixtureGate({
    fixtureRoot,
    targetKey: 'issue:satisfied',
    planPath,
    entryOverrides: { environmentFingerprint }
  });
  const satisfiedBefore = fs.readFileSync(satisfiedPath, 'utf8');
  const satisfied = readRevisionAwareMergeGate({
    controlRoot: fixtureRoot,
    targetKey: 'issue:satisfied',
    worktreePath: fixtureRoot,
    planPath
  });
  assert(satisfied.kind === 'satisfied', 'expected a fresh full entry to satisfy the merge gate');
  assert(fs.readFileSync(satisfiedPath, 'utf8') === satisfiedBefore, 'expected the merge gate read not to write');

  seedFixtureGate({
    fixtureRoot,
    targetKey: 'issue:failed',
    planPath,
    entryOverrides: { environmentFingerprint, exitCode: 1 }
  });
  const failed = readRevisionAwareMergeGate({
    controlRoot: fixtureRoot,
    targetKey: 'issue:failed',
    worktreePath: fixtureRoot,
    planPath
  });
  assert(failed.kind === 'blocked' && failed.reason === 'failed-full-entry', 'expected a failed full entry to block');
}

function runGateStalenessSelfTests(fixtureRoot: string, planPath: string): void {
  const environmentFingerprint = nodeVerificationRunnerEffects.environmentFingerprint();
  const staleKey = 'issue:stale';
  seedFixtureGate({ fixtureRoot, targetKey: staleKey, planPath, entryOverrides: { environmentFingerprint } });
  fs.writeFileSync(path.join(fixtureRoot, 'tracked.txt'), 'after\n', 'utf8');
  const stale = readRevisionAwareMergeGate({
    controlRoot: fixtureRoot,
    targetKey: staleKey,
    worktreePath: fixtureRoot,
    planPath
  });
  assert(stale.kind === 'blocked' && stale.reason === 'stale-full-entry', 'expected a changed diff to stale the gate');

  const environmentKey = 'issue:environment';
  const environmentPath = seedFixtureGate({
    fixtureRoot,
    targetKey: environmentKey,
    planPath,
    entryOverrides: {
      environmentFingerprint: 'caller-supplied-old-environment',
      commandDigest: 'caller-supplied-command'
    },
    payloadHash: 'caller-supplied-payload'
  });
  const environmentBefore = fs.readFileSync(environmentPath, 'utf8');
  const changedEnvironment = readRevisionAwareMergeGate({
    controlRoot: fixtureRoot,
    targetKey: environmentKey,
    worktreePath: fixtureRoot,
    planPath
  });
  assert(
    changedEnvironment.kind === 'blocked' && changedEnvironment.reason === 'stale-full-entry',
    'expected the observed environment to stale the gate without caller payload or command inputs'
  );
  assert(
    fs.readFileSync(environmentPath, 'utf8') === environmentBefore,
    'expected observed environment staleness to remain a read-only decision'
  );
}

export function runRevisionAwareGateSelfTests(root: string): void {
  const { fixtureRoot, planPath } = createRevisionGateFixture(root);
  runGateEntrySelfTests(fixtureRoot, planPath);
  runGateStalenessSelfTests(fixtureRoot, planPath);
}

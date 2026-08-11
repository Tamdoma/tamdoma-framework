#!/usr/bin/env bun

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { createFixtureRepo, writeFixtureFile } from '../self-test-support';
import type { ContextPacket } from '../context-packet-model';
import { CONTEXT_PACKET_PROTOCOL } from '../context-packet-model';
import {
  buildContextPacket,
  buildDeltaVerifierPacketForTarget,
  buildQaPacketForTarget
} from '../context-packet-repository';
import {
  DELTA_VERIFIER_PACKET_PROTOCOL,
  buildDeltaVerifierPacket,
  deltaVerifierRiskTriggers,
  renderDeltaVerifierDecision
} from '../delta-verifier-packet';
import { renderQaPacket } from '../qa-packet';
import { renderVerificationLedger } from '../../verification/verification-codec';
import type { VerificationLedger } from '../../verification/verification-model';
import type { ChangedFileDigest } from '../../task-recovery/recovery-fingerprint';
import {
  contentDigest,
  diffFingerprint,
  nodeRecoveryEvidenceEffects,
  observeChangedFiles
} from '../../task-recovery/recovery-fingerprint';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(`verification integration self-test: ${message}`);
}

const ARTIFACT_ROOT = 'issues/open/sample';

const WORKTREE_ROOT = 'issues/worktrees/sample';

const LEDGER_PATH = 'issues/run/verification/issue%3Asample/ledger.json';

const RISKY_FILE = 'issues/config.yaml';

const UNRELATED_FILE = 'src/unrelated.ts';

const PLAN_MARKDOWN = `# Sample implementation brief${String.fromCharCode(10)}`;

function git(root: string, args: readonly string[]): void {
  execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'ignore', 'ignore'] });
}

interface ObservedRevision {
  head: string;
  digests: readonly ChangedFileDigest[];
}

function observe(root: string): ObservedRevision {
  const worktreePath = path.join(root, WORKTREE_ROOT);
  return {
    head: nodeRecoveryEvidenceEffects.headCommit(worktreePath),
    digests: observeChangedFiles({ worktreePath, effects: nodeRecoveryEvidenceEffects })
  };
}

// A real managed worktree, because the verification block is attached only when a worktree diff was
// observable: without one there is no revision to judge recorded freshness against.
function seedWorktreeFixture(root: string): void {
  writeFixtureFile(root, `${ARTIFACT_ROOT}/implementation/plan.md`, '# Sample implementation brief\n');
  writeFixtureFile(
    root,
    `${ARTIFACT_ROOT}/run-status.yaml`,
    'protocol: completion-records/v2\nnext_step: implementation.execute\nrecords: {}\n'
  );
  writeFixtureFile(root, UNRELATED_FILE, 'export const untouched = 1;\n');
  git(root, ['init', '--quiet']);
  git(root, ['config', 'user.email', 'self-test@example.invalid']);
  git(root, ['config', 'core.autocrlf', 'false']);
  git(root, ['config', 'user.name', 'Verification Integration Self Test']);
  git(root, ['add', '--all']);
  git(root, ['commit', '--quiet', '--message', 'seed']);
  git(root, ['worktree', 'add', '--quiet', '-b', 'worktree-sample', WORKTREE_ROOT]);
}

// Recorded against the revision the implementer had in front of it. Every later packet judges these
// entries against the revision it observes for itself, which is the behaviour under test.
function writeLedger(root: string, revision: ObservedRevision): void {
  const ledger: VerificationLedger = {
    protocol: 'verification-ledger/v1',
    targetKey: 'issue:sample',
    baseCommit: revision.head,
    diffFingerprint: diffFingerprint(revision.digests),
    planHash: contentDigest(Buffer.from(PLAN_MARKDOWN, 'utf8')),
    changedFiles: revision.digests,
    entries: [
      {
        id: 'V-01',
        command: 'bun test ./tests/unrelated',
        cwd: 'issues/.scripts',
        tier: 'focused',
        purpose: 'edit-loop check away from the declared contract surfaces',
        checklistIds: ['C1'],
        coveredPaths: ['src/'],
        startedAt: '2026-08-09T10:00:00.000Z',
        completedAt: '2026-08-09T10:00:05.000Z',
        exitCode: 0,
        outputDigest: contentDigest(Buffer.from('ok', 'utf8')),
        freshness: 'fresh'
      },
      {
        id: 'V-02',
        command: 'bun --no-install issues/.scripts/lifecycle.ts --self-test',
        cwd: 'issues/.scripts',
        tier: 'focused',
        purpose: 'edit-loop check on a declared contract surface',
        checklistIds: ['C2'],
        coveredPaths: [RISKY_FILE],
        startedAt: '2026-08-09T10:01:00.000Z',
        completedAt: '2026-08-09T10:01:09.000Z',
        exitCode: 0,
        outputDigest: contentDigest(Buffer.from('ok', 'utf8')),
        freshness: 'fresh'
      },
      {
        id: 'V-03',
        command: 'bun run quality',
        cwd: 'issues/.scripts',
        tier: 'full',
        purpose: 'pre-merge gate',
        checklistIds: [],
        coveredPaths: [],
        startedAt: '2026-08-09T10:02:00.000Z',
        completedAt: '2026-08-09T10:09:00.000Z',
        exitCode: 0,
        outputDigest: contentDigest(Buffer.from('ok', 'utf8')),
        freshness: 'fresh'
      }
    ],
    qualitySelfCheck: {
      standardHash: contentDigest(Buffer.from('standards', 'utf8')),
      measuredAt: '2026-08-09T10:10:00.000Z',
      evidencePath: `${ARTIFACT_ROOT}/implementation/plan.md`,
      findingIds: ['AQ-COMPLEXITY-01']
    }
  };
  writeFixtureFile(root, LEDGER_PATH, renderVerificationLedger(ledger));
}

function packetFor(root: string, stepKey: 'implementation.execute' | 'repair.execute'): ContextPacket {
  return buildContextPacket({ execRoot: root, locator: { target: 'issue', slug: 'sample' }, stepKey });
}

// The whole point of the block: a packet may only ever be more stale than the file it read. Nothing
// here re-records; the generator restates the stored ledger against the revision it just observed.
function runFreshnessSelfTests(root: string): void {
  const clean = packetFor(root, 'implementation.execute');
  assert(clean.verification !== undefined, 'expected an observable worktree diff to attach the verification block');
  assert(clean.verification.ledgerPath === LEDGER_PATH, `unexpected ledger locator ${clean.verification.ledgerPath}`);
  assert(
    clean.verification.freshEntryIds.join(',') === 'V-01,V-02,V-03' && clean.verification.staleEntryIds.length === 0,
    `expected an unchanged revision to leave every entry fresh, observed ${JSON.stringify(clean.verification)}`
  );
  assert(
    clean.verification.mergeGate.kind === 'satisfied' && clean.verification.reproduce.length === 0,
    'expected a fresh passing full run to satisfy the gate with nothing to reproduce'
  );
  assert(
    clean.verification.qualitySelfCheck?.findingIds.join(',') === 'AQ-COMPLEXITY-01',
    'expected the advisory evidence set measured against this revision to be carried'
  );

  // One unrelated edit: proportional invalidation, observed by the packet rather than by a writer.
  writeFixtureFile(root, path.join(WORKTREE_ROOT, UNRELATED_FILE), 'export const untouched = 2;\n');
  const edited = packetFor(root, 'implementation.execute');
  assert(edited.verification !== undefined, 'expected the block to survive an edit');
  assert(
    edited.verification.staleEntryIds.join(',') === 'V-01,V-03',
    `expected the covering focused entry and the full run to go stale, observed ${JSON.stringify(edited.verification.staleEntryIds)}`
  );
  assert(
    edited.verification.freshEntryIds.join(',') === 'V-02',
    'expected an unrelated edit to leave a non-covering focused result fresh'
  );
  assert(
    edited.verification.mergeGate.kind === 'blocked' && edited.verification.mergeGate.reason === 'stale-full-entry',
    'expected a stale full run to block the merge gate in the packet a reviewer receives'
  );
  assert(
    edited.verification.qualitySelfCheck === undefined,
    'expected an advisory evidence set measured against another revision to be dropped rather than carried'
  );
  assert(
    edited.verification.reproduce.map((mark) => `${mark.entryId}:${mark.reason}`).join(',') ===
      'V-01:stale-evidence,V-03:stale-evidence',
    `unexpected reproduction marks ${JSON.stringify(edited.verification.reproduce)}`
  );
}

// The declared contract surfaces are the only representable statement of "risk-critical". This is
// the case that separates reuse from reproduction: the entry is fresh — nothing has changed since it
// was recorded — and it still has to be run again, because the surface it covers is one this diff
// touches and the repository declared it contract-carrying.
function runRiskySurfaceSelfTests(root: string): void {
  fs.appendFileSync(path.join(root, WORKTREE_ROOT, RISKY_FILE), `# touched${String.fromCharCode(10)}`, 'utf8');
  writeLedger(root, observe(root));
  const packet = packetFor(root, 'implementation.execute');
  assert(packet.verification !== undefined, 'expected the verification block after the risky edit');
  assert(
    packet.verification.staleEntryIds.length === 0,
    `expected evidence recorded at this revision to stay fresh, observed ${JSON.stringify(packet.verification.staleEntryIds)}`
  );
  assert(
    packet.verification.reproduce.map((mark) => `${mark.entryId}:${mark.reason}`).join(',') ===
      'V-02:risk-critical-surface',
    `expected exactly the entry covering the declared surface to be reproduced, observed ${JSON.stringify(packet.verification.reproduce)}`
  );
  assert(
    packet.verification.mergeGate.kind === 'satisfied',
    'expected a reproduction obligation to leave the merge gate satisfied rather than blocking it'
  );
}

function runQaBriefSelfTests(root: string): void {
  const rendered = renderQaPacket(
    buildQaPacketForTarget({ execRoot: root, locator: { target: 'issue', slug: 'sample' } })
  );
  assert(
    rendered.includes(`verification {"ledgerPath":"${LEDGER_PATH}"`),
    `expected the QA brief to carry the recorded evidence block ${rendered}`
  );
  assert(!rendered.includes('outputDigest'), 'expected the QA brief to carry entry pointers rather than entry content');
}

// The gate, tested where it is decided: a pure predicate over facts the packet already carries.
function runRiskTriggerSelfTests(): void {
  assert(
    deltaVerifierRiskTriggers({ changedPaths: ['src/a.ts'], contractSurfaces: [RISKY_FILE], spannedScopes: ['src/'] })
      .length === 0,
    'expected an ordinary repair inside one scope to fire no trigger'
  );
  assert(
    deltaVerifierRiskTriggers({
      changedPaths: [RISKY_FILE],
      contractSurfaces: [RISKY_FILE],
      spannedScopes: ['repository root']
    }).join(',') === 'contract-surface-touched',
    'expected a declared contract surface in the delta to fire its trigger'
  );
  assert(
    deltaVerifierRiskTriggers({
      changedPaths: ['src/a.ts'],
      contractSurfaces: [],
      spannedScopes: ['docs/', 'src/']
    }).join(',') === 'declared-scope-crossed',
    'expected a repair spanning two declared scopes to fire its trigger'
  );
  assert(
    deltaVerifierRiskTriggers({
      changedPaths: ['src/a.ts'],
      contractSurfaces: [],
      spannedScopes: ['src/'],
      mergeVerdicts: { a: 'merge-ready', b: 'not-yet-merge-ready' }
    }).join(',') === 'reviewer-disagreement',
    'expected two slots recording opposite verdicts to fire the disagreement trigger'
  );
  assert(
    deltaVerifierRiskTriggers({
      changedPaths: ['src/a.ts'],
      contractSurfaces: [],
      spannedScopes: ['src/'],
      mergeVerdicts: { a: 'merge-ready' }
    }).length === 0,
    'expected one unrecorded verdict to be silence rather than disagreement'
  );
}

function runDeltaVerifierGatingSelfTests(root: string): void {
  const packet = packetFor(root, 'repair.execute');
  const noTrigger = buildDeltaVerifierPacket({
    packet,
    signals: { changedPaths: [UNRELATED_FILE], contractSurfaces: [], spannedScopes: [] }
  });
  assert(
    noTrigger.kind === 'parent-performs' && noTrigger.reason === 'no-risk-trigger',
    'expected an untriggered repair to leave the child budget unspent'
  );
  assert(
    renderDeltaVerifierDecision(noTrigger) ===
      `${DELTA_VERIFIER_PACKET_PROTOCOL} parent-performs {"reason":"no-risk-trigger"}\n`,
    'expected a refusal to render as one self-describing line'
  );

  const triggered = buildDeltaVerifierPacket({
    packet,
    signals: { changedPaths: [RISKY_FILE], contractSurfaces: [RISKY_FILE], spannedScopes: [] }
  });
  assert(triggered.kind === 'spawn', 'expected a fired trigger to warrant the one permitted child');
  assert(
    triggered.packet.authority.modelCallCheckpoint === 10 && triggered.packet.authority.modelCallHandback === 18,
    'expected the delta verifier to carry roughly half a bounded QA budget'
  );
  assert(
    triggered.packet.authority.permittedEdits.length === 0,
    'expected the delta verifier to edit nothing, leaving the repair pass the only writer'
  );
  assert(
    triggered.packet.plan.path === `${ARTIFACT_ROOT}/implementation/plan.md`,
    'expected the brief to name the plan the packet vouched for'
  );
  const rendered = renderDeltaVerifierDecision(triggered);
  assert(
    rendered.startsWith(`=== ${DELTA_VERIFIER_PACKET_PROTOCOL} ===\nauthority `),
    `unexpected delta-verifier brief prefix ${rendered}`
  );
  assert(
    rendered.includes('triggers ["contract-surface-touched"]'),
    'expected the brief to state why it was warranted'
  );

  // Through the CLI-facing builder, which derives the signals from the packet rather than from a
  // second observation: the fixture worktree edited `issues/config.yaml`, which the fixture config
  // declares as a live anchor surface, so the same trigger fires end to end.
  const decided = buildDeltaVerifierPacketForTarget({ execRoot: root, locator: { target: 'issue', slug: 'sample' } });
  assert(
    decided.kind === 'spawn' && decided.packet.triggers.join(',') === 'contract-surface-touched',
    `expected the target-level gate to derive its trigger from the packet, observed ${JSON.stringify(decided)}`
  );
}

export function runVerificationIntegrationSelfTests(): void {
  const { root } = createFixtureRepo();
  try {
    seedWorktreeFixture(root);
    writeLedger(root, observe(root));
    assert(
      buildContextPacket({
        execRoot: root,
        locator: { target: 'issue', slug: 'sample' },
        stepKey: 'planning.position.a'
      }).verification === undefined,
      `expected a step whose ${CONTEXT_PACKET_PROTOCOL} policy verifies nothing to carry no verification block`
    );
    runFreshnessSelfTests(root);
    runQaBriefSelfTests(root);
    runRiskySurfaceSelfTests(root);
    runRiskTriggerSelfTests();
    runDeltaVerifierGatingSelfTests(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

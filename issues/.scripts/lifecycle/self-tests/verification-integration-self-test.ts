#!/usr/bin/env bun

import { runExecFileSync } from '../../child-process';
import * as fs from 'fs';
import * as path from 'path';
import { clonedFixtureRepo, writeFixtureFile } from '../self-test-support';
import type { ContextPacket } from '../context-packet-model';
import { CONTEXT_PACKET_PROTOCOL } from '../context-packet-model';
import {
  buildContextPacket,
  buildDeltaVerifierPacketForTarget,
  buildQaPacketForTarget
} from '../context-packet-repository';
import type { DeltaVerifierRiskSignals, ReQaRepairDiff } from '../delta-verifier-packet';
import {
  DELTA_VERIFIER_PACKET_PROTOCOL,
  buildDeltaVerifierPacket,
  deltaVerifierRiskTriggers,
  renderDeltaVerifierDecision
} from '../delta-verifier-packet';
import type { TaskRecoveryFinding } from '../../task-recovery/recovery-model';
import { snapshotPacketWorktree } from '../packet-worktree';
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

// Signals no risk trigger fires on, so the re-QA lane's answers are its own rather than the repair
// pass's gate leaking into it.
const NO_RISK_SIGNALS: DeltaVerifierRiskSignals = { changedPaths: [], contractSurfaces: [], spannedScopes: [] };

const PLAN_MARKDOWN = `# Sample implementation brief${String.fromCharCode(10)}`;

const VERIFICATION_ENTRY = path.resolve(import.meta.dir, '../../verification.ts');

function git(root: string, args: readonly string[]): void {
  runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'ignore', 'ignore'] });
}

interface ObservedRevision {
  head: string;
  digests: readonly ChangedFileDigest[];
}

function observe(root: string, changedPaths: readonly string[] = []): ObservedRevision {
  const worktreePath = path.join(root, WORKTREE_ROOT);
  return {
    head: nodeRecoveryEvidenceEffects.headCommit(worktreePath),
    digests: observeChangedFiles({
      worktreePath,
      effects: { ...nodeRecoveryEvidenceEffects, listChangedPaths: () => changedPaths }
    })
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
    protocol: 'verification-ledger/v2',
    targetKey: 'issue:sample',
    baseCommit: revision.head,
    diffFingerprint: diffFingerprint(revision.digests),
    planHash: contentDigest(Buffer.from(PLAN_MARKDOWN, 'utf8')),
    changedFiles: revision.digests,
    // One plan-named requirement, on a surface the repository declares contract-carrying, so the
    // packet can be measured against both the reuse case and the risk case.
    requirements: [
      {
        id: 'R-01',
        command: 'bun --no-install issues/.scripts/lifecycle.ts --self-test',
        cwd: 'issues/.scripts',
        tier: 'affected',
        source: 'plan',
        coveredPaths: [RISKY_FILE]
      }
    ],
    certificates: [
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
        requirementId: 'R-01',
        command: 'bun --no-install issues/.scripts/lifecycle.ts --self-test',
        cwd: 'issues/.scripts',
        tier: 'affected',
        purpose: 'plan requirement on a declared contract surface',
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
        requirementId: 'R-00',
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

function assertCommittedBranchObservation(root: string, baseCommit: string | undefined): void {
  const worktreePath = path.join(root, WORKTREE_ROOT);
  git(worktreePath, ['add', '--all']);
  git(worktreePath, ['commit', '--quiet', '--message', 'implementation change']);
  runExecFileSync(
    process.execPath,
    [
      VERIFICATION_ENTRY,
      'record',
      'issue',
      'sample',
      '--worktree',
      worktreePath,
      '--plan',
      `${ARTIFACT_ROOT}/implementation/plan.md`,
      '--command',
      'git status --short',
      '--tier',
      'full',
      '--purpose',
      'committed branch merge gate regression'
    ],
    { cwd: root, encoding: 'utf8', stdio: ['ignore', 'ignore', 'ignore'] }
  );
  const committed = packetFor(root, 'implementation.execute');
  const expected = observe(root, [UNRELATED_FILE]);
  const headDiff = runExecFileSync('git', ['-C', worktreePath, 'diff', 'HEAD', '--name-only'], { encoding: 'utf8' });
  assert(headDiff.trim().length === 0, 'expected the committed implementation worktree to be clean relative to HEAD');
  assert(committed.diff?.baseCommit === baseCommit, 'expected the control-root merge base to remain stable');
  assert(committed.diff?.headCommit === expected.head, 'expected the packet to report the committed branch head');
  assert(
    committed.diff?.changedFiles.join(',') === UNRELATED_FILE,
    `expected the committed changed path in the packet, observed ${JSON.stringify(committed.diff?.changedFiles)}`
  );
  assert(
    committed.diff?.fingerprint === diffFingerprint(expected.digests),
    'expected the committed current contents to produce the packet fingerprint'
  );
  assert(
    committed.verification?.satisfied.join(',') === 'R-00,R-01',
    `expected the post-commit gate to satisfy both requirements, observed ${JSON.stringify(committed.verification?.satisfied)}`
  );
  assert(
    committed.verification?.mergeGate.kind === 'satisfied',
    'expected a full entry recorded after the commit to satisfy the packet merge gate'
  );
}

// The whole point of the block: a packet may only ever be more stale than the file it read. Nothing
// here re-records; the generator restates the stored ledger against the revision it just observed.
function runFreshnessSelfTests(root: string): void {
  const clean = packetFor(root, 'implementation.execute');
  assert(clean.verification !== undefined, 'expected an observable worktree diff to attach the verification block');
  assert(clean.verification.ledgerPath === LEDGER_PATH, `unexpected ledger locator ${clean.verification.ledgerPath}`);
  assert(
    clean.verification.satisfied.join(',') === 'R-00,R-01',
    `expected an unchanged revision to satisfy every requirement, observed ${JSON.stringify(clean.verification)}`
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
    edited.verification.satisfied.join(',') === 'R-01',
    `expected the requirement away from the edit to stay satisfied, observed ${JSON.stringify(edited.verification.satisfied)}`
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
    edited.verification.reproduce.map((obligation) => `${obligation.requirementId}:${obligation.reason}`).join(',') ===
      'R-00:stale-evidence',
    `unexpected obligations ${JSON.stringify(edited.verification.reproduce)}`
  );

  assertCommittedBranchObservation(root, clean.diff?.baseCommit);
}

// The declared contract surfaces are the only representable statement of "risk-critical". This is
// the case that separates reuse from reproduction: the entry is fresh — nothing has changed since it
// was recorded — and it still has to be run again, because the surface it covers is one this diff
// touches and the repository declared it contract-carrying.
function runRiskySurfaceSelfTests(root: string): void {
  fs.appendFileSync(path.join(root, WORKTREE_ROOT, RISKY_FILE), `# touched${String.fromCharCode(10)}`, 'utf8');
  writeLedger(root, observe(root, [RISKY_FILE, UNRELATED_FILE]));
  const packet = packetFor(root, 'implementation.execute');
  assert(packet.verification !== undefined, 'expected the verification block after the risky edit');
  assert(
    packet.verification.satisfied.join(',') === 'R-00',
    `expected the full gate recorded at this revision to stay satisfied, observed ${JSON.stringify(packet.verification.satisfied)}`
  );
  assert(
    packet.verification.reproduce.map((obligation) => `${obligation.requirementId}:${obligation.reason}`).join(',') ===
      'R-01:risk-critical-surface',
    `expected exactly the requirement covering the declared surface to be reproduced, observed ${JSON.stringify(packet.verification.reproduce)}`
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
    triggered.packet.authority.modelCallCheckpoint === 20 && triggered.packet.authority.modelCallHandback === 35,
    'expected the delta verifier to carry the bounded QA backstop budget'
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
    rendered.startsWith(`=== ${DELTA_VERIFIER_PACKET_PROTOCOL} ===\nlane "repair-risk-gated"\nauthority `),
    `unexpected delta-verifier brief prefix ${rendered}`
  );
  assert(
    rendered.includes('No remedy-free finding'),
    'expected the delta-verifier brief to carry the executable-remedy contract'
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
  assert(
    decided.kind === 'spawn' && decided.packet.lane === 'repair-risk-gated',
    'expected a round-less request to stay on the repair pass lane'
  );
}

function finding(surface: string): TaskRecoveryFinding {
  return { id: 'F-01', severity: 'blocking', surface, summary: 'sample finding' };
}

function repairDiff(changedFiles: readonly string[]): ReQaRepairDiff {
  return {
    kind: 'available',
    diff: { baselineTree: '1'.repeat(40), currentTree: '2'.repeat(40), changedFiles }
  };
}

function runReQaDefaultOnSelfTests(packet: ContextPacket): void {
  const inScope = { findings: [finding(RISKY_FILE)] };
  const scopedRepair = repairDiff([RISKY_FILE]);
  const round1 = buildDeltaVerifierPacket({ packet, signals: NO_RISK_SIGNALS, recovery: inScope, reQaRound: 1 });
  assert(
    round1.kind === 'full-scope-qa' && round1.reason === 'round-1',
    `expected QA round 1 to stay a full-scope review, observed ${JSON.stringify(round1)}`
  );
  assert(
    renderDeltaVerifierDecision(round1) === `${DELTA_VERIFIER_PACKET_PROTOCOL} full-scope-qa {"reason":"round-1"}\n`,
    'expected a full-scope answer to render as one self-describing line'
  );
  const round2 = buildDeltaVerifierPacket({
    packet,
    signals: NO_RISK_SIGNALS,
    recovery: inScope,
    reQaRound: 2,
    reQaRepairDiff: scopedRepair
  });
  assert(
    round2.kind === 'spawn' && round2.packet.lane === 'implementation-re-qa' && round2.packet.triggers.length === 0,
    `expected round 2 to spawn an untriggered delta verifier, observed ${JSON.stringify(round2)}`
  );
  assert(
    round2.kind === 'spawn' &&
      round2.packet.authority.modelCallCheckpoint === 20 &&
      round2.packet.authority.modelCallHandback === 35,
    'expected the delta verifier to carry a backstop budget rather than a near-median one'
  );
  assert(
    round2.kind === 'spawn' && round2.packet.findings.map((open) => open.id).join(',') === 'F-01',
    'expected the brief to carry the open findings as the delta scope'
  );
  assert(
    round2.kind === 'spawn' && round2.packet.diff.changedFiles.join(',') === RISKY_FILE,
    `expected the brief to carry only the repair delta, observed ${JSON.stringify(round2)}`
  );
}

function runReQaEscalationSelfTests(packet: ContextPacket): void {
  const inScope = { findings: [finding(RISKY_FILE)] };
  const scopedRepair = repairDiff([RISKY_FILE]);
  const { diff: observedDiff, ...packetWithoutDiff } = packet;
  assert(observedDiff !== undefined, 'expected a diff to remove for the fail-closed fixture');
  const base = { packet, signals: NO_RISK_SIGNALS, recovery: inScope, reQaRound: 2, reQaRepairDiff: scopedRepair };
  const escalations: readonly (readonly [string, Parameters<typeof buildDeltaVerifierPacket>[0]])[] = [
    ['round-unstated', { packet, signals: NO_RISK_SIGNALS, recovery: inScope }],
    ['no-worktree-diff', { ...base, packet: packetWithoutDiff }],
    ['repair-baseline-unstated', { packet, signals: NO_RISK_SIGNALS, recovery: inScope, reQaRound: 2 }],
    ['no-repair-diff', { ...base, reQaRepairDiff: repairDiff([]) }],
    ['findings-scope-unclear', { packet, signals: NO_RISK_SIGNALS, reQaRound: 2, reQaRepairDiff: scopedRepair }],
    ['finding-survived-two-repairs', { ...base, reQaRound: 3 }],
    ['diff-outside-findings-scope', { ...base, recovery: { findings: [finding(`${RISKY_FILE}.backup`)] } }]
  ];
  escalations.forEach(([reason, request]) => {
    const decision = buildDeltaVerifierPacket(request);
    assert(
      decision.kind === 'full-scope-qa' && decision.reason === reason,
      `expected ${reason} to force a full-scope round, observed ${JSON.stringify(decision)}`
    );
  });
}

function runReQaSnapshotSelfTests(root: string): void {
  const worktreePath = path.join(root, WORKTREE_ROOT);
  const baseline = snapshotPacketWorktree(worktreePath);
  fs.appendFileSync(path.join(worktreePath, RISKY_FILE), `# repaired${String.fromCharCode(10)}`, 'utf8');
  const throughCli = buildDeltaVerifierPacketForTarget({
    execRoot: root,
    locator: { target: 'issue', slug: 'sample' },
    reQaRound: 2,
    reQaBaseline: baseline
  });
  assert(
    throughCli.kind === 'full-scope-qa' && throughCli.reason === 'findings-scope-unclear',
    `expected a round with no recorded open findings to escalate fail-closed, observed ${JSON.stringify(throughCli)}`
  );

  git(worktreePath, ['add', '--all']);
  git(worktreePath, ['commit', '--quiet', '--message', 'move repair baseline head']);
  const headMoved = buildDeltaVerifierPacketForTarget({
    execRoot: root,
    locator: { target: 'issue', slug: 'sample' },
    reQaRound: 2,
    reQaBaseline: baseline
  });
  assert(
    headMoved.kind === 'full-scope-qa' && headMoved.reason === 'repair-baseline-head-moved',
    `expected a moved baseline head to escalate fail-closed, observed ${JSON.stringify(headMoved)}`
  );
}

// The re-QA lane: default-on from round 2, and full scope wherever the delta cannot be bounded.
// Round 1 and the escalations are proven on the same packet the delta rounds run on, so the only
// difference between them is the decision.
function runReQaLaneSelfTests(root: string): void {
  const packet = packetFor(root, 'implementation.execute');
  assert(packet.diff !== undefined, 'expected the fixture implementation packet to carry a worktree diff');
  runReQaDefaultOnSelfTests(packet);
  runReQaEscalationSelfTests(packet);
  runReQaSnapshotSelfTests(root);
}

export function runVerificationIntegrationSelfTests(): void {
  const { root } = clonedFixtureRepo();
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
    runReQaLaneSelfTests(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

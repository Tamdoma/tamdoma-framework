#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { parseTaskRecoveryFindings, parseTaskRecoveryPacket, renderTaskRecoveryPacket } from './recovery-codec';
import type { RecoveryEvidenceEffects } from './recovery-fingerprint';
import {
  ABSENT_CONTENT_DIGEST,
  contentDigest,
  diffFingerprint,
  nodeRecoveryEvidenceEffects,
  observeChangedFiles
} from './recovery-fingerprint';
import type { TaskRecoveryIdentity, TaskRecoveryNarrative, TaskRecoveryPacket } from './recovery-model';
import { taskRecoveryCommits, taskRecoveryPacket, taskRecoveryTargetSegment } from './recovery-model';
import { decideTaskRecovery } from './recovery-policy';
import { runTaskRecoveryConcurrencySelfTests } from './recovery-concurrency-self-test';
import {
  clearTaskRecoveryPackets,
  markTaskRecoveryPacket,
  readTaskRecoveryPacket,
  refreshTaskRecoveryPacket,
  taskRecoveryPacketPath
} from './recovery-store';

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(`task-recovery self-test: ${message}`);
}

function assertThrows(operation: () => unknown, expected: string): void {
  try {
    operation();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    assert(message.includes(expected), `expected ${JSON.stringify(expected)} in ${JSON.stringify(message)}`);
    return;
  }
  throw new Error(`task-recovery self-test: expected a throw containing ${JSON.stringify(expected)}`);
}

const NARRATIVE: TaskRecoveryNarrative = {
  role: 'implementer',
  status: 'working',
  planPath: 'issues/open/sample/implementation/plan.md',
  parentSessionId: 'parent-1',
  completedChecklistIds: ['C1', 'C2'],
  openChecklistIds: ['C3'],
  verificationEntryIds: ['V1'],
  findings: [
    { id: 'F1', severity: 'blocking', surface: 'src/a.ts', summary: 'missing guard', smallestRemedy: 'add guard' },
    { id: 'F2', severity: 'advisory', surface: 'src/b.ts', summary: 'long function' }
  ],
  lastCompletedAction: 'implemented work package 2 of 4',
  nextExactAction: 'run the focused self-test for work package 3'
};

function fixturePacket(): TaskRecoveryPacket {
  return taskRecoveryPacket({
    identity: { targetKey: 'issue:sample', semanticStep: 'implementation.execute' },
    narrative: NARRATIVE,
    evidence: {
      planHash: contentDigest(Buffer.from('# plan', 'utf8')),
      diffFingerprint: diffFingerprint([{ path: 'src/a.ts', contentHash: contentDigest(Buffer.from('a', 'utf8')) }]),
      observedHead: 'a'.repeat(40),
      changedFiles: ['src/a.ts'],
      updatedAt: '2026-08-08T10:00:00.000Z'
    }
  });
}

function runCodecSelfTests(): void {
  const packet = fixturePacket();
  const rendered = renderTaskRecoveryPacket(packet);
  const parsed = parseTaskRecoveryPacket(rendered, 'implementation.execute.json');
  assert(JSON.stringify(parsed) === JSON.stringify(packet), 'expected a codec round trip');
  assert(renderTaskRecoveryPacket(parsed) === rendered, 'expected a byte-identical re-render');
  assert(parsed.headCommit === undefined, 'expected no head commit before any commit lands');

  assertThrows(
    () => parseTaskRecoveryPacket(JSON.stringify({ ...packet, extra: 1 }), 'packet.json'),
    'unexpected fields'
  );
  assertThrows(
    () => parseTaskRecoveryPacket(JSON.stringify({ ...packet, protocol: 'task-recovery/v2' }), 'packet.json'),
    'expected task-recovery/v1'
  );
  assertThrows(
    () => parseTaskRecoveryPacket(JSON.stringify({ ...packet, semanticStep: 'implementation.invent' }), 'packet.json'),
    'expected one of'
  );
  assertThrows(
    () =>
      parseTaskRecoveryPacket(
        JSON.stringify({ ...packet, findings: [packet.findings[0], packet.findings[0]] }),
        'packet.json'
      ),
    'duplicate finding ids'
  );
  assertThrows(() => parseTaskRecoveryFindings('[{"id":"F1"}]', 'findings.json'), 'expected a non-empty string');
  assert(parseTaskRecoveryFindings('[]', 'findings.json').length === 0, 'expected an empty findings array to parse');
}

function runIdentitySelfTests(): void {
  assert(taskRecoveryTargetSegment('issue:sample') === 'issue%3Asample', 'expected a percent-encoded issue segment');
  assert(
    decodeURIComponent(taskRecoveryTargetSegment('series:opt:05')) === 'series:opt:05',
    'expected the target segment to round trip'
  );
  assertThrows(() => taskRecoveryTargetSegment(''), 'target key must be a non-empty string');

  const head = 'b'.repeat(40);
  assert(taskRecoveryCommits({ observedHead: head }).baseCommit === head, 'expected a first write to seed the base');
  assert(
    taskRecoveryCommits({ observedHead: head }).headCommit === undefined,
    'expected no head commit while head equals base'
  );
  const advanced = taskRecoveryCommits({ existingBaseCommit: 'a'.repeat(40), observedHead: head });
  assert(advanced.baseCommit === 'a'.repeat(40), 'expected the base commit to carry forward');
  assert(advanced.headCommit === head, 'expected an advanced head to be recorded');
}

interface FakeWorktree {
  worktreePath: string;
  changed: string[];
  contents: Map<string, string>;
  head: string;
  now: string;
}

function fakeWorktree(): FakeWorktree {
  return {
    worktreePath: path.join(os.tmpdir(), 'task-recovery-fake'),
    changed: ['src/a.ts', 'src/b.ts'],
    contents: new Map([
      ['src/a.ts', 'alpha'],
      ['src/b.ts', 'beta'],
      ['issues/open/sample/implementation/plan.md', '# plan']
    ]),
    head: 'c'.repeat(40),
    now: '2026-08-08T11:00:00.000Z'
  };
}

function fakeEffects(worktree: FakeWorktree): RecoveryEvidenceEffects {
  return {
    listChangedPaths: () => worktree.changed,
    readFileBytes: (filePath) => {
      const relative = path.relative(worktree.worktreePath, filePath).split(path.sep).join('/');
      const content = worktree.contents.get(relative);
      return content === undefined ? undefined : Buffer.from(content, 'utf8');
    },
    headCommit: () => worktree.head,
    now: () => worktree.now
  };
}

function fingerprintOf(worktree: FakeWorktree): string {
  return diffFingerprint(observeChangedFiles({ worktreePath: worktree.worktreePath, effects: fakeEffects(worktree) }));
}

function runFingerprintSelfTests(): void {
  const worktree = fakeWorktree();
  const baseline = fingerprintOf(worktree);
  assert(baseline.startsWith('sha256:'), 'expected an algorithm-qualified fingerprint');

  worktree.changed = ['src/b.ts', 'src/a.ts'];
  assert(fingerprintOf(worktree) === baseline, 'expected report order not to change the fingerprint');

  worktree.contents.set('src/unrelated.ts', 'gamma');
  assert(fingerprintOf(worktree) === baseline, 'expected an unreported file not to change the fingerprint');

  worktree.contents.set('src/b.ts', 'beta edited');
  assert(fingerprintOf(worktree) !== baseline, 'expected an edited reported file to change the fingerprint');

  worktree.contents.set('src/b.ts', 'beta');
  worktree.contents.delete('src/a.ts');
  const deleted = observeChangedFiles({ worktreePath: worktree.worktreePath, effects: fakeEffects(worktree) });
  assert(
    deleted.some((digest) => digest.path === 'src/a.ts' && digest.contentHash === ABSENT_CONTENT_DIGEST),
    'expected a reported-but-absent file to carry the absent sentinel'
  );
}

function git(root: string, args: readonly string[]): string {
  return runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
}

function runGitFingerprintSelfTests(root: string): void {
  fs.mkdirSync(root, { recursive: true });
  git(root, ['init', '--quiet']);
  git(root, ['config', 'user.email', 'self-test@example.invalid']);
  git(root, ['config', 'user.name', 'Task Recovery Self Test']);
  fs.writeFileSync(path.join(root, 'kept.txt'), 'kept', 'utf8');
  fs.writeFileSync(path.join(root, 'edited.txt'), 'before', 'utf8');
  git(root, ['add', '--all']);
  git(root, ['commit', '--quiet', '--message', 'seed']);

  const clean = diffFingerprint(observeChangedFiles({ worktreePath: root, effects: nodeRecoveryEvidenceEffects }));
  fs.writeFileSync(path.join(root, 'edited.txt'), 'after', 'utf8');
  const edited = diffFingerprint(observeChangedFiles({ worktreePath: root, effects: nodeRecoveryEvidenceEffects }));
  assert(edited !== clean, 'expected a tracked edit to change the git-observed fingerprint');

  const changed = observeChangedFiles({ worktreePath: root, effects: nodeRecoveryEvidenceEffects });
  assert(
    changed.length === 1 && changed[0].path === 'edited.txt',
    `expected only the edited file to be reported, got ${JSON.stringify(changed.map((digest) => digest.path))}`
  );
  fs.writeFileSync(path.join(root, 'untracked.txt'), 'new', 'utf8');
  assert(
    observeChangedFiles({ worktreePath: root, effects: nodeRecoveryEvidenceEffects }).some(
      (digest) => digest.path === 'untracked.txt'
    ),
    'expected an untracked file to be reported'
  );
  assert(/^[0-9a-f]{40}$/.test(nodeRecoveryEvidenceEffects.headCommit(root)), 'expected a full head commit');
}

function runPolicySelfTests(): void {
  const packet = fixturePacket();
  assert(
    decideTaskRecovery({ packet: undefined, observedFingerprint: packet.diffFingerprint }).kind === 'reconstruct',
    'expected an absent packet to route to reconstruct'
  );
  const matched = decideTaskRecovery({ packet, observedFingerprint: packet.diffFingerprint });
  assert(matched.kind === 'resume-at-next-action', 'expected a matching fingerprint to resume');
  assert(
    matched.kind === 'resume-at-next-action' && matched.nextExactAction === packet.nextExactAction,
    'expected the resume decision to carry the exact next action'
  );
  const drifted = decideTaskRecovery({ packet, observedFingerprint: 'sha256:other' });
  assert(drifted.kind === 'reconcile-then-resume', 'expected a mismatched fingerprint to reconcile first');
  assert(
    drifted.kind === 'reconcile-then-resume' && drifted.recordedFingerprint === packet.diffFingerprint,
    'expected the reconcile decision to carry both fingerprints'
  );
}

function runStoreSelfTests(controlRoot: string): void {
  const worktree = fakeWorktree();
  const identity = { targetKey: 'series:optimization:05', semanticStep: 'implementation.execute' } as const;
  const read = (): TaskRecoveryPacket | undefined => readTaskRecoveryPacket({ controlRoot, identity });

  assert(read() === undefined, 'expected no packet before the first write');
  assert(
    decideTaskRecovery({ packet: read(), observedFingerprint: fingerprintOf(worktree) }).kind === 'reconstruct',
    'expected the first recovery question to reconstruct'
  );

  const first = refreshTaskRecoveryPacket({
    controlRoot,
    worktreePath: worktree.worktreePath,
    identity,
    narrative: NARRATIVE,
    effects: fakeEffects(worktree)
  });
  assert(
    first.filePath === taskRecoveryPacketPath(controlRoot, identity),
    'expected the canonical per-target, per-step packet path'
  );
  assert(first.packet.changedFiles.join(',') === 'src/a.ts,src/b.ts', 'expected the ordered changed-file list');
  assert(
    decideTaskRecovery({ packet: read(), observedFingerprint: fingerprintOf(worktree) }).kind ===
      'resume-at-next-action',
    'expected reconstruction to happen once, then resume'
  );

  worktree.contents.set('src/b.ts', 'beta edited');
  assert(
    decideTaskRecovery({ packet: read(), observedFingerprint: fingerprintOf(worktree) }).kind ===
      'reconcile-then-resume',
    'expected a changed worktree to reconcile before resuming'
  );

  worktree.head = 'd'.repeat(40);
  worktree.now = '2026-08-08T12:00:00.000Z';
  const second = refreshTaskRecoveryPacket({
    controlRoot,
    worktreePath: worktree.worktreePath,
    identity,
    narrative: { ...NARRATIVE, status: 'interrupted', lastCompletedAction: 'work package 3' },
    effects: fakeEffects(worktree)
  });
  assert(second.packet.baseCommit === first.packet.baseCommit, 'expected the base commit to survive a refresh');
  assert(second.packet.headCommit === worktree.head, 'expected a committed advance to appear as the head commit');
  assert(second.packet.status === 'interrupted', 'expected the refreshed narrative to be stored');
  assert(second.packet.updatedAt === worktree.now, 'expected the refresh to restamp the update time');
  assert(
    decideTaskRecovery({ packet: read(), observedFingerprint: fingerprintOf(worktree) }).kind ===
      'resume-at-next-action',
    'expected the reconciled packet to resume again'
  );

  worktree.contents.delete('issues/open/sample/implementation/plan.md');
  assertThrows(
    () =>
      refreshTaskRecoveryPacket({
        controlRoot,
        worktreePath: worktree.worktreePath,
        identity,
        narrative: NARRATIVE,
        effects: fakeEffects(worktree)
      }),
    'implementation plan is absent'
  );
}

function runPayloadMirrorRecoverySelfTest(controlRoot: string): void {
  const worktree = fakeWorktree();
  const canonical = 'issues/.scripts/example.ts';
  const mirror = `skills/init-issues/payload/${canonical}`;
  worktree.changed = [canonical, mirror, 'src/a.ts'];
  worktree.contents.set(canonical, 'same');
  worktree.contents.set(mirror, 'same');
  const identity = { targetKey: 'issue:payload-mirror', semanticStep: 'implementation.execute' } as const;
  const written = refreshTaskRecoveryPacket({
    controlRoot,
    worktreePath: worktree.worktreePath,
    identity,
    narrative: NARRATIVE,
    effects: fakeEffects(worktree)
  });
  assert(
    written.packet.changedFiles.join(',') === `${canonical},src/a.ts,payload-mirrors: 1 files, parity passed`,
    `expected recovery rendering to collapse payload mirrors, observed ${JSON.stringify(written.packet.changedFiles)}`
  );
  assert(
    written.packet.diffFingerprint === fingerprintOf(worktree),
    'expected recovery fingerprinting to retain the full uncollapsed inventory'
  );
}

function seedPacket(controlRoot: string, worktree: FakeWorktree, identity: TaskRecoveryIdentity): void {
  refreshTaskRecoveryPacket({
    controlRoot,
    worktreePath: worktree.worktreePath,
    identity,
    narrative: NARRATIVE,
    effects: fakeEffects(worktree)
  });
}

function requirePacket(controlRoot: string, identity: TaskRecoveryIdentity): TaskRecoveryPacket {
  const packet = readTaskRecoveryPacket({ controlRoot, identity });
  if (packet === undefined) throw new Error('task-recovery self-test: expected a stored packet');
  return packet;
}

function runMarkSelfTests(controlRoot: string): void {
  const worktree = fakeWorktree();
  const identity: TaskRecoveryIdentity = { targetKey: 'issue:marked', semanticStep: 'implementation.execute' };
  const markedAt = '2026-08-08T13:00:00.000Z';

  const absent = markTaskRecoveryPacket({ controlRoot, identity, status: 'interrupted', now: () => markedAt });
  assert(absent.outcome === 'absent', 'expected a mark before the first refresh to report absent');
  assert(
    decideTaskRecovery({
      packet: readTaskRecoveryPacket({ controlRoot, identity }),
      observedFingerprint: fingerprintOf(worktree)
    }).kind === 'reconstruct',
    'expected a mark against an absent packet to leave the decision at reconstruct'
  );

  const refreshed = refreshTaskRecoveryPacket({
    controlRoot,
    worktreePath: worktree.worktreePath,
    identity,
    narrative: NARRATIVE,
    effects: fakeEffects(worktree)
  });
  const beforeDecision = decideTaskRecovery({
    packet: refreshed.packet,
    observedFingerprint: fingerprintOf(worktree)
  });

  const marked = markTaskRecoveryPacket({ controlRoot, identity, status: 'failed', now: () => markedAt });
  assert(marked.outcome === 'marked', 'expected a mark against a present packet to report marked');
  const stored = requirePacket(controlRoot, identity);
  assert(stored.status === 'failed', 'expected the mark to set the status');
  assert(stored.updatedAt === markedAt, 'expected the mark to restamp the update time');
  assert(
    renderTaskRecoveryPacket({ ...stored, status: refreshed.packet.status, updatedAt: refreshed.packet.updatedAt }) ===
      renderTaskRecoveryPacket(refreshed.packet),
    'expected a mark to leave every field but status and updatedAt byte-identical'
  );
  const afterDecision = decideTaskRecovery({ packet: stored, observedFingerprint: fingerprintOf(worktree) });
  assert(
    afterDecision.kind === beforeDecision.kind,
    'expected a mark landing between two refreshes not to change the recovery branch'
  );
  assert(
    afterDecision.kind === 'resume-at-next-action' && afterDecision.nextExactAction === NARRATIVE.nextExactAction,
    'expected a mark to leave the exact next action the holding agent recorded'
  );

  worktree.head = 'e'.repeat(40);
  worktree.now = '2026-08-08T14:00:00.000Z';
  const after = refreshTaskRecoveryPacket({
    controlRoot,
    worktreePath: worktree.worktreePath,
    identity,
    narrative: NARRATIVE,
    effects: fakeEffects(worktree)
  });
  assert(after.packet.baseCommit === refreshed.packet.baseCommit, 'expected a mark to preserve the base commit');
  assert(
    after.packet.status === NARRATIVE.status,
    'expected a refresh after a mark to restate the holding agent narrative'
  );
}

function runClearSelfTests(controlRoot: string): void {
  const worktree = fakeWorktree();
  const leaf: TaskRecoveryIdentity = { targetKey: 'series:optimization:05', semanticStep: 'implementation.execute' };
  const leafReview: TaskRecoveryIdentity = { targetKey: 'series:optimization:05', semanticStep: 'check.review' };
  const siblingLeaf: TaskRecoveryIdentity = {
    targetKey: 'series:optimization:06',
    semanticStep: 'implementation.execute'
  };
  const standalone: TaskRecoveryIdentity = { targetKey: 'issue:sample', semanticStep: 'implementation.execute' };
  for (const identity of [leaf, leafReview, siblingLeaf, standalone]) seedPacket(controlRoot, worktree, identity);

  const absent = clearTaskRecoveryPackets({ controlRoot, targetKey: 'issue:never-ran' });
  assert(absent.outcome === 'absent', 'expected an unknown target to report absent');
  assert(absent.removed.length === 0, 'expected an absent clear to remove nothing');

  const cleared = clearTaskRecoveryPackets({ controlRoot, targetKey: leaf.targetKey });
  assert(cleared.outcome === 'cleared', 'expected a present target to report cleared');
  assert(
    cleared.removed.join(',') === 'check.review,implementation.execute',
    `expected both of the leaf's semantic steps to be reported, got ${JSON.stringify(cleared.removed)}`
  );
  assert(readTaskRecoveryPacket({ controlRoot, identity: leaf }) === undefined, 'expected the leaf packet to be gone');
  assert(
    readTaskRecoveryPacket({ controlRoot, identity: leafReview }) === undefined,
    "expected every one of the target's packets to be gone"
  );
  assert(
    readTaskRecoveryPacket({ controlRoot, identity: siblingLeaf }) !== undefined,
    'expected a sibling series leaf to keep its packets'
  );
  assert(
    readTaskRecoveryPacket({ controlRoot, identity: standalone }) !== undefined,
    'expected an unrelated standalone target to keep its packets'
  );
  assert(
    decideTaskRecovery({
      packet: readTaskRecoveryPacket({ controlRoot, identity: leaf }),
      observedFingerprint: fingerprintOf(worktree)
    }).kind === 'reconstruct',
    'expected a cleared target to route the next decision to reconstruct'
  );
  assert(
    clearTaskRecoveryPackets({ controlRoot, targetKey: leaf.targetKey }).outcome === 'absent',
    'expected a second consecutive clear to report absent'
  );
}

export function runTaskRecoverySelfTest(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'task-recovery-'));
  try {
    runCodecSelfTests();
    runIdentitySelfTests();
    runFingerprintSelfTests();
    runGitFingerprintSelfTests(path.join(root, 'git'));
    runPolicySelfTests();
    runStoreSelfTests(path.join(root, 'control'));
    runPayloadMirrorRecoverySelfTest(path.join(root, 'payload-mirror-control'));
    runClearSelfTests(path.join(root, 'clear-control'));
    runMarkSelfTests(path.join(root, 'mark-control'));
    runTaskRecoveryConcurrencySelfTests(path.join(root, 'concurrency'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

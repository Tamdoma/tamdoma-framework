import type { ImplementationFootprint } from './implementation-footprint';
import { implementationFootprint } from './implementation-footprint';
import { assert } from './test-harness';
import { decideWipQueue, footprintOwnsClusters, renderWipQueueNarration } from './wip-policy';
import { renderWipBoard } from './wip-board';

export function footprintFixture(request: {
  targetKey: string;
  phase: ImplementationFootprint['phase'];
  nextStep: ImplementationFootprint['nextStep'];
  paths: readonly string[];
  separations?: readonly string[];
  origin?: ImplementationFootprint['origin'];
}): ImplementationFootprint {
  return implementationFootprint({
    targetKey: request.targetKey,
    origin: request.origin ?? 'plan',
    planFingerprint: 'abcd1234',
    phase: request.phase,
    nextStep: request.nextStep,
    paths: request.paths,
    separations: request.separations ?? [],
    recordedAt: '2026-08-10T00:00:00.000Z'
  });
}

const OWNER = footprintFixture({
  targetKey: 'issue:alpha',
  phase: 'C-fix',
  nextStep: 'repair.execute',
  paths: ['issues/.scripts/pair-orchestrator/dispatch.ts', 'issues/.scripts/pair-orchestrator/session-lock.ts']
});

function runWipPolicySelfTests(): void {
  const overlapping = footprintFixture({
    targetKey: 'issue:beta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['issues/.scripts/pair-orchestrator/dispatch.ts']
  });
  const queued = decideWipQueue({ semanticKey: 'implementation_execute', self: overlapping, others: [OWNER] });
  assert(queued.kind === 'queue' && queued.owner === 'issue:alpha', 'expected an overlapping execute to queue');
  assert(
    queued.kind === 'queue' &&
      renderWipQueueNarration('implementation_execute', queued) ===
        'implementation queued: shared pair-orchestrator footprint is active in issue:alpha',
    'expected the narration the plan states'
  );
  assert(
    decideWipQueue({ semanticKey: 'repair_execute', self: overlapping, others: [OWNER] }).kind === 'queue' &&
      decideWipQueue({ semanticKey: 'check_review', self: overlapping, others: [OWNER] }).kind === 'queue',
    'expected repair and final review to queue on the same overlap'
  );
  (['planning_position', 'implementation_position', 'implementation_synthesize', 'fidelity_audit'] as const).forEach(
    (semanticKey) =>
      assert(
        decideWipQueue({ semanticKey, self: overlapping, others: [OWNER] }).kind === 'proceed',
        `expected ${semanticKey} to stay parallel through an overlapping footprint`
      )
  );
  const disjoint = footprintFixture({
    targetKey: 'issue:gamma',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['issues/.scripts/merge-drain/merge-policy.ts']
  });
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: disjoint, others: [OWNER] }).kind === 'proceed',
    'expected a disjoint cluster to proceed'
  );
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: OWNER, others: [OWNER] }).kind === 'proceed',
    'expected a footprint never to queue behind itself'
  );
  const observedOwner = footprintFixture({
    targetKey: 'issue:alpha',
    phase: 'C-ready',
    nextStep: 'check.review',
    paths: ['issues/.scripts/pair-orchestrator/dispatch.ts'],
    origin: 'worktree-diff'
  });
  const observedDisjoint = footprintFixture({
    targetKey: 'issue:delta',
    phase: 'C-fix',
    nextStep: 'repair.execute',
    paths: ['issues/.scripts/pair-orchestrator/session-lock.ts'],
    origin: 'worktree-diff'
  });
  assert(
    decideWipQueue({ semanticKey: 'repair_execute', self: observedDisjoint, others: [observedOwner] }).kind ===
      'proceed',
    'expected two observed footprints with disjoint paths to proceed through a shared cluster'
  );
  assert(
    decideWipQueue({
      semanticKey: 'repair_execute',
      self: { ...observedDisjoint, origin: 'plan' },
      others: [observedOwner]
    }).kind === 'queue',
    'expected a predicted footprint to keep queueing on the shared cluster'
  );
  assert(
    decideWipQueue({
      semanticKey: 'repair_execute',
      self: observedDisjoint,
      others: [
        { ...observedOwner, paths: [...observedOwner.paths, 'issues/.scripts/pair-orchestrator/session-lock.ts'] }
      ]
    }).kind === 'queue',
    'expected observed footprints sharing a file to keep queueing'
  );
}

// The production deadlock: two owners whose guarded next steps queue behind each other can neither
// reach `D-merge`, so neither ever releases. The lowest target key proceeds; the rest keep waiting
// behind it. An owner whose next step is unguarded can progress on its own, so waiting behind it
// stays a real queue.
function runWipDeadlockSelfTests(): void {
  const reviewing = footprintFixture({
    targetKey: 'issue:beta',
    phase: 'C-ready',
    nextStep: 'check.review',
    paths: [OWNER.paths[0]]
  });
  assert(
    decideWipQueue({ semanticKey: 'repair_execute', self: OWNER, others: [reviewing] }).kind === 'proceed',
    'expected the lowest target key in a mutual block to proceed'
  );
  assert(
    decideWipQueue({ semanticKey: 'check_review', self: reviewing, others: [OWNER] }).kind === 'queue',
    'expected the higher target key in a mutual block to keep waiting behind the winner'
  );
  const progressing = { ...OWNER, nextStep: 'fidelity.audit' as const };
  assert(
    decideWipQueue({ semanticKey: 'check_review', self: reviewing, others: [progressing] }).kind === 'queue',
    'expected an owner with an unguarded next step to hold a real queue'
  );
  const ring = (targetKey: string, ownPath: string, waitPath: string): ImplementationFootprint =>
    footprintFixture({ targetKey, phase: 'C-fix', nextStep: 'repair.execute', paths: [ownPath, waitPath] });
  const one = ring('issue:one', 'issues/.scripts/lifecycle/a.ts', 'issues/.scripts/merge-drain/b.ts');
  const two = ring('issue:two', 'issues/.scripts/merge-drain/b.ts', 'issues/.scripts/nudge/c.ts');
  const three = ring('issue:three', 'issues/.scripts/nudge/c.ts', 'issues/.scripts/lifecycle/a.ts');
  assert(
    decideWipQueue({ semanticKey: 'repair_execute', self: one, others: [two, three] }).kind === 'proceed' &&
      decideWipQueue({ semanticKey: 'repair_execute', self: two, others: [one, three] }).kind === 'queue' &&
      decideWipQueue({ semanticKey: 'repair_execute', self: three, others: [one, two] }).kind === 'queue',
    'expected a three-issue ring to release exactly its lowest target key'
  );
}

function runSeparationAndReleaseSelfTests(): void {
  const sameCluster = footprintFixture({
    targetKey: 'issue:delta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['issues/.scripts/pair-orchestrator/narration.ts'],
    separations: OWNER.paths
  });
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: sameCluster, others: [OWNER] }).kind === 'proceed',
    'expected a plan that names every held surface as out of scope to prove separation'
  );
  const partial = footprintFixture({
    targetKey: 'issue:epsilon',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['issues/.scripts/pair-orchestrator/narration.ts'],
    separations: [OWNER.paths[0]]
  });
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: partial, others: [OWNER] }).kind === 'queue',
    'expected a partial separation claim to queue'
  );
  const contested = footprintFixture({
    targetKey: 'issue:zeta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: OWNER.paths,
    separations: OWNER.paths
  });
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: contested, others: [OWNER] }).kind === 'queue',
    'expected a shared file never to be separable by a declaration'
  );
  const waiting = footprintFixture({
    targetKey: 'issue:beta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: OWNER.paths
  });
  (
    [
      { ...OWNER, phase: 'D-merge' as const },
      { ...OWNER, phase: 'P-draft' as const },
      { ...OWNER, nextStep: 'park.hold' as const },
      { ...OWNER, released: 'operator-override' as const }
    ] as const
  ).forEach((owner) => {
    assert(!footprintOwnsClusters(owner), `expected ${owner.phase}/${owner.nextStep} to hold no cluster`);
    assert(
      decideWipQueue({ semanticKey: 'implementation_execute', self: waiting, others: [owner] }).kind === 'proceed',
      'expected a released owner to unblock the queue'
    );
  });
  assert(footprintOwnsClusters(OWNER), 'expected an executing target to own its clusters');
}

// The guard locks what a footprint names and nothing else: an empty footprint blocks nobody, and no
// cluster stands for the repository.
function runNoRepositoryLockSelfTest(): void {
  const empty = footprintFixture({
    targetKey: 'issue:eta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: []
  });
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: empty, others: [OWNER] }).kind === 'proceed',
    'expected a target with no footprint to proceed'
  );
  const wide = footprintFixture({
    targetKey: 'issue:theta',
    phase: 'C-fix',
    nextStep: 'repair.execute',
    paths: ['docs/operations.md', 'README.md', 'issues/.scripts/lifecycle/run-status-store.ts']
  });
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: empty, others: [wide] }).kind === 'proceed' &&
      wide.clusters.length === 3 &&
      !wide.clusters.includes(''),
    'expected a broad footprint to name only the clusters its own paths derive'
  );
}

// The board renders the same decision the driver makes, so it is asserted against the same fixtures.
// Two holders of one surface are a mutual block, which the policy breaks by target key: the lowest
// proceeds and the other reports it. A parked target holds nothing, so it queues behind the holder
// and no row queues behind it.
function runWipBoardSelfTests(): void {
  const parked = footprintFixture({
    targetKey: 'issue:gamma',
    phase: 'I-ready',
    nextStep: 'park.hold',
    paths: ['issues/.scripts/pair-orchestrator/dispatch.ts']
  });
  const rows = renderWipBoard([parked, OWNER]);
  assert(
    rows.length === 2 && rows[0].targetKey === 'issue:alpha' && rows[1].targetKey === 'issue:gamma',
    'expected board rows ordered by target key'
  );
  assert(
    rows[0].owns && rows[0].queued.length === 0,
    'expected the sole holder to own its clusters and queue behind nobody'
  );
  assert(
    !rows[1].owns &&
      rows[1].queued.length === 3 &&
      rows[1].queued.every(
        (row) => row.owner === 'issue:alpha' && row.paths.includes('issues/.scripts/pair-orchestrator/dispatch.ts')
      ) &&
      rows[1].queued.map((row) => row.semanticKey).join(',') === 'implementation_execute,repair_execute,check_review',
    'expected the parked row to hold nothing and still name the holder on every guarded key'
  );
  const contending = renderWipBoard([
    OWNER,
    footprintFixture({
      targetKey: 'issue:beta',
      phase: 'I-ready',
      nextStep: 'implementation.execute',
      paths: ['issues/.scripts/pair-orchestrator/dispatch.ts']
    })
  ]);
  assert(
    contending.every((row) => row.owns) &&
      contending[0].queued.length === 0 &&
      contending[1].queued.length === 3 &&
      contending[1].queued.every((row) => row.owner === 'issue:alpha'),
    'expected a mutual block to release its lowest target key and keep the other queued behind it'
  );
  assert(renderWipBoard([]).length === 0, 'expected an empty store to render no rows');
}

export function runImplementationFootprintWipSelfTests(): void {
  runWipPolicySelfTests();
  runWipDeadlockSelfTests();
  runWipBoardSelfTests();
  runSeparationAndReleaseSelfTests();
  runNoRepositoryLockSelfTest();
}

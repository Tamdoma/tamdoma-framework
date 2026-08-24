import type { ImplementationFootprint } from './implementation-footprint';
import { REGISTRY_DOC_PATHS, implementationFootprint } from './implementation-footprint';
import { assert } from './test-harness';
import type { WipReleaseEffect } from './wip-policy';
import { decideWipQueue, footprintOwnsClusters, renderWipQueueNarration, wipReleaseEffects } from './wip-policy';
import { renderWipBoard } from './wip-board';

export function footprintFixture(request: {
  targetKey: string;
  phase: ImplementationFootprint['phase'];
  nextStep: ImplementationFootprint['nextStep'];
  paths: readonly string[];
  separations?: readonly string[];
  origin?: ImplementationFootprint['origin'];
  parked?: boolean;
}): ImplementationFootprint {
  return implementationFootprint({
    targetKey: request.targetKey,
    origin: request.origin ?? 'plan',
    planFingerprint: 'abcd1234',
    phase: request.phase,
    nextStep: request.nextStep,
    parked: request.parked ?? false,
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

// Three separable guarantees about the queue record: it names the files that actually contest, it
// names only those, and a footprint wide enough to elide says how many it hid. The self fixture
// lists its paths in reverse because the elision is only stable if the sort at footprint
// construction reaches the render — an order-dependent five would restart the suppression repeat
// count every pass.
function assertContestedPathsAreNarrated(): void {
  const wide = Array.from({ length: 8 }, (_, index) => `issues/.scripts/pair-orchestrator/w${index}.ts`);
  const owner = footprintFixture({
    targetKey: 'issue:alpha',
    phase: 'C-fix',
    nextStep: 'fidelity.audit',
    paths: wide
  });
  const self = footprintFixture({
    targetKey: 'issue:beta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: [...[...wide].reverse(), 'issues/.scripts/pair-orchestrator/private.ts']
  });
  const decision = decideWipQueue({ semanticKey: 'implementation_execute', self, others: [owner] });
  assert(decision.kind === 'queue', 'expected the wide overlap to queue');
  const narration = renderWipQueueNarration('implementation_execute', decision);
  assert(
    !narration.includes('private.ts'),
    `expected a file only this lane touches to stay out of the queue record, got ${narration}`
  );
  assert(
    narration.includes('w0.ts') && narration.includes('w4.ts'),
    `expected the narration to name the contested files, got ${narration}`
  );
  assert(
    narration.endsWith('+3 more') && !narration.includes('w5.ts'),
    `expected the render to cap at five contested files and count the rest, got ${narration}`
  );
}

function runWipPolicySelfTests(): void {
  const progressingOwner = { ...OWNER, nextStep: 'fidelity.audit' as const };
  const overlapping = footprintFixture({
    targetKey: 'issue:beta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['issues/.scripts/pair-orchestrator/dispatch.ts']
  });
  const decide = (semanticKey: Parameters<typeof decideWipQueue>[0]['semanticKey']) =>
    decideWipQueue({ semanticKey, self: overlapping, others: [progressingOwner] });
  const queued = decide('implementation_execute');
  assert(
    queued.kind === 'queue' &&
      renderWipQueueNarration('implementation_execute', queued) ===
        'implementation queued: shared pair-orchestrator footprint is active in issue:alpha on issues/.scripts/pair-orchestrator/dispatch.ts',
    'expected the narration the plan states'
  );
  assertContestedPathsAreNarrated();
  assert(
    decide('repair_execute').kind === 'queue' && decide('check_review').kind === 'queue',
    'expected repair and final review to queue on the same overlap'
  );
  (['planning_position', 'implementation_position', 'implementation_synthesize', 'fidelity_audit'] as const).forEach(
    (semanticKey) =>
      assert(
        decide(semanticKey).kind === 'proceed',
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
    decideWipQueue({ semanticKey: 'implementation_execute', self: disjoint, others: [OWNER] }).kind === 'proceed' &&
      decideWipQueue({ semanticKey: 'implementation_execute', self: OWNER, others: [OWNER] }).kind === 'proceed',
    'expected disjoint and self-owned footprints to proceed'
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
    }).kind === 'proceed',
    'expected a predicted footprint sharing only a cluster to proceed like an observed one'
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
  const mutualLoser = decideWipQueue({ semanticKey: 'check_review', self: reviewing, others: [OWNER] });
  assert(
    cycleMembers(mutualLoser).join(',') === 'issue:beta,issue:alpha',
    'expected the higher target key in a mutual block to carry both cycle members'
  );
  const progressing = { ...OWNER, nextStep: 'fidelity.audit' as const };
  const ordinary = decideWipQueue({ semanticKey: 'check_review', self: reviewing, others: [progressing] });
  assert(
    ordinary.kind === 'queue' && ordinary.wait.kind === 'ordinary',
    'expected an owner with an unguarded next step to hold an ordinary queue'
  );
  // Three targets holding one file between them: every one of them waits behind the lowest key, which
  // is the only member whose own wait comes back to itself, so it proceeds and the other two queue.
  // The one it names back sits in a cycle with it; the third waits ordinarily, because the chain out
  // of it reaches the same pair without returning.
  const shared = 'issues/.scripts/lifecycle/run-status-store.ts';
  const ring = (name: string): ImplementationFootprint =>
    footprintFixture({ targetKey: `issue:${name}`, phase: 'C-fix', nextStep: 'repair.execute', paths: [shared] });
  const one = ring('one');
  const two = ring('two');
  const three = ring('three');
  const ringWinner = decideWipQueue({ semanticKey: 'repair_execute', self: one, others: [two, three] });
  const ringTwo = decideWipQueue({ semanticKey: 'repair_execute', self: two, others: [one, three] });
  const ringThree = decideWipQueue({ semanticKey: 'repair_execute', self: three, others: [one, two] });
  assert(
    ringWinner.kind === 'proceed' &&
      ringTwo.kind === 'queue' &&
      ringTwo.wait.kind === 'ordinary' &&
      ringTwo.owner === 'issue:one' &&
      cycleMembers(ringThree).join(',') === 'issue:three,issue:one',
    'expected three holders of one file to release exactly the lowest target key and queue both losers behind it'
  );
  const reported = (suffix: string): ImplementationFootprint =>
    footprintFixture({
      targetKey: `issue:reported-${suffix}`,
      origin: 'worktree-diff',
      phase: 'I-ready',
      nextStep: 'implementation.execute',
      paths: ['issues/.scripts/pair-orchestrator/shared.ts']
    });
  const reportedOne = reported('a');
  const reportedTwo = reported('b');
  assert(
    decideWipQueue({ semanticKey: 'implementation_execute', self: reportedOne, others: [reportedTwo] }).kind ===
      'proceed' &&
      cycleMembers(
        decideWipQueue({ semanticKey: 'implementation_execute', self: reportedTwo, others: [reportedOne] })
      ).join(',') === 'issue:reported-b,issue:reported-a',
    'expected reported implementation footprints sharing one path to classify exactly one cycle loser'
  );
}

function cycleMembers(decision: ReturnType<typeof decideWipQueue>): readonly string[] {
  return decision.kind === 'queue' && decision.wait.kind === 'cycle' ? decision.wait.members : [];
}

function runContentionAndReleaseSelfTests(): void {
  const sameCluster = footprintFixture({
    targetKey: 'issue:delta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: ['issues/.scripts/pair-orchestrator/narration.ts']
  });
  assert(
    footprintOwnsClusters(sameCluster) &&
      footprintOwnsClusters(OWNER) &&
      decideWipQueue({ semanticKey: 'implementation_execute', self: sameCluster, others: [OWNER] }).kind === 'proceed',
    'expected two active owners sharing only a cluster to form no edge, whatever either plan declared'
  );
  assert(
    decideWipQueue({
      semanticKey: 'implementation_execute',
      self: { ...sameCluster, separations: [OWNER.paths[0]] },
      others: [OWNER]
    }).kind === 'proceed',
    'expected a partial separation claim to be irrelevant once no file is shared'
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
      // A block-driven park keeps the `block.resolve` token a recovery dispatch also spends, so only
      // the reducer's own verdict distinguishes them. It holds nothing either way.
      { ...OWNER, nextStep: 'block.resolve' as const, parked: true },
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

// `footprint release` clears the NAMED target's own claim, so an operator can fire it at the queued
// lane, read `released`, and have moved nothing. These pin what the verb reports instead — including
// that a lane freed onto a second owner is not reported as freed.
function runWipReleaseEffectsSelfTests(): void {
  const render = (effects: readonly WipReleaseEffect[]): string =>
    effects
      .map((effect) => `${effect.targetKey}=${effect.outcome === 'requeued' ? effect.owner : 'unblocked'}`)
      .join('|');
  const owner = { ...OWNER, nextStep: 'fidelity.audit' as const };
  const waiter = footprintFixture({
    targetKey: 'issue:beta',
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    paths: OWNER.paths
  });
  const releasedOwner = { ...owner, released: 'operator-override' as const };
  assert(
    render(wipReleaseEffects({ previous: owner, board: [releasedOwner, waiter] })) === 'issue:beta=unblocked',
    'expected releasing the owner to name the lane it freed'
  );
  // The misfire the operator actually made. A second waiter is on the board deliberately: without a
  // lane that is guarded and queued behind someone else, an empty result proves only that nobody was
  // eligible to be reported.
  const otherWaiter = { ...waiter, targetKey: 'issue:delta' };
  assert(
    render(
      wipReleaseEffects({
        previous: waiter,
        board: [owner, { ...waiter, released: 'operator-override' as const }, otherWaiter]
      })
    ) === '',
    'expected releasing the queued lane itself to free nobody'
  );
  const second = { ...owner, targetKey: 'issue:gamma' };
  assert(
    render(wipReleaseEffects({ previous: owner, board: [releasedOwner, second, waiter] })) === 'issue:beta=issue:gamma',
    'expected a lane freed onto a second owner to report where it waits now'
  );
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

// The append-only registries stay in both footprints — the observation is honest — and still form no
// edge. A registry named beside a real code surface queues on the code surface alone.
function runRegistryDocSelfTests(): void {
  const registryOnly = (suffix: string): ImplementationFootprint =>
    footprintFixture({
      targetKey: `issue:registry-${suffix}`,
      phase: 'I-ready',
      nextStep: 'implementation.execute',
      paths: REGISTRY_DOC_PATHS
    });
  const first = registryOnly('a');
  const second = registryOnly('b');
  assert(
    first.paths.length === REGISTRY_DOC_PATHS.length &&
      decideWipQueue({ semanticKey: 'implementation_execute', self: second, others: [first] }).kind === 'proceed' &&
      decideWipQueue({ semanticKey: 'check_review', self: second, others: [first] }).kind === 'proceed',
    'expected two targets whose only shared surfaces are append-only registries to proceed'
  );
  const code = 'issues/.scripts/nudge/event-source-observation.ts';
  const withCode = decideWipQueue({
    semanticKey: 'implementation_execute',
    self: { ...second, paths: [...REGISTRY_DOC_PATHS, code].sort() },
    others: [{ ...first, paths: [...REGISTRY_DOC_PATHS, code].sort() }]
  });
  assert(
    withCode.kind === 'queue' && withCode.paths.join(',') === code && withCode.clusters.join(',') === 'nudge',
    'expected a registry named beside a contested code surface to queue on the code surface alone'
  );
}

// The 2026-08-16 live board, whose five queue edges were four false ones: two registry-only overlaps,
// one shared-README overlap, one cluster-only overlap with no shared file, and one genuine code
// conflict. Only the genuine one survives.
function runBaselineBoardSelfTest(): void {
  const live = (name: string, paths: readonly string[]): ImplementationFootprint =>
    footprintFixture({ targetKey: `issue:${name}`, phase: 'I-ready', nextStep: 'implementation.execute', paths });
  const rows = renderWipBoard([
    live('active-owner', [
      'issues/.scripts/nudge/event-source-observation.ts',
      'issues/.scripts/pair-orchestrator/dispatch.ts',
      'docs/reference-index.md',
      'skills/issue-master/scripts/README.md'
    ]),
    live('refusal-bench-livelock', ['issues/.scripts/pair-orchestrator/refusal-classes.ts']),
    live('supervision-self-healing', ['docs/reference-index.md']),
    live('merger-workspace-ownership', ['docs/reference-index.md']),
    live('machinery-repo-scoping', ['skills/issue-master/scripts/README.md']),
    live('watchdog-event-socket', ['issues/.scripts/nudge/event-source-observation.ts'])
  ]);
  const queued = rows.filter((row) => row.queued.length > 0);
  assert(
    rows.every((row) => row.owns) && queued.length === 1 && queued[0].targetKey === 'issue:watchdog-event-socket',
    'expected the live board to leave exactly one queued target'
  );
  assert(
    queued[0].queued.every(
      (row) =>
        row.owner === 'issue:active-owner' &&
        row.paths.join(',') === 'issues/.scripts/nudge/event-source-observation.ts'
    ),
    'expected the surviving edge to be the genuine shared code surface'
  );
}

export function runImplementationFootprintWipSelfTests(): void {
  runWipPolicySelfTests();
  runWipDeadlockSelfTests();
  runWipBoardSelfTests();
  runContentionAndReleaseSelfTests();
  runWipReleaseEffectsSelfTests();
  runNoRepositoryLockSelfTest();
  runRegistryDocSelfTests();
  runBaselineBoardSelfTest();
}

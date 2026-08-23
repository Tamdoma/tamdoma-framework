import { executeCandidates, type HerdrIdentitySnapshot } from '../reap';
import {
  ARTIFACT_REGISTRY_PROTOCOL,
  agentLocationIdentity,
  artifactIdentity,
  artifactTargetKey,
  type ArtifactRecord,
  type ArtifactRegistryDocument,
  type ArtifactTarget
} from '../lifecycle';
import type { ReapCandidate } from './reap-model';

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function candidate(
  classification: ReapCandidate['classification'],
  target: ArtifactTarget,
  artifact: ArtifactRecord
): ReapCandidate {
  return { classification, target, artifact, reason: 'fixture' };
}

export function herdrSnapshot(request: {
  tabs?: Array<[string, { workspaceId: string; label: string }]>;
  agents?: Array<[string, { workspaceId: string; tabId: string; paneId: string; status: string }]>;
  workingTabIds?: string[];
}): HerdrIdentitySnapshot {
  const agents = request.agents ?? [];
  return {
    readable: true,
    tabs: new Map(request.tabs ?? []),
    panes: new Map(),
    agents: new Map(
      agents.map(([runtimeKind, agent]) => [
        agentLocationIdentity(agent.workspaceId, agent.tabId, agent.paneId),
        { ...agent, runtimeKind }
      ])
    ),
    workingTabIds: new Set(request.workingTabIds ?? []),
    inconclusiveTabIds: new Set(agents.flatMap(([, agent]) => (agent.status === 'unknown' ? [agent.tabId] : [])))
  };
}

export function registryDocument(
  target: ArtifactTarget,
  artifacts: ArtifactRecord[],
  terminalProof?: ArtifactRegistryDocument['terminalProof']
): ArtifactRegistryDocument {
  return {
    protocol: ARTIFACT_REGISTRY_PROTOCOL,
    target,
    targetKey: artifactTargetKey(target),
    artifacts,
    ...(terminalProof === undefined ? {} : { terminalProof })
  };
}

export function assertExecuteVeto(candidates: ReapCandidate[], label: string): void {
  const events: string[] = [];
  executeCandidates({
    candidates,
    worktrees: new Set(),
    execute: true,
    effects: {
      removeWorktree: () => events.push('remove-worktree'),
      closeTab: () => events.push('close-tab'),
      readHerdr: () => {
        throw new Error(`unexpected fresh Herdr read for ${label}`);
      },
      retire: () => events.push('retire'),
      clearRunStore: () => events.push('clear-run-store')
    }
  });
  assert(events.length === 0, `expected ${label} to perform no execute effects, got ${JSON.stringify(events)}`);
}

function executionCandidates(target: ArtifactTarget): ReapCandidate[] {
  return [
    candidate('RECORDED-AND-PROVEN', target, { kind: 'worktree', path: 'observed/path', branch: 'branch' }),
    candidate('RECORDED-AND-PROVEN', target, { kind: 'tab', workspaceId: 'workspace', tabId: 'tab-1' }),
    candidate('RECORDED-AND-PROVEN', target, { kind: 'tab', workspaceId: 'workspace', tabId: 'tab-2' })
  ];
}

function runAbsentAndSequentialExecutionSelfTests(): void {
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  const candidates = executionCandidates(target);
  const absentEvents: string[] = [];
  executeCandidates({
    candidates: candidates.slice(0, 2),
    worktrees: new Set(),
    execute: true,
    effects: {
      removeWorktree: () => absentEvents.push('remove'),
      closeTab: () => absentEvents.push('close'),
      readHerdr: () => herdrSnapshot({}),
      retire: (item) => absentEvents.push(`retire:${artifactIdentity(item.artifact)}`),
      clearRunStore: () => absentEvents.push('clear-run-store')
    }
  });
  assert(
    absentEvents.join() === 'close,remove,retire:worktree,retire:tab:tab-1',
    'expected absence before worktree removal and retirement'
  );
  const sequentialEvents: string[] = [];
  try {
    executeCandidates({
      candidates,
      worktrees: new Set(),
      execute: true,
      effects: {
        removeWorktree: () => sequentialEvents.push('remove'),
        closeTab: (item) => {
          if (item.artifact.kind !== 'tab') throw new Error('expected tab fixture');
          sequentialEvents.push(`close:${item.artifact.tabId}`);
          if (item.artifact.tabId === 'tab-2') throw new Error('second close failed');
        },
        readHerdr: () => herdrSnapshot({ tabs: [['tab-2', { workspaceId: 'workspace', label: 'sample' }]] }),
        retire: (item) => sequentialEvents.push(`retire:${artifactIdentity(item.artifact)}`),
        clearRunStore: () => sequentialEvents.push('clear-run-store')
      }
    });
  } catch (error) {
    assert(
      error instanceof Error &&
        error.message.includes('second close failed') &&
        error.message.includes('recorded Herdr artifact remains live'),
      'expected independent cleanup failures in one aggregate'
    );
  }
  assert(
    sequentialEvents.join() === 'close:tab-1,close:tab-2',
    'expected each tab close to be attempted while retaining authority after failure'
  );
}

function runConcurrentExecutionSelfTest(): void {
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  const candidates = executionCandidates(target);
  const events: string[] = [];
  executeCandidates({
    candidates: candidates.slice(1),
    worktrees: new Set(),
    execute: true,
    effects: {
      removeWorktree: () => events.push('remove'),
      closeTab: (item) => events.push(`close:${artifactIdentity(item.artifact)}`),
      readHerdr: () => herdrSnapshot({}),
      retire: (item) => events.push(`retire:${artifactIdentity(item.artifact)}`),
      clearRunStore: () => events.push('clear-run-store')
    }
  });
  assert(
    events.join() === 'close:tab:tab-1,retire:tab:tab-1,retire:tab:tab-2',
    'expected a later tab proven absent by the fresh read to skip its stale close action'
  );
}

function runRetryExecutionSelfTest(): void {
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  const retryCandidates = executionCandidates(target).slice(0, 2);
  const events: string[] = [];
  let removeAttempts = 0;
  let branchAttempts = 0;
  try {
    executeCandidates({
      candidates: retryCandidates,
      worktrees: new Set(),
      execute: true,
      effects: {
        removeWorktree: () => {
          removeAttempts += 1;
          events.push('remove');
          if (removeAttempts === 1) throw new Error('injected worktree removal failure');
        },
        deleteBranch: () => {
          branchAttempts += 1;
          events.push('branch');
          if (branchAttempts === 1) throw new Error('injected branch deletion failure');
        },
        closeTab: () => events.push('close'),
        readHerdr: () => herdrSnapshot({}),
        retire: (item) => events.push(`retire:${artifactIdentity(item.artifact)}`),
        clearRunStore: () => events.push('clear-run-store')
      }
    });
    throw new Error('expected injected cleanup failure');
  } catch (error) {
    assert(
      error instanceof Error &&
        error.message.includes('injected worktree removal failure') &&
        error.message.includes('injected branch deletion failure'),
      'expected injected Git cleanup failures in one aggregate'
    );
  }
  assert(!events.some((event) => event.startsWith('retire:')), 'expected failed cleanup to retain registry authority');
  executeCandidates({
    candidates: retryCandidates,
    worktrees: new Set(),
    execute: true,
    effects: {
      removeWorktree: () => events.push('remove-retry'),
      deleteBranch: () => events.push('branch-retry'),
      closeTab: () => events.push('close-retry'),
      readHerdr: () => herdrSnapshot({}),
      retire: (item) => events.push(`retire-retry:${artifactIdentity(item.artifact)}`),
      clearRunStore: () => events.push('clear-run-store')
    }
  });
  assert(
    events.includes('retire-retry:worktree') && events.includes('retire-retry:tab:tab-1'),
    'expected retry to retire every recovered Git and Herdr authority record'
  );
}

export function runExecutionRepairSelfTests(): void {
  runAbsentAndSequentialExecutionSelfTests();
  runConcurrentExecutionSelfTest();
  runRetryExecutionSelfTest();
}

#!/usr/bin/env bun

import {
  parseCheckpointContextRotationState,
  writeCheckpointContextRotationState,
  type CheckpointContextRotationState
} from '../../../../checkpoint-context-rotation';
import type { observeBoard } from '../../../../issue-master-liveness';
import {
  parseIssueMasterMonitorEpochState,
  writeIssueMasterMonitorEpochState,
  type MonitorEpochState
} from '../../../monitor-epochs';
import { type DriverObservation, type LivenessState, type TransportState } from '../../../../issue-master-liveness';
import { type ActivePairTarget, type IssuesConfig, type PresentRunStatusRead } from '../../../../lifecycle';
import {
  discoverPairOutcomes,
  parseArtifactState,
  parseLifecycleStatusJson,
  parseSnapshotEnvelope,
  type DiscoveredPair,
  type PairFile,
  type TranscriptEvidence,
  type VersionedParsedRunStatus
} from '../../../../pair-orchestrator';
import type {
  CheckpointHostDependencies,
  CheckpointMergePairSessionRequest,
  TransportDependencies
} from '../../watchdog-contract';
import { activePairTargetRef } from '../../watchdog-contract';
import { normalizePath } from '../../../path-normalization';
import { defaultDependencies } from '../../watchdog-infrastructure';
import { processCheckpointCandidates } from '../../checkpoint-consumer-api';
import {
  checkpointLivenessState,
  checkpointMemoryUpdater,
  checkpointSnapshotRaw,
  checkpointStatus,
  checkpointTestTarget
} from './poll-cycle-fixtures';

interface RunCaseRequest {
  checkpointState?: CheckpointContextRotationState;
  driver?: DriverObservation;
  freshPhase?: PresentRunStatusRead['phase'];
  freshStatusAbsent?: boolean;
  freshNextStep?: PresentRunStatusRead['status']['next_step'];
  initialNextStep?: PresentRunStatusRead['status']['next_step'];
  monitorEpochState?: MonitorEpochState;
  pairFile?: Required<PairFile>;
  records: PresentRunStatusRead['status']['records'];
  replacementSessionId?: string;
  snapshot: string;
  transcript: TranscriptEvidence;
  transport?: TransportState;
}

interface CaseCounts {
  clear: number;
  config: number;
  merge: number;
  paneRead: number;
  successor: number;
  transcript: number;
}

interface CaseRuntime {
  clearSubmitted: boolean;
  pairFile: Required<PairFile>;
  snapshotReads: number;
  statusReads: number;
  successorSubmitted: boolean;
}

interface CaseEnvironment {
  basePairFile: Required<PairFile>;
  config: IssuesConfig;
  root: string;
  target: ActivePairTarget;
}

function discoverFixturePair(root: string): DiscoveredPair {
  const outcome = discoverPairOutcomes(
    parseSnapshotEnvelope(checkpointSnapshotRaw(root, {}), 'checkpoint snapshot'),
    normalizePath(root),
    'ws'
  ).find((candidate) => candidate.kind === 'pair');
  if (outcome === undefined || outcome.kind !== 'pair') throw new Error('Expected checkpoint fixture pair');
  return outcome.pair;
}

function basePairFile(): Required<PairFile> {
  return {
    a: {
      model: 'claude-test',
      pane_id: 'pane-a',
      role: 'strategist',
      runtime: 'claude',
      session_id: 'session-a1',
      tab_id: 'tab-checkpoint',
      workspace_id: 'ws'
    },
    b: {
      model: 'pi-test',
      pane_id: 'pane-b',
      role: 'implementer',
      runtime: 'pi',
      session_id: 'session-b1',
      tab_id: 'tab-checkpoint',
      workspace_id: 'ws'
    }
  };
}

function fixtureConfig(): IssuesConfig {
  return {
    branch_prefix: 'worktree-',
    grounding: 'none',
    issues_root: 'issues',
    scripts_dir: 'issues/.scripts',
    worktree_root: 'issues/worktrees',
    orchestrator: {
      checkpoint_context_threshold: { claude: 150 },
      enabled: true,
      gates: { merge: 'operator-release' },
      grammar: {
        claude: { clear_command: '/fresh-clear', invocation: '/claude' },
        pi: { clear_command: '/fresh-pi-clear', invocation: '/pi' }
      },
      issue_master_context_threshold: 150,
      prompts: { fidelity_audit: '{skill} {target_path}' }
    }
  };
}

function initialExtensions(request: RunCaseRequest): LivenessState['extensions'] {
  const checkpointExtensions =
    request.checkpointState === undefined
      ? {
          checkpoint_context_rotation: {
            protocol: 'checkpoint-context-rotation/v1',
            trackers: { 'issue:checkpoint-fixture|a': { observedRecords: [], sessionId: 'session-a1', stage: null } }
          }
        }
      : writeCheckpointContextRotationState({}, request.checkpointState);
  return request.monitorEpochState === undefined
    ? checkpointExtensions
    : writeIssueMasterMonitorEpochState(checkpointExtensions, request.monitorEpochState);
}

function snapshotResponse(environment: CaseEnvironment, request: RunCaseRequest, runtime: CaseRuntime): string {
  runtime.snapshotReads += 1;
  if (!runtime.clearSubmitted && !runtime.successorSubmitted) return request.snapshot;
  const clearStarting = runtime.clearSubmitted && !runtime.successorSubmitted && runtime.snapshotReads === 2;
  return checkpointSnapshotRaw(environment.root, {
    sessionId: clearStarting ? 'session-a1' : (request.replacementSessionId ?? 'session-a2'),
    status: clearStarting || runtime.successorSubmitted ? 'working' : 'idle'
  });
}

function createHerdrRunner(
  environment: CaseEnvironment,
  request: RunCaseRequest,
  runtime: CaseRuntime,
  counts: CaseCounts
): TransportDependencies['runHerdr'] {
  return (_scope, args: readonly string[]): string => {
    const command = args.slice(0, 2).join(' ');
    if (command === 'api snapshot') return snapshotResponse(environment, request, runtime);
    if (command === 'pane read') {
      counts.paneRead += 1;
      return '────────────────────\n❯\n────────────────────\n';
    }
    if (command === 'agent prompt' && args[3] === '/fresh-clear') {
      counts.clear += 1;
      runtime.clearSubmitted = true;
      return JSON.stringify({ result: { agent: { agent_status: 'working' } } });
    }
    if (command === 'agent prompt') {
      counts.successor += 1;
      runtime.successorSubmitted = true;
      return JSON.stringify({ result: { agent: { agent_status: 'working' } } });
    }
    if (command === 'agent wait') return JSON.stringify({ result: { agent: { agent_status: 'idle' } } });
    throw new Error(`unexpected checkpoint command ${args.join(' ')}`);
  };
}

function createTransportDependencies(input: {
  counts: CaseCounts;
  environment: CaseEnvironment;
  memory: ReturnType<typeof checkpointMemoryUpdater>;
  request: RunCaseRequest;
  runtime: CaseRuntime;
}): TransportDependencies {
  const { counts, environment, memory, request, runtime } = input;
  return {
    ...defaultDependencies(),
    now: (): string => '2026-08-01T00:00:00.000Z',
    nowMs: (): number => Date.parse('2026-08-01T00:00:00.000Z'),
    observe: (): ReturnType<typeof observeBoard> => {
      throw new Error('unexpected checkpoint observe');
    },
    readState: (): LivenessState => memory.state(),
    readSurface: (): ReturnType<TransportDependencies['readSurface']> => {
      throw new Error('unexpected issue-master surface read');
    },
    runHerdr: createHerdrRunner(environment, request, runtime, counts),
    respawnAgentPane: (): void => {
      throw new Error('unexpected agent respawn');
    },
    spawnDriverHost: (): void => {
      throw new Error('unexpected driver-host spawn');
    },
    watchdogSourceSnapshot: () => {
      throw new Error('unexpected watchdog source snapshot read');
    },
    sleep: (): Promise<void> => Promise.resolve(),
    warn: (): void => undefined,
    writeState: (_scope, nextState: LivenessState): void => {
      void memory.updater.commitWake(nextState);
    }
  };
}

function statusForRead(request: RunCaseRequest, statusReads: number): PresentRunStatusRead {
  return checkpointStatus(
    request.records,
    statusReads === 1
      ? (request.initialNextStep ?? 'operator.answers.wait')
      : (request.freshNextStep ?? request.initialNextStep ?? 'operator.answers.wait'),
    statusReads === 1 ? 'P-draft' : (request.freshPhase ?? 'P-draft')
  );
}

function createHost(
  environment: CaseEnvironment,
  request: RunCaseRequest,
  runtime: CaseRuntime,
  counts: CaseCounts
): CheckpointHostDependencies {
  return {
    activeTargets: (): readonly ActivePairTarget[] => [environment.target],
    mergePairSession: (mergeRequest: CheckpointMergePairSessionRequest): Promise<Required<PairFile>> => {
      counts.merge += 1;
      runtime.pairFile = {
        ...runtime.pairFile,
        [mergeRequest.slot]: { ...runtime.pairFile[mergeRequest.slot], session_id: mergeRequest.sessionId }
      };
      return Promise.resolve(runtime.pairFile);
    },
    readArtifacts: (): Parameters<typeof parseArtifactState>[0] => ({
      implementationA: '',
      implementationB: '',
      implementationPlan: '',
      planningA: '',
      planningB: '',
      planningPlan: '',
      planningAlignment: ''
    }),
    readConfig: (): IssuesConfig => {
      counts.config += 1;
      return environment.config;
    },
    readPairFile: (): Required<PairFile> => runtime.pairFile,
    readTargetStatus: (): PresentRunStatusRead | null => {
      runtime.statusReads += 1;
      if (runtime.statusReads > 1 && request.freshStatusAbsent === true) return null;
      return statusForRead(request, runtime.statusReads);
    },
    readTranscript: (): Promise<TranscriptEvidence> => {
      counts.transcript += 1;
      return Promise.resolve(request.transcript);
    }
  };
}

async function runCheckpointCase(environment: CaseEnvironment, request: RunCaseRequest) {
  const counts: CaseCounts = { clear: 0, config: 0, merge: 0, paneRead: 0, successor: 0, transcript: 0 };
  const runtime: CaseRuntime = {
    clearSubmitted: false,
    pairFile: request.pairFile ?? environment.basePairFile,
    snapshotReads: 0,
    statusReads: 0,
    successorSubmitted: false
  };
  const state = checkpointLivenessState(
    request.driver ?? {
      coverage: [],
      outcomes: [],
      cursor: null,
      kind: 'absent',
      pid: null,
      reason: 'watch-process-missing',
      runId: null
    },
    initialExtensions(request),
    request.transport
  );
  const memory = checkpointMemoryUpdater(state);
  const result = await processCheckpointCandidates({
    scope: { controlRoot: environment.root, workspaceId: 'ws' },
    dependencies: createTransportDependencies({ counts, environment, memory, request, runtime }),
    fallbackState: memory.state(),
    host: createHost(environment, request, runtime, counts),
    updater: memory.updater
  });
  return {
    counts,
    epochs: parseIssueMasterMonitorEpochState(result.extensions),
    state: parseCheckpointContextRotationState(result.extensions)
  };
}

function parsedFixtureStatus(records: PresentRunStatusRead['status']['records']): VersionedParsedRunStatus {
  const parsed = parseLifecycleStatusJson(
    JSON.stringify(checkpointStatus(records, 'operator.answers.wait')),
    'checkpoint fixture status'
  );
  if (!('statusState' in parsed) || parsed.statusState !== 'present')
    throw new Error('Expected present checkpoint status');
  return parsed.status;
}

export function createCheckpointConsumerSelfTestContext(root: string) {
  const target = checkpointTestTarget(root);
  const environment: CaseEnvironment = { basePairFile: basePairFile(), config: fixtureConfig(), root, target };
  const noReadRecords: PresentRunStatusRead['status']['records'] = { 'planning.position.a': 'complete' };
  // One slot-A owned record, so the checkpoint sees exactly one delta, and it is the record that
  // unlocks a single-action slot-A successor: a recorded escalation gate satisfies the unified
  // synthesis' precondition (`lanes/unified.md`), and the fidelity audit this fixture used before is
  // retired from dispatch (W3).
  const successorRecords: PresentRunStatusRead['status']['records'] = {
    'unified.escalation.classify': 'not-required'
  };
  const liveCoverageArtifacts = parseArtifactState(
    {
      implementationA: '',
      implementationB: '',
      implementationPlan: '',
      planningA: '',
      planningB: '',
      planningPlan: '',
      planningAlignment: ''
    },
    parsedFixtureStatus(noReadRecords)
  );
  return {
    basePairFile: environment.basePairFile,
    liveCoverageArtifacts,
    noReadRecords,
    pair: discoverFixturePair(root),
    root,
    runCase: (request: RunCaseRequest) => runCheckpointCase(environment, request),
    successorRecords,
    target,
    targetRef: activePairTargetRef(target)
  };
}

export type CheckpointConsumerSelfTestContext = Awaited<ReturnType<typeof createCheckpointConsumerSelfTestContext>>;

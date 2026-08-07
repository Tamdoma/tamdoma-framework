#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  evaluateWatchdog,
  observeBoard,
  parseIssueMasterContainmentState,
  parseIssueMasterEscalationState,
  parseLivenessState,
  readPersistedLivenessState,
  renderLivenessState,
  replacePersistedLivenessState,
  withCommittedTransport,
  withDeliveredTransport,
  type BoardObservation,
  type LivenessState
} from '../../../issue-master-liveness';
import { runSessionStart, type SessionStartDependencies } from '../../../issue-master-session-start';
import { type ContextMetric } from '../../../issue-master-session-rotation';
import { readSessionDeclarations, writeSessionDeclaration } from '../../session-registry-persistence';
import type { ClaimantProcess } from '../../session-registry-model';
import { assert, runCommand } from '../watchdog-contract';
import { parseRunStatusRead } from '../../liveness-boundaries';
import { observeTarget } from '../../liveness-observation';
import { pollWatchdogOnce } from '../poll-cycle-api';
import type { WatchdogSelfTestContext } from './self-test-context';

type ObservationEffects = NonNullable<Parameters<typeof observeBoard>[3]>;
type TargetStatusRead = ReturnType<ObservationEffects['readTargetStatus']>;

type ReturnTypeValue = {
  committedPrevious: LivenessState;
  deadmanPrevious: LivenessState;
  deliveredPrevious: LivenessState;
  thresholdMetric: ContextMetric;
  thresholdState: LivenessState;
};

interface PrimaryIncidentFixture {
  effects: ObservationEffects;
  root: string;
}

function primaryIncidentSessionStartDependencies(root: string, claimant: ClaimantProcess): SessionStartDependencies {
  return {
    activate: () => ({
      kind: 'active',
      controlRoot: root,
      config: {
        branch_prefix: 'worktree-',
        grounding: 'none',
        issues_root: 'issues',
        scripts_dir: 'issues/.scripts',
        worktree_root: 'issues/worktrees'
      }
    }),
    captureClaimant: () => claimant,
    isIssueMasterTuple: () => true,
    listRootFiles: () => ['HANDOFF-2026-08-01-session1.md'],
    now: () => Date.parse('2026-08-01T00:01:00.000Z'),
    pathExists: () => true,
    readRotation: () => ({
      addingCommit: 'adding-commit',
      baselineHead: 'base',
      clearCommand: '/clear',
      clearRequestedAt: '2026-08-01T00:00:50.000Z',
      deadlineAt: '2026-08-01T00:20:00.000Z',
      expectedPath: 'HANDOFF-2026-08-01-session1.md',
      kind: 'clear-requested',
      observedHead: 'head',
      predecessorPath: 'HANDOFF-2026-07-31-session9.md',
      requestedAt: '2026-08-01T00:00:00.000Z',
      sourcePaneId: 'pane-im',
      sourceSessionId: 'predecessor',
      verifiedAt: '2026-08-01T00:00:40.000Z'
    }),
    warn: () => {},
    writeDeclaration: writeSessionDeclaration
  };
}

function primaryIncidentEffects(
  context: WatchdogSelfTestContext,
  root: string,
  claimant: ClaimantProcess
): ObservationEffects {
  return {
    now: () => '2026-08-01T00:01:01.000Z',
    observeClaimantProcesses: () => [claimant],
    readSessionDeclarations: (tuple) => readSessionDeclarations(root, tuple),
    readTargetStatus: () => null,
    readText: (filePath) => fs.readFileSync(filePath, 'utf8'),
    resolveGitRoot: () => root,
    resolveProcessCwd: () => root,
    runHerdr: (args) => {
      if (args.join(' ') === 'api snapshot')
        return context.snapshotRaw({ cwd: root, sessionId: 'predecessor', status: 'idle' });
      throw new Error(`unexpected primary-incident observation command ${args.join(' ')}`);
    }
  };
}

function createPrimaryIncident(context: WatchdogSelfTestContext): PrimaryIncidentFixture {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-primary-incident-'));
  assert(Bun.spawnSync({ cmd: ['git', 'init'], cwd: root }).exitCode === 0, 'expected incident git initialization');
  fs.mkdirSync(path.join(root, 'issues'));
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
    'utf8'
  );
  const claimant: ClaimantProcess = { executable: 'claude', pid: 42, startedAt: '2026-08-01T00:00:00.000Z' };
  writeSessionDeclaration(
    root,
    {
      claimantExecutable: claimant.executable,
      claimantPid: claimant.pid,
      claimantStartedAt: claimant.startedAt,
      cwd: root,
      declaredAt: '2026-08-01T00:00:00.000Z',
      paneId: 'pane-im',
      sessionId: 'predecessor',
      workspaceId: 'ws'
    },
    1_000
  );
  const output = runSessionStart(
    JSON.stringify({ cwd: root, hook_event_name: 'SessionStart', session_id: 'successor', source: 'clear' }),
    { HERDR_PANE_ID: 'pane-im', HERDR_WORKSPACE_ID: 'ws' },
    primaryIncidentSessionStartDependencies(root, claimant)
  );
  assert(output.includes('Verified successor handoff'), 'expected clear hook to register the verified successor');
  const ownershipPath = path.join(root, 'issues', 'run', 'issue-master', 'ownership.json');
  fs.mkdirSync(path.dirname(ownershipPath), { recursive: true });
  fs.writeFileSync(ownershipPath, '{not-json', 'utf8');
  return { effects: primaryIncidentEffects(context, root, claimant), root };
}

function createTransportStates(context: WatchdogSelfTestContext): ReturnTypeValue {
  const wakeEvaluation = evaluateWatchdog(null, context.wakeObservation(), Date.parse('2026-08-01T00:00:00.000Z'));
  assert(wakeEvaluation.kind === 'wake-pane', 'expected wake fixture');
  const committedPrevious = withCommittedTransport(wakeEvaluation.nextState, {
    actionFingerprint: wakeEvaluation.actionFingerprint,
    committedAt: '2026-08-01T00:00:01.000Z',
    prompt: wakeEvaluation.prompt,
    reason: wakeEvaluation.reason,
    workspaceId: 'ws'
  });
  const deliveredPrevious = withDeliveredTransport(committedPrevious, {
    actionFingerprint: wakeEvaluation.actionFingerprint,
    committedAt: '2026-08-01T00:00:01.000Z',
    deliveredAt: '2026-08-01T00:00:02.000Z',
    prompt: wakeEvaluation.prompt,
    reason: wakeEvaluation.reason,
    workspaceId: 'ws'
  });
  const deadmanPrevious = parseLivenessState(
    renderLivenessState({
      ...context.makeState(),
      observedAt: '2026-08-01T00:30:00.000Z',
      lanes: {
        ...context.makeState().lanes,
        ws: {
          ...context.makeState().lanes.ws,
          lastActivityAt: '2026-08-01T00:00:00.000Z',
          transport: { dueAt: '2026-08-01T00:30:00.000Z', kind: 'latched-deadman', sessionId: 'session-im' }
        }
      }
    }),
    'deadman previous'
  );
  const thresholdState = context.makeState();
  const thresholdMetric: ContextMetric = {
    contextWindow: {
      contextWindowSize: 200_000,
      totalInputTokens: 150_000,
      totalOutputTokens: 1_000,
      usedPercentage: 75
    },
    sessionId: 'session-im',
    updatedAt: '2026-08-01T00:00:00.000Z'
  };
  return { committedPrevious, deadmanPrevious, deliveredPrevious, thresholdMetric, thresholdState };
}

async function assertWakeDelivery(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = context.createPollFixture({
    previous: null,
    runHerdr: (() => {
      let snapshotCalls = 0;
      return (args: readonly string[]): string => {
        if (args.join(' ') === 'api snapshot') {
          snapshotCalls += 1;
          return context.snapshotRaw({
            cwd: context.root,
            sessionId: 'session-im',
            status: snapshotCalls >= 2 ? 'working' : 'idle'
          });
        }
        if (args[0] === 'agent' && args[1] === 'prompt') {
          assert(
            args.slice(-5).join('|') === '--wait|--until|working|--timeout|10000',
            'expected watchdog wake working-observed argv'
          );
          return context.agentResultRaw('working');
        }
        throw new Error(`unexpected command ${args.join(' ')}`);
      };
    })()
  });
  const delivered = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    delivered.lanes.ws.transport.kind === 'delivered' && fixture.writes.at(-1)?.lanes.ws.transport.kind === 'delivered',
    'expected successful wake delivery'
  );
  assert(
    fixture.warnings.length === 0,
    'expected working-observed wake to deliver without a post-command snapshot loop'
  );
}

function twoWorkspaceWakeObservation(context: WatchdogSelfTestContext): BoardObservation {
  const base = context.wakeObservation();
  const lane = base.lanes.ws;
  if (lane.identity.kind !== 'selected') throw new Error('expected selected wake fixture identity');
  const declaration = lane.identity.declaration;
  const workspaceLane = (workspaceId: string, paneId: string, sessionId: string) => ({
    ...lane,
    identity: {
      kind: 'selected' as const,
      declaration: { ...declaration, workspaceId, paneId, sessionId }
    },
    issueMaster: {
      ...lane.issueMaster,
      paneId,
      sessionId,
      tabId: `tab-${workspaceId}`
    }
  });
  return {
    ...base,
    lanes: {
      'workspace-a': workspaceLane('workspace-a', 'pane-a', 'session-a'),
      'workspace-b': workspaceLane('workspace-b', 'pane-b', 'session-b')
    }
  };
}

function writeObservationTarget(root: string, slug: string): void {
  const targetRoot = path.join(root, 'issues', 'open', slug);
  for (const phase of ['planning', 'implementation']) {
    fs.mkdirSync(path.join(targetRoot, phase), { recursive: true });
    for (const file of ['a.md', 'b.md', 'plan.md']) {
      fs.writeFileSync(path.join(targetRoot, phase, file), `# ${slug} ${phase} ${file}\n`, 'utf8');
    }
  }
  fs.writeFileSync(
    path.join(targetRoot, 'state.yaml'),
    `slug: ${slug}\nphase: I-ready\ncreated: '2026-08-01T00:00:00.000Z'\n`,
    'utf8'
  );
  fs.writeFileSync(
    path.join(targetRoot, 'pair.yaml'),
    `b:\n  runtime: pi\n  tab_id: tab-${slug}\n  workspace_id: ws\n  pane_id: pane-${slug}\n  session_id: session-${slug}\n  model: fixture\n  role: implementer\n`,
    'utf8'
  );
}

function initializeObservationRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'watchdog-containment-'));
  runCommand({ args: ['init'], command: 'git', cwd: root, timeoutMs: 10_000 });
  fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
    'utf8'
  );
  return root;
}

function configureObservationFixture(root: string): void {
  fs.appendFileSync(
    path.join(root, 'issues', 'config.yaml'),
    `orchestrator:\n  enabled: false\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n  prompts:\n    implementation_execute: '{skill} {target_path}'\n  grammar:\n    pi:\n      invocation: '/{skill}'\n      clear_command: '/clear'\n`,
    'utf8'
  );
  writeObservationTarget(root, 'broken');
  writeObservationTarget(root, 'healthy');
}

function currentStatus(slug: string): TargetStatusRead {
  return {
    slug,
    phase: 'I-ready',
    runStatusFilePath: `issues/open/${slug}/run-status.yaml`,
    statusState: 'present',
    status: {
      kind: 'versioned-v2',
      protocol: 'completion-records/v2',
      next_step: 'implementation.execute',
      records: {}
    },
    terminalSentence: 'implementation.execute complete'
  };
}

function malformedStatus(slug: string): TargetStatusRead {
  return parseRunStatusRead(
    JSON.stringify({
      slug,
      phase: 'I-ready',
      runStatusFilePath: `issues/open/${slug}/run-status.yaml`,
      verdict: 'malformed',
      drivable: false,
      remedy: { action: 'repair' },
      diagnostic: { field: 'protocol', message: 'expected completion-records/v2' }
    }),
    `${slug} malformed fixture`
  );
}

function pollHerdr(context: WatchdogSelfTestContext, root: string): (args: readonly string[]) => string {
  let snapshots = 0;
  return (args: readonly string[]): string => {
    if (args.join(' ') === 'api snapshot') {
      snapshots += 1;
      return context.snapshotRaw({ cwd: root, status: snapshots >= 2 ? 'working' : 'idle' });
    }
    if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
    throw new Error(`unexpected containment command ${args.join(' ')}`);
  };
}

interface ContainmentEffectsRequest {
  context: WatchdogSelfTestContext;
  mode: { observedAt: string; repaired: boolean };
  readPaths: string[];
  root: string;
  statusReads: Map<string, number>;
}

function containmentObservationEffects(request: ContainmentEffectsRequest): ObservationEffects {
  return {
    now: (): string => request.mode.observedAt,
    observeClaimantProcesses: () => [{ executable: 'claude', pid: 42, startedAt: '2026-08-01T00:00:00.000Z' }],
    readSessionDeclarations: (tuple) => readSessionDeclarations(request.root, tuple),
    readText: (filePath: string): string => {
      request.readPaths.push(filePath);
      return fs.readFileSync(filePath, 'utf8');
    },
    readTargetStatus: (target): TargetStatusRead => {
      const slug = target.target === 'issue' ? target.slug : target.leaf;
      request.statusReads.set(slug, (request.statusReads.get(slug) ?? 0) + 1);
      return slug === 'broken' && !request.mode.repaired ? malformedStatus(slug) : currentStatus(slug);
    },
    resolveGitRoot: (): string => request.root,
    resolveProcessCwd: (): string => request.root,
    runHerdr: (args): string => {
      if (args.join(' ') === 'api snapshot') return request.context.snapshotRaw({ cwd: request.root, status: 'idle' });
      throw new Error(`unexpected observation command ${args.join(' ')}`);
    }
  };
}

function twoWorkspaceWorkingSnapshot(): string {
  const agents = [
    { workspaceId: 'workspace-a', paneId: 'pane-a', sessionId: 'session-a', status: 'idle' },
    { workspaceId: 'workspace-b', paneId: 'pane-b', sessionId: 'session-b', status: 'working' }
  ];
  return JSON.stringify({
    id: '1',
    result: {
      snapshot: {
        agents: agents.map((agent) => ({
          agent: 'claude',
          agent_session: { value: agent.sessionId },
          agent_status: agent.status,
          cwd: 'D:/repo',
          pane_id: agent.paneId,
          revision: agent.status === 'working' ? 2 : 1,
          state_change_seq: agent.status === 'working' ? 2 : 1,
          tab_id: `tab-${agent.workspaceId}`,
          workspace_id: agent.workspaceId
        })),
        layouts: agents.map((agent) => ({
          panes: [{ pane_id: agent.paneId, rect: { height: 1, width: 1, x: 0, y: 0 } }],
          tab_id: `tab-${agent.workspaceId}`,
          workspace_id: agent.workspaceId
        })),
        panes: agents.map((agent) => ({ pane_id: agent.paneId })),
        protocol: 1,
        tabs: agents.map((agent) => ({
          label: 'ISSUE-MASTER',
          tab_id: `tab-${agent.workspaceId}`,
          workspace_id: agent.workspaceId
        })),
        version: '1'
      },
      type: 'session_snapshot'
    }
  });
}

async function assertWorkspaceKeyedWakeDelivery(context: WatchdogSelfTestContext): Promise<void> {
  const observation = twoWorkspaceWakeObservation(context);
  const initial = evaluateWatchdog(null, observation, Date.parse(observation.observedAt));
  assert(initial.kind === 'wake-pane', 'expected initial two-workspace wake');
  const committed = withCommittedTransport(initial.nextState, {
    actionFingerprint: initial.actionFingerprint,
    committedAt: '2026-08-01T00:00:01.000Z',
    prompt: initial.prompt,
    reason: initial.reason,
    workspaceId: 'workspace-a'
  });
  const previous = withDeliveredTransport(committed, {
    actionFingerprint: initial.actionFingerprint,
    committedAt: '2026-08-01T00:00:01.000Z',
    deliveredAt: '2026-08-01T00:00:02.000Z',
    prompt: initial.prompt,
    reason: initial.reason,
    workspaceId: 'workspace-a'
  });
  let observationCount = 0;
  const paneTargets: string[] = [];
  const fixture = context.createPollFixture({
    observe: (): BoardObservation => {
      observationCount += 1;
      return observation;
    },
    previous,
    readSurface: (_root, paneId) => {
      paneTargets.push(paneId);
      return { kind: 'empty-input' };
    },
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return twoWorkspaceWorkingSnapshot();
      if (args[0] === 'agent' && args[1] === 'prompt') {
        paneTargets.push(args[2]);
        return context.agentResultRaw('working');
      }
      throw new Error(`unexpected workspace wake command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(observationCount === 1, `expected one board observation, got ${observationCount}`);
  assert(
    paneTargets.length > 0 && paneTargets.every((paneId) => paneId === 'pane-b'),
    `expected workspace-b-only wake delivery, got ${paneTargets.join('|')}`
  );
  assert(
    result.lanes['workspace-b'].transport.kind === 'delivered' &&
      result.lanes['workspace-a'].lastWake?.sentAt === '2026-08-01T00:00:02.000Z',
    'expected workspace-b delivery without mutating workspace-a wake evidence'
  );
}

function assertUnreadablePairRemainsFatal(root: string, effects: ObservationEffects): void {
  const pairPath = path.join(root, 'issues', 'open', 'healthy', 'pair.yaml');
  let fatal = false;
  try {
    observeBoard(root, 'ws', null, {
      ...effects,
      readText: (filePath: string): string => {
        if (filePath === pairPath) throw Object.assign(new Error('pair denied'), { code: 'EACCES' });
        return effects.readText(filePath);
      }
    });
  } catch (error) {
    fatal = error instanceof Error && error.message === 'pair denied';
  }
  assert(fatal, 'expected an unreadable pair file to remain fatal outside artifact containment');
}

function assertObservedContainmentKinds(root: string, effects: ObservationEffects): void {
  const currentEffects: ObservationEffects = {
    ...effects,
    readTargetStatus: (target): TargetStatusRead => currentStatus(target.target === 'issue' ? target.slug : target.leaf)
  };
  const artifactPath = path.join(root, 'issues', 'open', 'broken', 'implementation', 'b.md');
  const artifact = observeBoard(root, 'ws', null, {
    ...currentEffects,
    readText: (filePath: string): string => {
      if (filePath === artifactPath) throw Object.assign(new Error('artifact denied'), { code: 'EACCES' });
      return currentEffects.readText(filePath);
    }
  }).targets.find((target) => target.targetPath === 'broken');
  assert(artifact?.containment?.kind === 'artifact-read', 'expected artifact containment through board observation');
  const pairPath = path.join(root, 'issues', 'open', 'broken', 'pair.yaml');
  const pair = observeBoard(root, 'ws', null, {
    ...currentEffects,
    readText: (filePath: string): string =>
      filePath === pairPath ? 'b: [malformed\n' : currentEffects.readText(filePath)
  }).targets.find((target) => target.targetPath === 'broken');
  assert(pair?.containment?.kind === 'pair-file-parse', 'expected pair containment through board observation');
}

async function assertReducerFailureEscapesPoll(
  context: WatchdogSelfTestContext,
  root: string,
  effects: ObservationEffects
): Promise<void> {
  const mergeStatus = currentStatus('broken');
  assert(mergeStatus !== null && 'statusState' in mergeStatus && mergeStatus.status !== null, 'expected status');
  let reducerError: Error | null = null;
  try {
    observeTarget({
      config: undefined,
      controlRoot: root,
      driver: { coverage: [], cursor: null, kind: 'absent', pid: null, reason: 'watch-process-missing', runId: null },
      effects: {
        ...effects,
        readTargetStatus: (): TargetStatusRead => ({
          ...mergeStatus,
          status: {
            ...mergeStatus.status,
            next_step: 'merge.execute',
            merge_verdicts: { a: 'merge-ready', b: 'merge-ready' }
          }
        })
      },
      pairByLabel: new Map(),
      readSurface: () => ({ kind: 'empty-input' }),
      target: {
        target: 'issue',
        slug: 'broken',
        phase: 'D-merge',
        stateFilePath: 'issues/open/broken/state.yaml',
        controlRoot: root,
        pairRoot: 'issues/open/broken',
        pairFilePath: 'issues/open/broken/pair.yaml',
        artifactRoot: 'issues/open/broken',
        sharedArtifactPaths: []
      }
    });
  } catch (error) {
    if (error instanceof Error) reducerError = error;
    else throw error;
  }
  assert(
    reducerError?.message === 'Expected merge gate for merge release decision',
    'expected reducer failure fixture'
  );
  const fixture = context.createPollFixture({
    previous: null,
    observe: (): never => {
      throw reducerError;
    },
    runHerdr: (args): string => effects.runHerdr(args)
  });
  let pollError: Error | null = null;
  try {
    await pollWatchdogOnce({ controlRoot: root, workspaceId: 'ws' }, fixture.dependencies);
  } catch (error) {
    if (error instanceof Error) pollError = error;
    else throw error;
  }
  assert(pollError === reducerError, 'expected the reducer failure to escape the watchdog poll unchanged');
}

function assertContainedBoard(observation: ReturnType<typeof observeBoard>, readPaths: readonly string[]): void {
  const broken = observation.targets.find((target) => target.targetPath === 'broken');
  const healthy = observation.targets.find((target) => target.targetPath === 'healthy');
  assert(
    [
      observation.health.kind === 'degraded',
      broken?.containment?.kind === 'run-status',
      broken?.authorizedActions.length === 0,
      healthy?.authorizedActions.length === 1,
      readPaths.every((filePath) => !filePath.includes(`${path.sep}broken${path.sep}`))
    ].every(Boolean),
    `expected one contained target and one actionable healthy sibling: ${JSON.stringify({ health: observation.health, targets: observation.targets })}`
  );
}

function assertDeliveredContainment(root: string, state: LivenessState, agentPromptCount: number): void {
  assert(
    [
      state.lanes.ws.transport.kind === 'delivered',
      agentPromptCount === 1,
      parseIssueMasterContainmentState(readPersistedLivenessState(root, 'ws')?.extensions ?? {}).records.length === 1,
      parseIssueMasterEscalationState(state.extensions).episode === null
    ].every(Boolean),
    'expected sibling delivery with persisted containment evidence'
  );
}

async function pollRepeatedContainment(request: {
  context: WatchdogSelfTestContext;
  effects: ObservationEffects;
  root: string;
  state: LivenessState;
  statusReads: Map<string, number>;
}): Promise<LivenessState> {
  let state = request.state;
  const repeatedBytes: string[] = [];
  for (let cycle = 0; cycle < 3; cycle += 1) {
    request.statusReads.set('broken', 0);
    const observation = observeBoard(request.root, 'ws', state, request.effects);
    const fixture = request.context.createPollFixture({
      previous: state,
      observe: () => observation,
      runHerdr: pollHerdr(request.context, request.root)
    });
    state = await pollWatchdogOnce({ controlRoot: request.root, workspaceId: 'ws' }, fixture.dependencies);
    repeatedBytes.push(renderLivenessState(state));
    assert(request.statusReads.get('broken') === 1, 'expected one malformed status read per quiet cycle');
  }
  assert(new Set(repeatedBytes).size === 1, 'expected unchanged containment to persist byte-identically');
  return state;
}

function assertHealedContainment(root: string, state: LivenessState): void {
  assert(
    [
      // Lane health can still be degraded for unrelated reasons (this fixture writes no
      // context sidecar); the repaired poll must only clear containment-derived degradation.
      state.health.reasons.every((reason) => !reason.includes('status-malformed')),
      parseIssueMasterContainmentState(readPersistedLivenessState(root, 'ws')?.extensions ?? {}).records.length === 0
    ].every(Boolean),
    'expected the first repaired poll to clear containment without a restart'
  );
}

async function assertContainedSiblingDelivery(context: WatchdogSelfTestContext): Promise<void> {
  const root = initializeObservationRoot();
  configureObservationFixture(root);
  writeSessionDeclaration(
    root,
    {
      claimantExecutable: 'claude',
      claimantPid: 42,
      claimantStartedAt: '2026-08-01T00:00:00.000Z',
      cwd: root,
      declaredAt: '2026-08-01T00:00:00.000Z',
      paneId: 'pane-im',
      sessionId: 'session-im',
      workspaceId: 'ws'
    },
    1_000
  );
  const mode = { repaired: false, observedAt: '2026-08-01T01:00:00.000Z' };
  const statusReads = new Map<string, number>();
  const readPaths: string[] = [];
  const effects = containmentObservationEffects({
    context,
    mode,
    readPaths,
    root,
    statusReads
  });
  const contained = observeBoard(root, 'ws', null, effects);
  assertContainedBoard(contained, readPaths);
  assertObservedContainmentKinds(root, effects);
  assertUnreadablePairRemainsFatal(root, effects);
  await assertReducerFailureEscapesPoll(context, root, effects);
  const delivery = context.createPollFixture({
    previous: null,
    observe: () => contained,
    runHerdr: pollHerdr(context, root)
  });
  let state = await pollWatchdogOnce({ controlRoot: root, workspaceId: 'ws' }, delivery.dependencies);
  replacePersistedLivenessState(root, 'ws', state);
  assertDeliveredContainment(root, state, delivery.agentPromptCount());
  mode.observedAt = '2026-08-01T01:01:00.000Z';
  state = await pollRepeatedContainment({ context, effects, root, state, statusReads });
  mode.repaired = true;
  mode.observedAt = '2026-08-01T01:02:00.000Z';
  const healed = observeBoard(root, 'ws', state, effects);
  const healingPoll = context.createPollFixture({
    previous: state,
    observe: () => healed,
    runHerdr: pollHerdr(context, root)
  });
  state = await pollWatchdogOnce({ controlRoot: root, workspaceId: 'ws' }, healingPoll.dependencies);
  replacePersistedLivenessState(root, 'ws', state);
  assertHealedContainment(root, state);
}

async function assertThresholdRotation(context: WatchdogSelfTestContext, states: ReturnTypeValue): Promise<void> {
  const previous = parseLivenessState(
    renderLivenessState({ ...states.deliveredPrevious, extensions: states.thresholdState.extensions }),
    'delivered threshold state'
  );
  const fixture = context.createPollFixture({
    previous,
    readContextSidecar: (): ContextMetric => states.thresholdMetric,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'working' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
      throw new Error(`unexpected delivered rotation command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    result.lanes.ws.rotation.kind === 'handoff-requested' && fixture.agentPromptCount() === 1,
    'expected historical delivered transport to allow threshold rotation'
  );
}

async function assertSidecarRotation(
  context: WatchdogSelfTestContext,
  deliveredPrevious: LivenessState
): Promise<void> {
  const previous = parseLivenessState(
    renderLivenessState({
      ...deliveredPrevious,
      lanes: {
        ...deliveredPrevious.lanes,
        ws: { ...deliveredPrevious.lanes.ws, rotation: { kind: 'monitoring', sessionId: 'session-im' } }
      }
    }),
    'sidecar threshold state'
  );
  const sessions: string[] = [];
  const fixture = context.createPollFixture({
    previous,
    readContextSidecar: (sessionId: string): ContextMetric => {
      sessions.push(sessionId);
      return {
        contextWindow: {
          contextWindowSize: 1_000_000,
          totalInputTokens: 150_000,
          totalOutputTokens: 0,
          usedPercentage: 15
        },
        sessionId,
        updatedAt: '2026-08-01T00:00:00.000Z'
      };
    },
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'working' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
      throw new Error(`unexpected sidecar rotation command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    sessions.every((sessionId) => sessionId === 'session-im') && sessions.length > 0,
    'expected the sidecar read to target the rotation-candidate session'
  );
  assert(
    result.lanes.ws.rotation.kind === 'handoff-requested',
    'expected the runtime-owned sidecar metric to trigger rotation without any bridge metric'
  );
}

async function assertClearRegistrationDrivesSuccessorRotation(context: WatchdogSelfTestContext): Promise<void> {
  const incident = createPrimaryIncident(context);
  const selectedSidecars: string[] = [];
  const fixture = context.createPollFixture({
    observe: (scope, previous) => observeBoard(scope.controlRoot, scope.workspaceId, previous, incident.effects),
    previous: null,
    readContextSidecar: (sessionId): ContextMetric => {
      selectedSidecars.push(sessionId);
      return {
        contextWindow: {
          contextWindowSize: 200_000,
          totalInputTokens: 150_000,
          totalOutputTokens: 0,
          usedPercentage: 75
        },
        sessionId,
        updatedAt: '2026-08-01T00:01:01.000Z'
      };
    },
    runHerdr: (args): string => {
      if (args.join(' ') === 'api snapshot')
        return context.snapshotRaw({ cwd: incident.root, sessionId: 'predecessor', status: 'working' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
      throw new Error(`unexpected primary-incident poll command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce({ controlRoot: incident.root, workspaceId: 'ws' }, fixture.dependencies);
  assert(
    selectedSidecars.join('|') === 'successor' &&
      result.lanes.ws.degradedReasons.includes('degraded:session-registry-recognition-mismatch') &&
      result.lanes.ws.rotation.kind === 'handoff-requested',
    'expected persisted clear registration to select the successor sidecar and arm rotation despite stale recognition'
  );
  fs.rmSync(incident.root, { force: true, recursive: true });
}

export async function runWatchdogDeliverySelfTests(context: WatchdogSelfTestContext): Promise<ReturnTypeValue> {
  const states = createTransportStates(context);
  await assertWakeDelivery(context);
  await assertWorkspaceKeyedWakeDelivery(context);
  await assertContainedSiblingDelivery(context);
  await assertThresholdRotation(context, states);
  await assertSidecarRotation(context, states.deliveredPrevious);
  await assertClearRegistrationDrivesSuccessorRotation(context);
  return states;
}

export type WatchdogDeliverySelfTestContext = Awaited<ReturnType<typeof runWatchdogDeliverySelfTests>>;

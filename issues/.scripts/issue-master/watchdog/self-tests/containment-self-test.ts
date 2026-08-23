#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  observeBoard,
  parseIssueMasterContainmentState,
  parseIssueMasterEscalationState,
  readPersistedLivenessState,
  renderLivenessState,
  replacePersistedLivenessState,
  type LivenessState
} from '../../../issue-master-liveness';
import { readSessionDeclarations, writeSessionDeclaration } from '../../session-registry-persistence';
import { assert, runCommand } from '../watchdog-contract';
import { parseRunStatusRead } from '../../liveness-boundaries';
import { observeTarget } from '../../liveness-observation';
import { pollWatchdogOnce } from '../poll-cycle-api';
import type { WatchdogSelfTestContext } from './self-test-context';
import { listActivePairTargets, type IssuesOrchestrator } from '../../../lifecycle';

type ObservationEffects = NonNullable<Parameters<typeof observeBoard>[3]>;
type TargetStatusRead = ReturnType<ObservationEffects['readTargetStatus']>;

function writeObservationTarget(root: string, slug: string, runtime = 'pi'): void {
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
    `b:\n  runtime: ${runtime}\n  tab_id: tab-${slug}\n  workspace_id: ws\n  pane_id: pane-${slug}\n  session_id: session-${slug}\n  model: fixture\n  role: implementer\n`,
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

function configureRenderRefusalFixture(root: string, includePiGrammar: boolean): void {
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    `issues_root: issues
scripts_dir: issues/.scripts
worktree_root: issues/worktrees
branch_prefix: worktree-
grounding: none
orchestrator:
  enabled: false
  issue_master_context_threshold: 150000
  checkpoint_context_threshold:
    claude: 120000
  prompts: {}
  grammar:
    claude:
      invocation: '/{skill}'
      clear_command: '/clear'
${includePiGrammar ? "    pi:\n      invocation: '/{skill}'\n      clear_command: '/clear'\n" : ''}`,
    'utf8'
  );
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
      driver: {
        coverage: [],
        outcomes: [],
        cursor: null,
        kind: 'absent',
        pid: null,
        reason: 'watch-process-missing',
        runId: null
      },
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
      pendingQuestions: { markers: [], failures: [] },
      readDetectionSurface: (): string => '',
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
  if (reducerError === null) throw new Error('Expected reducer failure fixture');
  assert(reducerError.message === 'Expected merge gate for merge release decision', 'expected reducer failure fixture');
  const expectedReducerError = reducerError;
  const failingEffects: ObservationEffects = {
    ...effects,
    readTargetStatus: (): never => {
      throw expectedReducerError;
    }
  };
  const fixture = context.createPollFixture({
    previous: null,
    observe: (scope, previous) => observeBoard(scope.controlRoot, scope.workspaceId, previous, failingEffects),
    runHerdr: (args): string => effects.runHerdr(args)
  });
  let pollError: Error | null = null;
  try {
    await pollWatchdogOnce({ controlRoot: root, workspaceId: 'ws' }, fixture.dependencies);
  } catch (error) {
    if (error instanceof Error) pollError = error;
    else throw error;
  }
  assert(
    pollError === expectedReducerError,
    'expected the reducer failure to escape board observation and poll unchanged'
  );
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

function assertHealedContainment(
  root: string,
  state: LivenessState,
  observation: ReturnType<typeof observeBoard>
): void {
  const repaired = observation.targets.find((target) => target.targetPath === 'broken');
  assert(
    [
      // Lane health can still be degraded for unrelated reasons (this fixture writes no
      // context sidecar); the repaired poll must only clear containment-derived degradation.
      state.health.reasons.every((reason) => !reason.includes('status-malformed')),
      parseIssueMasterContainmentState(readPersistedLivenessState(root, 'ws')?.extensions ?? {}).records.length === 0,
      repaired?.containment === null,
      repaired?.quietReason === null,
      repaired?.authorizedActions.length === 1
    ].every(Boolean),
    'expected the first repaired poll to restore ordinary observation and clear containment without a restart'
  );
}

function writeObservationSession(root: string): void {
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
}

async function assertContainedSiblingDelivery(context: WatchdogSelfTestContext): Promise<void> {
  const root = initializeObservationRoot();
  configureObservationFixture(root);
  writeObservationSession(root);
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
  assertHealedContainment(root, state, healed);
}

function assertRenderRefusalObservation(observation: ReturnType<typeof observeBoard>): void {
  const broken = observation.targets.find((target) => target.targetPath === 'broken');
  const healthy = observation.targets.find((target) => target.targetPath === 'healthy');
  assert(
    observation.health.kind === 'degraded' &&
      broken?.quietReason === 'degraded:template-render' &&
      broken.authorizedActions.length === 0 &&
      broken.actionObservations.length === 1 &&
      broken.actionObservations[0]?.outcome === 'degraded-driver' &&
      healthy?.authorizedActions.length === 1,
    `expected a contained render refusal and actionable sibling: ${JSON.stringify(observation.targets)}`
  );
}

function assertNonRefusalRenderErrorEscapes(root: string, effects: ObservationEffects): void {
  const expected = new Error('render getter failed');
  const grammar: IssuesOrchestrator['grammar'] = {
    get pi(): never {
      throw expected;
    }
  };
  const target = listActivePairTargets(root).find((entry) => entry.target === 'issue' && entry.slug === 'broken');
  if (target === undefined) throw new Error('Missing broken render-refusal target');
  let observed: Error | null = null;
  try {
    observeTarget({
      config: {
        issue_master_context_threshold: 150_000,
        checkpoint_context_threshold: { claude: 120_000 },
        grammar,
        prompts: {}
      },
      controlRoot: root,
      driver: {
        coverage: [],
        outcomes: [],
        cursor: null,
        kind: 'absent',
        pid: null,
        reason: 'watch-process-missing',
        runId: null
      },
      effects,
      pairByLabel: new Map(),
      pendingQuestions: { markers: [], failures: [] },
      readDetectionSurface: (): string => '',
      readSurface: () => ({ kind: 'empty-input' }),
      target
    });
  } catch (error) {
    if (error instanceof Error) observed = error;
    else throw error;
  }
  assert(observed === expected, 'expected a non-refusal render error to escape unchanged');
}

async function assertRenderRefusalContainment(context: WatchdogSelfTestContext): Promise<void> {
  const root = initializeObservationRoot();
  configureRenderRefusalFixture(root, false);
  writeObservationTarget(root, 'broken', 'pi');
  writeObservationTarget(root, 'healthy', 'claude');
  writeObservationSession(root);
  const effects = containmentObservationEffects({
    context,
    mode: { repaired: true, observedAt: '2026-08-01T02:00:00.000Z' },
    readPaths: [],
    root,
    statusReads: new Map()
  });
  const firstObservation = observeBoard(root, 'ws', null, effects);
  assertRenderRefusalObservation(firstObservation);
  assertNonRefusalRenderErrorEscapes(root, effects);
  const firstPoll = context.createPollFixture({
    previous: null,
    observe: () => firstObservation,
    runHerdr: pollHerdr(context, root)
  });
  const firstState = await pollWatchdogOnce({ controlRoot: root, workspaceId: 'ws' }, firstPoll.dependencies);
  assert(firstPoll.agentPromptCount() === 1, 'expected the healthy sibling to be delivered');
  const secondObservation = observeBoard(root, 'ws', firstState, effects);
  const secondPoll = context.createPollFixture({
    previous: firstState,
    observe: () => secondObservation,
    runHerdr: pollHerdr(context, root)
  });
  const secondState = await pollWatchdogOnce({ controlRoot: root, workspaceId: 'ws' }, secondPoll.dependencies);
  configureRenderRefusalFixture(root, true);
  const healed = observeBoard(root, 'ws', secondState, effects);
  const repaired = healed.targets.find((target) => target.targetPath === 'broken');
  assert(
    repaired?.quietReason === null && repaired.authorizedActions.length === 1,
    'expected grammar repair to restore the refused target on the next poll'
  );
  const healingPoll = context.createPollFixture({
    previous: secondState,
    observe: () => healed,
    runHerdr: pollHerdr(context, root)
  });
  await pollWatchdogOnce({ controlRoot: root, workspaceId: 'ws' }, healingPoll.dependencies);
}

export async function runWatchdogContainmentSelfTests(context: WatchdogSelfTestContext): Promise<void> {
  await assertContainedSiblingDelivery(context);
  await assertRenderRefusalContainment(context);
}

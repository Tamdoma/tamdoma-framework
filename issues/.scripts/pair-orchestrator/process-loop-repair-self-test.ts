#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { renderPairFile } from './adoption-lock-policy';
import type { CommandRequest, PaneLayoutObservation, PaneListEntry, SessionSnapshot } from './command-boundaries';
import { CommandExecutionError } from './command-boundaries';
import type { HerdrConnector, HostEffects } from './connector-contract';
import { appendSnapshotPair, sampleSeriesPairTarget } from './delivery-repair-self-test';
import type { CommandResult } from './diagnostics-rendering';
import { piTranscriptFixture } from './historical-bootstrap-fixtures';
import {
  boundLayoutFixture,
  boundPairFileFixture,
  claudeTranscriptFixture,
  declaredTargetFixture,
  emptyComposerFixture,
  paneListFixture
} from './pair-binding-self-test';
import { parseSnapshotEnvelope } from './pair-discovery';
import type { RepositoryReconciliationRequest } from './reconciliation-contract';
import { cloneFixture, fixtureSnapshotRecord, snapshotFixture, templateConfig } from './self-test-fixtures';
import { createRunIterationHarness } from './snapshot-self-test';
import { assert, createTestConnector, reconcileRepositoryFixtureOnce } from './test-harness';

interface CommittedDeliveryState {
  changedPath: string;
  currentHead: string;
  failSendText: boolean;
  sendTexts: number;
  settledTurn: boolean;
  unrelatedArtifactRevision: boolean;
  implementationArtifactRevision: boolean;
}

const IMPLEMENTATION_ARTIFACT_LEAVES: readonly string[] = ['a.md', 'b.md', 'plan.md'];

function revisesStepSurface(filePath: string): boolean {
  return IMPLEMENTATION_ARTIFACT_LEAVES.some((leaf) => filePath.endsWith(path.join('implementation', leaf)));
}

interface CommittedDeliveryFixture {
  harness: ReturnType<typeof createRunIterationHarness>;
  pairFile: ReturnType<typeof boundPairFileFixture>;
  pairPath: string;
  target: ReturnType<typeof sampleSeriesPairTarget>;
}

function committedDeliveryEffects(fixture: CommittedDeliveryFixture, state: CommittedDeliveryState): HostEffects {
  const { harness, pairFile, pairPath, target } = fixture;
  const baseExecute: HostEffects['execute'] = (request) => harness.effects.execute(request);
  const baseReadText: HostEffects['readText'] = (filePath) => harness.effects.readText(filePath);
  const baseFileExists: HostEffects['fileExists'] = (filePath) => harness.effects.fileExists(filePath);
  return {
    ...harness.effects,
    execute: (request) =>
      Promise.resolve().then(() => {
        if (request.args.includes('pair-targets'))
          return { exitStatus: 0, stdout: JSON.stringify([target]), stderr: '' };
        if (request.command === 'git' && request.args.includes('worktree'))
          return { exitStatus: 0, stdout: 'worktree D:\\repo\n', stderr: '' };
        if (request.command === 'git' && request.args.includes('rev-parse'))
          return { exitStatus: 0, stdout: `${state.currentHead}\n`, stderr: '' };
        if (request.command === 'git' && request.args.includes('--name-only'))
          return { exitStatus: 0, stdout: `${state.changedPath}\n`, stderr: '' };
        return baseExecute(request);
      }),
    readText: async (filePath) => {
      if (filePath === pairPath) return renderPairFile(pairFile);
      const content = await baseReadText(filePath);
      if (state.unrelatedArtifactRevision && filePath.endsWith(path.join('planning', 'a.md')))
        return `${content}\nUnrelated planning note.\n`;
      return state.implementationArtifactRevision && revisesStepSurface(filePath)
        ? `${content}\nRevised implementation surface.\n`
        : content;
    },
    fileExists: (filePath) => Promise.resolve().then(() => filePath === pairPath || baseFileExists(filePath)),
    findTranscript: (runtime) =>
      Promise.resolve().then(() =>
        runtime === 'claude'
          ? { sourcePath: 'claude.jsonl', raw: claudeTranscriptFixture('claude-session') }
          : {
              sourcePath: 'pi.jsonl',
              raw: state.settledTurn
                ? `${piTranscriptFixture('pi-session')}\n${JSON.stringify({ type: 'message', message: { role: 'assistant', model: 'gpt-5.6-sol', usage: { totalTokens: 199_100 } } })}`
                : piTranscriptFixture('pi-session')
            }
      )
  };
}

function committedDeliveryConnector(
  pairFile: ReturnType<typeof boundPairFileFixture>,
  state: CommittedDeliveryState
): HerdrConnector {
  return createTestConnector({
    snapshot: () => Promise.reject(new Error('unexpected snapshot')),
    listPanes: () => Promise.resolve(paneListFixture({ pairFile, execRoot: 'D:\\repo' })),
    layout: () => Promise.resolve(boundLayoutFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' })),
    readPane: () => Promise.resolve(emptyComposerFixture()),
    sendText: () =>
      Promise.resolve().then(() => {
        state.sendTexts += 1;
        if (state.failSendText) {
          state.failSendText = false;
          throw new CommandExecutionError(
            { command: 'herdr', args: ['pane', 'send-text'], cwd: 'D:\\repo', timeoutMs: 1 },
            'timeout',
            1,
            '',
            'sendText timed out after side effect',
            'Command failed'
          );
        }
      }),
    sendKeys: () => Promise.resolve(),
    notify: () => Promise.resolve()
  });
}

export async function runCommittedDeliveryProcessLoopRepairSelfTest(): Promise<void> {
  const target = sampleSeriesPairTarget();
  const pairFile = boundPairFileFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' });
  const pairPath = path.join(target.controlRoot, target.pairFilePath);
  const harness = createRunIterationHarness();
  const state: CommittedDeliveryState = {
    changedPath: '',
    currentHead: '1'.repeat(40),
    failSendText: true,
    sendTexts: 0,
    settledTurn: false,
    unrelatedArtifactRevision: false,
    implementationArtifactRevision: false
  };
  const effects = committedDeliveryEffects({ harness, pairFile, pairPath, target }, state);
  const connector = committedDeliveryConnector(pairFile, state);
  const request: RepositoryReconciliationRequest = {
    config: harness.config,
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector,
    effects,
    operational: harness.operational
  };
  const failed = await reconcileRepositoryFixtureOnce(request);
  assert(
    failed === 'stop' &&
      state.sendTexts === 1 &&
      harness.operational.inFlight.size === 0 &&
      harness.operational.benched.has('tab-1'),
    'expected the process loop to bench one observed sendText failure and retire the local in-flight descriptor'
  );
  state.currentHead = '2'.repeat(40);
  state.changedPath = 'README.md';
  state.settledTurn = true;
  await reconcileRepositoryFixtureOnce(request);
  assert(
    // Each released re-dispatch sends the slot-b-before-implement /clear plus the prompt.
    Number(state.sendTexts) === 3,
    `expected a later process poll after a code-bearing HEAD advance to re-verify delivery once, got ${state.sendTexts}`
  );
  // The re-verified delivery settled without progress, so the pass is benched on the surface its own
  // step failed to produce. An unrelated planning artifact moving is exactly the churn that used to
  // re-send the identical prompt: it is not this step's postcondition and no longer releases it.
  state.unrelatedArtifactRevision = true;
  await reconcileRepositoryFixtureOnce(request);
  assert(
    Number(state.sendTexts) === 3,
    `expected an unrelated artifact revision to hold the no-progress bench, got ${state.sendTexts}`
  );
  state.implementationArtifactRevision = true;
  await reconcileRepositoryFixtureOnce(request);
  assert(
    Number(state.sendTexts) === 5,
    `expected the step's own postcondition surface changing to release the bench, got ${state.sendTexts}`
  );
}

function mixedAdoptionSnapshot(): SessionSnapshot {
  const fixture = snapshotFixture();
  appendSnapshotPair({
    record: fixtureSnapshotRecord(fixture),
    tabId: 'tab-3',
    label: 'second',
    left: { paneId: 'pane-d', runtime: 'claude' },
    right: { paneId: 'pane-e', runtime: 'pi', status: 'done' }
  });
  return parseSnapshotEnvelope(JSON.stringify(fixture));
}

export async function runMixedAdoptionRepairSelfTest(): Promise<void> {
  const snapshot = mixedAdoptionSnapshot();
  const target = sampleSeriesPairTarget();
  const pairFile = boundPairFileFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' });
  let secondCompleted = false;
  const harness = createRunIterationHarness(
    (): void => undefined,
    (): boolean => secondCompleted
  );
  const config: IssuesOrchestrator = { ...harness.config, context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const baseExecute: HostEffects['execute'] = (request) => harness.effects.execute(request);
  const baseReadText: HostEffects['readText'] = (filePath) => harness.effects.readText(filePath);
  const baseFileExists: HostEffects['fileExists'] = (filePath) => harness.effects.fileExists(filePath);
  const pairPath = path.join(target.controlRoot, target.pairFilePath);
  const effects: HostEffects = {
    ...harness.effects,
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() =>
        request.args.includes('pair-targets')
          ? { exitStatus: 0, stdout: JSON.stringify([target]), stderr: '' }
          : baseExecute(request)
      ),
    readText: (filePath: string): Promise<string> =>
      Promise.resolve().then(() => (filePath === pairPath ? renderPairFile(pairFile) : baseReadText(filePath))),
    fileExists: (filePath: string): Promise<boolean> =>
      Promise.resolve().then(() => filePath === pairPath || baseFileExists(filePath))
  };
  const sends: string[] = [];
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => snapshot),
    listPanes: (): Promise<readonly PaneListEntry[]> =>
      Promise.resolve().then(() => [
        ...paneListFixture({ pairFile, execRoot: 'D:\\repo' }),
        {
          paneId: 'pane-d',
          tabId: 'tab-3',
          workspaceId: 'workspace-1',
          cwd: 'D:\\repo',
          runtime: 'claude',
          sessionId: 'claude-session',
          status: 'idle'
        },
        {
          paneId: 'pane-e',
          tabId: 'tab-3',
          workspaceId: 'workspace-1',
          cwd: 'D:\\repo',
          runtime: 'pi',
          sessionId: 'pi-session',
          status: 'done'
        }
      ]),
    layout: (): Promise<PaneLayoutObservation> =>
      Promise.resolve().then(() => boundLayoutFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' })),
    readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
    sendText: (paneId: string, text: string): Promise<void> =>
      Promise.resolve().then(() => {
        if (text === '/clear' || text === '/new') return;
        sends.push(paneId);
        if (paneId === 'pane-e') secondCompleted = true;
      }),
    sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  const result = await reconcileRepositoryFixtureOnce({
    config,
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector,
    effects,
    operational: harness.operational,
    snapshot
  });
  assert(
    result === 'progress' && sends.includes('pane-b') && sends.includes('pane-e'),
    'expected one bound declared pair and one undeclared live pair to reconcile and dispatch in the same poll'
  );
}

function nonRunnableSnapshot(): SessionSnapshot {
  const fixture = cloneFixture();
  const record = fixtureSnapshotRecord(fixture);
  record.agents = [];
  record.tabs = [];
  record.layouts = [];
  record.panes = [];
  appendSnapshotPair({
    record,
    tabId: 'tab-3',
    label: 'second',
    left: { paneId: 'pane-d', runtime: 'claude' },
    right: { paneId: 'pane-e', runtime: 'pi', status: 'done' }
  });
  return parseSnapshotEnvelope(JSON.stringify(fixture));
}

interface NonRunnableConnectorState {
  paneListReads: number;
  secondCompleted: boolean;
  sends: number;
}

function nonRunnableConnector(
  scenario: 'released' | 'duplicate' | 'read-failed',
  snapshot: SessionSnapshot,
  samplePair: ReturnType<typeof boundPairFileFixture>,
  state: NonRunnableConnectorState
): HerdrConnector {
  return createTestConnector({
    snapshot: () => Promise.resolve(snapshot),
    listPanes: () =>
      Promise.resolve().then(() => {
        state.paneListReads += 1;
        return [
          ...(scenario === 'read-failed' ? [] : paneListFixture({ pairFile: samplePair, execRoot: 'D:\\repo' })),
          {
            paneId: 'pane-d',
            tabId: 'tab-3',
            workspaceId: 'workspace-1',
            cwd: 'D:\\repo',
            runtime: 'claude',
            sessionId: 'claude-session',
            status: 'idle'
          },
          {
            paneId: 'pane-e',
            tabId: 'tab-3',
            workspaceId: 'workspace-1',
            cwd: 'D:\\repo',
            runtime: 'pi',
            sessionId: 'pi-session',
            status: 'done'
          }
        ];
      }),
    layout: () => Promise.reject(new Error('unexpected declared layout for non-runnable target')),
    readPane: () => Promise.resolve(emptyComposerFixture()),
    sendText: (paneId, text) =>
      Promise.resolve().then(() => {
        if (text === '/clear' || text === '/new') return;
        if (paneId === 'pane-e') {
          state.sends += 1;
          state.secondCompleted = true;
        }
      }),
    sendKeys: () => Promise.resolve(),
    notify: () => Promise.resolve()
  });
}

async function runNonRunnableDiscoveryRepairSelfTest(
  scenario: 'released' | 'duplicate' | 'read-failed'
): Promise<void> {
  const config: IssuesOrchestrator = { ...templateConfig(), context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const snapshot = nonRunnableSnapshot();
  const sampleTarget = sampleSeriesPairTarget();
  const duplicateTarget = declaredTargetFixture('duplicate');
  const samplePair = boundPairFileFixture({
    tabId: 'tab-1',
    aPane: 'pane-a',
    bPane: 'pane-b',
    ...(scenario === 'released' ? { released: true as const } : {})
  });
  const targets = scenario === 'duplicate' ? [sampleTarget, duplicateTarget] : [sampleTarget];
  const files = new Map<string, string>([
    [
      path.join(sampleTarget.controlRoot, sampleTarget.pairFilePath),
      scenario === 'read-failed' ? 'a: [\n' : renderPairFile(samplePair)
    ],
    ...(scenario === 'duplicate'
      ? [[path.join(duplicateTarget.controlRoot, duplicateTarget.pairFilePath), renderPairFile(samplePair)] as const]
      : [])
  ]);
  const state: NonRunnableConnectorState = { paneListReads: 0, secondCompleted: false, sends: 0 };
  const harness = createRunIterationHarness(
    (): void => undefined,
    (): boolean => state.secondCompleted
  );
  const baseExecute: HostEffects['execute'] = (request) => harness.effects.execute(request);
  const baseReadText: HostEffects['readText'] = (filePath) => harness.effects.readText(filePath);
  const baseFileExists: HostEffects['fileExists'] = (filePath) => harness.effects.fileExists(filePath);
  const effects: HostEffects = {
    ...harness.effects,
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() =>
        request.args.includes('pair-targets')
          ? { exitStatus: 0, stdout: JSON.stringify(targets), stderr: '' }
          : baseExecute(request)
      ),
    readText: (filePath: string): Promise<string> =>
      Promise.resolve().then(() => files.get(filePath) ?? baseReadText(filePath)),
    fileExists: (filePath: string): Promise<boolean> =>
      Promise.resolve().then(() => files.has(filePath) || baseFileExists(filePath))
  };
  const connector = nonRunnableConnector(scenario, snapshot, samplePair, state);
  const result = await reconcileRepositoryFixtureOnce({
    config,
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector,
    effects,
    operational: harness.operational
  });
  assert(
    result === 'progress' && state.paneListReads === 1 && state.sends === 1,
    `expected ${scenario} declarations to require one global scan and preserve unrelated automatic adoption`
  );
}

export async function runNonRunnableDiscoveryRepairSelfTests(): Promise<void> {
  for (const scenario of ['released', 'duplicate', 'read-failed'] as const)
    await runNonRunnableDiscoveryRepairSelfTest(scenario);
}

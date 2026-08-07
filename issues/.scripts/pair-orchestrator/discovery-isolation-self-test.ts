#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { renderPairFile } from './adoption-lock-policy';
import type { CommandRequest, PaneLayoutObservation, PaneListEntry, SessionSnapshot } from './command-boundaries';
import { CommandExecutionError } from './command-boundaries';
import type { HerdrConnector, HostEffects } from './connector-contract';
import { sampleSeriesPairTarget } from './delivery-repair-self-test';
import type { CommandResult } from './diagnostics-rendering';
import type { RuntimeKind } from './driver-model';
import { piTranscriptFixture } from './historical-bootstrap-fixtures';
import type { TargetRef, VersionedParsedRunStatus } from './lifecycle-boundary-model';
import {
  boundLayoutFixture,
  boundPairFileFixture,
  claudeTranscriptFixture,
  declaredTargetFixture,
  emptyComposerFixture,
  paneListFixture
} from './pair-binding-self-test';
import type { DiscoveredPair } from './pair-discovery';
import { parsePaneLayoutEnvelope, parsePaneListEnvelope, parseSnapshotEnvelope } from './pair-discovery';
import type { FreshCapture } from './postcondition-policy';
import { validateTemplates } from './prompt-templates';
import { parseArtifactState } from './reducer-model';
import {
  completeArtifactSources,
  completeRecords,
  snapshotFixture,
  statusFixture,
  templateConfig
} from './self-test-fixtures';
import { createRunIterationHarness } from './snapshot-self-test';
import { assert, createTestConnector, reconcileRepositoryFixtureOnce } from './test-harness';
import type { TranscriptSource } from './transcript-policy';

interface LayoutIsolationContext {
  failure: 'command' | 'malformed';
  healthySends: number;
  notifications: string[];
  samplePair: ReturnType<typeof boundPairFileFixture>;
  secondCompleted: boolean;
  secondPair: ReturnType<typeof boundPairFileFixture>;
}

function layoutIsolationConnector(context: LayoutIsolationContext): HerdrConnector {
  return createTestConnector({
    // Read only by the healthy sibling's slot-b clear before implementation-execute; reports the
    // cleared pane adopting a fresh session id.
    snapshot: () =>
      Promise.resolve({
        id: 'layout-isolation-cleared-snapshot',
        agents: [
          {
            agent: 'pi',
            sessionId: `${context.secondPair.b.session_id}-cleared`,
            status: 'idle' as const,
            cwd: 'D:\\repo',
            paneId: context.secondPair.b.pane_id,
            tabId: context.secondPair.b.tab_id,
            workspaceId: context.secondPair.b.workspace_id,
            revision: 1,
            stateChangeSeq: 1
          }
        ],
        layouts: [],
        tabs: [],
        paneIds: [context.secondPair.b.pane_id],
        protocol: 1,
        version: 'layout-isolation-fixture'
      }),
    listPanes: () =>
      Promise.resolve([
        ...paneListFixture({ pairFile: context.samplePair, execRoot: 'D:\\repo' }),
        ...paneListFixture({ pairFile: context.secondPair, execRoot: 'D:\\repo' })
      ]),
    layout: (paneId) =>
      Promise.resolve().then(() => {
        if (paneId === 'pane-a') {
          if (context.failure === 'malformed') return parsePaneLayoutEnvelope('{}');
          throw new CommandExecutionError(
            { command: 'herdr', args: ['pane', 'layout', '--pane', paneId], cwd: 'D:\\repo', timeoutMs: 1 },
            'nonzero-exit',
            1,
            '',
            'layout failed',
            'Command failed'
          );
        }
        return boundLayoutFixture({ tabId: 'tab-3', aPane: 'pane-d', bPane: 'pane-e' });
      }),
    readPane: () => Promise.resolve(emptyComposerFixture()),
    sendText: (paneId, text) =>
      Promise.resolve().then(() => {
        if (text === '/clear' || text === '/new') return;
        if (paneId === 'pane-e') {
          context.healthySends += 1;
          context.secondCompleted = true;
        }
      }),
    sendKeys: () => Promise.resolve(),
    notify: (title) =>
      Promise.resolve().then(() => {
        context.notifications.push(title);
      })
  });
}

async function runLayoutIsolationRepairSelfTest(failure: 'command' | 'malformed'): Promise<void> {
  const config: IssuesOrchestrator = { ...templateConfig(), context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const sampleTarget = sampleSeriesPairTarget();
  const secondTarget = declaredTargetFixture('second');
  const samplePair = boundPairFileFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' });
  const secondPair = boundPairFileFixture({ tabId: 'tab-3', aPane: 'pane-d', bPane: 'pane-e' });
  const files = new Map([
    [path.join(sampleTarget.controlRoot, sampleTarget.pairFilePath), renderPairFile(samplePair)],
    [path.join(secondTarget.controlRoot, secondTarget.pairFilePath), renderPairFile(secondPair)]
  ]);
  const context: LayoutIsolationContext = {
    failure,
    healthySends: 0,
    notifications: [],
    samplePair,
    secondCompleted: false,
    secondPair
  };
  const harness = createRunIterationHarness(
    (): void => undefined,
    (): boolean => context.secondCompleted
  );
  const baseExecute: HostEffects['execute'] = (request) => harness.effects.execute(request);
  const baseReadText: HostEffects['readText'] = (filePath) => harness.effects.readText(filePath);
  const baseFileExists: HostEffects['fileExists'] = (filePath) => harness.effects.fileExists(filePath);
  const effects: HostEffects = {
    ...harness.effects,
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() =>
        request.args.includes('pair-targets')
          ? { exitStatus: 0, stdout: JSON.stringify([sampleTarget, secondTarget]), stderr: '' }
          : baseExecute(request)
      ),
    readText: (filePath: string): Promise<string> =>
      Promise.resolve().then(() => files.get(filePath) ?? baseReadText(filePath)),
    fileExists: (filePath: string): Promise<boolean> =>
      Promise.resolve().then(() => files.has(filePath) || baseFileExists(filePath))
  };
  const connector = layoutIsolationConnector(context);
  const result = await reconcileRepositoryFixtureOnce({
    config,
    validation: validateTemplates(config),
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector,
    effects,
    operational: harness.operational
  });
  assert(
    result === 'progress' &&
      context.healthySends === 1 &&
      harness.operational.benched.has(sampleTarget.pairFilePath) &&
      !harness.operational.benched.has(secondTarget.pairFilePath),
    `expected ${failure} layout failure to bench only its target while the healthy sibling dispatched`
  );
  assert(
    context.notifications.some((title) => title.includes('Pair benched')),
    `expected a target-local ${failure} layout notification`
  );
}

export async function runLayoutIsolationRepairSelfTests(): Promise<void> {
  for (const failure of ['command', 'malformed'] as const) await runLayoutIsolationRepairSelfTest(failure);
}

async function runPaneListIsolationRepairSelfTest(failure: 'command' | 'malformed'): Promise<void> {
  const sampleTarget = sampleSeriesPairTarget();
  const secondTarget = declaredTargetFixture('second');
  const samplePair = boundPairFileFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' });
  const secondPair = boundPairFileFixture({ tabId: 'tab-3', aPane: 'pane-d', bPane: 'pane-e' });
  const files = new Map([
    [path.join(sampleTarget.controlRoot, sampleTarget.pairFilePath), renderPairFile(samplePair)],
    [path.join(secondTarget.controlRoot, secondTarget.pairFilePath), renderPairFile(secondPair)]
  ]);
  const harness = createRunIterationHarness();
  const baseExecute: HostEffects['execute'] = (request) => harness.effects.execute(request);
  const baseReadText: HostEffects['readText'] = (filePath) => harness.effects.readText(filePath);
  const baseFileExists: HostEffects['fileExists'] = (filePath) => harness.effects.fileExists(filePath);
  const effects: HostEffects = {
    ...harness.effects,
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() =>
        request.args.includes('pair-targets')
          ? { exitStatus: 0, stdout: JSON.stringify([sampleTarget, secondTarget]), stderr: '' }
          : baseExecute(request)
      ),
    readText: (filePath: string): Promise<string> =>
      Promise.resolve().then(() => files.get(filePath) ?? baseReadText(filePath)),
    fileExists: (filePath: string): Promise<boolean> =>
      Promise.resolve().then(() => files.has(filePath) || baseFileExists(filePath))
  };
  const notifications: string[] = [];
  let paneListReads = 0;
  let layoutReads = 0;
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => parseSnapshotEnvelope(emptySessionSnapshotRaw())),
    listPanes: (): Promise<readonly PaneListEntry[]> =>
      Promise.resolve().then(() => {
        paneListReads += 1;
        if (failure === 'malformed') return parsePaneListEnvelope('{}');
        throw new CommandExecutionError(
          { command: 'herdr', args: ['pane', 'list'], cwd: 'D:\\repo', timeoutMs: 1 },
          'nonzero-exit',
          1,
          '',
          'pane list failed',
          'Command failed'
        );
      }),
    layout: (): Promise<PaneLayoutObservation> =>
      Promise.resolve().then(() => {
        layoutReads += 1;
        throw new Error('unexpected layout after pane-list failure');
      }),
    readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
    sendText: (): Promise<void> => Promise.resolve().then(() => undefined),
    sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
    notify: (title: string): Promise<void> =>
      Promise.resolve().then(() => {
        notifications.push(title);
      })
  });
  const result = await reconcileRepositoryFixtureOnce({
    config: harness.config,
    validation: validateTemplates(harness.config),
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector,
    effects,
    operational: harness.operational
  });
  assert(
    result === 'stop' && paneListReads === 1 && layoutReads === 0,
    `expected ${failure} pane-list failure to remain inside the reconciliation lane`
  );
  assert(
    harness.operational.benched.has(sampleTarget.pairFilePath) &&
      harness.operational.benched.has(secondTarget.pairFilePath),
    `expected ${failure} pane-list failure to bench every affected complete bound target`
  );
  assert(
    notifications.filter((title) => title.includes('Pair benched')).length === 2,
    `expected target-local bench notifications for ${failure} pane-list failure`
  );
}

export async function runPaneListIsolationRepairSelfTests(): Promise<void> {
  for (const failure of ['command', 'malformed'] as const) await runPaneListIsolationRepairSelfTest(failure);
}

export async function runAutomaticHoldRepairSelfTest(): Promise<void> {
  const snapshot = parseSnapshotEnvelope(JSON.stringify(snapshotFixture()));
  const target = sampleSeriesPairTarget();
  const harness = createRunIterationHarness();
  const config: IssuesOrchestrator = { ...harness.config, context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const baseExecute: HostEffects['execute'] = (request) => harness.effects.execute(request);
  let pairTargetReads = 0;
  let transcriptReads = 0;
  let evidenceReady = false;
  const notifications: string[] = [];
  const effects: HostEffects = {
    ...harness.effects,
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        if (request.args.includes('pair-targets')) {
          pairTargetReads += 1;
          return { exitStatus: 0, stdout: JSON.stringify(pairTargetReads === 1 ? [] : [target]), stderr: '' };
        }
        return baseExecute(request);
      }),
    findTranscript: (runtime: RuntimeKind): Promise<TranscriptSource | undefined> =>
      Promise.resolve().then(() => {
        transcriptReads += 1;
        if (!evidenceReady && transcriptReads > 2) return { sourcePath: 'not-ready.jsonl', raw: '{malformed' };
        return runtime === 'claude'
          ? { sourcePath: 'claude.jsonl', raw: claudeTranscriptFixture('claude-session') }
          : { sourcePath: 'pi.jsonl', raw: piTranscriptFixture('pi-session') };
      })
  };
  let sends = 0;
  const pairFile = boundPairFileFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' });
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => snapshot),
    listPanes: (): Promise<readonly PaneListEntry[]> =>
      Promise.resolve().then(() => paneListFixture({ pairFile, execRoot: 'D:\\repo' })),
    layout: (): Promise<PaneLayoutObservation> =>
      Promise.resolve().then(() => boundLayoutFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' })),
    readPane: (): Promise<string> =>
      Promise.resolve().then(() => (evidenceReady ? emptyComposerFixture() : 'plain terminal output')),
    sendText: (_paneId: string, text: string): Promise<void> =>
      Promise.resolve().then(() => {
        if (text === '/clear' || text === '/new') return;
        sends += 1;
      }),
    sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
    notify: (title: string): Promise<void> =>
      Promise.resolve().then(() => {
        notifications.push(title);
      })
  });
  const request = {
    config,
    validation: validateTemplates(config),
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector,
    effects,
    operational: harness.operational,
    snapshot
  };
  const held = await reconcileRepositoryFixtureOnce(request);
  assert(
    held === 'stop' &&
      sends === 0 &&
      harness.operational.benched.size === 1 &&
      notifications.some((title) => title.includes('Pair benched')),
    'expected absent observed-delivery evidence to bench the pair without typing'
  );
  evidenceReady = true;
  harness.operational.benched.clear();
  await reconcileRepositoryFixtureOnce(request);
  assert(Number(sends) === 1, 'expected automatic adoption to dispatch once after readiness evidence returned');
}

export function dMergeStatus(landed: boolean): VersionedParsedRunStatus {
  return statusFixture(
    'merge.execute',
    { a: 'merge-ready', b: 'merge-ready' },
    {
      ...completeRecords(),
      ...(landed ? { 'merge.landed': 'detected' as const } : {})
    }
  );
}

export function dMergeCapture(pair: DiscoveredPair, target: TargetRef, landed: boolean): FreshCapture {
  const status = dMergeStatus(landed);
  return {
    target,
    pair,
    phase: 'D-merge',
    status,
    statusRead: {
      slug: target.target === 'issue' ? target.slug : target.leaf,
      phase: 'D-merge',
      runStatusFilePath:
        target.target === 'issue'
          ? `issues/open/${target.slug}/run-status.yaml`
          : 'issues/open/series/01-sample/01p-sample/run-status.yaml',
      statusState: 'present',
      status,
      terminalSentence: landed
        ? 'Next step: Merge landed — finalization pending; run merge-issue.'
        : 'Next step: Run merge-issue to merge and clean up the issue.'
    },
    artifacts: parseArtifactState(completeArtifactSources(), status)
  };
}

export function emptySessionSnapshotRaw(): string {
  return JSON.stringify({
    id: 'watch-fixture',
    result: {
      type: 'session_snapshot',
      snapshot: { agents: [], tabs: [], layouts: [], panes: [], protocol: 17, version: 'watch-fixture' }
    }
  });
}

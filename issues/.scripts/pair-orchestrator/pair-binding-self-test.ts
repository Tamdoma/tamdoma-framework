#!/usr/bin/env bun

import type { ActivePairTarget, IssuePhase, RunStatusRecords, RunStatusToken } from '../lifecycle';
import { RUN_STATUS_PROTOCOL } from '../lifecycle';
import type { BoundPairObservation } from './adoption-evidence';
import {
  activePairTargetRef,
  assertNoDuplicatePairClaims,
  buildBoundPairObservation,
  requireBoundPairRecord
} from './adoption-evidence';
import { evaluateAdoption, placeholderModel } from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import type {
  AgentStatus,
  PaneLayoutObservation,
  PaneListEntry,
  RefusalClass,
  SessionSnapshot,
  SnapshotLayoutPane
} from './command-boundaries';
import { targetLabel } from './diagnostics-rendering';
import type { Slot } from './driver-model';
import { refreshPairRecordEvidence } from './pair-adoption';
import type { DiscoveredPair } from './pair-discovery';
import { parsePaneLayoutEnvelope, parsePaneListEnvelope } from './pair-discovery';
import type { BoundPairRecord } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import { adoptionEvidence, emptyComposerFixture } from './self-test-fixtures';

export { emptyComposerFixture };
import { assert, assertRefusal, assertRejects } from './test-harness';
import type { TranscriptSource } from './transcript-policy';

interface PaneBoundaryFixtures {
  layout: PaneLayoutObservation;
  panes: readonly PaneListEntry[];
}

function runPaneBoundarySelfTests(covered: Set<RefusalClass>): PaneBoundaryFixtures {
  assert(
    placeholderModel('<synthetic>') && placeholderModel('loading') && !placeholderModel('gpt-5.6-sol'),
    'expected transient model observations to remain untrusted'
  );
  const paneListRaw = JSON.stringify({
    id: 'cli:pane:list',
    result: {
      type: 'pane_list',
      panes: [
        {
          pane_id: 'pane-a',
          tab_id: 'tab-1',
          workspace_id: 'workspace-1',
          cwd: 'D:\\repo\\',
          agent: 'claude',
          agent_session: { agent: 'claude', value: 'claude-session' },
          agent_status: 'idle'
        },
        { pane_id: 'pane-b', tab_id: 'tab-1', workspace_id: 'workspace-1', cwd: 'D:\\repo', agent_status: 'unknown' },
        {
          pane_id: 'pane-foreign',
          tab_id: 'tab-2',
          workspace_id: 'workspace-1',
          cwd: 'D:\\repo',
          agent: 'codex',
          agent_status: 'idle'
        }
      ]
    }
  });
  const panes = parsePaneListEnvelope(paneListRaw);
  assert(
    panes.length === 2 &&
      panes[0].runtime === 'claude' &&
      panes[0].sessionId === 'claude-session' &&
      panes[1].runtime === undefined &&
      panes[1].status === 'unknown',
    'expected strict pane-list parsing with optional enrichment and foreign-agent panes dropped'
  );
  const layoutRaw = JSON.stringify({
    id: 'cli:pane:layout',
    result: {
      type: 'pane_layout',
      layout: {
        tab_id: 'tab-1',
        workspace_id: 'workspace-1',
        panes: [
          { pane_id: 'pane-a', rect: { x: 18, y: 1, width: 65, height: 38 } },
          { pane_id: 'pane-b', rect: { x: 83, y: 1, width: 64, height: 38 } }
        ]
      }
    }
  });
  const layout = parsePaneLayoutEnvelope(layoutRaw);
  assert(layout.panes.length === 2 && layout.panes[0].rect.width === 65, 'expected strict pane-layout parsing');
  assertRefusal(() => parsePaneListEnvelope('{}'), 'pane-envelope');
  covered.add('pane-envelope');
  return { layout, panes };
}

interface BoundObservationFixtures {
  observation: BoundPairObservation;
  records: ReturnType<typeof evaluateAdoption>;
  target: Extract<ActivePairTarget, { target: 'issue' }>;
}

function runBoundRecordRefusalSelfTests(request: {
  covered: Set<RefusalClass>;
  layout: PaneLayoutObservation;
  panes: readonly PaneListEntry[];
  records: ReturnType<typeof evaluateAdoption>;
  target: Extract<ActivePairTarget, { target: 'issue' }>;
}): void {
  assertRefusal(
    () =>
      requireBoundPairRecord(
        { runtime: 'claude', session_id: 'enroll-a', bootstrap_pending: true, role: 'strategist' },
        'a',
        'pair.yaml'
      ),
    'pair-unbound'
  );
  request.covered.add('pair-unbound');
  assertRefusal(
    () =>
      assertNoDuplicatePairClaims([
        { target: request.target, pair: request.records },
        {
          target: { ...request.target, slug: 'other', pairFilePath: 'issues/open/other/pair.yaml' },
          pair: request.records
        }
      ]),
    'pair-duplicate-claim'
  );
  request.covered.add('pair-duplicate-claim');
  assertRefusal(
    () =>
      buildBoundPairObservation({
        target: request.target,
        records: request.records,
        panes: request.panes,
        layouts: new Map([
          [
            'tab-1',
            {
              ...request.layout,
              panes: [{ paneId: 'pane-a', rect: { x: 18, y: 1, width: 0, height: 38 } }, request.layout.panes[1]]
            }
          ]
        ]),
        execRoot: 'D:\\repo',
        paneText: { a: '', b: '' }
      }),
    'pair-structure'
  );
  request.covered.add('pair-structure');
}

function runBoundObservationSelfTests(
  pair: DiscoveredPair,
  covered: Set<RefusalClass>,
  fixtures: PaneBoundaryFixtures
): BoundObservationFixtures {
  const { layout, panes } = fixtures;
  const records = evaluateAdoption(adoptionEvidence(pair));
  const target: Extract<ActivePairTarget, { target: 'issue' }> = {
    target: 'issue',
    slug: 'sample',
    phase: 'I-ready',
    stateFilePath: 'issues/open/sample/state.yaml',
    controlRoot: 'D:\\repo',
    pairRoot: 'issues/open/sample',
    pairFilePath: 'issues/open/sample/pair.yaml',
    artifactRoot: 'issues/open/sample',
    sharedArtifactPaths: []
  };
  const observation = buildBoundPairObservation({
    target,
    records,
    panes,
    layouts: new Map([['tab-1', layout]]),
    execRoot: 'D:\\repo',
    paneText: { a: '', b: '' }
  });
  assert(
    observation.pair.slots.a.paneId === 'pane-a' && observation.observedSessions.a === 'claude-session',
    'expected a bound pair observation from pane boundaries'
  );
  assertRefusal(
    () =>
      buildBoundPairObservation({
        target,
        records,
        panes: panes.map((pane) => (pane.paneId === 'pane-a' ? { ...pane, tabId: 'other-tab' } : pane)),
        layouts: new Map([['tab-1', layout]]),
        execRoot: 'D:\\repo',
        paneText: { a: '', b: '' }
      }),
    'pair-identity-changed'
  );
  assertRefusal(
    () =>
      buildBoundPairObservation({
        target,
        records,
        panes,
        layouts: new Map([['tab-1', { ...layout, workspaceId: 'other-workspace' }]]),
        execRoot: 'D:\\repo',
        paneText: { a: '', b: '' }
      }),
    'pair-identity-changed'
  );
  runBoundRecordRefusalSelfTests({ covered, layout, panes, records, target });
  return { observation, records, target };
}

async function runPairEvidenceSelfTest(covered: Set<RefusalClass>, fixtures: BoundObservationFixtures): Promise<void> {
  const { observation, records, target } = fixtures;
  const changedSessionObservation: BoundPairObservation = {
    ...observation,
    observedSessions: { a: 'claude-session-2', b: 'pi-session' }
  };
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[1, 'start']])
  };
  await assertRejects(async (): Promise<void> => {
    await refreshPairRecordEvidence({
      target,
      pairPath: 'D:\\repo\\issues\\open\\sample\\pair.yaml',
      pairFile: records,
      observation: changedSessionObservation,
      effects: {
        ...memoryLockEffects('D:\\repo', 1, store),
        findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
      },
      operational: createOperationalState()
    });
  }, 'new session without corroborating transcript evidence');
  covered.add('pair-evidence-absent');
}

export async function runPaneAndDeclaredPairSelfTests(pair: DiscoveredPair, covered: Set<RefusalClass>): Promise<void> {
  const panes = runPaneBoundarySelfTests(covered);
  const observation = runBoundObservationSelfTests(pair, covered, panes);
  await runPairEvidenceSelfTest(covered, observation);
}

export function declaredTargetFixture(
  slug: string,
  pairFilePath = `issues/open/${slug}/pair.yaml`
): Extract<ActivePairTarget, { target: 'issue' }> {
  return {
    target: 'issue',
    slug,
    phase: 'I-ready',
    stateFilePath: `issues/open/${slug}/state.yaml`,
    controlRoot: 'D:\\repo',
    pairRoot: `issues/open/${slug}`,
    pairFilePath,
    artifactRoot: `issues/open/${slug}`,
    sharedArtifactPaths: []
  };
}

export function seriesLeafTargetFixture(series: string, leaf: string): Extract<ActivePairTarget, { target: 'series' }> {
  const pairRoot = `issues/open/${series}/${leaf}`;
  return {
    target: 'series',
    series,
    leaf,
    phase: 'I-ready',
    stateFilePath: `issues/open/${series}/state.yaml`,
    controlRoot: 'D:\\repo',
    pairRoot,
    pairFilePath: `${pairRoot}/pair.yaml`,
    artifactRoot: pairRoot,
    sharedArtifactPaths: [`issues/open/${series}/plan.md`, `issues/open/${series}/state.yaml`]
  };
}

export function boundPairFileFixture(request: {
  tabId: string;
  aPane: string;
  bPane: string;
  aSession?: string;
  bSession?: string;
  released?: true;
}): { readonly a: BoundPairRecord; readonly b: BoundPairRecord } {
  return {
    a: {
      runtime: 'claude',
      tab_id: request.tabId,
      workspace_id: 'workspace-1',
      pane_id: request.aPane,
      session_id: request.aSession ?? 'claude-session',
      model: 'claude-opus-4-1',
      role: 'strategist',
      ...(request.released === true ? { released: true as const } : {})
    },
    b: {
      runtime: 'pi',
      tab_id: request.tabId,
      workspace_id: 'workspace-1',
      pane_id: request.bPane,
      session_id: request.bSession ?? 'pi-session',
      model: 'gpt-5.6-sol',
      role: 'implementer',
      ...(request.released === true ? { released: true as const } : {})
    }
  };
}

export function targetPhaseJson(target: ActivePairTarget, phase: IssuePhase): string {
  return JSON.stringify(
    target.target === 'issue'
      ? { target: 'issue', slug: target.slug, phase, stateFilePath: target.stateFilePath }
      : { target: 'series', series: target.series, leaf: target.leaf, phase, stateFilePath: target.stateFilePath }
  );
}

export function targetStatusJson(
  target: ActivePairTarget,
  phase: IssuePhase,
  nextStep: RunStatusToken,
  records: RunStatusRecords = {}
): string {
  return JSON.stringify({
    slug: targetLabel(activePairTargetRef(target)),
    phase,
    runStatusFilePath: `${target.artifactRoot}/run-status.yaml`,
    statusState: 'present',
    status: { protocol: RUN_STATUS_PROTOCOL, next_step: nextStep, records },
    terminalSentence: 'fixture'
  });
}

export function boundLayoutFixture(request: {
  tabId: string;
  aPane: string;
  bPane: string;
  workspaceId?: string;
  extraPanes?: readonly SnapshotLayoutPane[];
}): PaneLayoutObservation {
  return {
    tabId: request.tabId,
    workspaceId: request.workspaceId ?? 'workspace-1',
    panes: [
      { paneId: request.aPane, rect: { x: 18, y: 1, width: 65, height: 38 } },
      { paneId: request.bPane, rect: { x: 83, y: 1, width: 64, height: 38 } },
      ...(request.extraPanes ?? [])
    ]
  };
}

export function paneListFixture(request: {
  pairFile: { readonly a: BoundPairRecord; readonly b: BoundPairRecord };
  execRoot: string;
  sessions?: Readonly<Record<Slot, string | undefined>>;
  statuses?: Readonly<Record<Slot, AgentStatus>>;
}): readonly PaneListEntry[] {
  return (['a', 'b'] as const).map((slot) => {
    const record = request.pairFile[slot];
    return {
      paneId: record.pane_id,
      tabId: record.tab_id,
      workspaceId: record.workspace_id,
      cwd: request.execRoot,
      runtime: record.runtime,
      sessionId: request.sessions === undefined ? record.session_id : request.sessions[slot],
      status: request.statuses?.[slot] ?? 'idle'
    };
  });
}

export function boundSnapshotFixture(request: {
  pairFile: { readonly a: BoundPairRecord; readonly b: BoundPairRecord };
  execRoot: string;
  label: string;
  layout: PaneLayoutObservation;
  sessions?: Readonly<Record<Slot, string | undefined>>;
  statuses?: Readonly<Record<Slot, AgentStatus>>;
}): SessionSnapshot {
  return {
    id: 'bound-fixture-snapshot',
    agents: (['a', 'b'] as const).map((slot, index) => {
      const record = request.pairFile[slot];
      return {
        agent: record.runtime,
        sessionId: request.sessions?.[slot] ?? record.session_id,
        status: request.statuses?.[slot] ?? 'idle',
        cwd: request.execRoot,
        paneId: record.pane_id,
        tabId: record.tab_id,
        workspaceId: record.workspace_id,
        revision: index + 1,
        stateChangeSeq: index + 1
      };
    }),
    tabs: [{ tabId: request.layout.tabId, workspaceId: request.layout.workspaceId, label: request.label }],
    layouts: [request.layout],
    paneIds: request.layout.panes.map((pane) => pane.paneId),
    protocol: 17,
    version: 'fixture-version'
  };
}

export function claudeTranscriptFixture(
  sessionId: string,
  request: {
    model?: string;
    inputTokens?: number;
    cacheCreationInputTokens?: number;
    cacheReadInputTokens?: number;
    latestTurn?: 'assistant' | 'user';
  } = {}
): string {
  const assistant = JSON.stringify({
    type: 'assistant',
    sessionId,
    message: {
      model: request.model ?? 'claude-opus-4-1',
      usage: {
        input_tokens: request.inputTokens ?? 12_000,
        cache_creation_input_tokens: request.cacheCreationInputTokens ?? 18_000,
        cache_read_input_tokens: request.cacheReadInputTokens ?? 175_000
      }
    }
  });
  return request.latestTurn === 'user'
    ? [assistant, JSON.stringify({ type: 'user', sessionId, message: {} })].join('\n')
    : assistant;
}

#!/usr/bin/env bun

import * as path from 'path';
import type { IssuePhase } from '../lifecycle';
import { queuePairFileOperation, requireBoundPairRecord } from './adoption-evidence';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import { renderPairFile } from './adoption-lock-policy';
import type { AgentStatus, PaneLayoutObservation, PaneListEntry, SessionSnapshot } from './command-boundaries';
import type { HerdrConnector } from './connector-contract';
import type { StagedDeliveryCompletion } from './delivery-contract';
import type { Slot } from './driver-model';
import type { PresentVersionedStatusRead } from './lifecycle-boundary-codec';
import type { VersionedParsedRunStatus } from './lifecycle-boundary-model';
import { mergePairSession } from './pair-adoption';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { normalizeFilesystemPath } from './pair-discovery';
import { parsePairFile } from './pair-file-codec';
import type { AdoptedPair, PairFile } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import { baseArtifactSources, completeArtifactSources, statusFixture, targetFixture } from './self-test-fixtures';
import { assert, assertRejects } from './test-harness';

export function piTranscriptFixture(
  sessionId: string,
  request: { model?: string; totalTokens?: number; latestTurn?: 'assistant' | 'user' } = {}
): string {
  const assistant = JSON.stringify({
    type: 'message',
    message: {
      role: 'assistant',
      model: request.model ?? 'gpt-5.6-sol',
      usage: { totalTokens: request.totalTokens ?? 199_000 }
    }
  });
  return request.latestTurn === 'user'
    ? [
        JSON.stringify({ type: 'session', id: sessionId }),
        JSON.stringify({ type: 'message', message: { role: 'user' } })
      ].join('\n')
    : [JSON.stringify({ type: 'session', id: sessionId }), assistant].join('\n');
}

export function completeArtifactByPath(filePath: string): string {
  const sources = completeArtifactSources();
  if (filePath.endsWith(path.join('planning', 'a.md'))) return sources.planningA;
  if (filePath.endsWith(path.join('planning', 'b.md'))) return sources.planningB;
  if (filePath.endsWith(path.join('planning', 'plan.md'))) return sources.planningPlan;
  if (filePath.endsWith(path.join('implementation', 'a.md'))) return sources.implementationA;
  if (filePath.endsWith(path.join('implementation', 'b.md'))) return sources.implementationB;
  if (filePath.endsWith(path.join('implementation', 'plan.md'))) return sources.implementationPlan;
  return '# fixture\n';
}

export function baseArtifactByPath(filePath: string): string {
  const sources = baseArtifactSources();
  if (filePath.endsWith(path.join('planning', 'a.md'))) return sources.planningA;
  if (filePath.endsWith(path.join('planning', 'b.md'))) return sources.planningB;
  if (filePath.endsWith(path.join('planning', 'plan.md'))) return sources.planningPlan;
  if (filePath.endsWith(path.join('implementation', 'a.md'))) return sources.implementationA;
  if (filePath.endsWith(path.join('implementation', 'b.md'))) return sources.implementationB;
  if (filePath.endsWith(path.join('implementation', 'plan.md'))) return sources.implementationPlan;
  return '# fixture\n';
}

export const HISTORICAL_PAIR_57A5AAA94F5F4ABBC608511A8E89798E83756516 = `a:
  runtime: "claude"
  tab_id: "wC:t1H"
  workspace_id: "wC"
  pane_id: "wC:p35"
  session_id: "899ae5d7-f130-474f-a768-1194bf34be97"
  model: "claude-fable-5"
  role: "strategist"
b:
  runtime: "pi"
  tab_id: "wC:t1H"
  workspace_id: "wC"
  pane_id: "wC:p36"
  session_id: "019fb7af-6961-7efc-b8dc-e9c1cb94bf08"
  model: "gpt-5.6-sol"
  role: "implementer"
`;

export function historicalBootstrapAdoptedPair(pairFile: PairFile): AdoptedPair {
  const slots = Object.fromEntries(
    (['a', 'b'] as const).map((slot) => {
      const record = requireBoundPairRecord(pairFile[slot], slot, 'historical pair fixture');
      return [
        slot,
        {
          slot,
          runtime: record.runtime,
          sessionId: record.session_id,
          status: 'idle' as const,
          paneId: record.pane_id,
          tabId: record.tab_id,
          workspaceId: record.workspace_id,
          cwd: normalizeFilesystemPath('D:\\repo'),
          rect: slot === 'a' ? { x: 18, y: 1, width: 65, height: 38 } : { x: 83, y: 1, width: 64, height: 38 }
        }
      ];
    })
  ) as Readonly<Record<Slot, PairPane>>;
  const pair: DiscoveredPair = {
    tabId: slots.a.tabId,
    workspaceId: slots.a.workspaceId,
    label: 'historical-bootstrap',
    repoRoot: normalizeFilesystemPath('D:\\repo'),
    protocol: 0,
    version: 'pair.yaml',
    slots
  };
  return {
    ...adoptedPairFixture(pair, 'I-ready', statusFixture('implementation.execute')),
    pairPath: 'D:\\repo\\issues\\open\\historical-bootstrap\\pair.yaml'
  };
}

export async function runPairFileQueueSelfTest(): Promise<void> {
  const operational = createOperationalState();
  const events: string[] = [];
  let releaseFirst: (() => void) | undefined;
  const barrier = new Promise<void>((resolve) => {
    releaseFirst = resolve;
  });
  const first = queuePairFileOperation('pair.yaml', operational, async (): Promise<void> => {
    events.push('first-start');
    await barrier;
    events.push('first-reject');
    throw new Error('queued refusal');
  });
  const second = queuePairFileOperation('pair.yaml', operational, (): Promise<string> =>
    Promise.resolve().then(() => {
      events.push('second');
      return 'complete';
    })
  );
  await Promise.resolve();
  assert(events.join('|') === 'first-start', `expected strict queue order before release, got ${events.join('|')}`);
  releaseFirst?.();
  await assertRejects(async (): Promise<void> => {
    await first;
  }, 'queued refusal');
  assert(
    (await second) === 'complete' && events.join('|') === 'first-start|first-reject|second',
    `expected rejected queue work not to poison its successor, got ${events.join('|')}`
  );
  await operational.pairFileWrites.get('pair.yaml');
}

export async function runMergePairSessionSelfTest(): Promise<void> {
  const base: Required<PairFile> = {
    a: {
      runtime: 'claude',
      tab_id: 'tab-1',
      workspace_id: 'workspace-1',
      pane_id: 'pane-a',
      session_id: 'session-a1',
      model: 'claude-base',
      role: 'strategist'
    },
    b: {
      runtime: 'pi',
      tab_id: 'tab-1',
      workspace_id: 'workspace-1',
      pane_id: 'pane-b',
      session_id: 'session-b1',
      model: 'pi-base',
      role: 'implementer'
    }
  };
  const concurrent: Required<PairFile> = {
    a: { ...base.a, released: true },
    b: { ...base.b, session_id: 'session-b2', model: 'pi-concurrent', released: true }
  };
  let raw = renderPairFile(concurrent);
  const merged = await mergePairSession({
    effects: {
      fileExists: (): Promise<boolean> => Promise.resolve().then(() => true),
      readText: (): Promise<string> => Promise.resolve().then(() => raw),
      writeTextAtomic: (_filePath: string, content: string): Promise<void> =>
        Promise.resolve().then(() => {
          raw = content;
        })
    },
    operational: createOperationalState(),
    pairFile: base,
    pairPath: 'pair.yaml',
    sessionId: 'session-a2',
    slot: 'a'
  });
  assert(
    'session_id' in merged.a && merged.a.session_id === 'session-a2' && merged.a.released === true,
    'expected merged checkpoint session adoption to preserve concurrent cleared-slot release'
  );
  assert(
    'session_id' in merged.b &&
      merged.b.session_id === 'session-b2' &&
      'model' in merged.b &&
      merged.b.model === 'pi-concurrent' &&
      merged.b.released === true,
    'expected merged checkpoint session adoption to preserve concurrent peer changes'
  );
  assert(
    JSON.stringify(parsePairFile(raw)) === JSON.stringify(merged),
    'expected checkpoint session merge fixture to persist the merged pair file'
  );
}

export function pairBindConnectorStub(overrides: Partial<HerdrConnector>): HerdrConnector {
  return {
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected snapshot');
      }),
    listPanes: (): Promise<readonly PaneListEntry[]> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected pane list');
      }),
    layout: (): Promise<PaneLayoutObservation> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected layout');
      }),
    readPane: (): Promise<string> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected pane read');
      }),
    sendText: (): Promise<void> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected send');
      }),
    sendKeys: (): Promise<void> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected keys');
      }),
    waitForSettled: (): Promise<AgentStatus> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected wait');
      }),
    submitPrompt: (): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected submit');
      }),
    completeStagedDelivery: (): Promise<StagedDeliveryCompletion> => Promise.resolve({ kind: 'no-claim' }),
    observeStart: (): Promise<StartObservation> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected observe start');
      }),
    observeEnd: (): Promise<EndObservation> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected observe end');
      }),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined),
    ...overrides
  };
}

export function lifecycleStatusReadFixture(
  phase: IssuePhase,
  status: VersionedParsedRunStatus,
  runStatusFilePath = 'issues/open/series/run-status.yaml'
): PresentVersionedStatusRead {
  return {
    slug: 'sample',
    phase,
    runStatusFilePath,
    statusState: 'present',
    status,
    terminalSentence: 'fixture'
  };
}

export function adoptedPairFixture(
  pair: DiscoveredPair,
  phase: IssuePhase,
  status: VersionedParsedRunStatus
): AdoptedPair {
  return {
    pair,
    target: targetFixture(phase),
    status: lifecycleStatusReadFixture(phase, status),
    pairPath: path.join('D:\\repo', 'issues', 'open', 'series', 'pair.yaml'),
    released: false,
    identitySource: 'snapshot'
  };
}

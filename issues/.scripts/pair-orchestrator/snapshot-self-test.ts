#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { RUN_STATUS_PROTOCOL } from '../lifecycle';
import { type MergeQueueSummary } from '../merge-drain';
import type { ReleaseLaunch } from './adoption-lock-policy';
import type { CommandRequest, RefusalClass } from './command-boundaries';
import { CommandExecutionError, OrchestratorRefusalError, asArray, asObject, required } from './command-boundaries';
import type { HostEffects, OperationalState } from './connector-contract';
import type { CommandResult } from './diagnostics-rendering';
import { diagnosticsRunDirectory, refuseNonCurrentStatus } from './diagnostics-rendering';
import type { DiagnosticsRun, JsonObject, RuntimeKind } from './driver-model';
import { isNonCurrentStatusRead } from './lifecycle-boundary-codec';
import type { NonCurrentRunStatusRead, TargetRef } from './lifecycle-boundary-model';
import { acceptClearedSlotSession, assertPairIdentity } from './lifecycle-boundary-model';
import type { DiscoveredPair } from './pair-discovery';
import { discoverPairOutcomes, discoverPairs, parseSnapshotEnvelope } from './pair-discovery';
import { candidateControlRoots, createOperationalState } from './reconciliation-scheduler';
import {
  cloneFixture,
  fixtureSnapshotRecord,
  snapshotFixture,
  templateConfig,
  transcriptFixtures
} from './self-test-fixtures';
import { readTargetStatus } from './session-lock';
import { assert, assertRefusal } from './test-harness';
import type { TranscriptSource } from './transcript-policy';
import { captureWatchSourceSnapshot } from './watch-sources';

export function runSnapshotSelfTests(covered: Set<RefusalClass>): DiscoveredPair {
  const { parsed, pair } = runSnapshotDiscoverySelfTests();
  runSnapshotRefusalSelfTests(covered, parsed);
  runPairIdentitySelfTests(covered, pair);
  runSiblingIsolationSelfTest(pair);
  runWorkspaceIsolationSelfTest();
  runControlRootWorkspaceIsolationSelfTest();
  runClearedSessionSelfTest(pair);
  return pair;
}

function runSnapshotDiscoverySelfTests(): {
  parsed: ReturnType<typeof parseSnapshotEnvelope>;
  pair: DiscoveredPair;
} {
  const parsed = parseSnapshotEnvelope(JSON.stringify(snapshotFixture()));
  const pair = discoverPairs(parsed, 'D:\\repo', 'workspace-1')[0];
  assert(
    [pair.slots.a.paneId === 'pane-a', pair.slots.b.paneId === 'pane-b'].every(Boolean),
    'expected lower x to own slot a'
  );
  const sameRuntimeFixture = cloneFixture();
  const sameRuntimeAgents = asArray(
    required(fixtureSnapshotRecord(sameRuntimeFixture), 'agents', 'snapshot'),
    'snapshot.agents'
  );
  asObject(sameRuntimeAgents[1], 'agent').agent = 'claude';
  const sameRuntimePair = discoverPairs(parseSnapshotEnvelope(JSON.stringify(sameRuntimeFixture)), 'D:\\repo', 'workspace-1')[0];
  assert(
    [sameRuntimePair.slots.a.runtime === 'claude', sameRuntimePair.slots.b.runtime === 'claude'].every(Boolean),
    'expected a same-runtime pair to discover'
  );
  assert(
    [sameRuntimePair.slots.a.paneId === 'pane-a', sameRuntimePair.slots.b.paneId === 'pane-b'].every(Boolean),
    'expected same-runtime discovery to map the leftmost pane to slot a and the rightmost to slot b'
  );
  assert(
    [pair.protocol === 17, pair.version.startsWith('0.7.5')].every(Boolean),
    'expected protocol/version diagnostics'
  );
  assert(
    [
      parsed.agents[0]?.revision === 41,
      parsed.agents[0]?.stateChangeSeq === 51,
      parsed.agents[1]?.revision === 42,
      parsed.agents[1]?.stateChangeSeq === 52
    ].every(Boolean),
    'expected snapshot agents to retain revision and state_change_seq'
  );
  return { parsed, pair };
}

function runSnapshotRefusalSelfTests(
  covered: Set<RefusalClass>,
  parsed: ReturnType<typeof parseSnapshotEnvelope>
): void {
  const assertMutation = (reason: RefusalClass, mutate: (snapshot: JsonObject) => void): void => {
    const fixture = cloneFixture();
    mutate(fixtureSnapshotRecord(fixture));
    assertRefusal(() => discoverPairs(parseSnapshotEnvelope(JSON.stringify(fixture)), 'D:\\repo', 'workspace-1'), reason);
    covered.add(reason);
  };
  assertRefusal(() => parseSnapshotEnvelope('{}'), 'snapshot-envelope');
  covered.add('snapshot-envelope');
  const missingSession = cloneFixture();
  const missingSessionAgents = asArray(
    required(fixtureSnapshotRecord(missingSession), 'agents', 'snapshot'),
    'snapshot.agents'
  );
  delete asObject(missingSessionAgents[0], 'agent').agent_session;
  const droppedSessionSnapshot = parseSnapshotEnvelope(JSON.stringify(missingSession));
  assert(
    droppedSessionSnapshot.agents.length === parsed.agents.length - 1,
    'expected a session-less agent to be dropped from the snapshot'
  );
  assertRefusal(() => discoverPairs(droppedSessionSnapshot, 'D:\\repo', 'workspace-1'), 'pair-count');
  assertMutation('missing-layout-entry', (snapshot) => {
    snapshot.layouts = [];
  });
  assertMutation('extra-pane', (snapshot) => {
    const layouts = asArray(required(snapshot, 'layouts', 'snapshot'), 'layouts');
    const layout = asObject(layouts[0], 'layout');
    asArray(required(layout, 'panes', 'layout'), 'panes').push({
      pane_id: 'pane-c',
      rect: { x: 147, y: 1, width: 20, height: 38 }
    });
  });
  assertMutation('pair-count', (snapshot) => {
    asArray(required(snapshot, 'agents', 'snapshot'), 'agents').pop();
  });
  assertMutation('unknown-runtime', (snapshot) => {
    const agents = asArray(required(snapshot, 'agents', 'snapshot'), 'agents');
    asObject(agents[1], 'agent').agent = 'unknown-agent';
  });
  assertMutation('mixed-repo', (snapshot) => {
    const agents = asArray(required(snapshot, 'agents', 'snapshot'), 'agents');
    asObject(agents[1], 'agent').cwd = 'D:\\other-repo';
  });
  assertMutation('workspace-mismatch', (snapshot) => {
    const agents = asArray(required(snapshot, 'agents', 'snapshot'), 'agents');
    asObject(agents[1], 'agent').workspace_id = 'workspace-2';
  });
  assertMutation('stacked-layout', (snapshot) => {
    const layouts = asArray(required(snapshot, 'layouts', 'snapshot'), 'layouts');
    const panes = asArray(required(asObject(layouts[0], 'layout'), 'panes', 'layout'), 'panes');
    asObject(required(asObject(panes[1], 'pane'), 'rect', 'pane'), 'rect').y = 39;
  });
  assertMutation('ambiguous-geometry', (snapshot) => {
    const layouts = asArray(required(snapshot, 'layouts', 'snapshot'), 'layouts');
    const panes = asArray(required(asObject(layouts[0], 'layout'), 'panes', 'layout'), 'panes');
    asObject(required(asObject(panes[1], 'pane'), 'rect', 'pane'), 'rect').x = 18;
  });
  assertMutation('invalid-tab-label', (snapshot) => {
    const tabs = asArray(required(snapshot, 'tabs', 'snapshot'), 'tabs');
    asObject(tabs[0], 'tab').label = ' sample ';
  });
}

function runPairIdentitySelfTests(covered: Set<RefusalClass>, pair: DiscoveredPair): void {
  const swapped = cloneFixture();
  const layouts = asArray(required(fixtureSnapshotRecord(swapped), 'layouts', 'snapshot'), 'layouts');
  const panes = asArray(required(asObject(layouts[0], 'layout'), 'panes', 'layout'), 'panes');
  asObject(required(asObject(panes[0], 'pane'), 'rect', 'pane'), 'rect').x = 83;
  asObject(required(asObject(panes[1], 'pane'), 'rect', 'pane'), 'rect').x = 18;
  assertRefusal(
    () => assertPairIdentity(pair, parseSnapshotEnvelope(JSON.stringify(swapped))),
    'pair-identity-changed'
  );
  const moved = cloneFixture();
  const movedLayouts = asArray(required(fixtureSnapshotRecord(moved), 'layouts', 'snapshot'), 'layouts');
  const movedPanes = asArray(required(asObject(movedLayouts[0], 'layout'), 'panes', 'layout'), 'panes');
  asObject(required(asObject(movedPanes[0], 'pane'), 'rect', 'pane'), 'rect').x = 19;
  asObject(required(asObject(movedPanes[1], 'pane'), 'rect', 'pane'), 'rect').x = 84;
  assertRefusal(() => assertPairIdentity(pair, parseSnapshotEnvelope(JSON.stringify(moved))), 'pair-identity-changed');
  covered.add('pair-identity-changed');
}

function runSiblingIsolationSelfTest(pair: DiscoveredPair): void {
  const sickSibling = cloneFixture();
  const sickSnapshot = fixtureSnapshotRecord(sickSibling);
  asArray(required(sickSnapshot, 'agents', 'snapshot'), 'agents').push({
    agent: 'claude',
    agent_session: { value: 'lone-session' },
    agent_status: 'idle',
    cwd: 'D:\\repo',
    pane_id: 'pane-c',
    tab_id: 'tab-2',
    workspace_id: 'workspace-1',
    revision: 43,
    state_change_seq: 53
  });
  asArray(required(sickSnapshot, 'tabs', 'snapshot'), 'tabs').push({
    tab_id: 'tab-2',
    workspace_id: 'workspace-1',
    label: 'lone'
  });
  const outcomes = discoverPairOutcomes(parseSnapshotEnvelope(JSON.stringify(sickSibling)), 'D:\\repo', 'workspace-1');
  assert(outcomes.length === 2, 'expected one discovery outcome per candidate tab');
  assert(
    outcomes.some((outcome) => outcome.kind === 'pair' && outcome.pair.tabId === 'tab-1'),
    'expected healthy pair despite sick sibling tab'
  );
  assert(
    outcomes.some(
      (outcome) => outcome.kind === 'refusal' && outcome.error.reason === 'pair-count' && outcome.label === 'lone'
    ),
    'expected sick tab contained as a refusal outcome'
  );
  assert(
    assertPairIdentity(pair, parseSnapshotEnvelope(JSON.stringify(sickSibling))).tabId === 'tab-1',
    'expected identity check to ignore sibling tab refusals'
  );
}

// Discovery is confined to one workspace: valid pairs in workspaces A and B under the same repo
// root never leak into each other's outcomes.
function runWorkspaceIsolationSelfTest(): void {
  const twoWorkspaces = cloneFixture();
  const snapshot = fixtureSnapshotRecord(twoWorkspaces);
  asArray(required(snapshot, 'agents', 'snapshot'), 'agents').push(
    {
      agent: 'claude',
      agent_session: { value: 'claude-session-b' },
      agent_status: 'idle',
      cwd: 'D:\\repo',
      pane_id: 'pane-c',
      tab_id: 'tab-b',
      workspace_id: 'workspace-2',
      revision: 61,
      state_change_seq: 71
    },
    {
      agent: 'pi',
      agent_session: { value: 'pi-session-b' },
      agent_status: 'idle',
      cwd: 'D:\\repo',
      pane_id: 'pane-d',
      tab_id: 'tab-b',
      workspace_id: 'workspace-2',
      revision: 62,
      state_change_seq: 72
    }
  );
  asArray(required(snapshot, 'tabs', 'snapshot'), 'tabs').push({
    tab_id: 'tab-b',
    workspace_id: 'workspace-2',
    label: 'sample-b'
  });
  asArray(required(snapshot, 'layouts', 'snapshot'), 'layouts').push({
    tab_id: 'tab-b',
    workspace_id: 'workspace-2',
    panes: [
      { pane_id: 'pane-c', rect: { x: 18, y: 1, width: 65, height: 38 } },
      { pane_id: 'pane-d', rect: { x: 83, y: 1, width: 64, height: 38 } }
    ]
  });
  const parsed = parseSnapshotEnvelope(JSON.stringify(twoWorkspaces));
  const outcomesA = discoverPairOutcomes(parsed, 'D:\\repo', 'workspace-1');
  const outcomesB = discoverPairOutcomes(parsed, 'D:\\repo', 'workspace-2');
  assert(
    outcomesA.length === 1 && outcomesA[0].kind === 'pair' && outcomesA[0].pair.tabId === 'tab-1',
    "expected workspace-1 discovery to return only workspace-1's pair"
  );
  assert(
    outcomesB.length === 1 && outcomesB[0].kind === 'pair' && outcomesB[0].pair.workspaceId === 'workspace-2',
    "expected workspace-2 discovery to return only workspace-2's pair"
  );
}

// The wake host derives candidate control roots from agent cwds: agents in a foreign
// workspace contribute no candidate roots to this driver's sweep.
function runControlRootWorkspaceIsolationSelfTest(): void {
  const twoWorkspaces = cloneFixture();
  asArray(required(fixtureSnapshotRecord(twoWorkspaces), 'agents', 'snapshot'), 'agents').push({
    agent: 'claude',
    agent_session: { value: 'foreign-session' },
    agent_status: 'idle',
    cwd: 'D:\\foreign-root',
    pane_id: 'pane-f',
    tab_id: 'tab-f',
    workspace_id: 'workspace-2',
    revision: 63,
    state_change_seq: 73
  });
  const parsed = parseSnapshotEnvelope(JSON.stringify(twoWorkspaces));
  const rootsA = candidateControlRoots(parsed, 'D:\\repo', 'workspace-1');
  assert(
    rootsA.length === 1 && rootsA[0] === path.resolve('D:\\repo'),
    "expected workspace-1's control-root sweep to exclude the foreign workspace's agent cwd"
  );
  const rootsB = candidateControlRoots(parsed, 'D:\\repo', 'workspace-2');
  assert(
    rootsB.some((root) => root === path.resolve('D:\\foreign-root')),
    "expected workspace-2's control-root sweep to retain its own agent cwd"
  );
}

function runClearedSessionSelfTest(pair: DiscoveredPair): void {
  const clearedSession = cloneFixture();
  const clearedAgents = asArray(required(fixtureSnapshotRecord(clearedSession), 'agents', 'snapshot'), 'agents');
  asObject(required(asObject(clearedAgents[0], 'agent'), 'agent_session', 'agent'), 'agent_session').value =
    'claude-session-2';
  const clearedSnapshot = parseSnapshotEnvelope(JSON.stringify(clearedSession));
  assertRefusal(() => assertPairIdentity(pair, clearedSnapshot), 'pair-identity-changed');
  const accepted = acceptClearedSlotSession(pair, 'a', clearedSnapshot);
  assert(
    accepted.slots.a.sessionId === 'claude-session-2' && accepted.slots.b.sessionId === pair.slots.b.sessionId,
    'expected cleared-slot adoption to update only the cleared slot session'
  );
  assert(
    assertPairIdentity(accepted, clearedSnapshot).tabId === pair.tabId,
    'expected identity to pass after cleared-slot session adoption'
  );
  // Regression: a pi registry session change is not identity evidence (pi session identity is
  // transcript-owned): the identity check passes and the adopted pi session survives the refresh
  // instead of being replaced by the registry claim.
  const rotatedPi = cloneFixture();
  const rotatedPiAgents = asArray(required(fixtureSnapshotRecord(rotatedPi), 'agents', 'snapshot'), 'agents');
  asObject(required(asObject(rotatedPiAgents[1], 'agent'), 'agent_session', 'agent'), 'agent_session').value =
    'pi-registry-rotated';
  const rotatedPiSnapshot = parseSnapshotEnvelope(JSON.stringify(rotatedPi));
  const refreshed = assertPairIdentity(pair, rotatedPiSnapshot);
  assert(
    refreshed.slots.b.sessionId === pair.slots.b.sessionId,
    'expected the adopted transcript-owned pi session to survive a rotated registry claim'
  );
}

export async function malformedStatusBoundary(
  target: TargetRef,
  diagnostic: { field: string; message: string; observed?: string }
): Promise<NonCurrentRunStatusRead> {
  const boundary = await readTargetStatus('D:\\repo', target, {
    execute: (request): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        throw new CommandExecutionError(
          request,
          'nonzero-exit',
          1,
          JSON.stringify({
            slug: 'sample',
            phase: 'C-ready',
            runStatusFilePath: 'issues/open/sample/run-status.yaml',
            verdict: 'malformed',
            drivable: false,
            remedy: { action: 'halt-and-escalate' },
            diagnostic: {
              runStatusFilePath: 'issues/open/sample/run-status.yaml',
              stateFilePath: 'issues/open/sample/state.yaml',
              phase: 'C-ready',
              ...diagnostic
            }
          }),
          '',
          'Command failed'
        );
      })
  });
  assert(
    boundary.kind === 'present' && isNonCurrentStatusRead(boundary.value) && boundary.value.verdict === 'malformed',
    'expected a structured malformed status-read boundary'
  );
  return boundary.value;
}

export function refusalForMalformedStatus(
  statusRead: NonCurrentRunStatusRead,
  target: TargetRef
): OrchestratorRefusalError {
  try {
    refuseNonCurrentStatus(statusRead, target);
  } catch (error) {
    if (error instanceof OrchestratorRefusalError) return error;
    throw error;
  }
}

export interface MalformedBenchNotificationAssertion {
  statusRead: NonCurrentRunStatusRead;
  expectedKey: string;
  distinctStatusRead: NonCurrentRunStatusRead;
  distinctExpectedKey: string;
  visibleIdentity: { target: TargetRef; blockId: string; diagnostic: string };
  distinctDiagnostic: string;
}

export interface RunIterationHarness {
  config: IssuesOrchestrator;
  effects: HostEffects;
  operational: OperationalState;
}

function iterationPhaseResult(second: boolean, completed: boolean): CommandResult {
  return {
    exitStatus: 0,
    stdout: JSON.stringify(
      second
        ? {
            target: 'issue',
            slug: 'second',
            phase: completed ? 'C-ready' : 'I-ready',
            stateFilePath: 'issues/open/second/state.yaml'
          }
        : {
            target: 'series',
            series: 'series',
            leaf: 'sample',
            phase: 'I-ready',
            stateFilePath: 'issues/open/series/state.yaml'
          }
    ),
    stderr: ''
  };
}

function iterationStatusResult(second: boolean, completed: boolean): CommandResult {
  return {
    exitStatus: 0,
    stdout: JSON.stringify({
      slug: second ? 'second' : 'sample',
      phase: second && completed ? 'C-ready' : 'I-ready',
      runStatusFilePath: second
        ? 'issues/open/second/run-status.yaml'
        : 'issues/open/series/01-sample/01p-sample/run-status.yaml',
      statusState: 'present',
      status:
        second && completed
          ? {
              protocol: RUN_STATUS_PROTOCOL,
              next_step: 'check.review',
              records: { 'implementation.execute': 'complete' }
            }
          : { protocol: RUN_STATUS_PROTOCOL, next_step: 'implementation.execute', records: {} },
      terminalSentence: 'fixture'
    }),
    stderr: ''
  };
}

export function createRunIterationHarness(
  log: (message: string) => void = (): void => undefined,
  secondCompleted: () => boolean = (): boolean => false
): RunIterationHarness {
  const transcripts = transcriptFixtures();
  const written = new Map<string, string>();
  const implementationPlan =
    '# Implementation Brief\n\n## Implementation Decisions\n\nA substantive executor-authored decision set.\n\n## Ordered Execution Structure\n\n- [ ] pending execution item\n';
  const artifactFor = (filePath: string): string =>
    filePath.endsWith('plan.md')
      ? filePath.includes('implementation')
        ? implementationPlan
        : '# Planning Brief\n\n## Intent\n\nA seeded issue brief.\n'
      : '# Position\n\nSubstantive position.\n\n## Rebuttal Addendum\n\nSubstantive rebuttal.\n';
  const execute = (request: CommandRequest): Promise<CommandResult> =>
    Promise.resolve().then(() => {
      if (request.command === 'git') {
        return request.args.includes('worktree')
          ? { exitStatus: 0, stdout: 'worktree D:\\repo\n', stderr: '' }
          : { exitStatus: 0, stdout: `${'ab'.repeat(20)}\n`, stderr: '' };
      }
      const verb = request.args.find((arg) => arg === 'resolve' || arg === 'status-read' || arg === 'phase');
      if (request.args.includes('pair-targets')) return { exitStatus: 0, stdout: '[]', stderr: '' };
      const second = request.args.includes('second');
      if (verb === 'resolve' || verb === 'phase') return iterationPhaseResult(second, secondCompleted());
      if (verb === 'status-read') return iterationStatusResult(second, secondCompleted());
      throw new Error(`Unexpected command in concurrency fixture: ${request.command} ${request.args.join(' ')}`);
    });
  return createRunIterationHarnessResult({ log, transcripts, written, artifactFor, execute });
}

interface RunIterationHarnessFixture {
  log: (message: string) => void;
  transcripts: ReturnType<typeof transcriptFixtures>;
  written: Map<string, string>;
  artifactFor: (filePath: string) => string;
  execute: (request: CommandRequest) => Promise<CommandResult>;
}

function createRunIterationHarnessResult(fixture: RunIterationHarnessFixture): RunIterationHarness {
  const { log, transcripts, written, artifactFor, execute } = fixture;
  return {
    config: templateConfig(),
    effects: {
      execute,
      spawnRelease: (): Promise<ReleaseLaunch> => Promise.resolve().then(() => ({ pid: 99 })),
      appendText: (filePath: string, content: string): Promise<void> =>
        Promise.resolve().then(() => {
          written.set(filePath, `${written.get(filePath) ?? ''}${content}`);
        }),
      readText: (filePath: string): Promise<string> =>
        Promise.resolve().then(() => {
          if (filePath.endsWith('slot-default')) return filePath.includes('.claude') ? 'a' : 'b';
          const stored = written.get(filePath);
          if (stored !== undefined) return stored;
          if (filePath.endsWith('.md')) return artifactFor(filePath);
          throw new Error(`Unexpected readText in concurrency fixture: ${filePath}`);
        }),
      readWatchSources: captureWatchSourceSnapshot,
      fileExists: (filePath: string): Promise<boolean> =>
        Promise.resolve().then(
          () =>
            filePath.endsWith('SKILL.md') ||
            filePath.endsWith('slot-default') ||
            filePath.endsWith('.md') ||
            written.has(filePath)
        ),
      createTextExclusive: (): Promise<boolean> => Promise.resolve().then(() => true),
      writeTextAtomic: (filePath: string, content: string): Promise<void> =>
        Promise.resolve().then(() => {
          written.set(filePath, content);
        }),
      removeFile: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (runtime: RuntimeKind): Promise<TranscriptSource | undefined> =>
        Promise.resolve().then(() =>
          runtime === 'claude'
            ? { sourcePath: 'claude.jsonl', raw: transcripts.claude }
            : { sourcePath: 'pi.jsonl', raw: transcripts.pi }
        ),
      resolveContextWindow: (): Promise<number> => Promise.resolve().then(() => 1_000_000),
      readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> =>
        Promise.resolve().then(() => templateConfig()),
      discoverMergeQueueSummary: (): Promise<MergeQueueSummary> =>
        Promise.resolve().then(() => ({
          eligibleIdentities: [],
          eligibleCount: 0,
          signature: 'empty'
        })),
      initializeDiagnosticsRun: (execRoot): DiagnosticsRun => ({
        runId: '20260728T120000000Z-0000000001',
        filePath: path.join(diagnosticsRunDirectory(execRoot, 'workspace-1'), '20260728T120000000Z-0000000001.jsonl')
      }),
      makeDirectoryExclusive: (): Promise<boolean> => Promise.resolve().then(() => true),
      removeDirectory: (): Promise<void> => Promise.resolve().then(() => undefined),
      processStartedAt: (): Promise<string | undefined> => Promise.resolve().then(() => undefined),
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      now: (): string => '2026-07-28T12:00:00.000Z',
      pid: 1,
      homeDirectory: 'D:\\home',
      temporaryDirectory: 'D:\\temp',
      socketPath: 'fixture.sock',
      workspaceId: 'workspace-1',
      execRoot: 'D:\\repo',
      herdrBinPath: 'herdr-fixture',
      subscribeControls: (): (() => void) => (): void => undefined,
      log,
      warn: (): void => undefined
    },
    operational: createOperationalState()
  };
}

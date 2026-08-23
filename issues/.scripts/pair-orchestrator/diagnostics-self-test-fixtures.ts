#!/usr/bin/env bun

import * as path from 'path';
import type { ActivePairTarget } from '../lifecycle';
import { RUN_STATUS_PROTOCOL } from '../lifecycle';
import { renderPairFile } from './adoption-lock-policy';
import { memoryLockEffects } from './adoption-self-test';
import type { CommandRequest } from './command-boundaries';
import { BoundaryParseError } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import type { CommandResult } from './diagnostics-rendering';
import { parseDiagnosticsRecord } from './diagnostics-rendering';
import type {
  BenchCoverageDiagnosticsRecord,
  PairInvariantBoundary,
  PairInvariantDiagnosticsRecord,
  PassBoundaryBlocker,
  PassBoundaryDiagnosticsRecord
} from './driver-model';
import type { BenchRecord, PairFile } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import { emptyComposerFixture, templateConfig, transcriptFixtures } from './self-test-fixtures';
import { assert, createTestConnector, reconcileRepositoryFixtureOnce } from './test-harness';

function declaredRawFixtures() {
  const target: ActivePairTarget = {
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
  const pairFile: Required<PairFile> = {
    a: {
      runtime: 'claude',
      tab_id: 'tab-1',
      workspace_id: 'workspace-1',
      pane_id: 'pane-a',
      session_id: 'claude-session',
      model: 'claude-opus-4-1',
      role: 'strategist'
    },
    b: {
      runtime: 'pi',
      tab_id: 'tab-1',
      workspace_id: 'workspace-1',
      pane_id: 'pane-b',
      session_id: 'pi-session',
      model: 'gpt-5.6-sol',
      role: 'implementer'
    }
  };
  const malformedTarget: ActivePairTarget = {
    ...target,
    slug: 'malformed',
    stateFilePath: 'issues/open/malformed/state.yaml',
    pairRoot: 'issues/open/malformed',
    pairFilePath: 'issues/open/malformed/pair.yaml',
    artifactRoot: 'issues/open/malformed'
  };
  const files = new Map<string, string>([
    [path.join(target.controlRoot, target.pairFilePath), renderPairFile(pairFile)],
    [path.join(malformedTarget.controlRoot, malformedTarget.pairFilePath), 'a: [malformed\n']
  ]);
  return { files, malformedTarget, target };
}

function declaredRawEffects(
  target: ActivePairTarget,
  malformedTarget: ActivePairTarget,
  files: Map<string, string>,
  commandLog: string[]
): HostEffects {
  const transcripts = transcriptFixtures();
  const execute = (request: CommandRequest): Promise<CommandResult> =>
    Promise.resolve().then(() => {
      commandLog.push(`${request.command} ${request.args.slice(0, 2).join(' ')}`);
      if (request.command === 'git')
        return request.args.includes('worktree')
          ? { exitStatus: 0, stdout: 'worktree D:\\repo\n', stderr: '' }
          : { exitStatus: 0, stdout: `${'ab'.repeat(20)}\n`, stderr: '' };
      if (request.command === 'bun' && request.args.includes('pair-targets'))
        return { exitStatus: 0, stdout: JSON.stringify([target, malformedTarget]), stderr: '' };
      if (request.command === 'bun' && request.args.includes('phase'))
        return {
          exitStatus: 0,
          stdout: JSON.stringify({
            target: 'issue',
            slug: 'sample',
            phase: 'I-ready',
            stateFilePath: target.stateFilePath
          }),
          stderr: ''
        };
      if (request.command === 'bun' && request.args.includes('status-read'))
        return {
          exitStatus: 0,
          stdout: JSON.stringify({
            slug: 'sample',
            phase: 'I-ready',
            runStatusFilePath: 'issues/open/sample/run-status.yaml',
            statusState: 'present',
            status: { protocol: RUN_STATUS_PROTOCOL, next_step: 'implementation.execute', records: {} },
            terminalSentence: 'fixture'
          }),
          stderr: ''
        };
      throw new Error(`unexpected declared raw lifecycle command ${JSON.stringify(request)}`);
    });
  return {
    ...memoryLockEffects('D:\\repo', 1, { directories: new Set(), files, processStartedAt: new Map([[1, 'start']]) }),
    execute,
    readText: (filePath) => Promise.resolve(files.get(filePath) ?? '# Implementation Plan\n\nsubstantive fixture\n'),
    fileExists: () => Promise.resolve(true),
    writeTextAtomic: (filePath, content) =>
      Promise.resolve().then(() => {
        files.set(filePath, content);
      }),
    findTranscript: (runtime) =>
      Promise.resolve(
        runtime === 'claude'
          ? { sourcePath: 'claude.jsonl', raw: transcripts.claude }
          : { sourcePath: 'pi.jsonl', raw: transcripts.pi }
      )
  };
}

interface DeclaredRawState {
  rawCommands: string[];
  sent: boolean;
}

function declaredRawConnector(state: DeclaredRawState): HerdrConnector {
  return createTestConnector({
    snapshot: () => Promise.reject(new Error('declared adopted path must not call api snapshot')),
    listPanes: () =>
      Promise.resolve([
        {
          paneId: 'pane-a',
          tabId: 'tab-1',
          workspaceId: 'workspace-1',
          cwd: 'D:\\repo',
          runtime: 'claude',
          sessionId: 'claude-session',
          status: 'idle'
        },
        {
          paneId: 'pane-b',
          tabId: 'tab-1',
          workspaceId: 'workspace-1',
          cwd: 'D:\\repo',
          runtime: 'pi',
          sessionId: 'pi-session',
          status: 'idle'
        }
      ]),
    layout: () =>
      Promise.resolve({
        tabId: 'tab-1',
        workspaceId: 'workspace-1',
        panes: [
          { paneId: 'pane-a', rect: { x: 18, y: 1, width: 65, height: 38 } },
          { paneId: 'pane-b', rect: { x: 83, y: 1, width: 64, height: 38 } }
        ]
      }),
    readPane: () => Promise.resolve(emptyComposerFixture()),
    sendText: (paneId) =>
      Promise.resolve().then(() => {
        state.rawCommands.push(`send-text:${paneId}`);
        state.sent = true;
      }),
    sendKeys: (paneId, keys) =>
      Promise.resolve().then(() => {
        state.rawCommands.push(`send-keys:${paneId}:${keys}`);
      }),
    notify: () => Promise.resolve()
  });
}

export async function runDeclaredRawTransportSelfTest(): Promise<void> {
  const { files, malformedTarget, target } = declaredRawFixtures();
  const commandLog: string[] = [];
  const effects = declaredRawEffects(target, malformedTarget, files, commandLog);
  const state: DeclaredRawState = { rawCommands: [], sent: false };
  const connector = declaredRawConnector(state);
  const operational = createOperationalState();
  const result = await reconcileRepositoryFixtureOnce({
    config: templateConfig(),
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector,
    effects,
    operational
  });
  assert(
    result === 'stop' && state.sent,
    `expected a malformed target bench alongside healthy declared raw delivery, got ${result}`
  );
  assert(
    operational.benched.has(malformedTarget.pairFilePath),
    'expected a malformed declared record to bench without blocking its healthy sibling'
  );
  assert(
    // Two raw sends: the slot-b-before-implement /clear (in-place for pi) and the prompt.
    state.rawCommands.join('|') === 'send-text:pane-b|send-keys:pane-b:enter|send-text:pane-b|send-keys:pane-b:enter',
    `expected raw pane clear and prompt transport, got ${state.rawCommands.join('|')}`
  );
  assert(
    commandLog.every(
      (entry) => !entry.includes('api snapshot') && !entry.includes('agent prompt') && !entry.includes('agent wait')
    ),
    `expected no adopted registry transport commands, got ${commandLog.join('|')}`
  );
  await reconcileRepositoryFixtureOnce({
    config: templateConfig(),
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector,
    effects,
    operational
  });
  assert(
    state.rawCommands.join('|') === 'send-text:pane-b|send-keys:pane-b:enter|send-text:pane-b|send-keys:pane-b:enter',
    `expected pending evidence hold not to resend, got ${state.rawCommands.join('|')}`
  );
}

export const COMMAND_DIAGNOSTICS_KEYS: readonly string[] = [
  'reference',
  'timestamp',
  'narrationKind',
  'pair',
  'slot',
  'action',
  'argv',
  'cwd',
  'timeoutMs',
  'failureClass',
  'exitStatus',
  'stdout',
  'stderr'
];

export const PAIR_INVARIANT_DIAGNOSTICS_KEYS: readonly string[] = [
  'reference',
  'kind',
  'timestamp',
  'narrationKind',
  'pair',
  'tabId',
  'target',
  'boundary',
  'errorName',
  'errorMessage',
  'errorStack'
];

export const BENCH_COVERAGE_DIAGNOSTICS_KEYS: readonly string[] = [
  'reference',
  'kind',
  'timestamp',
  'pair',
  'tabId',
  'target',
  'benchStateKeyFingerprint',
  'resumePolicy'
];

export const PASS_BOUNDARY_DIAGNOSTICS_KEYS: readonly string[] = [
  'reference',
  'kind',
  'timestamp',
  'host',
  'outcome',
  'counts',
  'blocker'
];

export function passBoundaryRecordFixture(
  host: PassBoundaryDiagnosticsRecord['host'],
  blocker?: PassBoundaryBlocker
): PassBoundaryDiagnosticsRecord {
  return {
    reference: host === 'wake' ? 'd10' : 'd11',
    kind: 'pass-boundary',
    timestamp: host === 'wake' ? '2026-07-30T00:00:08.000Z' : '2026-07-30T00:00:09.000Z',
    host,
    outcome: host === 'wake' ? 'contended' : 'quiet',
    counts: {
      targetsEvaluated: host === 'wake' ? 3 : 2,
      actionsAuthorized: host === 'wake' ? 1 : 4,
      dispatchesMade: host === 'wake' ? 0 : 2,
      suppressions: host === 'wake' ? 1 : 2
    },
    ...(blocker === undefined ? {} : { blocker })
  };
}

export function pairInvariantErrorFixture(message: string): Error {
  const error = new TypeError(message);
  error.stack = `TypeError: ${message}\n    at pair-invariant-fixture`;
  return error;
}

export function parsePairInvariantRecord(raw: string, source: string): PairInvariantDiagnosticsRecord {
  const record = parseDiagnosticsRecord(raw, source);
  assert(
    'kind' in record && record.kind === 'pair-invariant',
    `expected pair-invariant diagnostics record, got ${JSON.stringify(record)}`
  );
  return record;
}

export function parseBenchCoverageRecord(raw: string, source: string): BenchCoverageDiagnosticsRecord {
  const record = parseDiagnosticsRecord(raw, source);
  assert(
    'kind' in record && (record.kind === 'bench' || record.kind === 'resume'),
    `expected bench coverage diagnostics record, got ${JSON.stringify(record)}`
  );
  return record;
}

export function assertDiagnosticsRecordRejected(raw: string, expected: string): void {
  let actual = '';
  try {
    parseDiagnosticsRecord(raw, 'diagnostics rejection fixture');
  } catch (error) {
    assert(
      error instanceof BoundaryParseError,
      `expected BoundaryParseError, got ${error instanceof Error ? error.name : typeof error}`
    );
    actual = error.message;
  }
  assert(
    actual.includes(expected),
    `expected diagnostics rejection containing ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
  );
}

export function assertPairInvariantDiagnostics(
  record: PairInvariantDiagnosticsRecord,
  request: {
    boundary: PairInvariantBoundary;
    message: string;
    tabId: string;
    target: string;
  }
): void {
  assert(record.reference === 'd1', `expected invariant diagnostics d1, got ${record.reference}`);
  assert(
    record.kind === 'pair-invariant' && record.narrationKind === 'bench',
    `expected invariant bench diagnostics, got ${JSON.stringify(record)}`
  );
  assert(
    record.boundary === request.boundary,
    `expected invariant boundary ${request.boundary}, got ${record.boundary}`
  );
  assert(
    record.tabId === request.tabId && record.target === request.target,
    `expected invariant target ${request.tabId}/${request.target}, got ${record.tabId}/${record.target}`
  );
  assert(
    record.errorName === 'TypeError' && record.errorMessage === request.message,
    `expected original error name/message, got ${record.errorName}/${record.errorMessage}`
  );
  assert(
    record.errorStack !== null &&
      record.errorStack.includes(request.message) &&
      record.errorStack.includes('pair-invariant-fixture'),
    `expected original stack diagnostics, got ${record.errorStack}`
  );
}

export function invariantBenchEntries(operational: OperationalState): readonly (readonly [string, BenchRecord])[] {
  return [...operational.benched.entries()].filter((entry) => entry[1].key.includes('|pair-invariant|'));
}

export function assertSinglePairInvariantBench(
  operational: OperationalState,
  request: {
    tabId: string;
    boundary: PairInvariantBoundary;
    message: string;
  }
): BenchRecord {
  const entries = invariantBenchEntries(operational);
  assert(entries.length === 1, `expected exactly one pair-invariant bench, got ${JSON.stringify(entries)}`);
  const [tabId, record] = entries[0];
  assert(tabId === request.tabId, `expected invariant bench for ${request.tabId}, got ${tabId}`);
  assert(
    record.kind === 'error' && !record.retryable && record.retries === 0,
    `expected non-retryable invariant bench, got ${JSON.stringify(record)}`
  );
  assert(
    record.key.includes(`|pair-invariant|${request.boundary}|TypeError|${request.message}`),
    `expected invariant bench key to carry boundary and original message, got ${record.key}`
  );
  return record;
}

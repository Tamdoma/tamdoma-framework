import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { RUN_STATUS_PROTOCOL } from '../lifecycle';
import type { MergeQueueSummary } from '../merge-drain';
import type { ReleaseLaunch } from './adoption-lock-policy';
import type { CommandRequest } from './command-boundaries';
import type { HostEffects, OperationalState } from './connector-contract';
import type { CommandResult } from './diagnostics-rendering';
import { diagnosticsRunDirectory } from './diagnostics-rendering';
import type { DiagnosticsRun, RuntimeKind } from './driver-model';
import type { TargetRef } from './lifecycle-boundary-model';
import { createOperationalState } from './reconciliation-scheduler';
import { healthyMergerFixture, templateConfig, transcriptFixtures } from './self-test-fixtures';
import type { TranscriptSource } from './transcript-policy';
import { captureWatchSourceSnapshot } from './watch-sources';
import { createManualTriggerSource } from './supervision-trigger-source';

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
): RunIterationHarness & { written: ReadonlyMap<string, string> } {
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
      const verb = request.args.find((arg) => ['resolve', 'resolve-bootstrap', 'status-read', 'phase'].includes(arg));
      if (request.args.includes('pair-targets')) return { exitStatus: 0, stdout: '[]', stderr: '' };
      const second = request.args.includes('second');
      if (verb === 'resolve-bootstrap') {
        const result = iterationPhaseResult(second, secondCompleted());
        return {
          ...result,
          stdout: JSON.stringify({ kind: 'lifecycle', ref: JSON.parse(result.stdout) as TargetRef })
        };
      }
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

function fixtureFileEffects(
  written: Map<string, string>,
  artifactFor: (filePath: string) => string
): Pick<
  RunIterationHarness['effects'],
  'appendText' | 'readText' | 'fileExists' | 'createTextExclusive' | 'writeTextAtomic' | 'removeFile'
> {
  return {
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
    removeFile: (): Promise<void> => Promise.resolve().then(() => undefined)
  };
}

function createRunIterationHarnessResult(
  fixture: RunIterationHarnessFixture
): RunIterationHarness & { written: ReadonlyMap<string, string> } {
  const { log, transcripts, written, artifactFor, execute } = fixture;
  return {
    config: templateConfig(),
    written,
    effects: {
      execute,
      spawnRelease: (): Promise<ReleaseLaunch> => Promise.resolve().then(() => ({ pid: 99 })),
      listDirectory: (): Promise<readonly string[]> => Promise.resolve([]),
      readWatchSources: captureWatchSourceSnapshot,
      readUncommittedSourcePaths: (): Promise<readonly string[]> => Promise.resolve([]),
      ...fixtureFileEffects(written, artifactFor),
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
          signature: 'empty',
          heldExclusions: []
        })),
      reconcileDedicatedMergerOwnership: () => Promise.resolve(healthyMergerFixture()),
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
      paneId: 'pane-driver',
      execRoot: 'D:\\repo',
      herdrBinPath: 'herdr-fixture',
      subscribeControls: (): (() => void) => (): void => undefined,
      openTriggerSource: (): ReturnType<typeof createManualTriggerSource> => createManualTriggerSource(),
      log,
      warn: (): void => undefined
    },
    operational: createOperationalState()
  };
}

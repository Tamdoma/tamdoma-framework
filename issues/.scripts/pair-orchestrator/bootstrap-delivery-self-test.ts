#!/usr/bin/env bun

import { RUN_STATUS_PROTOCOL } from '../lifecycle';
import { requireBoundPairRecord } from './adoption-evidence';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import { runBootstrapDelivery } from './bootstrap-delivery';
import type { HostEffects } from './connector-contract';
import type { CommandResult } from './diagnostics-rendering';
import type { DiagnosticsRun } from './driver-model';
import {
  HISTORICAL_PAIR_57A5AAA94F5F4ABBC608511A8E89798E83756516,
  historicalBootstrapAdoptedPair
} from './historical-bootstrap-fixtures';
import { parsePairFile } from './pair-file-codec';
import { parseSnapshotEnvelope } from './pair-discovery';
import type { StartedDelivery, SubmittedPrompt } from './postcondition-policy';
import { normalizedPromptHead } from './prompt-templates';
import { runAutomaticAdoption } from './reconciliation-contract';
import { createOperationalState } from './reconciliation-scheduler';
import { createRunIterationHarness } from './run-iteration-self-test-harness';
import { snapshotFixture, templateConfig } from './self-test-fixtures';
import { assert, createTestConnector } from './test-harness';

const CONTROL_HEAD = '1'.repeat(40);
const AUTOMATIC_TARGET = {
  target: 'issue',
  slug: 'sample',
  phase: 'P-draft',
  stateFilePath: 'issues/open/sample/state.yaml'
} as const;
const AUTOMATIC_OPTIONS = {
  execRoot: 'D:\\repo',
  workspaceId: 'workspace-1',
  once: true,
  pauseFilePath: 'pause.flag'
} as const;

function bootstrapEffects(store: MemoryLockStore, dispatches: () => number, transitionAfter: number): HostEffects {
  const base = memoryLockEffects('D:\\repo', 1, store);
  return {
    ...base,
    execute: (request): Promise<CommandResult> =>
      Promise.resolve({
        exitStatus: 0,
        stderr: '',
        stdout:
          request.command === 'git'
            ? request.args.includes('worktree')
              ? 'worktree D:\\repo\n'
              : `${CONTROL_HEAD}\n`
            : JSON.stringify(
                dispatches() >= transitionAfter
                  ? {
                      kind: 'lifecycle',
                      ref: {
                        target: 'issue',
                        slug: 'sample',
                        phase: 'P-draft',
                        stateFilePath: 'issues/open/sample/state.yaml'
                      }
                    }
                  : { kind: 'seed-only', slug: 'sample', seedPath: 'issues/open/sample.md' }
              )
      }),
    findTranscript: () => Promise.resolve(undefined)
  };
}

async function runBootstrapDeliveryCase(
  transitionAfter: number,
  blocked = false
): Promise<{
  dispatches: readonly string[];
  notifications: number;
  operational: ReturnType<typeof createOperationalState>;
  result: Awaited<ReturnType<typeof runBootstrapDelivery>>;
}> {
  const pair = historicalBootstrapAdoptedPair(
    parsePairFile(HISTORICAL_PAIR_57A5AAA94F5F4ABBC608511A8E89798E83756516)
  ).pair;
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[1, 'start']])
  };
  const dispatches: string[] = [];
  let notifications = 0;
  const operational = createOperationalState();
  const connector = createTestConnector({
    waitForSettled: () => Promise.resolve(blocked ? ('blocked' as const) : ('idle' as const)),
    submitPrompt: (pane: typeof pair.slots.a, text: string): Promise<DeliveredPendingStart> => {
      dispatches.push(pane.slot);
      const submission: SubmittedPrompt = {
        pane,
        text,
        promptHead: normalizedPromptHead(text),
        transcriptBaseline: undefined,
        channel: 'raw-pane'
      };
      return Promise.resolve({ kind: 'delivered-pending-start', submission });
    },
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve({
        kind: 'started',
        started: { kind: 'started', submission: pending.submission, startEvidence: { kind: 'pane-working' } }
      }),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve({
        kind: 'ended',
        ended: { started, settledStatus: 'idle', endEvidence: { kind: 'working-settled' } }
      }),
    notify: (): Promise<void> =>
      Promise.resolve().then(() => {
        notifications += 1;
      })
  });
  const effects = bootstrapEffects(store, () => dispatches.length, transitionAfter);
  const config = templateConfig();
  const result = await runBootstrapDelivery({
    provisional: { kind: 'provisional', pair, seedPath: 'issues/open/sample.md' },
    config: { ...config, prompts: { ...config.prompts, seed_import: '{skill} {target_path} slot {slot}' } },
    execRoot: 'D:\\repo',
    connector,
    effects,
    operational
  });
  return { dispatches, notifications, operational, result };
}

function automaticEffects(
  harness: ReturnType<typeof createRunIterationHarness>,
  lifecycle: () => boolean
): HostEffects {
  return {
    ...harness.effects,
    execute: (request): Promise<CommandResult> => {
      if (request.args.includes('resolve-bootstrap'))
        return Promise.resolve({
          exitStatus: 0,
          stderr: '',
          stdout: JSON.stringify(
            lifecycle()
              ? { kind: 'lifecycle', ref: AUTOMATIC_TARGET }
              : { kind: 'seed-only', slug: 'sample', seedPath: 'issues/open/sample.md' }
          )
        });
      if (request.args.includes('resolve') || request.args.includes('phase'))
        return Promise.resolve({ exitStatus: 0, stderr: '', stdout: JSON.stringify(AUTOMATIC_TARGET) });
      if (request.args.includes('status-read'))
        return Promise.resolve({
          exitStatus: 0,
          stderr: '',
          stdout: JSON.stringify({
            slug: 'sample',
            phase: 'P-draft',
            runStatusFilePath: 'issues/open/sample/run-status.yaml',
            statusState: 'present',
            status: { protocol: RUN_STATUS_PROTOCOL, next_step: 'planning.position.a', records: {} },
            terminalSentence: 'fixture'
          })
        });
      return harness.effects.execute(request);
    }
  };
}

function automaticBootstrapConnector(dispatches: string[]): ReturnType<typeof createTestConnector> {
  return createTestConnector({
    waitForSettled: () => Promise.resolve('idle' as const),
    submitPrompt: (pane, text): Promise<DeliveredPendingStart> => {
      dispatches.push(pane.slot);
      return Promise.resolve({
        kind: 'delivered-pending-start',
        submission: {
          pane,
          text,
          promptHead: normalizedPromptHead(text),
          transcriptBaseline: undefined,
          channel: 'raw-pane'
        }
      });
    },
    observeStart: (pending): Promise<StartObservation> =>
      Promise.resolve({
        kind: 'started',
        started: { kind: 'started', submission: pending.submission, startEvidence: { kind: 'pane-working' } }
      }),
    observeEnd: (started): Promise<EndObservation> =>
      Promise.resolve({
        kind: 'ended',
        ended: { started, settledStatus: 'idle', endEvidence: { kind: 'working-settled' } }
      }),
    notify: (): Promise<void> => Promise.resolve()
  });
}

export interface AutomaticBootstrapBenchFixture {
  benchDiagnostics: string;
  resumeDiagnostics: string;
}

function assertAutomaticPairRecord(
  pairEntries: readonly (readonly [string, string])[],
  pair: ReturnType<typeof parseSnapshotEnvelope>['tabs'][number] | undefined,
  operational: ReturnType<typeof createOperationalState>
): void {
  assert(
    pairEntries.length === 1,
    `expected exactly one adopted pair record, got ${pairEntries.length}; benches=${JSON.stringify([...operational.benched.values()])}`
  );
  const adopted = parsePairFile(pairEntries[0]?.[1] ?? '', 'automatic pair.yaml');
  const adoptedA = requireBoundPairRecord(adopted.a, 'a', 'automatic pair.yaml');
  const adoptedB = requireBoundPairRecord(adopted.b, 'b', 'automatic pair.yaml');
  assert(
    adoptedA.pane_id === 'pane-a' &&
      adoptedA.session_id === 'claude-session' &&
      adoptedB.pane_id === 'pane-b' &&
      adoptedB.session_id === 'pi-session' &&
      pair?.tabId === adoptedA.tab_id &&
      adoptedA.tab_id === adoptedB.tab_id,
    `expected ordinary adoption to retain the original tab, panes, and sessions: ${JSON.stringify(adopted)}`
  );
}

export async function assertAutomaticBootstrapAdoption(): Promise<AutomaticBootstrapBenchFixture> {
  const harness = createRunIterationHarness();
  const operational = createOperationalState();
  const diagnosticsRun: DiagnosticsRun = {
    runId: '20260812T000000000Z',
    filePath: 'D:\\repo\\issues\\run\\pair-orchestrator\\bootstrap.jsonl'
  };
  operational.narration.diagnostics = { kind: 'available', run: diagnosticsRun, nextReferenceNumber: 1 };
  const snapshot = parseSnapshotEnvelope(JSON.stringify(snapshotFixture()), 'bootstrap automatic snapshot');
  const pair = snapshot.tabs[0];
  let lifecycle = false;
  const effects = automaticEffects(harness, () => lifecycle);
  const dispatches: string[] = [];
  const connector = automaticBootstrapConnector(dispatches);
  const config = {
    ...harness.config,
    prompts: { ...harness.config.prompts, seed_import: '{skill} {target_path} slot {slot}' }
  };
  await runAutomaticAdoption({
    config,
    options: AUTOMATIC_OPTIONS,
    connector,
    effects,
    operational,
    snapshot,
    excludedTabIds: new Set()
  });
  assert(
    ![...harness.written.keys()].some((filePath) => filePath.endsWith('pair.yaml')),
    'expected no pair.yaml before seed import materializes lifecycle state'
  );
  assert(dispatches.join(',') === 'a,a', `expected only slot A bootstrap attempts, got ${dispatches.join(',')}`);
  const benchDiagnostics = harness.written.get(diagnosticsRun.filePath) ?? '';
  await runAutomaticAdoption({
    config,
    options: AUTOMATIC_OPTIONS,
    connector,
    effects,
    operational,
    snapshot,
    excludedTabIds: new Set()
  });
  assert(dispatches.join(',') === 'a,a', 'expected an unchanged seed-only bench not to redispatch');
  lifecycle = true;
  await runAutomaticAdoption({
    config,
    options: AUTOMATIC_OPTIONS,
    connector: createTestConnector({
      waitForSettled: () => Promise.resolve('blocked' as const),
      notify: (): Promise<void> => Promise.resolve()
    }),
    effects,
    operational,
    snapshot,
    excludedTabIds: new Set()
  });
  const pairEntries = [...harness.written.entries()].filter(([filePath]) => filePath.endsWith('pair.yaml'));
  assertAutomaticPairRecord(pairEntries, pair, operational);
  return { benchDiagnostics, resumeDiagnostics: harness.written.get(diagnosticsRun.filePath) ?? '' };
}

export async function runBootstrapDeliverySelfTests(): Promise<void> {
  const success = await runBootstrapDeliveryCase(1);
  assert(success.result === 'progress', `expected bootstrap progress, got ${JSON.stringify(success.result)}`);
  assert(
    success.dispatches.join(',') === 'a',
    `expected exactly one slot A dispatch, got ${success.dispatches.join(',')}`
  );
  assert(success.notifications === 0, 'expected successful bootstrap not to bench');
  assert(success.operational.inFlight.size === 0, 'expected successful bootstrap to release its in-flight key');

  const failed = await runBootstrapDeliveryCase(3);
  assert(failed.result === 'idle', `expected failed bootstrap to bench, got ${JSON.stringify(failed.result)}`);
  assert(
    failed.dispatches.join(',') === 'a,a',
    `expected exactly two slot A attempts, got ${failed.dispatches.join(',')}`
  );
  assert(failed.notifications === 1, `expected one bootstrap escalation, got ${failed.notifications}`);
  assert(failed.operational.inFlight.size === 0, 'expected benched bootstrap to release its in-flight key');
  assert(
    [...failed.operational.benched.values()].some((record) => record.kind === 'bootstrap'),
    'expected an explicit bootstrap bench'
  );

  const blocked = await runBootstrapDeliveryCase(3, true);
  assert(blocked.result === 'idle', `expected blocked bootstrap to hold, got ${JSON.stringify(blocked.result)}`);
  assert(blocked.dispatches.length === 0, 'expected a blocked pane to consume zero delivery attempts');
  assert(blocked.notifications === 0, 'expected a blocked pane not to announce an exhausted delivery budget');
  assert(blocked.operational.inFlight.size === 0, 'expected blocked bootstrap to leave no in-flight key');
  await assertAutomaticBootstrapAdoption();
}

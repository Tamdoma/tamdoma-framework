#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import type { AgentStatus, CommandRequest, RefusalClass, SessionSnapshot } from './command-boundaries';
import { OrchestratorRefusalError } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import type { StagedDeliveryCompletion } from './delivery-contract';
import type { DispatchAttemptResult } from './delivery-context';
import { dispatchAttempt } from './dispatch';
import { PAIR_ORCHESTRATOR_ENTRY_PATH } from './entry-path';
import type { PairIterationResult } from './iteration-context';
import type { PairPane } from './pair-discovery';
import { discoverPairs, parseSnapshotEnvelope } from './pair-discovery';
import type { AdoptedPair, StartedDelivery, SubmittedPrompt } from './postcondition-policy';
import { benchResumeFingerprintFromAdopted } from './postcondition-policy';
import { normalizedPromptHead } from './prompt-templates';
import { emptyComposerFixture, snapshotFixture } from './self-test-fixtures';
import type { RepositoryReconciliationRequest, WatchSourceSnapshot } from './reconciliation-contract';
import { reconcileRepositoryOnce } from './reconciliation-scheduler';
import type { DriveAction } from './reducer-model';
import type { CommandResult } from './diagnostics-rendering';
import type { TranscriptSource } from './transcript-policy';
import { watchLifecyclePath, watchMergeDrainPath, watchSourcePaths } from './watch-sources';

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function watchSourceSnapshotFixture(request: {
  driverText: string;
  lifecycleText: string;
  mergeDrainText: string;
}): WatchSourceSnapshot {
  return {
    files: watchSourcePaths().map((filePath) => ({
      filePath,
      sourceText:
        filePath === PAIR_ORCHESTRATOR_ENTRY_PATH
          ? request.driverText
          : filePath === watchLifecyclePath()
            ? request.lifecycleText
            : filePath === watchMergeDrainPath()
              ? request.mergeDrainText
              : `source:${filePath}`
    }))
  };
}

export function createTestConnector<T extends Partial<HerdrConnector>>(overrides: T): HerdrConnector & T {
  const unexpected = (method: string): Promise<never> =>
    Promise.reject(new Error(`unexpected Herdr connector call: ${method}`));
  const connector: HerdrConnector = {
    snapshot: (): Promise<never> => unexpected('snapshot'),
    listPanes: (): Promise<never> => unexpected('listPanes'),
    layout: (): Promise<never> => unexpected('layout'),
    // The pi render settle gate and the clear-acknowledgement wait both read the pane render; an
    // idle, empty composer is the benign default so fixtures only model the render when they
    // test those gates.
    readPane: (): Promise<string> => Promise.resolve(emptyComposerFixture()),
    sendText: (): Promise<never> => unexpected('sendText'),
    sendKeys: (): Promise<never> => unexpected('sendKeys'),
    waitForSettled: (): Promise<never> => unexpected('waitForSettled'),
    submitPrompt: (): Promise<never> => unexpected('submitPrompt'),
    // No fixture stages residue unless it models the staged-delivery repair, so the benign default
    // is the answer a pane with nothing staged gives.
    completeStagedDelivery: (): Promise<StagedDeliveryCompletion> => Promise.resolve({ kind: 'no-claim' }),
    observeStart: (): Promise<never> => unexpected('observeStart'),
    observeEnd: (): Promise<never> => unexpected('observeEnd'),
    notify: (): Promise<never> => unexpected('notify')
  };
  return { ...connector, ...overrides };
}

function dispatchSnapshot(adopted: AdoptedPair, clearedSessions: ReadonlyMap<string, string>): SessionSnapshot {
  return {
    id: 'dispatch-fixture-snapshot',
    agents: (['a', 'b'] as const).map((slot) => {
      const pane = adopted.pair.slots[slot];
      return {
        agent: pane.runtime,
        sessionId: clearedSessions.get(pane.paneId) ?? pane.sessionId,
        status: pane.status,
        cwd: pane.cwd,
        paneId: pane.paneId,
        tabId: pane.tabId,
        workspaceId: pane.workspaceId,
        revision: slot === 'a' ? 1 : 2,
        stateChangeSeq: slot === 'a' ? 11 : 12
      };
    }),
    layouts: [
      {
        tabId: adopted.pair.tabId,
        workspaceId: adopted.pair.workspaceId,
        panes: (['a', 'b'] as const).map((slot) => ({
          paneId: adopted.pair.slots[slot].paneId,
          rect: adopted.pair.slots[slot].rect
        }))
      }
    ],
    tabs: [
      {
        tabId: adopted.pair.tabId,
        workspaceId: adopted.pair.workspaceId,
        label: adopted.pair.label
      }
    ],
    paneIds: [adopted.pair.slots.a.paneId, adopted.pair.slots.b.paneId],
    protocol: adopted.pair.protocol,
    version: adopted.pair.version
  };
}

function requiredDeliveryStatus(
  deliveryStatus: ReadonlyMap<SubmittedPrompt, AgentStatus>,
  submission: SubmittedPrompt
): AgentStatus {
  const status = deliveryStatus.get(submission);
  if (status === undefined) throw new Error('Missing fixture delivery status');
  return status;
}

export async function dispatchFixtureAttempt(request: {
  adopted: AdoptedPair;
  action: DriveAction;
  config: IssuesOrchestrator;
  execRoot: string;
  connector: Pick<HerdrConnector, 'sendKeys' | 'sendText'> & Partial<HerdrConnector>;
  effects: HostEffects;
  operational: OperationalState;
  signal?: AbortSignal;
}): Promise<DispatchAttemptResult> {
  const deliveryStatus = new Map<SubmittedPrompt, AgentStatus>();
  const clearedSessions = new Map<string, string>();
  const connector = createTestConnector({
    ...request.connector,
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve(dispatchSnapshot(request.adopted, clearedSessions)),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve('idle'),
    submitPrompt: async (pane: PairPane, text: string): Promise<DeliveredPendingStart> => {
      await request.connector.sendText(pane.paneId, text);
      await request.connector.sendKeys(pane.paneId, 'enter');
      const head = normalizedPromptHead(text);
      // Claude /clear rotates to a successor session id; pi /clear resets context in place and
      // keeps the session id, so only claude panes record an adopted successor.
      if ((head === '/clear' || head === '/new') && pane.runtime === 'claude')
        clearedSessions.set(pane.paneId, `${pane.sessionId}-cleared`);
      const submission: SubmittedPrompt = {
        pane,
        text,
        promptHead: head,
        transcriptBaseline: undefined,
        channel: 'raw-pane'
      };
      deliveryStatus.set(submission, 'idle');
      return { kind: 'delivered-pending-start', submission };
    },
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve({
        kind: 'started',
        started: { kind: 'started', submission: pending.submission, startEvidence: { kind: 'pane-working' } }
      }),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve({
        kind: 'ended',
        ended: {
          started,
          settledStatus: requiredDeliveryStatus(deliveryStatus, started.submission),
          endEvidence: { kind: 'working-settled' }
        }
      })
  });
  return dispatchAttempt({
    adopted: request.adopted,
    action: request.action,
    context: {
      config: request.config,
      execRoot: request.execRoot,
      connector,
      effects: request.effects,
      operational: request.operational,
      invariantState: { resume: benchResumeFingerprintFromAdopted(request.adopted) },
      signal: request.signal
    },
    ownedKeys: new Set<string>(),
    attempt: 1
  });
}

export async function reconcileRepositoryFixtureOnce(
  request: Omit<RepositoryReconciliationRequest, 'connector'> & {
    connector: Pick<HerdrConnector, 'sendKeys' | 'sendText'> & Partial<HerdrConnector>;
  }
): Promise<PairIterationResult> {
  const configPath = path.join(request.options.execRoot, 'issues', 'config.yaml');
  if (!fs.existsSync(configPath)) {
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(
      configPath,
      'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n'
    );
  }
  if (!fs.existsSync(path.join(request.options.execRoot, '.git'))) {
    runExecFileSync('git', ['init', '-b', 'main', request.options.execRoot], { stdio: 'ignore' });
  }
  const connector = createTestConnector({
    ...request.connector,
    ...observedDeliveryFixtureMethods(async (pane: PairPane, text: string): Promise<void> => {
      await request.connector.sendText(pane.paneId, text);
      await request.connector.sendKeys(pane.paneId, 'enter');
    })
  });
  return reconcileRepositoryOnce({ ...request, connector });
}

export function assertThrows(action: () => void, expected: string): void {
  let actual = '';
  try {
    action();
  } catch (error) {
    actual = error instanceof Error ? error.message : String(error);
  }
  assert(
    actual.includes(expected),
    `Expected error containing ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
  );
}

export function assertRefusal(action: () => void, reason: RefusalClass): void {
  let actual: RefusalClass | undefined;
  try {
    action();
  } catch (error) {
    if (error instanceof OrchestratorRefusalError) actual = error.reason;
    else throw error;
  }
  assert(actual === reason, `Expected refusal ${reason}, got ${String(actual)}`);
}

export function assertRefusalMessage(action: () => void, reason: RefusalClass, expected: string): void {
  let actualReason: RefusalClass | undefined;
  let actualMessage = '';
  try {
    action();
  } catch (error) {
    if (error instanceof OrchestratorRefusalError) {
      actualReason = error.reason;
      actualMessage = error.message;
    } else {
      throw error;
    }
  }
  assert(actualReason === reason, `Expected refusal ${reason}, got ${String(actualReason)}`);
  assert(
    actualMessage.includes(expected),
    `Expected refusal message containing ${JSON.stringify(expected)}, got ${JSON.stringify(actualMessage)}`
  );
}

export async function assertRejects(action: () => Promise<void>, expected: string): Promise<void> {
  let actual = '';
  try {
    await action();
  } catch (error) {
    actual = error instanceof Error ? error.message : String(error);
  }
  assert(
    actual.includes(expected),
    `Expected rejection containing ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
  );
}

export async function assertRefusalAsync(
  action: () => Promise<void>,
  reason: RefusalClass,
  expected?: string
): Promise<void> {
  let actualReason: RefusalClass | undefined;
  let actualMessage = '';
  try {
    await action();
  } catch (error) {
    if (error instanceof OrchestratorRefusalError) {
      actualReason = error.reason;
      actualMessage = error.message;
    } else {
      throw error;
    }
  }
  assert(actualReason === reason, `Expected refusal ${reason}, got ${String(actualReason)}`);
  if (expected !== undefined) {
    assert(
      actualMessage.includes(expected),
      `Expected refusal message containing ${JSON.stringify(expected)}, got ${JSON.stringify(actualMessage)}`
    );
  }
}

export function observedDeliveryFixtureMethods(
  submit: (pane: PairPane, text: string) => Promise<void>
): Pick<HerdrConnector, 'waitForSettled' | 'submitPrompt' | 'observeStart' | 'observeEnd'> {
  return {
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve('idle'),
    submitPrompt: async (pane: PairPane, text: string): Promise<DeliveredPendingStart> => {
      await submit(pane, text);
      return {
        kind: 'delivered-pending-start',
        submission: {
          pane,
          text,
          promptHead: normalizedPromptHead(text),
          transcriptBaseline: undefined,
          channel: 'raw-pane'
        }
      };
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
      })
  };
}

export function connectorTestPane(slot: 'a' | 'b'): PairPane {
  return discoverPairs(parseSnapshotEnvelope(JSON.stringify(snapshotFixture())), 'D:\\repo', 'workspace-1')[0].slots[
    slot
  ];
}

export function connectorTestEffects(
  execute: (request: CommandRequest) => Promise<CommandResult>,
  warn: HostEffects['warn'] = (): void => undefined
): Pick<HostEffects, 'appendText' | 'execute' | 'log' | 'warn' | 'now' | 'sleep' | 'findTranscript'> {
  return {
    appendText: (): Promise<void> => Promise.resolve().then(() => undefined),
    execute,
    log: (): void => undefined,
    warn,
    now: (): string => '2026-07-31T12:00:00.000Z',
    sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
    findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
  };
}

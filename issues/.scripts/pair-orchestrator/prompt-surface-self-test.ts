#!/usr/bin/env bun

import type { DeliveredPendingStart } from './adoption-lock-policy';
import type {
  AgentStatus,
  CommandRequest,
  PaneLayoutObservation,
  PaneListEntry,
  SessionSnapshot
} from './command-boundaries';
import { CommandExecutionError, asArray, asObject, required } from './command-boundaries';
import type { HerdrConnector, HostEffects } from './connector-contract';
import { classifyPromptSurface, stripFaintGhostText } from './connector-contract';
import type { DMergeIterationHarness } from './delivery-repair-self-test';
import type { CommandResult } from './diagnostics-rendering';
import { dMergeCapture, dMergeStatus } from './discovery-isolation-self-test';
import type { RuntimeKind } from './driver-model';
import { createHerdrConnector } from './herdr-connector';
import { discoverPairs, parseSnapshotEnvelope } from './pair-discovery';
import type { StartedDelivery } from './postcondition-policy';
import {
  runMalformedPostClearSurfaceSelfTest,
  runPromptSurfaceClearFailureSelfTest,
  runPromptSurfaceSelfTest
} from './prompt-surface-delivery-self-test';
import { createOperationalState } from './reconciliation-scheduler';
import {
  cloneFixture,
  completeArtifactSources,
  fixtureSnapshotRecord,
  snapshotFixture,
  targetFixture,
  templateConfig,
  transcriptFixtures
} from './self-test-fixtures';
import type { MergeReconcileRead } from './session-lock';
import { createRunIterationHarness } from './snapshot-self-test';
import { assert, assertRejects, createTestConnector } from './test-harness';
import type { TranscriptSource } from './transcript-policy';
import { connectorTestEffects, connectorTestPane } from './wake-host-self-test';

interface DMergeFixtureState {
  landed: boolean;
  reconcileIndex: number;
}

function createDMergeConnector(notifications: string[]): HerdrConnector {
  return createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
    layout: (): Promise<PaneLayoutObservation> =>
      Promise.resolve().then(() => {
        throw new Error('D-merge reconciliation must not read layout');
      }),
    readPane: (): Promise<string> => Promise.resolve().then(() => ''),
    sendText: (): Promise<void> =>
      Promise.resolve().then(() => {
        throw new Error('D-merge reconciliation must not send pane text');
      }),
    sendKeys: (): Promise<void> =>
      Promise.resolve().then(() => {
        throw new Error('D-merge reconciliation must not send pane keys');
      }),
    notify: (title: string, body: string): Promise<void> =>
      Promise.resolve().then(() => {
        notifications.push(`${title}|${body}`);
      })
  });
}

export function createDMergeIterationHarness(
  reconciliations: readonly MergeReconcileRead[],
  initialLanded = false
): DMergeIterationHarness {
  const pair = discoverPairs(parseSnapshotEnvelope(JSON.stringify(snapshotFixture())), 'D:\\repo', 'workspace-1')[0];
  const target = targetFixture('D-merge');
  const commands: string[] = [];
  const notifications: string[] = [];
  const logs: string[] = [];
  const state: DMergeFixtureState = { landed: initialLanded, reconcileIndex: 0 };
  const execute = (request: CommandRequest): Promise<CommandResult> =>
    Promise.resolve().then(() => {
      commands.push([request.command, ...request.args].join(' '));
      if (request.command === 'git') {
        return request.args.includes('worktree')
          ? { exitStatus: 0, stdout: 'worktree D:\\repo\n', stderr: '' }
          : { exitStatus: 0, stdout: `${'ab'.repeat(20)}\n`, stderr: '' };
      }
      if (request.args.includes('phase')) {
        return { exitStatus: 0, stdout: JSON.stringify(target), stderr: '' };
      }
      if (request.args.includes('status-read')) {
        const status = dMergeStatus(state.landed);
        const wireStatus = Object.fromEntries(Object.entries(status).filter(([key]) => key !== 'kind'));
        return {
          exitStatus: 0,
          stdout: JSON.stringify({
            slug: 'sample',
            phase: 'D-merge',
            runStatusFilePath: 'issues/open/series/01-sample/01p-sample/run-status.yaml',
            statusState: 'present',
            status: wireStatus,
            terminalSentence: state.landed
              ? 'Next step: Merge landed — finalization pending; run merge-issue.'
              : 'Next step: Run merge-issue to merge and clean up the issue.'
          }),
          stderr: ''
        };
      }
      if (request.args.includes('reconcile-merge')) {
        const reconciliation = reconciliations[Math.min(state.reconcileIndex, reconciliations.length - 1)];
        state.reconcileIndex += 1;
        if (reconciliation.outcome === 'recorded') state.landed = true;
        return { exitStatus: 0, stdout: JSON.stringify(reconciliation.raw), stderr: '' };
      }
      throw new Error(`unexpected D-merge fixture command ${JSON.stringify(request)}`);
    });
  const connector = createDMergeConnector(notifications);
  const effects: HostEffects = {
    ...createRunIterationHarness().effects,
    execute,
    readText: (filePath: string): Promise<string> =>
      Promise.resolve().then(() => (filePath.endsWith('.md') ? completeArtifactSources().implementationPlan : '')),
    fileExists: (filePath: string): Promise<boolean> => Promise.resolve().then(() => filePath.endsWith('.md')),
    log: (message: string): void => {
      logs.push(message);
    }
  };
  return {
    config: templateConfig(),
    effects,
    operational: createOperationalState(),
    adopted: {
      pair,
      target,
      status: dMergeCapture(pair, target, initialLanded).statusRead,
      pairPath: 'D:\\repo\\issues\\open\\series\\pair.yaml',
      released: false,
      identitySource: 'snapshot'
    },
    commands,
    notifications,
    logs,
    reconcileCalls: (): number => state.reconcileIndex,
    connector
  };
}

export function retryableTransportError(paneId: string, attempt: number): CommandExecutionError {
  return new CommandExecutionError(
    { command: 'herdr', args: ['agent', 'prompt', paneId, `attempt-${attempt}`], cwd: 'D:\\repo', timeoutMs: 1 },
    'nonzero-exit',
    1,
    '',
    `transport failed for ${paneId}`,
    'Command failed'
  );
}

export function transcriptStartedDeliveryFixture(pending: DeliveredPendingStart): StartedDelivery {
  return {
    kind: 'started',
    submission: pending.submission,
    startEvidence: {
      kind: 'transcript-turn',
      turn: { sourcePath: `${pending.submission.pane.runtime}.jsonl`, userLine: 1 }
    }
  };
}

export function promptSurfaceSnapshot(status: AgentStatus): SessionSnapshot {
  const fixture = cloneFixture();
  asObject(asArray(required(fixtureSnapshotRecord(fixture), 'agents', 'snapshot'), 'agents')[1], 'agent').agent_status =
    status;
  return parseSnapshotEnvelope(JSON.stringify(fixture));
}

export function transcriptStartFixture(
  runtime: RuntimeKind,
  prompt: string
): { baseline: TranscriptSource; appended: TranscriptSource } {
  if (runtime === 'claude') {
    const baseline = transcriptFixtures().claude;
    const appended = `${baseline}\n${JSON.stringify({
      type: 'user',
      sessionId: 'claude-session',
      message: { role: 'user', content: prompt }
    })}`;
    return {
      baseline: { sourcePath: 'claude.jsonl', raw: baseline },
      appended: { sourcePath: 'claude.jsonl', raw: appended }
    };
  }
  const baseline = transcriptFixtures().pi;
  const appended = `${baseline}\n${JSON.stringify({
    type: 'message',
    message: { role: 'user', content: [{ type: 'text', text: prompt }] }
  })}`;
  return {
    baseline: { sourcePath: 'pi.jsonl', raw: baseline },
    appended: { sourcePath: 'pi.jsonl', raw: appended }
  };
}

export async function runPromptSurfaceSelfTests(): Promise<void> {
  await runPromptSurfaceSelfTest('D:\repo');
  await runPromptSurfaceClearFailureSelfTest('D:\repo');
  await runMalformedPostClearSurfaceSelfTest('D:\repo', 'snapshot');
  await runMalformedPostClearSurfaceSelfTest('D:\repo', 'pane-list');
  runPromptSurfaceClassificationSelfTests();
  await runFailClosedRefusalSelfTest('D:\\repo');
  await runGhostFallbackSelfTest('D:\\repo');
}

// Captured from a live Claude Code pane: the history autosuggest renders as SGR-faint
// ghost text after the prompt marker while the surrounding chrome uses truecolor SGR.
function ghostComposerFixture(): string {
  const ESCAPE = '\u001b';
  const divider = `${ESCAPE}[0m${ESCAPE}[38;2;136;136;136m${'─'.repeat(20)}${ESCAPE}[0m`;
  return [divider, `❯ ${ESCAPE}[2m/merge-issue issues/open/watchdog-status-quarantine${ESCAPE}[0m`, divider, ''].join(
    '\n'
  );
}

function runPromptSurfaceClassificationSelfTests(): void {
  const emptyComposer = '────────────────────\n❯\n────────────────────\n';
  const occupiedComposer = '────────────────────\n❯ occupied prompt\n────────────────────\n';
  const idleSnapshot = promptSurfaceSnapshot('idle');
  const workingSnapshot = promptSurfaceSnapshot('working');
  const empty = classifyPromptSurface(idleSnapshot, 'pane-b', emptyComposer);
  assert(empty.kind === 'empty-input', `expected empty input classification, got ${empty.kind}`);
  const occupied = classifyPromptSurface(idleSnapshot, 'pane-b', occupiedComposer);
  assert(
    occupied.kind === 'occupied-input' && occupied.body === 'occupied prompt',
    'expected occupied input classification'
  );
  const unsettled = classifyPromptSurface(workingSnapshot, 'pane-b', emptyComposer);
  assert(
    unsettled.kind === 'non-input' && unsettled.reason === 'unsettled-pane',
    'expected working panes to fail closed as non-input'
  );
  const unknown = classifyPromptSurface(idleSnapshot, 'pane-b', 'settled output only');
  assert(
    unknown.kind === 'non-input' && unknown.reason === 'unrecognized-surface',
    'expected unrecognized settled text to fail closed as non-input'
  );

  // Captured from a live Claude Code pane (wC:p6D): the top composer divider carries the tab
  // label inline, and the label itself may contain ASCII hyphens.
  const labeledComposer =
    '──────────────────────────────────── windows-console-flash ──\n❯ \n─────────────────────────────────────────────────────────────\n';
  const labeled = classifyPromptSurface(idleSnapshot, 'pane-b', labeledComposer);
  assert(
    labeled.kind === 'empty-input',
    `expected labeled-divider composer to classify as empty input, got ${labeled.kind}`
  );
  const labeledOccupied = classifyPromptSurface(idleSnapshot, 'pane-b', labeledComposer.replace('❯ ', '❯ staged text'));
  assert(
    labeledOccupied.kind === 'occupied-input' && labeledOccupied.body === 'staged text',
    'expected labeled-divider composer with staged text to classify as occupied input'
  );

  const ESCAPE = '\u001b';
  const ghostComposer = ghostComposerFixture();
  const ghost = classifyPromptSurface(idleSnapshot, 'pane-b', stripFaintGhostText(ghostComposer));
  assert(ghost.kind === 'empty-input', 'expected faint autosuggest ghost text to classify as empty input');
  const styledStaged = classifyPromptSurface(
    idleSnapshot,
    'pane-b',
    stripFaintGhostText(ghostComposer.replace(`${ESCAPE}[2m/merge-issue`, `${ESCAPE}[38;2;177;185;249m/merge-issue`))
  );
  assert(
    styledStaged.kind === 'occupied-input' &&
      styledStaged.body === '/merge-issue issues/open/watchdog-status-quarantine',
    'expected non-faint styled composer text to remain staged evidence'
  );
  assert(
    stripFaintGhostText(`${ESCAPE}[38;2;2;2;2mkeep${ESCAPE}[0m ${ESCAPE}[2mdrop${ESCAPE}[22mkept`) === 'keep kept',
    'expected faint stripping to honor extended color argument parsing and 22-reset'
  );
  assert(
    stripFaintGhostText('plain text without escapes') === 'plain text without escapes',
    'expected plain-text reads to pass through the ghost strip unchanged'
  );
}

async function runFailClosedRefusalSelfTest(root: string): Promise<void> {
  const occupiedComposer = '────────────────────\n❯ occupied prompt\n────────────────────\n';
  const refusedCalls: string[] = [];
  const refusingConnector = createHerdrConnector(
    root,
    connectorTestEffects((request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        refusedCalls.push(request.args.slice(0, 2).join(' '));
        if (request.args[1] === 'prompt') {
          throw new CommandExecutionError(
            request,
            'nonzero-exit',
            1,
            '',
            '{"error":{"code":"agent_not_ready"}}',
            'Command failed'
          );
        }
        if (request.args[1] === 'snapshot')
          return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
        if (request.args[1] === 'read') return { exitStatus: 0, stdout: occupiedComposer, stderr: '' };
        throw new Error(`Unexpected fail-closed fallback command ${request.args.join(' ')}`);
      })
    ),
    createOperationalState(),
    1
  );
  await assertRejects(async (): Promise<void> => {
    await refusingConnector.submitPrompt(connectorTestPane('b'), 'text');
  }, 'Raw pane delivery refused on a non-empty or non-input surface');
  assert(
    !refusedCalls.includes('pane send-text') && !refusedCalls.includes('pane send-keys'),
    'expected fail-closed raw fallback refusal before any typing'
  );
}

// A faint autosuggest ghost in the composer must not hold delivery: the surface read
// requests ANSI so stripFaintGhostText can drop it, letting the raw fallback proceed.
async function runGhostFallbackSelfTest(root: string): Promise<void> {
  const ghostComposer = ghostComposerFixture();
  const ghostCalls: string[] = [];
  const ghostReadFormats: string[] = [];
  const ghostConnector = createHerdrConnector(
    root,
    connectorTestEffects((request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        ghostCalls.push(request.args.slice(0, 2).join(' '));
        if (request.args[1] === 'prompt') {
          throw new CommandExecutionError(
            request,
            'nonzero-exit',
            1,
            '',
            '{"error":{"code":"agent_not_ready"}}',
            'Command failed'
          );
        }
        if (request.args[1] === 'snapshot')
          return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
        if (request.args[1] === 'read') {
          const source = request.args[request.args.indexOf('--source') + 1] ?? 'missing';
          const format = request.args[request.args.indexOf('--format') + 1] ?? 'missing';
          ghostReadFormats.push(`${source}/${format}`);
          return { exitStatus: 0, stdout: ghostComposer, stderr: '' };
        }
        if (request.args[1] === 'send-text' || request.args[1] === 'send-keys')
          return { exitStatus: 0, stdout: '', stderr: '' };
        throw new Error(`Unexpected ghost-surface command ${request.args.join(' ')}`);
      })
    ),
    createOperationalState(),
    1
  );
  const ghostDelivery = await ghostConnector.submitPrompt(connectorTestPane('b'), 'text');
  assert(
    ghostDelivery.kind === 'delivered-pending-start' && ghostDelivery.submission.channel === 'raw-pane',
    'expected raw fallback delivery over a ghost-only composer'
  );
  assert(
    ghostReadFormats.length > 0 && ghostReadFormats.every((read) => read === 'visible/ansi'),
    'expected every prompt-surface pane read to request the visible viewport in ANSI format for ghost stripping'
  );
  assert(
    ghostCalls.includes('pane send-text') && ghostCalls.includes('pane send-keys'),
    'expected ghost text to classify as empty input instead of holding delivery'
  );
}

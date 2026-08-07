#!/usr/bin/env bun

import type { DeliveredPendingStart } from './adoption-lock-policy';
import type { AgentStatus, CommandRequest } from './command-boundaries';
import { CommandExecutionError } from './command-boundaries';
import type { CommandResult } from './diagnostics-rendering';
import type { PairPane } from './pair-discovery';
import type { ObservedEnd, StartedDelivery } from './postcondition-policy';
import { normalizedPromptHead } from './prompt-templates';
import { assert } from './test-harness';

export function submittedPromptFixture(pane: PairPane, text: string): DeliveredPendingStart {
  const promptHead = normalizedPromptHead(text);
  assert(promptHead.length > 0, 'expected a non-empty prompt fixture head');
  return {
    kind: 'delivered-pending-start',
    submission: { pane, text, promptHead, transcriptBaseline: undefined, channel: 'agent-prompt' }
  };
}

export function startedDeliveryFixture(pending: DeliveredPendingStart): StartedDelivery {
  return { kind: 'started', submission: pending.submission, startEvidence: { kind: 'pane-working' } };
}

export function observedEndFixture(started: StartedDelivery, settledStatus: AgentStatus = 'done'): ObservedEnd {
  return { started, settledStatus, endEvidence: { kind: 'working-settled' } };
}

export interface MalformedPostClearFixture {
  readonly calls: CommandRequest[];
  readonly emptyComposer: string;
  readonly malformed: 'pane-list' | 'snapshot';
  readonly malformedOutput: string;
  readonly reads: string[];
  readonly snapshots: { readonly beforeClear: string; readonly afterClear: string };
  clearCompleted: boolean;
  firstPrompt: boolean;
}

function malformedSnapshotResult(fixture: MalformedPostClearFixture, request: CommandRequest): CommandResult | null {
  if (request.args[1] !== 'snapshot') return null;
  if (fixture.clearCompleted && fixture.malformed === 'snapshot')
    return { exitStatus: 0, stdout: fixture.malformedOutput, stderr: '' };
  return {
    exitStatus: 0,
    stdout: fixture.clearCompleted ? fixture.snapshots.afterClear : fixture.snapshots.beforeClear,
    stderr: ''
  };
}

export function executeMalformedPostClear(
  fixture: MalformedPostClearFixture,
  request: CommandRequest
): Promise<CommandResult> {
  return Promise.resolve().then(() => {
    fixture.calls.push(request);
    const snapshot = malformedSnapshotResult(fixture, request);
    if (snapshot !== null) return snapshot;
    if (request.args[1] === 'read')
      return { exitStatus: 0, stdout: fixture.reads.shift() ?? fixture.emptyComposer, stderr: '' };
    if (request.args[1] === 'prompt' && fixture.firstPrompt) {
      fixture.firstPrompt = false;
      throw new CommandExecutionError(
        request,
        'nonzero-exit',
        1,
        '',
        '{"error":{"code":"agent_prompt_stalled"}}',
        'Command failed'
      );
    }
    if (request.args[1] === 'send-keys' && request.args[3] === 'ctrl+u') {
      fixture.clearCompleted = true;
      return { exitStatus: 0, stdout: '', stderr: '' };
    }
    if (request.args[1] === 'list') return { exitStatus: 0, stdout: fixture.malformedOutput, stderr: '' };
    throw new Error(`Unexpected malformed post-clear fixture command ${request.args.join(' ')}`);
  });
}

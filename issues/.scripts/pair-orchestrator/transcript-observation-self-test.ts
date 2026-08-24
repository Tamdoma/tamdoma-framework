#!/usr/bin/env bun

import { asArray, asObject, required, type CommandRequest } from './command-boundaries';
import { connectorTestEffectDefaults } from './connector-overlap-self-test';
import { startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import { CommandAbortedError } from './diagnostics-boundaries';
import type { CommandResult } from './diagnostics-rendering';
import { createHerdrConnector } from './herdr-connector';
import type { StartedDelivery } from './postcondition-policy';
import { transcriptStartFixture } from './prompt-surface-self-test';
import { normalizedPromptHead } from './prompt-templates';
import { createOperationalState } from './reconciliation-scheduler';
import { fixtureSnapshotRecord, snapshotFixture } from './self-test-fixtures';
import { assert, assertThrows } from './test-harness';
import type { TranscriptSource } from './transcript-policy';
import { captureTranscriptBaseline, matchTranscriptUserTurn } from './transcript-policy';
import { connectorTestPane } from './wake-host-self-test';

function workingPromptResult(): CommandResult {
  return {
    exitStatus: 0,
    stdout: JSON.stringify({ result: { agent: { agent_status: 'working' } } }),
    stderr: ''
  };
}

function assertMalformedTranscriptMatch(baseline: ReturnType<typeof captureTranscriptBaseline>, prompt: string): void {
  assertThrows(
    () =>
      matchTranscriptUserTurn(
        'claude',
        { sourcePath: 'claude.jsonl', raw: '{malformed' },
        'claude-session',
        baseline,
        normalizedPromptHead(prompt)
      ),
    'JSON boundary error'
  );
}

async function runTranscriptStartConnectorSelfTests(root: string): Promise<void> {
  const claudePrompt = '\r\n  /consult-issue series/sample  \r\nextra detail';
  const claudeTranscripts = transcriptStartFixture('claude', ' /consult-issue series/sample\nextra detail ');
  let claudeTranscriptReads = 0;
  const claudeConnector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (request.args[1] === 'prompt') return workingPromptResult();
          if (request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
          if (request.args[1] === 'read') return { exitStatus: 0, stdout: '──────────\n❯\n──────────', stderr: '' };
          throw new Error(`Unexpected Claude transcript-start command ${request.args.join(' ')}`);
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource> =>
        Promise.resolve().then(() => {
          claudeTranscriptReads += 1;
          return claudeTranscriptReads === 1 ? claudeTranscripts.baseline : claudeTranscripts.appended;
        })
    },
    createOperationalState(),
    1
  );
  const claudePending = await claudeConnector.submitPrompt(connectorTestPane('a'), claudePrompt);
  const claudeStarted = await claudeConnector.observeStart(claudePending);
  assert(
    claudeStarted.kind === 'started' && claudeStarted.started.startEvidence.kind === 'transcript-turn',
    'expected Claude transcript append to prove start'
  );

  const piPrompt = '  /implement-issue series/sample\nmore';
  const piTranscripts = transcriptStartFixture('pi', '/implement-issue series/sample\nmore');
  let piTranscriptReads = 0;
  const piConnector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (request.args[1] === 'prompt') return workingPromptResult();
          if (request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
          if (request.args[1] === 'read') return { exitStatus: 0, stdout: '──────────\n❯\n──────────', stderr: '' };
          throw new Error(`Unexpected Pi transcript-start command ${request.args.join(' ')}`);
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource> =>
        Promise.resolve().then(() => {
          piTranscriptReads += 1;
          return piTranscriptReads === 1 ? piTranscripts.baseline : piTranscripts.appended;
        })
    },
    createOperationalState(),
    1
  );
  const piPending = await piConnector.submitPrompt(connectorTestPane('b'), piPrompt);
  const piStarted = await piConnector.observeStart(piPending);
  assert(
    piStarted.kind === 'started' && piStarted.started.startEvidence.kind === 'transcript-turn',
    'expected Pi transcript append to prove start'
  );
}

function runTranscriptMatchingSelfTests(): void {
  const claudePrompt = '\r\n  /consult-issue series/sample  \r\nextra detail';
  const claudeTranscripts = transcriptStartFixture('claude', ' /consult-issue series/sample\nextra detail ');
  const baseline = captureTranscriptBaseline('claude', claudeTranscripts.baseline, 'claude-session');
  assert(baseline !== undefined, 'expected Claude transcript baseline');
  const mismatch = matchTranscriptUserTurn(
    'claude',
    claudeTranscripts.appended,
    'claude-session',
    baseline,
    '/other prompt'
  );
  assert(mismatch.kind === 'no-match', `expected mismatched transcript head to produce no-match, got ${mismatch.kind}`);
  const delayed = matchTranscriptUserTurn(
    'claude',
    claudeTranscripts.baseline,
    'claude-session',
    baseline,
    normalizedPromptHead(claudePrompt)
  );
  assert(
    delayed.kind === 'abstain' && delayed.reason === 'not-yet-flushed',
    'expected equal record count to abstain as not-yet-flushed'
  );
  const rolled = matchTranscriptUserTurn(
    'claude',
    { sourcePath: 'rolled.jsonl', raw: claudeTranscripts.appended.raw },
    'claude-session',
    baseline,
    normalizedPromptHead(claudePrompt)
  );
  assert(rolled.kind === 'abstain' && rolled.reason === 'rolled', 'expected transcript rollover to abstain');
  const missing = matchTranscriptUserTurn(
    'claude',
    undefined,
    'claude-session',
    baseline,
    normalizedPromptHead(claudePrompt)
  );
  assert(missing.kind === 'abstain' && missing.reason === 'missing', 'expected missing transcript to abstain');
  const clearWrapper = transcriptStartFixture(
    'claude',
    '<command-name>/clear</command-name>\n<command-message>clear</command-message>\n<command-args></command-args>'
  );
  const clearMatch = matchTranscriptUserTurn(
    'claude',
    clearWrapper.appended,
    'claude-session',
    captureTranscriptBaseline('claude', clearWrapper.baseline, 'claude-session'),
    '/clear'
  );
  assert(
    clearMatch.kind === 'matched',
    `expected local-command wrapper turn to match its slash-command head, got ${clearMatch.kind}`
  );
  const argsWrapper = transcriptStartFixture(
    'claude',
    '<command-name>/check-issue</command-name>\n<command-message>check-issue</command-message>\n<command-args>sample slot a</command-args>'
  );
  const argsMatch = matchTranscriptUserTurn(
    'claude',
    argsWrapper.appended,
    'claude-session',
    captureTranscriptBaseline('claude', argsWrapper.baseline, 'claude-session'),
    '/check-issue sample slot a'
  );
  assert(
    argsMatch.kind === 'matched',
    `expected local-command wrapper args to join the matched head, got ${argsMatch.kind}`
  );
  assertMalformedTranscriptMatch(baseline, claudePrompt);
}

async function runTranscriptStartExpirySelfTest(root: string): Promise<void> {
  const claudePrompt = '\r\n  /consult-issue series/sample  \r\nextra detail';
  const claudeTranscripts = transcriptStartFixture('claude', ' /consult-issue series/sample\nextra detail ');
  const expiryConnector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (request.args[1] === 'prompt') return workingPromptResult();
          if (request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
          if (request.args[1] === 'read') return { exitStatus: 0, stdout: '──────────\n❯\n──────────', stderr: '' };
          throw new Error(`Unexpected start-expiry command ${request.args.join(' ')}`);
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource> => Promise.resolve().then(() => claudeTranscripts.baseline)
    },
    createOperationalState(),
    1,
    'herdr',
    0
  );
  const expiredPending = await expiryConnector.submitPrompt(connectorTestPane('a'), claudePrompt);
  const expired = await expiryConnector.observeStart(expiredPending);
  assert(
    expired.kind === 'expired',
    `expected direct start expiry when no pane or transcript evidence appears, got ${expired.kind}`
  );
}

// Regression (P20): a pi pane can accept a submission and then occupy itself before the turn
// starts — the prompt pushing context over the compaction threshold is the proven case. The busy
// render must extend the start observation instead of expiring: expiry fed an undelivered verdict
// whose retry stacked a duplicate prompt in the pane's queue.
// Both busy renders are exercised because they are different strings: the turn spinner, and the
// compaction spinner a threshold-crossing pane actually shows. Asserting the compaction case with
// the turn spinner is what let the real render go unmatched — the start window expired against a
// prompt pi had queued as steering, benching both live lanes on a delivery that had succeeded.
async function runBusyPiRenderStartExtensionSelfTest(root: string, busyRender: string): Promise<void> {
  const workingPane = snapshotFixture();
  asObject(
    asArray(required(fixtureSnapshotRecord(workingPane), 'agents', 'snapshot'), 'agents')[1],
    'agent'
  ).agent_status = 'working';
  let snapshots = 0;
  let promptSubmitted = false;
  let busyReads = 0;
  const connector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (request.args[1] === 'prompt') {
            promptSubmitted = true;
            return workingPromptResult();
          }
          if (request.args[1] === 'snapshot')
            return {
              exitStatus: 0,
              stdout: JSON.stringify(snapshots++ < 4 ? snapshotFixture() : workingPane),
              stderr: ''
            };
          if (request.args[1] === 'read') {
            if (!promptSubmitted) return { exitStatus: 0, stdout: '──────────\n❯\n──────────', stderr: '' };
            busyReads += 1;
            return { exitStatus: 0, stdout: `${busyRender}\n──────────\n❯\n──────────`, stderr: '' };
          }
          throw new Error(`Unexpected busy-render command ${request.args.join(' ')}`);
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    createOperationalState(),
    1,
    'herdr',
    0
  );
  const pending = await connector.submitPrompt(connectorTestPane('b'), 'text');
  const started = await connector.observeStart(pending);
  assert(
    started.kind === 'started' && started.started.startEvidence.kind === 'pane-working',
    `expected busy pi render ${JSON.stringify(busyRender)} to extend the start window until the turn starts, got ${started.kind}`
  );
  assert(busyReads > 0, 'expected the extension decision to consult the pane render');
}

// The extension releases as soon as the render quiets without a turn: a quiet render over a
// settled status is the truthful expiry the undelivered verdict needs.
async function runBusyPiRenderStartExpiryReleaseSelfTest(root: string): Promise<void> {
  let promptSubmitted = false;
  let postSubmitReads = 0;
  const connector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (request.args[1] === 'prompt') {
            promptSubmitted = true;
            return workingPromptResult();
          }
          if (request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
          if (request.args[1] === 'read') {
            if (!promptSubmitted) return { exitStatus: 0, stdout: '──────────\n❯\n──────────', stderr: '' };
            postSubmitReads += 1;
            // Read 1 lands inside submission's own delivery classification; read 2 is the first
            // expiry check (busy -> extend); read 3 is the quiet re-read that releases as expiry.
            return postSubmitReads <= 2
              ? { exitStatus: 0, stdout: '⠋ Working...\n──────────\n❯\n──────────', stderr: '' }
              : { exitStatus: 0, stdout: '──────────\n❯\n──────────', stderr: '' };
          }
          throw new Error(`Unexpected expiry-release command ${request.args.join(' ')}`);
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    createOperationalState(),
    1,
    'herdr',
    0
  );
  const pending = await connector.submitPrompt(connectorTestPane('b'), 'text');
  const expired = await connector.observeStart(pending);
  assert(
    expired.kind === 'expired',
    `expected a quieted render without a turn to release the extension as expiry, got ${expired.kind}`
  );
  assert(postSubmitReads >= 3, 'expected expiry only after a busy render extension and a quiet re-read');
}

export async function runTranscriptObservationSelfTests(root: string): Promise<void> {
  await runTranscriptStartConnectorSelfTests(root);
  runTranscriptMatchingSelfTests();
  await runTranscriptStartExpirySelfTest(root);
  await runBusyPiRenderStartExtensionSelfTest(root, '⠋ Working...');
  await runBusyPiRenderStartExtensionSelfTest(root, '⠋ Compacting context... (escape to cancel)');
  await runBusyPiRenderStartExtensionSelfTest(root, '⠋ Compacting context... (esc to cancel)');
  await runBusyPiRenderStartExpiryReleaseSelfTest(root);
}

function transcriptStartedTurn(): StartedDelivery {
  const transcriptPrompt = '/consult-issue series/sample';
  return {
    kind: 'started',
    submission: submittedPromptFixture(connectorTestPane('a'), transcriptPrompt).submission,
    startEvidence: { kind: 'transcript-turn', turn: { sourcePath: 'claude.jsonl', userLine: 3 } }
  };
}

async function runTranscriptEndSelfTest(root: string): Promise<void> {
  const transcriptPrompt = '/consult-issue series/sample';
  const startedTurn = transcriptStartedTurn();
  const transcriptEnd = `${transcriptStartFixture('claude', transcriptPrompt).appended.raw}\n${JSON.stringify({
    type: 'assistant',
    sessionId: 'claude-session',
    message: {
      model: 'claude-opus-4-1',
      usage: { input_tokens: 1, cache_creation_input_tokens: 1, cache_read_input_tokens: 1 }
    }
  })}`;
  const transcriptEndConnector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
          throw new Error(`Unexpected transcript-end command ${request.args.join(' ')}`);
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource> =>
        Promise.resolve().then(() => ({ sourcePath: 'claude.jsonl', raw: transcriptEnd }))
    },
    createOperationalState(),
    1
  );
  const transcriptEnded = await transcriptEndConnector.observeEnd(startedTurn);
  assert(
    transcriptEnded.kind === 'ended' && transcriptEnded.ended.endEvidence.kind === 'transcript-turn-settled',
    `expected transcript-backed end observation, got ${transcriptEnded.kind}`
  );
}

async function runDurableEndSelfTest(root: string): Promise<void> {
  const durableStarted: StartedDelivery = {
    kind: 'started',
    submission: submittedPromptFixture(connectorTestPane('b'), '/implement-issue sample').submission,
    startEvidence: { kind: 'durable-outcome', reason: 'phase-progress' }
  };
  const durableConnector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
          throw new Error(`Unexpected durable-end command ${request.args.join(' ')}`);
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
    },
    createOperationalState(),
    1
  );
  const durableEnded = await durableConnector.observeEnd(durableStarted);
  assert(
    durableEnded.kind === 'ended' &&
      durableEnded.ended.endEvidence.kind === 'durable-outcome-settled' &&
      durableEnded.ended.endEvidence.reason === 'phase-progress',
    `expected durable-outcome end observation, got ${durableEnded.kind}`
  );
}

async function runUnobservedEndSelfTest(root: string): Promise<void> {
  const transcriptPrompt = '/consult-issue series/sample';
  const startedTurn = transcriptStartedTurn();
  const unobservedConnector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
          throw new Error(`Unexpected unobserved-end command ${request.args.join(' ')}`);
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource> =>
        Promise.resolve().then(() => ({
          sourcePath: 'claude.jsonl',
          raw: transcriptStartFixture('claude', transcriptPrompt).appended.raw
        }))
    },
    createOperationalState(),
    1
  );
  const unobserved = await unobservedConnector.observeEnd(startedTurn);
  assert(
    unobserved.kind === 'unobserved',
    `expected transcript-started quiet pane to remain unobserved, got ${unobserved.kind}`
  );
}

async function runStartDetachmentSelfTest(root: string): Promise<void> {
  const transcriptPrompt = '/consult-issue series/sample';
  const startAbortController = new AbortController();
  startAbortController.abort();
  const detachedStartConnector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
          throw new Error(`Unexpected detached-start command ${request.args.join(' ')}`);
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
    },
    createOperationalState(),
    1,
    'herdr',
    1
  );
  const detachedStart = await detachedStartConnector.observeStart(
    submittedPromptFixture(connectorTestPane('a'), transcriptPrompt),
    startAbortController.signal
  );
  assert(
    detachedStart.kind === 'detached',
    `expected start observation abort to detach locally, got ${detachedStart.kind}`
  );
}

async function runSettleDetachmentSelfTest(root: string): Promise<void> {
  const settleAbortController = new AbortController();
  settleAbortController.abort();
  const settleCommands: string[] = [];
  const detachedSettleConnector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          settleCommands.push(request.args.slice(0, 2).join(' '));
          if (request.signal?.aborted) throw new CommandAbortedError(request, '', '');
          throw new Error(`Unexpected detached-settle command ${request.args.join(' ')}`);
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
    },
    createOperationalState(),
    1
  );
  const detachedSettle = await detachedSettleConnector.observeEnd(
    startedDeliveryFixture(submittedPromptFixture(connectorTestPane('b'), '/implement-issue sample')),
    settleAbortController.signal
  );
  assert(
    detachedSettle.kind === 'detached',
    `expected settle observation abort to detach locally, got ${detachedSettle.kind}`
  );
  assert(
    settleCommands.join('|') === 'agent wait',
    `expected detached settle to abort only the local wait command, got ${settleCommands.join('|')}`
  );
}

export async function runConnectorEndAndDetachmentSelfTests(root: string): Promise<void> {
  await runTranscriptEndSelfTest(root);
  await runDurableEndSelfTest(root);
  await runUnobservedEndSelfTest(root);
  await runStartDetachmentSelfTest(root);
  await runSettleDetachmentSelfTest(root);
}

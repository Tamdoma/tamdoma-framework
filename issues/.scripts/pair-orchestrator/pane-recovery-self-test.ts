#!/usr/bin/env bun

// In-process characterization of dead-pi-pane recovery: corroboration before relaunch, the
// agent-start and typed launch paths, pair-file slot repair, and the per-pass and per-run budgets.

import type { IssuesOrchestrator } from '../lifecycle';
import { renderPairFile } from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import type { CommandRequest, PaneListEntry } from './command-boundaries';
import { CommandExecutionError } from './command-boundaries';
import type { HostEffects } from './connector-contract';
import {
  BINDING_CONTROL_ROOT,
  bindingEffects,
  bindingEntry,
  bindingPairPath,
  bindingStore,
  seededPairStore,
  storedPairFile
} from './declared-binding-self-test-fixtures';
import type { CommandResult } from './diagnostics-rendering';
import { requiredPairFile, targetSlotKey } from './pair-adoption';
import { parsePaneListEnvelope } from './pair-discovery';
import { paneRecoveryKey, recoverDeadPiPanes } from './pane-recovery';
import type { PairFile } from './postcondition-policy';
import { pairRecordSessionId } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import { assert, createTestConnector } from './test-harness';

const RECOVERY_PAIR_FILE_PATH = 'issues/open/sample/pair.yaml';
const TYPED_LAUNCH_LINE = 'pi --model openai-codex/gpt-5.6-luna --thinking max';

function boundRecoveryPairFile(): Required<PairFile> {
  return {
    a: {
      runtime: 'claude',
      model: 'claude-opus-5[1m]',
      tab_id: 'tab-1',
      workspace_id: 'workspace-1',
      pane_id: 'pane-a',
      session_id: 'claude-session',
      role: 'strategist'
    },
    b: {
      runtime: 'pi',
      model: 'gpt-5.6-luna',
      tab_id: 'tab-1',
      workspace_id: 'workspace-1',
      pane_id: 'pane-b',
      session_id: 'pi-session',
      role: 'implementer'
    }
  };
}

function recoveryConfig(): IssuesOrchestrator {
  return {
    issue_master_context_threshold: 1,
    checkpoint_context_threshold: { claude: 1 },
    grammar: {
      pi: { invocation: '/skill:{skill}', clear_command: '/clear', model_flag: '--model', effort_flag: '--thinking' },
      claude: { invocation: '/{skill}', clear_command: '/clear', model_flag: '--model' }
    },
    model_roles: {
      pi: {
        judge: { model: 'openai-codex/gpt-5.6-sol', effort: 'high' },
        consultant: { model: 'openai-codex/gpt-5.6-sol', effort: 'medium' },
        implementer: { model: 'openai-codex/gpt-5.6-luna', effort: 'max' }
      },
      claude: {
        judge: { model: 'claude-opus-5[1m]' },
        consultant: { model: 'claude-opus-5[1m]' },
        implementer: { model: 'claude-opus-5[1m]' }
      }
    }
  };
}

// Built through the real pane-list parser so the fixture shape is a reachable herdr observation:
// the dead pi pane carries agent_status only (no agent, no agent_session), exactly what a pane
// whose agent process died reports.
function recoveryPanes(request: {
  piState: 'dead' | 'alive' | 'absent';
  sessionId?: string;
}): readonly PaneListEntry[] {
  const piPane =
    request.piState === 'absent'
      ? []
      : [
          {
            pane_id: 'pane-b',
            tab_id: 'tab-1',
            workspace_id: 'workspace-1',
            cwd: BINDING_CONTROL_ROOT,
            agent_status: 'unknown',
            ...(request.piState === 'alive'
              ? {
                  agent: 'pi',
                  agent_session: { agent: 'pi', value: request.sessionId ?? 'pi-session' },
                  agent_status: 'idle'
                }
              : {})
          }
        ];
  return parsePaneListEnvelope(
    JSON.stringify({
      id: 'cli:pane:list',
      result: {
        type: 'pane_list',
        panes: [
          {
            pane_id: 'pane-a',
            tab_id: 'tab-1',
            workspace_id: 'workspace-1',
            cwd: BINDING_CONTROL_ROOT,
            agent: 'claude',
            agent_session: { agent: 'claude', value: 'claude-session' },
            agent_status: 'idle'
          },
          ...piPane
        ]
      }
    })
  );
}

function recordingRecoveryEffects(
  store: MemoryLockStore,
  respond: (request: CommandRequest) => CommandResult
): { effects: HostEffects; calls: CommandRequest[] } {
  const calls: CommandRequest[] = [];
  const base = bindingEffects(store);
  return {
    calls,
    effects: {
      ...base,
      execute: (request): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          calls.push(request);
          return respond(request);
        })
    }
  };
}

function refuseUnexpectedCommand(request: CommandRequest): never {
  throw new Error(`unexpected command ${request.command} ${request.args.join(' ')}`);
}

function gitAnswer(request: CommandRequest): CommandResult | undefined {
  if (request.command === 'git' && request.args[0] === 'worktree')
    return { exitStatus: 0, stdout: `worktree ${BINDING_CONTROL_ROOT}\n`, stderr: '' };
  if (request.command === 'git' && request.args[0] === 'rev-parse')
    return { exitStatus: 0, stdout: `${'ab'.repeat(20)}\n`, stderr: '' };
  return undefined;
}

async function runAliveNoOpCase(): Promise<void> {
  const pairFile = boundRecoveryPairFile();
  const { effects } = recordingRecoveryEffects(seededPairStore(pairFile), refuseUnexpectedCommand);
  const operational = createOperationalState();
  const key = paneRecoveryKey(RECOVERY_PAIR_FILE_PATH, 'pane-b');
  operational.paneRecoveries.set(key, { observations: 1, relaunches: 1 });
  const result = await recoverDeadPiPanes({
    entries: [bindingEntry(pairFile)],
    panes: recoveryPanes({ piState: 'alive' }),
    config: recoveryConfig(),
    connector: createTestConnector({}),
    effects,
    operational
  });
  assert(result.entries.length === 1 && result.results.length === 0, 'alive pi pane keeps its entry untouched');
  assert(!operational.paneRecoveries.has(key), 'alive pi pane clears its recovery memory');
}

async function runFirstObservationHoldCase(): Promise<void> {
  const pairFile = boundRecoveryPairFile();
  const { effects, calls } = recordingRecoveryEffects(seededPairStore(pairFile), refuseUnexpectedCommand);
  const operational = createOperationalState();
  const result = await recoverDeadPiPanes({
    entries: [bindingEntry(pairFile)],
    panes: recoveryPanes({ piState: 'dead' }),
    config: recoveryConfig(),
    connector: createTestConnector({}),
    effects,
    operational
  });
  assert(
    result.entries.length === 0 && result.results.length === 1 && result.results[0] === 'idle',
    'first agent-dead observation drops the entry as idle'
  );
  const memory = operational.paneRecoveries.get(paneRecoveryKey(RECOVERY_PAIR_FILE_PATH, 'pane-b'));
  assert(
    memory?.observations === 1 && memory.relaunches === 0,
    'first observation records corroboration without spending budget'
  );
  assert(calls.length === 0, 'no command runs before the corroborating second observation');
}

async function runTypedRelaunchCase(): Promise<void> {
  const pairFile = boundRecoveryPairFile();
  const store = seededPairStore(pairFile);
  const { effects, calls } = recordingRecoveryEffects(store, (request) => {
    if (request.args[0] === 'agent' && request.args[1] === 'start')
      throw new CommandExecutionError(request, 'nonzero-exit', 1, '', 'agent_pane_busy', 'herdr agent start refused');
    if (request.args[0] === 'pane' && request.args[1] === 'send-text') return { exitStatus: 0, stdout: '', stderr: '' };
    if (request.args[0] === 'pane' && request.args[1] === 'read')
      return { exitStatus: 0, stdout: `❯ ${TYPED_LAUNCH_LINE}`, stderr: '' };
    return refuseUnexpectedCommand(request);
  });
  const operational = createOperationalState();
  const key = paneRecoveryKey(RECOVERY_PAIR_FILE_PATH, 'pane-b');
  operational.paneRecoveries.set(key, { observations: 1, relaunches: 0 });
  const slotKey = targetSlotKey(bindingPairPath('sample'), 'b');
  operational.sessionCandidates.set(slotKey, { sessionId: 'stray-session', observations: 1 });
  operational.pendingClears.set(slotKey, 'pi-session');
  const sendKeysCalls: (readonly [string, string])[] = [];
  const connector = createTestConnector({
    listPanes: (): Promise<readonly PaneListEntry[]> =>
      Promise.resolve(recoveryPanes({ piState: 'alive', sessionId: 'pi-session-2' })),
    sendKeys: (paneId: string, keys: string): Promise<void> =>
      Promise.resolve().then(() => {
        sendKeysCalls.push([paneId, keys]);
      })
  });
  const result = await recoverDeadPiPanes({
    entries: [bindingEntry(pairFile)],
    panes: recoveryPanes({ piState: 'dead' }),
    config: recoveryConfig(),
    connector,
    effects,
    operational
  });
  const written = storedPairFile(store);
  assert(
    'bootstrap_pending' in written.b && written.b.session_id === 'pi-session-2',
    'repaired slot b carries the new session as bootstrap-pending'
  );
  assert(!('model' in written.b), 'repaired slot drops the dead session model claim');
  assert(
    result.entries.length === 1 &&
      pairRecordSessionId(requiredPairFile(result.entries[0].pairFile, 'pair.yaml').b) === 'pi-session-2',
    'kept entry carries the repaired pair file'
  );
  const busyStart = calls.find((request) => request.args[0] === 'agent' && request.args[1] === 'start');
  assert(
    busyStart?.command === 'herdr-fixture' && busyStart.cwd === BINDING_CONTROL_ROOT,
    'agent start runs the configured herdr binary at the control root'
  );
  assert(
    calls.some((request) => request.args[1] === 'send-text' && request.args[3] === TYPED_LAUNCH_LINE),
    'typed fallback stages the config-derived pi command line'
  );
  assert(
    sendKeysCalls.length === 1 && sendKeysCalls[0][0] === 'pane-b' && sendKeysCalls[0][1] === 'enter',
    'typed fallback submits the staged line with enter'
  );
  assert(
    !operational.sessionCandidates.has(slotKey) && !operational.pendingClears.has(slotKey),
    'slot session-evidence caches are cleared on repair'
  );
  const memory = operational.paneRecoveries.get(key);
  assert(
    memory?.observations === 0 && memory.relaunches === 1,
    'successful repair resets observations and records the relaunch'
  );
}

// A bootstrap_pending slot is mid-launch and may not be herdr-recognized yet; recovery leaves it
// to the bootstrap path even when its pane reports agent-dead.
async function runBootstrapPendingSkipCase(): Promise<void> {
  const pairFile: Required<PairFile> = {
    a: boundRecoveryPairFile().a,
    b: {
      runtime: 'pi',
      tab_id: 'tab-1',
      workspace_id: 'workspace-1',
      pane_id: 'pane-b',
      session_id: 'pi-session',
      bootstrap_pending: true,
      role: 'implementer'
    }
  };
  const { effects, calls } = recordingRecoveryEffects(seededPairStore(pairFile), refuseUnexpectedCommand);
  const operational = createOperationalState();
  const result = await recoverDeadPiPanes({
    entries: [bindingEntry(pairFile)],
    panes: recoveryPanes({ piState: 'dead' }),
    config: recoveryConfig(),
    connector: createTestConnector({}),
    effects,
    operational
  });
  assert(
    result.entries.length === 1 && result.results.length === 0,
    'bootstrap-pending slot keeps its entry untouched'
  );
  assert(calls.length === 0, 'bootstrap-pending slot triggers no recovery command');
  assert(
    !operational.paneRecoveries.has(paneRecoveryKey(RECOVERY_PAIR_FILE_PATH, 'pane-b')),
    'bootstrap-pending slot records no recovery memory'
  );
}

async function runPaneMissingCase(): Promise<void> {
  const pairFile = boundRecoveryPairFile();
  const { effects, calls } = recordingRecoveryEffects(seededPairStore(pairFile), refuseUnexpectedCommand);
  const operational = createOperationalState();
  const notifications: string[] = [];
  const connector = createTestConnector({
    notify: (title: string, body: string): Promise<void> =>
      Promise.resolve().then(() => {
        notifications.push(`${title}|${body}`);
      })
  });
  const result = await recoverDeadPiPanes({
    entries: [bindingEntry(pairFile)],
    panes: recoveryPanes({ piState: 'absent' }),
    config: recoveryConfig(),
    connector,
    effects,
    operational
  });
  assert(
    result.entries.length === 0 && result.results.length === 1 && result.results[0] === 'idle',
    'missing pane drops the entry as idle'
  );
  assert(
    notifications.length === 1 && notifications[0].startsWith('Pair pane missing: sample'),
    'missing pane raises its notification once'
  );
  assert(calls.length === 0, 'missing pane triggers no relaunch command');
  assert(
    !operational.paneRecoveries.has(paneRecoveryKey(RECOVERY_PAIR_FILE_PATH, 'pane-b')),
    'missing pane records no recovery memory'
  );
}

async function runPerPassCapCase(): Promise<void> {
  const pairFile = boundRecoveryPairFile();
  const slugs = ['cap-1', 'cap-2', 'cap-3'];
  const store = bindingStore(
    Object.fromEntries(slugs.map((slug) => [bindingPairPath(slug), renderPairFile(pairFile)]))
  );
  const { effects, calls } = recordingRecoveryEffects(store, (request) => {
    if (request.args[0] === 'agent' && request.args[1] === 'start') return { exitStatus: 0, stdout: '{}', stderr: '' };
    return refuseUnexpectedCommand(request);
  });
  const operational = createOperationalState();
  const entries = slugs.map((slug) => bindingEntry(pairFile, slug));
  for (const entry of entries) {
    operational.paneRecoveries.set(paneRecoveryKey(entry.target.pairFilePath, 'pane-b'), {
      observations: 1,
      relaunches: 0
    });
  }
  const connector = createTestConnector({
    listPanes: (): Promise<readonly PaneListEntry[]> =>
      Promise.resolve(recoveryPanes({ piState: 'alive', sessionId: 'pi-session-3' }))
  });
  const result = await recoverDeadPiPanes({
    entries,
    panes: recoveryPanes({ piState: 'dead' }),
    config: recoveryConfig(),
    connector,
    effects,
    operational
  });
  assert(
    calls.filter((request) => request.args[1] === 'start').length === 2,
    'per-pass cap limits relaunch attempts to two'
  );
  assert(
    result.entries.length === 2 && result.results.length === 1 && result.results[0] === 'idle',
    'the capped third entry defers as idle'
  );
  const third = operational.paneRecoveries.get(paneRecoveryKey(entries[2].target.pairFilePath, 'pane-b'));
  assert(third?.observations === 1 && third.relaunches === 0, 'the deferred entry consumes no relaunch budget');
}

async function runBudgetSpentCase(): Promise<void> {
  const pairFile = boundRecoveryPairFile();
  const { effects } = recordingRecoveryEffects(seededPairStore(pairFile), (request) => {
    const git = gitAnswer(request);
    return git === undefined ? refuseUnexpectedCommand(request) : git;
  });
  const operational = createOperationalState();
  const key = paneRecoveryKey(RECOVERY_PAIR_FILE_PATH, 'pane-b');
  operational.paneRecoveries.set(key, { observations: 1, relaunches: 2 });
  const notifications: string[] = [];
  const connector = createTestConnector({
    notify: (title: string, body: string): Promise<void> =>
      Promise.resolve().then(() => {
        notifications.push(`${title}|${body}`);
      })
  });
  const result = await recoverDeadPiPanes({
    entries: [bindingEntry(pairFile)],
    panes: recoveryPanes({ piState: 'dead' }),
    config: recoveryConfig(),
    connector,
    effects,
    operational
  });
  assert(
    result.entries.length === 0 && result.results.length === 1 && result.results[0] === 'stop',
    'a spent relaunch budget drops the entry as stop'
  );
  const bench = operational.benched.get('tab-1');
  assert(
    bench?.key === 'pane-recovery|budget-spent|pane-b' &&
      bench.recordReason === 'pane-recovery-budget-spent' &&
      bench.kind === 'error' &&
      bench.retryable === false &&
      bench.headAtBench === 'ab'.repeat(20),
    `expected a non-retryable budget-spent bench at tab-1, got ${JSON.stringify(bench)}`
  );
  assert(
    notifications.length === 1 && notifications[0].startsWith('Pane recovery budget-spent: sample'),
    'budget exhaustion raises its escalation notification once'
  );
}

async function runRecognitionTimeoutCase(): Promise<void> {
  const pairFile = boundRecoveryPairFile();
  const { effects } = recordingRecoveryEffects(seededPairStore(pairFile), (request) => {
    if (request.args[0] === 'agent' && request.args[1] === 'start') return { exitStatus: 0, stdout: '{}', stderr: '' };
    return refuseUnexpectedCommand(request);
  });
  const operational = createOperationalState();
  const key = paneRecoveryKey(RECOVERY_PAIR_FILE_PATH, 'pane-b');
  operational.paneRecoveries.set(key, { observations: 1, relaunches: 0 });
  const notifications: string[] = [];
  const connector = createTestConnector({
    listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve(recoveryPanes({ piState: 'dead' })),
    notify: (title: string, body: string): Promise<void> =>
      Promise.resolve().then(() => {
        notifications.push(`${title}|${body}`);
      })
  });
  const result = await recoverDeadPiPanes({
    entries: [bindingEntry(pairFile)],
    panes: recoveryPanes({ piState: 'dead' }),
    config: recoveryConfig(),
    connector,
    effects,
    operational
  });
  assert(
    result.entries.length === 0 && result.results.length === 1 && result.results[0] === 'idle',
    'an unrecognized relaunch drops the entry as idle'
  );
  assert(
    notifications.length === 1 && notifications[0].startsWith('Pane relaunch failed: sample'),
    'recognition timeout raises the attempt-failed notification once'
  );
  const memory = operational.paneRecoveries.get(key);
  assert(memory?.relaunches === 1, 'a failed attempt still consumes its relaunch budget');
}

export async function runPaneRecoverySelfTests(): Promise<void> {
  await runAliveNoOpCase();
  await runFirstObservationHoldCase();
  await runTypedRelaunchCase();
  await runBootstrapPendingSkipCase();
  await runPaneMissingCase();
  await runPerPassCapCase();
  await runBudgetSpentCase();
  await runRecognitionTimeoutCase();
}

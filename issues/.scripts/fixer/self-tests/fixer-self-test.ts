#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import type { SessionSnapshot } from '../../pair-orchestrator/command-boundaries';
import {
  FIXER_MAX_CONSECUTIVE_OBSERVATION_FAILURES,
  acquireFixerLock,
  fixerCycleDisposition,
  fixerIntakeFingerprint,
  parseGitHandoffCommits,
  releaseFixerLock,
  resolveClearCommand,
  snapshotObservation,
  stateAfterClear,
  statuslineTokens,
  type FixerLockDependencies
} from '../host';
import {
  completeRestart,
  decideCompaction,
  decideNotifyDelivery,
  decideRestartStage,
  decideStallNotice,
  decideTurnEnd,
  nextIntakeState,
  runFixerCycle
} from '../cycle';
import type { FixerConfig } from '../config-model';
import { observeFixerIntake, type FixerIntakeObservation } from '../host-io';
import { resolveFixerConfigPath } from '../run-paths';
import type { FixerState } from '../state-model';
import { parseFixerState, renderFixerState } from '../state-codec';
import { injectedCompactionFixture, injectedRestartFixture, observedStallFixture } from './fixer-injected-self-test';
import { assert, config, observations, state } from './fixer-self-test-fixture';

function lockFixture(): void {
  const files = new Map<string, string>();
  const live = new Set<number>();
  const dependencies: FixerLockDependencies = {
    createExclusive: (filePath, raw): boolean => {
      if (files.has(filePath)) return false;
      files.set(filePath, raw);
      return true;
    },
    now: () => '2026-08-20T00:00:00.000Z',
    pid: 10,
    processAlive: (pid) => live.has(pid),
    readText: (filePath) => files.get(filePath) ?? '',
    removeFile: (filePath) => {
      files.delete(filePath);
    }
  };
  const first = acquireFixerLock('fixture.lock', dependencies);
  live.add(10);
  let refused = false;
  try {
    acquireFixerLock('fixture.lock', { ...dependencies, pid: 11 });
  } catch (error) {
    refused = error instanceof Error && error.message.includes('fixture.lock');
  }
  assert(refused, 'a live second supervisor is refused');
  releaseFixerLock(first, dependencies);
  assert(!files.has('fixture.lock'), 'the owner releases its lock');
}

function grammarAndPolicyFixture(): void {
  assert(
    resolveClearCommand({ claude: { clear_command: '/clear' }, pi: { clear_command: '/new' } }, 'pi') === '/new',
    'runtime grammar selects pi clear'
  );
  let unknownRuntime = false;
  try {
    resolveClearCommand({ claude: { clear_command: '/clear' } }, 'codex');
  } catch (error) {
    unknownRuntime = error instanceof Error && error.message.includes('codex');
  }
  assert(unknownRuntime, 'unknown runtime is named');
  assert(
    decideCompaction({ row: config.panes[1], totalInputTokens: 150_000 }).kind === 'compact',
    'worker token threshold compacts'
  );
  assert(
    decideCompaction({ row: config.panes[2], totalInputTokens: 150_000 }).kind === 'none',
    'observer never compacts'
  );
  assert(
    decideTurnEnd({
      policy: 'idle-plus-revision',
      status: 'idle',
      revision: 2,
      lastRevision: 1,
      pendingSettleConfirmation: false,
      busyScreen: false
    }).kind === 'notify',
    'plain idle revision ends a turn'
  );
  assert(
    decideTurnEnd({
      policy: 'settle-plus-busy-scan',
      status: 'idle',
      revision: 2,
      lastRevision: 1,
      pendingSettleConfirmation: false,
      busyScreen: false
    }).kind === 'settle-recheck',
    'settle policy rechecks'
  );
}

function notificationFixture(): void {
  const occupiedInput = { surface: { body: 'draft', kind: 'occupied-input' } as const, maxHeldTries: 4 };
  assert(decideNotifyDelivery({ ...occupiedInput, heldTries: 0 }).kind === 'hold', 'occupied composer holds');
  assert(
    decideNotifyDelivery({ ...occupiedInput, heldTries: 4 }).kind === 'deliver',
    'occupied composer eventually delivers'
  );
}

function queuedNotificationFixture(): void {
  const cycle = runFixerCycle({
    config,
    state: {
      ...state,
      panes: state.panes.map((pane) =>
        pane.paneId === 'worker-pane' ? { ...pane, pendingSettleConfirmation: true } : pane
      ),
      queuedNotification: { text: 'held notice', heldTries: 1 }
    },
    observations: observations(),
    notificationSurface: { body: 'draft', kind: 'occupied-input' },
    nowMs: 1_000,
    currentHead: 'head-1',
    observedCommits: [],
    intake: { fingerprint: null, handoffClear: true, nextPath: null },
    stall: null,
    escalation: { holdMs: 60_000, repeatMs: 900_000 }
  });
  assert(cycle.state.queuedNotification?.text.includes('held notice') === true, 'held notice remains queued');
  assert(cycle.state.queuedNotification?.text.includes('worker turn ended') === true, 'new notice joins held notice');
}

function restartRecoveryFixture(): void {
  const clearState: FixerState = {
    ...state,
    handoffRequest: { baselineHead: 'a', requestedAtMs: 1 },
    restartStage: { kind: 'clear-sent', baselineHead: 'a', requestedAtMs: 1, acknowledged: false }
  };
  const retry = stateAfterClear(clearState, { kind: 'unacknowledged' }, 'orch-pane-session');
  assert(retry.restartStage.kind === 'handoff-requested', 'an unacknowledged clear retries from handoff-ready');
  assert(retry.lastClearedSessionId === null, 'a failed clear records no ghost session');
  const cleared = stateAfterClear(clearState, { kind: 'cleared' }, 'orch-pane-session');
  assert(cleared.lastClearedSessionId === 'orch-pane-session', 'a successful clear records the cleared session');
  const restarted = completeRestart({
    ...cleared,
    restartStage: { kind: 'restart-prompted', baselineHead: 'a', requestedAtMs: 1, promptedAtMs: 2 }
  });
  assert(restarted.handoffRequest === null && restarted.restartStage.kind === 'idle', 'restart completion rearms');
  assert(restarted.lastClearedSessionId === 'orch-pane-session', 'restart completion keeps the ghost session id');
}

// The regression observed live: right after a restart the ghost session's declaration still renders
// the freshest sidecar and its frozen over-threshold reading re-fired the handoff request against
// the fresh pane. Resolution naming the cleared session suppresses the trigger; the successor's own
// id re-arms it.
function ghostSessionSuppressionFixture(): void {
  const request = {
    config,
    state: { ...state, lastClearedSessionId: 'orch-pane-session' },
    observations: observations(),
    notificationSurface: { kind: 'empty-input' },
    nowMs: 1_000,
    currentHead: 'head-1',
    observedCommits: [],
    intake: { fingerprint: null, handoffClear: true, nextPath: null },
    stall: null,
    escalation: { holdMs: 60_000, repeatMs: 900_000 }
  } as const;
  const suppressed = runFixerCycle(request);
  assert(
    !suppressed.actions.some((action) => action.kind === 'request-handoff') && suppressed.state.handoffRequest === null,
    'an over-threshold reading attributed to the cleared session never fires a handoff request'
  );
  const successor = runFixerCycle({
    ...request,
    observations: observations().map((observation) =>
      observation.row.mode === 'orchestrator' ? { ...observation, sessionId: 'successor-session' } : observation
    )
  });
  assert(
    successor.actions.some((action) => action.kind === 'request-handoff'),
    'the successor session over threshold re-arms the handoff request'
  );
}

// The second ghost-restart regression observed live: herdr's snapshot already names the successor
// session while the registry still resolves the cleared session's frozen sidecar for the token
// metric. The observation must carry the metric session's id, or the ghost guard compares the
// wrong session and the restart re-fires into the fresh pane.
function observationIdentityFixture(): void {
  const snapshot: SessionSnapshot = {
    id: 'snapshot-1',
    agents: [
      {
        agent: 'claude',
        sessionId: 'successor-session',
        status: 'idle',
        cwd: '/repo',
        paneId: 'orch-pane',
        tabId: 'tab-1',
        workspaceId: 'workspace-fixture',
        revision: 3,
        stateChangeSeq: 1
      }
    ],
    layouts: [],
    tabs: [],
    paneIds: ['orch-pane'],
    protocol: 1,
    version: 'fixture'
  };
  const resolved = snapshotObservation({
    snapshot,
    row: config.panes[0],
    sessionId: 'orch-pane-session',
    surface: { kind: 'empty-input' },
    metric: null
  });
  assert(
    resolved.sessionId === 'orch-pane-session',
    'the observation carries the metric session id, not the snapshot agent id'
  );
  const unresolved = snapshotObservation({
    snapshot,
    row: config.panes[0],
    sessionId: undefined,
    surface: { kind: 'empty-input' },
    metric: null
  });
  assert(
    unresolved.sessionId === 'missing:orch-pane',
    'an unresolved pane is stamped missing, never the snapshot agent id'
  );
}

function runPathFixture(): void {
  const controlRoot = path.resolve('fixture-control-root');
  const expected = path.join(controlRoot, 'issues', 'run', 'fixer', 'demo', 'config.yaml');
  assert(resolveFixerConfigPath('issues/run/fixer/demo/config.yaml', controlRoot) === expected, 'arm path resolves');
  let refused = false;
  try {
    resolveFixerConfigPath('fixer.yaml', controlRoot);
  } catch (error) {
    refused = error instanceof Error && error.message.includes('issues') && error.message.includes('run');
  }
  assert(refused, 'tracked or external arm path is refused');
}

function restartFixture(): void {
  assert(
    decideStallNotice({
      fingerprint: 'board-1',
      lastNotified: null,
      unchangedForMs: 60_000,
      stallAgeMs: 60_000,
      nowMs: 60_000,
      knobs: { holdMs: 60_000, repeatMs: 900_000 }
    }).kind === 'notify',
    'stalled board notifies'
  );
  assert(
    decideRestartStage({
      stage: { kind: 'handoff-requested', baselineHead: 'a', requestedAtMs: 1 },
      handoffPath: config.handoffPath,
      observedCommits: [],
      surface: { kind: 'empty-input' },
      nowMs: 2
    }).kind === 'wait',
    'restart waits for handoff commit'
  );
  assert(
    decideRestartStage({
      stage: { kind: 'handoff-requested', baselineHead: 'a', requestedAtMs: 1 },
      handoffPath: config.handoffPath,
      observedCommits: [{ commit: 'b', paths: [config.handoffPath] }],
      surface: { kind: 'empty-input' },
      nowMs: 2
    }).kind === 'clear',
    'restart clears after handoff commit'
  );
  assert(
    decideRestartStage({
      stage: { kind: 'handoff-requested', baselineHead: 'a', requestedAtMs: 1 },
      handoffPath: config.handoffPath,
      observedCommits: [{ commit: 'a', paths: [config.handoffPath] }],
      surface: { kind: 'empty-input' },
      nowMs: 2
    }).kind === 'clear',
    'restart clears when the baseline commit itself is the handoff commit'
  );
  assert(
    decideRestartStage({
      stage: { kind: 'clear-sent', baselineHead: 'a', requestedAtMs: 1, acknowledged: false },
      handoffPath: config.handoffPath,
      observedCommits: [],
      surface: { kind: 'empty-input' },
      nowMs: 2
    }).kind === 'wait',
    'restart waits for clear acknowledgement'
  );
}

function cycleFixture(): void {
  const cycleRequest = {
    config,
    state: {
      ...state,
      panes: state.panes.map((pane) =>
        pane.paneId === 'worker-pane' ? { ...pane, pendingSettleConfirmation: true } : pane
      )
    },
    observations: observations(),
    notificationSurface: { kind: 'empty-input' },
    nowMs: 1_000,
    currentHead: 'head-1',
    observedCommits: [],
    intake: { fingerprint: null, handoffClear: true, nextPath: null },
    stall: { fingerprint: 'board-1' },
    escalation: { holdMs: 60_000, repeatMs: 900_000 }
  } as const;
  const cycle = runFixerCycle(cycleRequest);
  assert(
    cycle.actions.some((action) => action.kind === 'compact' && action.row.paneId === 'worker-pane'),
    'cycle returns worker compaction'
  );
  assert(
    cycle.actions.some((action) => action.kind === 'notify'),
    'cycle returns notification'
  );
  assert(
    cycle.actions.some((action) => action.kind === 'request-handoff'),
    'cycle returns handoff request'
  );
  const repeated = runFixerCycle({ ...cycleRequest, state: cycle.state });
  assert(!repeated.actions.some((action) => action.kind === 'compact'), 'pending compaction is not repeated');
}

function observerCompactionFixture(): void {
  const observerConfig: FixerConfig = {
    ...config,
    panes: config.panes.map((row) =>
      row.mode === 'issue-master-observer' ? { ...row, compactAtInputTokens: 150_000 } : row
    )
  };
  const observerCycle = runFixerCycle({
    config: observerConfig,
    state,
    observations: observations().map((observation) =>
      observation.row.mode === 'issue-master-observer'
        ? { ...observation, row: { ...observation.row, compactAtInputTokens: 150_000 }, totalInputTokens: 150_000 }
        : observation
    ),
    notificationSurface: { kind: 'empty-input' },
    nowMs: 1_000,
    currentHead: 'head-1',
    observedCommits: [],
    intake: { fingerprint: null, handoffClear: true, nextPath: null },
    stall: null,
    escalation: { holdMs: 60_000, repeatMs: 900_000 }
  });
  assert(
    !observerCycle.actions.some((action) => action.kind === 'compact' && action.row.mode === 'issue-master-observer'),
    'cycle never compacts an issue-master observer'
  );
}

function turnBoundaryFixture(): void {
  const plainConfig: FixerConfig = {
    ...config,
    panes: config.panes.map((row) => (row.mode === 'worker' ? { ...row, turnEnd: 'idle-plus-revision' } : row))
  };
  const working = runFixerCycle({
    config: plainConfig,
    state,
    observations: observations().map((entry) =>
      entry.row.mode === 'worker' ? { ...entry, revision: 2, status: 'working' } : entry
    ),
    notificationSurface: { kind: 'empty-input' },
    nowMs: 1_000,
    currentHead: 'head-1',
    observedCommits: [],
    intake: { fingerprint: null, handoffClear: true, nextPath: null },
    stall: null,
    escalation: { holdMs: 60_000, repeatMs: 900_000 }
  });
  const workerAfterWorking = working.state.panes.find((pane) => pane.paneId === 'worker-pane');
  assert(workerAfterWorking?.lastRevision === 1, 'working observations do not consume the turn-end revision');
  const idle = runFixerCycle({
    config: plainConfig,
    state: working.state,
    observations: observations(),
    notificationSurface: { kind: 'empty-input' },
    nowMs: 2_000,
    currentHead: 'head-1',
    observedCommits: [],
    intake: { fingerprint: null, handoffClear: true, nextPath: null },
    stall: null,
    escalation: { holdMs: 60_000, repeatMs: 900_000 }
  });
  assert(
    idle.actions.some((action) => action.kind === 'notify' && action.text.includes('worker turn ended')),
    'idle at the same revision reports the completed turn'
  );
}

function selfNoticeFixture(): void {
  const selfConfig: FixerConfig = {
    ...config,
    notificationPane: 'worker-pane',
    panes: config.panes.map((row) => (row.mode === 'worker' ? { ...row, turnEnd: 'idle-plus-revision' } : row))
  };
  const cycle = runFixerCycle({
    config: selfConfig,
    state,
    observations: observations(),
    notificationSurface: { kind: 'empty-input' },
    nowMs: 1_000,
    currentHead: 'head-1',
    observedCommits: [],
    intake: { fingerprint: null, handoffClear: true, nextPath: null },
    stall: null,
    escalation: { holdMs: 60_000, repeatMs: 900_000 }
  });
  assert(
    !cycle.actions.some((action) => action.kind === 'notify' && action.text.includes('worker turn ended')) &&
      cycle.state.queuedNotification === null,
    'the notification pane never receives its own turn end'
  );
  const worker = cycle.state.panes.find((pane) => pane.paneId === 'worker-pane');
  assert(worker?.lastRevision === 2, 'a suppressed self notice still consumes the turn-end revision');
}

function intakeDeliveryFixture(observation: FixerIntakeObservation, fingerprint: string): void {
  const arrival = nextIntakeState({
    currentFingerprint: null,
    currentNotifiedAtMs: null,
    observation,
    safeToDeliver: true,
    nowMs: 1_000,
    retryMs: 900_000
  });
  assert(arrival.text?.includes('Read issues/open/fixer/') === true, 'new intake emits one path-only notice');
  assert(arrival.text?.includes('# Group') !== true, 'intake notice never includes report contents');
  assert(
    nextIntakeState({
      currentFingerprint: fingerprint,
      currentNotifiedAtMs: 1_000,
      observation,
      safeToDeliver: true,
      nowMs: 1_001,
      retryMs: 900_000
    }).text === null,
    'unchanged intake emits no notice'
  );
  assert(
    nextIntakeState({
      currentFingerprint: fingerprint,
      currentNotifiedAtMs: 1_000,
      observation,
      safeToDeliver: true,
      nowMs: 901_000,
      retryMs: 900_000
    }).text !== null,
    'unacknowledged intake is delivered again after the retry interval'
  );
  assert(
    nextIntakeState({
      currentFingerprint: fingerprint,
      currentNotifiedAtMs: 1_000,
      observation: { fingerprint: null, handoffClear: true, nextPath: null },
      safeToDeliver: true,
      nowMs: 1_001,
      retryMs: 900_000
    }).notifiedAtMs === null,
    'draining intake emits no notice'
  );
  assert(
    nextIntakeState({
      currentFingerprint: null,
      currentNotifiedAtMs: null,
      observation,
      safeToDeliver: false,
      nowMs: 1_000,
      retryMs: 900_000
    }).text === null,
    'unsafe intake delivery waits without consuming the fingerprint'
  );
}

function intakeFixture(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fixer-intake-'));
  try {
    const fixerRoot = path.join(root, 'issues', 'open', 'fixer');
    fs.mkdirSync(fixerRoot, { recursive: true });
    fs.mkdirSync(path.join(root, 'issues', 'continuity'), { recursive: true });
    fs.writeFileSync(path.join(root, 'issues', 'continuity', 'FIXER-HANDOFF.md'), 'Active path: none\n');
    assert(fixerIntakeFingerprint(root) === null, 'empty FIXER intake has no fingerprint');
    fs.writeFileSync(path.join(fixerRoot, '.staging-ignored.md'), 'ignored');
    assert(fixerIntakeFingerprint(root) === null, 'staging files do not enter FIXER intake');
    fs.writeFileSync(path.join(fixerRoot, 'normal--20260824T010000000Z--w--p--one.md'), 'one');
    const first = fixerIntakeFingerprint(root);
    assert(first !== null, 'a pending FIXER seed produces a fingerprint');
    fs.writeFileSync(path.join(fixerRoot, 'notes.txt'), 'ignored');
    assert(fixerIntakeFingerprint(root) === first, 'unrecognized files do not change FIXER intake');
    const seriesRoot = path.join(fixerRoot, 'series--20260824T020000000Z--group');
    fs.mkdirSync(seriesRoot);
    fs.writeFileSync(path.join(seriesRoot, 'SERIES.md'), '# Group\n\nPriority: urgent\n');
    const second = fixerIntakeFingerprint(root);
    assert(second !== null && second !== first, 'a pending FIXER series changes the fingerprint');
    if (second === null) throw new Error('Expected FIXER series fingerprint');
    const selected = observeFixerIntake(root, 'issues/continuity/FIXER-HANDOFF.md');
    assert(
      selected.nextPath === 'issues/open/fixer/series--20260824T020000000Z--group',
      'urgent FIXER work precedes earlier normal work'
    );
    const observation = {
      fingerprint: second,
      handoffClear: true,
      nextPath: 'issues/open/fixer/series--20260824T020000000Z--group'
    } as const;
    intakeDeliveryFixture(observation, second);

    const legacy = renderFixerState(state)
      .replace('fixer-state/v2', 'fixer-state/v1')
      .replace('  "intakeFingerprint": null,\n', '')
      .replace('  "intakeNotifiedAtMs": null,\n', '');
    const migrated = parseFixerState(legacy, 'legacy-fixer-state.json');
    assert(migrated.intakeFingerprint === null, 'v1 FIXER state migrates with an empty intake fingerprint');
    assert(migrated.intakeNotifiedAtMs === null, 'v1 FIXER state migrates with no intake delivery timestamp');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function intakeCycleFixture(): void {
  const request = {
    config,
    state,
    observations: observations().map((observation) =>
      observation.row.mode === 'orchestrator' ? { ...observation, status: 'idle' as const } : observation
    ),
    notificationSurface: { kind: 'empty-input' } as const,
    nowMs: 1_000,
    currentHead: 'head-1',
    observedCommits: [],
    intake: {
      fingerprint: 'pending-one',
      handoffClear: true,
      nextPath: 'issues/open/fixer/urgent--20260824T010000000Z--w--p--one.md'
    },
    stall: null,
    escalation: { holdMs: 60_000, repeatMs: 900_000 }
  } as const;
  const ready = runFixerCycle(request);
  assert(
    ready.actions.some(
      (action) => action.kind === 'intake' && action.text.startsWith('[fixer-seed] Read issues/open/fixer/')
    ),
    'idle FIXER receives one path-only intake action'
  );
  assert(ready.state.intakeFingerprint === 'pending-one', 'delivered intake consumes its fingerprint');
  const active = runFixerCycle({
    ...request,
    intake: { ...request.intake, handoffClear: false }
  });
  assert(!active.actions.some((action) => action.kind === 'intake'), 'active handoff blocks intake delivery');
  assert(active.state.intakeFingerprint === null, 'blocked intake remains ready for a later cycle');
  const working = runFixerCycle({
    ...request,
    observations: request.observations.map((observation) =>
      observation.row.mode === 'orchestrator' ? { ...observation, status: 'working' as const } : observation
    )
  });
  assert(!working.actions.some((action) => action.kind === 'intake'), 'working FIXER blocks intake delivery');
}

function statuslineFixture(): void {
  const bar = '  CC │ 42% │ $108.12 │ Fable 5 │ repo │ main';
  assert(statuslineTokens(bar, 200_000) === 200_000, 'a statusline at or past the rule percentage fires the threshold');
  assert(statuslineTokens('  CC │ 12% │ $1.00 │ Fable 5 │ repo │ main', 200_000) === 0, 'below the rule stays quiet');
  assert(statuslineTokens('no statusline here', 200_000) === 0, 'an unparseable surface stays quiet');
  const esc = String.fromCharCode(27);
  const colored = `${esc}[38;2;217;119;87mCC ${esc}[0m${esc}[38;2;125;125;125m│ 33% │ $54.04 │ Fable 5 │ repo${esc}[0m`;
  assert(
    statuslineTokens(colored, 200_000) === 200_000,
    'an ANSI-colored statusline still fires the threshold (observed live: SGR between CC and the separator)'
  );
  assert(
    statuslineTokens(`${esc}[38;2;217;119;87mCC ${esc}[0m│ 12%`, 200_000) === 0,
    'an ANSI-colored statusline below the rule stays quiet'
  );
}

function gitFixture(): void {
  const commits = parseGitHandoffCommits(
    'commit:bbb\nissues/continuity/FIXER-HANDOFF.md\n\ncommit:ccc\nissues/continuity/FIXER-HANDOFF.md\n'
  );
  assert(commits.length === 2 && commits[1]?.commit === 'ccc', 'multi-commit handoff output is parsed');
  assert(parseGitHandoffCommits('').length === 0, 'empty handoff output returns no commits');
}

// Regression pin for the 2026-08-22 watchdog deaths: any per-cycle error skips the cycle instead
// of killing the host — the transient allowlist this replaced lost to a new error class four
// times in one day — and only the consecutive cap turns persistent breakage into a death.
function cycleDispositionFixture(): void {
  assert(fixerCycleDisposition(1) === 'skip', 'a cycle failure skips regardless of error class');
  assert(
    fixerCycleDisposition(FIXER_MAX_CONSECUTIVE_OBSERVATION_FAILURES - 1) === 'skip',
    'failures under the cap keep skipping'
  );
  assert(
    fixerCycleDisposition(FIXER_MAX_CONSECUTIVE_OBSERVATION_FAILURES) === 'raise',
    'the consecutive cap turns a persistent cycle failure into a death'
  );
}

export async function runSelfTest(): Promise<void> {
  cycleDispositionFixture();
  grammarAndPolicyFixture();
  notificationFixture();
  queuedNotificationFixture();
  restartFixture();
  restartRecoveryFixture();
  ghostSessionSuppressionFixture();
  observationIdentityFixture();
  cycleFixture();
  observerCompactionFixture();
  turnBoundaryFixture();
  selfNoticeFixture();
  intakeFixture();
  intakeCycleFixture();
  statuslineFixture();
  gitFixture();
  await observedStallFixture();
  await injectedRestartFixture();
  await injectedCompactionFixture();
  lockFixture();
  runPathFixture();
  console.log('fixer-watchdog: self-test ok');
}

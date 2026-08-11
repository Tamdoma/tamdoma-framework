#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { type MergeQueueSummary } from '../merge-drain';
import { type ReleaseLaunch, type WatchControls } from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import type { HostEffects } from './connector-contract';
import type { CommandResult } from './diagnostics-rendering';
import { emptySessionSnapshotRaw } from './discovery-isolation-self-test';
import { WATCH_RELOAD_EXIT_CODE } from './driver-model';
import { PAIR_ORCHESTRATOR_ENTRY_PATH } from './entry-path';
import { runWatchWorker } from './node-runtime';
import { templateConfig } from './self-test-fixtures';
import { assert, assertRejects, watchSourceSnapshotFixture } from './test-harness';
import { watchLifecyclePath, watchMergeDrainPath } from './wake-actions';
import { runWatchHostHandoverSelfTests } from './watch-host-handover-self-test';
import { runWatchHostFixture } from './watch-host-test-harness';

export async function runWatchHostSelfTests(root: string): Promise<void> {
  await runWatchHostHandoverSelfTests(root);
  await runDisabledAndUnchangedWatchHostSelfTests(root);
  await runReloadWatchHostSelfTests(root);
  await runQuitWatchHostSelfTests(root);
}

async function runDisabledAndUnchangedWatchHostSelfTests(root: string): Promise<void> {
  const disabled = await runWatchHostFixture(root, {
    once: true,
    driverSnapshots: ['driver-a'],
    lifecycleSnapshots: ['lifecycle-a'],
    mergeDrainSnapshots: ['merge-drain-a'],
    configs: [{ ...templateConfig(), enabled: false }]
  });
  assert(
    disabled.outcome === 'completed' && disabled.sourceReads.length === 0,
    'expected disabled watch host to skip source fingerprinting'
  );

  const unchanged = await runWatchHostFixture(root, {
    once: true,
    driverSnapshots: ['driver-a', 'driver-a'],
    lifecycleSnapshots: ['lifecycle-a', 'lifecycle-a'],
    mergeDrainSnapshots: ['merge-drain-a', 'merge-drain-a'],
    migrationResults: {
      results: [
        {
          target: { target: 'issue', slug: 'legacy', phase: 'P-draft', stateFilePath: 'issues/open/legacy/state.yaml' },
          result: { outcome: 'migrated' }
        },
        {
          target: {
            target: 'issue',
            slug: 'malformed',
            phase: 'P-draft',
            stateFilePath: 'issues/open/malformed/state.yaml'
          },
          result: {
            verdict: 'malformed',
            remedy: { action: 'halt-and-escalate' },
            diagnostic: { field: 'run-status.yaml' }
          }
        }
      ]
    }
  });
  assert(unchanged.outcome === 'completed', 'expected unchanged watch snapshot to avoid reload');
  assert(
    unchanged.sourceReads.join('|') ===
      [
        PAIR_ORCHESTRATOR_ENTRY_PATH,
        watchLifecyclePath(),
        watchMergeDrainPath(),
        PAIR_ORCHESTRATOR_ENTRY_PATH,
        watchLifecyclePath(),
        watchMergeDrainPath()
      ].join('|'),
    `unexpected unchanged watch snapshot reads ${unchanged.sourceReads.join('|')}`
  );
  assert(
    unchanged.commands.findIndex((command) => command.includes('status-migrate-all')) <
      unchanged.commands.findIndex((command) => command.includes('api snapshot')),
    `expected migration sweep before normal pair capture, got ${unchanged.commands.join('|')}`
  );
}

async function runReloadWatchHostSelfTests(root: string): Promise<void> {
  const driverChanged = await runWatchHostFixture(root, {
    once: true,
    driverSnapshots: ['driver-a', 'driver-b'],
    lifecycleSnapshots: ['lifecycle-a', 'lifecycle-a'],
    mergeDrainSnapshots: ['merge-drain-a', 'merge-drain-a']
  });
  assert(driverChanged.outcome === 'reload', 'expected driver source changes to trigger reload');
  assert(
    !driverChanged.commands.some((command) => command.includes('status-migrate-all')),
    'expected stale driver to reload before writing v2 migrations'
  );

  const lifecycleChanged = await runWatchHostFixture(root, {
    once: true,
    driverSnapshots: ['driver-a', 'driver-a'],
    lifecycleSnapshots: ['lifecycle-a', 'lifecycle-b'],
    mergeDrainSnapshots: ['merge-drain-a', 'merge-drain-a']
  });
  assert(lifecycleChanged.outcome === 'reload', 'expected lifecycle source changes to trigger reload');
  assert(
    !lifecycleChanged.commands.some((command) => command.includes('status-migrate-all')),
    'expected stale lifecycle snapshot to reload before writing v2 migrations'
  );

  await assertRejects(async (): Promise<void> => {
    await runWatchHostFixture(root, {
      once: true,
      driverSnapshots: ['driver-a', 'driver-a'],
      lifecycleSnapshots: ['lifecycle-a', 'lifecycle-a'],
      mergeDrainSnapshots: ['merge-drain-a', 'merge-drain-a'],
      migrationFailure: true
    });
  }, 'status-migrate-all failed');

  const mergeDrainChanged = await runWatchHostFixture(root, {
    once: true,
    driverSnapshots: ['driver-a', 'driver-a'],
    lifecycleSnapshots: ['lifecycle-a', 'lifecycle-a'],
    mergeDrainSnapshots: ['merge-drain-a', 'merge-drain-b']
  });
  assert(mergeDrainChanged.outcome === 'reload', 'expected merge-drain source changes to trigger reload');
}

async function runQuitWatchHostSelfTests(root: string): Promise<void> {
  const quitFirst = await runWatchHostFixture(root, {
    once: true,
    driverSnapshots: ['driver-a', 'driver-b'],
    lifecycleSnapshots: ['lifecycle-a', 'lifecycle-b'],
    mergeDrainSnapshots: ['merge-drain-a', 'merge-drain-b'],
    onSubscribe: (controls): void => {
      controls.quit();
    }
  });
  assert(quitFirst.outcome === 'completed', 'expected quit to win over reload at cycle entry');
  assert(
    quitFirst.sourceReads.length === 3,
    `expected quit-first path to skip compare snapshot reads, got ${quitFirst.sourceReads.length}`
  );

  let quitControls: WatchControls | undefined;
  const postIterationQuit = await runWatchHostFixture(root, {
    once: false,
    driverSnapshots: ['driver-a', 'driver-a'],
    lifecycleSnapshots: ['lifecycle-a', 'lifecycle-a'],
    mergeDrainSnapshots: ['merge-drain-a', 'merge-drain-a'],
    onSubscribe: (controls): void => {
      quitControls = controls;
    },
    onSnapshot: (): void => {
      quitControls?.quit();
    }
  });
  assert(postIterationQuit.outcome === 'completed', 'expected post-iteration quit to stop the watch loop');
  assert(
    postIterationQuit.sleepCalls === 0,
    `expected quit after reconcile to skip sleep, got ${postIterationQuit.sleepCalls}`
  );
}

export async function runWatchWorkerSelfTest(root: string): Promise<void> {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[902, 'start-902']])
  };
  const base = memoryLockEffects(root, 902, store);
  const diagnosticsPath = path.join(root, 'issues', 'run', 'pair-orchestrator', 'fixture.jsonl');
  store.files.set(diagnosticsPath, '');
  const events: string[] = [];
  const lifecyclePath = watchLifecyclePath();
  const mergeDrainPath = watchMergeDrainPath();
  let driverIndex = 0;
  let lifecycleIndex = 0;
  let mergeDrainIndex = 0;
  const effects: HostEffects = {
    ...base,
    execute: (request): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        if (request.command === 'bun' && request.args.includes('pair-targets'))
          return { exitStatus: 0, stdout: '[]', stderr: '' };
        if (request.args[0] === 'notification' && request.args[1] === 'show') {
          events.push('notify');
          return { exitStatus: 0, stdout: '', stderr: '' };
        }
        if (request.args[0] === 'api' && request.args[1] === 'snapshot')
          return { exitStatus: 0, stdout: emptySessionSnapshotRaw(), stderr: '' };
        if (request.args.includes('status-migrate-all'))
          return { exitStatus: 0, stdout: JSON.stringify({ results: [] }), stderr: '' };
        throw new Error(`unexpected worker fixture command ${JSON.stringify(request)}`);
      }),
    spawnRelease: (): Promise<ReleaseLaunch> => Promise.resolve().then(() => ({ pid: 1002 })),
    readText: (filePath): Promise<string> =>
      Promise.resolve().then(() => {
        if (filePath === PAIR_ORCHESTRATOR_ENTRY_PATH) return ['driver-a', 'driver-b'][Math.min(driverIndex++, 1)];
        if (filePath === lifecyclePath) return ['lifecycle-a', 'lifecycle-a'][Math.min(lifecycleIndex++, 1)];
        if (filePath === mergeDrainPath) return ['merge-drain-a', 'merge-drain-a'][Math.min(mergeDrainIndex++, 1)];
        return base.readText(filePath);
      }),
    readWatchSources: () =>
      Promise.resolve().then(() =>
        watchSourceSnapshotFixture({
          driverText: ['driver-a', 'driver-b'][Math.min(driverIndex++, 1)],
          lifecycleText: ['lifecycle-a', 'lifecycle-a'][Math.min(lifecycleIndex++, 1)],
          mergeDrainText: ['merge-drain-a', 'merge-drain-a'][Math.min(mergeDrainIndex++, 1)]
        })
      ),
    readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> =>
      Promise.resolve().then(() => templateConfig()),
    discoverMergeQueueSummary: (): Promise<MergeQueueSummary> =>
      Promise.resolve().then(() => ({
        eligibleIdentities: [],
        eligibleCount: 0,
        signature: 'empty'
      })),
    processStartedAt: (): Promise<string | undefined> => Promise.resolve().then(() => 'start-902'),
    removeDirectory: async (directory): Promise<void> => {
      events.push('release-lock');
      await base.removeDirectory(directory);
    },
    subscribeControls: (): (() => void) => {
      events.push('subscribe');
      return (): void => {
        events.push('unsubscribe');
      };
    },
    log: (message: string): void => {
      events.push(`log:${message}`);
    }
  };
  await runWatchWorkerAssertions(root, diagnosticsPath, effects, events);
}

async function runWatchWorkerAssertions(
  root: string,
  diagnosticsPath: string,
  effects: HostEffects,
  events: string[]
): Promise<void> {
  const exitCode = await runWatchWorker(
    {
      execRoot: root,
      workspaceId: 'workspace-1',
      paneId: 'pane-driver',
      launchOwner: { kind: 'operator-shell-owned' },
      once: true,
      pauseFilePath: path.join(root, 'pause.flag'),
      diagnostics: {
        run: { runId: '20260730T000000000Z', filePath: diagnosticsPath },
        available: true,
        firstWorker: true
      }
    },
    effects
  );
  events.push(`exit:${exitCode}`);
  assert(
    exitCode === WATCH_RELOAD_EXIT_CODE,
    `expected worker reload exit code ${WATCH_RELOAD_EXIT_CODE}, got ${exitCode}`
  );
  assert(
    events.indexOf('unsubscribe') >= 0 && events.indexOf('release-lock') >= 0,
    `expected cleanup events before exit, got ${events.join('|')}`
  );
  assert(
    events.indexOf('unsubscribe') < events.indexOf(`exit:${exitCode}`),
    `expected unsubscribe before reload exit, got ${events.join('|')}`
  );
  assert(
    events.indexOf('release-lock') < events.indexOf(`exit:${exitCode}`),
    `expected lock release before reload exit, got ${events.join('|')}`
  );
  assert(
    events.filter((entry) => entry.includes(`diagnostics at ${diagnosticsPath}`)).length === 1,
    `expected exactly one first-worker diagnostics announcement, got ${events.join('|')}`
  );
  const replacementExitCode = await runWatchWorker(
    {
      execRoot: root,
      workspaceId: 'workspace-1',
      paneId: 'pane-driver',
      launchOwner: { kind: 'operator-shell-owned' },
      once: true,
      pauseFilePath: path.join(root, 'pause.flag'),
      diagnostics: {
        run: { runId: '20260730T000000000Z', filePath: diagnosticsPath },
        available: true,
        firstWorker: false
      }
    },
    effects
  );
  assert(replacementExitCode === 0, `expected unchanged replacement worker completion, got ${replacementExitCode}`);
  assert(
    events.filter((entry) => entry.includes(`diagnostics at ${diagnosticsPath}`)).length === 1,
    `expected replacement worker not to announce diagnostics again, got ${events.join('|')}`
  );
}

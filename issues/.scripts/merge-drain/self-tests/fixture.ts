#!/usr/bin/env bun

import { runExecFileSync } from '../../child-process';
import * as fs from 'fs';
import * as path from 'path';
import { findDMergeCheckpoint } from '../merge-drain-model';
import type { MergeLockOwner } from '../merge-policy';
import {
  LOCK_DIRECTORY_NAME,
  MergeLockHeldError,
  acquireMergeLock,
  createMergeLockOwner,
  manuallyReleaseMergeLock,
  readMergeLockOwner,
  releaseMergeLock
} from '../merge-policy';
import type { HerdrConnector, HerdrSnapshot } from '../herdr-boundaries';
import { MERGER_TAB_LABEL, controlRootMergerTabs } from '../herdr-boundaries';
import type { HerdrRetryWarning, MergeDrainEffects } from '../merger-selection';
import { HerdrTransportError } from '../merger-selection';
import { gitText, readFirstParentCheckpointHistory } from '../merge-lane';
import { assert, assertThrows, fixtureStandalone } from '../repository-effects';

export function runLockSelfTests(root: string): void {
  fs.mkdirSync(root, { recursive: true });
  const lockPath = path.join(root, LOCK_DIRECTORY_NAME);
  const liveOwner = createMergeLockOwner(
    process.pid,
    new Date().toISOString(),
    root,
    'm',
    'release-live',
    'token-live'
  );
  const handle = acquireMergeLock(lockPath, liveOwner);
  let heldError: Error | null = null;
  try {
    acquireMergeLock(lockPath, liveOwner);
  } catch (error) {
    heldError = error as Error;
  }
  assert(heldError instanceof MergeLockHeldError, 'expected merge lock contention to raise MergeLockHeldError');
  assertThrows(() => manuallyReleaseMergeLock(lockPath, liveOwner, () => true), 'live merge drain lock');
  releaseMergeLock(handle);
  assertThrows(() => readMergeLockOwner(lockPath), 'no such file');

  const deadOwner = createMergeLockOwner(
    999_999_999,
    new Date().toISOString(),
    root,
    'm',
    'release-dead',
    'token-dead'
  );
  acquireMergeLock(lockPath, deadOwner);
  const released = manuallyReleaseMergeLock(lockPath, deadOwner, () => false);
  assert(
    released.ownerToken === 'token-dead' && !fs.existsSync(lockPath),
    'expected exact-token dead-owner manual release'
  );

  const replacedOwner = createMergeLockOwner(
    999_999_998,
    new Date().toISOString(),
    root,
    'm',
    'release-replaced',
    'token-replaced'
  );
  const originalHandle = acquireMergeLock(lockPath, deadOwner);
  const printedOwner = readMergeLockOwner(lockPath);
  releaseMergeLock(originalHandle);
  const replacedHandle = acquireMergeLock(lockPath, replacedOwner);
  assertThrows(() => manuallyReleaseMergeLock(lockPath, printedOwner, () => false), 'replaced merge drain lock');
  releaseMergeLock(replacedHandle);
}

export function initHistoryFixture(root: string): void {
  fs.mkdirSync(path.join(root, 'issues', 'open', 'alpha'), { recursive: true });
  runExecFileSync('git', ['init', '-b', 'main', root], { stdio: 'ignore' });
  runExecFileSync('git', ['-C', root, 'config', 'user.email', 'fixture@example.com']);
  runExecFileSync('git', ['-C', root, 'config', 'user.name', 'Fixture']);
  fs.writeFileSync(
    path.join(root, 'issues', 'open', 'alpha', 'state.yaml'),
    "slug: alpha\nphase: C-ready\ncreated: '2026-01-01T00:00:00Z'\n"
  );
  runExecFileSync('git', ['-C', root, 'add', '.']);
  runExecFileSync('git', ['-C', root, 'commit', '-m', 'free form before'], { stdio: 'ignore' });
  fs.writeFileSync(
    path.join(root, 'issues', 'open', 'alpha', 'state.yaml'),
    "slug: alpha\nphase: D-merge\ncreated: '2026-01-01T00:00:00Z'\n"
  );
  runExecFileSync('git', ['-C', root, 'add', '.']);
  runExecFileSync('git', ['-C', root, 'commit', '-m', 'operator chose arbitrary checkpoint text'], { stdio: 'ignore' });
}

export function runHistorySelfTest(root: string): void {
  initHistoryFixture(root);
  const target = fixtureStandalone('alpha', 1_000).target;
  const history = readFirstParentCheckpointHistory(root, target);
  const checkpoint = findDMergeCheckpoint(target, history);
  assert(
    history.length === 2 && checkpoint.commit === gitText(root, ['rev-parse', 'HEAD']),
    'expected first-parent content archaeology in a temporary repo'
  );
}

export class FakeConnector implements HerdrConnector {
  readonly events: string[] = [];
  readonly promptTargets: string[] = [];
  promptFailures = 0;
  snapshotFailures = 0;
  startFailure: Error | null = null;
  startRegistration: ((paneId: string) => void) | null = null;
  onPrompt: (text: string) => void = () => {};
  onWait: () => void = () => {};
  onClear: () => void = () => {};
  onSleep: () => void = () => {};
  snapshotState: HerdrSnapshot;

  constructor(
    private readonly cwd: string,
    readonly workspaceId = 'workspace-merge'
  ) {
    this.snapshotState = {
      protocol: 17,
      version: 'fixture',
      agents: [
        {
          runtime: 'claude',
          sessionId: 'fixture-session',
          paneId: 'm',
          tabId: 'tab-merge',
          workspaceId: this.workspaceId,
          cwd: this.cwd,
          status: 'idle'
        }
      ],
      layouts: [{ tabId: 'tab-merge', workspaceId: this.workspaceId, panes: [{ paneId: 'm' }] }],
      panes: [{ paneId: 'm', tabId: 'tab-merge', workspaceId: this.workspaceId, cwd: this.cwd }],
      tabs: [{ tabId: 'tab-merge', workspaceId: this.workspaceId, label: MERGER_TAB_LABEL }]
    };
  }

  snapshot(): Promise<HerdrSnapshot> {
    this.events.push('snapshot');
    if (this.snapshotFailures > 0) {
      this.snapshotFailures -= 1;
      return Promise.reject(
        new HerdrTransportError({
          command: ['herdr', 'api', 'snapshot'],
          target: null,
          status: 2,
          stdout: '',
          stderr: 'fixture snapshot failure'
        })
      );
    }
    return Promise.resolve(this.snapshotState);
  }

  createTab(cwd: string, label: string): Promise<void> {
    this.events.push(`create-tab:${label}:${cwd}`);
    const tabId = 'tab-merge';
    const paneId = 'm';
    this.snapshotState = {
      ...this.snapshotState,
      tabs: [...this.snapshotState.tabs, { tabId, workspaceId: this.workspaceId, label }],
      layouts: [...this.snapshotState.layouts, { tabId, workspaceId: this.workspaceId, panes: [{ paneId }] }],
      panes: [...this.snapshotState.panes, { paneId, tabId, workspaceId: this.workspaceId, cwd }]
    };
    return Promise.resolve();
  }

  closeTab(tabId: string): Promise<void> {
    this.events.push(`close-tab:${tabId}`);
    this.snapshotState = {
      ...this.snapshotState,
      agents: this.snapshotState.agents.filter((agent) => agent.tabId !== tabId),
      layouts: this.snapshotState.layouts.filter((layout) => layout.tabId !== tabId),
      panes: this.snapshotState.panes.filter((pane) => pane.tabId !== tabId),
      tabs: this.snapshotState.tabs.filter((tab) => tab.tabId !== tabId)
    };
    return Promise.resolve();
  }

  startAgent(paneId: string, timeoutMs: number, nativeArgs: readonly string[]): Promise<void> {
    void timeoutMs;
    void nativeArgs;
    this.events.push(`start-agent:${paneId}`);
    if (this.startFailure !== null) return Promise.reject(this.startFailure);
    if (this.startRegistration !== null) {
      this.startRegistration(paneId);
      return Promise.resolve();
    }
    this.registerAgent(paneId);
    return Promise.resolve();
  }

  registerAgent(paneId: string): void {
    const layout = this.snapshotState.layouts.find((candidate) =>
      candidate.panes.some((pane) => pane.paneId === paneId)
    );
    if (layout === undefined) throw new Error(`Fake connector did not find pane ${paneId}`);
    this.snapshotState = {
      ...this.snapshotState,
      agents: [
        ...this.snapshotState.agents,
        {
          runtime: 'claude',
          sessionId: 'fixture-session',
          paneId,
          tabId: layout.tabId,
          workspaceId: layout.workspaceId,
          cwd: this.cwd,
          status: 'idle'
        }
      ]
    };
  }

  waitSettled(target: string, timeoutMs: number): Promise<void> {
    void target;
    void timeoutMs;
    this.events.push('wait');
    this.onWait();
    return Promise.resolve();
  }

  prompt(target: string, text: string, timeoutMs: number): Promise<void> {
    void timeoutMs;
    this.events.push(`prompt:${text}`);
    this.promptTargets.push(target);
    if (this.promptFailures > 0) {
      this.promptFailures -= 1;
      return Promise.reject(
        new HerdrTransportError({
          command: ['herdr', 'agent', 'prompt'],
          target: 'm',
          status: 2,
          stdout: '',
          stderr: 'fixture transport failure'
        })
      );
    }
    this.onPrompt(text);
    return Promise.resolve();
  }

  clear(target: string, clearCommand: string, timeoutMs: number): Promise<void> {
    void target;
    void clearCommand;
    void timeoutMs;
    this.events.push('clear');
    this.onClear();
    return Promise.resolve();
  }

  notify(text: string, timeoutMs: number): Promise<void> {
    void text;
    void timeoutMs;
    this.events.push('notify');
    return Promise.resolve();
  }
}

export function runGlobalMergerDiscoverySelfTest(root: string): void {
  const connector = new FakeConnector(root);
  connector.snapshotState = {
    ...connector.snapshotState,
    agents: [
      { ...connector.snapshotState.agents[0], status: 'working' },
      {
        runtime: 'claude',
        sessionId: 'other-session',
        paneId: 'other-pane',
        tabId: 'other-tab',
        workspaceId: 'workspace-other',
        cwd: root,
        status: 'idle'
      }
    ],
    panes: [
      ...connector.snapshotState.panes,
      { paneId: 'other-pane', tabId: 'other-tab', workspaceId: 'workspace-other', cwd: root },
      {
        paneId: 'foreign-pane',
        tabId: 'foreign-tab',
        workspaceId: 'workspace-foreign',
        cwd: path.join(root, 'foreign')
      }
    ],
    tabs: [
      ...connector.snapshotState.tabs,
      { tabId: 'other-tab', workspaceId: 'workspace-other', label: MERGER_TAB_LABEL },
      { tabId: 'foreign-tab', workspaceId: 'workspace-foreign', label: MERGER_TAB_LABEL }
    ]
  };
  const mergers = controlRootMergerTabs(connector.snapshotState, root);
  const owner = mergers.find((tab) => tab.workspaceId === 'workspace-merge');
  const stale = mergers.find((tab) => tab.workspaceId === 'workspace-other');
  assert(
    mergers.length === 2 && owner?.working === true && stale?.working === false,
    'expected global control-root discovery with working state and foreign-root exclusion'
  );
}

export interface FakeDrainFixture {
  effects: MergeDrainEffects;
  connector: FakeConnector;
  mergedTargets: Set<string>;
  fakeEvents: string[];
  warnings: HerdrRetryWarning[];
  released: () => boolean;
  lockAcquisitions: () => number;
  lockReleases: () => number;
  lockOwners: () => readonly MergeLockOwner[];
}

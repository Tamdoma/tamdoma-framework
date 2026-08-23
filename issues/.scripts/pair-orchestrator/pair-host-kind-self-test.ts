#!/usr/bin/env bun

import * as path from 'path';
import { parseLockOwner } from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import { BoundaryParseError } from './command-boundaries';
import { createOperationalState } from './reconciliation-scheduler';
import type { WatchWorkerOptions } from './reconciliation-contract';
import { acquireSessionLockOrRequestWake, releaseSessionLock } from './session-lock';
import type { PairHostKind } from './session-lock-contract';
import { assert, assertThrows, createTestConnector } from './test-harness';
import { acquireWatchSessionLock } from './watch-host-handover';

function lockRaw(root: string, pairHostKind?: string): string {
  const record = {
    pid: 700,
    startedAt: 'start-700',
    sessionName: 'fixture',
    socketPath: path.join(root, 'sessions', 'fixture', 'herdr.sock'),
    workspaceId: 'workspace-1',
    execRoot: root,
    diagnosticsRunId: null,
    paneId: 'pane-driver',
    ownership: { kind: 'operator-shell-owned' }
  };
  return `${JSON.stringify(pairHostKind === undefined ? record : { ...record, pairHostKind })}\n`;
}

function watchdogOwnerRaw(root: string): string {
  return `${JSON.stringify({
    pid: 701,
    startedAt: 'start-701',
    sessionName: 'issue-master-watchdog',
    socketPath: 'issue-master-watchdog',
    workspaceId: 'workspace-1',
    execRoot: root,
    diagnosticsRunId: null,
    paneId: 'pane-watchdog',
    ownership: { kind: 'operator-shell-owned' }
  })}\n`;
}

function assertParsedKind(root: string, raw: string, expected: PairHostKind | null): void {
  const owner = parseLockOwner(raw, path.join(root, 'owner.json'));
  assert(
    owner.pairHostKind === expected,
    `expected pair-host kind ${String(expected)}, got ${String(owner.pairHostKind)}`
  );
}

function assertInvalidKind(root: string): void {
  let failure: unknown = undefined;
  assertThrows(() => {
    try {
      parseLockOwner(lockRaw(root, 'driver'), path.join(root, 'invalid-owner.json'));
    } catch (error) {
      failure = error;
      throw error;
    }
  }, 'pairHostKind');
  assert(
    failure instanceof BoundaryParseError && failure.message.includes('pairHostKind'),
    `expected an invalid pairHostKind to raise a field-naming BoundaryParseError, got ${String(failure)}`
  );
}

function runParseSelfTests(root: string): void {
  assertParsedKind(root, lockRaw(root), null);
  assertParsedKind(root, lockRaw(root, 'wake'), 'wake');
  assertParsedKind(root, lockRaw(root, 'watch'), 'watch');
  assertInvalidKind(root);
  assertParsedKind(root, watchdogOwnerRaw(root), null);
}

function workerOptions(root: string): WatchWorkerOptions {
  return {
    execRoot: root,
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' },
    once: true,
    pauseFilePath: path.join(root, 'pause.flag'),
    diagnostics: {
      run: {
        runId: 'pair-host-kind',
        filePath: path.join(root, 'pair-host-kind.jsonl')
      },
      available: true,
      firstWorker: true
    }
  };
}

async function runWriteSelfTests(root: string): Promise<void> {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([
      [700, 'start-700'],
      [701, 'start-701']
    ])
  };
  const watchEffects = memoryLockEffects(root, 700, store);
  const watchHandle = await acquireWatchSessionLock({
    workerOptions: workerOptions(root),
    effects: watchEffects,
    connector: createTestConnector({}),
    operational: createOperationalState()
  });
  assert(watchHandle.ownerRaw.includes('"pairHostKind":"watch"'), 'expected watch ownerRaw to carry pairHostKind');
  await releaseSessionLock(watchHandle, watchEffects);

  const wakeEffects = memoryLockEffects(root, 701, store);
  const wakeResult = await acquireSessionLockOrRequestWake(wakeEffects);
  if (wakeResult.kind !== 'acquired') throw new Error('Expected wake fixture lock acquisition');
  assert(wakeResult.handle.ownerRaw.includes('"pairHostKind":"wake"'), 'expected wake ownerRaw to carry pairHostKind');
  await releaseSessionLock(wakeResult.handle, wakeEffects);
}

export async function runPairHostKindSelfTests(root: string): Promise<void> {
  runParseSelfTests(root);
  await runWriteSelfTests(root);
}

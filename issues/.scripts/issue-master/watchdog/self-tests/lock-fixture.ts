#!/usr/bin/env bun

import * as path from 'path';
import type { SessionDeclaration } from '../../session-registry-model';
import type { LockDependencies, WatchdogLaunchScope } from '../watchdog-contract';
import type { WatchdogSelfTestContext } from './self-test-context';

export interface LockFixtureRequest {
  beforeConfirmReclaim?: () => void;
  existingOwnerRaw: string | null;
  existingReclaimRaw?: string;
  processStartedAtByPid: Map<number, string | undefined>;
  writeOwnerFails?: boolean;
}

export interface LockFixtureResult {
  dependencies: LockDependencies;
  removed(): number;
  replaceOwner(raw: string): void;
}

interface LockFixtureState {
  currentOwnerRaw: string | null;
  initialReclaimSeeded: boolean;
  present: boolean;
  reclaimClaims: Map<string, string>;
  requestFiles: Map<string, string>;
  removed: number;
}

function missingError(): NodeJS.ErrnoException {
  return Object.assign(new Error('missing'), { code: 'ENOENT' });
}

function createLockDependencies(request: LockFixtureRequest, state: LockFixtureState): LockDependencies {
  return {
    beforeConfirmReclaim: request.beforeConfirmReclaim,
    claimReclaim: (filePath: string, raw: string): boolean => {
      if (!state.initialReclaimSeeded) {
        state.initialReclaimSeeded = true;
        if (request.existingReclaimRaw !== undefined) state.reclaimClaims.set(filePath, request.existingReclaimRaw);
      }
      if (state.reclaimClaims.has(filePath)) return false;
      state.reclaimClaims.set(filePath, raw);
      return true;
    },
    createExclusive: (filePath: string, raw: string): boolean => {
      if (state.requestFiles.has(filePath)) return false;
      state.requestFiles.set(filePath, raw);
      return true;
    },
    listDirectory: (directory: string): readonly string[] =>
      [...state.requestFiles.keys()]
        .filter((filePath) => path.dirname(filePath) === directory)
        .map((filePath) => path.basename(filePath)),
    mkdir: (): void => {
      if (state.present) throw Object.assign(new Error('already exists'), { code: 'EEXIST' });
      state.present = true;
    },
    now: (): string => '2026-08-01T00:00:00.000Z',
    processStartedAt: (pid: number): string | undefined => request.processStartedAtByPid.get(pid),
    readText: (filePath: string): string => {
      if (path.basename(filePath) === 'owner.json') {
        if (!state.present || state.currentOwnerRaw === null) throw missingError();
        return state.currentOwnerRaw;
      }
      const raw = state.reclaimClaims.get(filePath);
      if (raw !== undefined) return raw;
      const requestRaw = state.requestFiles.get(filePath);
      if (requestRaw === undefined) throw missingError();
      return requestRaw;
    },
    removeDirectory: (): void => {
      state.removed += 1;
      state.present = false;
      state.currentOwnerRaw = null;
      state.reclaimClaims.clear();
    },
    removeFile: (filePath: string): void => {
      state.requestFiles.delete(filePath);
    },
    writeText: (_filePath: string, raw: string): void => {
      if (request.writeOwnerFails === true) throw new Error('owner write failed');
      state.currentOwnerRaw = raw;
      state.present = true;
    }
  };
}

export function createLockFixture(request: LockFixtureRequest): LockFixtureResult {
  const state: LockFixtureState = {
    currentOwnerRaw: request.existingOwnerRaw,
    initialReclaimSeeded: false,
    present: request.existingOwnerRaw !== null,
    reclaimClaims: new Map(),
    requestFiles: new Map(),
    removed: 0
  };
  return {
    dependencies: createLockDependencies(request, state),
    removed: (): number => state.removed,
    replaceOwner: (raw: string): void => {
      state.currentOwnerRaw = raw;
      state.present = true;
    }
  };
}

export function watchdogLaunchScope(context: WatchdogSelfTestContext, sessionId: string): WatchdogLaunchScope {
  return { ...context.scope, launchOwner: { kind: 'session-owned', sessionId } };
}

export function watchdogSessionDeclaration(sessionId: string): SessionDeclaration {
  return {
    claimantExecutable: 'claude',
    claimantPid: process.pid,
    claimantStartedAt: 'self-started',
    cwd: 'D:/repo',
    declaredAt: '2026-08-01T00:00:00.000Z',
    paneId: 'pane-watchdog',
    sessionId,
    workspaceId: 'ws'
  };
}

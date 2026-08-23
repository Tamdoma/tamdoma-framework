#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as path from 'node:path';
import { WATCH_WORKER_VERB } from './driver-model';

export type HostDeathRole = 'watch-supervisor' | 'watch-worker' | 'wake';

export type HostDeathKind = 'uncaught-exception' | 'unhandled-rejection' | 'worker-exit' | 'worker-launch-error';

export interface HostDeathRecord {
  timestamp: string;
  pid: number;
  role: HostDeathRole;
  argv: readonly string[];
  kind: HostDeathKind;
  message: string;
  stack: string | null;
  status: number | null;
  signal: string | null;
  runId: string | null;
  stderrPath: string | null;
}

export function hostDeathLogPath(execRoot: string): string {
  return path.join(execRoot, 'issues', 'run', 'pair-orchestrator', 'host-deaths.jsonl');
}

export function appendHostDeathRecord(execRoot: string, record: HostDeathRecord): void {
  const filePath = hostDeathLogPath(execRoot);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.appendFileSync(filePath, `${JSON.stringify(record)}\n`);
}

function fatalDeathRecord(role: HostDeathRole, kind: HostDeathKind, cause: Error): HostDeathRecord {
  return {
    timestamp: new Date().toISOString(),
    pid: process.pid,
    role,
    argv: process.argv.slice(2),
    kind,
    message: cause.message,
    stack: cause.stack ?? null,
    status: null,
    signal: null,
    runId: null,
    stderrPath: null
  };
}

// A detached host that dies with an exception has no pane and no captured stderr, so the crash cause
// evaporates with the process. These hooks are the last writer: append the evidence to the durable
// death log, echo it to whatever stderr exists, then exit nonzero.
export function installFatalEvidenceHooks(execRoot: string, role: HostDeathRole): void {
  const record = (kind: HostDeathKind, error: unknown): never => {
    const cause = error instanceof Error ? error : new Error(String(error));
    try {
      appendHostDeathRecord(execRoot, fatalDeathRecord(role, kind, cause));
    } catch (appendError) {
      console.error(`host-death-log append failed: ${String(appendError)}`);
    }
    console.error(cause);
    process.exit(1);
  };
  process.on('uncaughtException', (error): never => record('uncaught-exception', error));
  process.on('unhandledRejection', (error): never => record('unhandled-rejection', error));
}

const HOST_DEATH_ROLES_BY_VERB: Readonly<Record<string, HostDeathRole>> = {
  watch: 'watch-supervisor',
  [WATCH_WORKER_VERB]: 'watch-worker',
  wake: 'wake'
};

export function installFatalEvidenceHooksForVerb(verb: string, execRoot: string): void {
  const role = HOST_DEATH_ROLES_BY_VERB[verb];
  if (role !== undefined) installFatalEvidenceHooks(execRoot, role);
}

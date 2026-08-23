#!/usr/bin/env bun

import { runSpawnSync } from '../child-process';
import * as fs from 'fs';
import * as path from 'path';
import { parseWorktrees } from '../create-worktree';
import type { ReapGitEffects, ShellCandidate, ShellKillError, ShellReport } from './reap-model';

export type { ReapGitEffects } from './reap-model';

const HERDR_AGENT_STATUSES = ['idle', 'working', 'blocked', 'done', 'unknown'] as const;

type HerdrAgentStatus = (typeof HERDR_AGENT_STATUSES)[number];

export interface CommandResult {
  command: string;
  args: string[];
  status: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
}

export interface ReapBoundaryFailure {
  operation: string;
  args: string[];
  cwd: string;
  status: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
}

export class HerdrReadError extends Error {
  constructor(
    readonly failure: ReapBoundaryFailure,
    options?: ErrorOptions
  ) {
    super(`Herdr read failed ${JSON.stringify(failure)}`, options);
  }
}

export class ReapBoundaryError extends Error {
  constructor(
    readonly failure: ReapBoundaryFailure,
    options?: ErrorOptions
  ) {
    super(`Reap boundary failed ${JSON.stringify(failure)}`, options);
  }
}

export interface ReapHerdrSnapshot {
  tabs: Array<{ workspaceId: string; tabId: string; label: string }>;
  panes: Array<{ workspaceId: string; tabId: string; paneId: string }>;
  agents: Array<{
    workspaceId: string;
    tabId: string;
    paneId: string;
    runtimeKind: string;
    status: HerdrAgentStatus;
  }>;
}

type JsonObject = Record<string, unknown>;

function object(value: unknown, field: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error(`${field} must be an object`);
  return value as JsonObject;
}

function array(value: unknown, field: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${field} must be an array`);
  return value;
}

function string(record: JsonObject, key: string, field: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.length === 0) throw new Error(`${field}.${key} must be a non-empty string`);
  return value;
}

function number(record: JsonObject, key: string, field: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isInteger(value)) throw new Error(`${field}.${key} must be an integer`);
  return value;
}

function agentStatus(record: JsonObject, key: string, field: string): HerdrAgentStatus {
  const value = string(record, key, field);
  if (!HERDR_AGENT_STATUSES.some((status) => status === value))
    throw new Error(`${field}.${key} must be one of ${HERDR_AGENT_STATUSES.join(', ')}`);
  return value as HerdrAgentStatus;
}

function shellCandidate(value: unknown, field: string): ShellCandidate {
  const candidate = object(value, field);
  return {
    pid: number(candidate, 'pid', field),
    name: string(candidate, 'name', field),
    cwd: string(candidate, 'cwd', field),
    worktree: string(candidate, 'worktree', field)
  };
}

function shellKillError(value: unknown, field: string): ShellKillError {
  const error = object(value, field);
  return { pid: number(error, 'pid', field), error: string(error, 'error', field) };
}

export function parseShellReport(raw: string): ShellReport {
  const report = object(JSON.parse(raw) as unknown, 'shell report');
  return {
    repoRoot: string(report, 'repoRoot', 'shell report'),
    worktreeRoot: string(report, 'worktreeRoot', 'shell report'),
    liveWorktrees: array(report.liveWorktrees, 'shell report.liveWorktrees').map((value, index) => {
      if (typeof value !== 'string' || value.length === 0)
        throw new Error(`shell report.liveWorktrees[${index}] must be a non-empty string`);
      return value;
    }),
    candidates: array(report.candidates, 'shell report.candidates').map((value, index) =>
      shellCandidate(value, `shell report.candidates[${index}]`)
    ),
    killed: array(report.killed, 'shell report.killed').map((value, index) => {
      if (typeof value !== 'number' || !Number.isInteger(value))
        throw new Error(`shell report.killed[${index}] must be an integer`);
      return value;
    }),
    killErrors: array(report.killErrors, 'shell report.killErrors').map((value, index) =>
      shellKillError(value, `shell report.killErrors[${index}]`)
    )
  };
}

export function parseReapHerdrSnapshot(raw: string): ReapHerdrSnapshot {
  const envelope = object(JSON.parse(raw) as unknown, 'herdr snapshot');
  const result = object(envelope.result, 'herdr snapshot.result');
  if (result.type !== 'session_snapshot') throw new Error('herdr snapshot.result.type must be session_snapshot');
  const snapshot = object(result.snapshot, 'herdr snapshot.result.snapshot');
  const tabs = array(snapshot.tabs, 'herdr snapshot.tabs').map((value, index) => {
    const field = `herdr snapshot.tabs[${index}]`;
    const tab = object(value, field);
    return {
      workspaceId: string(tab, 'workspace_id', field),
      tabId: string(tab, 'tab_id', field),
      label: string(tab, 'label', field)
    };
  });
  const paneIds = array(snapshot.panes, 'herdr snapshot.panes').map((value, index) => {
    const field = `herdr snapshot.panes[${index}]`;
    return string(object(value, field), 'pane_id', field);
  });
  const panes = array(snapshot.layouts, 'herdr snapshot.layouts').flatMap((value, layoutIndex) => {
    const field = `herdr snapshot.layouts[${layoutIndex}]`;
    const layout = object(value, field);
    const workspaceId = string(layout, 'workspace_id', field);
    const tabId = string(layout, 'tab_id', field);
    return array(layout.panes, `${field}.panes`).map((paneValue, paneIndex) => ({
      workspaceId,
      tabId,
      paneId: string(object(paneValue, `${field}.panes[${paneIndex}]`), 'pane_id', `${field}.panes[${paneIndex}]`)
    }));
  });
  const layoutPaneIds = new Set(panes.map((pane) => pane.paneId));
  if (paneIds.some((paneId) => !layoutPaneIds.has(paneId)) || layoutPaneIds.size !== new Set(paneIds).size)
    throw new Error('herdr snapshot panes and layouts must describe the same pane identifiers');
  const agents = array(snapshot.agents, 'herdr snapshot.agents').map((value, index) => {
    const field = `herdr snapshot.agents[${index}]`;
    const agent = object(value, field);
    return {
      workspaceId: string(agent, 'workspace_id', field),
      tabId: string(agent, 'tab_id', field),
      paneId: string(agent, 'pane_id', field),
      runtimeKind: string(agent, 'agent', field),
      status: agentStatus(agent, 'agent_status', field)
    };
  });
  return { tabs, panes, agents };
}

export function executeCommand(command: string, args: string[], cwd: string): CommandResult {
  const result = runSpawnSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return { command, args, status: result.status, signal: result.signal, stdout: result.stdout, stderr: result.stderr };
}

export function requireCommand(command: string, args: string[], cwd: string): CommandResult {
  const result = executeCommand(command, args, cwd);
  if (result.status === 0) return result;
  throw new ReapBoundaryError({
    operation: command,
    args,
    cwd,
    status: result.status,
    signal: result.signal,
    stdout: result.stdout,
    stderr: result.stderr
  });
}

function observeWorktrees(controlRoot: string): ReturnType<typeof parseWorktrees> {
  const result = requireCommand('git', ['-C', controlRoot, 'worktree', 'list', '--porcelain'], controlRoot);
  try {
    return parseWorktrees(result.stdout);
  } catch (error) {
    throw new ReapBoundaryError(
      {
        operation: result.command,
        args: result.args,
        cwd: controlRoot,
        status: result.status,
        signal: result.signal,
        stdout: result.stdout,
        stderr: result.stderr
      },
      { cause: error }
    );
  }
}

function observeMergedBranches(controlRoot: string): Set<string> {
  const result = requireCommand(
    'git',
    ['-C', controlRoot, 'for-each-ref', '--merged', 'HEAD', '--format=%(refname:short)', 'refs/heads'],
    controlRoot
  );
  return new Set(result.stdout.split(/\r?\n/).filter((branch) => branch.length !== 0));
}

export const defaultReapGitEffects: ReapGitEffects = {
  readWorktrees: observeWorktrees,
  readMergedBranches: observeMergedBranches
};

type RunBoundaryCommand = (command: string, args: string[], cwd: string) => CommandResult;

export interface ShellAdapterOptions {
  execute: boolean;
  protectedWorktrees: string[];
}

export function runShellAdapter(
  controlRoot: string,
  script: string,
  options: ShellAdapterOptions,
  run: RunBoundaryCommand = requireCommand
): ShellReport {
  const resolvedScript = path.resolve(controlRoot, script);
  if (!fs.existsSync(resolvedScript) || !fs.statSync(resolvedScript).isFile())
    throw new ReapBoundaryError({
      operation: 'read-shell-adapter',
      args: [resolvedScript],
      cwd: controlRoot,
      status: null,
      signal: null,
      stdout: '',
      stderr: `Shell adapter does not exist or is not a file: ${resolvedScript}`
    });
  const args = [
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    resolvedScript,
    '-RepoRoot',
    controlRoot,
    '-ProtectedWorktreesJson',
    JSON.stringify(options.protectedWorktrees),
    ...(options.execute ? ['-Kill'] : [])
  ];
  const result = run('powershell', args, controlRoot);
  try {
    return parseShellReport(result.stdout);
  } catch (error) {
    throw new ReapBoundaryError(
      {
        operation: result.command,
        args: result.args,
        cwd: controlRoot,
        status: result.status,
        signal: result.signal,
        stdout: result.stdout,
        stderr: result.stderr
      },
      { cause: error }
    );
  }
}

export function readHerdrSnapshot(
  cwd: string,
  warn: (message: string) => void = console.warn,
  execute: (command: string, args: string[], cwd: string) => CommandResult = executeCommand
): ReapHerdrSnapshot {
  const read = (): ReapHerdrSnapshot => {
    const result = execute('herdr', ['api', 'snapshot'], cwd);
    const failure: ReapBoundaryFailure = {
      operation: result.command,
      args: result.args,
      cwd,
      status: result.status,
      signal: result.signal,
      stdout: result.stdout,
      stderr: result.stderr
    };
    if (result.status !== 0) throw new HerdrReadError(failure);
    try {
      return parseReapHerdrSnapshot(result.stdout);
    } catch (error) {
      throw new HerdrReadError(failure, { cause: error });
    }
  };
  try {
    return read();
  } catch (error) {
    if (!(error instanceof HerdrReadError)) throw error;
    warn(
      JSON.stringify({
        event: 'reap-herdr-read-retry',
        attempt: 1,
        ...error.failure,
        error: error.cause instanceof Error ? error.cause.message : undefined
      })
    );
    return read();
  }
}

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import type { AgentStatus } from '../pair-orchestrator';
import {
  CommandExecutionError,
  type CommandRequest,
  type CommandResult,
  type DirectoryEntry,
  type HostEffects
} from './pane-host';
import { runCli as runNudgePaneCli } from './pane-runner';
import { WATCHER_TAB_LABEL, transcriptRoot } from './pane-selector';

function rejectUnexpectedSelfTest(): Promise<void> {
  return Promise.reject(new Error('Unexpected self-test dispatch from a non-self-test characterization'));
}

export const FIXTURE_WORKSPACE_ID = 'workspace-1';

export function runCli(
  argv: readonly string[],
  execRoot: string,
  effects: HostEffects,
  env: NodeJS.ProcessEnv = { HERDR_WORKSPACE_ID: FIXTURE_WORKSPACE_ID }
): Promise<number> {
  return runNudgePaneCli(rejectUnexpectedSelfTest, { argv, execRoot, effects, env });
}

export function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

export function assertIncludes(haystack: string, needle: string, message: string): void {
  assert(haystack.includes(needle), `${message}; missing ${needle}`);
}

export interface FixtureContext {
  root: string;
  home: string;
  calls: CommandRequest[];
  stdout: string[];
  stderr: string[];
  fsReads: number;
  effects: HostEffects;
}

interface FixtureOptions {
  snapshotRaw: string;
  watcherText?: string;
  composerText?: string;
  promptRaw?: string;
  failures?: Readonly<Record<string, CommandExecutionError>>;
  withTranscriptRoot?: boolean;
  listDirectoryFailure?: Error;
}

export function snapshotFixture(
  agents: readonly SnapshotAgentFixture[],
  tabs: readonly SnapshotTabFixture[],
  layouts: readonly SnapshotLayoutFixture[]
): string {
  const paneIds = [
    ...new Set([
      ...agents.map((agent) => agent.paneId),
      ...layouts.flatMap((layout) => layout.panes.map((pane) => pane.paneId))
    ])
  ];
  return JSON.stringify({
    id: 'fixture-snapshot',
    result: {
      type: 'session_snapshot',
      snapshot: {
        protocol: 1,
        version: 'fixture',
        panes: paneIds.map((paneId) => ({ pane_id: paneId })),
        agents: agents.map((agent, index) => ({
          agent: agent.agent,
          agent_session: { value: agent.sessionId },
          agent_status: agent.status,
          cwd: 'D:\\repo',
          pane_id: agent.paneId,
          tab_id: agent.tabId,
          workspace_id: agent.workspaceId ?? FIXTURE_WORKSPACE_ID,
          revision: index + 1,
          state_change_seq: index + 11
        })),
        tabs: tabs.map((tab) => ({
          tab_id: tab.tabId,
          workspace_id: tab.workspaceId ?? FIXTURE_WORKSPACE_ID,
          label: tab.label
        })),
        layouts: layouts.map((layout) => ({
          tab_id: layout.tabId,
          workspace_id: layout.workspaceId ?? FIXTURE_WORKSPACE_ID,
          panes: layout.panes.map((pane, index) => ({
            pane_id: pane.paneId,
            rect: { x: index * 50, y: 0, width: 40, height: 10 }
          }))
        }))
      }
    }
  });
}

interface SnapshotAgentFixture {
  paneId: string;
  tabId: string;
  sessionId: string;
  agent: string;
  status: AgentStatus;
  workspaceId?: string;
}

interface SnapshotTabFixture {
  tabId: string;
  label: string;
  workspaceId?: string;
}

interface SnapshotLayoutFixture {
  tabId: string;
  panes: readonly { paneId: string }[];
  workspaceId?: string;
}

export function standardSnapshot(status = 'idle' as AgentStatus, secondPi: SnapshotAgentFixture | null = null): string {
  const agents: SnapshotAgentFixture[] = [
    { paneId: 'pi-pane', tabId: 'pair-tab', sessionId: 'pi-session', agent: 'pi', status }
  ];
  if (secondPi !== null) agents.push(secondPi);
  return snapshotFixture(
    agents,
    [
      { tabId: 'pair-tab', label: 'alpha' },
      ...(secondPi === null
        ? []
        : [{ tabId: secondPi.tabId, label: secondPi.tabId === 'pair-tab-2' ? 'alpha-2' : 'beta' }]),
      { tabId: 'watcher-tab', label: WATCHER_TAB_LABEL }
    ],
    [
      { tabId: 'watcher-tab', panes: [{ paneId: 'watcher-pane' }] },
      ...(secondPi === null ? [] : [{ tabId: secondPi.tabId, panes: [{ paneId: secondPi.paneId }] }])
    ]
  );
}

export function twoWorkspaceSnapshot(): string {
  return snapshotFixture(
    [
      { paneId: 'pi-pane', tabId: 'pair-tab', sessionId: 'pi-session', agent: 'pi', status: 'idle' },
      {
        paneId: 'foreign-pi',
        tabId: 'foreign-tab',
        sessionId: 'foreign-session',
        agent: 'pi',
        status: 'idle',
        workspaceId: 'workspace-2'
      }
    ],
    [
      { tabId: 'pair-tab', label: 'alpha' },
      { tabId: 'foreign-tab', label: 'alpha-2', workspaceId: 'workspace-2' },
      { tabId: 'watcher-tab', label: WATCHER_TAB_LABEL },
      { tabId: 'foreign-watcher-tab', label: WATCHER_TAB_LABEL, workspaceId: 'workspace-2' }
    ],
    [
      { tabId: 'watcher-tab', panes: [{ paneId: 'watcher-pane' }] },
      { tabId: 'foreign-watcher-tab', panes: [{ paneId: 'foreign-watcher-pane' }], workspaceId: 'workspace-2' }
    ]
  );
}

export function fixtureError(
  request: CommandRequest,
  reason: string,
  options: { stdout?: string; stderr?: string; exitStatus?: number } = {}
): CommandExecutionError {
  return new CommandExecutionError(request, {
    exitStatus: options.exitStatus ?? 1,
    stdout: options.stdout ?? '',
    stderr: options.stderr ?? 'fixture failure',
    reason
  });
}

function fixtureCommandResult(request: CommandRequest, options: FixtureOptions): CommandResult {
  switch (request.args.slice(0, 2).join(' ')) {
    case 'api snapshot':
      return { exitStatus: 0, stdout: options.snapshotRaw, stderr: '' };
    case 'pane read':
      return {
        exitStatus: 0,
        stdout:
          request.args[2] === 'watcher-pane'
            ? (options.watcherText ?? '')
            : (options.composerText ?? '──────────\n❯\n──────────'),
        stderr: ''
      };
    case 'agent prompt':
      return {
        exitStatus: 0,
        stdout: options.promptRaw ?? JSON.stringify({ result: { agent: { agent_status: 'working' } } }),
        stderr: ''
      };
  }
  throw new Error(`Unexpected fixture command ${request.args.join(' ')}`);
}

function executeFixtureCommand(
  request: CommandRequest,
  options: FixtureOptions,
  calls: CommandRequest[]
): Promise<CommandResult> {
  return Promise.resolve().then(() => {
    calls.push(request);
    const failure = options.failures?.[request.args.slice(0, 2).join(' ')];
    if (failure !== undefined) throw failure;
    return fixtureCommandResult(request, options);
  });
}

export function createFixtureContext(options: FixtureOptions): FixtureContext {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nudge-pane-'));
  const home = path.join(root, 'home');
  fs.mkdirSync(home, { recursive: true });
  if (options.withTranscriptRoot !== false) fs.mkdirSync(transcriptRoot(home), { recursive: true });
  const calls: CommandRequest[] = [];
  const stdout: string[] = [];
  const stderr: string[] = [];
  let fsReads = 0;
  const effects: HostEffects = {
    execute: (request: CommandRequest): Promise<CommandResult> => executeFixtureCommand(request, options, calls),
    pathExists: (targetPath: string): Promise<boolean> => Promise.resolve().then(() => fs.existsSync(targetPath)),
    listDirectory: async (directory: string): Promise<readonly DirectoryEntry[]> => {
      fsReads += 1;
      if (options.listDirectoryFailure !== undefined) throw options.listDirectoryFailure;
      const entries = await fs.promises.readdir(directory, { withFileTypes: true });
      return entries.map((entry) => ({
        name: entry.name,
        kind: entry.isFile() ? 'file' : entry.isDirectory() ? 'directory' : 'other'
      }));
    },
    homeDirectory: home,
    now: (): string => '2026-07-29T12:00:00.000Z',
    writeStdout: (line: string): void => {
      stdout.push(line);
    },
    writeStderr: (line: string): void => {
      stderr.push(line);
    }
  };
  return {
    root,
    home,
    calls,
    stdout,
    stderr,
    get fsReads() {
      return fsReads;
    },
    effects
  };
}

export function cleanupFixture(context: FixtureContext): void {
  fs.rmSync(context.root, { recursive: true, force: true });
}

export function commandKinds(calls: readonly CommandRequest[]): string[] {
  return calls.map((call) => call.args.slice(0, 2).join(' '));
}

export function sendCount(calls: readonly CommandRequest[], verb: 'send-text' | 'send-keys'): number {
  return calls.filter((call) => call.args[0] === 'pane' && call.args[1] === verb).length;
}

export function agentPromptCount(calls: readonly CommandRequest[]): number {
  return calls.filter((call) => call.args[0] === 'agent' && call.args[1] === 'prompt').length;
}

export function assertNoPaneRun(calls: readonly CommandRequest[]): void {
  assert(
    calls.every((call) => !(call.args[0] === 'pane' && call.args[1] === 'run')),
    'Executable command construction must never use pane run'
  );
}

export function createTranscript(home: string, relativePath: string): void {
  const fullPath = path.join(transcriptRoot(home), relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, 'fixture\n', 'utf8');
}

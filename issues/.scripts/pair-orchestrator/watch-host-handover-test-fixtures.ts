import * as path from 'path';
import type { CurrentLockOwner } from './adoption-lock-policy';
import type { CommandRequest } from './command-boundaries';
import type { CommandResult } from './diagnostics-rendering';

export function pairHandoverSnapshotRaw(root: string, sessionId = 'session-new'): string {
  return JSON.stringify({
    id: 'pair-handover-fixture',
    result: {
      type: 'session_snapshot',
      snapshot: {
        agents: [
          {
            agent: 'claude',
            agent_session: { value: sessionId },
            agent_status: 'idle',
            cwd: root,
            pane_id: 'pane-driver',
            revision: 1,
            state_change_seq: 1,
            tab_id: 'tab-driver',
            workspace_id: 'workspace-1'
          }
        ],
        tabs: [],
        layouts: [],
        panes: [{ pane_id: 'pane-driver' }],
        protocol: 17,
        version: 'fixture'
      }
    }
  });
}

export function incumbentPairOwner(root: string): CurrentLockOwner {
  return {
    pid: 903,
    startedAt: 'start-903',
    sessionName: 'fixture',
    socketPath: path.join(root, 'sessions', 'fixture', 'herdr.sock'),
    workspaceId: 'workspace-1',
    execRoot: root.replaceAll('\\', '/'),
    diagnosticsRunId: null,
    pairHostKind: 'watch',
    paneId: 'pane-driver',
    ownership: { kind: 'session-owned', sessionId: 'session-old' }
  };
}

function commandHas(request: CommandRequest, command: string, argument: string): boolean {
  return request.command === command && request.args.includes(argument);
}

export function commonWatchHostCommand(
  request: CommandRequest,
  root: string,
  onPairTargets: () => void
): CommandResult {
  if (commandHas(request, 'bun', 'status-migrate-all')) return { exitStatus: 0, stdout: '{"results":[]}', stderr: '' };
  if (commandHas(request, 'bun', 'pair-targets')) {
    onPairTargets();
    return { exitStatus: 0, stdout: '[]', stderr: '' };
  }
  if (commandHas(request, 'git', 'worktree'))
    return { exitStatus: 0, stdout: `worktree ${root}\nHEAD ${'a'.repeat(40)}\n`, stderr: '' };
  if (commandHas(request, 'git', 'rev-parse')) return { exitStatus: 0, stdout: `${'a'.repeat(40)}\n`, stderr: '' };
  if (request.args.slice(0, 2).join(' ') === 'notification show') return { exitStatus: 0, stdout: '', stderr: '' };
  throw new Error(`unexpected pair handover command ${JSON.stringify(request)}`);
}

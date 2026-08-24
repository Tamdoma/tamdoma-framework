#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  evaluateWatchdog,
  parseLivenessState,
  renderLivenessState,
  withCommittedTransport,
  withDeliveredTransport,
  type BoardObservation,
  type LivenessState
} from '../../../issue-master-liveness';
import { runSessionStart, type SessionStartDependencies } from '../../../issue-master-session-start';
import { type ContextMetric } from '../../../issue-master-session-rotation';
import { readSessionDeclarations, writeSessionDeclaration } from '../../session-registry-persistence';
import type { ClaimantProcess } from '../../session-registry-model';
import { assert, runCommand } from '../watchdog-contract';
import { parseRunStatusRead } from '../../liveness-boundaries';
import { observeBoard } from '../../liveness-observation';
import { nextState } from '../../liveness-policy';
import { parseReconcileState } from '../../reconcile';
import type { WatchdogSelfTestContext } from './self-test-context';

export type ObservationEffects = NonNullable<Parameters<typeof observeBoard>[3]>;
export type TargetStatusRead = ReturnType<ObservationEffects['readTargetStatus']>;

export type ReturnTypeValue = {
  committedPrevious: LivenessState;
  deadmanPrevious: LivenessState;
  deliveredPrevious: LivenessState;
  thresholdMetric: ContextMetric;
  thresholdState: LivenessState;
};

interface PrimaryIncidentFixture {
  effects: ObservationEffects;
  root: string;
}

function primaryIncidentSessionStartDependencies(root: string, claimant: ClaimantProcess): SessionStartDependencies {
  return {
    reconcileLanes: (): void => {},
    activate: () => ({
      kind: 'active',
      controlRoot: root,
      config: {
        branch_prefix: 'worktree-',
        grounding: 'none',
        issues_root: 'issues',
        scripts_dir: 'issues/.scripts',
        worktree_root: 'issues/worktrees'
      }
    }),
    captureClaimant: () => claimant,
    isIssueMasterTuple: () => true,
    listRootFiles: () => ['HANDOFF-2026-08-01-session1.md'],
    now: () => Date.parse('2026-08-01T00:01:00.000Z'),
    pathExists: () => true,
    readRotation: () => ({
      addingCommit: 'adding-commit',
      baselineHead: 'base',
      clearCommand: '/clear',
      heldEvaluations: 0,
      clearRequestedAt: '2026-08-01T00:00:50.000Z',
      deadlineAt: '2026-08-01T00:20:00.000Z',
      expectedPath: 'HANDOFF-2026-08-01-session1.md',
      kind: 'clear-requested',
      observedHead: 'head',
      predecessorPath: 'HANDOFF-2026-07-31-session9.md',
      requestedAt: '2026-08-01T00:00:00.000Z',
      sourcePaneId: 'pane-im',
      sourceSessionId: 'predecessor',
      verifiedAt: '2026-08-01T00:00:40.000Z'
    }),
    warn: () => {},
    recordOperatorClear: (): void => {},
    writeDeclaration: writeSessionDeclaration
  };
}

function primaryIncidentEffects(
  context: WatchdogSelfTestContext,
  root: string,
  claimant: ClaimantProcess
): ObservationEffects {
  return {
    now: () => '2026-08-01T00:01:01.000Z',
    observeClaimantProcesses: () => [claimant],
    readSessionDeclarations: (tuple) => readSessionDeclarations(root, tuple),
    readTargetStatus: () => null,
    readText: (filePath) => fs.readFileSync(filePath, 'utf8'),
    resolveGitRoot: () => root,
    resolveProcessCwd: () => root,
    runHerdr: (args) => {
      if (args.join(' ') === 'api snapshot')
        return context.snapshotRaw({ cwd: root, sessionId: 'predecessor', status: 'idle' });
      throw new Error(`unexpected primary-incident observation command ${args.join(' ')}`);
    }
  };
}

export function createPrimaryIncident(context: WatchdogSelfTestContext): PrimaryIncidentFixture {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-primary-incident-'));
  assert(
    Bun.spawnSync({ cmd: ['git', 'init'], cwd: root, windowsHide: true }).exitCode === 0,
    'expected incident git initialization'
  );
  fs.mkdirSync(path.join(root, 'issues'));
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
    'utf8'
  );
  const claimant: ClaimantProcess = { executable: 'claude', pid: 42, startedAt: '2026-08-01T00:00:00.000Z' };
  writeSessionDeclaration(
    root,
    {
      claimantExecutable: claimant.executable,
      claimantPid: claimant.pid,
      claimantStartedAt: claimant.startedAt,
      cwd: root,
      declaredAt: '2026-08-01T00:00:00.000Z',
      paneId: 'pane-im',
      sessionId: 'predecessor',
      workspaceId: 'ws'
    },
    1_000
  );
  const output = runSessionStart(
    JSON.stringify({ cwd: root, hook_event_name: 'SessionStart', session_id: 'successor', source: 'clear' }),
    { HERDR_PANE_ID: 'pane-im', HERDR_WORKSPACE_ID: 'ws' },
    primaryIncidentSessionStartDependencies(root, claimant)
  );
  assert(output.includes('Verified successor handoff'), 'expected clear hook to register the verified successor');
  const ownershipPath = path.join(root, 'issues', 'run', 'issue-master', 'ownership.json');
  fs.mkdirSync(path.dirname(ownershipPath), { recursive: true });
  fs.writeFileSync(ownershipPath, '{not-json', 'utf8');
  return { effects: primaryIncidentEffects(context, root, claimant), root };
}

export function createTransportStates(context: WatchdogSelfTestContext): ReturnTypeValue {
  const wakeEvaluation = evaluateWatchdog(null, context.wakeObservation(), Date.parse('2026-08-01T00:00:00.000Z'));
  assert(wakeEvaluation.kind === 'wake-pane', 'expected wake fixture');
  const committedPrevious = withCommittedTransport(wakeEvaluation.nextState, {
    actionFingerprint: wakeEvaluation.actionFingerprint,
    committedAt: '2026-08-01T00:00:01.000Z',
    prompt: wakeEvaluation.prompt,
    reason: wakeEvaluation.reason,
    workspaceId: 'ws'
  });
  const deliveredPrevious = withDeliveredTransport(committedPrevious, {
    actionFingerprint: wakeEvaluation.actionFingerprint,
    committedAt: '2026-08-01T00:00:01.000Z',
    deliveredAt: '2026-08-01T00:00:02.000Z',
    prompt: wakeEvaluation.prompt,
    reason: wakeEvaluation.reason,
    workspaceId: 'ws'
  });
  const deadmanPrevious = parseLivenessState(
    renderLivenessState({
      ...context.makeState(),
      observedAt: '2026-08-01T00:30:00.000Z',
      lanes: {
        ...context.makeState().lanes,
        ws: {
          ...context.makeState().lanes.ws,
          lastActivityAt: '2026-08-01T00:00:00.000Z',
          transport: { dueAt: '2026-08-01T00:30:00.000Z', kind: 'latched-deadman', sessionId: 'session-im' }
        }
      }
    }),
    'deadman previous'
  );
  const thresholdState = context.makeState();
  const thresholdMetric: ContextMetric = {
    contextWindow: {
      contextWindowSize: 200_000,
      totalInputTokens: 150_000,
      totalOutputTokens: 1_000,
      usedPercentage: 75
    },
    sessionId: 'session-im',
    updatedAt: '2026-08-01T00:00:00.000Z'
  };
  return { committedPrevious, deadmanPrevious, deliveredPrevious, thresholdMetric, thresholdState };
}

export function twoWorkspaceWakeObservation(context: WatchdogSelfTestContext): BoardObservation {
  const base = context.wakeObservation();
  const lane = base.lanes.ws;
  if (lane.identity.kind !== 'selected') throw new Error('expected selected wake fixture identity');
  const declaration = lane.identity.declaration;
  const workspaceLane = (workspaceId: string, paneId: string, sessionId: string) => ({
    ...lane,
    identity: {
      kind: 'selected' as const,
      declaration: { ...declaration, workspaceId, paneId, sessionId }
    },
    issueMaster: {
      ...lane.issueMaster,
      paneId,
      sessionId,
      tabId: `tab-${workspaceId}`
    }
  });
  return {
    ...base,
    lanes: {
      'workspace-a': workspaceLane('workspace-a', 'pane-a', 'session-a'),
      'workspace-b': workspaceLane('workspace-b', 'pane-b', 'session-b')
    }
  };
}

function writeObservationTarget(root: string, slug: string): void {
  const targetRoot = path.join(root, 'issues', 'open', slug);
  for (const phase of ['planning', 'implementation']) {
    fs.mkdirSync(path.join(targetRoot, phase), { recursive: true });
    for (const file of ['a.md', 'b.md', 'plan.md']) {
      fs.writeFileSync(path.join(targetRoot, phase, file), `# ${slug} ${phase} ${file}\n`, 'utf8');
    }
  }
  fs.writeFileSync(
    path.join(targetRoot, 'state.yaml'),
    `slug: ${slug}\nphase: I-ready\ncreated: '2026-08-01T00:00:00.000Z'\n`,
    'utf8'
  );
  fs.writeFileSync(
    path.join(targetRoot, 'pair.yaml'),
    `b:\n  runtime: pi\n  tab_id: tab-${slug}\n  workspace_id: ws\n  pane_id: pane-${slug}\n  session_id: session-${slug}\n  model: fixture\n  role: implementer\n`,
    'utf8'
  );
}

export function initializeObservationRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'watchdog-containment-'));
  runCommand({ args: ['init'], command: 'git', cwd: root, timeoutMs: 10_000 });
  fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
    'utf8'
  );
  return root;
}

export function configureObservationFixture(root: string): void {
  fs.appendFileSync(
    path.join(root, 'issues', 'config.yaml'),
    `orchestrator:\n  enabled: false\n  issue_master_context_threshold: 150000\n  checkpoint_context_threshold:\n    claude: 120000\n  gates:\n    merge: auto-drain\n  prompts:\n    implementation_execute: '{skill} {target_path}'\n  grammar:\n    pi:\n      invocation: '/{skill}'\n      clear_command: '/clear'\n`,
    'utf8'
  );
  writeObservationTarget(root, 'broken');
  writeObservationTarget(root, 'healthy');
}

export function assertDMergeTargetReachesReconciler(root: string, effects: ObservationEffects): void {
  const statePath = path.join(root, 'issues', 'open', 'healthy', 'state.yaml');
  fs.writeFileSync(statePath, "slug: healthy\nphase: D-merge\ncreated: '2026-08-01T00:00:00.000Z'\n", 'utf8');
  try {
    const observation = observeBoard(root, 'ws', null, {
      ...effects,
      readTargetStatus: (target): TargetStatusRead => {
        const slug = target.target === 'issue' ? target.slug : target.leaf;
        return slug === 'healthy'
          ? {
              slug,
              phase: 'D-merge',
              runStatusFilePath: 'issues/open/healthy/run-status.yaml',
              statusState: 'present',
              status: {
                kind: 'versioned-v2',
                protocol: 'completion-records/v2',
                next_step: 'merge.execute',
                records: {},
                merge_verdicts: { a: 'merge-ready', b: 'merge-ready' }
              },
              terminalSentence: 'merge.execute complete'
            }
          : currentStatus(slug);
      }
    });
    const target = observation.targets.find((entry) => entry.targetPath === 'healthy');
    assert(target?.phase === 'D-merge', 'expected the production board collector to retain D-merge targets');
    assert(
      parseReconcileState(nextState(null, observation).extensions).differences.some(
        (entry) => entry.kind === 'merge-ready' && entry.target_path === 'healthy'
      ),
      'expected a collected D-merge target to reach the reconcile merge-ready path'
    );
  } finally {
    fs.writeFileSync(statePath, "slug: healthy\nphase: I-ready\ncreated: '2026-08-01T00:00:00.000Z'\n", 'utf8');
  }
}

export function currentStatus(slug: string): TargetStatusRead {
  return {
    slug,
    phase: 'I-ready',
    runStatusFilePath: `issues/open/${slug}/run-status.yaml`,
    statusState: 'present',
    status: {
      kind: 'versioned-v2',
      protocol: 'completion-records/v2',
      next_step: 'implementation.execute',
      records: {}
    },
    terminalSentence: 'implementation.execute complete'
  };
}

function malformedStatus(slug: string): TargetStatusRead {
  return parseRunStatusRead(
    JSON.stringify({
      slug,
      phase: 'I-ready',
      runStatusFilePath: `issues/open/${slug}/run-status.yaml`,
      verdict: 'malformed',
      drivable: false,
      remedy: { action: 'repair' },
      diagnostic: { field: 'protocol', message: 'expected completion-records/v2' }
    }),
    `${slug} malformed fixture`
  );
}

export function pollHerdr(context: WatchdogSelfTestContext, root: string): (args: readonly string[]) => string {
  let snapshots = 0;
  return (args: readonly string[]): string => {
    if (args.join(' ') === 'api snapshot') {
      snapshots += 1;
      return context.snapshotRaw({ cwd: root, status: snapshots >= 2 ? 'working' : 'idle' });
    }
    if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
    throw new Error(`unexpected containment command ${args.join(' ')}`);
  };
}

interface ContainmentEffectsRequest {
  context: WatchdogSelfTestContext;
  mode: { observedAt: string; repaired: boolean };
  readPaths: string[];
  root: string;
  statusReads: Map<string, number>;
}

export function containmentObservationEffects(request: ContainmentEffectsRequest): ObservationEffects {
  return {
    now: (): string => request.mode.observedAt,
    observeClaimantProcesses: () => [{ executable: 'claude', pid: 42, startedAt: '2026-08-01T00:00:00.000Z' }],
    readSessionDeclarations: (tuple) => readSessionDeclarations(request.root, tuple),
    readText: (filePath: string): string => {
      request.readPaths.push(filePath);
      return fs.readFileSync(filePath, 'utf8');
    },
    readTargetStatus: (target): TargetStatusRead => {
      const slug = target.target === 'issue' ? target.slug : target.leaf;
      request.statusReads.set(slug, (request.statusReads.get(slug) ?? 0) + 1);
      return slug === 'broken' && !request.mode.repaired ? malformedStatus(slug) : currentStatus(slug);
    },
    resolveGitRoot: (): string => request.root,
    resolveProcessCwd: (): string => request.root,
    runHerdr: (args): string => {
      if (args.join(' ') === 'api snapshot') return request.context.snapshotRaw({ cwd: request.root, status: 'idle' });
      throw new Error(`unexpected observation command ${args.join(' ')}`);
    }
  };
}

export function twoWorkspaceWorkingSnapshot(): string {
  const agents = [
    { workspaceId: 'workspace-a', paneId: 'pane-a', sessionId: 'session-a', status: 'idle' },
    { workspaceId: 'workspace-b', paneId: 'pane-b', sessionId: 'session-b', status: 'working' }
  ];
  return JSON.stringify({
    id: '1',
    result: {
      snapshot: {
        agents: agents.map((agent) => ({
          agent: 'claude',
          agent_session: { value: agent.sessionId },
          agent_status: agent.status,
          cwd: 'D:/repo',
          pane_id: agent.paneId,
          revision: agent.status === 'working' ? 2 : 1,
          state_change_seq: agent.status === 'working' ? 2 : 1,
          tab_id: `tab-${agent.workspaceId}`,
          workspace_id: agent.workspaceId
        })),
        layouts: agents.map((agent) => ({
          panes: [{ pane_id: agent.paneId, rect: { height: 1, width: 1, x: 0, y: 0 } }],
          tab_id: `tab-${agent.workspaceId}`,
          workspace_id: agent.workspaceId
        })),
        panes: agents.map((agent) => ({ pane_id: agent.paneId })),
        protocol: 1,
        tabs: agents.map((agent) => ({
          label: 'ISSUE-MASTER',
          tab_id: `tab-${agent.workspaceId}`,
          workspace_id: agent.workspaceId
        })),
        version: '1'
      },
      type: 'session_snapshot'
    }
  });
}

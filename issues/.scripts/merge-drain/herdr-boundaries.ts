#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesConfig } from '../lifecycle.ts';
import type { TargetReapResult } from '../reap-contract.ts';
import type { MergeEligibilityDecision, PostconditionClassification } from './merge-drain-model';
import type { DrainTemplates, FreshEligibility, JsonValue, MergeLockOwner, TemplateRenderValues } from './merge-policy';
import {
  PLACEHOLDER_PATTERN,
  jsonArray,
  jsonNumber,
  jsonObject,
  jsonString,
  parseJson,
  validateDrainTemplateValues
} from './merge-policy';

export function validateDrainTemplates(config: IssuesConfig): DrainTemplates {
  const prompts = config.orchestrator?.prompts;
  if (prompts === undefined)
    throw new Error('Expected orchestrator.prompts with merge.execute and merge.shared-logic-hold');
  const mergeExecute = prompts['merge.execute'];
  const sharedLogicHold = prompts['merge.shared-logic-hold'];
  if (mergeExecute === undefined || sharedLogicHold === undefined) {
    throw new Error('Expected orchestrator.prompts.merge.execute and orchestrator.prompts.merge.shared-logic-hold');
  }
  return validateDrainTemplateValues({ mergeExecute, sharedLogicHold });
}

export function renderDrainTemplate(template: string, values: TemplateRenderValues): string {
  const rendered = template.replace(
    PLACEHOLDER_PATTERN,
    (_placeholder, key: string) => values[key as keyof TemplateRenderValues]
  );
  if (/\{[a-z][a-z0-9_.-]*\}/.test(rendered)) {
    throw new Error(`Unresolved drain template placeholder ${JSON.stringify({ rendered })}`);
  }
  return rendered;
}

export interface HerdrAgent {
  runtime: string;
  sessionId: string;
  paneId: string;
  tabId: string;
  workspaceId: string;
  cwd: string;
  status: 'idle' | 'working' | 'blocked' | 'done' | 'unknown';
}

export interface HerdrLayoutPane {
  paneId: string;
}

export interface HerdrPane {
  paneId: string;
  tabId: string;
  workspaceId: string;
  cwd: string;
}

export interface HerdrLayout {
  tabId: string;
  workspaceId: string;
  panes: readonly HerdrLayoutPane[];
}

export interface HerdrTab {
  tabId: string;
  workspaceId: string;
  label: string;
}

export interface HerdrSnapshot {
  protocol: number;
  version: string;
  agents: readonly HerdrAgent[];
  layouts: readonly HerdrLayout[];
  panes: readonly HerdrPane[];
  tabs: readonly HerdrTab[];
}

export const HERDR_STATUSES = ['idle', 'working', 'blocked', 'done', 'unknown'] as const;

export function herdrStatus(value: JsonValue, field: string): HerdrAgent['status'] {
  const status = jsonString(value, field);
  if ((HERDR_STATUSES as readonly string[]).includes(status)) return status as HerdrAgent['status'];
  throw new Error(`Expected ${field} to be one of ${HERDR_STATUSES.join(', ')}`);
}

export function parseHerdrSnapshot(raw: string): HerdrSnapshot {
  const envelope = jsonObject(parseJson(raw, 'herdr api snapshot'), 'herdr api snapshot');
  const result = jsonObject(envelope.result, 'herdr api snapshot.result');
  if (jsonString(result.type, 'herdr api snapshot.result.type') !== 'session_snapshot') {
    throw new Error('Expected herdr api snapshot.result.type to be session_snapshot');
  }
  const snapshot = jsonObject(result.snapshot, 'herdr api snapshot.result.snapshot');
  return {
    protocol: jsonNumber(snapshot.protocol, 'herdr api snapshot.result.snapshot.protocol'),
    version: jsonString(snapshot.version, 'herdr api snapshot.result.snapshot.version'),
    agents: jsonArray(snapshot.agents, 'herdr api snapshot.result.snapshot.agents').flatMap((value, index) => {
      const agent = jsonObject(value, `herdr api snapshot.result.snapshot.agents[${index}]`);
      // pi agents publish agent_session: null; they carry no addressable session and can never be the merger.
      if (agent.agent_session === null || agent.agent_session === undefined) return [];
      const session = jsonObject(
        agent.agent_session,
        `herdr api snapshot.result.snapshot.agents[${index}].agent_session`
      );
      const sessionId = jsonString(
        session.value,
        `herdr api snapshot.result.snapshot.agents[${index}].agent_session.value`
      );
      if (sessionId.length === 0)
        throw new Error(
          `Expected herdr api snapshot.result.snapshot.agents[${index}].agent_session.value to be non-empty`
        );
      return {
        runtime: jsonString(agent.agent, `herdr api snapshot.result.snapshot.agents[${index}].agent`),
        sessionId,
        paneId: jsonString(agent.pane_id, `herdr api snapshot.result.snapshot.agents[${index}].pane_id`),
        tabId: jsonString(agent.tab_id, `herdr api snapshot.result.snapshot.agents[${index}].tab_id`),
        workspaceId: jsonString(agent.workspace_id, `herdr api snapshot.result.snapshot.agents[${index}].workspace_id`),
        cwd: jsonString(agent.cwd, `herdr api snapshot.result.snapshot.agents[${index}].cwd`),
        status: herdrStatus(agent.agent_status, `herdr api snapshot.result.snapshot.agents[${index}].agent_status`)
      };
    }),
    panes: jsonArray(snapshot.panes, 'herdr api snapshot.result.snapshot.panes').map((value, index) => {
      const pane = jsonObject(value, `herdr api snapshot.result.snapshot.panes[${index}]`);
      return {
        paneId: jsonString(pane.pane_id, `herdr api snapshot.result.snapshot.panes[${index}].pane_id`),
        tabId: jsonString(pane.tab_id, `herdr api snapshot.result.snapshot.panes[${index}].tab_id`),
        workspaceId: jsonString(pane.workspace_id, `herdr api snapshot.result.snapshot.panes[${index}].workspace_id`),
        cwd: jsonString(pane.cwd, `herdr api snapshot.result.snapshot.panes[${index}].cwd`)
      };
    }),
    layouts: jsonArray(snapshot.layouts, 'herdr api snapshot.result.snapshot.layouts').map((value, index) => {
      const layout = jsonObject(value, `herdr api snapshot.result.snapshot.layouts[${index}]`);
      return {
        tabId: jsonString(layout.tab_id, `herdr api snapshot.result.snapshot.layouts[${index}].tab_id`),
        workspaceId: jsonString(
          layout.workspace_id,
          `herdr api snapshot.result.snapshot.layouts[${index}].workspace_id`
        ),
        panes: jsonArray(layout.panes, `herdr api snapshot.result.snapshot.layouts[${index}].panes`).map(
          (pane, paneIndex) => {
            const paneRecord = jsonObject(
              pane,
              `herdr api snapshot.result.snapshot.layouts[${index}].panes[${paneIndex}]`
            );
            return {
              paneId: jsonString(
                paneRecord.pane_id,
                `herdr api snapshot.result.snapshot.layouts[${index}].panes[${paneIndex}].pane_id`
              )
            };
          }
        )
      };
    }),
    tabs: jsonArray(snapshot.tabs, 'herdr api snapshot.result.snapshot.tabs').map((value, index) => {
      const tab = jsonObject(value, `herdr api snapshot.result.snapshot.tabs[${index}]`);
      return {
        tabId: jsonString(tab.tab_id, `herdr api snapshot.result.snapshot.tabs[${index}].tab_id`),
        workspaceId: jsonString(tab.workspace_id, `herdr api snapshot.result.snapshot.tabs[${index}].workspace_id`),
        label: jsonString(tab.label, `herdr api snapshot.result.snapshot.tabs[${index}].label`)
      };
    })
  };
}

export function comparableAbsolutePath(value: string): string {
  const normalized = path.resolve(value).replace(/[\\/]+$/, '');
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

export type MergerResolutionEvidence =
  | { kind: 'tab-count'; label: string; workspaceId: string; controlRoot: string; tabIds: readonly string[] }
  | { kind: 'layout-count'; tabId: string; layouts: number }
  | { kind: 'layout-workspace'; tabId: string; tabWorkspaceId: string; layoutWorkspaceId: string }
  | { kind: 'pane-count'; tabId: string; paneIds: readonly string[] }
  | { kind: 'pane-mismatch'; tabId: string; layoutPaneId: string; snapshotPaneId: string }
  | { kind: 'designation'; mergerId: string; designatedPaneId: string | null }
  | { kind: 'agent-count'; tabId: string; paneIds: readonly string[] }
  | { kind: 'agent-pane'; tabId: string; paneId: string; agentPaneId: string }
  | { kind: 'agent-session'; paneId: string }
  | { kind: 'agent-workspace'; paneId: string; expectedWorkspaceId: string; actualWorkspaceId: string }
  | { kind: 'agent-runtime'; paneId: string; expectedRuntime: string; actualRuntime: string }
  | { kind: 'agent-cwd'; paneId: string; controlRoot: string; actualCwd: string }
  | {
      kind: 'missing-after-mutation';
      stage: 'create' | 'start' | 'restart';
      label: string;
      workspaceId: string;
      controlRoot: string;
    }
  | {
      kind: 'registration-timeout';
      paneId: string;
      label: string;
      runtime: string;
      workspaceId: string;
      controlRoot: string;
      timeoutMs: number;
      attempts: number;
    }
  | {
      kind: 'agent-launch-failure';
      stage: 'start' | 'restart';
      paneId: string;
      attempts: number;
      elapsedMs: number;
      context: {
        command: readonly string[];
        target: string | null;
        status: number | 'spawn-error' | 'signal';
        stdout: string;
        stderr: string;
      };
    }
  | { kind: 'blocked-after-wait'; paneId: string; status: 'blocked' }
  | { kind: 'not-ready-after-wait'; paneId: string; status: HerdrAgent['status'] }
  | { kind: 'launch-config'; runtime: string; message: string };

export class MergerResolutionError extends Error {
  constructor(
    message: string,
    public readonly evidence: MergerResolutionEvidence,
    options?: ErrorOptions
  ) {
    super(`${message} ${JSON.stringify(evidence)}`, options);
  }
}

export const MERGER_TAB_LABEL = 'MERGER';

export const MERGER_AGENT_RUNTIME = 'claude';

// The merger runtime is pinned to claude above, so its CLI exit command is a boundary constant like
// the runtime itself; model and effort are not — they resolve from `model_roles.claude.merger`.
export const MERGER_EXIT_COMMAND = '/exit';

function isControlRootMergerTab(snapshot: HerdrSnapshot, tab: HerdrTab, controlRoot: string): boolean {
  return (
    tab.label === MERGER_TAB_LABEL &&
    [...snapshot.panes, ...snapshot.agents].some(
      (member) =>
        member.tabId === tab.tabId && comparableAbsolutePath(member.cwd) === comparableAbsolutePath(controlRoot)
    )
  );
}

export interface ControlRootMergerTab {
  readonly tabId: string;
  readonly workspaceId: string;
  readonly working: boolean;
}

export function controlRootMergerTabs(snapshot: HerdrSnapshot, controlRoot: string): readonly ControlRootMergerTab[] {
  return snapshot.tabs
    .filter((tab) => isControlRootMergerTab(snapshot, tab, controlRoot))
    .map((tab) => ({
      tabId: tab.tabId,
      workspaceId: tab.workspaceId,
      working: snapshot.agents.some((agent) => agent.tabId === tab.tabId && agent.status === 'working')
    }));
}

export function idleWorkspaceMergerTabs(
  snapshot: HerdrSnapshot,
  controlRoot: string,
  workspaceId: string
): readonly ControlRootMergerTab[] {
  return controlRootMergerTabs(snapshot, controlRoot).filter((tab) => tab.workspaceId === workspaceId && !tab.working);
}

export function mergerTab(snapshot: HerdrSnapshot, workspaceId: string, controlRoot: string): HerdrTab | null {
  const matches = snapshot.tabs.filter(
    (tab) => tab.workspaceId === workspaceId && isControlRootMergerTab(snapshot, tab, controlRoot)
  );
  if (matches.length > 1) {
    throw new MergerResolutionError('Expected at most one control-root merger tab', {
      kind: 'tab-count',
      label: MERGER_TAB_LABEL,
      workspaceId,
      controlRoot,
      tabIds: matches.map((tab) => tab.tabId)
    });
  }
  return matches[0] ?? null;
}

export function mergerLayout(snapshot: HerdrSnapshot, tab: HerdrTab): HerdrLayout {
  const matches = snapshot.layouts.filter((layout) => layout.tabId === tab.tabId);
  if (matches.length !== 1)
    throw new MergerResolutionError('Expected exactly one merger layout', {
      kind: 'layout-count',
      tabId: tab.tabId,
      layouts: matches.length
    });
  if (matches[0].workspaceId !== tab.workspaceId) {
    throw new MergerResolutionError('Merger layout workspace mismatch', {
      kind: 'layout-workspace',
      tabId: tab.tabId,
      tabWorkspaceId: tab.workspaceId,
      layoutWorkspaceId: matches[0].workspaceId
    });
  }
  return matches[0];
}

export function mergerPane(snapshot: HerdrSnapshot, tab: HerdrTab): HerdrPane {
  const layout = mergerLayout(snapshot, tab);
  const panes = snapshot.panes.filter((pane) => pane.tabId === tab.tabId && pane.workspaceId === tab.workspaceId);
  if (layout.panes.length !== 1 || panes.length !== 1) {
    throw new MergerResolutionError('Expected exactly one merger pane', {
      kind: 'pane-count',
      tabId: tab.tabId,
      paneIds: [...new Set([...layout.panes.map((pane) => pane.paneId), ...panes.map((pane) => pane.paneId)])]
    });
  }
  if (layout.panes[0].paneId !== panes[0].paneId) {
    throw new MergerResolutionError('Merger pane evidence does not agree', {
      kind: 'pane-mismatch',
      tabId: tab.tabId,
      layoutPaneId: layout.panes[0].paneId,
      snapshotPaneId: panes[0].paneId
    });
  }
  return panes[0];
}

export function validateMerger(
  snapshot: HerdrSnapshot,
  mergerId: string,
  controlRoot: string,
  workspaceId: string
): HerdrAgent {
  const tab = mergerTab(snapshot, workspaceId, controlRoot);
  if (tab === null)
    throw new MergerResolutionError('Merger identifier is not in the designated control-root tab', {
      kind: 'designation',
      mergerId,
      designatedPaneId: null
    });
  const pane = mergerPane(snapshot, tab);
  if (mergerId !== pane.paneId) {
    throw new MergerResolutionError('Merger identifier is not the designated control-root pane', {
      kind: 'designation',
      mergerId,
      designatedPaneId: pane.paneId
    });
  }
  const agents = snapshot.agents.filter((agent) => agent.tabId === tab.tabId);
  if (agents.length !== 1)
    throw new MergerResolutionError('Expected exactly one merger agent', {
      kind: 'agent-count',
      tabId: tab.tabId,
      paneIds: agents.map((agent) => agent.paneId)
    });
  const agent = agents[0];
  if (agent.paneId !== pane.paneId) {
    throw new MergerResolutionError('Merger agent pane mismatch', {
      kind: 'agent-pane',
      tabId: tab.tabId,
      paneId: pane.paneId,
      agentPaneId: agent.paneId
    });
  }
  if (agent.sessionId.length === 0) {
    throw new MergerResolutionError('Expected a registered merger session', {
      kind: 'agent-session',
      paneId: agent.paneId
    });
  }
  if (agent.workspaceId !== workspaceId) {
    throw new MergerResolutionError('Merger agent workspace mismatch', {
      kind: 'agent-workspace',
      paneId: agent.paneId,
      expectedWorkspaceId: workspaceId,
      actualWorkspaceId: agent.workspaceId
    });
  }
  if (agent.runtime !== MERGER_AGENT_RUNTIME) {
    throw new MergerResolutionError('Unexpected merger runtime', {
      kind: 'agent-runtime',
      paneId: agent.paneId,
      expectedRuntime: MERGER_AGENT_RUNTIME,
      actualRuntime: agent.runtime
    });
  }
  if (comparableAbsolutePath(agent.cwd) !== comparableAbsolutePath(controlRoot)) {
    throw new MergerResolutionError('Merger cwd mismatch', {
      kind: 'agent-cwd',
      paneId: agent.paneId,
      actualCwd: agent.cwd,
      controlRoot
    });
  }
  return agent;
}

export interface RegistrationWait {
  paneId: string;
  stage: 'start' | 'restart';
  timeoutMs: number;
}

export interface HerdrConnector {
  readonly workspaceId: string;
  snapshot(): Promise<HerdrSnapshot>;
  createTab(cwd: string, label: string): Promise<void>;
  closeTab(tabId: string): Promise<void>;
  startAgent(paneId: string, timeoutMs: number, nativeArgs: readonly string[]): Promise<void>;
  waitSettled(target: string, timeoutMs: number): Promise<void>;
  prompt(target: string, text: string, timeoutMs: number): Promise<void>;
  clear(target: string, clearCommand: string, timeoutMs: number): Promise<void>;
  notify(text: string, timeoutMs: number): Promise<void>;
}

export type DrainTargetReapResult = TargetReapResult;

export type MergeDrainNarrationEvent =
  | { event: 'frozen-manifest'; releaseId: string; identities: readonly string[] }
  | { event: 'merger-identity'; paneId: string; runtime: string; cwd: string }
  | { event: 'target-start'; target: string; index: number; total: number }
  | { event: 'target-reap'; target: string; result: DrainTargetReapResult }
  | { event: 'target-outcome'; outcome: TargetOutcome }
  | { event: 'lane-stop'; stop: DrainLaneStop }
  | { event: 'lock-settled'; owner: MergeLockOwner }
  | { event: 'final-report'; releaseId: string; outcomes: readonly TargetOutcome[] };

export type TargetOutcome =
  | { outcome: 'merged'; target: string; reason: string }
  | { outcome: 'absorbed'; target: string; reason: string }
  | { outcome: 'held'; target: string; reason: string }
  | { outcome: 'failed'; target: string; reason: string };

export interface MergeAbortResult {
  status: number | 'signal';
  stdout: string;
  stderr: string;
}

export interface UntrackedFingerprint {
  repoPath: string;
  sha256: string;
}

export interface LaneBaseline {
  target: string;
  head: string;
  mergeHead: string | null;
  unmergedEntries: string;
  stagedDiff: string;
  worktreeDiff: string;
  untracked: readonly UntrackedFingerprint[];
}

export interface LaneRestoration {
  restored: boolean;
  headMatches: boolean;
  noMergeHead: boolean;
  noUnmergedEntries: boolean;
  stagedDiffMatches: boolean;
  worktreeDiffMatches: boolean;
  untrackedMatches: boolean;
  current: LaneBaseline;
}

export type LaneStopReason =
  | {
      kind: 'ownership-lost';
      workspaceId: string;
      ownerWorkspaceId: string | null;
      reason: string;
    }
  | {
      kind: 'pre-dispatch-non-current';
      target: string;
      actual: FreshEligibility;
      eligibility: Exclude<MergeEligibilityDecision, { eligible: true }>;
      classification: PostconditionClassification;
    }
  | { kind: 'post-dispatch-non-current'; target: string; classification: PostconditionClassification }
  | {
      kind: 'abort-failed';
      target: string;
      classification: Extract<PostconditionClassification, { outcome: 'hold' }>;
      abort: MergeAbortResult;
    }
  | {
      kind: 'restoration-failed';
      target: string;
      classification: PostconditionClassification;
      restoration: LaneRestoration;
    };

export interface DrainLaneStop {
  releaseId: string;
  outcomes: readonly TargetOutcome[];
  unattempted: readonly string[];
  reason: LaneStopReason;
}

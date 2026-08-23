#!/usr/bin/env bun

import { runSpawn } from '../child-process';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { readConfig, resolveControlRoot, type IssuesConfig } from '../lifecycle.ts';
import { mergerOwnershipSnapshot, resolveMergerOwnership } from '../issue-master-liveness';
import { observeProcessTable } from '../issue-master/session-registry-process';
import { LauncherExecutionError, launchAgent } from '../launch-agent-adapter';
import type { PostconditionEvidence, QueuedMergeTarget } from './merge-drain-model';
import type { MergeLockOwner } from './merge-policy';
import {
  DRAIN_TEMPLATE_SPECS,
  MergeLockHeldError,
  acquireMergeLock,
  classifyPostcondition,
  mergeLockPath,
  releaseMergeLock
} from './merge-policy';
import type { DrainLaneStop, HerdrAgent, HerdrConnector, MergeDrainNarrationEvent } from './herdr-boundaries';
import {
  MERGER_AGENT_RUNTIME,
  MergerResolutionError,
  comparableAbsolutePath,
  parseHerdrSnapshot,
  validateDrainTemplates
} from './herdr-boundaries';
import { roleNativeArguments } from '../launch-agent';
import type {
  DrainExecutionRequest,
  DrainResult,
  HerdrRetryWarning,
  MergeDrainEffects,
  MergerSelector
} from './merger-selection';
import { HerdrTransportError, executeDrainRequest } from './merger-selection';
import {
  abortRepositoryMerge,
  captureLaneBaseline,
  commonGitDirectory,
  compareLaneRestoration,
  discoverOrderedSnapshot,
  gitText,
  mergeHeadPath,
  readFreshEligibility,
  readPostconditionEvidence,
  releaseParkedTarget
} from './merge-lane';
import { runTargetReapCommand } from './target-reap';

export function createRepositoryDrainEffects(
  execRoot: string,
  connector: HerdrConnector,
  warn: (warning: HerdrRetryWarning) => void
): MergeDrainEffects {
  const initialConfig = readConfig(execRoot);
  const controlRoot = resolveControlRoot(execRoot, initialConfig);
  if (comparableAbsolutePath(execRoot) !== comparableAbsolutePath(controlRoot)) {
    throw new Error(
      `Merge drain must run from the lifecycle control root ${JSON.stringify({ execRoot, controlRoot })}`
    );
  }
  const config = readConfig(controlRoot);
  const templates = validateDrainTemplates(config);
  const lockPath = mergeLockPath(commonGitDirectory(controlRoot));
  return {
    controlRoot,
    templates,
    connector,
    mergerLaunchArgs: (): readonly string[] => {
      try {
        return roleNativeArguments({
          orchestrator: config.orchestrator,
          agentKind: MERGER_AGENT_RUNTIME,
          role: 'merger'
        });
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        throw new MergerResolutionError(
          'Merger launch binding is not configured',
          { kind: 'launch-config', runtime: MERGER_AGENT_RUNTIME, message: error.message },
          { cause: error }
        );
      }
    },
    now: Date.now,
    sleep: (timeoutMs) => new Promise((resolve) => setTimeout(resolve, timeoutMs)),
    mergeHeadPresent: () => fs.existsSync(mergeHeadPath(controlRoot)),
    captureBaseline: (target) => captureLaneBaseline(controlRoot, target),
    mainTip: () => gitText(controlRoot, ['rev-parse', 'main']),
    confirmHoldEvidence: () => undefined,
    abortMerge: () => abortRepositoryMerge(controlRoot),
    checkRestoration: (target, baseline) => compareLaneRestoration(baseline, captureLaneBaseline(controlRoot, target)),
    acquire: (owner) => acquireMergeLock(lockPath, owner),
    release: releaseMergeLock,
    discover: (releaseId, createdAt) => discoverOrderedSnapshot(controlRoot, config, releaseId, createdAt),
    readFresh: (target) => readFreshEligibility(controlRoot, config, target),
    releasePark: (target) => releaseParkedTarget(controlRoot, config, target),
    classify: (target) => classifyPostcondition(target, readPostconditionEvidence(controlRoot, config, target)),
    mergerOwnership: async () =>
      resolveMergerOwnership(controlRoot, mergerOwnershipSnapshot(await connector.snapshot()), {
        claimantProcesses: observeProcessTable().rows
      }),
    reapTarget: (target, caller) => runTargetReapCommand(controlRoot, target, caller),
    clearCommand: (runtime) => {
      const command = config.orchestrator?.grammar?.[runtime]?.clear_command;
      if (command === undefined || command.trim().length === 0)
        throw new Error(`Expected orchestrator.grammar.${runtime}.clear_command`);
      return command;
    },
    narrate: () => undefined,
    warn
  };
}

export interface SpawnResult {
  status: number | 'spawn-error' | 'signal';
  stdout: string;
  stderr: string;
}

export function spawnCommand(command: string, args: readonly string[], timeoutMs: number): Promise<SpawnResult> {
  return new Promise((resolve) => {
    const child = runSpawn(command, [...args], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let stdout = '';
    let stderr = '';
    let spawnError: NodeJS.ErrnoException | null = null;
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk: string) => {
      stderr += chunk;
    });
    child.on('error', (error: NodeJS.ErrnoException) => {
      spawnError = error;
    });
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.on('close', (status, signal) => {
      clearTimeout(timer);
      resolve({
        status: spawnError !== null ? 'spawn-error' : status === null ? 'signal' : status,
        stdout: stdout.trim(),
        stderr: spawnError?.message ?? (signal === null ? stderr.trim() : `${stderr.trim()} signal=${signal}`.trim())
      });
    });
  });
}

export type SpawnCommand = (command: string, args: readonly string[], timeoutMs: number) => Promise<SpawnResult>;

export function resolveHerdrBinaryPath(env: NodeJS.ProcessEnv): string {
  const configured = env.HERDR_BIN_PATH;
  return configured === undefined || configured.trim().length === 0 ? 'herdr' : configured;
}

export function resolveHerdrWorkspaceId(env: NodeJS.ProcessEnv): string {
  const workspaceId = env.HERDR_WORKSPACE_ID;
  if (workspaceId === undefined || workspaceId.trim().length === 0)
    throw new Error('Expected HERDR_WORKSPACE_ID for the dedicated merge lane');
  return workspaceId.trim();
}

export async function runHerdr(
  ...[args, target, timeoutMs, herdrBinPath, spawnEffect]: [
    readonly string[],
    string | null,
    number,
    string,
    SpawnCommand
  ]
): Promise<string> {
  const result = await spawnEffect(herdrBinPath, args, timeoutMs + 5_000);
  if (result.status !== 0) throw new HerdrTransportError({ command: [herdrBinPath, ...args], target, ...result });
  return result.stdout;
}

export type HerdrCommand = (args: readonly string[], target: string | null, timeoutMs: number) => Promise<string>;

export async function readHerdrAgent(target: string, timeoutMs: number, run: HerdrCommand): Promise<HerdrAgent> {
  const snapshot = parseHerdrSnapshot(await run(['api', 'snapshot'], target, timeoutMs));
  const matches = snapshot.agents.filter((agent) => agent.paneId === target);
  if (matches.length !== 1)
    throw new Error(
      `Expected Herdr target to resolve exactly once ${JSON.stringify({ target, matches: matches.length })}`
    );
  return matches[0];
}

export function isAgentPromptStalled(error: HerdrTransportError): boolean {
  return error.context.stderr.includes('"code":"agent_prompt_stalled"');
}

function agentWaitArguments(target: string, timeoutMs: number): string[] {
  return [
    'agent',
    'wait',
    target,
    '--until',
    'idle',
    '--until',
    'done',
    '--until',
    'blocked',
    '--timeout',
    String(timeoutMs)
  ];
}

function agentPromptArguments(target: string, text: string, timeoutMs: number): string[] {
  return [
    'agent',
    'prompt',
    target,
    text,
    '--wait',
    '--until',
    'idle',
    '--until',
    'done',
    '--until',
    'blocked',
    '--timeout',
    String(timeoutMs)
  ];
}

async function clearAgent(run: HerdrCommand, target: string, clearCommand: string, timeoutMs: number): Promise<void> {
  const before = await readHerdrAgent(target, timeoutMs, run);
  try {
    await run(agentPromptArguments(target, clearCommand, timeoutMs), target, timeoutMs);
  } catch (error) {
    if (!(error instanceof HerdrTransportError) || !isAgentPromptStalled(error)) throw error;
    const after = await readHerdrAgent(target, timeoutMs, run);
    if (after.sessionId === before.sessionId) throw error;
  }
}

export function createSpawnHerdrConnector(
  herdrBinPath = resolveHerdrBinaryPath(process.env),
  spawnEffect: SpawnCommand = spawnCommand,
  workspaceId = resolveHerdrWorkspaceId(process.env)
): HerdrConnector {
  const run: HerdrCommand = (args, target, timeoutMs) => runHerdr(args, target, timeoutMs, herdrBinPath, spawnEffect);
  return {
    workspaceId,
    snapshot: async () => parseHerdrSnapshot(await run(['api', 'snapshot'], null, 15_000)),
    createTab: async (cwd, label) => {
      await run(
        ['tab', 'create', '--workspace', workspaceId, '--cwd', cwd, '--label', label, '--no-focus'],
        null,
        15_000
      );
    },
    closeTab: async (tabId) => {
      await run(['tab', 'close', tabId], tabId, 15_000);
    },
    startAgent: async (paneId, timeoutMs, nativeArgs) => {
      try {
        await launchAgent({
          bunPath: process.execPath,
          launcherPath: path.resolve(import.meta.dir, '..', 'launch-agent.ts'),
          paneId,
          runtime: MERGER_AGENT_RUNTIME,
          nativeArgs,
          timeoutMs: timeoutMs + 5_000,
          spawn: spawnEffect
        });
      } catch (error) {
        if (!(error instanceof LauncherExecutionError)) throw error;
        throw new HerdrTransportError({ ...error.context, target: paneId });
      }
    },
    waitSettled: async (target, timeoutMs) => {
      await run(agentWaitArguments(target, timeoutMs), target, timeoutMs);
    },
    prompt: async (target, text, timeoutMs) => {
      await run(agentPromptArguments(target, text, timeoutMs), target, timeoutMs);
    },
    clear: (target, clearCommand, timeoutMs) => clearAgent(run, target, clearCommand, timeoutMs),
    notify: async (text, timeoutMs) => {
      await run(['notification', 'show', 'Merge target held', '--body', text, '--sound', 'request'], null, timeoutMs);
    }
  };
}

export type ReleaseResult =
  { outcome: 'drained'; mergerId: string; result: DrainResult } | { outcome: 'lock-held'; owner: MergeLockOwner };

export type ReleaseRequest = DrainExecutionRequest;

function renderFrozenManifest(event: Extract<MergeDrainNarrationEvent, { event: 'frozen-manifest' }>): string {
  const identities = event.identities.length === 0 ? '' : ` -> ${event.identities.join(', ')}`;
  return `Frozen release ${event.releaseId}: ${event.identities.length} target(s)${identities}`;
}

function renderFinalReport(event: Extract<MergeDrainNarrationEvent, { event: 'final-report' }>): string {
  const outcomes = event.outcomes.map((outcome) => `${outcome.outcome}:${outcome.target}`).join(', ');
  return `Final report for ${event.releaseId}: ${outcomes || 'no targets'}`;
}

function renderTargetReapEvent(event: Extract<MergeDrainNarrationEvent, { event: 'target-reap' }>): string {
  return event.result.outcome === 'closed'
    ? `Closed merged target tab: ${event.target}`
    : `Retained merged target tab ${event.target}: ${event.result.reason}`;
}

function renderOrdinaryNarrationEvent(event: Exclude<MergeDrainNarrationEvent, { event: 'target-reap' }>): string {
  switch (event.event) {
    case 'frozen-manifest':
      return renderFrozenManifest(event);
    case 'merger-identity':
      return `Merger pane ${event.paneId}: ${event.runtime} @ ${event.cwd}`;
    case 'target-start':
      return `Starting ${event.index}/${event.total}: ${event.target}`;
    case 'target-outcome':
      return `${event.outcome.outcome} ${event.outcome.target}: ${event.outcome.reason}`;
    case 'lane-stop':
      return `Stopped release ${event.stop.releaseId}: observed=${event.stop.outcomes.length} unattempted=${event.stop.unattempted.join(', ') || 'none'} reason=${event.stop.reason.kind}`;
    case 'lock-settled':
      return `Another release owns the lane: pid=${event.owner.pid} release=${event.owner.releaseId} merger=${event.owner.mergerId}`;
    case 'final-report':
      return renderFinalReport(event);
  }
}

export function renderNarrationEvent(event: MergeDrainNarrationEvent): string {
  return event.event === 'target-reap' ? renderTargetReapEvent(event) : renderOrdinaryNarrationEvent(event);
}

export function narrateToStdout(event: MergeDrainNarrationEvent): void {
  console.log(renderNarrationEvent(event));
}

export async function releaseMergeLane(request: ReleaseRequest, effects: MergeDrainEffects): Promise<ReleaseResult> {
  try {
    const drained = await executeDrainRequest({ ...request, selector: { kind: 'auto' } }, effects);
    return { outcome: 'drained', mergerId: drained.merger.paneId, result: drained.result };
  } catch (error) {
    if (!(error instanceof MergeLockHeldError)) throw error;
    effects.narrate({ event: 'lock-settled', owner: error.owner });
    return { outcome: 'lock-held', owner: error.owner };
  }
}

export async function runRelease(execRoot: string, timeoutMs: number): Promise<ReleaseResult> {
  const connector = createSpawnHerdrConnector();
  const effects = createRepositoryDrainEffects(execRoot, connector, (warning) => console.warn(JSON.stringify(warning)));
  effects.narrate = narrateToStdout;
  return releaseMergeLane(
    { releaseId: randomUUID(), startedAt: new Date().toISOString(), ownerToken: randomUUID(), timeoutMs },
    effects
  );
}

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function assertThrows(action: () => void, expected: string): void {
  let actual = '';
  try {
    action();
  } catch (error) {
    actual = error instanceof Error ? error.message : String(error);
  }
  assert(
    actual.includes(expected),
    `Expected error containing ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
  );
}

export async function assertRejects(action: () => Promise<void>, expected: string): Promise<void> {
  let actual = '';
  try {
    await action();
  } catch (error) {
    actual = error instanceof Error ? error.message : String(error);
  }
  assert(
    actual.includes(expected),
    `Expected rejection containing ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
  );
}

export function narratedLaneStop(events: readonly MergeDrainNarrationEvent[]): DrainLaneStop {
  const event = events.find((candidate) => candidate.event === 'lane-stop');
  if (event === undefined || event.event !== 'lane-stop') throw new Error('Expected narrated lane stop');
  return event.stop;
}

export function fixtureStandalone(slug: string, checkpointMs: number): QueuedMergeTarget {
  return {
    target: {
      kind: 'standalone',
      identity: `issue:${slug}`,
      slug,
      worktreeName: slug,
      worktreePath: `issues/worktrees/${slug}`,
      branch: `worktree-${slug}`,
      stateFilePath: `issues/open/${slug}/state.yaml`,
      artifactRoot: `issues/open/${slug}`,
      issueRoot: `issues/open/${slug}`
    },
    checkpoint: {
      commit: `${slug}-commit`,
      committedAt: new Date(checkpointMs).toISOString(),
      committedAtMs: checkpointMs
    }
  };
}

export function fixtureSeries(
  series: string,
  leaf: string,
  seriesOrder: number,
  checkpointMs: number
): QueuedMergeTarget {
  return {
    target: {
      kind: 'series',
      identity: `series:${series}:${leaf}`,
      slug: leaf,
      series,
      leaf,
      worktreeName: leaf,
      worktreePath: `issues/worktrees/${leaf}`,
      branch: `worktree-${leaf}`,
      stateFilePath: `issues/open/${series}/state.yaml`,
      artifactRoot: `issues/open/${series}/${leaf}`,
      seriesRoot: `issues/open/${series}`,
      seriesOrder
    },
    checkpoint: {
      commit: `${leaf}-commit`,
      committedAt: new Date(checkpointMs).toISOString(),
      committedAtMs: checkpointMs
    }
  };
}

export function baseEvidence(overrides: Partial<PostconditionEvidence> = {}): PostconditionEvidence {
  return {
    currentPhase: 'D-merge',
    mergeHeadPresent: false,
    worktreePresent: true,
    branch: 'unmerged',
    issueRootPresent: true,
    recordedSeedPresent: false,
    seriesRootPresent: true,
    leafArtifactPresent: true,
    seriesRowCount: 1,
    runStatus: { kind: 'current', nextStep: 'merge.execute' },
    planHasBlockedStatus: false,
    planHasBlockedBy: false,
    planHasUnblocksWhen: false,
    planHasWrittenProposal: false,
    proposalBasis: { kind: 'valid', main: 'a'.repeat(40) },
    ...overrides
  };
}

export function fixtureConfig(prompts: Record<string, string>): IssuesConfig {
  return {
    issues_root: 'issues',
    scripts_dir: 'issues/.scripts',
    worktree_root: 'issues/worktrees',
    branch_prefix: 'worktree-',
    grounding: 'none',
    orchestrator: {
      issue_master_context_threshold: 150_000,
      checkpoint_context_threshold: { claude: 120_000 },
      prompts
    }
  };
}

export interface CliVerb {
  usage: string;
  description: string;
}

export const CLI_VERBS: readonly CliVerb[] = [
  {
    usage: 'release',
    description: 'Canonical release command: resolve the control-root merger pane and drain one frozen batch.'
  },
  { usage: 'queue', description: 'Print the current read-only ordered merge snapshot as JSON.' },
  { usage: 'drain', description: 'Low-level auto-resolve alias for release.' },
  { usage: 'drain --merger <id>', description: 'Low-level diagnostic drain against a specific merger pane id.' },
  { usage: 'lock-release', description: 'Print and release a dead owner lock; never steals from a live PID.' },
  { usage: '--help', description: 'Print this help.' },
  { usage: '--self-test', description: 'Run hermetic temporary-repository and fake-connector tests.' }
];

export function renderHelp(): string {
  return [
    'Usage: merge-drain.ts <verb>',
    '',
    'Verbs:',
    ...CLI_VERBS.map((verb) => `  ${verb.usage.padEnd(24)} ${verb.description}`),
    '',
    'Consumed templates:',
    ...DRAIN_TEMPLATE_SPECS.map((spec) => `  orchestrator.prompts.${spec.key}: ${spec.purpose}`),
    '',
    'The queue is derived from exact D-merge state, merge_hold: no, dual merge-ready verdicts, no merge.shared-logic-hold, and a live managed worktree. merge_hold: yes is reported as merge-hold; merge.shared-logic-hold remains the separate hold reason. Drain authorization is frozen at release.'
  ].join('\n');
}

export function parseDrainSelector(args: readonly string[]): MergerSelector {
  if (args.length === 1 && args[0] === 'drain') return { kind: 'auto' };
  if (args.length === 3 && args[0] === 'drain' && args[1] === '--merger' && args[2].length > 0)
    return { kind: 'explicit', paneId: args[2] };
  throw new Error(`Usage: merge-drain.ts drain [${'--merger'} <id>]`);
}

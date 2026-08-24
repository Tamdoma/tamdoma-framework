#!/usr/bin/env bun

import * as fs from 'node:fs';
import { stageTextVerified, type StagingResult } from '../pane-send';
import type { DirectoryEntry, HostEffects as PaneHostEffects } from '../nudge/pane-host';
import {
  clearSlotSession,
  createHerdrConnector,
  createOperationalState,
  type ClearSlotSessionResult,
  type HerdrConnector,
  type OperationalState
} from '../pair-orchestrator';
import type { PairPane, DiscoveredPair } from '../pair-orchestrator/pair-discovery';
import type { RuntimeKind } from '../pair-orchestrator/driver-model';
import { createNodeHostEffects } from '../pair-orchestrator/node-effects';
import type { HostEffects as PairHostEffects } from '../pair-orchestrator/connector-contract';
import { readConfig, type IssuesOrchestrator } from '../lifecycle';
import { defaultRoot } from '../lifecycle/config-state-codec';
import { defaultDependencies } from '../issue-master/watchdog/infrastructure/default-host';
import { BoundaryParseError as RegistryBoundaryParseError } from '../issue-master/liveness-model';
import {
  classifySessionDeclarations,
  claimantMatchesProcess,
  readSessionDeclarations
} from '../issue-master/session-registry-persistence';
import { observeProcessTable } from '../issue-master/session-registry-process';
import type { ClaimantProcess } from '../issue-master/session-registry-model';
import type { ContextMetric } from '../issue-master/session-rotation-model';
import type {
  WatchdogPaneSurface,
  WatchdogScope,
  WatchdogSurfaceReader
} from '../issue-master/watchdog/watchdog-contract';
import { parseFixerConfig, type FixerConfig, type FixerPaneRow } from './config-codec';
import { appendFixerDeathRecord } from './death-log';
import { resolveClearCommand } from './config-model';
import {
  completeRestart,
  observationFor,
  runFixerCycle,
  type FixerAction,
  type FixerCycleResult,
  type FixerPaneObservation,
  type FixerObservedCommit
} from './cycle';
import { acquireFixerLock, fixerLockPath, fixerStatePath, releaseFixerLock } from './run-paths';
import type { FixerState } from './state-model';
import {
  gitHandoffCommits,
  gitHead,
  observeFixerIntake,
  nodeLockDependencies,
  readFixerState,
  resolveConfigPath,
  snapshotObservation,
  statuslineTokens,
  writeFixerState
} from './host-io';

const FIXER_POLL_MS = 1_000;
const HERDR_TIMEOUT_MS = 15_000;

export {
  acquireFixerLock,
  releaseFixerLock,
  type FixerLockDependencies,
  type FixerLockHandle,
  type FixerLockOwner
} from './run-paths';
export { resolveClearCommand } from './config-model';
export {
  fixerIntakeFingerprint,
  observeFixerIntake,
  parseGitHandoffCommits,
  snapshotObservation,
  statuslineTokens
} from './host-io';

interface FixerPaneRuntime extends PairPane {
  runtime: RuntimeKind;
}

interface PairForPaneRequest {
  row: FixerPaneRow;
  observation: FixerPaneObservation;
  workspaceId: string;
  execRoot: string;
}

function pairForPane(request: PairForPaneRequest): DiscoveredPair {
  const pane: FixerPaneRuntime = {
    slot: 'a',
    runtime: request.row.runtime,
    sessionId: request.observation.sessionId,
    status: request.observation.status,
    paneId: request.row.paneId,
    tabId: 'fixer',
    workspaceId: request.workspaceId,
    cwd: request.execRoot,
    rect: { x: 0, y: 0, width: 0, height: 0 }
  };
  return {
    tabId: 'fixer',
    workspaceId: request.workspaceId,
    label: request.row.label,
    repoRoot: request.execRoot,
    protocol: 1,
    version: 'fixer',
    slots: { a: pane, b: pane }
  };
}

interface StageAndSubmitRequest {
  paneId: string;
  text: string;
  execRoot: string;
  effects: PairHostEffects;
}

async function stageAndSubmit(request: StageAndSubmitRequest): Promise<void> {
  const stageEffects: PaneHostEffects = {
    execute: (commandRequest) => request.effects.execute({ ...commandRequest, command: request.effects.herdrBinPath }),
    pathExists: (targetPath) => request.effects.fileExists(targetPath),
    async listDirectory(directory): Promise<readonly DirectoryEntry[]> {
      return (await request.effects.listDirectory(directory)).map((name) => ({ name, kind: 'other' }));
    },
    homeDirectory: request.effects.homeDirectory,
    now: (): string => request.effects.now(),
    writeStdout: (line): void => console.log(line),
    writeStderr: (line): void => console.error(line)
  };
  const staged: StagingResult = await stageTextVerified(
    { paneId: request.paneId, text: request.text, label: 'fixer', timeoutMs: HERDR_TIMEOUT_MS },
    stageEffects,
    request.execRoot
  );
  if (staged.outcome !== 'staged') throw new Error(`FIXER delivery failed: ${JSON.stringify(staged)}`);
  await request.effects.execute({
    command: request.effects.herdrBinPath,
    args: ['pane', 'send-keys', request.paneId, 'enter'],
    cwd: request.execRoot,
    timeoutMs: HERDR_TIMEOUT_MS
  });
}

type FixerDependencies = ReturnType<typeof defaultDependencies>;

interface FixerRuntime {
  controlRoot: string;
  configPath: string;
  config: FixerConfig;
  orchestrator: IssuesOrchestrator;
  dependencies: FixerDependencies;
  nodeEffects: PairHostEffects;
  connector: HerdrConnector;
  operational: OperationalState;
}

export interface ObservedFixerCycle {
  observations: readonly FixerPaneObservation[];
  result: FixerCycleResult;
}

export interface FixerObservationDependencies {
  currentHead(): string;
  handoffCommits(baselineHead: string, handoffPath: string): readonly FixerObservedCommit[];
  intake(): ReturnType<typeof observeFixerIntake>;
  notificationSurface(): WatchdogPaneSurface;
  nowMs(): number;
  observations(): Promise<readonly FixerPaneObservation[]> | readonly FixerPaneObservation[];
  stall(): { fingerprint: string } | null;
}

export async function observeFixerCycle(request: {
  config: FixerConfig;
  state: FixerState;
  dependencies: FixerObservationDependencies;
}): Promise<ObservedFixerCycle> {
  const observations = await request.dependencies.observations();
  const observedCommits =
    request.state.handoffRequest === null
      ? []
      : request.dependencies.handoffCommits(request.state.handoffRequest.baselineHead, request.config.handoffPath);
  const result = runFixerCycle({
    config: request.config,
    state: request.state,
    observations,
    notificationSurface: request.dependencies.notificationSurface(),
    nowMs: request.dependencies.nowMs(),
    currentHead: request.dependencies.currentHead(),
    observedCommits,
    intake: request.dependencies.intake(),
    stall: request.dependencies.stall(),
    escalation: { holdMs: request.config.stallAgeMs, repeatMs: request.config.stallRepeatMs }
  });
  return { observations, result };
}

function declarationProcessIndex(): Map<number, ClaimantProcess> {
  return new Map(observeProcessTable().rows.map((row) => [row.pid, row]));
}

// The session registry's answer for one pane, resolved the way issue-master's rotation resolves
// context: the sidecar is the live session's own statusline self-report, so among the pane's
// live-claimant declarations the one whose sidecar renders freshest IS the running session. Picking
// the newest declaration instead was observed selecting an aborted /login session whose sidecar
// never updates, reading 0 tokens forever. A corrupt registry file downgrades this pane to the
// herdr fallback instead of killing the watchdog cycle.
function declaredSessionId(request: {
  scope: WatchdogScope;
  paneId: string;
  processByPid: Map<number, ClaimantProcess>;
  effects: { warn: (message: string) => void };
  readSidecar: (sessionId: string) => ContextMetric | null;
}): string | undefined {
  const { scope, paneId, processByPid, effects, readSidecar } = request;
  try {
    const alive = readSessionDeclarations(scope.controlRoot, { workspaceId: scope.workspaceId, paneId }).filter(
      (declaration) => claimantMatchesProcess(declaration, processByPid.get(declaration.claimantPid))
    );
    const freshest = alive
      .map((declaration) => ({ declaration, metric: readSidecar(declaration.sessionId) }))
      .filter((entry) => entry.metric !== null)
      .sort((left, right) => (right.metric?.updatedAt ?? '').localeCompare(left.metric?.updatedAt ?? ''))[0];
    if (freshest !== undefined) return freshest.declaration.sessionId;
    const verdict = classifySessionDeclarations(alive, () => true);
    return verdict.kind === 'selected' ? verdict.declaration.sessionId : undefined;
  } catch (error) {
    if (!(error instanceof RegistryBoundaryParseError)) throw error;
    effects.warn(`FIXER session registry unreadable for ${paneId}: ${error.message}`);
    return undefined;
  }
}

function runtimeObservationDependencies(runtime: FixerRuntime): FixerObservationDependencies {
  const scope: WatchdogScope = { controlRoot: runtime.controlRoot, workspaceId: runtime.config.workspaceId };
  const surfaceReader: WatchdogSurfaceReader = runtime.dependencies;
  return {
    currentHead: (): string => gitHead(scope.controlRoot),
    handoffCommits: (baselineHead, handoffPath): readonly FixerObservedCommit[] => {
      return gitHandoffCommits(scope.controlRoot, baselineHead, handoffPath);
    },
    intake: (): ReturnType<typeof observeFixerIntake> => {
      return observeFixerIntake(scope.controlRoot, runtime.config.handoffPath);
    },
    notificationSurface: (): WatchdogPaneSurface => {
      if (runtime.config.notificationPane === null) return { kind: 'empty-input' };
      return surfaceReader.readSurface(scope, runtime.config.notificationPane);
    },
    nowMs: (): number => Date.now(),
    observations: async (): Promise<readonly FixerPaneObservation[]> => {
      const snapshot = await runtime.connector.snapshot();
      // Herdr's pane-session mapping drifts (observed live in both `api snapshot` and `pane list`:
      // the orchestrator pane reported another pane's claude session, so the restart threshold read
      // a stranger's context sidecar and never fired). The session registry is the mechanism the
      // issue-master rotation reads flawlessly: every claude session in this repo declares its own
      // id through the SessionStart hook, validated against the live process table. Herdr is only
      // the fallback for a pane with no live declaration.
      const panes = await runtime.connector.listPanes();
      const processByPid = declarationProcessIndex();
      return Promise.all(
        runtime.config.panes.map(async (row) => {
          const surface: WatchdogPaneSurface = surfaceReader.readSurface(scope, row.paneId);
          const agent = snapshot.agents.find((entry) => entry.paneId === row.paneId);
          const sessionId =
            declaredSessionId({
              scope,
              paneId: row.paneId,
              processByPid,
              effects: runtime.nodeEffects,
              readSidecar: (candidate) => runtime.dependencies.readContextSidecar(candidate)
            }) ??
            panes.find((pane) => pane.paneId === row.paneId)?.sessionId ??
            agent?.sessionId;
          const metric = sessionId === undefined ? null : runtime.dependencies.readContextSidecar(sessionId);
          const observation = snapshotObservation({ snapshot, row, sessionId, surface, metric });
          if (row.mode !== 'orchestrator') return observation;
          const statusline = statuslineTokens(
            await runtime.connector.readPane(row.paneId),
            runtime.config.orchestratorRestartAtInputTokens
          );
          return { ...observation, totalInputTokens: Math.max(observation.totalInputTokens, statusline) };
        })
      );
    },
    stall: (): { fingerprint: string } | null => {
      const persisted = runtime.dependencies.readState(scope);
      return persisted === null ? null : { fingerprint: persisted.boardFingerprint };
    }
  };
}

export interface FixerActionDependencies {
  clear(row: FixerPaneRow, observation: FixerPaneObservation): Promise<FixerClearResult> | FixerClearResult;
  compact(row: FixerPaneRow): Promise<void> | void;
  deliver(paneId: string, text: string): Promise<void> | void;
}

export interface FixerClearResult {
  kind: ClearSlotSessionResult['kind'];
}

interface ApplyFixerActionRequest {
  config: FixerConfig;
  effects: FixerActionDependencies;
  observed: ObservedFixerCycle;
  state: FixerState;
  action: FixerAction;
}

export function stateAfterClear(state: FixerState, cleared: FixerClearResult, clearedSessionId: string): FixerState {
  if (state.restartStage.kind !== 'clear-sent') throw new Error('FIXER clear result requires a clear-sent stage');
  if (cleared.kind !== 'cleared') {
    return {
      ...state,
      restartStage: {
        kind: 'handoff-requested',
        baselineHead: state.restartStage.baselineHead,
        requestedAtMs: state.restartStage.requestedAtMs
      }
    };
  }
  return {
    ...state,
    // The session observed on the pane at clear time is now a ghost: its declaration and sidecar
    // outlive it, and the trigger must not read them as the successor's.
    lastClearedSessionId: clearedSessionId,
    restartStage: {
      kind: 'clear-sent',
      baselineHead: state.restartStage.baselineHead,
      requestedAtMs: state.restartStage.requestedAtMs,
      acknowledged: true
    }
  };
}

function unsupportedFixerAction(action: never): never {
  throw new Error(`Unsupported FIXER action ${JSON.stringify(action)}`);
}

export async function applyFixerAction(request: ApplyFixerActionRequest): Promise<FixerState> {
  switch (request.action.kind) {
    case 'notify':
      if (request.config.notificationPane !== null)
        await request.effects.deliver(request.config.notificationPane, request.action.text);
      return request.state;
    case 'intake':
      await request.effects.deliver(request.action.row.paneId, request.action.text);
      return request.state;
    case 'request-handoff':
      await request.effects.deliver(request.action.row.paneId, request.action.text);
      return request.state;
    case 'restart':
      await request.effects.deliver(request.action.row.paneId, request.action.text);
      return completeRestart(request.state);
    case 'compact':
      await request.effects.compact(request.action.row);
      return request.state;
    case 'clear': {
      const observation = observationFor(request.observed.observations, request.action.row.paneId);
      const cleared = await request.effects.clear(request.action.row, observation);
      return stateAfterClear(request.state, cleared, observation.sessionId);
    }
    default:
      return unsupportedFixerAction(request.action);
  }
}

function runtimeActionDependencies(runtime: FixerRuntime): FixerActionDependencies {
  const grammar = runtime.orchestrator.grammar;
  if (grammar === undefined) throw new Error('FIXER requires orchestrator.grammar');
  return {
    clear: (row, observation): Promise<ClearSlotSessionResult> => {
      return clearSlotSession({
        clearCommand: resolveClearCommand(grammar, row.runtime),
        connector: runtime.connector,
        operational: runtime.operational,
        pair: pairForPane({
          row,
          observation,
          workspaceId: runtime.config.workspaceId,
          execRoot: runtime.controlRoot
        }),
        slot: 'a',
        sleep: (milliseconds) => runtime.dependencies.sleep(milliseconds)
      });
    },
    compact: async (row): Promise<void> => {
      await stageAndSubmit({
        paneId: row.paneId,
        text: runtime.config.compactCommands[row.runtime],
        execRoot: runtime.controlRoot,
        effects: runtime.nodeEffects
      });
    },
    deliver: async (paneId, text): Promise<void> => {
      await stageAndSubmit({ paneId, text, execRoot: runtime.controlRoot, effects: runtime.nodeEffects });
    }
  };
}

export const FIXER_MAX_CONSECUTIVE_OBSERVATION_FAILURES = 3_600;

// A watchdog that dies on a per-cycle failure guards nothing exactly when the machine is busiest,
// and every death so far arrived as an error class a transient allowlist had not met: a vanished
// pane, a foreign-agent pane in the list, a process-table timeout, a peer watchdog's newer state
// shape. Every cycle error therefore skips and retries regardless of class; the consecutive cap —
// an hour at the poll cadence — keeps a truly permanent breakage an explicit journaled death
// instead of a silent immortal loop.
export function fixerCycleDisposition(consecutiveFailures: number): 'skip' | 'raise' {
  return consecutiveFailures < FIXER_MAX_CONSECUTIVE_OBSERVATION_FAILURES ? 'skip' : 'raise';
}

async function runFixerOnce(runtime: FixerRuntime, state: FixerState): Promise<FixerState> {
  const observed = await observeFixerCycle({
    config: runtime.config,
    state,
    dependencies: runtimeObservationDependencies(runtime)
  });
  const effects = runtimeActionDependencies(runtime);
  let nextState = observed.result.state;
  for (const action of observed.result.actions)
    nextState = await applyFixerAction({ config: runtime.config, effects, observed, state: nextState, action });
  writeFixerState(fixerStatePath(runtime.configPath), nextState);
  return nextState;
}

export async function runFixer(configPath: string, controlRoot: string): Promise<void> {
  const raw = fs.readFileSync(configPath, 'utf8');
  const config = parseFixerConfig(raw, configPath, controlRoot);
  const orchestrator = readConfig(controlRoot).orchestrator;
  if (orchestrator === undefined) throw new Error('FIXER requires orchestrator configuration');
  const dependencies = defaultDependencies();
  const nodeEffects = createNodeHostEffects(
    process.env.HERDR_SOCKET_PATH ?? '',
    controlRoot,
    config.workspaceId,
    config.notificationPane ?? config.panes[0].paneId
  );
  const operational = createOperationalState();
  const connector = createHerdrConnector(controlRoot, nodeEffects, operational, 1);
  const lock = acquireFixerLock(fixerLockPath(configPath), nodeLockDependencies());
  const runtime: FixerRuntime = {
    controlRoot,
    configPath,
    config,
    orchestrator,
    dependencies,
    nodeEffects,
    connector,
    operational
  };
  try {
    let state = readFixerState(fixerStatePath(configPath), config);
    let observationFailures = 0;
    for (;;) {
      try {
        state = await runFixerOnce(runtime, state);
        observationFailures = 0;
      } catch (error) {
        observationFailures += 1;
        if (fixerCycleDisposition(observationFailures) === 'raise') throw error;
        process.stderr.write(
          `${JSON.stringify({
            boundary: 'fixer-cycle',
            skipped: true,
            consecutive: observationFailures,
            message: error instanceof Error ? error.message : String(error)
          })}\n`
        );
      }
      await dependencies.sleep(FIXER_POLL_MS);
    }
  } catch (error) {
    appendFixerDeathRecord(configPath, error);
    throw error;
  } finally {
    releaseFixerLock(lock, nodeLockDependencies());
  }
}

export async function runCli(
  selfTest: () => Promise<void>,
  argv: readonly string[] = process.argv.slice(2)
): Promise<number> {
  if (argv.includes('--self-test')) {
    await selfTest();
    return 0;
  }
  const controlRoot = defaultRoot();
  const configPath = resolveConfigPath(argv, controlRoot);
  await runFixer(configPath, controlRoot);
  return 0;
}

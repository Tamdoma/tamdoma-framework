import * as fs from 'fs';
import * as path from 'path';
import {
  listActivePairTargets,
  readConfig,
  resolveControlRoot,
  type ActivePairTarget,
  type IssuePhase,
  type IssuesOrchestrator
} from '../lifecycle';
import {
  benchStateKey,
  classifyPromptSurface,
  discoverPairOutcomes,
  OrchestratorRefusalError,
  parseArtifactState,
  parsePairFile,
  parseSnapshotEnvelope,
  reduceDispatch,
  renderDispatchPrompt,
  stripFaintGhostText,
  targetKey,
  targetPath,
  type DiscoveredPair,
  type PairFile,
  type PromptSurface,
  type ReducerDecision,
  type TargetRef,
  type VersionedParsedRunStatus
} from '../pair-orchestrator';

import type {
  ActionObservation,
  AuthorizedActionSummary,
  BoardObservation,
  DriverObservation,
  LivenessState,
  ObservationEffects,
  TargetContainment,
  TargetObservation,
  ObservedTargetStatusRead
} from './liveness-model';
import { ACTIONABLE_SURFACES } from './liveness-model';
import {
  actionId,
  actionSummaryFingerprint,
  activePairTargetRef,
  runtimeForAction,
  sha256,
  targetFingerprint
} from './liveness-policy';
import { normalizePath } from './path-normalization';

import { gitRootOrNull, observeDriver, processCwdOrNull, readTargetStatus, runHerdr } from './liveness-boundaries';
import { issueMasterContainmentState, writeIssueMasterContainmentState } from './liveness-containment';
import { classifyIssueMasterTopology, workspaceIssueMasterLane } from './liveness-ownership';
import { readSessionDeclarations } from './session-registry-persistence';
import { observeProcessTable } from './session-registry-process';

export function reducerInput(request: {
  target: ActivePairTarget;
  status: VersionedParsedRunStatus;
  artifacts: ReturnType<typeof parseArtifactState>;
  config: IssuesOrchestrator | undefined;
}): Parameters<typeof reduceDispatch>[0] {
  return {
    phase: request.target.phase,
    status: request.status,
    artifacts: request.artifacts,
    mergeGate: request.config?.gates?.merge,
    implementationSynthGate: request.config?.gates?.implementation_synth ?? 'operator',
    rebuttalRounds: request.config?.rebuttal_rounds ?? 1
  };
}

export function classifyDriverCoverage(
  driver: DriverObservation,
  targetKeyValue: string,
  benchFingerprint: string | null
): 'covered' | 'degraded' | 'residue' | 'uncovered' {
  if (driver.kind === 'absent') return 'uncovered';
  if (driver.kind === 'degraded') return 'degraded';
  if (benchFingerprint === null) return 'covered';
  const coverage = driver.coverage.find((entry) => entry.targetKey === targetKeyValue);
  if (coverage === undefined || coverage.benchStateKeyFingerprint !== benchFingerprint) return 'covered';
  return coverage.resumePolicy === 'state-change-only' ? 'residue' : 'covered';
}

interface DecisionObservationRequest {
  config: IssuesOrchestrator | undefined;
  controlRoot: string;
  decision: ReducerDecision;
  driver: DriverObservation;
  pair: DiscoveredPair | null;
  pairFile: PairFile;
  phase: IssuePhase;
  readSurface: (paneId: string) => PromptSurface;
  status: VersionedParsedRunStatus;
  target: ActivePairTarget;
  targetRef: TargetRef;
  artifacts: ReturnType<typeof parseArtifactState>;
}

type DispatchAction = Extract<ReducerDecision, { kind: 'dispatch' }>['actions'][number];

function observedAction(
  action: DispatchAction,
  fingerprint: string,
  outcome: ActionObservation['outcome'],
  prompt: string
): ActionObservation {
  return {
    actionId: actionId(action),
    fingerprint,
    outcome,
    prompt,
    semanticKey: action.semanticKey,
    slot: action.slot
  };
}

function surfaceOutcome(surface: PromptSurface): ActionObservation['outcome'] | null {
  if (!ACTIONABLE_SURFACES.includes(surface.kind))
    throw new Error(`Unsupported prompt surface ${JSON.stringify(surface)}`);
  if (surface.kind === 'occupied-input') return 'occupied-input';
  if (surface.kind !== 'non-input') return null;
  return surface.reason === 'unrecognized-surface' ? 'unrecognized-surface' : 'target-unsettled';
}

function coverageOutcome(coverage: ReturnType<typeof classifyDriverCoverage>): ActionObservation['outcome'] | null {
  if (coverage === 'degraded') return 'degraded-driver';
  if (coverage === 'covered') return 'covered-by-driver';
  return null;
}

function paneOutcome(
  pane: DiscoveredPair['slots']['a'] | null,
  readSurface: (paneId: string) => PromptSurface
): ActionObservation['outcome'] | null {
  if (pane === null) return null;
  if (pane.status !== 'idle' && pane.status !== 'done') return 'target-unsettled';
  return surfaceOutcome(readSurface(pane.paneId));
}

function observeDispatchAction(
  request: DecisionObservationRequest,
  action: DispatchAction,
  base: { phase: IssuePhase; targetKey: string; targetPath: string },
  driverCoverage: ReturnType<typeof classifyDriverCoverage>
): { observation: ActionObservation; summary: AuthorizedActionSummary | null } {
  const runtime = runtimeForAction(action, request.pairFile, request.pair);
  if (runtime === null) {
    const fingerprint = sha256({
      actionId: action.id,
      prompt: '',
      semanticKey: action.semanticKey,
      slot: action.slot,
      targetKey: base.targetKey
    });
    return { observation: observedAction(action, fingerprint, 'target-unsettled', ''), summary: null };
  }
  const prompt = renderDispatchPrompt(action, runtime, request.config ?? {}, request.targetRef);
  const fingerprint = sha256({
    actionId: action.id,
    prompt,
    semanticKey: action.semanticKey,
    slot: action.slot,
    targetKey: base.targetKey
  });
  const slotPane = request.pair?.slots[action.slot] ?? null;
  const blockedByPane = paneOutcome(slotPane, request.readSurface);
  if (blockedByPane !== null)
    return { observation: observedAction(action, fingerprint, blockedByPane, prompt), summary: null };
  const blockedByCoverage = coverageOutcome(driverCoverage);
  if (blockedByCoverage !== null)
    return { observation: observedAction(action, fingerprint, blockedByCoverage, prompt), summary: null };
  const summaryBase: Omit<AuthorizedActionSummary, 'fingerprint'> = {
    targetKey: base.targetKey,
    targetPath: base.targetPath,
    phase: request.phase,
    actionId: action.id,
    slot: action.slot,
    semanticKey: action.semanticKey,
    prompt,
    class: driverCoverage === 'residue' ? 'supervision-residue' : 'supervision-work'
  };
  return {
    observation: observedAction(
      action,
      fingerprint,
      driverCoverage === 'residue' ? 'state-change-residue' : 'authorized',
      prompt
    ),
    summary: { ...summaryBase, fingerprint: actionSummaryFingerprint(summaryBase) }
  };
}

export function observationFromDecision(request: DecisionObservationRequest): TargetObservation {
  const base = {
    phase: request.phase,
    targetKey: targetKey(request.targetRef),
    targetPath: targetPath(request.targetRef)
  };
  const coveredTarget = (quietReason: string): TargetObservation => {
    const target = {
      ...base,
      quietReason,
      actionObservations: [],
      authorizedActions: [],
      benchStateKeyFingerprint: null,
      containment: null,
      targetFingerprint: ''
    };
    return { ...target, targetFingerprint: targetFingerprint(target) };
  };
  if (request.decision.kind !== 'dispatch')
    return coveredTarget(request.decision.kind === 'merge-release' ? 'merge-release' : request.decision.kind);
  const benchFingerprint =
    request.pair === null
      ? null
      : sha256(
          benchStateKey({
            phase: request.phase,
            status: request.status,
            artifacts: request.artifacts,
            pair: request.pair
          })
        );
  const driverCoverage = classifyDriverCoverage(request.driver, base.targetKey, benchFingerprint);
  const actionObservations: ActionObservation[] = [];
  const authorizedActions: AuthorizedActionSummary[] = [];
  for (const action of request.decision.actions) {
    const result = observeDispatchAction(request, action, base, driverCoverage);
    actionObservations.push(result.observation);
    if (result.summary !== null) authorizedActions.push(result.summary);
  }
  const quietReason =
    request.driver.kind === 'degraded'
      ? `degraded:${request.driver.reason}`
      : authorizedActions.length === 0 && actionObservations.length === 0
        ? 'dispatch-empty'
        : null;
  const target = {
    ...base,
    quietReason,
    actionObservations: actionObservations.sort((left, right) =>
      `${left.slot}:${left.actionId}`.localeCompare(`${right.slot}:${right.actionId}`)
    ),
    authorizedActions: authorizedActions.sort((left, right) => left.fingerprint.localeCompare(right.fingerprint)),
    benchStateKeyFingerprint: benchFingerprint,
    containment: null,
    targetFingerprint: ''
  };
  return { ...target, targetFingerprint: targetFingerprint(target) };
}

export function artifactSources(
  controlRoot: string,
  target: ActivePairTarget,
  readText: (filePath: string) => string
):
  | {
      kind: 'complete';
      sources: {
        implementationA: string;
        implementationB: string;
        implementationPlan: string;
        planningA: string;
        planningB: string;
        planningPlan: string;
      };
    }
  | { kind: 'unreadable'; containment: Extract<TargetContainment, { kind: 'artifact-read' }> } {
  const root = path.join(controlRoot, target.artifactRoot);
  const planningA = readArtifactSource(path.join(root, 'planning', 'a.md'), readText);
  if (typeof planningA !== 'string') return { kind: 'unreadable', containment: planningA };
  const planningB = readArtifactSource(path.join(root, 'planning', 'b.md'), readText);
  if (typeof planningB !== 'string') return { kind: 'unreadable', containment: planningB };
  const planningPlan = readArtifactSource(path.join(root, 'planning', 'plan.md'), readText);
  if (typeof planningPlan !== 'string') return { kind: 'unreadable', containment: planningPlan };
  const implementationA = readArtifactSource(path.join(root, 'implementation', 'a.md'), readText);
  if (typeof implementationA !== 'string') return { kind: 'unreadable', containment: implementationA };
  const implementationB = readArtifactSource(path.join(root, 'implementation', 'b.md'), readText);
  if (typeof implementationB !== 'string') return { kind: 'unreadable', containment: implementationB };
  const implementationPlan = readArtifactSource(path.join(root, 'implementation', 'plan.md'), readText);
  if (typeof implementationPlan !== 'string') return { kind: 'unreadable', containment: implementationPlan };
  return {
    kind: 'complete',
    sources: { planningA, planningB, planningPlan, implementationA, implementationB, implementationPlan }
  };
}

function readArtifactSource(
  filePath: string,
  readText: (filePath: string) => string
): string | Extract<TargetContainment, { kind: 'artifact-read' }> {
  try {
    return readText(filePath);
  } catch (error) {
    if (error instanceof Error && 'code' in error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT' || code === 'EACCES' || code === 'EPERM') {
        return { kind: 'artifact-read', path: filePath, code, message: error.message };
      }
    }
    throw error;
  }
}

export function parseObservedPairFile(
  raw: string,
  filePath: string,
  parse: typeof parsePairFile = parsePairFile
): { kind: 'parsed'; pairFile: PairFile } | { kind: 'contained'; containment: TargetContainment } {
  try {
    return { kind: 'parsed', pairFile: parse(raw, filePath) };
  } catch (error) {
    if (error instanceof OrchestratorRefusalError && error.reason === 'pair-record-incompatible') {
      return { kind: 'contained', containment: { kind: 'pair-file-parse', path: filePath, message: error.message } };
    }
    throw error;
  }
}

function containmentReason(containment: TargetContainment): string {
  if (containment.kind === 'run-status') return `degraded:status-${containment.verdict}`;
  return containment.kind === 'artifact-read' ? 'degraded:artifact-unreadable' : 'degraded:pair-file-unparseable';
}

export function defaultObservationEffects(execRoot: string, controlRoot: string): ObservationEffects {
  return {
    now: (): string => new Date().toISOString(),
    observeClaimantProcesses: (): ReturnType<typeof observeProcessTable>['rows'] => observeProcessTable().rows,
    readSessionDeclarations: (tuple): ReturnType<typeof readSessionDeclarations> =>
      readSessionDeclarations(controlRoot, tuple),
    readText: (filePath: string): string => fs.readFileSync(filePath, 'utf8'),
    readTargetStatus: (target: ActivePairTarget): ObservedTargetStatusRead => readTargetStatus(controlRoot, target),
    resolveGitRoot: gitRootOrNull,
    resolveProcessCwd: (paneId: string): string | null => processCwdOrNull(execRoot, paneId),
    runHerdr: (args: readonly string[]): string => runHerdr(execRoot, args)
  };
}

function minimalTarget(
  target: ActivePairTarget,
  quietReason: string,
  containment: TargetContainment | null
): TargetObservation {
  const targetRef = activePairTargetRef(target);
  const minimal = {
    actionObservations: [],
    authorizedActions: [],
    benchStateKeyFingerprint: null,
    containment,
    phase: target.phase,
    quietReason,
    targetFingerprint: '',
    targetKey: targetKey(targetRef),
    targetPath: targetPath(targetRef)
  };
  return { ...minimal, targetFingerprint: targetFingerprint(minimal) };
}

export function observeTarget(request: {
  config: IssuesOrchestrator | undefined;
  controlRoot: string;
  driver: DriverObservation;
  effects: ObservationEffects;
  pairByLabel: ReadonlyMap<string, readonly DiscoveredPair[]>;
  readSurface: (paneId: string) => PromptSurface;
  target: ActivePairTarget;
}): TargetObservation {
  const status = request.effects.readTargetStatus(request.target);
  if (status === null) return minimalTarget(request.target, 'degraded:status-read', null);
  if (!('statusState' in status)) {
    const containment: TargetContainment = {
      kind: 'run-status',
      verdict: status.verdict,
      remedy: status.remedy,
      diagnostic: status.diagnostic
    };
    return minimalTarget(request.target, containmentReason(containment), containment);
  }
  const targetRef = activePairTargetRef(request.target);
  const artifactResult = artifactSources(request.controlRoot, request.target, (filePath) =>
    request.effects.readText(filePath)
  );
  if (artifactResult.kind === 'unreadable') {
    return minimalTarget(request.target, containmentReason(artifactResult.containment), artifactResult.containment);
  }
  const pairPath = path.join(request.controlRoot, request.target.pairFilePath);
  const pairResult = parseObservedPairFile(request.effects.readText(pairPath), request.target.pairFilePath);
  if (pairResult.kind === 'contained') {
    return minimalTarget(request.target, containmentReason(pairResult.containment), pairResult.containment);
  }
  const artifacts = parseArtifactState(artifactResult.sources, status.status);
  const targetPairs = request.pairByLabel.get(targetPath(targetRef)) ?? [];
  if (targetPairs.length > 1) return minimalTarget(request.target, 'degraded:pair-duplicate', null);
  const pair = targetPairs[0] ?? null;
  const pairFile = pairResult.pairFile;
  return observationFromDecision({
    config: request.config,
    controlRoot: request.controlRoot,
    decision: reduceDispatch(
      reducerInput({ target: request.target, status: status.status, artifacts, config: request.config })
    ),
    driver: request.driver,
    pair,
    pairFile,
    phase: request.target.phase,
    readSurface: request.readSurface,
    status: status.status,
    target: request.target,
    targetRef,
    artifacts
  });
}

interface BoardSnapshotRequest {
  config: IssuesOrchestrator | undefined;
  controlRoot: string;
  effects: ObservationEffects;
  snapshot: ReturnType<typeof parseSnapshotEnvelope>;
  workspaceId: string;
  workspaceIds: readonly string[];
}

function observedLanes(request: BoardSnapshotRequest): BoardObservation['lanes'] {
  const claimantProcesses = request.workspaceIds.length === 0 ? [] : request.effects.observeClaimantProcesses();
  return Object.fromEntries(
    request.workspaceIds.map((workspaceId) => [
      workspaceId,
      workspaceIssueMasterLane({
        controlRoot: request.controlRoot,
        claimantProcesses,
        readDeclarations: (tuple) => request.effects.readSessionDeclarations(tuple),
        snapshot: request.snapshot,
        workspaceId,
        resolveGitRoot: (cwd) => request.effects.resolveGitRoot(cwd),
        resolveProcessCwd: (paneId) => request.effects.resolveProcessCwd(paneId)
      })
    ])
  );
}

function observeBoardFromSnapshot(request: BoardSnapshotRequest): BoardObservation {
  const lanes = observedLanes(request);
  const driver = observeDriver(request.controlRoot, request.workspaceId);
  const livePairs = discoverPairOutcomes(
    request.snapshot,
    normalizePath(request.controlRoot),
    request.workspaceId
  ).flatMap((outcome) => (outcome.kind === 'pair' ? [outcome.pair] : []));
  const pairByLabel = new Map<string, readonly DiscoveredPair[]>();
  for (const pair of livePairs) {
    const existing = pairByLabel.get(pair.label) ?? [];
    pairByLabel.set(pair.label, [...existing, pair]);
  }
  const paneSurfaceCache = new Map<string, PromptSurface>();
  const readSurface = (paneId: string): PromptSurface => {
    const cached = paneSurfaceCache.get(paneId);
    if (cached !== undefined) return cached;
    const surface = classifyPromptSurface(
      request.snapshot,
      paneId,
      stripFaintGhostText(request.effects.runHerdr(['pane', 'read', paneId, '--format', 'ansi']))
    );
    paneSurfaceCache.set(paneId, surface);
    return surface;
  };
  const targets = listActivePairTargets(request.controlRoot)
    .map((target): TargetObservation =>
      observeTarget({
        config: request.config,
        controlRoot: request.controlRoot,
        driver,
        effects: request.effects,
        pairByLabel,
        readSurface,
        target
      })
    )
    .sort((left, right) => left.targetKey.localeCompare(right.targetKey));
  return {
    observedAt: request.effects.now(),
    currentObservationExtensions: writeIssueMasterContainmentState({}, issueMasterContainmentState(targets)),
    targets,
    driver,
    lanes,
    health: observationHealth(lanes, driver, targets)
  };
}

export function observeBoard(
  execRoot: string,
  workspaceId: string,
  previous: LivenessState | null,
  effects?: ObservationEffects
): BoardObservation {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const observationEffects = effects ?? defaultObservationEffects(execRoot, controlRoot);
  const snapshot = parseSnapshotEnvelope(observationEffects.runHerdr(['api', 'snapshot']), 'herdr api snapshot');
  return observeBoardFromSnapshot({
    config: readConfig(controlRoot).orchestrator,
    controlRoot,
    effects: observationEffects,
    snapshot,
    workspaceId,
    workspaceIds: [workspaceId]
  });
}

export function observeStopBoard(request: {
  controlRoot: string;
  effects?: ObservationEffects;
  paneId: string;
  workspaceId: string;
}): BoardObservation {
  const observationEffects = request.effects ?? defaultObservationEffects(request.controlRoot, request.controlRoot);
  const config = readConfig(request.controlRoot).orchestrator;
  const snapshot = parseSnapshotEnvelope(observationEffects.runHerdr(['api', 'snapshot']), 'herdr api snapshot');
  const topology = classifyIssueMasterTopology({
    controlRoot: request.controlRoot,
    resolveGitRoot: (cwd) => observationEffects.resolveGitRoot(cwd),
    resolveProcessCwd: (paneId) => observationEffects.resolveProcessCwd(paneId),
    snapshot,
    workspaceId: request.workspaceId
  });
  const workspaceIds =
    topology.selection === 'matched' && topology.paneId === request.paneId ? [request.workspaceId] : [];
  return observeBoardFromSnapshot({
    config,
    controlRoot: request.controlRoot,
    effects: observationEffects,
    snapshot,
    workspaceId: request.workspaceId,
    workspaceIds
  });
}

function observationHealth(
  lanes: BoardObservation['lanes'],
  driver: DriverObservation,
  targets: readonly TargetObservation[]
): BoardObservation['health'] {
  const laneReasons = Object.entries(lanes).flatMap(([workspaceId, lane]) =>
    lane.health.reasons.map((reason) => `${workspaceId}:${reason}`)
  );
  if (Object.values(lanes).some((lane) => lane.health.kind === 'ambiguous'))
    return { kind: 'ambiguous', reasons: laneReasons };
  if (Object.values(lanes).some((lane) => lane.health.kind === 'dead')) return { kind: 'dead', reasons: laneReasons };
  const reasons = [
    ...laneReasons,
    ...(driver.kind === 'degraded' ? [driver.reason] : []),
    ...targets.flatMap((target) => (target.quietReason?.startsWith('degraded:') ? [target.quietReason] : []))
  ];
  return reasons.length === 0
    ? { kind: 'ok', reasons: [] }
    : { kind: 'degraded', reasons: [...new Set(reasons)].sort() };
}

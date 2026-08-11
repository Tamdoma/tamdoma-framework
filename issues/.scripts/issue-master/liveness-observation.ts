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
import { configuredImplementationRebuttalGate } from '../lifecycle';
import {
  benchStateKey,
  classifyPromptSurface,
  discoverPairOutcomes,
  parseArtifactState,
  parseSnapshotEnvelope,
  reduceDispatch,
  renderDispatchPrompt,
  stripFaintGhostText,
  targetKey,
  targetLabel,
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
  DriverOutcomeSummary,
  LivenessState,
  ObservationEffects,
  TargetContainment,
  TargetObservation,
  ObservedTargetStatusRead
} from './liveness-model';
import { ACTIONABLE_SURFACES } from './liveness-model';
import { classifyDriverCoverage, type DriverCoverageClass } from './liveness-driver-coverage';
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
import { artifactSources, containmentReason, parseObservedPairFile } from './liveness-target-sources';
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
    implementationRebuttalGate: configuredImplementationRebuttalGate(request.config),
    rebuttalRounds: request.config?.rebuttal_rounds ?? 1
  };
}

interface DecisionObservationRequest {
  config: IssuesOrchestrator | undefined;
  controlRoot: string;
  decision: ReducerDecision;
  driver: DriverObservation;
  now: string;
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
  if (coverage === 'degraded' || coverage === 'suppressed') return 'degraded-driver';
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
  const prompt = renderDispatchPrompt(action, runtime, request.config ?? {}, request.target.pairRoot);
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

type DispatchQuietContext = {
  request: DecisionObservationRequest;
  targetKey: string;
  driverCoverage: DriverCoverageClass;
  paneBlocked: boolean;
  emptyDispatch: boolean;
};

// The evidence-precedence join for a driveable target: driver degradation first, then the
// driver's own suppression or silence for exactly this step, then the empty-dispatch quiet state.
function dispatchQuietReason(context: DispatchQuietContext): string | null {
  const { request, emptyDispatch } = context;
  if (request.driver.kind === 'degraded') return `degraded:${request.driver.reason}`;
  const evidenceReason = evidenceDegradationReason(context);
  if (evidenceReason !== null) return evidenceReason;
  return emptyDispatch ? 'dispatch-empty' : null;
}

function evidenceDegradationReason(context: DispatchQuietContext): string | null {
  const { request, targetKey: targetKeyValue, driverCoverage, paneBlocked } = context;
  if (paneBlocked || driverCoverage === 'covered' || driverCoverage === 'residue') return null;
  const suppression = request.driver.outcomes.find(
    (entry): entry is Extract<DriverOutcomeSummary, { outcome: 'suppressed' }> =>
      entry.outcome === 'suppressed' &&
      entry.targetKey === targetKeyValue &&
      entry.phase === request.phase &&
      entry.nextStep === request.status.next_step
  );
  if (suppression !== undefined)
    return `degraded:${targetKeyValue} next_step=${request.status.next_step} suppressed:${suppression.reason}`;
  return request.driver.kind === 'live' && request.driver.cursor !== null
    ? `degraded:${targetKeyValue} next_step=${request.status.next_step} no-current-driver-evidence`
    : null;
}

export function observationFromDecision(request: DecisionObservationRequest): TargetObservation {
  const base = {
    phase: request.phase,
    targetKey: targetKey(request.targetRef),
    targetPath: targetLabel(request.targetRef)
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
  const driverCoverage = classifyDriverCoverage({
    driver: request.driver,
    targetKey: base.targetKey,
    benchFingerprint,
    now: request.now,
    step: { phase: request.phase, nextStep: request.status.next_step }
  });
  const actionObservations: ActionObservation[] = [];
  const authorizedActions: AuthorizedActionSummary[] = [];
  for (const action of request.decision.actions) {
    const result = observeDispatchAction(request, action, base, driverCoverage);
    actionObservations.push(result.observation);
    if (result.summary !== null) authorizedActions.push(result.summary);
  }
  const paneBlocked = actionObservations.some((entry) =>
    ['occupied-input', 'target-unsettled', 'unrecognized-surface'].includes(entry.outcome)
  );
  const quietReason = dispatchQuietReason({
    request,
    targetKey: base.targetKey,
    driverCoverage,
    paneBlocked,
    emptyDispatch: authorizedActions.length === 0 && actionObservations.length === 0
  });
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
    targetPath: targetLabel(targetRef)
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
  const targetPairs = request.pairByLabel.get(targetLabel(targetRef)) ?? [];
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
    now: request.effects.now(),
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

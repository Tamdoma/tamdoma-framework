import * as fs from 'fs';
import * as path from 'path';
import {
  readConfig,
  resolveControlRoot,
  configuredImplementationRebuttalGate,
  type ActivePairTarget,
  type IssuePhase,
  type IssuesOrchestrator
} from '../lifecycle';
import {
  benchStateKey,
  parseArtifactState,
  pairTabLabel,
  parseSnapshotEnvelope,
  reduceDispatch,
  renderDispatchPrompt,
  requireOrchestratorRefusal,
  targetKey,
  targetLabel,
  type DiscoveredPair,
  pendingQuestionFailureField,
  type PendingQuestionMarkerFailure,
  type PendingQuestionMarkerScan,
  type PairFile,
  type PromptSurface,
  type ReducerDecision,
  type TargetRef,
  type VersionedParsedRunStatus
} from '../pair-orchestrator';
import {
  ACTIONABLE_SURFACES,
  emptyTargetReconcileFacts,
  type ActionObservation,
  type AuthorizedActionSummary,
  type BoardObservation,
  type DriverObservation,
  type DriverOutcomeSummary,
  type LivenessState,
  type ObservationEffects,
  type TargetContainment,
  type TargetObservation,
  type ObservedTargetStatusRead
} from './liveness-model';
import type { SeriesInconsistency } from '../lifecycle';
import {
  classifyDriverCoverage,
  driverAcknowledgedStep,
  driverFailureEvidence,
  type DriverCoverageClass,
  type DriverFailureEvidence
} from './liveness-driver-coverage';
import {
  actionObservation,
  actionSummaryFingerprint,
  activePairTargetRef,
  emptyPromptActionObservation,
  runtimeForAction,
  sha256,
  targetFingerprint
} from './liveness-policy';
import { declaredDeadPanes, type DeadPaneDeclaration } from './liveness-reconcile-facts';
import { gitRootOrNull, processCwdOrNull, readTargetStatus, runHerdr } from './liveness-boundaries';
import { artifactSources, containmentReason, parseObservedPairFile } from './liveness-target-sources';
import { classifyIssueMasterTopology } from './liveness-ownership';
import { readSessionDeclarations } from './session-registry-persistence';
import { observeProcessTable } from './session-registry-process';
import { observeInputWaitKeys } from './input-waits';
import { collectBoardObservation } from './liveness-board-observation';
import { currentBoardObservationExtensions } from './liveness-observation-extensions';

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

interface BoardSnapshotRequest {
  config: IssuesOrchestrator | undefined;
  controlRoot: string;
  effects: ObservationEffects;
  snapshot: ReturnType<typeof parseSnapshotEnvelope>;
  workspaceId: string;
  workspaceIds: readonly string[];
}

function pendingQuestionReason(failure: PendingQuestionMarkerFailure): string {
  return `degraded:pending-question-marker path=${failure.filePath} field=${pendingQuestionFailureField(failure)}`;
}

function observationHealth(
  lanes: BoardObservation['lanes'],
  driver: DriverObservation,
  targets: readonly TargetObservation[],
  request: {
    pendingQuestionFailures: readonly PendingQuestionMarkerFailure[];
    seriesInconsistencies: readonly SeriesInconsistency[];
  }
): BoardObservation['health'] {
  const laneReasons = Object.entries(lanes).flatMap(([id, { health }]) => health.reasons.map((r) => `${id}:${r}`));
  const reasons = [
    ...laneReasons,
    ...(driver.kind === 'degraded' ? [driver.reason] : []),
    ...request.pendingQuestionFailures.map(pendingQuestionReason),
    ...request.seriesInconsistencies.map(({ reason, seriesRoot, message }) => `${reason} ${seriesRoot}: ${message}`),
    ...targets.flatMap((target) => (target.quietReason?.startsWith('degraded:') ? [target.quietReason] : []))
  ];
  if (Object.values(lanes).some((lane) => lane.health.kind === 'ambiguous'))
    return { kind: 'ambiguous', reasons: laneReasons };
  if (Object.values(lanes).some((lane) => lane.health.kind === 'dead')) return { kind: 'dead', reasons: laneReasons };
  if (reasons.length === 0) return { kind: 'ok', reasons: [] };
  return { kind: 'degraded', reasons: [...new Set(reasons)].sort() };
}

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

function surfaceOutcome(surface: PromptSurface): ActionObservation['outcome'] | null {
  if (!ACTIONABLE_SURFACES.includes(surface.kind))
    throw new Error(`Unsupported prompt surface ${JSON.stringify(surface)}`);
  if (surface.kind === 'occupied-input') return 'occupied-input';
  if (surface.kind !== 'non-input') return null;
  return surface.reason === 'unrecognized-surface' ? 'unrecognized-surface' : 'target-unsettled';
}

function coverageOutcome(coverage: ReturnType<typeof classifyDriverCoverage>): ActionObservation['outcome'] | null {
  if (coverage === 'degraded' || coverage === 'suppressed' || coverage === 'failing') return 'degraded-driver';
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
): { observation: ActionObservation; summary: AuthorizedActionSummary | null; templateRenderRefused?: true } {
  const runtime = runtimeForAction(action, request.pairFile, request.pair);
  if (runtime === null) {
    return { observation: emptyPromptActionObservation(action, base.targetKey, 'target-unsettled'), summary: null };
  }
  let prompt: string;
  try {
    prompt = renderDispatchPrompt(action, runtime, request.config ?? {}, request.target.pairRoot);
  } catch (error) {
    requireOrchestratorRefusal(error);
    return {
      observation: emptyPromptActionObservation(action, base.targetKey, 'degraded-driver'),
      summary: null,
      templateRenderRefused: true
    };
  }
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
    return { observation: actionObservation(action, fingerprint, blockedByPane, prompt), summary: null };
  const blockedByCoverage = coverageOutcome(driverCoverage);
  if (blockedByCoverage !== null)
    return { observation: actionObservation(action, fingerprint, blockedByCoverage, prompt), summary: null };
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
    observation: actionObservation(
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
  failure: DriverFailureEvidence | null;
  paneBlocked: boolean;
  emptyDispatch: boolean;
};

// The evidence-precedence join: driver degradation, the driver's own failure evidence, then
// suppression/silence, then empty dispatch. Failure evidence outranks the pane guard because it is
// the driver's own report — an occupied pane cannot refute a journaled transport failure.
function dispatchQuietReason(context: DispatchQuietContext): string | null {
  const { request, emptyDispatch } = context;
  if (request.driver.kind === 'degraded') return `degraded:${request.driver.reason}`;
  if (context.failure !== null)
    return `degraded:${context.targetKey} next_step=${request.status.next_step} failing:${context.failure.exitClass}:${context.failure.reason}`;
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
  const deadPanes = declaredDeadPanes(request.pairFile, request.pair);
  if (request.decision.kind === 'dispatch') return dispatchObservation(request, request.decision, base, deadPanes);
  const target = {
    ...base,
    quietReason: request.decision.kind === 'merge-release' ? 'merge-release' : request.decision.kind,
    actionObservations: [],
    authorizedActions: [],
    benchStateKeyFingerprint: null,
    containment: null,
    inputWaitKeys: [],
    reconcile: { ...emptyTargetReconcileFacts(), deadPanes, nextStep: request.status.next_step },
    targetFingerprint: ''
  };
  return { ...target, targetFingerprint: targetFingerprint(target) };
}

function dispatchObservation(
  request: DecisionObservationRequest,
  decision: Extract<ReducerDecision, { kind: 'dispatch' }>,
  base: { phase: IssuePhase; targetKey: string; targetPath: string },
  deadPanes: readonly DeadPaneDeclaration[]
): TargetObservation {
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
  const coverageRequest = {
    driver: request.driver,
    targetKey: base.targetKey,
    benchFingerprint,
    now: request.now,
    step: { phase: request.phase, nextStep: request.status.next_step }
  };
  const driverCoverage = classifyDriverCoverage(coverageRequest);
  const failure = driverFailureEvidence(coverageRequest);
  const actionObservations: ActionObservation[] = [],
    authorizedActions: AuthorizedActionSummary[] = [];
  let templateRenderRefused = false;
  for (const action of decision.actions) {
    const result = observeDispatchAction(request, action, base, driverCoverage);
    actionObservations.push(result.observation);
    if (result.summary !== null) authorizedActions.push(result.summary);
    templateRenderRefused ||= result.templateRenderRefused === true;
  }
  const paneBlocked = actionObservations.some((entry) =>
    ['occupied-input', 'target-unsettled', 'unrecognized-surface'].includes(entry.outcome)
  );
  const target = {
    ...base,
    quietReason: templateRenderRefused
      ? 'degraded:template-render'
      : dispatchQuietReason({
          request,
          targetKey: base.targetKey,
          driverCoverage,
          failure,
          paneBlocked,
          emptyDispatch: authorizedActions.length === 0 && actionObservations.length === 0
        }),
    actionObservations: actionObservations.sort((left, right) =>
      `${left.slot}:${left.actionId}`.localeCompare(`${right.slot}:${right.actionId}`)
    ),
    authorizedActions: authorizedActions.sort((left, right) => left.fingerprint.localeCompare(right.fingerprint)),
    benchStateKeyFingerprint: benchFingerprint,
    containment: null,
    inputWaitKeys: [],
    reconcile: {
      acknowledged: driverAcknowledgedStep(coverageRequest),
      coverage: driverCoverage,
      deadPanes,
      failureReason: failure === null ? null : `${failure.exitClass}:${failure.reason}`,
      nextStep: request.status.next_step,
      paneBlocked
    },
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
  containment: TargetContainment | null,
  inputWaitKeys: readonly string[]
): TargetObservation {
  const targetRef = activePairTargetRef(target);
  const minimal = {
    actionObservations: [],
    authorizedActions: [],
    benchStateKeyFingerprint: null,
    containment,
    inputWaitKeys,
    phase: target.phase,
    quietReason,
    reconcile: emptyTargetReconcileFacts(),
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
  pendingQuestions: PendingQuestionMarkerScan;
  readDetectionSurface: (paneId: string) => string;
  readSurface: (paneId: string) => PromptSurface;
  target: ActivePairTarget;
}): TargetObservation {
  const targetRef = activePairTargetRef(request.target);
  const targetPairs = request.pairByLabel.get(pairTabLabel(targetRef)) ?? [];
  const paneIds = new Set(targetPairs.flatMap((pair) => [pair.slots.a.paneId, pair.slots.b.paneId]));
  const markerKeys = request.pendingQuestions.markers
    .filter((marker) => paneIds.has(marker.pane_id))
    .map((marker) => `pending-question:${JSON.stringify([marker.pane_id, marker.question_id, marker.opened_at])}`)
    .sort();
  const minimal = (quietReason: string, containment: TargetContainment | null): TargetObservation =>
    minimalTarget(request.target, quietReason, containment, markerKeys);
  const status = request.effects.readTargetStatus(request.target);
  if (status === null) return minimal('degraded:status-read', null);
  if (!('statusState' in status)) {
    const containment: TargetContainment = {
      kind: 'run-status',
      verdict: status.verdict,
      remedy: status.remedy,
      diagnostic: status.diagnostic
    };
    return minimal(containmentReason(containment), containment);
  }
  const artifactResult = artifactSources(request.controlRoot, request.target, (filePath) =>
    request.effects.readText(filePath)
  );
  if (artifactResult.kind === 'unreadable') {
    return minimal(containmentReason(artifactResult.containment), artifactResult.containment);
  }
  const pairPath = path.join(request.controlRoot, request.target.pairFilePath);
  const pairResult = parseObservedPairFile(request.effects.readText(pairPath), request.target.pairFilePath);
  if (pairResult.kind === 'contained') {
    return minimal(containmentReason(pairResult.containment), pairResult.containment);
  }
  const artifacts = parseArtifactState(artifactResult.sources, status.status);
  if (targetPairs.length > 1) return minimal('degraded:pair-duplicate', null);
  const pair = targetPairs[0] ?? null;
  const pairFile = pairResult.pairFile;
  const decision = reduceDispatch(
    reducerInput({ target: request.target, status: status.status, artifacts, config: request.config })
  );
  const observation = observationFromDecision({
    config: request.config,
    controlRoot: request.controlRoot,
    decision,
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
  return {
    ...observation,
    inputWaitKeys: [
      ...new Set([...observeInputWaitKeys(decision, pair, request.readDetectionSurface), ...markerKeys])
    ].sort()
  };
}

function observeBoardFromSnapshot(request: BoardSnapshotRequest): BoardObservation {
  const { driver, lanes, pendingQuestionFailures, provisionalPairs, seriesInconsistencies, targets } =
    collectBoardObservation({
      ...request,
      observeTarget
    });
  return {
    observedAt: request.effects.now(),
    currentObservationExtensions: currentBoardObservationExtensions(targets, request),
    targets,
    provisionalPairs,
    driver,
    lanes,
    health: observationHealth(lanes, driver, targets, { pendingQuestionFailures, seriesInconsistencies })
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
    config: readConfig(request.controlRoot).orchestrator,
    controlRoot: request.controlRoot,
    effects: observationEffects,
    snapshot,
    workspaceId: request.workspaceId,
    workspaceIds
  });
}

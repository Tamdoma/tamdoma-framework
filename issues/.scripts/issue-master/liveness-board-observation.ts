import { listPairTargetsResult, type IssuesOrchestrator } from '../lifecycle';
import type { SeriesInconsistency } from '../lifecycle';
import {
  classifyPromptSurface,
  discoverPairOutcomes,
  readPendingQuestionMarkers,
  stripFaintGhostText,
  type PendingQuestionMarkerFailure,
  type PromptSurface,
  type parseSnapshotEnvelope
} from '../pair-orchestrator';
import { observeDriver } from './liveness-boundaries';
import { createDetectionSurfaceReader, createPaneReadCache } from './input-waits';
import type { BoardObservation, ObservationEffects, TargetObservation } from './liveness-model';
import type { observeTarget } from './liveness-observation';
import { workspaceIssueMasterLane } from './liveness-ownership';
import { normalizePath } from './path-normalization';
import { groupPairsByLabel, observeProvisionalPairs } from './provisional-pair-observation';

interface BoardSnapshotRequest {
  config: IssuesOrchestrator | undefined;
  controlRoot: string;
  effects: ObservationEffects;
  observeTarget: typeof observeTarget;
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

export function collectBoardObservation(request: BoardSnapshotRequest): {
  driver: BoardObservation['driver'];
  lanes: BoardObservation['lanes'];
  pendingQuestionFailures: readonly PendingQuestionMarkerFailure[];
  provisionalPairs: NonNullable<BoardObservation['provisionalPairs']>;
  seriesInconsistencies: readonly SeriesInconsistency[];
  targets: readonly TargetObservation[];
} {
  const pendingQuestions = readPendingQuestionMarkers(request.controlRoot);
  const lanes = observedLanes(request);
  const driver = observeDriver(request.controlRoot, request.workspaceId);
  const livePairs = discoverPairOutcomes(
    request.snapshot,
    normalizePath(request.controlRoot),
    request.workspaceId
  ).flatMap((outcome) => (outcome.kind === 'pair' ? [outcome.pair] : []));
  const pairByLabel = groupPairsByLabel(livePairs);
  const readSurface = createPaneReadCache((paneId): PromptSurface =>
    classifyPromptSurface(
      request.snapshot,
      paneId,
      stripFaintGhostText(request.effects.runHerdr(['pane', 'read', paneId, '--format', 'ansi']))
    )
  );
  const readDetectionSurface = createDetectionSurfaceReader((args) => request.effects.runHerdr(args));
  const discovery = listPairTargetsResult(request.controlRoot);
  const targets = discovery.targets
    .map((target): TargetObservation =>
      request.observeTarget({
        config: request.config,
        controlRoot: request.controlRoot,
        driver,
        effects: request.effects,
        pairByLabel,
        pendingQuestions,
        readDetectionSurface,
        readSurface,
        target
      })
    )
    .sort((left, right) => left.targetKey.localeCompare(right.targetKey));
  const provisionalPairs = observeProvisionalPairs({
    config: request.config,
    controlRoot: request.controlRoot,
    driver,
    livePairs,
    targetPaths: targets.map((target) => target.targetPath)
  });
  return {
    driver,
    lanes,
    pendingQuestionFailures: pendingQuestions.failures,
    provisionalPairs,
    seriesInconsistencies: discovery.inconsistencies,
    targets
  };
}

import type { ActivePairTarget, IssuePhase, SeriesState, VersionedRunStatus } from '../lifecycle';
import {
  RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS,
  discoverSeriesStates,
  listPairTargetsResult,
  readActivePairTargetRunStatus,
  readConfig,
  reduceRunStatusBlockLedger,
  resolveControlRoot,
  runStatusBlockedLedger
} from '../lifecycle';
import type { DiscoveredPair, PairPane, PromptSurface } from '../pair-orchestrator';
import {
  classifyPromptSurface,
  discoverPairOutcomes,
  listImplementationFootprints,
  parseSnapshotEnvelope,
  renderWipBoard,
  pairTabLabel,
  readPendingQuestionMarkers,
  stripFaintGhostText,
  targetKey,
  targetLabel,
  type PendingQuestionMarker,
  type PendingQuestionMarkerScan
} from '../pair-orchestrator';
import * as fs from 'fs';
import * as path from 'path';
import { CONTINUITY_DEBT_PATH, parseContinuityDebt } from '../lifecycle/continuity-codec';
import type { BoardRow } from './board-model';
import { runBoardCommand } from './board-effects';
import { activePairTargetRef } from './liveness-policy';
import { boardHeader, renderBoard } from './board-render';

export interface BoardSourceEffects {
  now: () => string;
  readCommit: (controlRoot: string) => string;
  // Raw pane text for the settled-surface cross-check; null when the pane read fails, which
  // renders the claimed status without surface evidence rather than failing the whole board.
  readPaneText: (paneId: string) => string | null;
  readPendingQuestions: (controlRoot: string) => PendingQuestionMarkerScan;
  readSnapshot: () => string;
}

export interface BoardCliContext {
  controlRoot: string;
  effects: BoardSourceEffects;
}

function runCommand(command: string, args: readonly string[], cwd: string): string {
  const result = runBoardCommand(command, args, cwd);
  if (result.status !== 0)
    throw new Error(`${command} ${args.join(' ')} exited ${String(result.status)}: ${result.stderr}`);
  return result.stdout;
}

export function defaultBoardSourceEffects(controlRoot: string): BoardSourceEffects {
  return {
    now: () => new Date().toISOString(),
    readCommit: (root) => runCommand('git', ['rev-parse', '--short', 'HEAD'], root).trim(),
    readPaneText: (paneId) => {
      const result = runBoardCommand(
        process.env.HERDR_BIN_PATH ?? 'herdr',
        ['pane', 'read', paneId, '--format', 'ansi'],
        controlRoot
      );
      return result.status === 0 ? result.stdout : null;
    },
    readPendingQuestions: readPendingQuestionMarkers,
    readSnapshot: () => runCommand(process.env.HERDR_BIN_PATH ?? 'herdr', ['api', 'snapshot'], controlRoot)
  };
}

export function defaultBoardCliContext(execRoot: string): BoardCliContext {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  return { controlRoot, effects: defaultBoardSourceEffects(controlRoot) };
}

export function renderBoardCli(context: BoardCliContext, workspaceId: string): string {
  const rows = collectBoardRowsFromControlRoot(context.controlRoot, workspaceId, context.effects);
  return renderBoard(boardHeader(context.effects.now(), context.effects.readCommit(context.controlRoot), 0), rows, []);
}

interface PendingQuestionBoardState {
  failures: ReadonlySet<string>;
  markers: ReadonlyMap<string, PendingQuestionMarker>;
}

function pendingQuestionBoardState(scan: PendingQuestionMarkerScan): PendingQuestionBoardState {
  return {
    failures: new Set(scan.failures.flatMap((failure) => (failure.paneId === undefined ? [] : [failure.paneId]))),
    markers: new Map(scan.markers.map((marker) => [marker.pane_id, marker]))
  };
}

// A pane claiming idle/done whose composer is not a recognizable prompt surface settled into
// something other than a deliverable prompt (errored turn, mid-render, alternate screen), so the
// board annotates the claim instead of repeating it. A null surface read keeps the plain claim.
function settledPaneStatus(pane: PairPane, readSettledSurface: (pane: PairPane) => PromptSurface | null): string {
  if (pane.status !== 'idle' && pane.status !== 'done') return pane.status;
  const surface = readSettledSurface(pane);
  return surface?.kind === 'non-input' ? `${pane.status} (unsettled surface)` : pane.status;
}

export function slotsCell(
  pair: DiscoveredPair | undefined,
  pendingQuestions: PendingQuestionBoardState,
  readSettledSurface: (pane: PairPane) => PromptSurface | null
): string {
  if (pair === undefined) return 'no pair';
  return (['a', 'b'] as const)
    .map((slot) => {
      const pane = pair.slots[slot];
      const marker = pendingQuestions.markers.get(pane.paneId);
      const status =
        marker === undefined
          ? pendingQuestions.failures.has(pane.paneId)
            ? 'unknown'
            : settledPaneStatus(pane, readSettledSurface)
          : `waiting-on-operator question=${marker.question_id}`;
      return `${slot.toUpperCase()} ${status}`;
    })
    .join(', ');
}

function queueCell(queued: readonly { owner: string }[]): string {
  const owners = [...new Set(queued.map((entry) => entry.owner))].sort();
  return owners.length === 0 ? '' : `queued behind ${owners.join(', ')}`;
}

function diagnosticPhase(seriesStates: readonly SeriesState[], series: string): IssuePhase {
  const state = seriesStates.find((candidate) => candidate.series === series);
  if (state === undefined) return 'P-draft';
  const firstLeaf = Object.keys(state.leaves).sort((left, right) => left.localeCompare(right))[0];
  return firstLeaf === undefined ? 'P-draft' : state.leaves[firstLeaf].phase;
}

// A block whose route has no automatic recovery has already been decided by the house-rule table at
// `open-block` time: a `record-debt-and-proceed` route closes in the same write, so an unresolved one
// still on the ledger is parked (W4). The board says so, because `block.resolve` alone reads like
// work in progress.
export function parkedAnomaly(status: VersionedRunStatus): string {
  if (status.next_step !== 'block.resolve') return '';
  const reduction = reduceRunStatusBlockLedger(runStatusBlockedLedger(status)?.events ?? [], (field, message) => {
    throw new Error(`Unexpected invalid blocked ledger ${JSON.stringify({ field, message })}`);
  });
  const oldest = reduction.unresolvedOpenedEvents[0];
  return oldest !== undefined &&
    !(RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS as readonly string[]).includes(oldest.route.kind)
    ? 'parked'
    : '';
}

function nextStepOf(execRoot: string, target: ActivePairTarget): { anomaly: string; nextStep: string } {
  const read = readActivePairTargetRunStatus(execRoot, target);
  if ('statusState' in read)
    return read.statusState === 'present'
      ? { anomaly: parkedAnomaly(read.status), nextStep: read.status.next_step }
      : { anomaly: '', nextStep: '-' };
  return { anomaly: `run-status ${read.verdict}`, nextStep: '-' };
}

// Debt-first ordering source: continuity debt rows whose `owner` names a lifecycle target key. The
// board only orders by this — it never gates on it — and an absent or future-protocol debt file
// simply orders nothing first.
function wallOwnerTargetKeys(controlRoot: string): ReadonlySet<string> {
  const debtPath = path.join(controlRoot, CONTINUITY_DEBT_PATH);
  if (!fs.existsSync(debtPath)) return new Set();
  const read = parseContinuityDebt(fs.readFileSync(debtPath, 'utf8'), CONTINUITY_DEBT_PATH);
  return read.verdict === 'current'
    ? new Set(read.document.debt.flatMap((item) => (item.owner === undefined ? [] : [item.owner])))
    : new Set();
}

// One row per paired lifecycle target, including D-merge, joined to live Herdr evidence by tab label and to the WIP
// guard by target key. A tab that cannot be discovered is reported as `no pair`, never dropped:
// a missing pair is exactly the kind of thing the operator needs the board to show.
function collectBoardRowsFromControlRoot(
  controlRoot: string,
  workspaceId: string,
  effects: BoardSourceEffects
): BoardRow[] {
  const snapshot = parseSnapshotEnvelope(effects.readSnapshot(), 'herdr api snapshot');
  const pendingQuestions = pendingQuestionBoardState(effects.readPendingQuestions(controlRoot));
  // pi panes are registry-invisible in the snapshot, so the pane's own discovered status is passed
  // as the classifier's registry-invisible fallback; without it every pi pane reads 'unsettled-pane'.
  const surfaceCache = new Map<string, PromptSurface | null>();
  const readSettledSurface = (pane: PairPane): PromptSurface | null => {
    const cached = surfaceCache.get(pane.paneId);
    if (cached !== undefined) return cached;
    const text = effects.readPaneText(pane.paneId);
    const surface =
      text === null ? null : classifyPromptSurface(snapshot, pane.paneId, stripFaintGhostText(text), pane.status);
    surfaceCache.set(pane.paneId, surface);
    return surface;
  };
  const pairs = new Map(
    discoverPairOutcomes(snapshot, controlRoot, workspaceId)
      .filter((outcome) => outcome.kind === 'pair')
      .map((outcome) => [outcome.pair.label, outcome.pair] as const)
  );
  const wip = new Map(renderWipBoard(listImplementationFootprints(controlRoot)).map((row) => [row.targetKey, row]));
  const discovery = listPairTargetsResult(controlRoot);
  const wallOwners = wallOwnerTargetKeys(controlRoot);
  const healthyRows = discovery.targets.map((target) => {
    const ref = activePairTargetRef(target);
    const label = targetLabel(ref);
    const key = targetKey(ref);
    const status = nextStepOf(controlRoot, target);
    return {
      anomaly: status.anomaly,
      label,
      nextStep: status.nextStep,
      phase: target.phase,
      queue: queueCell(wip.get(key)?.queued ?? []),
      slots: slotsCell(pairs.get(pairTabLabel(ref)), pendingQuestions, readSettledSurface),
      targetKey: key,
      wallOwner: wallOwners.has(key)
    };
  });
  const seriesStates = discoverSeriesStates(controlRoot, readConfig(controlRoot));
  const diagnosticRows = [...discovery.inconsistencies]
    .sort((left, right) => left.seriesRoot.localeCompare(right.seriesRoot))
    .map((inconsistency): BoardRow => ({
      anomaly: `${inconsistency.reason} ${inconsistency.seriesRoot}`,
      label: inconsistency.seriesRoot,
      nextStep: '-',
      phase: diagnosticPhase(seriesStates, inconsistency.series),
      queue: '',
      slots: '',
      targetKey: `series:${inconsistency.series}`,
      wallOwner: false
    }));
  return [...healthyRows, ...diagnosticRows];
}

export function collectBoardRows(execRoot: string, workspaceId: string, effects: BoardSourceEffects): BoardRow[] {
  return collectBoardRowsFromControlRoot(resolveControlRoot(execRoot, readConfig(execRoot)), workspaceId, effects);
}

// Every pane-scoped verb observes exactly the caller's workspace, so the guard is shared rather
// than restated: a missing id is a usage error, never a silently repo-wide read.
export function requiredWorkspaceId(verb: string): string | null {
  const workspaceId = process.env.HERDR_WORKSPACE_ID;
  if (workspaceId === undefined || workspaceId.trim().length === 0) {
    console.error(`${verb}: HERDR_WORKSPACE_ID is required; run this from inside a Herdr pane.`);
    return null;
  }
  return workspaceId.trim();
}

export function runBoardCli(argv: readonly string[]): number {
  if (argv.length !== 0) {
    console.error('Usage: issue-master-liveness.ts board');
    return 1;
  }
  const workspaceId = requiredWorkspaceId('board');
  if (workspaceId === null) return 1;
  console.log(renderBoardCli(defaultBoardCliContext(process.cwd()), workspaceId));
  return 0;
}

export const BOARD_FILE_NAME = 'board-latest.md';

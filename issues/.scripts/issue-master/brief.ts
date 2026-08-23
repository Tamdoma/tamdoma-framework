import { readConfig, resolveControlRoot } from '../lifecycle';
import * as path from 'node:path';
import type { BoardRow } from './board-model';
import type { BoardSourceEffects } from './board-sources';
import { collectBoardRows, defaultBoardSourceEffects, requiredWorkspaceId } from './board-sources';
import { watchdogLockEvidence } from './lane-activation';
import { processStartedAt, readLockOwnerFile } from './liveness-boundaries';
import { outcomeFailureEvidence } from './liveness-driver-coverage';
import { DEADMAN_MS } from './liveness-model';
import type { DriverObservation, LivenessState, WorkspaceIssueMasterLane } from './liveness-model';
import { issueMasterWorkspaceDirectory, readPersistedLivenessState } from './liveness-persistence';
import type { SessionLockEvidence } from '../pair-orchestrator';

// One wake's worth of evidence, read once. The session pays for a single tool call instead of the
// raw fresh-reads it used to compose by hand (lifecycle phases, run status, Herdr snapshot,
// liveness and driver state); the board rows are re-derived per call while the liveness block is a
// persisted snapshot whose age is bounded at render time.
export interface BriefFacts {
  commit: string;
  liveness: LivenessState | null;
  observedAt: string;
  rows: readonly BoardRow[];
  watchdogLock: SessionLockEvidence['kind'];
  workspaceId: string;
}

function cell(value: string): string {
  return value.length === 0 ? '-' : value;
}

function optional(value: string | null): string {
  return value === null ? '-' : value;
}

function slugList(slugs: readonly string[]): string {
  return slugs.length === 0 ? 'none' : [...slugs].sort().join(',');
}

// Full slugs, never abbreviations: the session echoes these rows to the operator, so the
// full-slug rule that governs its own output governs the machine output it relays.
function targetLine(row: BoardRow): string {
  return `- ${row.label} ${[
    `phase=${row.phase}`,
    `next=${cell(row.nextStep)}`,
    `slots=${cell(row.slots)}`,
    `queue=${cell(row.queue)}`,
    `anomaly=${cell(row.anomaly)}`
  ].join(' ')}`;
}

function targetLines(rows: readonly BoardRow[]): readonly string[] {
  if (rows.length === 0) return ['Targets (0): none active.'];
  return [
    `Targets (${rows.length}):`,
    ...[...rows].sort((left, right) => left.label.localeCompare(right.label)).map(targetLine)
  ];
}

// The driver's own report is the session-lock evidence: `live` means this control root holds the
// pair-orchestrator lock, `absent` means it is unclaimed or held elsewhere.
function driverLine(driver: DriverObservation): string {
  return `Driver: ${[
    driver.kind === 'degraded' && driver.reason === 'wake-pass-owner' ? 'no-watch-loop' : driver.kind,
    `pid=${driver.pid === null ? '-' : String(driver.pid)}`,
    `run=${optional(driver.runId)}`,
    `coverage=${driver.coverage.length}`,
    `outcomes=${driver.outcomes.length}`,
    `reason=${driver.kind === 'live' ? '-' : driver.reason}`
  ].join(' ')}`;
}

// The driver's own journaled failures, one line per outcome that liveness coverage would classify
// 'failing' (failure exit classes, or a non-benign suppression storm such as a block-cap freeze).
// Without these the brief renders a frozen lane as an ordinary idle target row.
function driverFailureLines(driver: DriverObservation): readonly string[] {
  return driver.outcomes.flatMap((outcome) => {
    const evidence = outcomeFailureEvidence(outcome);
    return evidence === null
      ? []
      : [`Driver failure: ${outcome.targetKey} next_step=${outcome.nextStep} ${evidence.exitClass}:${evidence.reason}`];
  });
}

function laneLines(workspaceId: string, lane: WorkspaceIssueMasterLane): readonly string[] {
  const wake = lane.lastWake;
  return [
    `Lane ${workspaceId}: ${[
      `health=${lane.health.kind}`,
      `selection=${lane.issueMaster.selection}`,
      `status=${optional(lane.issueMaster.status)}`,
      `pane=${optional(lane.issueMaster.paneId)}`,
      `session=${optional(lane.issueMaster.sessionId)}`,
      `identity=${lane.identity.kind}`,
      `transport=${lane.transport.kind}`,
      `rotation=${lane.rotation.kind}`
    ].join(' ')}`,
    `Lane ${workspaceId} last wake: ${
      wake === null ? 'none' : `reason=${wake.reason} changed=${slugList(wake.changedSlugs)} sent=${wake.sentAt}`
    }`
  ];
}

// Unlike coverage evidence, an unknown age here must fail closed because the brief must not republish stale liveness claims as current.
function livenessAge(observedAt: string, now: string): number | 'unknown' {
  const observedMs = Date.parse(observedAt);
  const nowMs = Date.parse(now);
  if (Number.isNaN(observedMs) || Number.isNaN(nowMs)) return 'unknown';
  return nowMs - observedMs;
}

function livenessLines(workspaceId: string, liveness: LivenessState | null, now: string): readonly string[] {
  if (liveness === null) return [`Liveness: absent for workspace ${workspaceId}; no lane, driver, or rotation state.`];
  const age = livenessAge(liveness.observedAt, now);
  if (age === 'unknown' || age < 0 || age > DEADMAN_MS)
    return [
      `Liveness: observed=${liveness.observedAt} age_ms=${age === 'unknown' || age < 0 ? 'unknown' : String(age)} health=unknown-because-stale changed=- actions=-`,
      'Driver: unknown-because-stale pid=- run=- coverage=- outcomes=- reason=snapshot-stale'
    ];
  return [
    `Liveness: observed=${liveness.observedAt} health=${liveness.health.kind} changed=${slugList(liveness.changedSlugs)} actions=${String(liveness.authorizedActions.length)}`,
    driverLine(liveness.driver),
    ...driverFailureLines(liveness.driver),
    ...Object.entries(liveness.lanes)
      .sort(([left], [right]) => left.localeCompare(right))
      .flatMap(([id, lane]) => laneLines(id, lane))
  ];
}

// The merger's own queue is not re-derived here: a target reaches the merger only at `D-merge`,
// which the rows already carry, so the digest names the merger's inbox without a second discovery
// pass. `merge-drain queue` remains the authority on release order and eligibility evidence.
function mergerLine(rows: readonly BoardRow[]): string {
  const labels = rows
    .filter((row) => row.phase === 'D-merge')
    .map((row) => row.label)
    .sort((left, right) => left.localeCompare(right));
  return `Merger inbox: ${labels.length} at D-merge (${labels.length === 0 ? 'none' : labels.join(', ')})`;
}

export function renderBrief(facts: BriefFacts): string {
  return `${[
    `Brief (fresh-read ${facts.observedAt}, ${facts.commit}, workspace ${facts.workspaceId})`,
    '',
    ...targetLines(facts.rows),
    '',
    ...livenessLines(facts.workspaceId, facts.liveness, facts.observedAt),
    `Watchdog: ${facts.watchdogLock}`,
    mergerLine(facts.rows)
  ].join('\n')}\n`;
}

// Composition only: every value here comes from a reader the session would otherwise call itself.
export function collectBriefFacts(execRoot: string, workspaceId: string, effects: BoardSourceEffects): BriefFacts {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  return {
    commit: effects.readCommit(execRoot),
    liveness: readPersistedLivenessState(controlRoot, workspaceId),
    observedAt: effects.now(),
    rows: collectBoardRows(execRoot, workspaceId, effects),
    watchdogLock: watchdogLockEvidence({
      ownerPath: path.join(issueMasterWorkspaceDirectory(controlRoot, workspaceId), 'watchdog.lock', 'owner.json'),
      processStartedAt,
      readOwner: readLockOwnerFile
    }).kind,
    workspaceId
  };
}

export function runBriefCli(argv: readonly string[]): number {
  if (argv.length !== 0) {
    console.error('Usage: issue-master-liveness.ts brief');
    return 1;
  }
  const workspaceId = requiredWorkspaceId('brief');
  if (workspaceId === null) return 1;
  const execRoot = process.cwd();
  const effects = defaultBoardSourceEffects(resolveControlRoot(execRoot, readConfig(execRoot)));
  console.log(renderBrief(collectBriefFacts(execRoot, workspaceId, effects)));
  return 0;
}

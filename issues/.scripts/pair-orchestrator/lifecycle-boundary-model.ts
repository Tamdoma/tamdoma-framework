#!/usr/bin/env bun

import type { ActivePairTarget, IssueInspectorRole, IssuePhase, RunStatusRecords } from '../lifecycle';
import { ISSUE_INSPECTOR_ROLES } from '../lifecycle';
import type { DriverBlockedRunStatusProtocol, DriverUnblockedRunStatusProtocol } from './driver-model';
import type { SessionSnapshot } from './command-boundaries';
import {
  BoundaryParseError,
  asArray,
  asNumber,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  optional,
  parseJson,
  refuse,
  required
} from './command-boundaries';
import type {
  BlockResolutionAction,
  BlockResumeStep,
  BlockRouteTarget,
  BlockSourceStep,
  DriverRunStatusToken,
  JsonObject,
  JsonValue,
  Slot
} from './driver-model';
import type { DiscoveredPair } from './pair-discovery';
import { discoverPairOutcomes } from './pair-discovery';

export function assertPairIdentity(expected: DiscoveredPair, snapshot: SessionSnapshot): DiscoveredPair {
  const expectedPaneIds = new Set([expected.slots.a.paneId, expected.slots.b.paneId]);
  const identitySnapshot: SessionSnapshot = {
    ...snapshot,
    layouts: snapshot.layouts.map((layout) =>
      layout.tabId === expected.tabId
        ? { ...layout, panes: layout.panes.filter((pane) => expectedPaneIds.has(pane.paneId)) }
        : layout
    )
  };
  const outcome = discoverPairOutcomes(identitySnapshot, expected.repoRoot, expected.workspaceId).find(
    (entry) => (entry.kind === 'pair' ? entry.pair.tabId : entry.tabId) === expected.tabId
  );
  if (outcome === undefined)
    refuse('pair-identity-changed', `Adopted tab ${expected.tabId} is no longer discoverable`, {
      protocol: snapshot.protocol,
      version: snapshot.version
    });
  if (outcome.kind === 'refusal') throw outcome.error;
  const current = outcome.pair;
  const identity = (pair: DiscoveredPair): string =>
    [
      pair.tabId,
      pair.workspaceId,
      pair.label,
      ...(['a', 'b'] as const).map((slot) => {
        const pane = pair.slots[slot];
        return [
          slot,
          pane.paneId,
          pane.runtime,
          // pi session identity is transcript-owned; the registry claim is not identity
          // evidence, so a registered-vs-adopted pi session difference is not a pair change.
          pane.runtime === 'pi' ? 'transcript-owned' : pane.sessionId,
          pane.tabId,
          pane.workspaceId,
          pane.cwd,
          pane.rect.x,
          pane.rect.y,
          pane.rect.width,
          pane.rect.height
        ].join(':');
      })
    ].join('|');
  const expectedIdentity = identity(expected);
  const currentIdentity = identity(current);
  if (expectedIdentity !== currentIdentity)
    refuse('pair-identity-changed', `Adopted pair identity changed for tab ${expected.tabId}`, {
      protocol: snapshot.protocol,
      version: snapshot.version
    });
  // The snapshot's pi session claim is registry-derived and may be dead; the adopted pair holds
  // the transcript-owned pi session, so it survives the refresh.
  const slots = Object.fromEntries(
    (['a', 'b'] as const).map((slot) => [
      slot,
      current.slots[slot].runtime === 'pi'
        ? { ...current.slots[slot], sessionId: expected.slots[slot].sessionId }
        : current.slots[slot]
    ])
  ) as DiscoveredPair['slots'];
  return { ...current, slots };
}

export function acceptClearedSlotSession(pair: DiscoveredPair, slot: Slot, snapshot: SessionSnapshot): DiscoveredPair {
  const paneId = pair.slots[slot].paneId;
  const agent = snapshot.agents.find((entry) => entry.paneId === paneId);
  // pi panes may be absent from snapshot.agents (their session attach is registry-invisible), and
  // pi /clear keeps the session id anyway, so the pair record already holds the live session.
  if (agent === undefined && pair.slots[slot].runtime === 'pi') return pair;
  if (agent === undefined)
    refuse('pair-identity-changed', `Cleared pane ${paneId} is no longer in the session snapshot`, {
      protocol: snapshot.protocol,
      version: snapshot.version
    });
  return { ...pair, slots: { ...pair.slots, [slot]: { ...pair.slots[slot], sessionId: agent.sessionId } } };
}

// `inspector_2` is the issue's own check-staffing posture, carried on the fresh phase read the driver
// already takes before every dispatch. Absent is a legacy state, resolved to the strict posture by
// the reducer rather than defaulted here.
export type TargetRef =
  | {
      target: 'issue';
      slug: string;
      phase: IssuePhase;
      stateFilePath: string;
      inspector_2?: IssueInspectorRole;
      drill?: true;
      review_rounds?: number;
    }
  | {
      target: 'series';
      series: string;
      leaf: string;
      phase: IssuePhase;
      stateFilePath: string;
      inspector_2?: IssueInspectorRole;
      drill?: true;
      review_rounds?: number;
    };

export const ISSUE_PHASES: readonly IssuePhase[] = [
  'P-draft',
  'P-synth',
  'I-draft',
  'I-synth',
  'I-ready',
  'C-ready',
  'C-fix',
  'D-merge'
];

function asReviewRounds(value: JsonValue, field: string): number {
  const rounds = asNumber(value, field);
  if (!Number.isInteger(rounds) || rounds < 1)
    throw new BoundaryParseError('lifecycle', field, 'expected a positive integer when present');
  return rounds;
}

export function parseTargetRecord(record: JsonObject, source: string): TargetRef {
  const target = asString(required(record, 'target', source), `${source}.target`);
  const phase = assertOneOf(
    asString(required(record, 'phase', source), `${source}.phase`),
    ISSUE_PHASES,
    `${source}.phase`
  );
  const stateFilePath = asString(required(record, 'stateFilePath', source), `${source}.stateFilePath`);
  const inspector =
    record.inspector_2 === undefined
      ? {}
      : {
          inspector_2: assertOneOf(
            asString(record.inspector_2, `${source}.inspector_2`),
            ISSUE_INSPECTOR_ROLES,
            `${source}.inspector_2`
          )
        };
  const drill =
    record.drill === undefined
      ? {}
      : record.drill === true
        ? { drill: true as const }
        : (() => {
            throw new BoundaryParseError('lifecycle', `${source}.drill`, 'expected true when present');
          })();
  const reviewRounds =
    record.review_rounds === undefined
      ? {}
      : { review_rounds: asReviewRounds(record.review_rounds, `${source}.review_rounds`) };
  if (target === 'issue') {
    assertExactKeys(
      record,
      ['target', 'slug', 'phase', 'stateFilePath', 'inspector_2', 'drill', 'review_rounds'],
      source
    );
    return {
      target,
      slug: asString(required(record, 'slug', source), `${source}.slug`),
      phase,
      stateFilePath,
      ...inspector,
      ...drill,
      ...reviewRounds
    };
  }
  if (target === 'series') {
    assertExactKeys(
      record,
      ['target', 'series', 'leaf', 'phase', 'stateFilePath', 'inspector_2', 'drill', 'review_rounds'],
      source
    );
    return {
      target,
      series: asString(required(record, 'series', source), `${source}.series`),
      leaf: asString(required(record, 'leaf', source), `${source}.leaf`),
      phase,
      stateFilePath,
      ...inspector,
      ...drill,
      ...reviewRounds
    };
  }
  throw new BoundaryParseError('lifecycle', source, `unknown target ${JSON.stringify(target)}`);
}

export function parseLifecyclePhaseJson(raw: string, source = 'lifecycle phase'): TargetRef {
  return parseTargetRecord(asObject(parseJson(raw, source), source), source);
}

export function parseLifecycleResolveJson(raw: string, source = 'lifecycle resolve'): TargetRef {
  return parseTargetRecord(asObject(parseJson(raw, source), source), source);
}

export type BootstrapTarget =
  { kind: 'lifecycle'; ref: TargetRef } | { kind: 'seed-only'; slug: string; seedPath: string };

export function parseLifecycleBootstrapJson(raw: string, source = 'lifecycle resolve-bootstrap'): BootstrapTarget {
  const record = asObject(parseJson(raw, source), source);
  const kind = asString(required(record, 'kind', source), `${source}.kind`);
  if (kind === 'lifecycle') {
    assertExactKeys(record, ['kind', 'ref'], source);
    return {
      kind,
      ref: parseTargetRecord(asObject(required(record, 'ref', source), `${source}.ref`), `${source}.ref`)
    };
  }
  if (kind === 'seed-only') {
    assertExactKeys(record, ['kind', 'slug', 'seedPath'], source);
    return {
      kind,
      slug: asString(required(record, 'slug', source), `${source}.slug`),
      seedPath: asString(required(record, 'seedPath', source), `${source}.seedPath`)
    };
  }
  throw new BoundaryParseError('lifecycle', source, `unknown bootstrap kind ${JSON.stringify(kind)}`);
}

export function parseSharedArtifactPaths(value: JsonValue, field: string): readonly string[] {
  return asArray(value, field).map((entry, index) => asString(entry, `${field}[${index}]`));
}

export function parseActivePairTargetRecord(value: JsonValue, index: number, source: string): ActivePairTarget {
  const field = `${source}[${index}]`;
  const record = asObject(value, field);
  const target = asString(required(record, 'target', field), `${field}.target`);
  const phase = assertOneOf(
    asString(required(record, 'phase', field), `${field}.phase`),
    ISSUE_PHASES,
    `${field}.phase`
  );
  const common = {
    phase,
    stateFilePath: asString(required(record, 'stateFilePath', field), `${field}.stateFilePath`),
    controlRoot: asString(required(record, 'controlRoot', field), `${field}.controlRoot`),
    pairRoot: asString(required(record, 'pairRoot', field), `${field}.pairRoot`),
    pairFilePath: asString(required(record, 'pairFilePath', field), `${field}.pairFilePath`),
    artifactRoot: asString(required(record, 'artifactRoot', field), `${field}.artifactRoot`),
    sharedArtifactPaths: parseSharedArtifactPaths(
      required(record, 'sharedArtifactPaths', field),
      `${field}.sharedArtifactPaths`
    )
  };
  if (target === 'issue') {
    assertExactKeys(
      record,
      [
        'target',
        'slug',
        'phase',
        'stateFilePath',
        'controlRoot',
        'pairRoot',
        'pairFilePath',
        'artifactRoot',
        'sharedArtifactPaths'
      ],
      field
    );
    if (common.sharedArtifactPaths.length !== 0)
      throw new BoundaryParseError('lifecycle', field, 'issue pair target must not carry sharedArtifactPaths');
    return {
      target,
      slug: asString(required(record, 'slug', field), `${field}.slug`),
      ...common,
      sharedArtifactPaths: []
    };
  }
  if (target === 'series') {
    assertExactKeys(
      record,
      [
        'target',
        'series',
        'leaf',
        'phase',
        'stateFilePath',
        'controlRoot',
        'pairRoot',
        'pairFilePath',
        'artifactRoot',
        'sharedArtifactPaths'
      ],
      field
    );
    if (common.sharedArtifactPaths.length !== 2)
      throw new BoundaryParseError('lifecycle', field, 'series pair target must carry two sharedArtifactPaths');
    return {
      target,
      series: asString(required(record, 'series', field), `${field}.series`),
      leaf: asString(required(record, 'leaf', field), `${field}.leaf`),
      ...common,
      sharedArtifactPaths: [common.sharedArtifactPaths[0], common.sharedArtifactPaths[1]]
    };
  }
  throw new BoundaryParseError('lifecycle', field, `unknown target ${JSON.stringify(target)}`);
}

export function parseLifecyclePairTargetsJson(
  raw: string,
  source = 'lifecycle pair-targets'
): readonly ActivePairTarget[] {
  return asArray(parseJson(raw, source), source).map((entry, index) =>
    parseActivePairTargetRecord(entry, index, source)
  );
}

export interface ParsedRunStatusBase {
  next_step: DriverRunStatusToken;
  merge_verdicts?: { a?: 'merge-ready' | 'not-yet-merge-ready'; b?: 'merge-ready' | 'not-yet-merge-ready' };
}

export interface BlockRouteBase {
  kind: 'consult-round' | 'plan-amendment';
  route_target: BlockRouteTarget;
}

// The two house-rule routes have no automatic recovery. `pre-existing-quality-failure` reaches the
// driver only when the house-rule table parked it (W4); the other action closes the block at
// `open-block` time and never produces an unresolved opening. `environmental` always parks: only the
// scripted preflight verb (re-running `failing_check`) can close it, never a recovery pass.
export type BlockRoute =
  | BlockRouteBase
  | { kind: 'operator-decision'; necessity: string }
  | { kind: 'pre-existing-quality-failure' }
  | { kind: 'environmental'; wall: string; failing_check: string; probe?: BlockRouteEnvironmentalProbe };

// The open-time measurement the lifecycle side records when it admits an environmental route. The
// driver reads no decision from it; it parses so a ledger carrying the field stays readable here.
// Absent on ledgers written before the probe existed.
export interface BlockRouteEnvironmentalProbe {
  duration_seconds: number;
  cutoff_seconds: number;
}

export interface BlockOpenedEvent {
  event: 'opened';
  block_id: string;
  source_step: BlockSourceStep;
  slot: Slot;
  recorded_at: string;
  blocking_clause: string;
  evidence: string;
  route: BlockRoute;
}

export interface BlockResolvedEvent {
  event: 'resolved';
  block_id: string;
  slot: Slot;
  recorded_at: string;
  resolution_action: BlockResolutionAction;
  resume_step: BlockResumeStep;
}

export type BlockEvent = BlockOpenedEvent | BlockResolvedEvent;

export interface ParsedBlockedLedger {
  events: readonly BlockEvent[];
  unresolved: readonly BlockOpenedEvent[];
  resolutions: ReadonlyMap<string, BlockResolvedEvent>;
}

// The two driver-side shapes are "carries a blocked ledger" and "does not". A v4 or v5 status lands
// in whichever one its own records say it is, which is why the protocol unions overlap.
export interface VersionedV2ParsedRunStatus extends ParsedRunStatusBase {
  kind: 'versioned-v2';
  protocol: DriverUnblockedRunStatusProtocol;
  records: RunStatusRecords;
}

export interface VersionedV3ParsedRunStatus extends ParsedRunStatusBase {
  kind: 'versioned-v3';
  protocol: DriverBlockedRunStatusProtocol;
  records: RunStatusRecords;
  blocked: ParsedBlockedLedger;
}

export type VersionedParsedRunStatus = VersionedV2ParsedRunStatus | VersionedV3ParsedRunStatus;

export type ParsedRunStatus = VersionedParsedRunStatus;

export type NonCurrentRunStatusRead = {
  slug: string;
  phase: IssuePhase;
  runStatusFilePath: string;
  verdict: 'legacy' | 'unsupported-future' | 'malformed';
  drivable: false;
  remedy: JsonObject;
  diagnostic: JsonObject;
  status?: JsonValue;
};

export type StatusRead =
  | {
      slug: string;
      phase: IssuePhase;
      runStatusFilePath: string;
      statusState: 'absent';
      status: null;
      terminalSentence: null;
    }
  | {
      slug: string;
      phase: IssuePhase;
      runStatusFilePath: string;
      statusState: 'present';
      status: ParsedRunStatus;
      terminalSentence: string;
    }
  | NonCurrentRunStatusRead;

export function parseMergeVerdicts(value: JsonValue, field: string): ParsedRunStatus['merge_verdicts'] {
  const record = asObject(value, field);
  assertExactKeys(record, ['a', 'b'], field);
  const parseVerdict = (slot: Slot): 'merge-ready' | 'not-yet-merge-ready' | undefined => {
    const entry = optional(record, slot);
    return entry === undefined
      ? undefined
      : assertOneOf(
          asString(entry, `${field}.${slot}`),
          ['merge-ready', 'not-yet-merge-ready'] as const,
          `${field}.${slot}`
        );
  };
  const a = parseVerdict('a');
  const b = parseVerdict('b');
  return {
    ...(a === undefined ? {} : { a }),
    ...(b === undefined ? {} : { b })
  };
}

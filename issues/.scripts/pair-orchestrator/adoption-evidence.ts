#!/usr/bin/env bun

import * as path from 'path';
import type { ActivePairTarget } from '../lifecycle';
import type { TranscriptEvidence } from './adoption-lock-policy';
import { REQUIRED_SKILLS, shouldNotifyGate } from './adoption-lock-policy';
import type { PaneLayoutObservation, PaneListEntry, SnapshotLayoutPane, SnapshotRect } from './command-boundaries';
import { BoundaryParseError, refuse } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { targetLabel } from './diagnostics-rendering';
import type { NarratedNotificationRequest, NotificationRequest, RuntimeKind, Slot } from './driver-model';
import type { TargetRef } from './lifecycle-boundary-model';
import { emitOperationalNarration } from './narration';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { normalizeFilesystemPath, sideBySide } from './pair-discovery';
import { parsePairFile } from './pair-file-codec';
import type { BoundPairRecord, PairFile, PairRecord } from './postcondition-policy';
import { pairRecordLocation } from './postcondition-policy';
import { parseTranscript, runtimeInstallRoot, runtimeSkillsRoot } from './session-lock';
import type { TranscriptSource } from './transcript-policy';

export function transcriptEvidence(
  runtime: RuntimeKind,
  source: TranscriptSource | undefined,
  sessionId: string,
  allowMissingBootstrap: boolean
): TranscriptEvidence {
  if (source === undefined) {
    if (allowMissingBootstrap) return { kind: 'bootstrap-pending' };
    throw new BoundaryParseError('transcript', sessionId, `missing ${runtime} transcript for session ${sessionId}`);
  }
  try {
    return { kind: 'usage', usage: parseTranscript(runtime, source, sessionId) };
  } catch (error) {
    if (error instanceof BoundaryParseError && / assistant usage for session /.test(error.message)) {
      return { kind: 'bootstrap-pending' };
    }
    throw error;
  }
}

export async function readInstalledSkills(
  pair: DiscoveredPair,
  effects: HostEffects
): Promise<Readonly<Record<Slot, ReadonlySet<string>>>> {
  const entries = await Promise.all(
    (['a', 'b'] as const).map(async (slot): Promise<readonly [Slot, ReadonlySet<string>]> => {
      const root = runtimeSkillsRoot(effects.homeDirectory, pair.slots[slot].runtime);
      const installed = await Promise.all(
        REQUIRED_SKILLS[slot].map(async (skill): Promise<readonly [string, boolean]> => [
          skill,
          await effects.fileExists(path.join(root, skill, 'SKILL.md'))
        ])
      );
      return [slot, new Set(installed.filter((entry) => entry[1]).map((entry) => entry[0]))];
    })
  );
  return Object.fromEntries(entries) as Readonly<Record<Slot, ReadonlySet<string>>>;
}

export async function readSlotMarkers(
  pair: DiscoveredPair,
  effects: HostEffects
): Promise<Readonly<Record<Slot, string>>> {
  const entries = await Promise.all(
    (['a', 'b'] as const).map(async (slot): Promise<readonly [Slot, string]> => {
      const markerPath = path.join(runtimeInstallRoot(effects.homeDirectory, pair.slots[slot].runtime), 'slot-default');
      const marker = (await effects.fileExists(markerPath)) ? (await effects.readText(markerPath)).trim() : '<missing>';
      return [slot, marker];
    })
  );
  return Object.fromEntries(entries) as Readonly<Record<Slot, string>>;
}

export async function readTranscriptUsage(
  pair: DiscoveredPair,
  existingPair: PairFile,
  effects: HostEffects
): Promise<Readonly<Record<Slot, TranscriptEvidence>>> {
  const entries = await Promise.all(
    (['a', 'b'] as const).map(async (slot): Promise<readonly [Slot, TranscriptEvidence]> => {
      const pane = pair.slots[slot];
      try {
        const source = await effects.findTranscript(pane.runtime, pane.sessionId);
        const existing = existingPair[slot];
        const allowMissingBootstrap = existing === undefined || 'bootstrap_pending' in existing;
        return [slot, transcriptEvidence(pane.runtime, source, pane.sessionId, allowMissingBootstrap)];
      } catch (error) {
        if (error instanceof BoundaryParseError)
          refuse('transcript-model', error.message, { slot, sessionId: pane.sessionId });
        throw error;
      }
    })
  );
  return Object.fromEntries(entries) as Readonly<Record<Slot, TranscriptEvidence>>;
}

export async function readPairFile(
  pairPath: string,
  effects: Pick<HostEffects, 'fileExists' | 'readText'>
): Promise<PairFile> {
  return (await effects.fileExists(pairPath)) ? parsePairFile(await effects.readText(pairPath), pairPath) : {};
}

export function activePairTargetRef(target: ActivePairTarget): TargetRef {
  return target.target === 'issue'
    ? { target: 'issue', slug: target.slug, phase: target.phase, stateFilePath: target.stateFilePath }
    : {
        target: 'series',
        series: target.series,
        leaf: target.leaf,
        phase: target.phase,
        stateFilePath: target.stateFilePath
      };
}

export function requireBoundPairRecord(record: PairRecord | undefined, slot: Slot, pairPath: string): BoundPairRecord {
  if (record === undefined || pairRecordLocation(record) === undefined) {
    refuse('pair-unbound', `Pair record ${pairPath}.${slot} is not bound to a pane location`, { slot });
  }
  return record as BoundPairRecord;
}

export function positiveRect(rect: SnapshotRect): boolean {
  return rect.width > 0 && rect.height > 0;
}

export function pairStructuralHold(message: string, details: Readonly<Record<string, string | number>> = {}): never {
  refuse('pair-structure', message, details);
}

export function layoutPane(layout: PaneLayoutObservation, paneId: string): SnapshotLayoutPane {
  const pane = layout.panes.find((entry) => entry.paneId === paneId);
  if (pane === undefined) pairStructuralHold(`Recorded pane ${paneId} is missing from its tab layout`, { paneId });
  if (!positiveRect(pane.rect)) pairStructuralHold(`Recorded pane ${paneId} has non-positive geometry`, { paneId });
  return pane;
}

export function assertNoDuplicatePairClaims(
  records: readonly { target: ActivePairTarget; pair: Required<PairFile> }[]
): void {
  const duplicateTargets = duplicateClaimTargets(records);
  if (duplicateTargets.size === 0) return;
  const claim = [...duplicateTargets.values()][0];
  refuse(claim.reason, claim.message, { claims: claim.targets.length });
}

export function duplicateClaimTargets(
  records: readonly { target: ActivePairTarget; pair: Required<PairFile> }[]
): Map<string, { reason: 'pair-duplicate-claim'; message: string; targets: readonly string[] }> {
  const claims = records.flatMap(({ target, pair }) =>
    (['a', 'b'] as const).flatMap((slot) => {
      const location = pairRecordLocation(pair[slot]);
      return location === undefined
        ? []
        : [
            {
              kind: 'pane',
              value: location.pane_id,
              owner: `${target.pairFilePath}:${slot}`,
              target: target.pairFilePath
            },
            { kind: 'tab', value: location.tab_id, owner: target.pairFilePath, target: target.pairFilePath }
          ];
    })
  );
  const duplicates = new Map<string, { reason: 'pair-duplicate-claim'; message: string; targets: readonly string[] }>();
  for (const kind of ['pane', 'tab'] as const) {
    const byValue = new Map<string, string[]>();
    const targetsByValue = new Map<string, string[]>();
    claims
      .filter((claim) => claim.kind === kind)
      .forEach((claim) => {
        byValue.set(claim.value, [...(byValue.get(claim.value) ?? []), claim.owner]);
        targetsByValue.set(claim.value, [...(targetsByValue.get(claim.value) ?? []), claim.target]);
      });
    for (const [value, owners] of byValue.entries()) {
      if (new Set(owners).size <= 1) continue;
      const targets = [...new Set(targetsByValue.get(value) ?? [])];
      targets.forEach((target) =>
        duplicates.set(target, {
          reason: 'pair-duplicate-claim',
          message: `Duplicate ${kind} claim ${value} in pair records`,
          targets
        })
      );
    }
  }
  return duplicates;
}

export function utilityPaneLayoutSignature(
  layout: PaneLayoutObservation,
  pairPaneIds: ReadonlySet<string>
): string | undefined {
  const utility = layout.panes
    .filter((pane) => !pairPaneIds.has(pane.paneId))
    .map((pane) => `${pane.paneId}:${pane.rect.x},${pane.rect.y},${pane.rect.width},${pane.rect.height}`)
    .sort();
  return utility.length === 0 ? undefined : utility.join('|');
}

export async function notifyUtilityPaneComposition(request: {
  target: ActivePairTarget;
  pairFile: Required<PairFile>;
  layouts: ReadonlyMap<string, PaneLayoutObservation>;
  connector: HerdrConnector;
  effects: HostEffects;
  operational: OperationalState;
}): Promise<void> {
  const a = requireBoundPairRecord(request.pairFile.a, 'a', request.target.pairFilePath);
  const b = requireBoundPairRecord(request.pairFile.b, 'b', request.target.pairFilePath);
  const layout = request.layouts.get(a.tab_id);
  if (layout === undefined) return;
  const signature = utilityPaneLayoutSignature(layout, new Set([a.pane_id, b.pane_id]));
  const title = `Pair utility panes: ${targetLabel(activePairTargetRef(request.target))}`;
  const key = `${request.target.pairFilePath}|utility|${signature ?? '<none>'}`;
  if (signature === undefined && request.operational.gateKeys.get(title) === undefined) return;
  const body =
    signature === undefined ? 'Unrelated utility panes cleared' : `Ignoring unrelated utility panes: ${signature}`;
  await notifyOnce(request.operational, request.connector, request.effects, {
    key,
    title,
    body,
    pair: targetLabel(activePairTargetRef(request.target)),
    event: {
      channel: 'log',
      kind: 'state',
      target: targetLabel(activePairTargetRef(request.target)),
      reason: body
    }
  });
}

export interface BoundPairObservation {
  pair: DiscoveredPair;
  paneText: Readonly<Record<Slot, string>>;
  observedSessions: Readonly<Record<Slot, string | undefined>>;
}

export function buildBoundPairObservation(request: {
  target: ActivePairTarget;
  records: Required<PairFile>;
  panes: readonly PaneListEntry[];
  layouts: ReadonlyMap<string, PaneLayoutObservation>;
  execRoot: string;
  paneText: Readonly<Record<Slot, string>>;
}): BoundPairObservation {
  const locations = {
    a: requireBoundPairRecord(request.records.a, 'a', request.target.pairFilePath),
    b: requireBoundPairRecord(request.records.b, 'b', request.target.pairFilePath)
  };
  const panes = Object.fromEntries(
    (['a', 'b'] as const).map((slot) => {
      const record = locations[slot];
      const pane = request.panes.find((entry) => entry.paneId === record.pane_id);
      if (pane === undefined) pairStructuralHold(`Recorded pane ${record.pane_id} is missing from pane list`, { slot });
      if (pane.tabId !== record.tab_id || pane.workspaceId !== record.workspace_id) {
        refuse('pair-identity-changed', `Recorded pane ${record.pane_id} moved out of its recorded tab/workspace`, {
          slot
        });
      }
      if (normalizeFilesystemPath(pane.cwd) !== normalizeFilesystemPath(request.execRoot)) {
        pairStructuralHold(`Recorded pane ${record.pane_id} cwd does not match the control root`, { slot });
      }
      if (pane.runtime !== undefined && pane.runtime !== record.runtime) {
        refuse('pair-identity-changed', `Recorded pane ${record.pane_id} runtime changed`, { slot });
      }
      const layout = request.layouts.get(record.tab_id);
      if (layout === undefined) pairStructuralHold(`Missing layout for recorded tab ${record.tab_id}`, { slot });
      if (layout.tabId !== record.tab_id || layout.workspaceId !== record.workspace_id) {
        refuse('pair-identity-changed', `Recorded tab ${record.tab_id} layout identity changed`, { slot });
      }
      const layoutEntry = layoutPane(layout, record.pane_id);
      return [slot, { record, pane, layoutEntry }] as const;
    })
  ) as Record<Slot, { record: BoundPairRecord; pane: PaneListEntry; layoutEntry: SnapshotLayoutPane }>;
  if (panes.a.record.tab_id !== panes.b.record.tab_id || panes.a.record.workspace_id !== panes.b.record.workspace_id) {
    pairStructuralHold('Recorded pair slots do not share one tab/workspace');
  }
  const ordered = [panes.a.layoutEntry, panes.b.layoutEntry].sort((left, right) => left.rect.x - right.rect.x);
  if (ordered[0].rect.x === ordered[1].rect.x)
    pairStructuralHold(`Recorded panes have ambiguous horizontal geometry`, { tab: panes.a.record.tab_id });
  if (!sideBySide(ordered[0].rect, ordered[1].rect))
    pairStructuralHold(`Recorded panes are not horizontally side-by-side`, { tab: panes.a.record.tab_id });
  return {
    paneText: request.paneText,
    observedSessions: {
      a: panes.a.pane.sessionId,
      b: panes.b.pane.sessionId
    },
    pair: {
      tabId: panes.a.record.tab_id,
      workspaceId: panes.a.record.workspace_id,
      label: targetLabel(activePairTargetRef(request.target)),
      repoRoot: normalizeFilesystemPath(request.execRoot),
      protocol: 0,
      version: 'pair.yaml',
      slots: Object.fromEntries(
        (['a', 'b'] as const).map((slot) => {
          const pane = panes[slot];
          return [
            slot,
            {
              slot,
              runtime: pane.record.runtime,
              sessionId: pane.record.session_id,
              status: pane.pane.status,
              paneId: pane.record.pane_id,
              tabId: pane.record.tab_id,
              workspaceId: pane.record.workspace_id,
              cwd: normalizeFilesystemPath(pane.pane.cwd),
              rect: pane.layoutEntry.rect
            }
          ];
        })
      ) as Readonly<Record<Slot, PairPane>>
    }
  };
}

export function queuePairFileOperation<T>(
  pairPath: string,
  operational: OperationalState,
  run: () => Promise<T>
): Promise<T> {
  const predecessor = operational.pairFileWrites.get(pairPath) ?? Promise.resolve();
  const operation = predecessor.then(run);
  operational.pairFileWrites.set(
    pairPath,
    operation.then(
      (): void => undefined,
      (): void => undefined
    )
  );
  return operation;
}

export function notificationDue(operational: OperationalState, request: NotificationRequest): boolean {
  return shouldNotifyGate(operational.gateKeys.get(request.title), request.key);
}

export async function deliverNotification(
  operational: OperationalState,
  connector: HerdrConnector,
  request: NotificationRequest
): Promise<void> {
  await connector.notify(request.title, request.body);
  operational.gateKeys.set(request.title, request.key);
}

export async function notifyOnce(
  operational: OperationalState,
  connector: HerdrConnector,
  effects: Pick<HostEffects, 'log' | 'warn'>,
  request: NarratedNotificationRequest
): Promise<boolean> {
  if (!notificationDue(operational, request)) return false;
  emitOperationalNarration(operational, effects, request.pair, request.event);
  await deliverNotification(operational, connector, request);
  return true;
}

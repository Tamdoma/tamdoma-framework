#!/usr/bin/env bun

// Declaration-driven binding tier: takes a declared claude+pi pair from unbound to fully
// bound on pair.yaml declaration plus transcript corroboration, because the registry never
// reports a pi agent_session and snapshot discovery therefore refuses the tab forever.
// Snapshot-lane discovery code is untouched; the next declared iteration adopts the pair.

import { activePairTargetRef, transcriptEvidence } from './adoption-evidence';
import type { PaneListEntry, SnapshotTab } from './command-boundaries';
import { BoundaryParseError, CommandExecutionError, OrchestratorRefusalError, refuse } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { pairTabLabel, targetLabel } from './diagnostics-rendering';
import type { Slot } from './driver-model';
import { benchOnError } from './failure-recovery';
import type { PairIterationResult } from './iteration-context';
import { combinePairIterationResults } from './iteration-context';
import { emitOperationalNarration } from './narration';
import type { DeclaredPairEntry } from './pair-adoption';
import { notifyAutoHold, requiredPairFile, sessionVerifiedUsage, writePairFileQueued } from './pair-adoption';
import { normalizeFilesystemPath } from './pair-discovery';
import { mergeDriverPairFileUpdate } from './pair-file-codec';
import type { PairFile, PairRecord } from './postcondition-policy';
import { pairRecordSessionId } from './postcondition-policy';

// Reimplements discoverTab's clean-label predicate rather than reaching into the snapshot lane,
// which the planning Non-Goals hold byte-identical. The dirty-label fixtures pin the equivalence.
function cleanTabLabel(label: string): boolean {
  return label.length > 0 && label === label.trim();
}

function resolveBindingTab(tabs: readonly SnapshotTab[], label: string): SnapshotTab {
  const candidates = tabs.filter((tab) => cleanTabLabel(tab.label) && tab.label === label);
  if (candidates.length === 0)
    refuse('pair-evidence-absent', `No tab labeled ${JSON.stringify(label)} for declared pair binding`);
  if (candidates.length > 1)
    refuse('pair-evidence-absent', `Multiple tabs labeled ${JSON.stringify(label)} for declared pair binding`);
  return candidates[0];
}

function resolveBindingPanes(
  panes: readonly PaneListEntry[],
  tab: SnapshotTab,
  controlRoot: string
): readonly PaneListEntry[] {
  const normalizedRoot = normalizeFilesystemPath(controlRoot);
  const tabPanes = panes.filter(
    (pane) => pane.tabId === tab.tabId && normalizeFilesystemPath(pane.cwd) === normalizedRoot
  );
  if (tabPanes.length !== 2) {
    refuse(
      'pair-evidence-absent',
      `Expected exactly two control-root panes in tab ${tab.tabId} for declared pair binding, got ${tabPanes.length}`
    );
  }
  return tabPanes;
}

function assignBindingPanes(
  pairFile: Required<PairFile>,
  tabPanes: readonly PaneListEntry[]
): Readonly<Record<Slot, PaneListEntry>> {
  const claudeSlot: Slot = pairFile.a.runtime === 'claude' ? 'a' : 'b';
  const piSlot: Slot = claudeSlot === 'a' ? 'b' : 'a';
  const claudeCandidates = tabPanes.filter((pane) => pane.runtime === 'claude' && pane.sessionId !== undefined);
  if (claudeCandidates.length !== 1) {
    refuse(
      'pair-evidence-absent',
      `Expected exactly one registry-visible claude pane for declared slot ${claudeSlot}, got ${claudeCandidates.length}`,
      { slot: claudeSlot }
    );
  }
  const claudePane = claudeCandidates[0];
  // Exclusion by pane id rather than by array index: herdr may report the pi pane first, and an
  // index-based derivation would silently swap the slots. The remaining-pane count is checked
  // rather than asserted so a violated pane_id-uniqueness invariant holds one pair instead of
  // throwing a TypeError out of the tier.
  const remaining = tabPanes.filter((pane) => pane.paneId !== claudePane.paneId);
  if (remaining.length !== 1) {
    refuse(
      'pair-evidence-absent',
      `Expected exactly one pane beside claude pane ${claudePane.paneId}, got ${remaining.length}`,
      { slot: piSlot }
    );
  }
  const piPane = remaining[0];
  if (piPane.runtime !== undefined && piPane.runtime !== 'pi') {
    refuse('pair-evidence-absent', `Remaining pane ${piPane.paneId} contradicts the declared pi slot`, {
      slot: piSlot
    });
  }
  return { [claudeSlot]: claudePane, [piSlot]: piPane } as Readonly<Record<Slot, PaneListEntry>>;
}

// bindDeclaredPair is callable outside the classifier that guarantees this, so the missing-identity
// shape is refused at the boundary rather than assumed away.
function declaredSlotSession(record: PairRecord, slot: Slot): string {
  const declared = pairRecordSessionId(record);
  if (declared === undefined)
    refuse('pair-evidence-absent', `Declared slot ${slot} carries no session identity for declared pair binding`, {
      slot
    });
  return declared;
}

async function resolveBoundSlotSession(request: {
  record: PairRecord;
  pane: PaneListEntry;
  slot: Slot;
  effects: HostEffects;
}): Promise<string> {
  const declared = declaredSlotSession(request.record, request.slot);
  const observed = request.pane.sessionId;
  if (observed !== undefined && observed !== declared) {
    // A pane-reported session replaces the declared one only with corroborating transcript
    // evidence, mirroring refreshPairRecordEvidence; a declared identity is never silently
    // overwritten.
    const usage = await sessionVerifiedUsage(request.record.runtime, observed, request.effects);
    if (usage !== undefined) return observed;
    // The registry can keep reporting a pre-rotation session id after the pane adopted the
    // declared one. An uncorroborated observed session therefore falls back to the declared
    // identity, but only against live transcript proof — the bootstrap-pending waiver never
    // applies while a pane report contradicts the declaration.
    const declaredUsage = await sessionVerifiedUsage(request.record.runtime, declared, request.effects);
    if (declaredUsage !== undefined) return declared;
    refuse(
      'pair-evidence-absent',
      `Pane ${request.pane.paneId} reported session ${observed} without corroborating transcript evidence, and declared session ${declared} lacks it too`,
      { slot: request.slot }
    );
  }
  const source = await request.effects.findTranscript(request.record.runtime, declared);
  try {
    transcriptEvidence(request.record.runtime, source, declared, 'bootstrap_pending' in request.record);
  } catch (error) {
    if (error instanceof BoundaryParseError) {
      refuse(
        'pair-evidence-absent',
        `Declared ${request.record.runtime} session ${declared} lacks corroborating transcript evidence`,
        { slot: request.slot }
      );
    }
    throw error;
  }
  return declared;
}

function composeBoundPairRecord(record: PairRecord, pane: PaneListEntry, tabId: string, sessionId: string): PairRecord {
  return {
    ...record,
    tab_id: tabId,
    workspace_id: pane.workspaceId,
    pane_id: pane.paneId,
    session_id: sessionId
  };
}

export interface DeclaredPairBindRequest {
  entry: DeclaredPairEntry;
  tabs: readonly SnapshotTab[];
  panes: readonly PaneListEntry[];
  effects: HostEffects;
  operational: OperationalState;
}

export async function bindDeclaredPair(request: DeclaredPairBindRequest): Promise<string> {
  const pairFile = requiredPairFile(request.entry.pairFile, request.entry.target.pairFilePath);
  const targetRef = activePairTargetRef(request.entry.target);
  const label = targetLabel(targetRef);
  // Tabs carry the bare slug (a series leaf's tab is labeled with the leaf alone), so the tab
  // lookup uses the tab-label form; the qualified label stays for narration.
  const tab = resolveBindingTab(request.tabs, pairTabLabel(targetRef));
  const tabPanes = resolveBindingPanes(request.panes, tab, request.entry.target.controlRoot);
  const assigned = assignBindingPanes(pairFile, tabPanes);
  const sessions = Object.fromEntries(
    await Promise.all(
      (['a', 'b'] as const).map(
        async (slot) =>
          [
            slot,
            await resolveBoundSlotSession({
              record: pairFile[slot],
              pane: assigned[slot],
              slot,
              effects: request.effects
            })
          ] as const
      )
    )
  ) as Readonly<Record<Slot, string>>;
  const proposed = Object.fromEntries(
    (['a', 'b'] as const).map((slot) => [
      slot,
      composeBoundPairRecord(pairFile[slot], assigned[slot], tab.tabId, sessions[slot])
    ])
  ) as Required<PairFile>;
  await writePairFileQueued(request.entry.pairPath, request.effects, request.operational, (current) =>
    mergeDriverPairFileUpdate(current, pairFile, proposed)
  );
  const piSlot: Slot = pairFile.a.runtime === 'pi' ? 'a' : 'b';
  emitOperationalNarration(request.operational, request.effects, label, {
    channel: 'log',
    kind: 'state',
    target: label,
    reason: `slot ${piSlot} bound via declaration; registry session absent`
  });
  return tab.tabId;
}

export interface DeclaredPairBindingRequest {
  entries: readonly DeclaredPairEntry[];
  tabs: readonly SnapshotTab[];
  panes: readonly PaneListEntry[];
  connector: HerdrConnector;
  effects: HostEffects;
  operational: OperationalState;
}

async function bindOneDeclaredPair(
  entry: DeclaredPairEntry,
  request: DeclaredPairBindingRequest,
  boundTabIds: Set<string>
): Promise<PairIterationResult> {
  const label = targetLabel(activePairTargetRef(entry.target));
  try {
    boundTabIds.add(
      await bindDeclaredPair({
        entry,
        tabs: request.tabs,
        panes: request.panes,
        effects: request.effects,
        operational: request.operational
      })
    );
    return 'progress';
  } catch (error) {
    // Every refusal the binding core can raise is a hold, not a bench: the reused helpers can
    // also refuse `malformed-boundary` (transcript corroboration) and `pair-record-incompatible`
    // (a driver write landing first), and X5 requires a refused write to surface as a
    // one-iteration hold rather than benching the pair.
    if (error instanceof OrchestratorRefusalError) {
      const refusalHoldReason = `${error.reason}: ${error.message}`;
      return await notifyAutoHold({
        operational: request.operational,
        connector: request.connector,
        effects: request.effects,
        key: `${entry.target.pairFilePath}|bind|${error.reason}|${error.message}`,
        label,
        reason: refusalHoldReason
      });
    }
    if (!(error instanceof CommandExecutionError)) throw error;
    return await benchOnError(
      entry.target.pairFilePath,
      label,
      error,
      entry.target.controlRoot,
      request.connector,
      request.effects,
      request.operational
    );
  }
}

export async function runDeclaredPairBinding(
  request: DeclaredPairBindingRequest
): Promise<{ result: PairIterationResult; boundTabIds: ReadonlySet<string> }> {
  const boundTabIds = new Set<string>();
  const results = await Promise.all(request.entries.map((entry) => bindOneDeclaredPair(entry, request, boundTabIds)));
  return { result: combinePairIterationResults(results), boundTabIds };
}
